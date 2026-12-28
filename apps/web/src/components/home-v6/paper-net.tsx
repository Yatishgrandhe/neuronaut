"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { stopped } from "../loop-video";
import "../../app/paper-net.css";

/**
 * The small network in the home page's trainer section, and the four cards a visitor can show it: the
 * card's picture goes in, three layers of glass balls light in turn, and one of the three leaves it knows
 * lights up. The leaves are cut out of our `leaves` photo in CSS (paper-net.css).
 *
 * It plays by itself while on screen; a chosen card's answer stays. Reduced motion or Save-Data: the
 * buttons change the answer at once and nothing plays on its own.
 */

const CARDS = [
  { id: "maple", name: "Maple", says: "It says maple leaf.", out: 0, wait: 2600 },
  { id: "pine", name: "Pine", says: "It says pine.", out: 1, wait: 2600 },
  { id: "oval", name: "Oval", says: "It says oval leaf.", out: 2, wait: 2600 },
  { id: "star", name: "Star", says: "It says maple leaf. It has only learned three leaves, so it guesses wrong.", out: 0, wait: 5200 },
] as const;
const OUTPUTS = [
  { id: "maple", name: "maple" },
  { id: "pine", name: "pine" },
  { id: "oval", name: "oval" },
] as const;

/** The picture is drawn on a 1000 by 560 board: where the columns stand, and each column's balls. */
const X = [110, 345, 500, 655, 880];
const Y = [[280], [80, 213, 347, 480], [60, 170, 280, 390, 500], [80, 213, 347, 480], [88, 280, 472]];
/** Which balls each card lights, layer by layer. It is a picture of the idea, not a model's real weights. */
const LIT = [
  [[0, 2], [1, 3], [0, 1]],
  [[1, 3], [0, 4], [1, 2]],
  [[0, 3], [2, 4], [2, 3]],
  [[0, 2], [1, 2], [0, 1]],
];
/** 0: the card is in; 1 to 3: the layers light; 4: the answer is out. */
const DONE = 4;
const BEAT = 420;

const lit = (card: number, col: number, i: number) => (col === 0 ? true : col === 4 ? CARDS[card].out === i : LIT[card][col - 1].includes(i));
const EDGES = X.slice(0, -1).flatMap((x, c) =>
  Y[c].flatMap((y, i) => Y[c + 1].map((y2, j) => ({ key: `${c}-${i}-${j}`, c, i, j, d: `M${x} ${y}L${X[c + 1]} ${y2}` }))),
);
const spot = (col: number, i: number) => ({ left: `${X[col] / 10}%`, top: `${Y[col][i] / 5.6}%` }) as CSSProperties;

export function PaperNet() {
  const root = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState({ card: 0, step: DONE });
  /** The visitor has chosen a card: its answer stays until they do something else. */
  const [chose, setChose] = useState(false);
  /** null until the browser has been asked what this visitor prefers. */
  const [want, setWant] = useState<boolean | null>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const prefer = () => setWant(!stopped.byVisitor && !calm.matches && conn?.saveData !== true);
    let on = false;
    const visible = () => setSeen(on && !document.hidden);
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      prefer();
      visible();
    }, { threshold: 0.3 });
    io.observe(el);
    document.addEventListener("visibilitychange", visible);
    calm.addEventListener("change", prefer);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", visible);
      calm.removeEventListener("change", prefer);
    };
  }, []);

  useEffect(() => {
    if (!want || !seen || (chose && now.step === DONE)) return;
    const t = setTimeout(
      () => setNow((n) => (n.step === DONE ? { card: (n.card + 1) % CARDS.length, step: 0 } : { card: n.card, step: n.step + 1 })),
      now.step === DONE ? CARDS[now.card].wait : BEAT,
    );
    return () => clearTimeout(t);
  }, [want, seen, chose, now]);

  const playing = want === true && !chose;
  const pick = (i: number) => {
    setChose(true);
    setNow({ card: i, step: want ? 0 : DONE });
  };
  const toggle = () => {
    stopped.byVisitor = playing;
    setChose(false);
    setWant(!playing);
  };
  const { card, step } = now;

  return (
    <div ref={root} className="pn">
      <div className="pn-board" role="img" aria-label="A small neural network. A card with a leaf stands on the left. Copper wires run from it through three layers of glass balls to three answers: maple, pine and oval.">
        <svg className="pn-wires" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {EDGES.map((e) => (
            <path key={e.key} d={e.d} data-on={step > e.c && lit(card, e.c, e.i) && lit(card, e.c + 1, e.j) ? "" : undefined} />
          ))}
        </svg>
        {[1, 2, 3].flatMap((col) =>
          Y[col].map((_, i) => <span key={`${col}-${i}`} className="pn-ball" data-on={step >= col && lit(card, col, i) ? "" : undefined} style={spot(col, i)} />),
        )}
        <span className="pn-in" style={spot(0, 0)}>
          <span key={card} className={`pn-leaf pn-leaf--${CARDS[card].id}`} />
        </span>
        {OUTPUTS.map((o, i) => (
          <span key={o.id} className="pn-ans" data-on={step === DONE && CARDS[card].out === i ? "" : undefined} style={spot(4, i)}>
            <span className={`pn-leaf pn-leaf--${o.id}`} />
            <span className="pn-name">{o.name}</span>
          </span>
        ))}
      </div>
      <div className="pn-try">
        <div className="pn-out">
          <p className="pn-ask">Show it a card</p>
          <p aria-live={playing ? "off" : "polite"} className="pn-says">
            {step === DONE ? CARDS[card].says : "Working it out, layer by layer."}
          </p>
        </div>
        <div className="pn-cards" role="group" aria-label="Show the network a card">
          {CARDS.map((c, i) => (
            <button key={c.id} type="button" aria-pressed={card === i} onClick={() => pick(i)}>
              <span className={`pn-leaf pn-leaf--${c.id}`} aria-hidden="true" />
              {c.name}
            </button>
          ))}
          <button type="button" className="pn-stop" aria-label={playing ? "Pause the animation" : "Play the animation"} onClick={toggle}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {playing ? <path d="M7 5h4v14H7zM14 5h4v14h-4z" /> : <path d="M8 5l11 7-11 7z" />}
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
