"use client";

import Link from "next/link";
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { checkLine, type LineCheck } from "@neuronaut/core";
import { whenReady } from "@/lib/boot";
import { lessonIndex } from "../home-sky/content";

/**
 * The toy in the hero: a prompt that is finished one piece at a time, the way a chatbot writes. The words so
 * far go into a small network of glass and copper, every possible next piece gets a score, and the visitor picks one. The
 * finished prompt is then judged by the same rules as the prompt check further down (`checkLine`: on this
 * device, no model). The scores are examples and the page says so.
 *
 * Everything is placed in percent, so the network fills whatever height the screen has left. The threads
 * are one stretched SVG; the balls are HTML, so they stay round.
 */

type Option = { word: string; p: number };

const START = "Can you";
const VERBS: Option[] = [
  { word: "write", p: 41 },
  { word: "explain", p: 29 },
  { word: "quiz", p: 18 },
  { word: "fix", p: 12 },
];
const ENDINGS: Record<string, Option[]> = {
  write: [
    { word: "a practice quiz", p: 22 },
    { word: "my essay", p: 61 },
    { word: "it for me", p: 17 },
  ],
  explain: [
    { word: "my mistake", p: 27 },
    { word: "this step again", p: 45 },
    { word: "it more simply", p: 28 },
  ],
  quiz: [
    { word: "me on mitosis", p: 34 },
    { word: "me on chapter 4", p: 52 },
    { word: "me in Spanish", p: 14 },
  ],
  fix: [
    { word: "my homework", p: 23 },
    { word: "my grammar", p: 56 },
    { word: "my conclusion", p: 21 },
  ],
};

const VERDICT: Record<LineCheck["verdict"], string> = {
  fine: "Fine. You still do the thinking.",
  crosses: "That crosses the line.",
  depends: "That depends. Ask your teacher.",
};

/** The glass balls (public/hero/ball.webp, ball-lit.webp): three rows, wider and nearer as they come towards the visitor. */
const row = (n: number, from: number, to: number, y: number, size: number) =>
  Array.from({ length: n }, (_, i) => ({ x: from + ((to - from) * i) / (n - 1), y, size }));
const ROWS = [row(5, 28, 72, 20, 0.74), row(6, 17, 83, 50, 0.9), row(7, 7, 93, 80, 1.12)];

type P = { x: number; y: number };
type Edge = [P, P];
const near = <T extends P>(list: T[], x: number, n: number) => [...list].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, n);
const TOP: P = { x: 50, y: 0 };

/** Every thread that is always there, layer by layer. */
const THREADS: Edge[] = [
  ...ROWS[0].map((b): Edge => [TOP, b]),
  ...ROWS[0].flatMap((a) => near(ROWS[1], a.x, 4).map((b): Edge => [a, b])),
  ...ROWS[1].flatMap((a) => near(ROWS[2], a.x, 4).map((b): Edge => [a, b])),
];

/** The way through the network to an answer at `x`: two discs in each row, leaning further towards it each time. */
function route(x: number) {
  const discs = ROWS.map((r, i) => near(r, 50 + (x - 50) * [0.34, 0.66, 0.96][i], 2));
  const end: P = { x, y: 100 };
  const layers: Edge[][] = [
    discs[0].map((b) => [TOP, b]),
    discs[0].flatMap((a) => discs[1].map((b): Edge => [a, b])),
    discs[1].flatMap((a) => discs[2].map((b): Edge => [a, b])),
    discs[2].map((a) => [a, end]),
  ];
  return { discs: new Set<P>(discs.flat()), layers };
}

const line = ([a, b]: Edge) => `M${a.x.toFixed(2)} ${a.y}L${b.x.toFixed(2)} ${b.y}`;
const mostLikely = (o: Option[]) => o.reduce((best, x, i) => (x.p > o[best].p ? i : best), 0);

