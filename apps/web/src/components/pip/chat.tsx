"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SquarePen } from "lucide-react";
import type { PipMode } from "@/lib/pip-protocol";
import { PipSticker } from "../notebook";
import type { AnswerActions } from "../pip-answer";
import { usePipChat } from "../use-pip-chat";
import { useCore } from "./core";
import { Composer, type ComposerHandle } from "./composer";
import { STARTERS, type ChatMode } from "./modes";
import { Thread } from "./thread";
import { useChatScroll } from "./use-chat-scroll";
import "@/app/ask/ask.css";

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
}: {
  variant: "page" | "drawer";
  lesson?: { id: string; title: string };
  /** Text to put in the box to begin with. */
  seed?: string;
  /** Shown instead of the messages until the first question. */
  intro: ReactNode;
}) {
  const { turns, error, announce, send, quizMe, pick, stop, retry, clear, busy } = usePipChat();
  const core = useCore();
  const [mode, setMode] = useState<ChatMode>("explain");
  // The lesson chosen in Quiz me and Teach Pip. The lesson the student came from is chosen to begin with.
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = picked ?? lesson?.id ?? "f1-what-is-ai";
  const lessonId = lesson?.id;
  const log = useRef<HTMLDivElement>(null);
  const composer = useRef<ComposerHandle>(null);
  useKeyboardInset();

  // The latest values, read by callbacks that keep the same identity. Memoised children (the composer,
  // the messages) then do not re-render while an answer streams or while the reader types.
  const live = useRef({ busy, chosen, lessonId, mode, core, send, quizMe, pick, stop, retry, clear });
  useLayoutEffect(() => {
    live.current = { busy, chosen, lessonId, mode, core, send, quizMe, pick, stop, retry, clear };
  });

  const empty = turns.length === 0;
  /* ---- Following a question: it moves to the top of the view; the page does not follow the streamed answer ---- */
  const question = useMemo(() => turns.findLast((t) => t.role === "user"), [turns]);
  const { away, toEnd } = useChatScroll({ variant, log, question, busy });

  /* ---- Asking ---- */
  /** Resolves false when nothing came back, so the composer can put the text back. */
  const ask = useCallback(async (text: string, how: PipMode): Promise<boolean> => {
    const v = live.current;
    if (!text.trim() || v.busy) return false;
    return v.send(text, how, how === "teach" ? v.chosen : v.lessonId);
  }, []);
  const quiz = useCallback((id: string) => {
    const v = live.current;
    const l = v.core?.getLesson(id);
    if (!l || v.busy) return;
    void v.quizMe({ id: l.id, title: l.title });
  }, []);
  const onStop = useCallback(() => live.current.stop(), []);
  const chooseLesson = useCallback((id: string) => setPicked(id), []);

  const actions = useMemo<AnswerActions>(
    () => ({
      onRetry: () => live.current.retry(),
      onAsk: (q) => {
        const m = live.current.mode;
        void ask(q, m === "quiz" ? "explain" : m);
      },
      onPick: (t, option) => live.current.pick(t, option),
      onAnother: (t) => {
        if (t.quiz) quiz(t.quiz.lessonId);
      },
      onExplain: (t) => {
        if (!t.quiz) return;
        setMode("explain");
        void ask(`Why is "${t.quiz.options[t.quiz.answer]}" the right answer to that question?`, "explain");
      },
    }),
    [ask, quiz],
  );

  /** A starter: Teach Pip puts it in the box to finish; the other modes ask it straight away. */
  const starter = (s: string) => {
    if (mode === "quiz") return;
    if (mode === "teach") composer.current?.fill(`${s} `);
    else void ask(s, mode);
  };

  const newChat = useCallback(() => {
    if (live.current.busy) return;
    live.current.clear();
    if (variant === "page") window.scrollTo(0, 0);
    composer.current?.focus();
  }, [variant]);
  const newChatButton = (
    <button type="button" className="pip-new" aria-disabled={busy || undefined} onClick={newChat}>
      <SquarePen size={16} aria-hidden />
      New chat
    </button>
  );

  // Slots stay in the same order in both states, so the composer is the same instance and keeps its draft and focus.
  return (
    <div className={`pip-chat pip-chat-${variant}`} data-empty={empty || undefined}>
      {variant === "page" && !empty ? (
        <header className="pip-top">
          <span className="pip-top-pip" aria-hidden="true">
            <PipSticker size={28} rotate={0} />
          </span>
          <h1>Ask Pip</h1>
          {lesson ? <p className="pip-top-about">About: {lesson.title}</p> : null}
          {newChatButton}
        </header>
      ) : null}
      {empty ? <div className="pip-hello">{intro}</div> : null}
      {empty ? null : <Thread turns={turns} busy={busy} actions={actions} logRef={log} variant={variant} />}
      {variant === "drawer" && !empty && !busy ? newChatButton : null}
      {/* The whole reply is read once, when it is finished, not piece by piece. */}
      <p className="visually-hidden" role="status">
        {announce}
      </p>
      <Composer
        ref={composer}
        variant={variant}
        mode={mode}
        onMode={setMode}
        chosen={chosen}
        onChoose={chooseLesson}
        busy={busy}
        seed={seed}
        error={error?.message ?? null}
        onSend={ask}
        onQuiz={quiz}
        onStop={onStop}
        away={away}
        onJump={toEnd}
        lessonLink={variant === "drawer" && lesson ? `/ask?lesson=${lesson.id}` : undefined}
      />
      {empty && mode !== "quiz" ? (
        <ul className="pip-starters" aria-label={mode === "teach" ? "Ways to begin" : "Example questions"}>
          {STARTERS[mode].slice(0, variant === "drawer" ? 3 : 4).map((s) => (
            <li key={s}>
              <button type="button" onClick={() => starter(s)}>
                {s}
                {mode === "teach" ? " …" : ""}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
