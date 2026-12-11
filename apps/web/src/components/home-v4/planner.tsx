"use client";

import { dayKey, visibleStreak } from "@neuronaut/core";
import { lessonIndex } from "../home-sky/content";
import { Mark, Note, Sheet } from "../notebook";
import { useProgress } from "../progress";
import "../../app/planner.css";

export type PlanDay = { label: string; date?: string; today: boolean; slips: string[]; /** How far out each slip was moved, e.g. "+3 days" (same order as slips). */ gaps?: string[] };
type Day = PlanDay;

const NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* Shown on the server, and to anyone with no saved progress. Labelled "example week" on screen.
   The lesson numbers are real; the spacing follows the review schedule (same day, +1, +3, +7 days). */
const EXAMPLE: Day[] = [
  { label: "Mon", today: false, slips: ["1.1"] },
  { label: "Tue", today: false, slips: ["1.1"] },
  { label: "Wed", today: true, slips: ["1.3", "2.1"] },
  { label: "Thu", today: false, slips: ["1.3"] },
  { label: "Fri", today: false, slips: ["1.1"] },
  { label: "Sat", today: false, slips: [] },
  { label: "Sun", today: false, slips: ["1.3", "2.1"] },
];
const EXAMPLE_STATS = { streak: 3, xp: 140 };

/* The review schedule's boxes, in days (BOX_INTERVAL_DAYS in packages/core/src/engine.ts). */
const GAP_DAYS = [0, 1, 3, 7, 16];
const gapText = (box: number | undefined) => {
  const d = GAP_DAYS[Math.min(GAP_DAYS.length, Math.max(1, box ?? 1)) - 1];
  return d === 0 ? "same day" : `+${d} day${d === 1 ? "" : "s"}`;
};

/** Today and the next six days, with the lesson number of every review question due on each. */
export function realWeek(review: Record<string, { key: string; due: string; box?: number }>): Day[] {
  const now = new Date();
  const days: Day[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    return { label: NAMES[d.getDay()], date: dayKey(d), today: i === 0, slips: [], gaps: [] };
  });
  const last = days[6].date!;
  for (const r of Object.values(review)) {
    if (r.due > last) continue;
    const n = lessonIndex[r.key.split(":")[0]]?.n;
    if (!n) continue;
    // Anything overdue is due today.
    const day = days.find((d) => d.date === r.due) ?? days[0];
    if (!day.slips.includes(n)) {
      day.slips.push(n);
      day.gaps!.push(gapText(r.box));
    }
  }
  days.forEach((d) => {
    const pairs = d.slips.map((s, i) => [s, d.gaps![i]] as const).sort((a, b) => a[0].localeCompare(b[0]));
    d.slips = pairs.map((p) => p[0]);
    d.gaps = pairs.map((p) => p[1]);
  });
  return days;
}

/**
 * The review planner: a seven-day strip with a slip for each lesson that has review questions due.
 * With saved progress it shows your real week; otherwise an example week, labelled as one.
 */
export function Planner() {
  const { state, ready } = useProgress();
  const real = ready && (state.xp > 0 || Object.keys(state.review).length > 0);
  const days = real ? realWeek(state.review) : EXAMPLE;
  const stats = real ? { streak: visibleStreak(state, dayKey()), xp: state.xp } : EXAMPLE_STATS;
  const total = days.reduce((n, d) => n + d.slips.length, 0);

  return (
    <div className="pl">
      <div className="pl-side">
        <p className="pl-stats">
          <span className="num">{stats.streak}</span>-day streak · <span className="num">{stats.xp}</span> xp
        </p>
        <Note tone="graphite" rotate={-2} className="pl-label">
          {real ? (total ? "your next seven days" : "nothing due this week") : "example week"}
        </Note>
      </div>
      <Sheet className="pl-sheet">
        {/* Focusable so the strip can be scrolled with the keyboard on a phone. */}
        <div className="pl-scroll" role="region" aria-label={real ? "Your reviews for the next seven days" : "Example week of reviews"} tabIndex={0}>
        <ol className="pl-days">
          {days.map((d, i) => (
            <li key={i} className="pl-day" data-today={d.today || undefined}>
              <p className="pl-name">
                {d.today ? <Mark draw="none">{d.label}</Mark> : d.label}
                {d.today ? <span className="visually-hidden"> (today)</span> : null}
              </p>
              {d.slips.length ? (
                <ul className="pl-slips" aria-label="Lessons with reviews due">
                  {d.slips.map((s) => (
                    <li key={s} className="pl-slip num">
                      {s}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="pl-none">
                  <span className="visually-hidden">Nothing due</span>
                </p>
              )}
            </li>
          ))}
        </ol>
        </div>
      </Sheet>
    </div>
  );
}
