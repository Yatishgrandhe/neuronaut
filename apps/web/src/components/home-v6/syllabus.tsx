import Link from "next/link";
import { allLessons, hasArt } from "@neuronaut/core";
import { courseStats, units } from "../home-sky/content";
import { SyllabusExplorer, type SyllabusLesson, type SyllabusUnit } from "./syllabus-explorer";

/* The home page's course section: one split pane. Left, the whole course as a table of contents;
   right, a preview of whichever lesson is active: its picture, its summary and the ideas in it. This
   file is the server half. Every word is taken from the course, so it cannot drift. */

const totalMinutes = units.reduce((n, u) => n + u.minutes, 0);
const full = new Map(allLessons.map((l) => [l.id, l]));

const UNITS: SyllabusUnit[] = units.map((u) => ({
  n: String(u.n),
  title: u.title,
  minutes: u.minutes,
  lessons: u.lessons.map((l): SyllabusLesson => {
    const { id } = l;
    const src = full.get(id);
    if (!src || !hasArt(id)) throw new Error(`Syllabus: no lesson or no picture for ${id}`);
    return { id, n: l.n, title: l.title, minutes: l.minutes, about: l.summary, ideas: src.cards.map((c) => c.title), questions: src.exercises.length };
  }),
}));

export function Syllabus() {
  return (
    <section id="home-course" className="h6-sec cx" aria-labelledby="units-h">
      <div className="w6">
        <div className="cx-head">
          <h2 id="units-h" className="h6-h2">
            Three units, in order
          </h2>
          <p className="cx-meta">
            <span className="num">{courseStats.lessons}</span> lessons, about <span className="num">{totalMinutes}</span> minutes in all.{" "}
            <Link href="/learn">Open the course</Link>
          </p>
        </div>
        <SyllabusExplorer units={UNITS} />
      </div>
    </section>
  );
}
