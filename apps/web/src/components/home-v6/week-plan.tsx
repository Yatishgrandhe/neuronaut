"use client";

import { dayKey, visibleStreak } from "@neuronaut/core";
import { realWeek, type PlanDay } from "../home-v4/planner";
import { useProgress } from "../progress";
import { useInView } from "./in-view";

/* Shown on the server, and to anyone with no saved progress, and labelled "Example week" on screen.
   The lesson numbers are real and the spacing is the review schedule's: a missed question comes
   back the same day, then a day later, then three days after that. */
const EXAMPLE: PlanDay[] = [
  { label: "Mon", today: false, slips: ["1.1"], gaps: ["same day"] },
  { label: "Tue", today: false, slips: ["1.2"], gaps: ["+1 day"] },
  { label: "Wed", today: true, slips: ["1.3", "2.1"], gaps: ["same day", "same day"] },
  { label: "Thu", today: false, slips: ["1.3", "2.2"], gaps: ["+1 day", "+1 day"] },
  { label: "Fri", today: false, slips: ["1.1"], gaps: ["+3 days"] },
  { label: "Sat", today: false, slips: [] },
  { label: "Sun", today: false, slips: ["2.1", "1.2"], gaps: ["+3 days", "+3 days"] },
];
const EXAMPLE_STATS = { streak: 3, xp: 140 };

/**
 * The review week (home): seven days, a chip for each lesson with review questions due that day,
 * today outlined in the accent. A chip shows how far out it was moved ("+3 days") on hover, when the
 * calendar has keyboard focus, and always on touch screens; screen readers always get it.
 * With saved progress it is your real next seven days; otherwise an example week, labelled as one.
 */
export function WeekPlan() {
  const { state, ready } = useProgress();
  const real = ready && (state.xp > 0 || Object.keys(state.review).length > 0);
  const days = real ? realWeek(state.review) : EXAMPLE;
  const stats = real ? { streak: visibleStreak(state, dayKey()), xp: state.xp } : EXAMPLE_STATS;
  const total = days.reduce((n, d) => n + d.slips.length, 0);

  // Once, as the week arrives: every later chip starts on today and hops to the day it was moved to.
  const root = useInView<HTMLDivElement>(undefined, (el) => {
    const cols = [...el.querySelectorAll<HTMLElement>(".wk-day")];
    const from = cols.findIndex((c) => c.hasAttribute("data-today"));
    if (from < 0) return;
    let n = 0;
    cols.slice(from + 1).forEach((c) =>
      c.querySelectorAll<HTMLElement>(".wk-chip").forEach((chip) => {
        chip.dataset.hop = "";
        chip.style.setProperty("--dx", `${cols[from].offsetLeft - c.offsetLeft}px`);
        chip.style.setProperty("--i", `${n++}`);
      }),
    );
  });

  return (
    <div className="wk" ref={root}>
      <div className="wk-head">
        <p className="t6-small wk-label">{real ? (total ? "Your next seven days" : "Nothing due this week") : "Example week"}</p>
        <p className="wk-badge num">
          {stats.streak}-day streak · {stats.xp} xp
        </p>
      </div>
      {/* Focusable so the strip can be scrolled with the keyboard on a phone. */}
      <div className="wk-scroll" role="region" aria-label={real ? "Your reviews for the next seven days" : "Example week of reviews"} tabIndex={0}>
        <ol className="wk-days">
          {days.map((d, i) => (
            <li key={i} className="wk-day" data-today={d.today || undefined}>
              <p className="wk-name">
                {d.label}
                {d.today ? <span className="wk-today">today</span> : null}
              </p>
              {d.slips.length ? (
                <ul className="wk-chips" aria-label="Lessons with reviews due">
                  {d.slips.map((s, j) => (
                    <li key={s} className="wk-chip">
                      <span className="num">{s}</span>
                      {d.gaps?.[j] ? <span className="wk-gap">{d.gaps[j]}</span> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="wk-none">
                  <span className="visually-hidden">Nothing due</span>
                </p>
              )}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
