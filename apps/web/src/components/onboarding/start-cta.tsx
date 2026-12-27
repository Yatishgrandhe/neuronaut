"use client";

import Link from "next/link";
import { allLessons, nextLesson } from "@neuronaut/core";
import { lessonIndex } from "../home-sky/content";
import { useProgress } from "../progress";
import { useOnboarding } from "./store";

const FIRST = allLessons[0];

/**
 * Where "Start lesson 1" should go for this visitor.
 * Server and first client render: /start (setup), so a first visit always lands in onboarding.
 * After mount: a visitor with lesson progress continues their next lesson; one who has finished or
 * skipped setup goes straight to lesson 1.1. Only the href and label change, never the size.
 */
export function useStartTarget() {
  const { state, ready } = useProgress();
  const ob = useOnboarding();
  const started = ready && Object.keys(state.lessons).length > 0;
  const next = started ? nextLesson(state) : undefined;
  const continuing = Boolean(next && next.id !== FIRST.id);
  const lesson = next ?? FIRST;
  const finished = started && !next;
  const needsSetup = !started && !(ob.ready && ob.state.done);
  return {
    ready,
    started,
    /** Undefined once every lesson is done. */
    next,
    /** All lessons finished. */
    finished,
    needsSetup,
    href: finished ? "/review" : needsSetup ? "/start" : `/lesson/${lesson.id}`,
    label: finished ? "Open Review" : continuing ? `Continue ${lessonIndex[lesson.id]?.n ?? ""}`.trim() : "Start lesson 1",
  };
}

/**
 * The one primary action most screens end on: "Start lesson 1" (first visit, via setup) or
 * "Continue 2.3". Give it a min-width class if the two labels must not change its box.
 */
export function StartCta({ className = "btn btn-primary btn-lg", onDark }: { className?: string; onDark?: boolean }) {
  const t = useStartTarget();
  return (
    <Link href={t.href} className={`${className} start-cta${onDark ? " on-dark" : ""}`}>
      {t.label}
    </Link>
  );
}
