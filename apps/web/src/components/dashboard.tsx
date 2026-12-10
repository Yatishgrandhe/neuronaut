"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  BADGES,
  MAX_FREEZES,
  dayKey,
  dueReviewKeys,
  isLessonUnlocked,
  levelProgress,
  masteryLabel,
  masteryOf,
  moduleProgress,
  nextLesson,
  recentDays,
  recommendNext,
  sampleProgress,
  visibleStreak,
  weekXp,
  type ProgressState,
} from "@neuronaut/core";
import { BadgeGlyph } from "./badge";
import { units } from "./home-sky/content";
import { Mark, Note, RedPen } from "./notebook";
import { goalLabel } from "./onboarding/plan";
import { useOnboarding } from "./onboarding/store";
import { useProgress } from "./progress";

const EPOCH = new Date(0);
const SAMPLE_FLAG = "neuronaut.sample";

export function Dashboard() {
  const { state, ready, exportJson, importJson, reset, setState } = useProgress();
  // Time-dependent values are computed only on the client (never during prerender).
  const now = ready ? new Date() : EPOCH;
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [isSample, setIsSample] = useState(false);
  const ob = useOnboarding();
  const goal = ob.ready ? goalLabel(ob.state.goal) : null;
  // A first visit goes through setup; once that's done (or skipped) the button is the lesson itself.
  const needsSetup = !(ob.ready && ob.state.done);
  useEffect(() => {
    const id = requestAnimationFrame(() => setIsSample(localStorage.getItem(SAMPLE_FLAG) === "1"));
    return () => cancelAnimationFrame(id);
  }, []);
  const clearSample = () => {
    localStorage.removeItem(SAMPLE_FLAG);
    setIsSample(false);
    reset();
    setMsg("Sample progress cleared.");
  };

  const lp = levelProgress(state.xp);
  const streak = ready ? visibleStreak(state, dayKey(now)) : 0;
  const week = weekXp(state, now);
  const lessonsDone = Object.keys(state.lessons).length;
  const totalLessons = units.reduce((n, u) => n + u.lessons.length, 0);
  const earnedCount = BADGES.filter((b) => state.badges[b.id]).length;
  const today = dayKey(now);
  const rec = ready ? recommendNext(state, today) : null;
  const dueKeys = ready ? dueReviewKeys(state, today) : [];
  const upNext = ready ? nextLesson(state) : undefined;

  const download = () => {
    const blob = new Blob([exportJson()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `neuronaut-progress-${dayKey()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("Backup downloaded. Import it on another device to carry your progress over.");
  };

  return (
    <div className="wrap dash">
      <header className="page-head">
        <h1>My progress</h1>
        <p className="lede">
          {lessonsDone === 0
            ? "Finish your first lesson to start your streak and earn your first badge."
            : `${lessonsDone} of ${totalLessons} lessons complete. Keep going.`}
        </p>
      </header>

      {isSample && lessonsDone > 0 ? (
        <p className="sample-banner" role="status">
          <span>
            <strong>This is sample progress</strong>, not yours: six days of lessons run through the real engine.
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearSample}>
            Clear sample
          </button>
        </p>
      ) : null}
      {/* Progress loads from this device after hydration. This block keeps the height of the "Next"
          row plus the sample-progress link at all times, so the summary below doesn't jump (CLS). */}
      <div className="dash-lead-skel">
        {rec ? <NextUp rec={rec} setup={lessonsDone === 0 && needsSetup} /> : null}
        {ready && lessonsDone === 0 ? (
          <p className="dash-sample">
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                setState(sampleProgress());
                localStorage.setItem(SAMPLE_FLAG, "1");
                setIsSample(true);
              }}
            >
              See this page with sample progress
            </button>
          </p>
        ) : null}
      </div>

      {/* Always one line (two on a phone), so the summary below never moves when the goal loads. */}
      <p className="dash-goal">
        {goal ? (
          <>
            <strong>Your goal:</strong> {goal}.{" "}
            <Link className="link" href="/start">
              Change
            </Link>
          </>
        ) : (
          <>
            <strong>Your goal:</strong> not set yet.{" "}
            <Link className="link" href="/start">
              Set one up
            </Link>
          </>
        )}
      </p>

      <section aria-label="Summary">
        <dl className="dash-top">
          <div className="dash-level">
            <dt>Level</dt>
            <dd>
              <span className={`dash-big num${ready ? "" : " skel"}`}>{lp.level}</span>
              <span className="inkbar" aria-hidden="true">
                <span style={{ width: `${(lp.into / lp.span) * 100}%` }} />
              </span>
              <span className="dash-sub num">
                {lp.span - lp.into} XP to level {lp.level + 1}
              </span>
            </dd>
          </div>
          <div>
            <dt>Total XP</dt>
            <dd>
              <span className={`dash-big num${ready ? "" : " skel"}`}>{state.xp}</span>
            </dd>
          </div>
          <div>
            <dt>Day streak</dt>
            <dd>
              <span className={`dash-big num${ready ? "" : " skel"}`}>{streak}</span>
              <span className="dash-sub num">Best: {state.streak.longest}</span>
            </dd>
          </div>
          <div>
            <dt>Streak freezes</dt>
            <dd>
              <span className="dash-big num">
                {state.streak.freezes}
                <span className="dash-of"> of {MAX_FREEZES}</span>
              </span>
              <span className="dash-sub">They cover missed days automatically.</span>
            </dd>
          </div>
        </dl>
      </section>

      <section className="dash-card" aria-labelledby="rc-h">
        <div className="week-head">
          <h2 id="rc-h">Report card</h2>
          <Link href="/how-we-built-it#mastery" className="link">
            How mastery is worked out
          </Link>
        </div>
        <p className="dash-note">
          Each lesson is one skill. The estimate rises with first-try answers, falls with misses, and fades if you haven&rsquo;t
          practised it for a while.
        </p>
        <table className="rc-table" role="table">
          <caption className="visually-hidden">Every lesson, with its status, mastery estimate and review questions</caption>
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">No.</th>
              <th scope="col" role="columnheader">Lesson</th>
              <th scope="col" role="columnheader">Status</th>
              <th scope="col" role="columnheader">Mastery</th>
              <th scope="col" role="columnheader">Review</th>
            </tr>
          </thead>
          {units.map((u) => {
            const p = moduleProgress(state, u.id);
            return (
              <tbody key={u.id} role="rowgroup">
                <tr className="rc-unit" role="row">
                  <th colSpan={5} scope="rowgroup" role="columnheader">
                    <Link href={`/learn/${u.id}`}>
                      Unit {u.n}: {u.title}
                    </Link>{" "}
                    <span className="num rc-unit-count">
                      {p.done}/{p.total} lessons
                    </span>
                  </th>
                </tr>
                {u.lessons.map((l) => {
                  const done = Boolean(state.lessons[l.id]);
                  const started = state.mastery[l.id] !== undefined;
                  const v = masteryOf(state, l.id, today);
                  const open = ready && (done || isLessonUnlocked(state, l.id));
                  const inReview = Object.keys(state.review).filter((k) => k.startsWith(`${l.id}:`));
                  const due = inReview.filter((k) => dueKeys.includes(k)).length;
                  return (
                    <tr key={l.id} role="row">
                      <td className="num rc-n" data-label="No." role="cell">
                        {l.n}
                      </td>
                      <th scope="row" className="rc-title" role="rowheader">
                        {open ? <Link href={`/lesson/${l.id}`}>{l.title}</Link> : l.title}
                      </th>
                      <td data-label="Status" role="cell">
                        {!ready ? null : done ? (
                          <span className="sy-done">
                            <RedPen shape="check" draw="none" /> Done
                          </span>
                        ) : upNext?.id === l.id ? (
                          <Mark draw="none">Up next</Mark>
                        ) : open ? (
                          "Not started"
                        ) : (
                          <span className="rc-dim">Locked</span>
                        )}
                      </td>
                      <td data-label="Mastery" className="num" role="cell">
                        {started ? (
                          <>
                            {masteryLabel(v)} <span className="rc-dim">{Math.round(v * 100)}%</span>
                          </>
                        ) : (
                          <span className="rc-dim">{masteryLabel(undefined)}</span>
                        )}
                      </td>
                      <td data-label="Review" className="num" role="cell">
                        {inReview.length ? (
                          <>
                            {inReview.length} in review{due ? <strong className="rc-due">, {due} due</strong> : null}
                          </>
                        ) : (
                          <span className="rc-dim">None</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            );
          })}
        </table>
        {dueKeys.length ? (
          <p className="rc-foot">
            <Link className="link" href="/review">
              Review the {dueKeys.length} due now
            </Link>
          </p>
        ) : null}
      </section>

      <section className="dash-card" aria-labelledby="wk-h">
        <div className="week-head">
          <h2 id="wk-h">Activity</h2>
          <p className="num">
            {week} / {state.weeklyGoal} XP goal this week
          </p>
        </div>
        <span className="inkbar goal-meter" role="img" aria-label={`${week} of ${state.weeklyGoal} XP this week`}>
          <span style={{ width: `${Math.min(week / state.weeklyGoal, 1) * 100}%` }} />
        </span>
        {week === 0 ? (
          <p className="week-empty">No XP yet this week. One lesson earns about 75 XP, so the goal is two lessons away.</p>
        ) : null}
        {ready ? <ActivityChart state={state} now={now} /> : null}
      </section>

      <section className="dash-card" aria-labelledby="bd-h">
        <h2 id="bd-h">
          Badges <span className="num muted">{earnedCount} of {BADGES.length}</span>
        </h2>
        <ul className="badge-grid">
          {BADGES.map((b) => {
            const at = state.badges[b.id];
            return (
              <li key={b.id} data-earned={Boolean(at)}>
                <BadgeGlyph glyph={b.glyph} earned={Boolean(at)} />
                <div>
                  <p className="badge-name">{b.name}</p>
                  <p className="badge-desc">{at ? `Earned ${new Date(at).toLocaleDateString()}` : b.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="dash-card dash-data" aria-labelledby="data-h">
        <h2 id="data-h">Your data</h2>
        <p>
          Progress is stored only in this browser. Download a backup to keep it safe or move it to another device.
        </p>
        <div className="data-actions">
          <button type="button" className="btn btn-ghost" onClick={download}>
            Download backup
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
            Import backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setMsg(importJson(await f.text()) ? "Backup imported." : "That file isn't a Neuronaut backup.");
              e.target.value = "";
            }}
          />
          <button
            type="button"
            className="btn btn-ghost danger"
            onClick={() => {
              if (confirm("Erase all progress on this device? This can't be undone unless you have a backup.")) {
                localStorage.removeItem(SAMPLE_FLAG);
                setIsSample(false);
                reset();
                setMsg("Progress erased.");
              }
            }}
          >
            Start over
          </button>
        </div>
        {msg && (
          <p className="data-msg" role="status">
            {msg}
          </p>
        )}
      </section>
    </div>
  );
}

function NextUp({ rec, setup }: { rec: ReturnType<typeof recommendNext>; setup?: boolean }) {
  const body =
    rec.kind === "review"
      ? { title: `${rec.count} question${rec.count > 1 ? "s" : ""} due for review`, why: "Reviewing on the day it's due is what makes it stick.", href: "/review", cta: "Start review" }
      : rec.kind === "practice"
        ? { title: `Practise ${rec.lesson.title}`, why: `Your mastery there is ${Math.round(rec.mastery * 100)}%, your lowest.`, href: "/practice", cta: "Practise now" }
        : rec.kind === "lesson"
          ? setup
            ? { title: rec.lesson.title, why: `Two minutes of setup with Pip, then this lesson: about ${rec.lesson.minutes} minutes.`, href: "/start", cta: "Start lesson 1" }
            : { title: rec.lesson.title, why: `Next new lesson, about ${rec.lesson.minutes} minutes.`, href: `/lesson/${rec.lesson.id}`, cta: "Start lesson" }
          : { title: "Everything is mastered", why: "Come back in a week: practice will bring back anything you start to forget.", href: "/learn", cta: "Browse lessons" };
  return (
    <section className="next-up" aria-labelledby="next-h">
      <div>
        <h2 id="next-h">
          <Mark draw="now">Next:</Mark> {body.title}
        </h2>
        <p className="next-why">{body.why}</p>
      </div>
      <Link className="btn btn-primary" href={body.href}>
        {body.cta}
      </Link>
    </section>
  );
}

const CHART_DAYS = 14;
const CW = 560;
const CH = 160;
const PAD = { l: 8, r: 8, t: 8, b: 4 };

/**
 * XP per day for the last 14 days, from the saved history: an ink line with a red-pen circle on
 * the best day and a handwritten note or two. Nothing is drawn until there is something to draw.
 */
function ActivityChart({ state, now }: { state: ProgressState; now: Date }) {
  const days = recentDays(state, CHART_DAYS, now);
  const total = days.reduce((n, d) => n + d.xp, 0);
  if (total === 0) return null;
  const max = Math.max(20, ...days.map((d) => d.xp));
  const x = (i: number) => PAD.l + (i / (CHART_DAYS - 1)) * (CW - PAD.l - PAD.r);
  const y = (xp: number) => PAD.t + (1 - xp / max) * (CH - PAD.t - PAD.b);
  const bestIx = days.reduce((b, d, i) => (d.xp > days[b].xp ? i : b), 0);
  const best = days[bestIx];
  const last = days[CHART_DAYS - 1];
  const date = (day: string) => new Date(`${day}T12:00:00`);
  const long = (day: string) => date(day).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
  const pos = (i: number, xp: number) => ({ left: `${(x(i) / CW) * 100}%`, top: `${(y(xp) / CH) * 100}%` });
  const bestIsToday = bestIx === CHART_DAYS - 1;

  return (
    <figure className="chart">
      <figcaption className="chart-cap">XP earned each day, last {CHART_DAYS} days. {total} XP in all.</figcaption>
      <div className="chart-plot">
        <svg viewBox={`0 0 ${CW} ${CH}`} role="img" aria-label={`Line chart of XP per day for the last ${CHART_DAYS} days. Best day: ${long(best.day)}, ${best.xp} XP. Today: ${last.xp} XP.`}>
          <line className="chart-top" x1={PAD.l} x2={CW - PAD.r} y1={y(max)} y2={y(max)} />
          <line className="chart-base" x1={PAD.l} x2={CW - PAD.r} y1={y(0)} y2={y(0)} />
          <polyline className="chart-line" points={days.map((d, i) => `${x(i).toFixed(1)},${y(d.xp).toFixed(1)}`).join(" ")} />
          {days.map((d, i) => (d.xp > 0 ? <circle key={d.day} className="chart-dot" cx={x(i)} cy={y(d.xp)} r="3.5" /> : null))}
        </svg>
        <span className="chart-max num" aria-hidden="true">
          {max} XP
        </span>
        <RedPen shape="circle" draw="now" className="chart-circle" style={pos(bestIx, best.xp)} />
        <Note as="span" rotate={-3} className="chart-note num" data-side={bestIx > CHART_DAYS / 2 ? "left" : "right"} style={pos(bestIx, best.xp)}>
          {bestIsToday ? "today, " : ""}best day: {best.xp} xp
        </Note>
        {!bestIsToday && last.xp === 0 ? (
          <Note as="span" tone="graphite" rotate={-2} className="chart-note" data-side="left" data-low style={pos(CHART_DAYS - 1, 0)}>
            nothing yet today
          </Note>
        ) : null}
      </div>
      <p className="chart-ticks num" aria-hidden="true">
        {days.map((d, i) =>
          i % 2 === 1 ? (
            <span key={d.day} style={{ left: `${(x(i) / CW) * 100}%` }}>
              {i === CHART_DAYS - 1 ? "today" : date(d.day).getDate()}
            </span>
          ) : null,
        )}
      </p>
      <ol className="visually-hidden">
        {days.map((d) => (
          <li key={d.day}>
            {long(d.day)}: {d.xp} XP
          </li>
        ))}
      </ol>
    </figure>
  );
}
