"use client";

import Link from "next/link";
import { useState } from "react";
import { completeReview, dayKey, dueReviewKeys, resolveReviewKey } from "@neuronaut/core";
import { Planner } from "./home-v4/planner";
import { lessonIndex } from "./home-sky/content";
import { Note, PipSticker, Sheet } from "./notebook";
import { useProgress } from "./progress";
import { Runner, type RunItem } from "./runner";

export function ReviewSession() {
  const { state, setState, ready } = useProgress();
  const [items, setItems] = useState<RunItem[] | null>(null);
  const [earned, setEarned] = useState<number | null>(null);

  const due = ready ? dueReviewKeys(state, dayKey()) : [];
  const waiting = Object.values(state.review).filter((r) => !due.includes(r.key));
  const nextDue = waiting.map((r) => r.due).sort()[0];

  if (items) {
    return (
      <Runner
        items={items}
        exitHref="/review"
        noun="Card"
        stack
        xp={{ first: 5, retry: 0 }}
        onFinish={(results) => {
          const r = completeReview(state, results.map((x) => ({ key: x.key, correct: !x.retried })));
          setState(r.state);
          setEarned(r.events.reduce((n, e) => n + (e.type === "xp" ? e.amount : 0), 0));
          setItems(null);
        }}
      />
    );
  }

  const batch = due.slice(0, 10);
  const firstUp = batch.length ? resolveReviewKey(batch[0]) : undefined;
  const firstN = firstUp ? lessonIndex[firstUp.lesson.id]?.n : undefined;

  return (
    <div className="wrap review-page">
      <header className="page-head">
        <h1>Review</h1>
        <p className="lede">
          Questions you miss come back the same day, then after 1, 3, 7 and 16 days. Answer one right on the first try five times in a row and it&rsquo;s mastered.
        </p>
      </header>

      <div className="deck">
        <Sheet className="index-card" data-stack={ready ? Math.min(2, Math.max(0, batch.length - 1)) : 0}>
          {earned !== null && (
            <Note as="p" rotate={-2} className="deck-earned num">
              review done, +{earned} xp
            </Note>
          )}
          {!ready ? null : due.length > 0 ? (
            <>
              <h2 className="num">
                {due.length} card{due.length > 1 ? "s" : ""} due today
              </h2>
              <p className="deck-sub">
                One at a time{due.length > batch.length ? `, ${batch.length} in this round` : ""}.
                {firstUp ? ` First up: lesson ${firstN ? `${firstN}, ` : ""}${firstUp.lesson.title}${/[.?!]$/.test(firstUp.lesson.title) ? "" : "."}` : ""}
              </p>
              <div className="deck-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() =>
                    setItems(
                      batch.flatMap((key) => {
                        const r = resolveReviewKey(key);
                        return r ? [{ key, exercise: r.exercise }] : [];
                      }),
                    )
                  }
                >
                  Start review
                </button>
              </div>
            </>
          ) : (
            <>
              <h2>Nothing to review right now</h2>
              <p className="deck-sub">
                {waiting.length > 0 && nextDue ? (
                  <>
                    {waiting.length} card{waiting.length > 1 ? "s" : ""} will be back on{" "}
                    {new Date(`${nextDue}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}.
                  </>
                ) : (
                  "Any question you miss in a lesson or in practice shows up here the same day, then again after 1, 3, 7 and 16 days."
                )}
              </p>
              <div className="deck-actions">
                {Object.keys(state.lessons).length ? (
                  <Link className="btn btn-primary btn-lg" href="/practice">
                    Practise instead
                  </Link>
                ) : null}
                <Link className={`btn btn-lg ${Object.keys(state.lessons).length ? "btn-ghost" : "btn-primary"}`} href="/learn">
                  Keep learning
                </Link>
              </div>
            </>
          )}
          <PipSticker pose={due.length ? "think" : "happy"} size={72} rotate={5} className="deck-pip" />
        </Sheet>
        <p className="study-keys">Keys: 1 to 4 or A to D pick an answer. Enter checks it, then moves to the next card.</p>
      </div>

      {ready && Object.keys(state.review).length > 0 ? (
        <section className="review-week" aria-labelledby="week-h">
          <h2 id="week-h">The next seven days</h2>
          <Planner />
        </section>
      ) : null}
    </div>
  );
}
