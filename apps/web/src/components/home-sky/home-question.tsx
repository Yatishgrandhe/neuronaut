"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, X } from "lucide-react";
import type { SampleQuestion } from "./content";

/**
 * A real multiple-choice question from the course, answerable in place. Nothing is saved or scored.
 *
 * Keyboard: the options are a radio group with one tab stop. Arrow keys move between options without
 * answering (this is a quiz, so moving must not commit); Enter or Space answers. Right and wrong are
 * shown with an icon and words, not colour alone.
 *
 * `variant="hero"` draws it as a lesson-player card: lesson label, progress segments, "Question 1 of 5".
 */
export function HomeQuestion({ q, variant = "section" }: { q: SampleQuestion; variant?: "hero" | "section" }) {
  const [pick, setPick] = useState<number | null>(null);
  const [focusIx, setFocusIx] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const done = pick !== null;
  const right = pick === q.answer;

  const move = (to: number) => {
    const n = q.options.length;
    const next = (to + n) % n;
    setFocusIx(next);
    refs.current[next]?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      move(i + 1);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      move(i - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      move(0);
    } else if (e.key === "End") {
      e.preventDefault();
      move(q.options.length - 1);
    }
  };

  const answer = (i: number) => {
    if (done) return;
    setPick(i);
    setFocusIx(i);
  };

  const reset = () => {
    setPick(null);
    requestAnimationFrame(() => refs.current[focusIx]?.focus());
  };

  return (
    <div className="home-sky-sq" data-variant={variant} data-done={done || undefined}>
      {variant === "hero" ? (
        <div className="home-sky-sq-head">
          <p className="home-sky-sq-lesson">
            <span className="home-sky-sq-lesson-n">Lesson {q.lessonN}</span> {q.lessonTitle}
          </p>
          <div className="home-sky-sq-bar" aria-hidden>
            {Array.from({ length: q.total }, (_, i) => (
              <span key={i} data-on={i < q.index - 1 || (i === q.index - 1 && done) ? "" : undefined} data-now={i === q.index - 1 ? "" : undefined} />
            ))}
          </div>
          <p className="home-sky-sq-count">
            Question {q.index} of {q.total}
          </p>
        </div>
      ) : (
        <p className="home-sky-sq-label">
          From lesson {q.lessonN}, {q.lessonTitle}
        </p>
      )}

      <p className="home-sky-sq-prompt" id={`${id}-q`}>
        {q.prompt}
      </p>

      <div className="home-sky-sq-options" role="radiogroup" aria-labelledby={`${id}-q`}>
        {q.options.map((o, i) => {
          const state = done ? (i === q.answer ? "right" : i === pick ? "wrong" : "idle") : "idle";
          return (
            <button
              key={o}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={pick === i}
              aria-disabled={done || undefined}
              tabIndex={i === focusIx ? 0 : -1}
              data-state={state}
              onClick={() => answer(i)}
              onKeyDown={(e) => onKey(e, i)}
              onFocus={() => setFocusIx(i)}
            >
              <span className="home-sky-sq-key" aria-hidden>
                {state === "right" ? <Check size={16} strokeWidth={2.6} /> : state === "wrong" ? <X size={16} strokeWidth={2.6} /> : String.fromCharCode(65 + i)}
              </span>
              <span className="home-sky-sq-text">{o}</span>
              {state === "right" && <span className="home-sky-sq-tag">Right answer</span>}
              {state === "wrong" && <span className="home-sky-sq-tag">Your pick</span>}
            </button>
          );
        })}
      </div>

      <div className="home-sky-sq-feedback" aria-live="polite">
        {done ? (
          <>
            <p>
              <strong>{right ? "Right." : "Not quite."}</strong> {q.explain}
            </p>
            <p className="home-sky-sq-next">
              {variant === "hero" ? (
                <Link href={q.href} className="home-sky-sq-go">
                  Continue in lesson {q.lessonN} <span aria-hidden>→</span>
                </Link>
              ) : (
                <Link href={q.href} className="home-sky-sq-go">
                  Open lesson {q.lessonN} <span aria-hidden>→</span>
                </Link>
              )}
              <button type="button" className="home-sky-sq-again" onClick={reset}>
                Try again
              </button>
            </p>
          </>
        ) : variant === "hero" ? (
          <p className="home-sky-sq-hint">In a lesson, a question you miss comes back at the end, then again in Review.</p>
        ) : null}
      </div>
    </div>
  );
}
