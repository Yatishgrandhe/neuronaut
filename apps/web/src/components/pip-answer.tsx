"use client";

import Link from "next/link";
import { memo, useState } from "react";
import { Check, Copy, RotateCcw } from "lucide-react";
import { Markdown } from "./pip/markdown";
import { QuizCard } from "./pip/quiz-card";
import type { PipTurn } from "./use-pip-chat";

export interface AnswerActions {
  onRetry: () => void;
  onAsk: (question: string) => void;
  onPick: (turn: PipTurn, option: number) => void;
  onExplain: (turn: PipTurn) => void;
  onAnother: (turn: PipTurn) => void;
}

const CUT = {
  failed: "Pip's answer was cut off.",
  stopped: "You stopped this answer.",
  long: "This answer reached its length limit.",
};

/**
 * One reply from Pip: an AI answer, a quiz question, or lesson text when the AI is unavailable. Only
 * the reply being written changes while it streams, so the others are not drawn again.
 */
export const PipAnswer = memo(function PipAnswer({ turn, last, busy, actions }: { turn: PipTurn; last: boolean; busy: boolean; actions: AnswerActions }) {
  if (turn.quiz) return <QuizCard turn={turn} quiz={turn.quiz} last={last} busy={busy} actions={actions} />;
  if (turn.passages) return <LessonText turn={turn} last={last} busy={busy} onRetry={actions.onRetry} />;
  return (
    <div className="pip-answer">
      {turn.content ? (
        <div className="pip-text">
          <Markdown text={turn.content} />
        </div>
      ) : (
        <p className="pip-wait">
          <span className="pa-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="visually-hidden">Pip is working on it</span>
        </p>
      )}
      {turn.done && turn.content ? (
        <>
          {turn.cut ? (
            <p className="pip-cut">
              {CUT[turn.cut]}
              {last && turn.cut !== "long" ? (
                <button type="button" className="pip-link" onClick={actions.onRetry} disabled={busy}>
                  Try again
                </button>
              ) : null}
            </p>
          ) : null}
          <div className="pip-foot">
            {turn.lessons?.length ? (
              <div className="pip-used">
                <span>From the lessons</span>
                {turn.lessons.slice(0, 3).map((l) => (
                  <Link key={l.id} href={`/lesson/${l.id}`} className="pip-chip">
                    {l.title}
                  </Link>
                ))}
              </div>
            ) : null}
            <div className="pip-tools">
              <span className="pip-by">Written by AI (Claude)</span>
              <CopyButton text={turn.content} />
              {last && !turn.cut ? (
                <button type="button" className="pip-tool" onClick={actions.onRetry} disabled={busy} aria-label="Ask again for a different answer">
                  <RotateCcw size={14} aria-hidden />
                  Retry
                </button>
              ) : null}
            </div>
          </div>
          {last && turn.followUps?.length ? (
            <ul className="pip-next" aria-label="Ask next">
              {turn.followUps.map((f) => (
                <li key={f}>
                  <button type="button" onClick={() => actions.onAsk(f)} disabled={busy}>
                    {f}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
    </div>
  );
});

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };
  return (
    <>
      <button type="button" className="pip-tool" onClick={copy} aria-label="Copy answer">
        {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
        {copied ? "Copied" : "Copy"}
      </button>
      <span className="visually-hidden" role="status">
        {copied ? "Answer copied" : ""}
      </span>
    </>
  );
}

function LessonText({ turn, last, busy, onRetry }: { turn: PipTurn; last: boolean; busy: boolean; onRetry: () => void }) {
  const found = turn.passages ?? [];
  return (
    <div className="pip-answer">
      <p className="pip-cut">
        {turn.notice}
        {last ? (
          <button type="button" className="pip-link" onClick={onRetry} disabled={busy}>
            Try again
          </button>
        ) : null}
      </p>
      {found.length ? (
        <>
          <p className="pip-from">Taken word for word from the lessons, not written by AI:</p>
          {found.map((p) => (
            <blockquote key={p.lessonId + p.title} className="pip-passage">
              <p className="pip-passage-h">{p.title}</p>
              <p>{p.text}</p>
              <footer>
                <Link href={`/lesson/${p.lessonId}`}>{p.lesson}</Link>
              </footer>
            </blockquote>
          ))}
        </>
      ) : (
        <p>
          No lesson matches that question closely. <Link href="/learn">Look through the lessons</Link> instead.
        </p>
      )}
    </div>
  );
}
