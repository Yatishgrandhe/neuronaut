"use client";

import NumberFlow from "@number-flow/react";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  BADGES,
  MASTERED,
  MAX_FREEZES,
  XP,
  dayKey,
  dueReviewKeys,
  hasArt,
  isLessonUnlocked,
  levelProgress,
  masteryLabel,
  masteryOf,
  moduleProgress,
  nextLesson,
  recommendNext,
  visibleStreak,
  weekXp,
  type ArtKey,
  type ProgressState,
} from "@neuronaut/core";
import { ActivityChart } from "./activity-chart";
import { BadgeGlyph } from "./badge";
import { useDailyGoal } from "./daily-goal";
import { useDemoMode } from "./demo-mode";
import { lessonIndex, units } from "./home-sky/content";
import { goalLabel } from "./onboarding/plan";
import { useOnboarding } from "./onboarding/store";
import { useProgress } from "./progress";
import { StudyArt } from "./study-art";
import { SceneHead } from "./scene-head";
import "../app/study.css";
import "../app/progress.css";

const EPOCH = new Date(0);
/** Rounded down, so a lesson just short of a line never reads as if it had reached it. */
const pct = (p: number) => Math.floor(p * 100 + 1e-6);
/** XP from a lesson with every answer right on the first try (five questions). */
const LESSON_XP = XP.correctFirstTry * 5 + XP.lessonComplete + XP.perfectBonus;

type Group = "strong" | "learning" | "fading";
type Skill = { id: string; now: number; peak: number; group: Group };

/** Every lesson with an estimate, and which of the three lists it belongs in. Each is in exactly one. */
function skillsOf(state: ProgressState, today: string): Skill[] {
  return units
    .flatMap((u) => u.lessons)
    .filter((l) => state.mastery[l.id] !== undefined)
    .map((l) => {
      const now = masteryOf(state, l.id, today);
      const peak = state.mastery[l.id];
      return { id: l.id, now, peak, group: now >= MASTERED ? "strong" : pct(now) < pct(peak) ? "fading" : "learning" };
    });
}

