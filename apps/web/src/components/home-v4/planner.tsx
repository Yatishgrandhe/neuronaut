"use client";

import { dayKey } from "@neuronaut/core";
import { lessonIndex } from "../home-sky/content";
import { useProgress } from "../progress";
import "../../app/planner.css";

export type PlanDay = { label: string; date?: string; today: boolean; slips: string[]; /** How far out each slip was moved, e.g. "+3 days" (same order as slips). */ gaps?: string[] };
type Day = PlanDay;

const NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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

const titleOf = (n: string) => Object.values(lessonIndex).find((l) => l.n === n)?.title ?? "";

/**
 * The review planner: today and the next six days, each with the lessons that have review questions
 * due. Seven columns on a wide screen, seven rows on a phone, so nothing scrolls sideways.
 */
export function Planner() {
  const { state, ready } = useProgress();
  if (!ready) return null;
  const days = realWeek(state.review);
  return (
    <ol className="pl">
      {days.map((d) => (
        <li key={d.date} className="pl-day" data-today={d.today || undefined}>
          <p className="pl-name">
            {d.today ? "Today" : d.label} <span className="num">{Number(d.date?.slice(-2))}</span>
          </p>
          {d.slips.length ? (
            <ul className="pl-slips" aria-label="Lessons with reviews due">
              {d.slips.map((s) => (
                <li key={s}>
                  <span className="num">{s}</span> {titleOf(s)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="pl-none">Nothing due</p>
          )}
        </li>
      ))}
    </ol>
  );
}
