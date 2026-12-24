"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { completeReview, dayKey, dueReviewKeys, resolveReviewKey, type ProgressState } from "@neuronaut/core";
import { Planner } from "./home-v4/planner";
import { lessonIndex } from "./home-sky/content";
import { StartCta, useStartTarget } from "./onboarding/start-cta";
import { useProgress } from "./progress";
import { Runner, type RunItem } from "./runner";
import { StudyArt } from "./study-art";
import "../app/study.css";

const ROUND = 10;

export function ReviewSession() {
  const { state, setState, ready } = useProgress();
  const [items, setItems] = useState<RunItem[] | null>(null);
  const [result, setResult] = useState<{ xp: number; right: number; of: number } | null>(null);
  const start = useStartTarget();
  const resultH = useRef<HTMLParagraphElement>(null);
  // The run replaces the page; when it ends, start the reader at the result.
  useEffect(() => {
    if (result) resultH.current?.focus();
  }, [result]);

  const due = ready ? dueReviewKeys(state, dayKey()) : [];
  const waiting = Object.values(state.review).filter((r) => !due.includes(r.key));
  const nextDue = waiting.map((r) => r.due).sort()[0];

  if (items) {
    return (
      // Quit links to this same page, which would change nothing: end the run here.
      <div className="st-run" onClick={(e) => (e.target as Element).closest(".runner-quit") && setItems(null)}>
        <Runner
          items={items}
          exitHref="/review"
          noun="Card"
          stack
          xp={{ first: 5, retry: 0 }}
          onFinish={(results) => {
            const r = completeReview(state, results.map((x) => ({ key: x.key, correct: !x.retried })));
            setState(r.state);
            setResult({
              xp: r.events.reduce((n, e) => n + (e.type === "xp" ? e.amount : 0), 0),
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

  const batch = due.slice(0, ROUND);
  // How many of this round's questions come from each lesson.
  const perLesson = new Map<string, number>();
  for (const key of batch) {
    const id = key.split(":")[0];
    perLesson.set(id, (perLesson.get(id) ?? 0) + 1);
  }

  return (
    <div className="wrap review-page study-wrap">
      <header className="page-head">
        <h1>Review</h1>
        <p className="lede">Questions you missed, back on the day you&rsquo;re about to forget them.</p>
      </header>

      <div className="st-lead">
        <div className="st-copy">
          {result ? (
            <p className="st-done" ref={resultH} tabIndex={-1} role="status">
              <strong>
                {result.right} of {result.of} right first time.
              </strong>{" "}
              {result.xp ? `+${result.xp} XP. ` : ""}
              {result.right < result.of ? "The ones you missed stay due today." : "Each one moves a step on."}
            </p>
          ) : null}
          {!ready ? null : due.length > 0 ? (
            <>
              <h2 className="num">
                {due.length} card{due.length > 1 ? "s" : ""} due today
              </h2>
              <p className="st-sub">
                {due.length > batch.length ? `One at a time, ${batch.length} in this round, from:` : "One at a time, from:"}
              </p>
              <ul className="st-list num">
                {[...perLesson].map(([id, n]) => (
                  <li key={id}>
                    <span>
                      {lessonIndex[id]?.n} {lessonIndex[id]?.title}
                    </span>
                    <span>
                      {n} card{n > 1 ? "s" : ""}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="st-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => {
                    setResult(null);
                    setItems(
                      batch.flatMap((key) => {
                        const r = resolveReviewKey(key);
                        return r ? [{ key, exercise: r.exercise }] : [];
                      }),
                    );
                    window.scrollTo(0, 0);
                  }}
                >
                  Start review
                </button>
              </div>
            </>
          ) : (
            <>
              <h2>{waiting.length ? "Nothing due today" : "Nothing to review yet"}</h2>
              <p className="st-sub">
                {waiting.length > 0 && nextDue ? (
                  <>
                    {waiting.length} card{waiting.length > 1 ? "s are" : " is"} waiting. The next is due{" "}
                    {new Date(`${nextDue}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}.
                  </>
                ) : (
                  "Miss a question in a lesson or in practice and it lands here the same day."
                )}
              </p>
              {/* One next step: the next lesson (setup first on a first visit), or practice once
                  every lesson is done. The other route is a text link. */}
              <div className="st-actions">
                {start.finished ? (
                  <Link className="btn btn-primary btn-lg" href="/practice">
                    Practise instead
                  </Link>
                ) : (
                  <StartCta />
                )}
                {start.started && !start.finished ? (
                  <Link className="btn-secondary" href="/practice">
                    Practise instead
                  </Link>
                ) : !start.started ? (
                  <Link className="btn-secondary" href="/learn">
                    See the course
                  </Link>
                ) : null}
              </div>
            </>
          )}
          <p className="study-keys st-keys">Keys: 1 to 4 or A to D pick an answer. Enter checks it, then moves on.</p>
        </div>
        <StudyArt name="review" priority sizes="(min-width: 1800px) 720px, (min-width: 768px) 50vw, 100vw" />
      </div>

      <Spacing state={state} ready={ready} />

      {ready && Object.keys(state.review).length > 0 ? (
        <section className="st-more" aria-labelledby="week-h">
          <h2 id="week-h">The next seven days</h2>
          <Planner />
        </section>
      ) : null}
    </div>
  );
}

const GAPS = ["Same day", "1 day", "3 days", "7 days", "16 days"];

/** The review schedule as five steps and an exit, with how many of your cards sit on each. */
function Spacing({ state, ready }: { state: ProgressState; ready: boolean }) {
  const cards = Object.values(state.review);
  const mastered = Object.keys(state.reviewDone).length;
  const show = ready && cards.length + mastered > 0;
  const count = (n: number) => (show ? <span className="sp-n num">{n ? `${n} card${n > 1 ? "s" : ""}` : "None"}</span> : null);
  return (
    <section className="st-more" aria-labelledby="rv-how">
      <h2 id="rv-how">{show ? "Where your cards are" : "How a card gets here, and leaves"}</h2>
      <p className="st-sub">
        A right answer on the first try moves a card one step on. A miss sends it back to the start. Five in a row and it&rsquo;s
        mastered.
      </p>
      <ol className="sp">
        {GAPS.map((g, i) => {
          const n = cards.filter((c) => c.box === i + 1).length;
          return (
            <li key={g} data-has={(show && n > 0) || undefined}>
              <strong>{g}</strong>
              {count(n)}
            </li>
          );
        })}
        <li data-end="" data-has={(show && mastered > 0) || undefined}>
          <strong>Mastered</strong>
          {count(mastered)}
        </li>
      </ol>
    </section>
  );
}
