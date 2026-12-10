"use client";

import Link from "next/link";
import {
  dayKey,
  dueReviewKeys,
  isLessonUnlocked,
  levelProgress,
  masteryLabel,
  masteryOf,
  moduleProgress,
  nextLesson,
  visibleStreak,
} from "@neuronaut/core";
import { GOALS, useDailyGoal } from "./daily-goal";
import { units } from "./home-sky/content";
import { Mark, RedPen } from "./notebook";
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
                        <Mark draw="now">{started ? "Up next" : "Start here"}</Mark>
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

/** Above the syllabus: streak and level as plain numbers, the daily goal, and the study modes. */
export function PathRail() {
  const { state, ready } = useProgress();
  const [goal, setGoal] = useDailyGoal();
  const today = ready ? dayKey() : "1970-01-01";
  const streak = ready ? visibleStreak(state, today) : 0;
  const lp = levelProgress(state.xp);
  const todayXp = ready ? (state.history[today] ?? 0) : 0;
  const pct = Math.min(1, todayXp / goal);
  const due = ready ? dueReviewKeys(state, today).length : 0;
  const anyDone = Object.keys(state.lessons).length > 0;

  return (
    <aside className="today" aria-label="Your day">
      <dl className="today-stats">
        <div>
          <dt>Streak</dt>
          <dd>
            <span className="num">{streak}</span> {streak === 1 ? "day" : "days"}
          </dd>
        </div>
        <div>
          <dt>Level</dt>
          <dd>
            <span className="num">{lp.level}</span>{" "}
            <span className="today-sub num">
              {lp.into}/{lp.span} XP
            </span>
          </dd>
        </div>
      </dl>

      <section className="today-goal" aria-labelledby="goal-h">
        <h2 id="goal-h">Daily goal</h2>
        <p className="num today-goal-now">{pct >= 1 ? "Done for today." : `${todayXp} of ${goal} XP today`}</p>
        <span className="inkbar" role="img" aria-label={`${todayXp} of ${goal} XP today`}>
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
      </section>

      <section className="today-modes" aria-labelledby="study-h">
        <h2 id="study-h">Study modes</h2>
        <ul>
          <li>
            <Link href="/review">Review</Link>
            <span className="today-sub num">{due ? `${due} due now` : "Nothing due"}</span>
          </li>
          <li>
            <Link href="/practice/flashcards">Flashcards</Link>
            <span className="today-sub">{anyDone ? "Flip through the big ideas" : "Every lesson's big ideas"}</span>
          </li>
          <li>
            <Link href="/practice/match">Match</Link>
            <span className="today-sub">Pair terms with their meaning</span>
          </li>
        </ul>
      </section>
    </aside>
  );
}
