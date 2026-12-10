"use client";

import Link from "next/link";
import { XP } from "@neuronaut/core";
import type { SampleQuestion } from "../home-sky/content";
import { useQuestion } from "../home-sky/home-question";
import { RedPen } from "../notebook";

/**
 * The real first question of lesson 1.1 as a lesson card, answerable in place. Nothing is saved.
 * Keyboard and radio-group behaviour come from useQuestion (arrows move, Enter/Space or 1-4/A-D
 * answer). Right and wrong are marked with a red-pen tick or cross AND said in words, never by
 * colour alone; the explanation is announced (aria-live).
 */
export function HeroQuestion({ q }: { q: SampleQuestion }) {
  const { id, done, right, option, reset } = useQuestion(q);

  return (
    <div className="h5-card h5-q" data-done={done || undefined}>
      <div className="h5-q-top">
        <span className="h5-chip">Lesson {q.lessonN}</span>
        <span className="h5-q-count">
          Question <span className="num">{q.index}</span> of <span className="num">{q.total}</span>
        </span>
        <span className="h5-q-bar" aria-hidden="true">
          {Array.from({ length: q.total }, (_, i) => (
            <span key={i} data-on={i < q.index - 1 || (i === q.index - 1 && done) ? "" : undefined} />
          ))}
        </span>
      </div>
      <p className="h5-q-prompt" id={`${id}-q`}>
        {q.prompt}
      </p>

      <div className="h5-opts" role="radiogroup" aria-labelledby={`${id}-q`}>
        {q.options.map((o, i) => {
          const props = option(i);
          const state = props["data-state"];
          return (
            <button key={o} {...props} className="h5-opt">
              <span className="h5-key" aria-hidden="true">
                {String.fromCharCode(65 + i)}
              </span>
              <span className="h5-opt-text">{o}</span>
              {state === "right" && (
                <span className="h5-tag">
                  Right answer <RedPen shape="check" draw="now" color="var(--ok)" />
                </span>
              )}
              {state === "wrong" && (
                <span className="h5-tag">
                  Your pick <RedPen shape="x" draw="now" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="h5-q-feedback" aria-live="polite">
        {done ? (
          <>
            <p className="h5-q-explain" data-right={right || undefined}>
              <strong>{right ? "Right." : "Not quite."}</strong> {q.explain}
              {right ? <span className="h5-xp num"> +{XP.correctFirstTry} xp</span> : null}
            </p>
            <p className="h5-q-next">
              <Link href={q.href} className="link">
                Keep going in lesson {q.lessonN}
              </Link>
              <button type="button" className="h5-again" onClick={reset}>
                Try again
              </button>
            </p>
          </>
        ) : (
          <p className="h5-q-hint">Miss one in a lesson and it comes back at the end, then again in Review.</p>
        )}
      </div>
    </div>
  );
}
