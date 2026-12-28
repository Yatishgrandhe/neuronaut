"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { MATCH_SIZE, matchRound, seededShuffle } from "@neuronaut/core";
import { StudyArt } from "./study-art";
import "../app/study.css";

interface Tile {
  key: string;
  pair: string;
  text: string;
  side: "term" | "meaning";
}

const fmt = (ms: number) => {
  const s = ms / 1000;
  return s < 60 ? `${s.toFixed(1)}s` : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};
const BEST_KEY = "neuronaut.matchBest";
/** Read the clock (only ever called from event handlers and effects). */
const clock = () => performance.now();

/** The running time. Its own component, so ten ticks a second redraw one line and not the board. */
function Clock({ start, running, finalMs }: { start: RefObject<number | null>; running: boolean; finalMs: number | null }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(clock() - (start.current ?? clock())), 100);
    return () => clearInterval(t);
  }, [running, start]);
  return <>{fmt(finalMs ?? (running ? now : 0))}</>;
}

/**
 * The Match game in the Quizlet pattern: tap a term, then its meaning. Matched pairs clear.
 * The clock is optional and there is no penalty for a wrong pair, so it rewards knowing, not rushing.
 */
export function MatchGame() {
  const [game, setGame] = useState(0);
  const [seed, setSeed] = useState<string | null>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => setSeed(`${Date.now()}-${game}`));
    return () => cancelAnimationFrame(id);
  }, [game]);

  const tiles = useMemo<Tile[]>(() => {
    if (!seed) return [];
    // Two columns, each shuffled on its own: terms on the left, meanings on the right.
    const round = matchRound(seed);
    const terms = seededShuffle(
      round.map((p) => ({ key: `${p.id}:t`, pair: p.id, text: p.left, side: "term" as const })),
      `${seed}:t`,
    );
    const meanings = seededShuffle(
      round.map((p) => ({ key: `${p.id}:m`, pair: p.id, text: p.right, side: "meaning" as const })),
      `${seed}:m`,
    );
    return [...terms, ...meanings];
  }, [seed]);

  const [picked, setPicked] = useState<string | null>(null);
  const [cleared, setCleared] = useState<Set<string>>(new Set());
  const [flash, setFlash] = useState<{ kind: "hit" | "miss"; keys: string[] } | null>(null);
  const [said, setSaid] = useState("");
  // The copper rod drawn from a term to its meaning while the pair joins.
  const board = useRef<HTMLDivElement>(null);
  const [rod, setRod] = useState<{ d: string; ends: [number, number][] } | null>(null);
  const [misses, setMisses] = useState(0);
  const [showClock, setShowClock] = useState(true);
  const [running, setRunning] = useState(false);
  const [best, setBest] = useState<number | null>(null);
  const [record, setRecord] = useState(false);
  const start = useRef<number | null>(null);
  const [finalMs, setFinalMs] = useState<number | null>(null);
  const wonH = useRef<HTMLHeadingElement>(null);
  const pairs = tiles.length / 2;
  // The last pair gets its moment before the result replaces the board.
  const won = pairs > 0 && cleared.size === pairs && !flash;

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const b = Number(localStorage.getItem(BEST_KEY));
      setBest(b > 0 ? b : null);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // The green flash or the shake ends by itself; a new pair, a new round or leaving the page cancels it.
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 900);
    return () => clearTimeout(t);
  }, [flash]);

  useEffect(() => {
    if (won) wonH.current?.focus();
  }, [won]);

  const tap = (t: Tile) => {
    if (cleared.has(t.pair)) return;
    if (start.current === null) {
      start.current = clock();
      setRunning(true);
    }
    if (!picked) return setPicked(t.key);
    if (picked === t.key) return setPicked(null);
    const a = tiles.find((x) => x.key === picked)!;
    if (a.side === t.side) return setPicked(t.key);
    setPicked(null);
    if (a.pair !== t.pair) {
      setFlash({ kind: "miss", keys: [a.key, t.key] });
      setMisses((n) => n + 1);
      setSaid("Not a pair. Try again.");
      return;
    }
    const next = new Set(cleared).add(t.pair);
    setCleared(next);
    setFlash({ kind: "hit", keys: [a.key, t.key] });
    setSaid(`Matched. ${next.size} of ${pairs}.`);
    const box = board.current;
    const [from, to] = (a.side === "term" ? [a, t] : [t, a]).map((x) => box?.querySelector(`[data-key="${x.key}"]`)?.getBoundingClientRect());
    if (box && from && to) {
      // Out of the term, along the gap between the columns, into the meaning: it never crosses the words.
      const o = box.getBoundingClientRect();
      const x1 = from.right - o.left - 4;
      const x2 = to.left - o.left + 4;
      const y1 = from.top + from.height / 2 - o.top;
      const y2 = to.top + to.height / 2 - o.top;
      const mid = (x1 + x2) / 2;
      const r = Math.min((x2 - x1) / 2, Math.abs(y2 - y1) / 2);
      const down = Math.sign(y2 - y1);
      const d = r < 1 ? `M${x1} ${y1}L${x2} ${y2}` : `M${x1} ${y1}H${mid - r}Q${mid} ${y1} ${mid} ${y1 + r * down}V${y2 - r * down}Q${mid} ${y2} ${mid + r} ${y2}H${x2}`;
      setRod({ d, ends: [[x1, y1], [x2, y2]] });
    }
    if (next.size === pairs) {
      const ms = clock() - (start.current ?? 0);
      setFinalMs(ms);
      setRunning(false);
      if (!best || ms < best) {
        try {
          localStorage.setItem(BEST_KEY, String(Math.round(ms)));
        } catch {
          /* storage blocked: the best time lasts for this visit */
        }
        setRecord(best !== null);
        setBest(ms);
      }
    }
  };

  const reset = () => {
    setGame((g) => g + 1);
    setSeed(null);
    setPicked(null);
    setCleared(new Set());
    setFlash(null);
    setSaid("");
    setMisses(0);
    setRunning(false);
    setRecord(false);
    setFinalMs(null);
    start.current = null;
  };

  const marked = (key: string, kind: "hit" | "miss") => (flash?.kind === kind && flash.keys.includes(key)) || undefined;

  return (
    <div className="wrap study study-wrap mg-page">
      <header className="study-head">
        <h1>Match</h1>
        <p className="lede">Tap a term, then its meaning. A wrong pair costs nothing.</p>
      </header>

      <div className="mg-bar">
        <p className="num">
          <strong>
            {cleared.size} of {pairs || MATCH_SIZE}
          </strong>{" "}
          matched
        </p>
        {showClock ? (
          <p className="mg-clock num" aria-hidden>
            Time <Clock start={start} running={running} finalMs={finalMs} />
          </p>
        ) : null}
        {showClock && best !== null ? <p className="mg-best num">Best {fmt(best)}</p> : null}
        <label className="mg-switch">
          <input type="checkbox" role="switch" checked={showClock} onChange={(e) => setShowClock(e.target.checked)} />
          <span className="mg-track" aria-hidden="true" />
          Show the clock
        </label>
      </div>

      {won ? (
        <section className="study-done">
          <div>
            <h2 ref={wonH} tabIndex={-1}>
              All {pairs} pairs matched
            </h2>
            <p className="num">
              {showClock && finalMs !== null ? `${fmt(finalMs)}${record ? ", a new best" : ""}. ` : ""}
              {misses ? `${misses} wrong ${misses === 1 ? "try" : "tries"} on the way.` : "Not one wrong try."}
            </p>
            <div className="study-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={reset}>
                New round
              </button>
              <Link className="btn-secondary" href="/practice/flashcards">
                Flashcards
              </Link>
            </div>
            <h3>The pairs</h3>
            <dl className="mg-recap">
              {tiles
                .filter((t) => t.side === "term")
                .map((t) => (
                  <div key={t.key}>
                    <dt>{t.text}</dt>
                    <dd>{tiles.find((x) => x.pair === t.pair && x.side === "meaning")?.text}</dd>
                  </div>
                ))}
            </dl>
          </div>
          <StudyArt name="practice" sizes="(min-width: 1024px) 480px, 100vw" />
        </section>
      ) : (
        <div className="mg-board" ref={board}>
          {(["term", "meaning"] as const).map((side) => (
            <div key={side} className="mg-col">
              <h2 id={`mg-${side}`}>{side === "term" ? "Terms" : "Meanings"}</h2>
              <ul aria-labelledby={`mg-${side}`} data-side={side}>
                {tiles
                  .filter((t) => t.side === side)
                  .map((t) => {
                    const gone = cleared.has(t.pair);
                    return (
                      <li key={t.key}>
                        {/* aria-disabled, not disabled: a matched tile keeps keyboard focus, so Tab carries on from it. */}
                        <button
                          type="button"
                          className="mg-tile"
                          data-key={t.key}
                          data-gone={(gone && !marked(t.key, "hit")) || undefined}
                          data-hit={marked(t.key, "hit")}
                          data-miss={marked(t.key, "miss")}
                          aria-pressed={picked === t.key}
                          aria-disabled={gone || undefined}
                          onClick={() => tap(t)}
                        >
                          {t.text}
                          {gone ? <span className="visually-hidden"> (matched)</span> : null}
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
          {flash?.kind === "hit" && rod ? (
            <svg key={flash.keys.join()} className="mg-rod" aria-hidden="true">
              <path className="mg-rod-body" d={rod.d} pathLength={1} />
              <path className="mg-rod-shine" d={rod.d} pathLength={1} />
              {rod.ends.map(([x, y], n) => (
                <circle key={n} cx={x} cy={y} r={5} />
              ))}
            </svg>
          ) : null}
        </div>
      )}
      <p className="visually-hidden" aria-live="polite">
        {said}
      </p>
    </div>
  );
}
