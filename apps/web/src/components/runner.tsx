"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { checkAnswer, type Answer, type Exercise } from "@neuronaut/core";
import { ExerciseView, exercisePrompt } from "./exercise";
import { Note, RedPen, Sheet } from "./notebook";

export interface RunItem {
  key: string;
  exercise: Exercise;
}

export interface RunResult {
  key: string;
  /** Answered right at some point in the run. */
  correct: boolean;
  /** Missed at least once before that (or never got it). */
  retried: boolean;
}

export interface RunMeta {
  ms: number;
  bestCombo: number;
}

const PRAISE = ["Nice work!", "Exactly right.", "You've got it.", "Sharp thinking.", "Correct!"];
/** A missed question comes back at the end of the run, at most this many extra times. */
const MAX_REQUEUE = 2;

function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}

/**
 * Runs a set of questions, one per notebook sheet: pick, Check, and the marking appears on the
 * sheet itself (a green check in the margin, or a red-pen circle and a handwritten reason).
 * A miss shows the right answer and why, then the question comes back at the end of the run.
 * `stack` draws the sheet as the top index card of a pile (Review and Practice).
 */
export function Runner({
  items,
  exitHref,
  onFinish,
  xp,
  noun = "Question",
  stack = false,
}: {
  items: RunItem[];
  exitHref: string;
  onFinish: (r: RunResult[], meta: RunMeta) => void;
  /** XP shown on a right answer, matching what the engine will award. */
  xp?: { first: number; retry: number };
  /** What one item is called in the counter: "Question 2 of 5" or "Card 2 of 5". */
  noun?: "Question" | "Card";
  stack?: boolean;
}) {
  const [queue, setQueue] = useState<RunItem[]>(items);
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [verdict, setVerdict] = useState<"right" | "wrong" | null>(null);
  const [misses, setMisses] = useState<Record<string, number>>({});
  const [done, setDone] = useState<Record<string, RunResult>>({});
  const [combo, setCombo] = useState(0);
  const [best, setBest] = useState(0);
  const started = useRef(0);
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    started.current = performance.now();
  }, []);
  // The marking is written on the sheet; on a small screen, bring it into view above the action bar.
  useEffect(() => {
    if (verdict) feedback.current?.scrollIntoView({ block: "nearest" });
  }, [verdict]);

  const item = queue[i];
  const missedBefore = misses[item.key] ?? 0;
  const onChange = useCallback((a: Answer | null) => setAnswer(a), []);

  const check = useCallback(() => {
    if (!answer || verdict) return;
    const ok = checkAnswer(item.exercise, answer);
    setVerdict(ok ? "right" : "wrong");
    buzz(ok ? 20 : [30, 40, 30]);
    if (ok) {
      const firstTry = missedBefore === 0;
      const c = firstTry ? combo + 1 : 0;
      setCombo(c);
      setBest((b) => Math.max(b, c));
      setDone((d) => ({ ...d, [item.key]: { key: item.key, correct: true, retried: !firstTry } }));
    } else {
      setCombo(0);
      const n = missedBefore + 1;
      setMisses((m) => ({ ...m, [item.key]: n }));
      // Out of retries: it counts as missed, and Review will bring it back on a later day.
      if (n > MAX_REQUEUE) setDone((d) => ({ ...d, [item.key]: { key: item.key, correct: false, retried: true } }));
    }
  }, [answer, verdict, item, missedBefore, combo]);

  const next = useCallback(() => {
    let q = queue;
    if (verdict === "wrong" && (misses[item.key] ?? 0) <= MAX_REQUEUE) {
      q = [...queue, item];
      setQueue(q);
    }
    if (i + 1 >= q.length) {
      const results = items.map((it) => done[it.key] ?? { key: it.key, correct: false, retried: true });
      onFinish(results, { ms: performance.now() - started.current, bestCombo: best });
      return;
    }
    setI(i + 1);
    setAnswer(null);
    setVerdict(null);
  }, [queue, verdict, misses, item, i, items, done, best, onFinish]);

  // Enter checks, then continues (anywhere on the page, like Duolingo on the web).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat) return;
      if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement) return;
      e.preventDefault();
      if (verdict) next();
      else check();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [verdict, next, check]);

  const solved = Object.keys(done).length;
  const progress = solved / items.length;
  const isRepeat = i >= items.length;
  const place = items.findIndex((it) => it.key === item.key) + 1;
  const gain = xp ? (missedBefore ? xp.retry : xp.first) : 0;
  // Choice and true/false mark the option itself; the other kinds get their mark beside the feedback.
  const marksOption = item.exercise.kind === "choice" || item.exercise.kind === "truefalse";
  const comesBack = (misses[item.key] ?? 0) <= MAX_REQUEUE;
  const left = Math.min(2, queue.length - i - 1 + (verdict === "wrong" && comesBack ? 1 : 0));

  return (
    <div className="runner">
      <div className="runner-top wrap-read">
        <div className="runner-top-row">
          <p className="runner-count num">
            {noun} {place} of {items.length}
            {isRepeat ? ", again" : ""}
          </p>
          <span className="runner-combo num" aria-live="polite">
            {combo >= 2 ? `${combo} in a row` : null}
          </span>
          <Link href={exitHref} className="runner-quit">
            Quit
          </Link>
        </div>
        <div
          className="inkbar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={items.length}
          aria-valuenow={solved}
          aria-label={`${solved} of ${items.length} questions done`}
        >
          <span style={{ width: `${progress * 100}%` }} />
        </div>
      </div>

      <div className="runner-body wrap-read" key={`${item.key}-${i}`} data-verdict={verdict ?? undefined}>
        <Sheet className="q-sheet" data-stack={stack ? left : undefined}>
          {isRepeat ? (
            <Note tone="graphite" rotate={-1} className="runner-again">
              this one again
            </Note>
          ) : null}
          <h1 className="runner-prompt">{exercisePrompt(item.exercise)}</h1>
          <ExerciseView exercise={item.exercise} seed={item.key} locked={verdict !== null} reveal={verdict === "wrong"} onChange={onChange} />

          <div className="q-feedback" ref={feedback} data-verdict={verdict ?? undefined}>
            {verdict === "right" && (
              <>
                {marksOption ? null : <RedPen shape="check" draw="now" color="var(--ok)" className="q-mark" />}
                {gain > 0 ? (
                  <Note as="span" rotate={-3} className="q-xp num">
                    +{gain} xp
                  </Note>
                ) : null}
                <p className="q-explain">
                  <strong>{PRAISE[i % PRAISE.length]}</strong> {item.exercise.explain}
                </p>
              </>
            )}
            {verdict === "wrong" && (
              <>
                {marksOption ? null : <RedPen shape="x" draw="now" className="q-mark" />}
                <Note rotate={-1} className="q-why">
                  Not quite. {item.exercise.explain}
                </Note>
                <p className="q-answer">{answerText(item.exercise)}</p>
                {comesBack ? <p className="q-note">This one will come back at the end.</p> : null}
              </>
            )}
          </div>
        </Sheet>
        <p className="runner-keys">{keyHint(item.exercise)} Enter checks your answer, then continues.</p>
      </div>

      <div className={`runner-foot ${verdict ? `is-${verdict}` : ""}`}>
        <div className="wrap-read runner-foot-row">
          <div className="visually-hidden" aria-live="assertive">
            {verdict === "right" ? `Correct. ${item.exercise.explain}` : verdict === "wrong" ? `Incorrect. ${answerText(item.exercise)}. ${item.exercise.explain}` : ""}
          </div>
          {verdict === null && (
            <>
              <p className="runner-hint">{answer ? "Ready when you are." : "Pick an answer first."}</p>
              <button type="button" className="btn btn-primary btn-lg runner-cta" disabled={!answer} onClick={check}>
                Check
              </button>
            </>
          )}
          {verdict !== null && (
            <>
              <p className="runner-verdict">{verdict === "right" ? "Correct" : "Not quite"}</p>
              <button type="button" className="btn btn-primary btn-lg runner-cta" onClick={next} autoFocus>
                Continue
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** The right answer in words. */
export function answerText(ex: Exercise): string {
  switch (ex.kind) {
    case "choice":
      return `Correct answer: ${ex.options[ex.answer]}`;
    case "truefalse":
      return `Correct answer: ${ex.answer ? "True" : "False"}`;
    case "order":
      return `Correct order: ${ex.answer.map((k) => ex.tiles[k]).join(" → ")}`;
    case "match":
      return `Correct pairs:\n${ex.pairs.map(([a, b]) => `${a} = ${b}`).join("\n")}`;
  }
}

function keyHint(ex: Exercise): string {
  switch (ex.kind) {
    case "choice":
      return "Keys 1 to 4 or A to D pick an answer.";
    case "truefalse":
      return "Keys T and F (or 1 and 2) pick an answer.";
    case "order":
      return "Tap the tiles in order. Tap a placed tile to take it back.";
    case "match":
      return "Pick an item on the left, then its match on the right.";
  }
}
