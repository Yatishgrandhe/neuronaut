"use client";

import { useEffect } from "react";
import type { SampleQuestion } from "../home-sky/content";
import { useQuestion } from "../home-sky/home-question";
import { RedPen } from "../notebook";

export type WarmupQuestion = SampleQuestion & { lessonId: string; questionId: string; unitN: number };

/**
 * One warm-up question as a lesson card. The radio group and its keys come from useQuestion
 * (arrows move, Enter/Space or 1-4/A-D answer). Feedback is instant: a red-pen tick or cross on
 * the option, the same thing in words, and the lesson's own explanation (announced).
 * The answer goes to `onAnswer` only: nothing here touches progress, XP, streak or review.
 * The question itself is the step's <h1>, drawn by the flow just above this.
 */
export function Warmup({
  q,
  saved,
  onAnswer,
}: {
  q: WarmupQuestion;
  saved: number | null;
  onAnswer: (pick: number, correct: boolean) => void;
}) {
  const { id, pick, done, right, option } = useQuestion(q, saved);

  useEffect(() => {
    if (pick !== null && pick !== saved) onAnswer(pick, pick === q.answer);
  }, [pick, saved, q.answer, onAnswer]);

  return (
    <div className="ob-q" data-done={done || undefined}>
      <div className="ob-opts" role="radiogroup" aria-label={q.prompt} id={id}>
        {q.options.map((o, i) => {
          const props = option(i);
          const state = props["data-state"];
          return (
            <button key={o} {...props} className="ob-opt">
              <span className="ob-key" aria-hidden="true">
                {String.fromCharCode(65 + i)}
              </span>
              <span className="ob-opt-text">{o}</span>
              {state === "right" && (
                <span className="ob-tag">
                  Right answer <RedPen shape="check" draw="now" color="var(--ok)" />
                </span>
              )}
              {state === "wrong" && (
                <span className="ob-tag">
                  Your pick <RedPen shape="x" draw="now" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="ob-feedback" aria-live="polite" data-state={!done ? undefined : right ? "right" : "wrong"}>
        {!done ? (
          <p className="ob-q-hint">Keys 1 to 4 or A to D answer. A guess is fine: this one isn&rsquo;t scored.</p>
        ) : right ? (
          <>
            <p className="ob-explain">
              <strong>Right.</strong> {q.explain}
            </p>
            <p className="ob-q-note">
              That&rsquo;s from lesson {q.lessonN}, {q.lessonTitle}.
            </p>
          </>
        ) : (
          <>
            <p className="ob-explain">
              <strong>Not quite.</strong> {q.explain}
            </p>
            <p className="ob-q-note">
              No score here, and missing it is useful: lesson {q.lessonN}, {q.lessonTitle}, covers this. I&rsquo;ll mark it on your path.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
