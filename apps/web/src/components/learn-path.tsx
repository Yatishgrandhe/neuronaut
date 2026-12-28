"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BADGES,
  dayKey,
  dueReviewKeys,
  flashcards,
  hasArt,
  isLessonUnlocked,
  levelProgress,
  masteryLabel,
  masteryOf,
  moduleProgress,
  nextLesson,
  visibleStreak,
} from "@neuronaut/core";
import { BadgeGlyph } from "./badge";
import { GOALS, useDailyGoal } from "./daily-goal";
import { units } from "./home-sky/content";
import { LessonArt } from "./lesson-art";
import { buildPlan, goalLabel } from "./onboarding/plan";
import { useOnboarding } from "./onboarding/store";
import { ArtCredit, StateDot, TRAIN_LESSONS, TrainExtra, type LessonState } from "./path-bits";
import { useProgress } from "./progress";
import "../app/path.css";

/** The lesson to do next, at the top of the page: its picture, what it is, and one button. */
export function NextUp() {
  const { state, ready } = useProgress();
  const current = ready ? nextLesson(state) : undefined;
  const allDone = ready && !current;
  const due = ready ? dueReviewKeys(state, dayKey()).length : 0;
  // The server and the first render show lesson 1, which is right for a first visit.
  const unit = units.find((u) => u.lessons.some((l) => l.id === current?.id)) ?? units[0];
  const l = unit.lessons.find((x) => x.id === current?.id) ?? unit.lessons[0];
  const started = Object.keys(state.lessons).length > 0;

  if (allDone)
    return (
      <section className="lnext" aria-labelledby="next-h">
        <div className="lnext-art">
          <LessonArt name="review" sizes="(max-width: 599px) 120px, 420px" decorative priority loop />
        </div>
        <div className="lnext-copy">
          <p className="lnext-meta">Every lesson done</p>
          <h2 id="next-h">{due ? `${due} review card${due > 1 ? "s" : ""} due today` : "Nothing due today"}</h2>
          <p className="lnext-sum">Questions come back on the day you are likely to forget them.</p>
        </div>
        <Link className="btn btn-primary btn-lg lnext-go" href={due ? "/review" : "/practice"}>
          {due ? "Review now" : "Practise"}
        </Link>
      </section>
    );

  return (
    <section className="lnext" aria-labelledby="next-h">
      <div className="lnext-art">
        {hasArt(l.id) ? <LessonArt name={l.id} sizes="(max-width: 599px) 120px, 420px" decorative priority loop /> : null}
        <ArtCredit />
      </div>
      <div className="lnext-copy">
        <p className="lnext-meta">
          {started ? "Up next" : "Start here"}: lesson <span className="num">{l.n}</span>, <span className="num">{l.minutes}</span> min
        </p>
        <h2 id="next-h">{l.title}</h2>
        <p className="lnext-sum">{l.summary}</p>
      </div>
      <Link className="btn btn-ghost btn-lg lnext-go" href={`/lesson/${l.id}`}>
        {started ? "Continue" : "Start"} lesson {l.n}
      </Link>
    </section>
  );
}

/** The button on a picture header: the next lesson of the course, or of one unit. */
export function LearnStart({ moduleId }: { moduleId?: string }) {
  const { state, ready } = useProgress();
  const unit = units.find((u) => u.id === moduleId);
  const pool = unit ? unit.lessons : units.flatMap((u) => u.lessons);
  const course = ready ? nextLesson(state) : undefined;
  // The server and a first visit: the pool's first lesson.
  const open = ready ? pool.find((l) => !state.lessons[l.id] && isLessonUnlocked(state, l.id)) : pool[0];
  const done = ready && pool.every((l) => state.lessons[l.id]);
  const l = (!moduleId && pool.find((x) => x.id === course?.id)) || open || pool[0];
  const locked = ready && !done && !open;
  const started = ready && Object.keys(state.lessons).length > 0;
  return (
    <Link className="btn btn-primary btn-lg" href={done && !moduleId ? "/practice" : locked ? "/learn" : `/lesson/${l.id}`}>
      {done ? (moduleId ? `Open lesson ${l.n} again` : "Practise what you know least") : locked ? "See where you are" : `${started ? "Continue with" : "Start"} lesson ${l.n}`}
    </Link>
  );
}

