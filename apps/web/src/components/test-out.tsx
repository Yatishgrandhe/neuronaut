"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { completeTestOut, hasArt, TEST_OUT_PASS, TEST_OUT_XP, testOutQuestions } from "@neuronaut/core";
import { units } from "./home-sky/content";
import { LessonArt } from "./lesson-art";
import { useProgress } from "./progress";
import { Runner, type RunItem } from "./runner";
import { SceneHead, UNIT_SCENES } from "./scene-head";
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
      <>
        <SceneHead
          name={UNIT_SCENES[(unit.n - 1) % UNIT_SCENES.length]}
          size="compact"
          above={
            <>
              <Link href="/learn" className="back-link">
                Back to the course
              </Link>
              <p className="testout-score num" data-pass={passed || undefined}>
                {right} of {items.length}
              </p>
            </>
          }
          title={passed ? `Unit ${unit.n} is open` : "Not this time"}
          line={
            passed
              ? phase.already
                ? `You had already tested out of ${unit.title}, so there's no extra XP this time.`
                : `Every lesson in ${unit.title} is open now, and you earned ${TEST_OUT_XP} XP and the Jump Ahead seal.`
              : `You need ${TEST_OUT_PASS} right on the first try. The lessons are still there in order, and you can try again any time.`
          }
          action={
            <>
              {passed ? (
                <Link className="btn btn-primary btn-lg" href={`/lesson/${unit.lessons[1]?.id ?? unit.lessons[0].id}`}>
                  Go to lesson {unit.lessons[1]?.n ?? unit.lessons[0].n}
                </Link>
              ) : (
                <button type="button" className="btn btn-primary btn-lg" onClick={() => setPhase({ kind: "run" })}>
                  Try again
                </button>
              )}
              <Link className="btn-secondary" href="/learn">
                See the course
              </Link>
            </>
          }
        />
      </>
    );
  }

  // The questions come from every lesson after the unit's first (testOutQuestions), and so do the lessons a pass opens.
  const opens = unit.lessons.slice(1);

  return (
    <>
      <SceneHead
        name={UNIT_SCENES[(unit.n - 1) % UNIT_SCENES.length]}
        size="compact"
        above={
          <Link href="/learn" className="back-link">
            Back to the course
          </Link>
        }
        title={`Test out of unit ${unit.n}`}
        line={`Three questions from ${unit.title}. Get ${TEST_OUT_PASS} right on the first try and every lesson in the unit opens.`}
        action={
          <>
            <button type="button" className="btn btn-primary btn-lg" onClick={() => setPhase({ kind: "run" })}>
              Start the test
            </button>
            <Link className="btn-secondary" href="/learn">
              Not now
            </Link>
          </>
        }
      />
      <div className="wrap study testout to-page">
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
    </>
  );
}
