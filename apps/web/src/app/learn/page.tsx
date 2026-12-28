import type { Metadata } from "next";
import { countWord, courseStats, lessonMinutesPhrase } from "@/components/home-sky/content";
import { DayLine, LearnPath, LearnStart, NextUp, PathRail } from "@/components/learn-path";
import { SceneHead } from "@/components/scene-head";

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

export const metadata: Metadata = {
  title: "The course",
  description: "Three units on how AI works, using AI well, and using AI ethically, with a daily goal, review and study modes.",
};

export default function LearnPage() {
  return (
    <>
      <SceneHead
        name="stairs"
        title="The course"
        line={`${cap(countWord(courseStats.lessons))} lessons in ${countWord(courseStats.units)} units, ${lessonMinutesPhrase} each. In a unit, the next lesson opens when you finish the one before it.`}
        action={<LearnStart />}
      />
      <div className="wrap learn-page">
      <div className="learn-grid">
        <NextUp />
        <DayLine />
        <LearnPath />
        <PathRail />
      </div>
      </div>
    </>
  );
}
