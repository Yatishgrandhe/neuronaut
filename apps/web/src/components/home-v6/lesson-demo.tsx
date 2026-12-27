"use client";

import Link from "next/link";
import { useState } from "react";
import type { SampleQuestion } from "../home-sky/content";

const Tick = (
  <svg className="q6-ico" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d="M4.5 10.5l3.5 3.5 7.5-8" />
  </svg>
);
const Cross = (
  <svg className="q6-ico" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
  </svg>
);

/**
 * A real lesson question, answered right on the home page: the same rows, the same marks and the same
 * explanation a lesson shows. It opens with an answer already picked and not yet checked, so it reads
 * as something in progress. Nothing here is saved and it pays no XP.
 */
export function TryQuestion({ q }: { q: SampleQuestion }) {
  const [pick, setPick] = useState(q.answer);
  const [checked, setChecked] = useState(false);
  const right = pick === q.answer;
  return (
    <form
      className="ld-q"
      onSubmit={(e) => {
        e.preventDefault();
        setChecked(!checked);
      }}
    >
      <fieldset className="ld-set">
        <legend className="ld-prompt">{q.prompt}</legend>
        <div className="q6-opts">
          {q.options.map((o, i) => {
            const state = !checked ? (i === pick ? "picked" : "idle") : i === q.answer ? "right" : i === pick ? "wrong" : "idle";
            return (
              <label key={o} className="q6-opt" data-state={state}>
                <input type="radio" className="visually-hidden" name="ld-q" value={i} checked={i === pick} disabled={checked} onChange={() => setPick(i)} />
                <span className="q6-key" aria-hidden="true">
                  {state === "right" ? Tick : state === "wrong" ? Cross : String.fromCharCode(65 + i)}
                </span>
                <span className="q6-text">{o}</span>
                {state === "right" && <span className="q6-tag">Right answer</span>}
                {state === "wrong" && <span className="q6-tag">Your pick</span>}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="ld-foot">
        <p className="ld-say" role="status">
          {checked && (
            <>
              <strong>{right ? "Right." : "Not quite."}</strong> {q.explain}
            </>
          )}
        </p>
        <button type="submit" className={checked ? "btn btn-quiet" : "btn ld-check"}>
          {checked ? "Try another answer" : "Check"}
        </button>
      </div>
    </form>
  );
}

/** One real flashcard from the course: press it to turn it over. */
export function FlipCard({ front, back, lesson }: { front: string; back: string; lesson: string }) {
  const [over, setOver] = useState(false);
  return (
    <div className="fc">
      <button type="button" className="fc-card" data-over={over || undefined} onClick={() => setOver(!over)}>
        <span className="fc-side">{over ? "Answer" : "True or false?"}</span>
        <span className="fc-text" aria-live="polite">
          {over ? back : front}
        </span>
        <span className="fc-turn">{over ? "Turn it back" : "Turn it over"}</span>
      </button>
      <p className="fc-from">
        From lesson {lesson}.{" "}
        <Link href="/practice/flashcards">Open the whole deck</Link>
      </p>
    </div>
  );
}
