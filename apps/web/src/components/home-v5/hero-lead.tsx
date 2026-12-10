"use client";

import Link from "next/link";
import { allLessons, nextLesson } from "@neuronaut/core";
import { countWord, courseStats, first, firstLessonHref, lessonIndex, lessonMinutesPhrase } from "../home-sky/content";
import { useStartTarget } from "../onboarding/start-cta";
import { useProgress } from "../progress";

const Count = countWord(courseStats.lessons).replace(/^./, (c) => c.toUpperCase());

/**
 * The hero's subline and buttons. The server (and the first client render) always draw the
 * first-visit version, whose button goes to setup (/start); a returning visitor's version swaps in
 * after mount from localStorage, and someone who has done setup goes straight to lesson 1.1.
 * The subline has a reserved height and the button a reserved width, so the swap moves nothing.
 */
export function HeroLead() {
  const { state, ready } = useProgress();
  const started = ready && Object.keys(state.lessons).length > 0;
  const next = started ? nextLesson(state) : undefined;
  const info = next ? lessonIndex[next.id] : undefined;
  const { needsSetup } = useStartTarget();

  let lead = (
    <>
      {Count} lessons, {lessonMinutesPhrase} each. Free, no account — your progress stays in this browser.
    </>
  );
  let href = needsSetup ? "/start" : firstLessonHref;
  let label = (
    <span>
      Start lesson 1 · <span className="num">{first.minutes}</span> min
    </span>
  );
  if (started && next && info) {
    lead = (
      <>
        Welcome back. You&rsquo;re on {info.n} {info.title} — {info.minutes} minutes.
      </>
    );
    href = `/lesson/${next.id}`;
    label = <>Continue</>;
  } else if (started) {
    lead = <>Welcome back. You&rsquo;ve finished all {countWord(allLessons.length)} lessons. Review keeps them fresh.</>;
    href = "/review";
    label = <>Review</>;
  }

  return (
    <>
      <p className="h5-lead">{lead}</p>
      <div className="h5-actions">
        <Link id="hero-cta" href={href} className="btn btn-primary btn-lg h5-cta">
          {label}
        </Link>
        <Link href="/ask" className="link h5-ask">
          or ask Pip a question
        </Link>
      </div>
    </>
  );
}
