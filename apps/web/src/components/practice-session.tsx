"use client";

import Link from "next/link";
import { useState } from "react";
import {
  PRACTICE_SIZE,
  PRACTICE_XP,
  allLessons,
  completePractice,
  dayKey,
  masteryLabel,
  practiceQueue,
  resolveReviewKey,
} from "@neuronaut/core";
import { PipSticker, Sheet } from "./notebook";
import { StartCta } from "./onboarding/start-cta";
import { useProgress } from "./progress";
import { Runner, type RunItem } from "./runner";

const pct = (p: number) => `${Math.round(p * 100)}%`;
const title = (id: string) => allLessons.find((l) => l.id === id)?.title ?? id;

/** Adaptive practice: questions from the lessons you know least, chosen by the mastery model. */
export function PracticeSession() {
  const { state, setState, ready } = useProgress();
  const [items, setItems] = useState<RunItem[] | null>(null);
  const [changes, setChanges] = useState<{ id: string; from: number; to: number }[] | null>(null);

  const queue = ready ? practiceQueue(state, dayKey()) : [];
  const focus = [...new Set(queue.map((q) => q.lessonId))];

  if (items) {
    return (
      <Runner
        items={items}
        exitHref="/practice"
        noun="Card"
        stack
        xp={{ first: PRACTICE_XP, retry: 0 }}
        onFinish={(results) => {
          const r = completePractice(state, results.map((x) => ({ key: x.key, correct: !x.retried })));
          setState(r.state);
          setChanges(Object.entries(r.before).map(([id, from]) => ({ id, from, to: r.state.mastery[id] ?? from })));
          setItems(null);
        }}
      />
    );
  }

  return (
    <div className="wrap review-page">
      <header className="page-head">
        <h1>Practice</h1>
        <p className="lede">
          {PRACTICE_SIZE} questions picked from the lessons you know least. Each answer updates your mastery estimate, and a miss
          goes into Review.
        </p>
      </header>

      <div className="deck-row">
      <div className="deck">
        <Sheet className="index-card" data-stack={ready ? Math.min(2, Math.max(0, queue.length - 1)) : 0}>
          {changes ? (
            <div className="practice-result" role="status">
              <h2>Practice done</h2>
              <ul className="mastery-changes">
                {changes.map((c) => (
                  <li key={c.id}>
                    <span>{title(c.id)}</span>
                    <span className="num" data-up={c.to >= c.from}>
                      {c.to >= c.from ? "Up" : "Down"}: {pct(c.from)} to {pct(c.to)} <span className="muted">({masteryLabel(c.to)})</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {!ready ? null : queue.length ? (
            <>
              {changes ? <h3 className="deck-h">Another round?</h3> : <h2>Your practice set is ready</h2>}
              <p className="deck-sub num">
                {queue.length} cards, about {Math.max(1, Math.round(queue.length * 0.6))} minutes. Focus: {focus.map(title).join(", ")}.
              </p>
              <div className="deck-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => {
                    setChanges(null);
                    setItems(queue.flatMap((q) => {
                      const r = resolveReviewKey(q.key);
                      return r ? [{ key: q.key, exercise: r.exercise }] : [];
                    }));
                  }}
                >
                  Start practice
                </button>
                <Link className="link deck-link" href="/how-we-built-it#mastery">
                  How the questions are chosen
                </Link>
              </div>
            </>
          ) : (
            <>
              <h2>Finish a lesson to open practice</h2>
              <p className="deck-sub">Practice only uses lessons you have finished, so it never spoils a new one.</p>
              <div className="deck-actions">
                <StartCta />
                <Link className="link deck-link" href="/practice/flashcards">
                  Try flashcards now
                </Link>
              </div>
            </>
          )}
          <PipSticker pose={changes ? "happy" : "idle"} size={72} rotate={5} className="deck-pip" />
        </Sheet>
        <p className="study-keys">Keys: 1 to 4 or A to D pick an answer. Enter checks it, then moves to the next card.</p>
      </div>
      <aside className="panel deck-side" aria-labelledby="pr-more">
        <h2 id="pr-more">Other ways to study</h2>
        <ul>
          <li>
            <strong>
              <Link className="link" href="/practice/flashcards">
                Flashcards
              </Link>
            </strong>
            Flip through every lesson&rsquo;s big ideas. Open from day one.
          </li>
          <li>
            <strong>
              <Link className="link" href="/practice/match">
                Match
              </Link>
            </strong>
            Pair terms with their meaning against the clock.
          </li>
          <li>
            <strong>
              <Link className="link" href="/review">
                Review
              </Link>
            </strong>
            The questions you missed, on the day they&rsquo;re due.
          </li>
        </ul>
      </aside>
      </div>
    </div>
  );
}
