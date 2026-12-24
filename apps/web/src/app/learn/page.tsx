import type { Metadata } from "next";
import { countWord, courseStats, lessonMinutesPhrase } from "@/components/home-sky/content";
import { DayLine, LearnPath, NextUp, PathRail } from "@/components/learn-path";

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

export const metadata: Metadata = {
  title: "The course",
  description: "Three units on how AI works, using AI well, and using AI ethically, with a daily goal, review and study modes.",
};

export default function LearnPage() {
  return (
    <div className="wrap learn-page">
      <header className="page-head">
        <h1>The course</h1>
        <p className="lede">
          {cap(countWord(courseStats.lessons))} lessons in {countWord(courseStats.units)} units, {lessonMinutesPhrase} each. In a unit, the next
          lesson opens when you finish the one before it.
        </p>
      </header>
      <div className="learn-grid">
        <NextUp />
        <DayLine />
        <LearnPath />
        <PathRail />
      </div>
    </div>
  );
}
