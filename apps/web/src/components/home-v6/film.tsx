"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { whenReady } from "@/lib/boot";

/** Frames in each set (scripts/render/encode.mjs writes them to public/film). */
export const FILM_FRAMES = 240;
const src = (set: "wide" | "tall", i: number) => `/film/${set}/${String(i).padStart(3, "0")}.webp`;

/** Each step: the place in the film where its idea is on show, and the place where the next one takes over. */
const STEPS = [
  {
    at: 0.17,
    until: 0.185,
    title: "Your text is cut into tokens",
    body: "Tokens are words, pieces of words, or punctuation. “Sunflowers” becomes two here.",
    alt: "Five ceramic blocks in a row on a dark wooden table, reading Sun, flowers, make, food, from.",
  },
  {
    at: 0.38,
    until: 0.475,
    title: "Each token becomes numbers",
    body: "A long list of numbers, learned in training. Tokens used in similar ways often end up near each other. This is a 3D sketch of a much bigger space.",
    alt: "The blocks stand apart on copper rods, each with a row of copper pins on top. Related words are joined to them: sky and moon to Sun, meal and lunch to food.",
  },
  {
    at: 0.61,
    until: 0.655,
    title: "Earlier tokens add context",
    body: "Each token’s numbers are updated using information from earlier tokens. This happens many times, in many layers.",
    alt: "The blocks are back in a row. Glowing orange rods arc from the earlier blocks to the last one, which is lit from inside.",
  },
  {
    at: 0.78,
    until: 0.825,
    title: "Every possible next token gets a score",
    body: "Every token it knows gets a probability of coming next. Here are the top few, with example numbers.",
    alt: "Four glass columns to the right of the row: sunlight 58%, light 19%, water 12%, soil 2%. Many small pegs stand behind them.",
  },
  {
    at: 0.97,
    until: 1,
    title: "One is picked, and it starts again",
    body: "Usually a likely one. It joins the text, and the whole process repeats for the next token.",
    alt: "The sunlight block, glowing orange, has joined the end of the row: Sun, flowers, make, food, from, sunlight.",
  },
];

/** Captions step aside while the picture runs faster than this, and come back once it has slowed (frames a second). */
const HUSH = 160;
const CALM = 120;
/** Back and Next move the film at this pace (frames a second), easing only as they arrive. */
const PACE = 90;

// The same three conditions as the pinned layout in home.css (.fm). Everyone else gets five pictures.
const PINNED = "(prefers-reduced-motion: no-preference) and (min-height: 480px)";
const TALL = "(max-aspect-ratio: 1/1)";

/**
 * "What happens inside a chatbot": one short film, played by scrolling, with five captions.
 *
 * The server sends the five steps as pictures with words, and that is the whole story for anyone
 * without JavaScript, with reduced motion, on a very short screen, or saving data. Otherwise CSS alone
 * (no script, so nothing shifts) pins a stage, stacks the captions on it, and this draws the frames.
 */
