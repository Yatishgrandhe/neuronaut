"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { completeTestOut, hasArt, TEST_OUT_PASS, TEST_OUT_XP, testOutQuestions } from "@neuronaut/core";
import { units } from "./home-sky/content";
import { LessonArt } from "./lesson-art";
import { ArtCredit } from "./path-bits";
import { useProgress } from "./progress";
import { Runner, type RunItem } from "./runner";
import "../app/study.css";
import "../app/test-out.css";

type Phase = { kind: "intro" } | { kind: "run" } | { kind: "result"; right: number; passed: boolean; already: boolean };

/**
 * "Jump here? Test out": three questions from a unit's later lessons. Two right on the first try
 * opens every lesson in the unit and pays TEST_OUT_XP once (the engine decides; see completeTestOut).
 */
export function TestOut({ moduleId }: { moduleId: string }) {
  const { state, ready, setState } = useProgress();
  const unit = units.find((u) => u.id === moduleId)!;
  const items = useMemo<RunItem[]>(() => testOutQuestions(moduleId).map((q) => ({ key: q.key, exercise: q.exercise })), [moduleId]);
  const [phase, setPhase] = useState<Phase>({ kind: "intro" });
  const already = ready && Boolean(state.testedOut[moduleId]);

  if (phase.kind === "run") {
    return (
      <Runner
        items={items}
        exitHref="/learn"
        stack
        onFinish={(results) => {
          const right = results.filter((r) => r.correct && !r.retried).length;
          const r = completeTestOut(state, moduleId, right);
          if (r.state !== state) setState(r.state);
          setPhase({ kind: "result", right, passed: r.passed, already });
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  if (phase.kind === "result") {
    const { right, passed } = phase;
    return (
      <div className="wrap study testout to-page">
        <header className="study-head">
          <Link href="/learn" className="back-link">
            Back to the course
          </Link>
          <p className="testout-score num" data-pass={passed || undefined}>
            {right} of {items.length}
          </p>
          <h1>{passed ? `Unit ${unit.n} is open` : "Not this time"}</h1>
          <p className="lede">
            {passed
              ? phase.already
                ? `You had already tested out of ${unit.title}, so there's no extra XP this time.`
                : `Every lesson in ${unit.title} is open now, and you earned ${TEST_OUT_XP} XP and the Jump Ahead seal.`
              : `You need ${TEST_OUT_PASS} right on the first try. The lessons are still there in order, and you can try again any time.`}
          </p>
        </header>
        <div className="study-actions">
          {passed ? (
            <Link className="btn btn-primary btn-lg" href={`/lesson/${unit.lessons[1]?.id ?? unit.lessons[0].id}`}>
              Go to lesson {unit.lessons[1]?.n ?? unit.lessons[0].n}
            </Link>
          ) : (
            <button type="button" className="btn btn-primary btn-lg" onClick={() => setPhase({ kind: "run" })}>
              Try again
            </button>
          )}
          <Link className="btn btn-ghost btn-lg" href="/learn">
            See the course
          </Link>
        </div>
      </div>
    );
  }

  // The questions come from every lesson after the unit's first (testOutQuestions), and so do the lessons a pass opens.
  const opens = unit.lessons.slice(1);
  const heroId = opens[opens.length - 1]?.id ?? "";

  return (
    <div className="wrap study testout to-page">
      <header className="study-head">
        <div className="to-head-copy">
          <Link href="/learn" className="back-link">
            Back to the course
          </Link>
          <h1>Test out of unit {unit.n}</h1>
          <p className="lede">
            Three questions from {unit.title}. Get {TEST_OUT_PASS} right on the first try and every lesson in the unit opens.
          </p>
        </div>
        {hasArt(heroId) ? (
          <div className="to-art">
            <LessonArt name={heroId} sizes="(max-width: 767px) 1px, 40vw" priority />
            <ArtCredit />
          </div>
        ) : null}
      </header>
      <div className="to-body">
        <div>
          <dl className="to-rules">
            <div>
              <dt>Questions</dt>
              <dd className="num">{items.length}, about a minute</dd>
            </div>
            <div>
              <dt>To pass</dt>
              <dd className="num">{TEST_OUT_PASS} right on the first try</dd>
            </div>
            <div>
              <dt>You get</dt>
              <dd className="num">+{TEST_OUT_XP} XP and the Jump Ahead seal</dd>
            </div>
          </dl>
          {already ? <p className="to-already">You already tested out of this unit. You can still take it for practice.</p> : null}
          <div className="study-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={() => setPhase({ kind: "run" })}>
              Start the test
            </button>
            <Link className="btn-secondary" href="/learn">
              Not now
            </Link>
          </div>
        </div>
        <section aria-labelledby="opens-h">
          <h2 id="opens-h">Asks about, and opens</h2>
          <ul className="to-opens">
            {opens.map((l) => (
              <li key={l.id}>
                <span className="to-thumb">{hasArt(l.id) ? <LessonArt name={l.id} sizes="112px" decorative /> : null}</span>
                <span>
                  <span className="num">{l.n}</span> {l.title}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
