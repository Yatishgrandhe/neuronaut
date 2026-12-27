"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { pairMatches, seededShuffle, type Answer, type Exercise } from "@neuronaut/core";
import { RedPen } from "./notebook";
import "../app/exercise.css";

/** A key press that should pick an answer: no modifier held, and not typed into a field or the Ask Pip drawer. */
const plainKey = (e: KeyboardEvent) =>
  !(e.metaKey || e.ctrlKey || e.altKey) && !(e.target instanceof Element && e.target.closest("input, textarea, select, dialog"));

/** Arrow keys inside a radio group: move focus to the next answer and pick it, as native radios do. */
function arrowPick(e: ReactKeyboardEvent<HTMLElement>) {
  const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
  if (!step) return;
  const radios = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)')];
  const at = radios.indexOf(document.activeElement as HTMLButtonElement);
  if (at === -1) return;
  e.preventDefault();
  const to = radios[(at + step + radios.length) % radios.length];
  to.focus();
  to.click();
}

/** After Check, the tick or cross on a tile, said in words for a screen reader. */
function TileMark({ right, words }: { right: boolean; words: [string, string] }) {
  return (
    <span className="tile-mark" data-right={right || undefined}>
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d={right ? "M3.5 8.5l3 3 6-7" : "M4 4l8 8M12 4l-8 8"} />
      </svg>
      <span className="visually-hidden">{right ? words[0] : words[1]}</span>
    </span>
  );
}

/**
 * Renders one exercise and reports the learner's current answer (or null if
 * incomplete). `locked` freezes input while feedback is showing.
 */
export function ExerciseView({
  exercise,
  seed,
  locked,
  reveal = false,
  onChange,
}: {
  exercise: Exercise;
  seed: string;
  locked: boolean;
  /** After a miss: mark the correct option in place. */
  reveal?: boolean;
  onChange: (a: Answer | null) => void;
}) {
  switch (exercise.kind) {
    case "choice":
      return <Choice ex={exercise} locked={locked} reveal={reveal} onChange={onChange} seed={seed} />;
    case "truefalse":
      return <TrueFalse ex={exercise} locked={locked} reveal={reveal} onChange={onChange} />;
    case "order":
      return <Order ex={exercise} locked={locked} onChange={onChange} seed={seed} />;
    case "match":
      return <Match ex={exercise} locked={locked} onChange={onChange} seed={seed} />;
  }
}

export function exercisePrompt(ex: Exercise): string {
  return ex.kind === "truefalse" ? "True or false?" : ex.prompt;
}

/* ------------------------------ choice ------------------------------ */

