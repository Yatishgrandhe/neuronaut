"use client";

import NumberFlow from "@number-flow/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  completeLesson,
  dayKey,
  dueReviewKeys,
  getLesson,
  getModule,
  modules,
  hasArt,
  isLessonUnlocked,
  levelProgress,
  nextLesson,
  XP,
  type ProgressEvent,
} from "@neuronaut/core";
import { BadgeGlyph } from "./badge";
import { lessonIndex } from "./home-sky/content";
import { lessonSteps } from "./lesson-flow";
import { LessonArt } from "./lesson-art";
import { Mark } from "./notebook";
import { ArtCredit, TrainExtra, TRAIN_LESSONS } from "./path-bits";
import { PipDrawer } from "./pip-drawer";
import { useProgress } from "./progress";
import { Scene } from "./scene";
import { AiLine, UNIT_SCENES } from "./scene-head";
import { exercisePrompt } from "./exercise";
import { Runner, type RunMeta, type RunResult } from "./runner";

type Phase = "run" | "done";

/** A card's last sentence is its key sentence (as on the home page); one-sentence cards have none. */
function keySentence(body: string): { lead: string; key: string | null } {
  const sentences = body.match(/[^.!?]+[.!?]+["”')]*(\s|$)/g);
  if (!sentences || sentences.length < 2 || sentences.join("").length !== body.length) return { lead: body, key: null };
  return { lead: sentences.slice(0, -1).join("").trim(), key: sentences[sentences.length - 1].trim() };
}

/** An idea card's text, with its key sentence on the soft tint. */
function CardBody({ body }: { body: string }) {
  const { lead, key } = keySentence(body);
  return (
    <>
      {lead}
      {key ? (
        <>
          {" "}
          <Mark draw="none">{key}</Mark>
        </>
      ) : null}
    </>
  );
}

/** Counts from zero once, when the finish screen appears. */
function CountUp({ to, prefix }: { to: number; prefix?: string }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setValue(to), 250);
    return () => clearTimeout(t);
  }, [to]);
  return <NumberFlow value={value} prefix={prefix} />;
}

/** A few flat paper pieces that fall once (motion.css; not drawn under reduced motion). */
function Confetti() {
  return (
    <span className="confetti" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => (
        <i key={i} style={{ "--x": `${4 + ((i * 37) % 92)}%`, "--d": `${(i % 6) * 70}ms`, "--dx": `${((i * 53) % 90) - 45}px`, "--r": `${((i * 97) % 540) - 270}deg` } as React.CSSProperties} />
      ))}
    </span>
  );
}

