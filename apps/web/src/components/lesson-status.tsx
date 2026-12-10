"use client";

import Link from "next/link";
import { isLessonUnlocked } from "@neuronaut/core";
import { lessonIndex } from "./home-sky/content";
import { useProgress } from "./progress";

export function LessonStatus({ lessonId }: { lessonId: string }) {
  const { state, ready } = useProgress();
  const rec = state.lessons[lessonId];
  if (!ready) return <span className="lesson-cta-placeholder skel" aria-hidden />;
  if (rec)
    return (
      <Link className="btn-secondary" href={`/lesson/${lessonId}`}>
        Practice again
      </Link>
    );
  if (!isLessonUnlocked(state, lessonId))
    return (
      <span className="locked-note">Locked. Finish the lesson before it first.</span>
    );
  return (
    <Link className="btn btn-spark" href={`/lesson/${lessonId}`}>
      Start {lessonIndex[lessonId]?.n ?? "lesson"}
    </Link>
  );
}