/** Phones and tablets: the day in one line under the next lesson. The full panel is further down (#your-day). */
export function DayLine() {
  const { state, ready } = useProgress();
  const [goal] = useDailyGoal();
  const today = ready ? dayKey() : "1970-01-01";
  const streak = ready ? visibleStreak(state, today) : 0;
  const xp = ready ? (state.history[today] ?? 0) : 0;
  const due = ready ? dueReviewKeys(state, today).length : 0;
  return (
    <a className="day-line" href="#your-day">
      <span className="num">
        <strong>{streak}</strong>-day streak
      </span>
      <span className="num">
        <strong>
          {xp}/{goal}
        </strong>{" "}
        XP today
      </span>
      <span className="num">
        <strong>{due}</strong> to review
      </span>
      <span className="visually-hidden">. Goal, study modes and seals</span>
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M4 6.5l4 4 4-4" />
      </svg>
    </a>
  );
}

/**
 * The whole course: each unit, then its lessons as rows with a small picture, a state disc and the
 * state in words. A locked lesson is plain text, not a link.
 */
export function LearnPath() {
  const { state, ready } = useProgress();
  const today = ready ? dayKey() : "1970-01-01";
  const current = ready ? nextLesson(state) : undefined;
  const started = Object.keys(state.lessons).length > 0;
  // The goal picked in /start. It only adds a tag and a line of copy: which lessons are open is
  // still decided by isLessonUnlocked alone.
  const ob = useOnboarding();
  const plan = ob.ready ? buildPlan(ob.state) : null;
  const goal = plan ? goalLabel(plan.goal) : null;

  return (
    <div className="learn-units">
      <p className="sy-goalnote">
        {plan && goal ? (
          <>
            <strong>Your goal: {goal}.</strong> Lessons marked &ldquo;for your goal&rdquo; matter most for it.{" "}
            <Link className="link" href="/start">
              Change
            </Link>
          </>
        ) : (
          <>
            No goal set yet. Setup marks the lessons that matter most for you.{" "}
            <Link className="link" href="/start">
              Set up
            </Link>
          </>
        )}
      </p>
      {units.map((u) => {
        const { done, total } = moduleProgress(state, u.id);
        const canTestOut = ready && u.n > 1 && done < total && !state.testedOut[u.id] && u.lessons.some((l) => !isLessonUnlocked(state, l.id));
        return (
          <section key={u.id} className="lp-unit" aria-labelledby={`unit-${u.id}`}>
            <header className="lp-unit-head">
              <h2 id={`unit-${u.id}`}>
                <span className="lp-unit-n">Unit {u.n}</span> {u.title}
              </h2>
              <p className="lp-unit-d">{u.description}</p>
              <p className="lp-unit-m">
                <span className="lp-pips" aria-hidden="true">
                  {u.lessons.map((l) => (
                    <span key={l.id} data-on={Boolean(state.lessons[l.id]) || undefined} />
                  ))}
                </span>
                <span>
                  <span className="num">{ready ? done : 0}</span> of <span className="num">{total}</span> done, <span className="num">{u.minutes}</span> min in all
                </span>
              </p>
              <p className="lp-unit-links">
                <Link className="link" href={`/learn/${u.id}`}>
                  Unit guide<span className="visually-hidden">: {u.title}</span>
                </Link>
                {ready && done > 0 ? (
                  <Link className="link" href="/practice" aria-label={`Practice ${u.title}: questions from your weakest lessons`}>
                    Practice
                  </Link>
                ) : null}
                {canTestOut ? (
                  <Link className="link" href={`/test-out/${u.id}`}>
                    Know this already? Test out<span className="visually-hidden"> of unit {u.n}</span>
                  </Link>
                ) : null}
              </p>
              {ready && state.testedOut[u.id] && done < total ? <p className="lp-testedout">Tested out: every lesson here is open.</p> : null}
            </header>

            <ol className="lp-rows" aria-label={`Lessons in unit ${u.n}, ${u.title}`}>
              {u.lessons.map((l) => {
                const rec = state.lessons[l.id];
                const st: LessonState = rec ? "done" : current?.id === l.id ? "now" : !ready || isLessonUnlocked(state, l.id) ? "open" : "locked";
                const word = !ready
                  ? null
                  : st === "done"
                    ? "Done"
                    : st === "now"
                      ? started
                        ? "Continue"
                        : "Start"
                      : st === "open"
                        ? "Open"
                        : "Locked";
                const cells = (
                  <>
                    <span className="lp-thumb">
                      {hasArt(l.id) ? <LessonArt name={l.id} sizes="144px" decorative /> : null}
                      {ready ? <StateDot state={st} /> : null}
                    </span>
                    <span className="lp-main">
                      <span className="lp-t">
                        <span className="num lp-n">{l.n}</span> {l.title}
                      </span>
                      <span className="lp-o">{l.summary}</span>
                      <span className="lp-m">
                        <span className="num">{l.minutes} min</span>
                        {plan?.tagged.includes(l.id) ? <span className="lp-goal">For your goal</span> : null}
                      </span>
                    </span>
                    <span className="lp-state">
                      {word}
                      {rec && ready ? <span className="lp-level">{masteryLabel(masteryOf(state, l.id, today))}</span> : null}
                      {st === "locked" ? <span className="visually-hidden">: finish the lesson before it first</span> : null}
                    </span>
                  </>
                );
                return (
                  <li key={l.id} data-state={ready ? st : undefined}>
                    {st === "locked" ? (
                      <span className="lp-row">{cells}</span>
                    ) : (
                      <Link href={`/lesson/${l.id}`} className="lp-row" aria-current={st === "now" ? "step" : undefined}>
                        {cells}
                      </Link>
                    )}
                    {TRAIN_LESSONS.includes(l.id) ? <TrainExtra /> : null}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

const MATCH_BEST = "neuronaut.matchBest";
const CARD_COUNT = flashcards().length;

function Flame() {
  return (
    <svg className="today-flame" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 2.5c.6 3.2-1.8 4.9-3.2 6.8C7.4 11.2 6.5 13 6.5 15a5.5 5.5 0 0 0 11 0c0-2.6-1.3-4.3-2.6-5.6-.2 1.4-.9 2.4-1.9 2.9.4-3.6-.6-7.4-1-9.8z" />
    </svg>
  );
}
const ICONS = {
  review: "M4 12a8 8 0 0 1 13.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 0 1-13.7 5.6L4 15.3M4 20v-4.7h4.7",
  cards: "M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 9h6M9 13h4",
  match: "M4 6h6v5H4zM14 13h6v5h-6zM10 8.5h2a2 2 0 0 1 2 2v5",
} as const;

/**
 * Beside the course (under it on phones): the day at a glance. Streak (a flame that lights once today's goal is met) and
 * level (a bar that fills as XP comes in), the daily goal, and the three study modes as tiles with
 * what each holds right now. Under them, every seal the course gives, earned ones in colour.
 */
export function PathRail() {
  const { state, ready } = useProgress();
  const [goal, setGoal] = useDailyGoal();
  const today = ready ? dayKey() : "1970-01-01";
  const streak = ready ? visibleStreak(state, today) : 0;
  const lp = levelProgress(state.xp);
  const todayXp = ready ? (state.history[today] ?? 0) : 0;
  const pct = Math.min(1, todayXp / goal);
  const met = ready && pct >= 1;
  const due = ready ? dueReviewKeys(state, today).length : 0;
  const goalDef = GOALS.find((g) => g.xp === goal) ?? GOALS[1];
  const [best, setBest] = useState<number | null>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const b = Number(localStorage.getItem(MATCH_BEST));
      setBest(b > 0 ? b : null);
    });
    return () => cancelAnimationFrame(id);
  }, []);
  const earned = BADGES.filter((b) => state.badges[b.id]).length;

  return (
    <aside className="today" id="your-day" aria-label="Your day">
      <section className="today-me" aria-label="Streak and level">
        <div className="today-streak" data-lit={met || undefined}>
          <Flame />
          <p>
            <span className="today-days">
              <span className="today-big num">{streak}</span> {streak === 1 ? "day" : "days"}
            </span>
            <span className="today-sub">{met ? "Today's goal met. Streak lit." : "Meet today's goal to light the streak"}</span>
          </p>
        </div>
        <div className="today-level">
          <p className="today-level-h">
            Level <span className="num">{lp.level}</span>
            <span className="today-sub num">
              {lp.into}/{lp.span} XP
            </span>
          </p>
          <span className="today-bar" role="img" aria-label={`Level ${lp.level}: ${lp.into} of ${lp.span} XP to the next level`}>
            <span style={{ width: `${(lp.into / lp.span) * 100}%` }} />
          </span>
        </div>
      </section>

      <section className="today-goal" aria-labelledby="goal-h">
        <h2 id="goal-h">Daily goal</h2>
        <p className="num today-goal-now">{met ? "Done for today. Nice." : `${todayXp} of ${goal} XP today`}</p>
        <span className="today-bar" role="img" aria-label={`${todayXp} of ${goal} XP today`}>
          <span style={{ width: `${pct * 100}%` }} />
        </span>
        <div className="goal-pick" role="group" aria-label="Choose a daily goal">
          {GOALS.map((g) => (
            <button key={g.xp} type="button" aria-pressed={goal === g.xp} onClick={() => setGoal(g.xp)}>
              <span>{g.label}</span>
              <span className="num today-sub">{g.xp} XP</span>
            </button>
          ))}
        </div>
        <p className="today-goal-msg">
          {goalDef.label}: about <span className="num">{goalDef.minutes}</span> minutes a day, roughly{" "}
          {goal <= 10 ? "one lesson" : goal <= 20 ? "one or two lessons" : "two or three lessons"}.
        </p>
      </section>

      <section className="today-modes" aria-labelledby="study-h">
        <h2 id="study-h">Study modes</h2>
        <ul>
          <li>
            <Link className="mode-tile" href="/review">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={ICONS.review} /></svg>
              <span className="mode-name">Review</span>
              <span className="mode-count num" data-hot={due > 0 || undefined}>{due ? `${due} due now` : "Nothing due"}</span>
            </Link>
          </li>
          <li>
            <Link className="mode-tile" href="/practice/flashcards">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={ICONS.cards} /></svg>
              <span className="mode-name">Flashcards</span>
              <span className="mode-count num">{CARD_COUNT} cards ready</span>
            </Link>
          </li>
          <li>
            <Link className="mode-tile" href="/practice/match">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={ICONS.match} /></svg>
              <span className="mode-name">Match</span>
              <span className="mode-count num">{best ? `Best ${(best / 1000).toFixed(1)}s` : "Beat the clock"}</span>
            </Link>
          </li>
        </ul>
      </section>

      <section className="today-seals" aria-labelledby="seals-h">
        <h2 id="seals-h">
          Seals <span className="today-sub num">{earned} of {BADGES.length}</span>
        </h2>
        <ul>
          {BADGES.map((b) => {
            const has = Boolean(state.badges[b.id]);
            return (
              <li key={b.id} className="seal" data-earned={has || undefined} title={`${b.name}: ${b.description}`}>
                <BadgeGlyph glyph={b.glyph} earned={has} size={36} />
                <span className="visually-hidden">
                  {b.name}, {has ? "earned" : "not earned yet"}: {b.description}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </aside>
  );
}
