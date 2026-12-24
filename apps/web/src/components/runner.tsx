"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { checkAnswer, type Answer, type Exercise } from "@neuronaut/core";
import { ExerciseView, exercisePrompt } from "./exercise";
import { Note, RedPen, Sheet } from "./notebook";

export interface RunItem {
  key: string;
  exercise: Exercise;
}

/** A reading step in a lesson flow: one idea card between the questions. */
export interface ReadItem {
  key: string;
  card: { title: string; body: ReactNode };
}

type Step = RunItem | ReadItem;
const isRead = (s: Step): s is ReadItem => "card" in s;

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

/** Lesson mode: a reading view. Idea cards and questions stack down one column as you continue. */
export interface RunFlow {
  /** The lesson title: the page's h1. */
  title: string;
  /** "Lesson 1.1 · 4 min" */
  meta: ReactNode;
  exitLabel: string;
  /** Drawn at the right of the top bar (the Ask Pip button). */
  aside?: ReactNode;
  /** The lesson's picture: beside the title on a phone, filling the left panel on a wide screen. */
  art?: ReactNode;
}

/** The lesson as a short list for the side panel: each idea by name, and each run of questions between them. */
function outline(items: Step[]): { label: string; keys: string[] }[] {
  const out: { label: string; keys: string[]; q: boolean }[] = [];
  for (const it of items) {
    const last = out[out.length - 1];
    if (isRead(it)) out.push({ label: it.card.title, keys: [it.key], q: false });
    else if (last?.q) last.keys.push(it.key);
    else out.push({ label: "", keys: [it.key], q: true });
  }
  return out.map(({ label, keys, q }) => ({ keys, label: q ? (keys.length === 1 ? "One question" : `${keys.length} questions`) : label }));
}

type Verdict = "right" | "wrong";
type Past = { verdict: Verdict; gain: number; comesBack: boolean };

const PRAISE = ["Nice work!", "Exactly right.", "You've got it.", "Sharp thinking.", "Correct!"];
/** A missed question comes back at the end of the run, at most this many extra times. */
const MAX_REQUEUE = 2;

