"use client";

import { allLessons, nextLesson } from "@neuronaut/core";
import { countWord, courseStats, lessonIndex, lessonMinutesPhrase } from "../home-sky/content";
import { useProgress } from "../progress";

const Count = countWord(courseStats.lessons).replace(/^./, (c) => c.toUpperCase());

/** The line under the headline, with the version a returning visitor gets. Its box fits the longer one. */
export function HeroLead() {
  const { state, ready } = useProgress();
  const started = ready && Object.keys(state.lessons).length > 0;
  const next = started ? nextLesson(state) : undefined;
  const at = next ? lessonIndex[next.id] : undefined;
  return (
    <p className="t6-lead h6-lead">
      {at ? (
        <>
          Welcome back. You&rsquo;re on {at.n}, {at.title} ({at.minutes} minutes).
        </>
      ) : started ? (
        <>Welcome back. You&rsquo;ve finished all {countWord(allLessons.length)} lessons. Review keeps them fresh.</>
      ) : (
        <>
          {Count} free lessons for high schoolers, {lessonMinutesPhrase} each. No account, and your progress stays in this browser.
        </>
      )}
    </p>
  );
}