function Choice({ ex, locked, reveal, onChange, seed }: { ex: Extract<Exercise, { kind: "choice" }>; locked: boolean; reveal: boolean; onChange: (a: Answer | null) => void; seed: string }) {
  const order = useMemo(() => seededShuffle(ex.options.map((_, i) => i), seed), [ex, seed]);
  const [picked, setPicked] = useState<number | null>(null);

  // Keys 1-4 or A-D pick the option in that position.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (locked || !plainKey(e)) return;
      const letter = e.key.length === 1 ? e.key.toLowerCase().charCodeAt(0) - 96 : 0;
      const n = Number(e.key) || letter;
      if (n >= 1 && n <= order.length) {
        setPicked(order[n - 1]);
        onChange({ kind: "choice", index: order[n - 1] });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [locked, order, onChange]);

  return (
    <>
      {ex.passage && <blockquote className="passage">{ex.passage}</blockquote>}
      <div className="options" role="radiogroup" aria-label={ex.prompt} onKeyDown={arrowPick}>
        {order.map((i, pos) => {
          const mark = markOf(locked, reveal, picked === i, i === ex.answer);
          return (
            <div key={i} className="option-row">
              {mark === "right" && <RedPen shape="check" draw="now" color="var(--ok)" className="option-check" />}
              <button
                type="button"
                role="radio"
                aria-checked={picked === i}
                tabIndex={picked === i || (picked === null && pos === 0) ? 0 : -1}
                className="option"
                data-mark={mark}
                data-correct={reveal && i === ex.answer ? true : undefined}
                disabled={locked}
                onClick={() => {
                  setPicked(i);
                  onChange({ kind: "choice", index: i });
                }}
              >
                <kbd className="option-key">{String.fromCharCode(65 + pos)}</kbd>
                <span className="option-text">{ex.options[i]}</span>
                <OptionTag mark={mark} />
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}

type OptionMark = "right" | "wrong" | undefined;

/** After Check: the right answer gets the green check, a wrong pick gets the red-pen circle. */
function markOf(locked: boolean, reveal: boolean, isPicked: boolean, isAnswer: boolean): OptionMark {
  if (!locked) return undefined;
  if (isAnswer && (reveal || isPicked)) return "right";
  return isPicked ? "wrong" : undefined;
}

/** The same verdict in words (never colour or a drawing alone), plus the red-pen circle on a miss. */
function OptionTag({ mark }: { mark: OptionMark }) {
  if (!mark) return null;
  return (
    <>
      <span className="option-tag">{mark === "right" ? "Right answer" : "Your pick"}</span>
      {mark === "wrong" && <RedPen shape="circle" draw="now" className="option-circle" />}
    </>
  );
}

/* ---------------------------- true / false --------------------------- */

function TrueFalse({ ex, locked, reveal, onChange }: { ex: Extract<Exercise, { kind: "truefalse" }>; locked: boolean; reveal: boolean; onChange: (a: Answer | null) => void }) {
  const [picked, setPicked] = useState<boolean | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (locked || !plainKey(e)) return;
      const v = e.key === "1" || e.key.toLowerCase() === "t" ? true : e.key === "2" || e.key.toLowerCase() === "f" ? false : null;
      if (v === null) return;
      setPicked(v);
      onChange({ kind: "truefalse", value: v });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [locked, onChange]);

  return (
    <>
      <p className="statement">{ex.statement}</p>
      <div className="tf" role="radiogroup" aria-label="True or false" onKeyDown={arrowPick}>
        {[true, false].map((v) => {
          const mark = markOf(locked, reveal, picked === v, v === ex.answer);
          return (
            <div key={String(v)} className="option-row">
              {mark === "right" && <RedPen shape="check" draw="now" color="var(--ok)" className="option-check" />}
              <button
                type="button"
                role="radio"
                aria-checked={picked === v}
                tabIndex={picked === v || (picked === null && v) ? 0 : -1}
                className="option"
                data-mark={mark}
                data-correct={reveal && v === ex.answer ? true : undefined}
                disabled={locked}
                onClick={() => {
                  setPicked(v);
                  onChange({ kind: "truefalse", value: v });
                }}
              >
                <kbd className="option-key">{v ? "T" : "F"}</kbd>
                <span className="option-text">{v ? "True" : "False"}</span>
                <OptionTag mark={mark} />
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ------------------------------- order ------------------------------- */

function Order({ ex, locked, onChange, seed }: { ex: Extract<Exercise, { kind: "order" }>; locked: boolean; onChange: (a: Answer | null) => void; seed: string }) {
  const bank = useMemo(() => seededShuffle(ex.tiles.map((_, i) => i), seed), [ex, seed]);
  const [seq, setSeq] = useState<number[]>([]);
  const bankRef = useRef<HTMLUListElement>(null);

  const update = (next: number[]) => {
    setSeq(next);
    onChange(next.length ? { kind: "order", sequence: next } : null);
  };
  // A placed tile leaves the line when it is taken back, so focus goes to its place in the bank.
  const takeBack = (t: number) => {
    update(seq.filter((x) => x !== t));
    bankRef.current?.querySelector<HTMLButtonElement>(`[data-tile="${t}"]`)?.focus({ preventScroll: true });
  };

  return (
    <div className="order">
      <ol className="order-line" aria-label="Your answer, in order">
        {seq.length === 0 && <li className="order-hint">Tap tiles below in the right order</li>}
        {seq.map((t, pos) => (
          <li key={t}>
            <button
              type="button"
              className="tile tile-placed"
              disabled={locked}
              onClick={() => takeBack(t)}
              aria-label={locked ? undefined : `Remove “${ex.tiles[t]}”, position ${pos + 1}`}
            >
              <span className="tile-pos num" aria-hidden="true">
                {pos + 1}
              </span>
              {ex.tiles[t]}
              {locked ? <TileMark right={ex.tiles[t] === ex.tiles[ex.answer[pos]]} words={[", right place", ", wrong place"]} /> : null}
            </button>
          </li>
        ))}
      </ol>
      <ul className="order-bank" aria-label="Tiles" ref={bankRef}>
        {bank.map((t) => {
          const used = seq.includes(t);
          return (
            <li key={t}>
              {/* aria-disabled, not disabled: a used tile keeps focus, so the keyboard doesn't lose its place. */}
              <button
                type="button"
                className="tile"
                data-tile={t}
                data-used={used}
                disabled={locked}
                aria-disabled={used || undefined}
                onClick={() => {
                  if (!used) update([...seq, t]);
                }}
              >
                {ex.tiles[t]}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------- match ------------------------------- */

/* Each pair gets a number (said in words too) and one of four ink colours. */
const PAIR_COLORS = ["var(--ballpoint)", "var(--pip-deep)", "var(--ink)", "var(--graphite)"];

function PairNo({ n }: { n: number }) {
  if (n < 0) return null;
  return (
    <span className="pair-n num">
      <span className="visually-hidden">Pair </span>
      {n + 1}
    </span>
  );
}

function Match({ ex, locked, onChange, seed }: { ex: Extract<Exercise, { kind: "match" }>; locked: boolean; onChange: (a: Answer | null) => void; seed: string }) {
  const lefts = useMemo(() => seededShuffle(ex.pairs.map((_, i) => i), seed + "L"), [ex, seed]);
  const rights = useMemo(() => seededShuffle(ex.pairs.map((_, i) => i), seed + "R"), [ex, seed]);
  // Either side can go first: pick one tile, then its partner in the other column.
  const [active, setActive] = useState<{ side: 0 | 1; idx: number } | null>(null);
  const [pairs, setPairs] = useState<[number, number][]>([]);

  const pairOf = (side: 0 | 1, idx: number) => pairs.findIndex((p) => p[side] === idx);

  const pick = (side: 0 | 1, idx: number) => {
    if (!active || active.side === side) {
      setActive(active?.idx === idx ? null : { side, idx });
      return;
    }
    const [l, r] = side === 1 ? [active.idx, idx] : [idx, active.idx];
    const next = pairs.filter((p) => p[0] !== l && p[1] !== r);
    next.push([l, r]);
    setPairs(next);
    setActive(null);
    onChange(next.length === ex.pairs.length ? { kind: "match", pairs: next } : null);
  };

  const column = (side: 0 | 1, order: number[]) => (
    <ul aria-label={side === 0 ? "Items" : "Matches"}>
      {order.map((idx) => {
        const pi = pairOf(side, idx);
        return (
          <li key={idx}>
            <button
              type="button"
              className="tile match-tile"
              aria-pressed={active?.side === side && active.idx === idx}
              disabled={locked}
              style={pi >= 0 ? ({ "--pair": PAIR_COLORS[pi % 4] } as React.CSSProperties) : undefined}
              data-paired={pi >= 0}
              onClick={() => pick(side, idx)}
            >
              <PairNo n={pi} />
              <span className="match-text">{ex.pairs[idx][side]}</span>
              {locked && pi >= 0 ? <TileMark right={pairMatches(ex, pairs[pi][0], pairs[pi][1])} words={[", right pair", ", wrong pair"]} /> : null}
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="match">
      {locked ? null : (
        <p className="match-help" aria-live="polite">
          {active
            ? `Now pick its match on the ${active.side === 0 ? "right" : "left"}.`
            : pairs.length === ex.pairs.length
              ? "All paired. Pick any tile to change it."
              : "Pick an item on the left, then its match on the right."}
        </p>
      )}
      <div className="match-cols">
        {column(0, lefts)}
        {column(1, rights)}
      </div>
    </div>
  );
}
