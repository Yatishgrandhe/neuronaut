"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { EventReader, fitHistory, LIMITS, type ChatTurn, type LessonRef, type PipMode, type PipQuiz } from "@/lib/pip-protocol";
import { lessonPassages, lessonQuiz, type LessonPassage } from "./pip/fallback";
import { plain } from "./pip/markdown";

export interface PipTurn {
  role: "user" | "assistant";
  content: string;
  /** How the question was asked (user turns), so "Try again" asks the same way. */
  mode?: PipMode | "quiz";
  lessonId?: string;
  /** Lessons whose text grounded this answer (assistant turns only). */
  lessons?: LessonRef[];
  /** Up to three things to ask next. */
  followUps?: string[];
  /** True once the answer has finished streaming (or was stopped). */
  done?: boolean;
  /** Why the answer is incomplete: the connection failed, the student stopped it, or it hit its length limit. */
  cut?: "failed" | "stopped" | "long";
  quiz?: PipQuiz & { by: "ai" | "lesson"; picked?: number };
  /** Lesson text shown because the AI couldn't answer. Never sent to the AI as if Pip had said it. */
  passages?: LessonPassage[];
  /** Why the AI couldn't answer. */
  notice?: string;
}

export type PipStatus = "idle" | "streaming" | "error";
export interface PipError {
  message: string;
}

/** Shown, always visible, under every Ask Pip input. */
export const PIP_NOTICE = "Pip sends your question to Anthropic to answer it. Skip personal details. For ages 13+.";

const CONSENT_KEY = "neuronaut.ai-consent";
/** The conversation, kept for this tab only, so the lesson drawer and /ask share it. */
const CHAT_KEY = "neuronaut.pip-chat";
/** Messages kept on screen, and kept for this tab. Both even: a question and its reply go together. */
const MAX_TURNS = 40;
const MAX_SAVED = 12;

const consentListeners = new Set<() => void>();
function readConsent() {
  try {
    return localStorage.getItem(CONSENT_KEY) === "yes";
  } catch {
    return false;
  }
}

export function usePipConsent() {
  const consented = useSyncExternalStore(
    (l) => (consentListeners.add(l), () => consentListeners.delete(l)),
    readConsent,
    () => false,
  );
  // With storage blocked, consent lasts for this page only.
  const [here, setHere] = useState(false);
  const accept = useCallback(() => {
    setHere(true);
    try {
      localStorage.setItem(CONSENT_KEY, "yes");
    } catch {
      /* storage blocked */
    }
    consentListeners.forEach((l) => l());
  }, []);
  return { consented: consented || here, accept };
}