export function Dashboard() {
  const { state, ready, exportJson, importJson, reset } = useProgress();
  // Time-dependent values are computed only on the client (never during prerender).
  const now = ready ? new Date() : EPOCH;
  const today = dayKey(now);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const demo = useDemoMode();
  const ob = useOnboarding();
  const [dailyGoal] = useDailyGoal();
  const goal = ob.ready ? goalLabel(ob.state.goal) : null;
  // A first visit goes through setup; once that's done (or skipped) the button is the lesson itself.
  const needsSetup = !(ob.ready && ob.state.done);

  const lp = levelProgress(state.xp);
  const streak = ready ? visibleStreak(state, today) : 0;
  const week = ready ? weekXp(state, now) : 0;
  const lessonsDone = Object.keys(state.lessons).length;
  const totalLessons = units.reduce((n, u) => n + u.lessons.length, 0);
  const rec = ready ? recommendNext(state, today) : null;
  const due = ready ? dueReviewKeys(state, today) : [];
  const upNext = ready ? nextLesson(state)?.id : undefined;
  const skills = ready ? skillsOf(state, today) : [];
  const badges = [...BADGES].sort((a, b) => (state.badges[b.id] ?? "").localeCompare(state.badges[a.id] ?? ""));
  const earned = BADGES.filter((b) => state.badges[b.id]).length;
  const hasXp = ready && Object.values(state.history).some((x) => x > 0);

  const download = () => {
    const blob = new Blob([exportJson()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `neuronaut-progress-${dayKey()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("Backup downloaded. Import it on another device to carry your progress over.");
  };

  const next = rec ? nextStep(rec, lessonsDone === 0 && needsSetup, state) : null;

  return (
    <>
      <SceneHead
        name="library"
        clip="library"
        size="compact"
        title="My progress"
        line={
          demo.on
            ? "This is sample progress, not yours: six days of lessons run through the real engine."
            : lessonsDone === 0
              ? "Finish your first lesson to start your streak and earn your first badge."
              : `${lessonsDone} of ${totalLessons} lessons complete.`
        }
        action={
          <>
            {next ? (
              <Link className="btn btn-primary btn-lg" href={next.href}>
                {next.cta}
              </Link>
            ) : null}
            {demo.on ? (
              <button
                type="button"
                className="btn btn-ghost btn-lg"
                onClick={() => {
                  demo.disable();
                  setMsg(null);
                }}
              >
                Restore my progress
              </button>
            ) : null}
          </>
        }
      />
      <div className="wrap dash study-wrap">
      <div className="pg-top">
        {/* Progress loads after hydration: the block keeps its height while it does. */}
        <div className="pg-lead">{next ? <NextUp next={next} /> : null}</div>

        <section className="pg-sum" aria-label="Summary">
          <dl className="pg-stats">
            <div>
              <dt>Level</dt>
              <dd>
                <span className="pg-big">
                  <NumberFlow value={lp.level} />
                </span>
                <span className="pg-meter" aria-hidden="true">
                  <span style={{ width: `${(lp.into / lp.span) * 100}%` }} />
                </span>
                <span className="pg-sub num">
                  {lp.span - lp.into} XP to level {lp.level + 1}
                </span>
              </dd>
            </div>
            <div>
              <dt>Day streak</dt>
              <dd>
                <span className="pg-big">
                  <NumberFlow value={streak} />
                </span>
                <span className="pg-sub num">Best: {state.streak.longest}</span>
              </dd>
            </div>
            <div>
              <dt>Total XP</dt>
              <dd>
                <span className="pg-big">
                  <NumberFlow value={state.xp} />
                </span>
                <span className="pg-sub num">{week} this week</span>
              </dd>
            </div>
            <div>
              <dt>Streak freezes</dt>
              <dd>
                <span className="pg-big">
                  {state.streak.freezes}
                  <span className="pg-of"> of {MAX_FREEZES}</span>
                </span>
                <span className="pg-sub">Each covers a missed day.</span>
              </dd>
            </div>
          </dl>
          <p className="pg-goal">
            <span>
              <strong>Your goal:</strong> {goal ?? "not set yet"}.
            </span>{" "}
            <Link className="link" href="/start">
              {goal ? "Change" : "Set one up"}
            </Link>
          </p>
        </section>
      </div>

      <section className="pg-sec" aria-labelledby="ms-h">
        <div className="pg-sec-head">
          <h2 id="ms-h">What you know</h2>
          <Link href="/how-we-built-it#mastery" className="link">
            How mastery is worked out
          </Link>
        </div>
        {skills.length ? (
          <Glance skills={skills} />
        ) : (
          <p className="pg-note">
            Each lesson gets an estimate of how well you know it. It rises with first-try answers, falls with misses, and fades if
            you leave it for a while.
          </p>
        )}
        <div className="pg-units">
          {units.map((u) => {
            const p = moduleProgress(state, u.id);
            return (
              <section key={u.id} aria-labelledby={`ms-${u.id}`}>
                <h3 id={`ms-${u.id}`}>
                  <Link href={`/learn/${u.id}`}>
                    Unit {u.n}: {u.title}
                  </Link>{" "}
                  <span className="pg-count num">
                    {p.done} of {p.total} done
                  </span>
                </h3>
                <ul className="pg-skills">
                  {u.lessons.map((l) => {
                    const skill = skills.find((s) => s.id === l.id);
                    const done = Boolean(state.lessons[l.id]);
                    const open = ready && (done || isLessonUnlocked(state, l.id));
                    const inReview = Object.keys(state.review).filter((k) => k.startsWith(`${l.id}:`));
                    const dueHere = inReview.filter((k) => due.includes(k)).length;
                    const notes = [
                      skill && skill.group === "fading" ? `was ${pct(skill.peak)}%` : null,
                      dueHere ? `${dueHere} due for review` : inReview.length ? `${inReview.length} in review` : null,
                    ].filter(Boolean);
                    return (
                      <li key={l.id} className="pg-skill" data-group={skill?.group} data-locked={(ready && !open) || undefined}>
                        <span className="pg-n num">{l.n}</span>
                        {open ? (
                          <Link className="pg-t" href={`/lesson/${l.id}`}>
                            {l.title}
                          </Link>
                        ) : (
                          <span className="pg-t">{l.title}</span>
                        )}
                        <span className="pg-v num">{skill ? `${pct(skill.now)}%` : null}</span>
                        <span className="pg-meter" aria-hidden="true">
                          {skill ? (
                            <>
                              <span style={{ width: `${pct(skill.now)}%` }} />
                              {skill.group === "fading" ? (
                                <i style={{ left: `${pct(skill.now)}%`, width: `${pct(skill.peak) - pct(skill.now)}%` }} />
                              ) : null}
                            </>
                          ) : null}
                        </span>
                        <span className="pg-s">
                          {!ready
                            ? "\u00a0"
                            : skill
                              ? [skill.group === "fading" ? "Fading" : masteryLabel(skill.now), ...notes].join(", ")
                              : upNext === l.id
                                ? "Up next"
                                : open
                                  ? "Not started"
                                  : "Locked"}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </section>

      <div className="pg-pair">
        <section className="pg-sec" aria-labelledby="wk-h">
          <h2 id="wk-h">Activity</h2>
          <p className="pg-note num">
            {week} of {state.weeklyGoal} XP this week.
          </p>
          <span className="pg-meter pg-week" aria-hidden="true">
            <span style={{ width: `${Math.min(week / state.weeklyGoal, 1) * 100}%` }} />
          </span>
          {hasXp ? (
            <ActivityChart state={state} now={now} dailyGoal={dailyGoal} />
          ) : (
            <p className="pg-note pg-nochart">
              {ready ? `Your chart starts with your first lesson. One lesson is worth up to ${LESSON_XP} XP.` : null}
            </p>
          )}
        </section>

        <section className="pg-sec" aria-labelledby="bd-h">
          <h2 id="bd-h">Badges</h2>
          <p className="pg-note num">
            {earned} of {BADGES.length} earned.
          </p>
          <ul className="pg-badges">
            {badges.map((b) => {
              const on = state.badges[b.id];
              return (
                <li key={b.id} data-earned={Boolean(on)}>
                  <BadgeGlyph glyph={b.glyph} earned={Boolean(on)} size={48} />
                  <div>
                    <p className="badge-name">{b.name}</p>
                    <p className="badge-desc">
                      {on ? `Earned ${new Date(on).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}` : b.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className="pg-sec pg-data" aria-labelledby="data-h">
        <div>
          <h2 id="data-h">Your data</h2>
          <p className="pg-note">
            {demo.on
              ? "You're looking at sample progress. Restore yours to download it."
              : "Progress is stored only in this browser. Download a backup to keep it safe or move it to another device."}
          </p>
          {msg ? (
            <p className="data-msg" role="status">
              {msg}
            </p>
          ) : null}
        </div>
        <div className="data-actions">
          {ready && lessonsDone === 0 && !demo.on ? (
            <button type="button" className="btn btn-ghost" onClick={demo.enable}>
              See this page with sample progress
            </button>
          ) : null}
          <button type="button" className="btn btn-ghost" onClick={download} disabled={demo.on}>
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
              const input = e.currentTarget;
              const f = input.files?.[0];
              if (!f) return;
              const text = await f.text();
              // A backup belongs to the visitor's own progress, never to the sample.
              const leaveSample = () => {
                if (demo.on) demo.disable();
              };
              setMsg(importJson(text, leaveSample) ? "Backup imported." : "That file isn't a Neuronaut backup.");
              input.value = "";
            }}
          />
          <button
            type="button"
            className="btn btn-ghost danger"
            onClick={() => {
              if (confirm("Erase all progress on this device? This can't be undone unless you have a backup.")) {
                if (demo.on) demo.disable();
                reset();
                setMsg("Progress erased.");
              }
            }}
          >
            Start over
          </button>
        </div>
      </section>
      </div>
    </>
  );
}

const GROUPS: { id: Group; title: string; none: string }[] = [
  { id: "strong", title: "Strong", none: `Nothing at ${MASTERED * 100}% yet.` },
  { id: "learning", title: "Still learning", none: "None right now." },
  { id: "fading", title: "Fading", none: "Nothing is slipping." },
];

/** The answer before the detail: which lessons are strong, which are on the way, which are slipping. */
function Glance({ skills }: { skills: Skill[] }) {
  return (
    <dl className="pg-glance">
      {GROUPS.map((g) => {
        // Strongest first in the first list, weakest first in the other two.
        const list = skills.filter((s) => s.group === g.id).sort((a, b) => (g.id === "strong" ? b.now - a.now : a.now - b.now));
        const more = list.length - 3;
        return (
          <div key={g.id} data-group={g.id}>
            <dt>
              <span className="pg-key" aria-hidden="true" />
              {g.title} <span className="num">{list.length}</span>
            </dt>
            <dd>
              {list.length
                ? `${list
                    .slice(0, 3)
                    .map((s) => `${lessonIndex[s.id].n} ${lessonIndex[s.id].title}`)
                    .join("; ")}${more > 0 ? `; and ${more} more` : ""}`
                : g.none}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** What to do next: the header's button and the block under it say the same thing. */
function nextStep(rec: ReturnType<typeof recommendNext>, setup: boolean, state: ProgressState) {
  const lessonArt = (id: string): ArtKey => (hasArt(id) ? id : "practice");
  const body: { title: string; why: string; href: string; cta: string; art: ArtKey } =
    rec.kind === "review"
      ? {
          title: `${rec.count} question${rec.count > 1 ? "s" : ""} due for review`,
          why: "Reviewing on the day it's due is what makes it stick.",
          href: "/review",
          cta: "Start review",
          art: "review",
        }
      : rec.kind === "practice"
        ? {
            title: `Practise ${rec.lesson.title}`,
            why: `Your mastery there is ${pct(rec.mastery)}%, your lowest.`,
            href: "/practice",
            cta: "Practise now",
            art: lessonArt(rec.lesson.id),
          }
        : rec.kind === "lesson"
          ? {
              title: rec.lesson.title,
              why: setup
                ? `A short setup first, then this lesson: about ${rec.lesson.minutes} minutes.`
                : `Your next new lesson, about ${rec.lesson.minutes} minutes.`,
              href: setup ? "/start" : `/lesson/${rec.lesson.id}`,
              cta: Object.keys(state.lessons).length ? `Start lesson ${lessonIndex[rec.lesson.id]?.n ?? ""}`.trim() : "Start lesson 1",
              art: lessonArt(rec.lesson.id),
            }
          : {
              title: "Everything is mastered",
              why: "Come back in a week: practice will bring back anything you start to forget.",
              href: "/learn",
              cta: "Browse lessons",
              art: "practice",
            };
  return body;
}

function NextUp({ next: body }: { next: ReturnType<typeof nextStep> }) {
  return (
    <section className="pg-next" aria-labelledby="next-h">
      <div>
        <h2 id="next-h">
          <span>Next:</span> <Link href={body.href}>{body.title}</Link>
        </h2>
        <p>{body.why}</p>
      </div>
      <StudyArt name={body.art} sizes="(min-width: 1024px) 360px, 45vw" />
    </section>
  );
}
