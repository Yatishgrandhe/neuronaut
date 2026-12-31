"use client";

import Link from "next/link";
import { useId } from "react";
import { Check, X } from "lucide-react";
import type { AnswerActions } from "../pip-answer";
import type { PipTurn } from "../use-pip-chat";

const KEYS = "ABCD";

/** One multiple-choice question in the chat. Practice only: it never touches progress, XP or mastery. */
export function QuizCard({ turn, quiz, last, busy, actions }: { turn: PipTurn; quiz: NonNullable<PipTurn["quiz"]>; last: boolean; busy: boolean; actions: AnswerActions }) {
  const id = useId();
  const answered = quiz.picked !== undefined;
  const right = quiz.picked === quiz.answer;
  return (
    <div className="pip-answer pip-quiz">
      {turn.notice ? <p className="pip-cut">{turn.notice} Here is one of the lesson&rsquo;s own questions.</p> : null}
      <p className="pip-from">{quiz.by === "ai" ? "Written by AI, not checked by a teacher" : "From the lesson, not written by AI"}</p>
      <p id={id} className="pip-quiz-q">
        {quiz.question}
      </p>
      <div role="group" aria-labelledby={id} className="pip-options">
        {quiz.options.map((o, i) => {
          const state = !answered ? undefined : i === quiz.answer ? "right" : i === quiz.picked ? "wrong" : "other";
          return (
            <button key={o} type="button" data-state={state} aria-disabled={answered || undefined} onClick={() => !answered && actions.onPick(turn, i)}>
              <span className="pip-key" aria-hidden="true">
                {state === "right" ? <Check size={16} strokeWidth={2.5} /> : state === "wrong" ? <X size={16} strokeWidth={2.5} /> : KEYS[i]}
              </span>
              <span>
                {o}
                {state === "right" ? <span className="visually-hidden"> (correct answer)</span> : null}
                {state === "wrong" ? <span className="visually-hidden"> (your answer, not correct)</span> : null}
              </span>
            </button>
          );
        })}
      </div>
      <div role="status" className="pip-feedback">
        {answered ? (
          <p>
            <strong>{right ? "That's right." : "Not quite."}</strong> {right ? "" : `The answer is "${quiz.options[quiz.answer]}". `}
            {quiz.explanation}
          </p>
        ) : null}
      </div>
      {answered && last ? (
        <ul className="pip-next" aria-label="Next">
          <li>
            <button type="button" onClick={() => actions.onAnother(turn)} disabled={busy}>
              Another question
            </button>
          </li>
          <li>
            <button type="button" onClick={() => actions.onExplain(turn)} disabled={busy}>
              Explain it more
            </button>
          </li>
        </ul>
      ) : null}
      <p className="pip-quiz-note">
        Practice only. Lesson:{" "}
        <Link href={`/lesson/${quiz.lessonId}`} className="pip-chip">
          {quiz.lesson}
        </Link>
      </p>
    </div>
  );
}
