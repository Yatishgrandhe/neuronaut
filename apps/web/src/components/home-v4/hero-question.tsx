"use client";

import Link from "next/link";
import { XP } from "@neuronaut/core";
import type { SampleQuestion } from "../home-sky/content";
import { useQuestion } from "../home-sky/home-question";
import { Note, RedPen, Sheet } from "../notebook";

/**
 * The real first question of lesson 1.1 on a notebook sheet, answerable in place. Nothing is saved.
 * Keyboard and radio-group behaviour come from useQuestion (arrows move, Enter/Space or 1-4/A-D answer).
 * Right: a green check drawn in the margin and a green border. Wrong: a red-pen circle around your
 * pick and a handwritten note with the reason. Both are also said in words, never by colour alone.
 */
export function HeroQuestion({ q }: { q: SampleQuestion }) {
  const { id, done, right, option, reset } = useQuestion(q);

  return (
    <Sheet className="qz" data-done={done || undefined}>
      <p className="qz-count">
        Lesson {q.lessonN} · Question <span className="num">{q.index}</span> of <span className="num">{q.total}</span>
      </p>
      <p className="qz-prompt" id={`${id}-q`}>
        {q.prompt}
      </p>

      <div className="qz-opts" role="radiogroup" aria-labelledby={`${id}-q`}>
        {q.options.map((o, i) => {
          const props = option(i);
          const state = props["data-state"];
          return (
            <div key={o} className="qz-row">
              {state === "right" && <RedPen shape="check" draw="now" color="var(--ok)" className="qz-check" />}
              <button {...props} className="qz-opt">
                <span className="qz-key" aria-hidden="true">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="qz-text">{o}</span>
                {state === "right" && <span className="qz-tag">Right answer</span>}
                {state === "wrong" && <span className="qz-tag">Your pick</span>}
                {state === "wrong" && <RedPen shape="circle" draw="now" className="qz-circle" />}
              </button>
            </div>
          );
        })}
      </div>

      <div className="qz-feedback" aria-live="polite">
        {done ? (
          <>
            {right ? (
              <>
                <Note as="span" tone="redpen" rotate={-3} className="qz-xp">
                  +{XP.correctFirstTry} xp
                </Note>
                <p className="qz-explain">
                  <strong>Right.</strong> {q.explain}
                </p>
              </>
            ) : (
              <Note tone="redpen" rotate={-1} className="qz-why">
                Not quite. {q.explain}
              </Note>
            )}
            <p className="qz-next">
              <Link href={q.href} className="link">
                Keep going <span aria-hidden="true">→</span>
              </Link>
              <button type="button" className="qz-again" onClick={reset}>
                Try again
              </button>
            </p>
          </>
        ) : (
          <p className="qz-hint">Miss one in a lesson and it comes back at the end, then again in Review.</p>
        )}
      </div>
    </Sheet>
  );
}
