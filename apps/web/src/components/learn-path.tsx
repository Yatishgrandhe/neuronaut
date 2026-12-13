"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BADGES,
  dayKey,
  dueReviewKeys,
  flashcards,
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
import { RedPen } from "./notebook";
import { buildPlan, goalLabel } from "./onboarding/plan";
import { useOnboarding } from "./onboarding/store";
import { useProgress } from "./progress";
import "../app/syllabus.css";
import "../app/path.css";

/**
 * The syllabus at full size: every unit and lesson as a textbook table of contents, with this
 * browser's progress in the status column. "Done" gets a red-pen check and its mastery level,
 * the next lesson gets the highlighter, and a locked lesson is plain text, not a link.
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
    <div className="learn-sy">
      <p className="sy-goalnote">
        {plan && goal ? (
          <>
            <strong>Your goal: {goal}.</strong> Lessons marked &ldquo;goal&rdquo; matter most for it; your focus is Unit {plan.focus.n}.{" "}
            <Link className="link" href="/start">
              Change
            </Link>
          </>
        ) : (
          <>
            No goal set yet. Two minutes of setup marks the lessons that matter most for you.{" "}
            <Link className="link" href="/start">
              Set up
            </Link>
          </>
        )}
      </p>
      {units.map((u) => {
        const { done, total } = moduleProgress(state, u.id);
        return (
          <section key={u.id} className="sy-unit" aria-labelledby={`unit-${u.id}`}>
            <header className="sy-unit-head">
              <h2 className="sy-unit-h" id={`unit-${u.id}`}>
                <span className="sy-unit-n">Unit {u.n}</span>
                <span className="sy-unit-t">{u.title}</span>
              </h2>
              <p className="sy-unit-d">{u.description}</p>
              <p className="sy-unit-m">
                {ready ? (
                  <>
                    <span className="num">{done}</span> of <span className="num">{total}</span> done
                  </>
                ) : (
                  <>
                    <span className="num">{total}</span> lessons
                  </>
                )}{" "}
                · <span className="num">{u.minutes}</span> minutes
              </p>
              {ready && u.n > 1 && done < total && !state.testedOut[u.id] && u.lessons.some((l) => !isLessonUnlocked(state, l.id)) ? (
                <Link className="sy-testout" href={`/test-out/${u.id}`}>
                  <span aria-hidden="true">⤳</span> Jump here? Test out
                  <span className="sy-testout-sub">3 questions · +30 XP</span>
                </Link>
              ) : ready && state.testedOut[u.id] && done < total ? (
                <p className="sy-testedout">Tested out: every lesson here is open.</p>
              ) : null}
              <p className="sy-unit-links">
                <Link className="link" href={`/learn/${u.id}`}>
                  Unit guide and sources
                </Link>
                {ready && done > 0 ? (
                  <Link className="link" href="/practice" aria-label={`Practice ${u.title}: questions from your weakest lessons`}>
                    Unit practice
                  </Link>
                ) : (
                  <span className="sy-unit-off">Practice opens after your first lesson here.</span>
                )}
              </p>
            </header>

            <ol className="sy-rows" aria-label={`Lessons in unit ${u.n}, ${u.title}`}>
              {u.lessons.map((l) => {
                const rec = state.lessons[l.id];
                const locked = ready && !rec && !isLessonUnlocked(state, l.id);
                const level = rec ? masteryLabel(masteryOf(state, l.id, today)) : null;
                const cells = (
                  <>
                    <span className="sy-n num">
                      {l.n}
                      {plan?.tagged.includes(l.id) ? (
                        <span className="sy-goal">
                          goal<span className="visually-hidden">: matters most for your goal</span>
                        </span>
                      ) : null}
                    </span>
                    <span className="sy-main">
                      <span className="sy-t">{l.title}</span>
                      <span className="sy-o">{l.summary}</span>
                    </span>
                    <span className="sy-min">
                      <span className="num">{l.minutes}</span> min
                    </span>
                    <span className="sy-status">
                      {!ready ? null : rec ? (
                        <>
                          <span className="sy-done">
                            <RedPen shape="check" draw="now" /> Done
                          </span>
                          <span className="sy-level">{level}</span>
                        </>
                      ) : current?.id === l.id ? (
                        <span className="sy-go">{started ? "Continue" : "Start"}</span>
                      ) : locked ? (
                        <span className="sy-locked">
                          Locked<span className="visually-hidden">: finish the lesson before it first</span>
                        </span>
                      ) : null}
                    </span>
                  </>
                );
                return (
                  <li key={l.id}>
                    {locked ? (
                      <span className="sy-row" data-locked>
                        {cells}
                      </span>
                    ) : (
                      <Link href={`/lesson/${l.id}`} className="sy-row" aria-current={current?.id === l.id ? "step" : undefined}>
                        {cells}
                      </Link>
                    )}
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
 * Above the syllabus: the day at a glance. Streak (a flame that lights once today's goal is met) and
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
    <aside className="today" aria-label="Your day">
      <section className="today-me" aria-label="Streak and level">
        <div className="today-streak" data-lit={met || undefined}>
          <Flame />
          <p>
            <span className="today-big num">{streak}</span> {streak === 1 ? "day" : "days"}
            <span className="today-sub">{met ? "Today's goal met. Streak lit." : "Streak: meet today's goal to light it"}</span>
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
