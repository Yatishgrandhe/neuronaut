"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  MASTERED,
  MATCH_SIZE,
  PRACTICE_SIZE,
  PRACTICE_XP,
  completePractice,
  dayKey,
  dueReviewKeys,
  flashcards,
  masteryLabel,
  masteryOf,
  practiceQueue,
  resolveReviewKey,
} from "@neuronaut/core";
import { lessonIndex } from "./home-sky/content";
import { StartCta } from "./onboarding/start-cta";
import { useProgress } from "./progress";
import { Runner, type RunItem } from "./runner";
import { StudyArt } from "./study-art";
import "../app/study.css";

/** Rounded down, so a lesson just short of a line never reads as if it had reached it. */
const pct = (p: number) => Math.floor(p * 100 + 1e-6);
const title = (id: string) => lessonIndex[id]?.title ?? id;
const CARDS = flashcards().length;

type Change = { id: string; from: number; to: number };

/** Adaptive practice: questions from the lessons you know least, chosen by the mastery model. */
export function PracticeSession() {
  const { state, setState, ready } = useProgress();
  const [items, setItems] = useState<RunItem[] | null>(null);
  const [result, setResult] = useState<{ changes: Change[]; right: number; of: number } | null>(null);
  const resultH = useRef<HTMLHeadingElement>(null);
  // The run replaces the page; when it ends, start the reader at the result.
  useEffect(() => {
    if (result) resultH.current?.focus();
  }, [result]);

  const today = ready ? dayKey() : "";
  const queue = ready ? practiceQueue(state, today) : [];
  const focus = [...new Set(queue.map((q) => q.lessonId))];
  const due = ready ? dueReviewKeys(state, today).length : 0;

  if (items) {
    return (
      // Quit links to this same page, which would change nothing: end the run here.
      <div className="st-run" onClick={(e) => (e.target as Element).closest(".runner-quit") && setItems(null)}>
        <Runner
          items={items}
          exitHref="/practice"
          noun="Card"
          stack
          xp={{ first: PRACTICE_XP, retry: 0 }}
          onFinish={(results) => {
            const r = completePractice(state, results.map((x) => ({ key: x.key, correct: !x.retried })));
            setState(r.state);
            setResult({
              changes: Object.entries(r.before).map(([id, from]) => ({ id, from, to: r.state.mastery[id] ?? from })),
              right: results.filter((x) => !x.retried).length,
              of: results.length,
            });
            setItems(null);
            window.scrollTo(0, 0);
          }}
        />
      </div>
    );
  }

  const start = () => {
    setResult(null);
    setItems(
      queue.flatMap((q) => {
        const r = resolveReviewKey(q.key);
        return r ? [{ key: q.key, exercise: r.exercise }] : [];
      }),
    );
    window.scrollTo(0, 0);
  };

  return (
    <div className="wrap review-page study-wrap">
      <header className="page-head">
        <h1>Practice</h1>
        <p className="lede">
          {PRACTICE_SIZE} questions from the lessons you know least. Each answer updates your mastery, and a miss goes into Review.
        </p>
      </header>

      <div className="st-lead">
        <div className="st-copy">
          {result ? (
            <div className="st-result" role="status">
              <h2 ref={resultH} tabIndex={-1}>
                {result.right} of {result.of} right first time
              </h2>
              <ul className="st-meters">
                {result.changes.map((c) => (
                  <li key={c.id}>
                    <span className="st-m-t">{title(c.id)}</span>
                    <span className="st-m-v num">
                      {pct(c.from)}% to <strong>{pct(c.to)}%</strong>
                    </span>
                    <Meter from={c.from} to={c.to} />
                    <span className="st-m-s">
                      {pct(c.to) > pct(c.from) ? "Up" : pct(c.to) < pct(c.from) ? "Down" : "No change"}, {masteryLabel(c.to).toLowerCase()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {!ready ? null : queue.length ? (
            result ? (
              <div className="st-actions">
                <button type="button" className="btn btn-primary btn-lg" onClick={start}>
                  Practise {queue.length} more
                </button>
                <Link className="btn-secondary" href="/dashboard">
                  See my progress
                </Link>
              </div>
            ) : (
              <>
                <h2>Your practice set is ready</h2>
                <p className="st-sub num">
                  {queue.length} questions, about {Math.max(1, Math.round(queue.length * 0.6))} minutes, from {focus.length === 1 ? "this lesson" : "these lessons"}:
                </p>
                <ul className="st-meters">
                  {focus.map((id) => {
                    const v = masteryOf(state, id, today);
                    return (
                      <li key={id}>
                        <span className="st-m-t">{title(id)}</span>
                        <span className="st-m-v num">{pct(v)}%</span>
                        <Meter to={v} />
                      </li>
                    );
                  })}
                </ul>
                <div className="st-actions">
                  <button type="button" className="btn btn-primary btn-lg" onClick={start}>
                    Start practice
                  </button>
                  <Link className="btn-secondary" href="/how-we-built-it#mastery">
                    How questions are chosen
                  </Link>
                </div>
              </>
            )
          ) : (
            <>
              <h2>Finish one lesson and practice opens</h2>
              <p className="st-sub">
                It only asks about lessons you have finished, so it never spoils a new one. The more you miss a topic, the more often it
                comes up.
              </p>
              <div className="st-actions">
                <StartCta />
                <Link className="btn-secondary" href="/practice/flashcards">
                  Try flashcards now
                </Link>
              </div>
            </>
          )}
          <p className="study-keys st-keys">Keys: 1 to 4 or A to D pick an answer. Enter checks it, then moves on.</p>
        </div>
        <StudyArt name="practice" priority sizes="(min-width: 1800px) 720px, (min-width: 768px) 50vw, 100vw" />
      </div>

      <section className="st-more" aria-labelledby="pr-more">
        <h2 id="pr-more">Other ways to study</h2>
        <ul className="st-ways">
          <li>
            <Link href="/practice/flashcards">Flashcards</Link>
            <p>Read the front, say the answer in your head, flip. Open from day one.</p>
            <span className="num">{CARDS} cards</span>
          </li>
          <li>
            <Link href="/practice/match">Match</Link>
            <p>Pair each term with its meaning, with or without a clock.</p>
            <span className="num">{MATCH_SIZE} pairs a round</span>
          </li>
          <li>
            <Link href="/review">Review</Link>
            <p>The questions you missed, on the day they&rsquo;re due.</p>
            <span className="num">{due ? `${due} due today` : "Nothing due"}</span>
          </li>
        </ul>
      </section>
    </div>
  );
}

/** A mastery bar on a 0 to 100 track. With `from`, a tick marks where it stood before. The number is always beside it. */
function Meter({ from, to }: { from?: number; to: number }) {
  return (
    <span className="pg-meter" data-strong={to >= MASTERED || undefined} aria-hidden="true">
      <span style={{ width: `${pct(to)}%` }} />
      {from !== undefined ? <b style={{ left: `${pct(from)}%` }} /> : null}
    </span>
  );
}