export function LessonPlayer({ lessonId }: { lessonId: string }) {
  const lesson = getLesson(lessonId)!;
  const mod = getModule(lesson.moduleId)!;
  const { state, setState, ready } = useProgress();
  const [phase, setPhase] = useState<Phase>("run");
  const router = useRouter();
  /** The finish screen's way on: the camera goes into the picture, then the next page opens. */
  const [leaving, setLeaving] = useState(false);
  const [outcome, setOutcome] = useState<{ events: ProgressEvent[]; accuracy: number; meta: RunMeta; missed: string[]; next?: { id: string; title: string } } | null>(null);

  const n = lessonIndex[lesson.id]?.n ?? "";
  const art = hasArt(lesson.id) ? lesson.id : null;
  // The finish replaces a long page: start it at the top, with focus on its heading.
  const doneH = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (phase !== "done") return;
    window.scrollTo(0, 0);
    doneH.current?.focus({ preventScroll: true });
  }, [phase]);

  if (ready && !isLessonUnlocked(state, lessonId) && phase !== "done") {
    return (
      <div className="fin fin-locked">
        <div className="fin-band">
          <div className="fin-copy">
            <h1>This lesson is still locked</h1>
            <p className="fin-title">Finish the lesson before it in {mod.title} first. Lessons build on each other.</p>
            <Link className="btn btn-primary btn-lg fin-cta" href={`/learn/${mod.id}`}>
              Back to {mod.title}
            </Link>
          </div>
          {art ? (
            <div className="fin-art">
              <LessonArt name={art} sizes="(max-width: 767px) 60vw, 50vw" priority />
              <ArtCredit />
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  const finish = (results: RunResult[], meta: RunMeta) => {
    const r = completeLesson(
      state,
      lesson,
      results.map((x) => ({ exerciseId: x.key.split(":")[1], correct: x.correct, retried: x.retried })),
    );
    setState(r.state);
    const nx = nextLesson(r.state);
    const missed = results.filter((x) => x.retried || !x.correct).map((x) => x.key.split(":")[1]);
    setOutcome({ events: r.events, accuracy: r.accuracy, meta, missed, next: nx ? { id: nx.id, title: nx.title } : undefined });
    setPhase("done");
  };

  if (phase === "run") {
    // The reading view: idea cards with check-yourself questions between them (lesson-flow.ts).
    const steps = lessonSteps(lesson).map((st) =>
      st.kind === "card"
        ? { key: `${lesson.id}:card${st.index}`, card: { title: st.card.title, body: <CardBody body={st.card.body} /> } }
        : { key: `${lesson.id}:${st.exercise.id}`, exercise: st.exercise },
    );
    return (
      <Runner
        items={steps}
        exitHref={`/learn/${mod.id}`}
        onFinish={finish}
        xp={state.lessons[lesson.id] ? undefined : { first: XP.correctFirstTry, retry: XP.correctAfterRetry }}
        flow={{
          title: lesson.title,
          meta: (
            <>
              Lesson <span className="num">{n}</span> · <span className="num">{lesson.minutes}</span> min
            </>
          ),
          exitLabel: mod.title,
          art: art ? (
            <>
              <LessonArt name={art} sizes="(max-width: 767px) 40vw, (max-width: 1023px) 300px, 42vw" priority loop />
              <ArtCredit />
            </>
          ) : null,
          aside: <PipDrawer lessonId={lesson.id} lessonTitle={lesson.title} />,
        }}
      />
    );
  }

  const events = outcome?.events ?? [];
  const xp = events.filter((e) => e.type === "xp").reduce((n, e) => n + (e.type === "xp" ? e.amount : 0), 0);
  const badges = events.flatMap((e) => (e.type === "badge" ? [e.badge] : []));
  const streakEv = events.find((e) => e.type === "streak");
  const levelUp = events.find((e) => e.type === "level");
  const lp = levelProgress(state.xp);
  const pct = Math.round((outcome?.accuracy ?? 0) * 100);
  const secs = Math.round((outcome?.meta.ms ?? 0) / 1000);
  const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;

  const hasNext = Boolean(outcome?.next && outcome.next.id !== lesson.id);
  const usedFreeze = streakEv?.type === "streak" && streakEv.usedFreeze;
  const bestCombo = outcome?.meta.bestCombo ?? 0;
  // Read-only: how many review cards are due right now (a question missed in this lesson is due today).
  const due = dueReviewKeys(state, dayKey()).length;
  const nextN = hasNext ? (lessonIndex[outcome!.next!.id]?.n ?? "") : "";
  const nextMin = hasNext ? lessonIndex[outcome!.next!.id]?.minutes : undefined;

  const missed = lesson.exercises.filter((e) => outcome?.missed.includes(e.id));
  // One clear next step: the next lesson, else the reviews that are due, else practice.
  const primary = hasNext
    ? { href: `/lesson/${outcome!.next!.id}`, label: `Next: ${outcome!.next!.title}`, note: `Lesson ${nextN}${nextMin ? `, about ${nextMin} minutes` : ""}.` }
    : due
      ? { href: "/review", label: `Review ${due} due`, note: `${due} review card${due > 1 ? "s are" : " is"} due. Reviewing the same day is what makes it stick.` }
      : { href: "/practice", label: "Practise what you know least", note: "That was the last lesson. Practice and Review keep it from fading." };

  return (
    <div className="fin">
      <Confetti />
      <div className="fin-band fin-scene" data-leaving={leaving || undefined}>
        <div className="fin-pic">
          <Scene name={UNIT_SCENES[modules.indexOf(mod) % UNIT_SCENES.length]} priority travel={0.5} />
        </div>
        <div className="fin-copy">
          <h1 ref={doneH} tabIndex={-1}>
            Lesson {n} complete
          </h1>
          <p className="fin-title">{lesson.title}</p>
          <dl className="fin-stats">
            <div>
              <dt>Right first try</dt>
              <dd className="num">{pct}%</dd>
            </div>
            <div>
              <dt>XP earned</dt>
              <dd className="num">
                <CountUp to={xp} prefix="+" />
              </dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd className="num">{time}</dd>
            </div>
            {bestCombo >= 3 ? (
              <div className="fin-run">
                <dt>Best run</dt>
                <dd className="num">{bestCombo} in a row</dd>
              </div>
            ) : null}
          </dl>
          <Link
            className="btn btn-primary btn-lg fin-cta"
            href={primary.href}
            onClick={(e) => {
              // A new tab, or less motion: an ordinary link.
              if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
              e.preventDefault();
              if (leaving) return;
              setLeaving(true);
              setTimeout(() => router.push(primary.href), 620);
            }}
          >
            {primary.label}
          </Link>
          <p className="fin-note">{primary.note}</p>
          <AiLine />
        </div>
      </div>

      <div className="fin-body">
        <section className="fin-learned" aria-labelledby="learned-h">
          <h2 id="learned-h">What you covered</h2>
          <ul>
            {lesson.cards.map((c) => (
              <li key={c.title}>
                <h3>{c.title}</h3>
                <p>{c.body}</p>
              </li>
            ))}
          </ul>
          {TRAIN_LESSONS.includes(lesson.id) ? <TrainExtra /> : null}
        </section>

        <div className="fin-side">
          <section aria-labelledby="back-h">
            <h2 id="back-h">{missed.length ? "Coming back in Review" : "No misses"}</h2>
            {missed.length ? (
              <ul className="fin-missed">
                {missed.map((e) => (
                  <li key={e.id}>{e.kind === "truefalse" ? e.statement : exercisePrompt(e)}</li>
                ))}
              </ul>
            ) : (
              <p>Every question right on the first try.</p>
            )}
            {hasNext && due ? (
              <Link className="btn-secondary" href="/review">
                Review {due} due
              </Link>
            ) : null}
          </section>
          <section aria-labelledby="lvl-h">
            <h2 id="lvl-h">
              {levelUp?.type === "level" ? "Level up: level" : "Level"} <span className="num">{lp.level}</span>
            </h2>
            <span className="inkbar" aria-hidden="true">
              <span style={{ width: `${(lp.into / lp.span) * 100}%` }} />
            </span>
            <p className="num">
              {lp.into} of {lp.span} XP to the next. Streak: {state.streak.current} {state.streak.current === 1 ? "day" : "days"}.
            </p>
            {usedFreeze ? <p>A streak freeze covered the day you missed.</p> : null}
          </section>
          {badges.length > 0 ? (
            <section className="fin-badges" aria-labelledby="nb-h">
              <h2 id="nb-h">New seal{badges.length > 1 ? "s" : ""}</h2>
              <ul>
                {badges.map((b) => (
                  <li key={b.id}>
                    <BadgeGlyph glyph={b.glyph} earned size={48} />
                    <div>
                      <p className="badge-name">{b.name}</p>
                      <p className="badge-desc">{b.description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <Link className="btn-secondary" href="/learn">
            Back to the course
          </Link>
        </div>
      </div>
    </div>
  );
}
