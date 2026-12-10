"use client";

import Link from "next/link";
import { useState } from "react";
import {
  completeLesson,
  dayKey,
  dueReviewKeys,
  getLesson,
  getModule,
  isLessonUnlocked,
  levelProgress,
  nextLesson,
  XP,
  type ProgressEvent,
} from "@neuronaut/core";
import { BadgeGlyph } from "./badge";
import { lessonIndex } from "./home-sky/content";
import { Mark, Note, PipSticker, RedPen } from "./notebook";
import { useProgress } from "./progress";
import { Runner, type RunMeta, type RunResult } from "./runner";

type Phase = "cards" | "quiz" | "done";

/** A card's last sentence is its key sentence (as on the home page); one-sentence cards have none. */
function keySentence(body: string): { lead: string; key: string | null } {
  const sentences = body.match(/[^.!?]+[.!?]+["”')]*(\s|$)/g);
  if (!sentences || sentences.length < 2 || sentences.join("").length !== body.length) return { lead: body, key: null };
  return { lead: sentences.slice(0, -1).join("").trim(), key: sentences[sentences.length - 1].trim() };
}

export function LessonPlayer({ lessonId }: { lessonId: string }) {
  const lesson = getLesson(lessonId)!;
  const mod = getModule(lesson.moduleId)!;
  const { state, setState, ready } = useProgress();
  const [phase, setPhase] = useState<Phase>("cards");
  const [card, setCard] = useState(0);
  const [outcome, setOutcome] = useState<{ events: ProgressEvent[]; accuracy: number; meta: RunMeta; next?: { id: string; title: string } } | null>(null);

  const n = lessonIndex[lesson.id]?.n ?? "";

  if (ready && !isLessonUnlocked(state, lessonId) && phase !== "done") {
    return (
      <div className="wrap-read locked-screen">
        <PipSticker pose="think" size={96} />
        <h1>This lesson is still locked</h1>
        <p>Finish the lesson before it in {mod.title} first. Lessons build on each other.</p>
        <Link className="btn btn-primary btn-lg" href={`/learn/${mod.id}`}>
          Back to {mod.title}
        </Link>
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
    setOutcome({ events: r.events, accuracy: r.accuracy, meta, next: nx ? { id: nx.id, title: nx.title } : undefined });
    setPhase("done");
  };

  if (phase === "cards") {
    const c = lesson.cards[card];
    const last = card === lesson.cards.length - 1;
    const { lead, key } = keySentence(c.body);
    return (
      <div className="read-screen">
        <div className="wrap-read runner-top">
          <div className="runner-top-row">
            <p className="runner-count num">
              Lesson {n} · Idea {card + 1} of {lesson.cards.length}
            </p>
            <Link href={`/learn/${mod.id}`} className="runner-quit">
              Back to {mod.title}
            </Link>
          </div>
          <div
            className="inkbar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={lesson.cards.length}
            aria-valuenow={card + 1}
            aria-label={`Idea ${card + 1} of ${lesson.cards.length}`}
          >
            <span style={{ width: `${((card + 1) / lesson.cards.length) * 100}%` }} />
          </div>
        </div>
        <div className="wrap-read">
          <article className="read-card" key={card}>
            <h1>{c.title}</h1>
            <p>
              {lead}
              {key ? (
                <>
                  {" "}
                  <Mark draw="now">{key}</Mark>
                </>
              ) : null}
            </p>
          </article>
          <div className="read-actions">
            {card > 0 && (
              <button type="button" className="btn-secondary read-back" onClick={() => setCard(card - 1)}>
                Back
              </button>
            )}
            <button type="button" className="btn btn-primary btn-lg" autoFocus onClick={() => (last ? setPhase("quiz") : setCard(card + 1))}>
              {last ? "Start the questions" : "Next idea"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "quiz") {
    return (
      <Runner
        items={lesson.exercises.map((e) => ({ key: `${lesson.id}:${e.id}`, exercise: e }))}
        exitHref={`/learn/${mod.id}`}
        onFinish={finish}
        xp={state.lessons[lesson.id] ? undefined : { first: XP.correctFirstTry, retry: XP.correctAfterRetry }}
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

  return (
    <div className="done-screen">
      <div className="wrap-read done-inner">
        <header className="done-head">
          <div>
            <h1>Lesson {n} complete</h1>
            <p className="lede">{lesson.title}</p>
          </div>
          <PipSticker pose="cheer" size={88} rotate={4} className="done-pip" />
        </header>

        <section className="rc" aria-labelledby="rc-h">
          <div className="rc-top">
            <h2 id="rc-h">Report card</h2>
            <p className="rc-grade">
              <span className="rc-pct num">{pct}%</span>
              <RedPen shape="circle" draw="now" className="rc-circle" />
              <span className="visually-hidden"> right on the first try</span>
            </p>
          </div>
          <dl className="rc-rows">
            <div>
              <dt>First-try accuracy</dt>
              <dd className="num">{pct}%</dd>
            </div>
            <div>
              <dt>XP earned</dt>
              <dd className="num">+{xp}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd className="num">{time}</dd>
            </div>
            <div>
              <dt>Streak</dt>
              <dd className="num">
                {state.streak.current} {state.streak.current === 1 ? "day" : "days"}
              </dd>
            </div>
            {bestCombo >= 3 ? (
              <div>
                <dt>Best run</dt>
                <dd className="num">{bestCombo} in a row</dd>
              </div>
            ) : null}
            <div className="rc-level">
              <dt>Level</dt>
              <dd className="num">
                {lp.level}
                <span className="rc-sub">
                  {" "}
                  · {lp.into} of {lp.span} XP to the next
                </span>
                <span className="inkbar" aria-hidden="true">
                  <span style={{ width: `${(lp.into / lp.span) * 100}%` }} />
                </span>
              </dd>
            </div>
          </dl>
          <Note rotate={-2} className="rc-note">
            {levelUp?.type === "level" ? "Level up. " : ""}
            {pct === 100 ? "No misses." : "The ones you missed are in Review."}
          </Note>
          {usedFreeze ? <p className="done-note">A streak freeze covered the day you missed. No stress.</p> : null}
        </section>

        {badges.length > 0 && (
          <section className="new-badges" aria-labelledby="nb-h">
            <h2 id="nb-h">New badge{badges.length > 1 ? "s" : ""}</h2>
            <ul>
              {badges.map((b) => (
                <li key={b.id}>
                  <BadgeGlyph glyph={b.glyph} earned size={56} />
                  <div>
                    <p className="badge-name">{b.name}</p>
                    <p className="badge-desc">{b.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* One clear next step: the next lesson, else the reviews that are due, else the course.
            Everything else is a text link. */}
        <div className="done-actions">
          <p className="done-next">
            {hasNext ? "Keep going" : due ? "One thing left today" : "That was the last lesson"}
            <span>
              {hasNext
                ? `Lesson ${nextN}${nextMin ? `, about ${nextMin} minutes` : ""}.${due ? ` Or clear the ${due} review card${due > 1 ? "s" : ""} from today first.` : ""}`
                : due
                  ? `${due} review card${due > 1 ? "s are" : " is"} due. Reviewing the same day is what makes it stick.`
                  : "Practice and Review keep it from fading."}
            </span>
          </p>
          {hasNext ? (
            <Link className="btn btn-primary btn-lg" href={`/lesson/${outcome!.next!.id}`}>
              Next: {outcome!.next!.title}
            </Link>
          ) : due ? (
            <Link className="btn btn-primary btn-lg" href="/review">
              Review {due} due
            </Link>
          ) : (
            <Link className="btn btn-primary btn-lg" href="/practice">
              Practise what you know least
            </Link>
          )}
          {hasNext && due ? (
            <Link className="btn-secondary" href="/review">
              Review {due} due
            </Link>
          ) : null}
          <Link className="btn-secondary" href="/learn">
            Back to the course
          </Link>
        </div>
      </div>
    </div>
  );
}
