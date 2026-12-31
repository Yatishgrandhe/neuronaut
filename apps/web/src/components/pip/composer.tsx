"use client";

import Link from "next/link";
import { forwardRef, Fragment, memo, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Square } from "lucide-react";
import { LIMITS, type PipMode } from "@/lib/pip-protocol";
import { PIP_NOTICE } from "../use-pip-chat";
import { useCore } from "./core";
import { MODES, type ChatMode } from "./modes";

export interface ComposerHandle {
  /** Put text in the box, focus it and put the caret at the end. */
  fill(text: string): void;
  focus(): void;
}

interface ComposerProps {
  variant: "page" | "drawer";
  mode: ChatMode;
  onMode(m: ChatMode): void;
  /** The lesson chosen in Quiz me and Teach Pip. */
  chosen: string;
  onChoose(lessonId: string): void;
  busy: boolean;
  /** Text to put in the box to begin with. */
  seed?: string;
  error?: string | null;
  /** Resolves false when nothing came back: the text is then put back if the box is still empty. */
  onSend(text: string, mode: PipMode): Promise<boolean>;
  onQuiz(lessonId: string): void;
  onStop(): void;
  /** The end of the chat is out of sight: show the round "go to the end" button. */
  away: boolean;
  onJump(): void;
  /** Drawer: "Open the full page" href. */
  lessonLink?: string;
}

function caretToEnd(el: HTMLTextAreaElement) {
  el.setSelectionRange(el.value.length, el.value.length);
}

/**
 * The bar under the chat: the question box, the four modes and the send button. The draft lives
 * here, so typing never re-renders the messages.
 */
export const Composer = memo(
  forwardRef<ComposerHandle, ComposerProps>(function Composer(
    { mode, onMode, chosen, onChoose, busy, seed = "", error, onSend, onQuiz, onStop, away, onJump, lessonLink },
    ref,
  ) {
    const core = useCore();
    const uid = useId();
    const [draft, setDraft] = useState(seed);
    const box = useRef<HTMLTextAreaElement>(null);
    const moveCaret = useRef(false);

    useImperativeHandle(
      ref,
      () => ({
        fill(text: string) {
          const el = box.current;
          setDraft(text);
          if (!el) return; // Quiz me has no box: the text waits there for Ask me.
          if (el.value === text) {
            el.focus();
            caretToEnd(el);
            return;
          }
          moveCaret.current = true;
          el.focus();
        },
        focus() {
          box.current?.focus();
        },
      }),
      [],
    );

    useLayoutEffect(() => {
      const el = box.current;
      if (!el) return;
      if (moveCaret.current) {
        moveCaret.current = false;
        caretToEnd(el);
      }
      // The textarea grows with CSS field-sizing where the browser has it; only the rest measure it here.
      if (!CSS.supports("field-sizing", "content")) {
        el.style.height = "auto";
        el.style.height = `${el.scrollHeight}px`;
      }
    }, [draft, mode]);

    const submit = () => {
      if (busy) return;
      if (mode === "quiz") {
        if (core) onQuiz(chosen);
        return;
      }
      if (!draft.trim()) return;
      const text = draft;
      setDraft("");
      void onSend(text, mode).then((kept) => {
        if (!kept) setDraft((d) => d || text); // nothing came back: don't lose what they typed
      });
    };

    const now = MODES.find((m) => m.id === mode)!;
    const lessonSelect = (
      <label className="pip-lesson">
        <span>Lesson</span>
        <select value={chosen} onChange={(e) => onChoose(e.target.value)} disabled={!core}>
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
      <form
        className="pip-bar"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {away ? (
          <button type="button" className="pip-jump" data-show aria-label="Go to the end of the chat" onClick={onJump}>
            <ArrowDown size={18} aria-hidden />
          </button>
        ) : null}
        {error ? (
          <p className="pip-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="pip-box" data-mode={mode}>
          {mode === "teach" || mode === "quiz" ? lessonSelect : null}
          {mode === "quiz" ? (
            <p className="pip-quiz-line">One question at a time. It doesn&apos;t change your progress.</p>
          ) : (
            <>
              <label className="visually-hidden" htmlFor={`${uid}-ask`}>
                {mode === "teach" ? "Your explanation" : "Your question for Pip"}
              </label>
              <textarea
                id={`${uid}-ask`}
                ref={box}
                className="pip-text-in"
                rows={1}
                maxLength={LIMITS.question}
                placeholder={now.placeholder}
                enterKeyHint="send"
                value={draft}
                aria-describedby={`${uid}-note`}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  // Enter sends; Shift+Enter is a new line; Enter while an input method is composing is left alone.
                  if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
                  e.preventDefault();
                  submit();
                }}
              />
            </>
          )}
          <div className="pip-box-row">
            <fieldset className="pip-modes">
              <legend className="visually-hidden">How Pip should help</legend>
              {MODES.map((m) => (
                <Fragment key={m.id}>
                  <label title={m.hint}>
                    <input
                      type="radio"
                      name={`${uid}-mode`}
                      value={m.id}
                      checked={mode === m.id}
                      aria-describedby={`${uid}-hint-${m.id}`}
                      onChange={() => onMode(m.id)}
                    />
                    <span>{m.label}</span>
                  </label>
                  <span id={`${uid}-hint-${m.id}`} className="visually-hidden">
                    {m.hint}
                  </span>
                </Fragment>
              ))}
            </fieldset>
            {/* One button for both jobs, so keyboard focus stays put when Send turns into Stop. */}
            {mode === "quiz" ? (
              <button
                type="button"
                className={busy ? "btn btn-ghost pip-quiz-go" : "btn btn-primary pip-quiz-go"}
                onClick={busy ? onStop : submit}
                aria-disabled={!busy && !core ? true : undefined}
              >
                {busy ? "Stop" : "Ask me"}
              </button>
            ) : (
              <button
                type="button"
                className="pip-send"
                aria-label={busy ? "Stop Pip's answer" : "Send"}
                aria-disabled={!busy && !draft.trim() ? true : undefined}
                onClick={busy ? onStop : submit}
              >
                {busy ? <Square size={12} fill="currentColor" aria-hidden /> : <ArrowUp size={18} strokeWidth={2.4} aria-hidden />}
              </button>
            )}
          </div>
        </div>
        <p id={`${uid}-note`} className="pip-note">
          Pip can be wrong, so check the lessons. {PIP_NOTICE}
          {lessonLink ? (
            <>
              {" "}
              <Link href={lessonLink}>Open the full page</Link>
            </>
          ) : null}
        </p>
      </form>
    );
  }),
);
