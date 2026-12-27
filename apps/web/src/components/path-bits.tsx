import Link from "next/link";
import "../app/path-bits.css";

/* Small pieces shared by /learn, the unit pages, the lesson and its finish. */

export type LessonState = "done" | "now" | "open" | "locked";

const PATHS: Record<LessonState, string> = {
  done: "M3.5 8.5l3 3 6-7",
  now: "M5.5 3.5v9l7-4.5z",
  open: "M5.5 3.5v9l7-4.5z",
  locked: "M4 7.5h8V13H4zM5.5 7.5V5.5a2.5 2.5 0 0 1 5 0v2",
};

/** A lesson's state as a small disc: a tick, a play mark or a padlock. The word always sits beside it. */
export function StateDot({ state }: { state: LessonState }) {
  return (
    <span className="lp-dot" data-state={state} aria-hidden="true">
      <svg viewBox="0 0 16 16" focusable="false">
        <path d={PATHS[state]} />
      </svg>
    </span>
  );
}

/** The honest label on every large lesson picture (DESIGN.md v8). */
export function ArtCredit() {
  return <p className="art-credit">3D paper model, built in Blender with AI help</p>;
}

/** The two lessons that /train puts into practice: learning from data, and bias in the data. */
export const TRAIN_LESSONS = ["f2-learning-from-data", "e3-bias"];

/** An optional extra beside those lessons: train a small model yourself. */
export function TrainExtra() {
  return (
    <Link className="train-extra" href="/train" prefetch={false}>
      <span className="train-extra-t">Optional: train a small image model in your browser</span>
      <span className="train-extra-d">Nothing leaves your device.</span>
    </Link>
  );
}