/** Whole question-and-reply pairs only, whatever was saved. */
function loadChat(): PipTurn[] {
  try {
    const raw: unknown = JSON.parse(sessionStorage.getItem(CHAT_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    const out: PipTurn[] = [];
    for (let i = 0; i + 1 < raw.length; i++) {
      const [q, a] = [raw[i], raw[i + 1]] as PipTurn[];
      if (q?.role !== "user" || a?.role !== "assistant" || typeof q.content !== "string" || typeof a.content !== "string") continue;
      if (!q.content || !(a.content || a.quiz || a.passages)) continue;
      out.push(q, { ...a, done: true });
      i++;
    }
    return out;
  } catch {
    return [];
  }
}

function quizText(q: NonNullable<PipTurn["quiz"]>): string {
  const picked = q.picked === undefined ? "The student hasn't answered yet." : `The student picked: ${q.options[q.picked]}`;
  return `Quiz question: ${q.question}\n${q.options.map((o) => `- ${o}`).join("\n")}\nCorrect: ${q.options[q.answer]}\n${picked}`;
}

/** What Claude is sent as the conversation so far: real questions and answers only. */
function toHistory(turns: readonly PipTurn[]): ChatTurn[] {
  const out: ChatTurn[] = [];
  for (let i = 0; i + 1 < turns.length; i += 2) {
    const [q, a] = [turns[i], turns[i + 1]];
    const reply = a.quiz ? quizText(a.quiz) : a.passages ? "" : a.content;
    if (reply.trim()) out.push({ role: "user", content: q.content }, { role: "assistant", content: reply });
  }
  return fitHistory(out);
}

type Failure = Error & { shown?: string };

async function post(url: string, body: unknown, signal: AbortSignal): Promise<Response> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  if (res.ok && res.body) return res;
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  throw Object.assign(new Error("refused"), { shown: data.error ?? "Pip couldn't answer right now." });
}

/** One Ask Pip conversation: streaming, stop, retry, quiz questions, and lesson text when the AI is unavailable. */
export function usePipChat() {
  const [turns, setTurns] = useState<PipTurn[]>([]);
  const [status, setStatus] = useState<PipStatus>("idle");
  const [error, setError] = useState<PipError | null>(null);
  /** Read out by screen readers: once when Pip starts, once with the whole reply. */
  const [announce, setAnnounce] = useState("");
  const latest = useRef<PipTurn[]>([]);
  const abort = useRef<AbortController | null>(null);

  const update = useCallback((next: PipTurn[]) => {
    latest.current = next.length > MAX_TURNS ? next.slice(-MAX_TURNS) : next;
    setTurns(latest.current);
  }, []);
  const patchLast = useCallback(
    (p: Partial<PipTurn>) => {
      const last = latest.current.at(-1);
      if (last) update([...latest.current.slice(0, -1), { ...last, ...p }]);
    },
    [update],
  );
  const dropLast = useCallback(() => update(latest.current.slice(0, -2)), [update]);
  const save = useCallback(() => {
    try {
      const whole = latest.current.at(-1)?.done === false ? latest.current.slice(0, -2) : latest.current;
      sessionStorage.setItem(CHAT_KEY, JSON.stringify(whole.slice(-MAX_SAVED)));
    } catch {
      /* storage full or blocked */
    }
  }, []);

  // Pick up a conversation started elsewhere in this tab. Deferred a frame so the server HTML
  // (always empty) and the first client render agree.
  useEffect(() => {
    const saved = loadChat();
    const id = requestAnimationFrame(() => {
      if (saved.length && !latest.current.length) update(saved);
    });
    return () => {
      cancelAnimationFrame(id);
      if (!abort.current) return;
      // Leaving mid-answer: save what has arrived now, before the next page reads it, and stop
      // paying for an answer nobody reads.
      const last = latest.current.at(-1);
      if (last?.content) latest.current = [...latest.current.slice(0, -1), { ...last, done: true, cut: "stopped" }];
      save();
      abort.current.abort();
    };
  }, [save, update]);

  /** Runs one request. False when it was stopped before anything arrived, so the question can go back in the box. */
  const run = useCallback(
    async (question: PipTurn, work: (signal: AbortSignal) => Promise<void>, fallback: () => Promise<Partial<PipTurn> | null>): Promise<boolean> => {
      if (abort.current) return true;
      const ctrl = new AbortController();
      abort.current = ctrl;
      setError(null);
      setAnnounce(question.mode === "quiz" ? "Pip is writing a question" : "Pip is answering");
      update([...latest.current, question, { role: "assistant", content: "", done: false }]);
      setStatus("streaming");
      let kept = true;
      let failed = false;
      try {
        await work(ctrl.signal);
      } catch (e) {
        const last = latest.current.at(-1);
        if (!last) {
          // The chat was cleared meanwhile.
        } else if (ctrl.signal.aborted) {
          if (last.content) patchLast({ done: true, cut: "stopped" });
          else {
            dropLast();
            kept = false;
          }
          setAnnounce("Stopped");
        } else if (last.content) {
          // Part of an answer arrived: keep it, marked as cut off.
          patchLast({ done: true, cut: "failed" });
          setAnnounce(`Pip's answer was cut off. ${plain(last.content)}`);
        } else {
          const notice = (e as Failure).shown ?? "Couldn't reach Pip. Check your connection.";
          const local = await fallback().catch(() => null);
          if (local) {
            patchLast({ ...local, notice, done: true });
            setAnnounce(`${notice} Showing lesson text instead.`);
          } else {
            dropLast();
            kept = false;
            failed = true;
            setError({ message: notice });
          }
        }
      }
      abort.current = null;
      setStatus(failed ? "error" : "idle");
      save();
      return kept;
    },
    [dropLast, patchLast, save, update],
  );

  const send = useCallback(
    (text: string, mode: PipMode = "explain", lessonId?: string): Promise<boolean> => {
      const question = text.trim().slice(0, LIMITS.question);
      if (!question) return Promise.resolve(true);
      const prior = latest.current;
      return run(
        { role: "user", content: question, mode, lessonId },
        async (signal) => {
          const res = await post("/api/tutor", { question, history: toHistory(prior), mode, lessonId: lessonId || undefined }, signal);
          const reader = res.body!.getReader();
          const decoder = new TextDecoder();
          const events = new EventReader();
          let text = "";
          let lessons: LessonRef[] = [];
          // Many pieces can arrive between two frames: draw once per frame.
          let frame = 0;
          const paint = () => {
            frame ||= requestAnimationFrame(() => {
              frame = 0;
              patchLast({ content: text });
            });
          };
          try {
            for (;;) {
              const { done, value } = await reader.read();
              if (done) throw Object.assign(new Error("cut off"), { shown: "Pip's answer was cut off." });
              for (const e of events.push(decoder.decode(value, { stream: true }))) {
                if (e.type === "text") {
                  text += e.text;
                  paint();
                } else if (e.type === "lessons") lessons = e.lessons;
                else if (e.type === "error") throw Object.assign(new Error("cut off"), { shown: e.message });
                else if (e.type === "done") {
                  cancelAnimationFrame(frame);
                  patchLast({ content: text, lessons, followUps: e.followUps, done: true, ...(e.long ? { cut: "long" as const } : {}) });
                  setAnnounce(`Pip says: ${plain(text)}`);
                  return;
                }
              }
            }
          } catch (err) {
            cancelAnimationFrame(frame);
            if (text) patchLast({ content: text, lessons });
            throw err;
          } finally {
            reader.cancel().catch(() => {});
          }
        },
        async () => {
          const earlier = prior.filter((t) => t.role === "user").map((t) => t.content);
          return { passages: await lessonPassages(question, earlier, lessonId, mode === "teach") };
        },
      );
    },
    [patchLast, run],
  );

  /** One multiple-choice question on a lesson. Nothing about it is saved to progress, XP or mastery. */
  const quizMe = useCallback(
    (lesson: LessonRef): Promise<boolean> => {
      const asked = latest.current.flatMap((t) => (t.quiz?.lessonId === lesson.id ? [t.quiz.question.slice(0, 400)] : [])).slice(-8);
      return run(
        { role: "user", content: `Quiz me on "${lesson.title}"`, mode: "quiz", lessonId: lesson.id },
        async (signal) => {
          const q = (await (await post("/api/tutor/quiz", { lessonId: lesson.id, asked }, signal)).json()) as PipQuiz;
          patchLast({ quiz: { ...q, by: "ai" }, done: true });
          setAnnounce(`Question: ${q.question}`);
        },
        async () => {
          const q = await lessonQuiz(lesson.id, asked);
          return q && { quiz: { ...q, by: "lesson" } };
        },
      );
    },
    [patchLast, run],
  );

  const pick = useCallback(
    (turn: PipTurn, option: number) => {
      update(latest.current.map((t) => (t === turn && t.quiz && t.quiz.picked === undefined ? { ...t, quiz: { ...t.quiz, picked: option } } : t)));
      save();
    },
    [save, update],
  );

  const stop = useCallback(() => abort.current?.abort(), []);

  /** Ask the last question again, the same way (after a failure, or for a different answer). */
  const retry = useCallback(() => {
    const q = latest.current.at(-2);
    if (!q || abort.current) return;
    dropLast();
    if (q.mode !== "quiz") void send(q.content, q.mode, q.lessonId);
    else if (q.lessonId) void quizMe({ id: q.lessonId, title: /"(.*)"$/.exec(q.content)?.[1] ?? "this lesson" });
  }, [dropLast, quizMe, send]);

  const clear = useCallback(() => {
    if (abort.current) return;
    setError(null);
    setAnnounce("New chat");
    update([]);
    save();
  }, [save, update]);

  return { turns, status, error, announce, send, quizMe, pick, stop, retry, clear, busy: status === "streaming" };
}
