"use client";

import Link from "next/link";
import { isLessonUnlocked, nextLesson } from "@neuronaut/core";
import { lessonIndex } from "./home-sky/content";
import { StateDot } from "./path-bits";
import { useProgress } from "./progress";

/** A lesson's state and its one action on a unit page. Only the next lesson gets the orange button. */
export function LessonStatus({ lessonId }: { lessonId: string }) {
  const { state, ready } = useProgress();
  const n = lessonIndex[lessonId]?.n ?? "lesson";
  if (!ready) return <span className="lesson-cta-placeholder skel" aria-hidden />;
  if (state.lessons[lessonId])
    return (
      <p className="ls">
        <span className="ls-state">
          <StateDot state="done" /> Done
        </span>
        <Link className="btn-secondary" href={`/lesson/${lessonId}`}>
          Take {n} again
        </Link>
      </p>
    );
  if (!isLessonUnlocked(state, lessonId))
    return (
      <p className="ls ls-locked">
        <StateDot state="locked" /> Locked. Finish the lesson before it first.
      </p>
    );
  const now = nextLesson(state)?.id === lessonId;
  return (
    <p className="ls">
      <Link className={`btn ${now ? "btn-primary" : "btn-ghost"}`} href={`/lesson/${lessonId}`}>
        Start lesson {n}
      </Link>
    </p>
  );
}