function buzz(pattern: number | number[]) {
  // Browsers block (and log) vibration before the visitor has tapped the page.
  if (typeof navigator !== "undefined" && navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}

/**
 * Runs a set of questions, one per sheet: pick, Check, and the marking appears on the sheet itself.
 * A miss shows the right answer and why, then the question comes back at the end of the run.
 * `stack` draws the sheet as the top index card of a pile (Review and Practice).
 * `flow` is lesson mode (v6): the items may include idea cards, everything already done stays on
 * the page above the current step, and "Continue" reveals the next one.
 */
export function Runner({
  items,
  exitHref,
  onFinish,
  xp,
  noun = "Question",
  stack = false,
  flow,
}: {
  items: Step[];
  exitHref: string;
  onFinish: (r: RunResult[], meta: RunMeta) => void;
  /** XP shown on a right answer, matching what the engine will award. */
  xp?: { first: number; retry: number };
  /** What one item is called in the counter: "Question 2 of 5" or "Card 2 of 5". */
  noun?: "Question" | "Card";
  stack?: boolean;
  flow?: RunFlow;
}) {
  const [queue, setQueue] = useState<Step[]>(items);
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [past, setPast] = useState<Record<number, Past>>({});
  const [misses, setMisses] = useState<Record<string, number>>({});
  const [done, setDone] = useState<Record<string, RunResult>>({});
  const [combo, setCombo] = useState(0);
  const [best, setBest] = useState(0);
  // The combo toast: shown when a run of first-try answers reaches 3, 5 or 10.
  const [toast, setToast] = useState<{ n: number; id: number } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(t);
  }, [toast]);
  const started = useRef(0);
  const feedback = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    started.current = performance.now();
  }, []);
  // The marking is written on the sheet; on a small screen, bring it into view above the action bar.
  // Measured against the bar itself, whose height changes with the screen and its safe area.
  useEffect(() => {
    if (!verdict) return;
    const id = requestAnimationFrame(() => {
      const box = feedback.current?.getBoundingClientRect();
      const bar = foot.current?.getBoundingClientRect();
      if (!box || !bar) return;
      const hidden = box.bottom + 16 - Math.min(bar.top, window.innerHeight);
      // Never so far that the start of the marking goes off the top.
      if (hidden > 0) window.scrollBy(0, Math.min(hidden, Math.max(0, box.top - 72)));
    });
    return () => cancelAnimationFrame(id);
  }, [verdict]);
  // Lesson mode: the next step appears under the last one. Bring it to the top and move focus to its heading.
  useEffect(() => {
    if (!flow || i === 0) return;
    const el = current.current;
    if (!el) return;
    el.querySelector<HTMLElement>("[data-step-h]")?.focus({ preventScroll: true });
    el.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [flow, i]);

  const questions = items.filter((it): it is RunItem => !isRead(it));
  const item = queue[i];
  const reading = isRead(item);
  const missedBefore = misses[item.key] ?? 0;
  const onChange = useCallback((a: Answer | null) => setAnswer(a), []);
  const gain = xp && !reading ? (missedBefore ? xp.retry : xp.first) : 0;

  const check = useCallback(() => {
    if (isRead(item) || !answer || verdict) return;
    const ok = checkAnswer(item.exercise, answer);
    setVerdict(ok ? "right" : "wrong");
    buzz(ok ? 20 : [30, 40, 30]);
    if (ok) {
      const firstTry = missedBefore === 0;
      const c = firstTry ? combo + 1 : 0;
      setCombo(c);
      setBest((b) => Math.max(b, c));
      if (c === 3 || c === 5 || c === 10) {
        setToast({ n: c, id: Date.now() });
        buzz([15, 40, 15]);
      }
      setDone((d) => ({ ...d, [item.key]: { key: item.key, correct: true, retried: !firstTry } }));
    } else {
      setCombo(0);
      const n = missedBefore + 1;
      setMisses((m) => ({ ...m, [item.key]: n }));
      // Out of retries: it counts as missed, and Review will bring it back on a later day.
      if (n > MAX_REQUEUE) setDone((d) => ({ ...d, [item.key]: { key: item.key, correct: false, retried: true } }));
    }
  }, [answer, verdict, item, missedBefore, combo]);

  const comesBack = (misses[item.key] ?? 0) <= MAX_REQUEUE;

  const next = useCallback(() => {
    let q = queue;
    if (verdict === "wrong" && (misses[item.key] ?? 0) <= MAX_REQUEUE) {
      q = [...queue, item];
      setQueue(q);
    }
    if (i + 1 >= q.length) {
      const results = questions.map((it) => done[it.key] ?? { key: it.key, correct: false, retried: true });
      onFinish(results, { ms: performance.now() - started.current, bestCombo: best });
      return;
    }
    if (verdict) setPast((p) => ({ ...p, [i]: { verdict, gain, comesBack } }));
    setI(i + 1);
    setAnswer(null);
    setVerdict(null);
  }, [queue, verdict, misses, item, i, questions, done, best, onFinish, gain, comesBack]);

  // Enter checks, then continues (anywhere on the page, like Duolingo on the web).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat) return;
      // A control keeps its own Enter, except an answer that is already picked: there, Enter checks it.
      const picked = e.target instanceof HTMLElement && e.target.matches('[role="radio"][aria-checked="true"]');
      if (!picked && (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) return;
      // Not while typing, and not inside the Ask Pip drawer.
      if (e.target instanceof HTMLElement && e.target.closest("dialog, textarea, input")) return;
      e.preventDefault();
      if (verdict || reading) next();
      else check();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [verdict, reading, next, check]);

  const solved = Object.keys(done).length;
  const cards = items.filter(isRead);
  const cardsRead = queue.slice(0, i).filter(isRead).length;
  const total = items.length;
  const doneSteps = solved + cardsRead;
  const readKeys = new Set(queue.slice(0, i).filter(isRead).map((s) => s.key));
  const isRepeat = i >= items.length;
  const place = reading ? 0 : questions.findIndex((it) => it.key === item.key) + 1;
  const left = Math.min(2, queue.length - i - 1 + (verdict === "wrong" && comesBack ? 1 : 0));

  /** One question on its sheet. `v` is its marking, if it has one yet. */
  const question = (it: RunItem, idx: number, live: boolean, v: Past | null, repeat: boolean) => {
    // Choice and true/false mark the option itself; the other kinds get their mark beside the feedback.
    const marksOption = it.exercise.kind === "choice" || it.exercise.kind === "truefalse";
    const Prompt = flow ? "h2" : "h1";
    return (
      <Sheet className="q-sheet" data-stack={stack ? left : undefined}>
        {flow ? <p className="flow-kicker">Check yourself</p> : null}
        {repeat ? (
          <Note tone="graphite" rotate={-1} className="runner-again">
            this one again
          </Note>
        ) : null}
        <Prompt className="runner-prompt" data-step-h="" tabIndex={flow ? -1 : undefined}>
          {exercisePrompt(it.exercise)}
        </Prompt>
        <ExerciseView exercise={it.exercise} seed={it.key} locked={!live || v !== null} reveal={v?.verdict === "wrong"} onChange={live ? onChange : noop} />

        <div className="q-feedback" ref={live ? feedback : undefined} data-verdict={v?.verdict}>
          {v?.verdict === "right" && (
            <>
              {marksOption ? null : <RedPen shape="check" draw="now" color="var(--ok)" className="q-mark" />}
              {v.gain > 0 ? (
                <Note as="span" rotate={-3} className="q-xp num">
                  +{v.gain} xp
                </Note>
              ) : null}
              <p className="q-explain">
                <strong>{PRAISE[idx % PRAISE.length]}</strong> {it.exercise.explain}
              </p>
            </>
          )}
          {v?.verdict === "wrong" && (
            <>
              {marksOption ? null : <RedPen shape="x" draw="now" className="q-mark" />}
              <Note rotate={-1} className="q-why">
                Not quite. {it.exercise.explain}
              </Note>
              <p className="q-answer">{answerText(it.exercise)}</p>
              {v.comesBack ? <p className="q-note">This one will come back at the end.</p> : null}
            </>
          )}
        </div>
      </Sheet>
    );
  };

  const liveMark: Past | null = verdict ? { verdict, gain, comesBack } : null;
  // Lesson mode shows every step so far; Review and Practice show one card at a time.
  const shown = flow ? queue.slice(0, i + 1).map((step, idx) => ({ step, idx })) : [{ step: item, idx: i }];

  return (
    <div className={flow ? "runner runner-flow" : "runner"}>
      <div className={flow ? "runner-top flow-top" : "runner-top wrap-read"}>
        <div className={flow ? "wrap-read" : undefined}>
          <div className="runner-top-row">
            {flow ? (
              <Link href={exitHref} className="runner-quit flow-back">
                <span aria-hidden="true">←</span> {flow.exitLabel}
              </Link>
            ) : (
              <>
                <p className="runner-count num">
                  {noun} {place} of {questions.length}
                  {isRepeat ? ", again" : ""}
                </p>
                <span className="runner-combo num" aria-live="polite">
                  {combo >= 2 ? `${combo} in a row` : null}
                </span>
                <Link href={exitHref} className="runner-quit">
                  Quit
                </Link>
              </>
            )}
            {flow?.aside}
          </div>
          <div
            className={flow ? "flow-segs" : "inkbar"}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={flow ? total : questions.length}
            aria-valuenow={flow ? doneSteps : solved}
            aria-label={flow ? `${doneSteps} of ${total} steps done` : `${solved} of ${questions.length} questions done`}
          >
            {flow ? (
              items.map((it, n) => <span key={it.key} data-on={n < doneSteps || undefined} />)
            ) : (
              <span style={{ width: `${(solved / questions.length) * 100}%` }} />
            )}
          </div>
        </div>
      </div>

      <div className="runner-main">
        {flow ? (
          <header className="flow-head">
            {flow.art ? <div className="flow-art">{flow.art}</div> : null}
            <div className="flow-title">
              <p className="t6-meta">{flow.meta}</p>
              <h1>{flow.title}</h1>
            </div>
            <ol className="flow-map" aria-label="In this lesson">
              {outline(items).map((g) => {
                const now = g.keys.includes(item.key);
                const finished = !now && g.keys.every((k) => readKeys.has(k) || done[k]);
                return (
                  <li key={g.keys[0]} data-state={now ? "now" : finished ? "done" : undefined} aria-current={now ? "step" : undefined}>
                    <span className="flow-map-dot" aria-hidden="true">
                      <svg viewBox="0 0 16 16" focusable="false">
                        <path d="M3.5 8.5l3 3 6-7" />
                      </svg>
                    </span>
                    <span>
                      {g.label}
                      {finished ? <span className="visually-hidden">, done</span> : null}
                    </span>
                  </li>
                );
              })}
            </ol>
          </header>
        ) : null}
        <div className={flow ? "flow-stack" : "runner-stack"}>
        {shown.map(({ step, idx }) => {
          const live = idx === i;
          return (
            <div
              className="runner-body wrap-read"
              key={`${step.key}-${idx}`}
              ref={live ? current : undefined}
              data-verdict={live ? (verdict ?? undefined) : past[idx]?.verdict}
              data-past={live ? undefined : ""}
            >
              {isRead(step) ? (
                <article className="flow-card">
                  <h2 data-step-h="" tabIndex={-1}>
                    {step.card.title}
                  </h2>
                  <p>{step.card.body}</p>
                </article>
              ) : (
                question(step, idx, live, live ? liveMark : (past[idx] ?? null), idx >= items.length)
              )}
            </div>
          );
        })}
        {reading ? null : <p className="runner-keys wrap-read">{keyHint(item.exercise)} Enter checks your answer, then continues.</p>}
        </div>
      </div>

      <div ref={foot} className={`runner-foot ${verdict ? `is-${verdict}` : ""}`}>
        <div className="wrap-read runner-foot-row">
          <div className="visually-hidden" aria-live="assertive">
            {reading ? "" : verdict === "right" ? `Correct. ${item.exercise.explain}` : verdict === "wrong" ? `Incorrect. ${answerText(item.exercise)}. ${item.exercise.explain}` : ""}
          </div>
          {reading ? (
            <>
              <p className="runner-hint num">
                Idea {cardsRead + 1} of {cards.length}
              </p>
              <button type="button" className="btn btn-primary btn-lg runner-cta" onClick={next}>
                Continue
              </button>
            </>
          ) : verdict === null ? (
            <>
              <p className="runner-hint">
                {flow ? (
                  <span className="num">
                    Question {place} of {questions.length}
                    {isRepeat ? ", again" : ""}
                    {combo >= 2 ? ` · ${combo} in a row` : ""}
                  </span>
                ) : answer ? (
                  "Ready when you are."
                ) : (
                  "Pick an answer first."
                )}
              </p>
              <button type="button" className="btn btn-primary btn-lg runner-cta" disabled={!answer} onClick={check}>
                Check
              </button>
            </>
          ) : (
            <>
              <p className="runner-verdict">{verdict === "right" ? "Correct" : "Not quite"}</p>
              <button type="button" className="btn btn-primary btn-lg runner-cta" onClick={next} autoFocus>
                Continue
              </button>
            </>
          )}
        </div>
      </div>
      {toast ? (
        <div key={toast.id} className="combo-toast" role="status">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M12 2.5c.6 3.2-1.8 4.9-3.2 6.8C7.4 11.2 6.5 13 6.5 15a5.5 5.5 0 0 0 11 0c0-2.6-1.3-4.3-2.6-5.6-.2 1.4-.9 2.4-1.9 2.9.4-3.6-.6-7.4-1-9.8z" />
          </svg>
          <span className="num">{toast.n}×</span> combo
          <span className="combo-sub">{toast.n} right in a row</span>
        </div>
      ) : null}
    </div>
  );
}

const noop = () => {};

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
      return "Pick the tiles in order. Pick a placed tile to take it back.";
    case "match":
      return "Tab moves between tiles, Space picks one.";
  }
}
