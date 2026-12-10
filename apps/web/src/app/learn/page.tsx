import type { Metadata } from "next";
import { countWord, courseStats, lessonMinutesPhrase } from "@/components/home-sky/content";
import { LearnPath, PathRail } from "@/components/learn-path";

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
          {cap(countWord(courseStats.lessons))} lessons in {countWord(courseStats.units)} units, {lessonMinutesPhrase} each. Do them in order: the
          next one opens when you finish the one before it.
        </p>
      </header>
      <PathRail />
      <LearnPath />
    </div>
  );
}