export function NextWord() {
  const [words, setWords] = useState<string[]>([]);
  /** The option being looked at (pointer or keyboard), or shown by the opening turn. */
  const [over, setOver] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLDivElement>(null);
  /** Where the picked card was, so that it can travel from there up into the prompt. */
  const from = useRef<DOMRect | null>(null);
  const touched = useRef(false);

  const options = words.length === 0 ? VERBS : words.length === 1 ? ENDINGS[words[0]] : null;
  const prompt = [START, ...words].join(" ");
  const result = options ? null : checkLine(prompt);
  const lesson = result ? lessonIndex[result.lesson] : null;
  const lit = options ? (over ?? mostLikely(options)) : 0;
  const { discs, layers } = route(options ? ((lit + 0.5) / options.length) * 100 : 50);
  const pass = `${words.length}-${lit}`;

  // One opening turn along the four words, then it rests. Anything the visitor does ends it.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    // After the loading animation, so that the whole turn is seen.
    const cancel = whenReady(() => {
      timers = [1, 2, 3, 0].map((i, k) => setTimeout(() => !touched.current && !document.hidden && setOver(i), 1500 + k * 1000));
    });
    return () => {
      cancel();
      timers.forEach(clearTimeout);
    };
  }, []);

  useLayoutEffect(() => {
    const a = from.current;
    from.current = null;
    const el = root.current?.querySelector<HTMLElement>("[data-new]");
    if (!a || !el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const b = el.getBoundingClientRect();
    const dx = a.left + a.width / 2 - b.left - b.width / 2;
    const dy = a.top + a.height / 2 - b.top - b.height / 2;
    el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) rotate(0deg)` },
        { transform: `translate(${dx * 0.35}px, ${dy * 0.3 - 18}px) rotate(${dx > 0 ? 5 : -5}deg)`, offset: 0.55 },
        { transform: "none" },
      ],
      { duration: 460, easing: "cubic-bezier(0.3, 0.7, 0.2, 1)" },
    );
  }, [words]);

  const pick = (word: string, card: HTMLElement) => {
    touched.current = true;
    from.current = card.getBoundingClientRect();
    setOver(null);
    setWords([...words, word]);
    // The card that had focus is gone: keep the keyboard where it was.
    group.current?.focus({ preventScroll: true });
  };
  const look = (i: number | null) => {
    touched.current = true;
    setOver(i);
  };
  const again = () => {
    setOver(null);
    setWords([]);
    group.current?.focus({ preventScroll: true });
  };

  return (
    <div className="nw" ref={root}>
      <p className="nw-ask">
        {options ? "Pick the next word. A chatbot works like this: it scores what could come next, then picks." : "That is a whole prompt, one likely piece at a time."}
      </p>

      <p className="nw-line" aria-live="polite" aria-atomic="true">
        <span className="nw-tile">{START}</span>{" "}
        {words.map((w, i) => (
          <span key={`${i}${w}`} className="nw-tile" data-new={i === words.length - 1 || undefined}>
            {w}
            {!options && i === words.length - 1 ? "?" : ""}
          </span>
        ))}
        {options ? <span className="nw-gap" aria-hidden="true" /> : null}
      </p>

      <div className="nw-net" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d={THREADS.map(line).join("")} />
        </svg>
        <svg key={pass} className="nw-lit" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d={layers.flat().map(line).join("")} />
        </svg>
        {ROWS.map((r, i) =>
          r.map((d) => <i key={`${i}-${d.x}`} className="nw-disc" data-on={discs.has(d) || undefined} style={{ left: `${d.x}%`, top: `${d.y}%`, "--s": d.size, "--i": i } as CSSProperties} />),
        )}
        <div key={`s${pass}`} className="nw-sparks">
          {layers.flatMap((l, i) =>
            l.map(([a, b], k) => <i key={`${i}-${k}`} style={{ "--x0": a.x, "--y0": a.y, "--x1": b.x, "--y1": b.y, "--i": i } as CSSProperties} />),
          )}
        </div>
      </div>

      <div className="nw-out" ref={group} tabIndex={-1} role="group" aria-label={options ? "Possible next words, with example scores" : "The verdict on your prompt"}>
        {options ? (
          <div key={words.length} className="nw-cards" style={{ "--n": options.length } as CSSProperties} onPointerLeave={() => setOver(null)}>
            {options.map((o, i) => (
              <button
                key={o.word}
                type="button"
                data-on={i === lit || undefined}
                style={{ "--k": i } as CSSProperties}
                onPointerEnter={(e) => e.pointerType === "mouse" && look(i)}
                onFocus={() => look(i)}
                onBlur={() => setOver(null)}
                onClick={(e) => pick(o.word, e.currentTarget)}
              >
                <span className="nw-word">{o.word}</span>
                <span className="nw-p num">{o.p}%</span>
                <span className="nw-bar" aria-hidden="true">
                  <i style={{ transform: `scaleX(${o.p / 100})` }} />
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="nw-verdict" data-verdict={result?.verdict} aria-live="polite">
            <p>
              <strong>{result && VERDICT[result.verdict]}</strong> <span>{result?.why}</span>
            </p>
            <div className="nw-next">
              {result && lesson ? (
                <Link href="#home-check">Test your own prompt</Link>
              ) : null}
              <button type="button" onClick={again}>
                Start over
              </button>
            </div>
          </div>
        )}
      </div>
      <p className="nw-note">
        The scores are examples. <Link href="/sources#src-assets">The room is an AI-made picture.</Link>
      </p>
    </div>
  );
}
