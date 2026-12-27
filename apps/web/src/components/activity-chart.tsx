"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { recentDays, type ProgressState } from "@neuronaut/core";

type Bar = { key: string; xp: number; /** Under the column. */ tick: string; /** In the readout and the table. */ long: string; now: boolean };
type Range = "days" | "weeks";

const DAYS = 14;
const WEEKS = 8;
const at = (day: string) => new Date(`${day}T12:00:00`);
const short = (day: string) => at(day).toLocaleDateString(undefined, { month: "short", day: "numeric" });

function dayBars(state: ProgressState, now: Date): Bar[] {
  return recentDays(state, DAYS, now).map((d, i) => ({
    key: d.day,
    xp: d.xp,
    tick: String(at(d.day).getDate()),
    long: i === DAYS - 1 ? "Today" : at(d.day).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" }),
    now: i === DAYS - 1,
  }));
}

/** Monday-start weeks, like weekXp in the engine. The saved history goes back 60 days, enough for eight. */
function weekBars(state: ProgressState, now: Date): Bar[] {
  const dow = (now.getDay() + 6) % 7;
  const days = recentDays(state, (WEEKS - 1) * 7 + dow + 1, now);
  return Array.from({ length: WEEKS }, (_, w) => {
    const chunk = days.slice(w * 7, w * 7 + 7);
    const last = w === WEEKS - 1;
    return {
      key: chunk[0].day,
      xp: chunk.reduce((n, d) => n + d.xp, 0),
      tick: short(chunk[0].day),
      long: last ? "This week" : `Week of ${short(chunk[0].day)}`,
      now: last,
    };
  });
}

/** The top of the axis: a round number whose half is round too. */
function niceMax(v: number): number {
  let unit = 10;
  for (;;) {
    for (const m of [1, 2, 4, 6, 8]) if (v <= m * unit) return m * unit;
    unit *= 10;
  }
}

/**
 * XP earned per day (14 days) or per week (8 weeks), as columns from the saved history, with the
 * goal as a dashed line. One readout line above the plot names the column under the pointer, the
 * finger or the arrow keys, so nothing floats over the bars; every value is also in the table.
 */
export function ActivityChart({ state, now, dailyGoal }: { state: ProgressState; now: Date; dailyGoal: number }) {
  const [range, setRange] = useState<Range>("days");
  const [active, setActive] = useState<number | null>(null);
  const plot = useRef<HTMLDivElement>(null);

  const bars = range === "days" ? dayBars(state, now) : weekBars(state, now);
  const goal = range === "days" ? dailyGoal : state.weeklyGoal;
  const max = niceMax(Math.max(goal, ...bars.map((b) => b.xp)));
  const shown = bars[active ?? bars.length - 1];
  const total = bars.reduce((n, b) => n + b.xp, 0);
  const met = bars.filter((b) => b.xp >= goal).length;

  const pick = (e: PointerEvent) => {
    const r = plot.current?.getBoundingClientRect();
    if (!r) return;
    setActive(Math.min(bars.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * bars.length))));
  };
  const onKey = (e: KeyboardEvent) => {
    const i = active ?? bars.length - 1;
    const to = e.key === "ArrowLeft" ? i - 1 : e.key === "ArrowRight" ? i + 1 : e.key === "Home" ? 0 : e.key === "End" ? bars.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    setActive(Math.min(bars.length - 1, Math.max(0, to)));
  };

  return (
    <div className="ac">
      <div className="ac-bar">
        <p className="ac-read" aria-live="polite">
          <strong className="num">{shown.xp} XP</strong> <span>{shown.long}</span>
        </p>
        <div className="seg ac-seg" role="group" aria-label="Chart range">
          {(["days", "weeks"] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={range === r}
              onClick={() => {
                setRange(r);
                setActive(null);
              }}
            >
              {r === "days" ? "14 days" : "8 weeks"}
            </button>
          ))}
        </div>
      </div>

      <div className="ac-frame">
        <div className="ac-axis num" aria-hidden="true">
          <span>{max}</span>
          <span>{max / 2}</span>
          <span>0</span>
        </div>
        <div
          ref={plot}
          className="ac-plot"
          role="group"
          tabIndex={0}
          aria-label={`XP per ${range === "days" ? "day" : "week"}: ${total} XP in all, goal met ${met} ${met === 1 ? "time" : "times"}. Left and right arrows read each column.`}
          data-dim={active !== null || undefined}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
        >
          <span className="ac-goal" style={{ bottom: `${(goal / max) * 100}%` }} aria-hidden="true" />
          {bars.map((b, i) => (
            <span key={b.key} className="ac-slot" data-now={b.now || undefined} data-on={active === i || undefined} aria-hidden="true">
              <span className="ac-col" data-zero={b.xp === 0 || undefined} style={{ height: `${(b.xp / max) * 100}%` }} />
            </span>
          ))}
        </div>
        <p className="ac-ticks num" aria-hidden="true">
          {bars.map((b) => (
            <span key={b.key} data-now={b.now || undefined}>
              {b.tick}
            </span>
          ))}
        </p>
      </div>
      <p className="ac-key">
        <span className="ac-key-goal" aria-hidden="true" /> {range === "days" ? "Daily" : "Weekly"} goal, {goal} XP. Met {met} of {bars.length}{" "}
        {range}.
      </p>

      <details className="ac-table">
        <summary>Show the numbers</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">{range === "days" ? "Day" : "Week"}</th>
              <th scope="col">XP</th>
            </tr>
          </thead>
          <tbody>
            {bars.toReversed().map((b) => (
              <tr key={b.key}>
                <th scope="row">{b.long}</th>
                <td className="num">{b.xp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
