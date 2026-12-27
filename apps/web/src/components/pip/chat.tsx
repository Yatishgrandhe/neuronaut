"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Square } from "lucide-react";
import { LIMITS, type PipMode } from "@/lib/pip-protocol";
import { PipSticker } from "../notebook";
import { PipAnswer, type AnswerActions } from "../pip-answer";
import { PIP_NOTICE, usePipChat, type PipTurn } from "../use-pip-chat";
import { useCore } from "./core";
import "@/app/ask/ask.css";

type ChatMode = PipMode | "quiz";
const MODES: { id: ChatMode; label: string; hint: string; placeholder: string }[] = [
  { id: "explain", label: "Explain", hint: "Ask a question and get a short answer from the lessons.", placeholder: "Ask about AI, prompts or a lesson" },
  { id: "hint", label: "Hint", hint: "One hint at a time. Pip won't give you the answer.", placeholder: "What are you stuck on?" },
  { id: "quiz", label: "Quiz me", hint: "One multiple-choice question on a lesson you pick.", placeholder: "" },
  { id: "teach", label: "Teach Pip", hint: "Explain an idea in your own words. Pip checks it against the lesson.", placeholder: "Explain it in your own words" },
];
const STARTERS: Record<PipMode, string[]> = {
  explain: [
    "How can I tell if a citation from a chatbot is real?",
    "Why do chatbots sound confident when they're wrong?",
    "Is it okay to use AI to brainstorm for an essay?",
    "What's the difference between AI and machine learning?",
  ],
  hint: ["Is a spam filter narrow AI or generative AI?", "My prompt keeps getting a generic answer. What should I change?"],
  teach: ["A hallucination is when", "Lateral reading means", "A model learns by"],
};

/** Height of whatever covers the bottom of the page (a phone keyboard that doesn't resize it), as --pip-kb. */
function useKeyboardInset() {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const root = document.documentElement;
    const set = () => {
      // Pinch zoom shrinks the visual viewport too: that isn't a keyboard.
      const kb = vv.scale > 1.01 ? 0 : Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      root.style.setProperty("--pip-kb", `${kb > 80 ? Math.round(kb) : 0}px`);
    };
    set();
    vv.addEventListener("resize", set);
    vv.addEventListener("scroll", set);
    return () => {
      vv.removeEventListener("resize", set);
      vv.removeEventListener("scroll", set);
      root.style.removeProperty("--pip-kb");
    };
  }, []);
}

/**
 * The Ask Pip conversation, used by /ask (the page scrolls) and by the lesson drawer (its own log
 * scrolls). Both show the same chat, which is kept for this browser tab.
 */