export function Film() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState(0);
  const [said, setSaid] = useState("");
  const [hush, setHush] = useState(false);
  /** The button-driven move in progress: the step it is heading for, so quick presses add up. */
  const glide = useRef<{ k: number; to: number; stop(): void } | null>(null);

  useEffect(() => {
    const el = track.current;
    const cv = canvas.current;
    if (!el || !cv || !root.current) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) {
      root.current.dataset.still = "";
      return;
    }
    const pinned = matchMedia(PINNED);
    const tall = matchMedia(TALL);
    let off = false;
    let stop: (() => void) | undefined;
    let idle = 0;
    const start = () => {
      stop?.();
      stop = undefined;
      if (!pinned.matches) return;
      const set = tall.matches ? "tall" : "wide";
      void import("./film-engine").then((m) => {
        if (off) return;
        stop?.();
        const film = m.mountFilm(el, cv, {
          count: FILM_FRAMES,
          width: set === "tall" ? 800 : 1600,
          height: set === "tall" ? 1000 : 900,
          frame: (i) => src(set, i),
          pack: `/film/${set}.pack`,
          onShow: (i, speed) => {
            const p = i / (FILM_FRAMES - 1);
            const k = STEPS.findIndex((s) => p < s.until);
            setStep(k < 0 ? STEPS.length - 1 : k);
            setHush((was) => speed > (was ? CALM : HUSH));
          },
        });
        stop = film.destroy;
      });
    };
    // Once the loading screen is gone and the page has a quiet moment: the engine and its small copy of the
    // film, at low priority. The full frames wait until the film is near.
    let begun = false;
    const begin = () => {
      if (begun || off) return;
      begun = true;
      io.disconnect();
      start();
      pinned.addEventListener("change", start);
      tall.addEventListener("change", start);
    };
    const io = new IntersectionObserver(([e]) => e.isIntersecting && begin(), { rootMargin: "150% 0px" });
    const unready = whenReady(() => {
      io.observe(el);
      idle = window.setTimeout(() => ("requestIdleCallback" in window ? requestIdleCallback(begin, { timeout: 2000 }) : begin()), 600);
    });
    return () => {
      off = true;
      unready();
      clearTimeout(idle);
      io.disconnect();
      pinned.removeEventListener("change", start);
      tall.removeEventListener("change", start);
      glide.current?.stop();
      stop?.();
    };
  }, []);

  /** Scrolls to step k at an even pace. Any input of the visitor's own takes over at once. */
  const go = (k: number) => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    const run = el.offsetHeight - innerHeight;
    // Past the last step: on to what follows the film.
    const to = Math.round(k < STEPS.length ? top + STEPS[k].at * run : top + el.offsetHeight - innerHeight * 0.35);
    if (STEPS[k]) setSaid(`${STEPS[k].title}. ${STEPS[k].body}`);
    if (glide.current) {
      Object.assign(glide.current, { k, to });
      return;
    }
    let y = scrollY;
    let speed = 0;
    let last = performance.now();
    let raf = 0;
    const theirs = (e: Event) => {
      // Back and Next themselves (and the keys that press them) steer the move instead of ending it.
      const ours = e.target instanceof Element && e.target.closest(".fm-ctl");
      if (ours && (e.type !== "keydown" || ["Enter", " ", "Tab", "Shift"].includes((e as KeyboardEvent).key))) return;
      stop();
    };
    const kinds = ["wheel", "touchstart", "pointerdown", "keydown"];
    const stop = () => {
      cancelAnimationFrame(raf);
      kinds.forEach((t) => removeEventListener(t, theirs, true));
      glide.current = null;
    };
    const move = { k, to, stop };
    const tick = (now: number) => {
      const dt = Math.min(50, Math.max(0, now - last));
      last = now;
      // Scrolled from somewhere else (scrollbar, a link): leave it there.
      if (Math.abs(scrollY - y) > 2) return stop();
      const left = move.to - y;
      const cruise = (PACE * run) / (FILM_FRAMES - 1) / 1000; // px per ms
      speed = Math.min(cruise, speed + (cruise * dt) / 160, Math.max(Math.abs(left) / 140, 0.06));
      y = Math.abs(left) <= speed * dt ? move.to : y + Math.sign(left) * speed * dt;
      window.scrollTo({ top: y, behavior: "instant" });
      if (y === move.to) return stop();
      y = scrollY; // as the browser rounded it
      raf = requestAnimationFrame(tick);
    };
    glide.current = move;
    kinds.forEach((t) => addEventListener(t, theirs, { capture: true, passive: true }));
    raf = requestAnimationFrame(tick);
  };

  /** The step Back and Next count from: where a move in progress is heading, else the one on show. */
  const from = () => glide.current?.k ?? step;

  return (
    <section id="home-film" ref={root} className="fm h6-dark" aria-labelledby="fm-h">
      <div className="w6 fm-intro">
        <h2 id="fm-h" className="h6-dark-h fm-h">
          What happens inside a chatbot
        </h2>
        <p className="fm-lead">
          You type <q>Sunflowers make food from</q>. This is how it finds the next word.
        </p>
        <a href="#home-check" className="fm-skip">
          Skip the film
        </a>
      </div>

      <div className="fm-track" ref={track}>
        <div className="fm-stage">
          <div className="fm-view" aria-hidden="true">
            <picture>
              <source media={TALL} srcSet={src("tall", 0)} />
              <img src={src("wide", 0)} alt="" width={1600} height={900} loading="lazy" decoding="async" />
            </picture>
            <canvas ref={canvas} width={0} height={0} />
          </div>
          <ol className="fm-steps w6" data-hush={hush || undefined}>
            {STEPS.map((s, k) => {
              const i = Math.round(s.at * (FILM_FRAMES - 1));
              return (
                <li key={s.title} className="fm-step" data-on={k === step || undefined}>
                  <picture>
                    <source media={TALL} srcSet={src("tall", i)} width={800} height={1000} />
                    <img src={src("wide", i)} alt={s.alt} width={1600} height={900} loading="lazy" decoding="async" />
                  </picture>
                  <div className="fm-cap">
                    <h3>{s.title}</h3>
                    <p>{s.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="fm-ctl w6" role="group" aria-label="Film steps">
            <button type="button" onClick={() => go(Math.max(0, from() - 1))} aria-disabled={step === 0}>
              Back
            </button>
            <span className="num">
              {step + 1} of {STEPS.length}
            </span>
            <button type="button" onClick={() => go(Math.min(STEPS.length, from() + 1))}>
              Next
            </button>
          </div>
          <p className="visually-hidden" role="status">
            {said}
          </p>
        </div>
      </div>

      <div className="w6 fm-end">
        <p className="fm-point">It predicts likely text. On its own, it doesn&rsquo;t check whether that text is true.</p>
        <Link href="/lesson/f3-how-llms-work" className="hc7-cta">
          Read how chatbots work
        </Link>
        <p className="ai-cred">
          3D film we built in Blender, with AI-assisted scene code. <Link href="/sources#src-assets">How we made it</Link>
        </p>
      </div>
    </section>
  );
}