export function PipChat({
  variant,
  lesson,
  seed = "",
  intro,
  aside,
}: {
  variant: "page" | "drawer";
  lesson?: { id: string; title: string };
  /** Text to put in the box to begin with. */
  seed?: string;
  intro: ReactNode;
  /** Drawn beside the chat on a wide page. */
  aside?: (turns: PipTurn[]) => ReactNode;
}) {
  const { turns, error, announce, send, quizMe, pick, stop, retry, clear, busy } = usePipChat();
  const core = useCore();
  const uid = useId();
  const [mode, setMode] = useState<ChatMode>("explain");
  const [draft, setDraft] = useState(seed);
  // The lesson chosen in Quiz me and Teach Pip. The lesson the student came from is chosen to begin with.
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = picked ?? lesson?.id ?? "f1-what-is-ai";
  const box = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLFormElement>(null);
  useKeyboardInset();

  /* ---- Following the answer: only while the reader is already at the bottom ---- */
  const pinned = useRef(true);
  const [away, setAway] = useState(false);
  /** How far the end of the chat is below the visible part (negative: above it). */
  const below = useCallback(() => {
    if (!end.current || !bar.current) return 0;
    const limit = variant === "drawer" ? log.current!.getBoundingClientRect().bottom : Math.min(bar.current.getBoundingClientRect().top, window.innerHeight);
    return end.current.getBoundingClientRect().bottom - limit;
  }, [variant]);
  const follow = useCallback(() => {
    const d = below();
    if (d > 0) (variant === "drawer" ? log.current! : window).scrollBy({ top: d, behavior: "instant" });
  }, [below, variant]);
  useEffect(() => {
    const target = variant === "drawer" ? log.current! : window;
    const onScroll = () => {
      const d = below();
      pinned.current = d < 24;
      setAway(d > 160);
    };
    target.addEventListener("scroll", onScroll, { passive: true });
    return () => target.removeEventListener("scroll", onScroll);
  }, [below, variant]);
  useLayoutEffect(() => {
    if (turns.length && pinned.current) follow();
  }, [turns, follow]);

  /* ---- Asking ---- */
  const ask = useCallback(
    async (text: string, how: PipMode) => {
      if (!text.trim() || busy) return;
      setDraft("");
      pinned.current = true;
      const kept = await send(text, how, how === "teach" ? chosen : lesson?.id);
      if (!kept) setDraft((d) => d || text); // nothing came back: don't lose what they typed
    },
    [busy, chosen, lesson?.id, send],
  );
  const quiz = useCallback(
    (id: string) => {
      const l = core?.getLesson(id);
      if (!l || busy) return;
      pinned.current = true;
      void quizMe({ id: l.id, title: l.title });
    },
    [busy, core, quizMe],
  );
  const submit = () => (mode === "quiz" ? quiz(chosen) : void ask(draft, mode));

  const actions = useMemo<AnswerActions>(
    () => ({
      onRetry: () => {
        pinned.current = true;
        retry();
      },
      onAsk: (q) => void ask(q, mode === "quiz" ? "explain" : mode),
      onPick: pick,
      onAnother: (t) => t.quiz && quiz(t.quiz.lessonId),
      onExplain: (t) => {
        if (!t.quiz) return;
        setMode("explain");
        void ask(`Why is "${t.quiz.options[t.quiz.answer]}" the right answer to that question?`, "explain");
      },
    }),
    [ask, mode, pick, quiz, retry],
  );

  const now = MODES.find((m) => m.id === mode)!;
  const empty = turns.length === 0;
  const lessonSelect = (
    <label className="pip-lesson">
      <span>Lesson</span>
      <select value={chosen} onChange={(e) => setPicked(e.target.value)} disabled={!core}>
        {core ? (
          core.modules.map((m) => (
            <optgroup key={m.id} label={m.title}>
              {m.lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </optgroup>
          ))
        ) : (
          <option value={chosen}>Loading lessons</option>
        )}
      </select>
    </label>
  );

  return (
    <div className={`pip-chat pip-chat-${variant}`} data-empty={empty || undefined}>
      <div ref={log} className="pip-log" aria-busy={busy} {...(variant === "drawer" ? { tabIndex: 0, role: "region", "aria-label": "Chat with Pip" } : {})}>
        {empty ? (
          <div className="pip-empty">
            {intro}
            {mode === "quiz" ? null : (
              <ul className="pip-starters" aria-label={mode === "teach" ? "Ways to begin" : "Example questions"}>
                {STARTERS[mode].slice(0, variant === "drawer" ? 3 : 4).map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => {
                        if (mode !== "teach") return void ask(s, mode);
                        setDraft(`${s} `);
                        box.current?.focus();
                      }}
                    >
                      {s}
                      {mode === "teach" ? " …" : ""}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <>
            {turns.map((t, i) =>
              t.role === "assistant" ? (
                <div key={i} className="pip-msg pip-msg-pip">
                  <span className="pip-avatar" aria-hidden="true">
                    <PipSticker size={30} rotate={0} />
                  </span>
                  <div className="pip-msg-body">
                    <h2 className="visually-hidden">Pip</h2>
                    <PipAnswer turn={t} last={i === turns.length - 1} busy={busy} actions={actions} />
                  </div>
                </div>
              ) : (
                <div key={i} className="pip-msg pip-msg-you">
                  <h2 className="visually-hidden">You asked</h2>
                  <p>{t.content}</p>
                </div>
              ),
            )}
            {busy ? null : (
              <button type="button" className="pip-link pip-clear" onClick={clear}>
                Start a new chat
              </button>
            )}
          </>
        )}
        <div ref={end} className="pip-end" />
      </div>
      {aside ? <aside className="pip-aside">{aside(turns)}</aside> : null}
      {/* The whole reply is read once, when it is finished, not piece by piece. */}
      <p className="visually-hidden" role="status">
        {announce}
      </p>

      <form
        ref={bar}
        className="pip-bar"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) submit();
        }}
      >
        {away ? (
          <button
            type="button"
            className="pip-jump"
            onClick={() => {
              pinned.current = true;
              follow();
              setAway(false);
            }}
          >
            <ArrowDown size={16} aria-hidden />
            Latest
          </button>
        ) : null}
        {error ? (
          <p className="pip-error" role="alert">
            {error.message}
          </p>
        ) : null}
        <div className="pip-bar-in">
          <fieldset className="pip-modes" aria-describedby={`${uid}-hint`}>
            <legend className="visually-hidden">How Pip should help</legend>
            {MODES.map((m) => (
              <label key={m.id}>
                <input type="radio" name={`${uid}-mode`} value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} />
                <span>{m.label}</span>
              </label>
            ))}
          </fieldset>
          <p id={`${uid}-hint`} className="pip-mode-hint">
            {now.hint}
          </p>
          {mode === "teach" || mode === "quiz" ? lessonSelect : null}
          {mode === "quiz" ? (
            <button
              type="button"
              className={busy ? "btn btn-ghost pip-quiz-go" : "btn btn-primary pip-quiz-go"}
              onClick={busy ? stop : () => quiz(chosen)}
              aria-disabled={!busy && !core ? true : undefined}
            >
              {busy ? "Stop" : "Ask me a question"}
            </button>
          ) : (
            <div className="pip-input">
              <label className="visually-hidden" htmlFor={`${uid}-ask`}>
                {mode === "teach" ? "Your explanation" : "Your question for Pip"}
              </label>
              <textarea
                id={`${uid}-ask`}
                ref={box}
                rows={1}
                maxLength={LIMITS.question}
                placeholder={now.placeholder}
                enterKeyHint="send"
                value={draft}
                aria-describedby={`${uid}-note`}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    if (!busy) submit();
                  }
                }}
              />
              {/* One button for both jobs, so keyboard focus stays put when Send turns into Stop. */}
              <button
                type="button"
                className="pip-send"
                aria-label={busy ? "Stop Pip's answer" : "Send"}
                aria-disabled={!busy && !draft.trim() ? true : undefined}
                onClick={busy ? stop : submit}
              >
                {busy ? <Square size={12} fill="currentColor" aria-hidden /> : <ArrowUp size={18} strokeWidth={2.4} aria-hidden />}
              </button>
            </div>
          )}
        </div>
        <p id={`${uid}-note`} className="pip-note">
          Pip can be wrong, so check answers against the lessons. {PIP_NOTICE}
          {variant === "drawer" && lesson ? (
            <>
              {" "}
              <Link href={`/ask?lesson=${lesson.id}`}>Open the full page</Link>
            </>
          ) : null}
        </p>
      </form>
    </div>
  );
}
