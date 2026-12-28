"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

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
    const start = () => {
      stop?.();
      stop = undefined;
      if (!pinned.matches) return;
      const set = tall.matches ? "tall" : "wide";
      void import("./film-engine").then((m) => {
        if (off || stop) return;
        const film = m.mountFilm(el, cv, (i) => src(set, i), FILM_FRAMES, (p) => {
          const k = STEPS.findIndex((s) => p < s.until);
          setStep(k < 0 ? STEPS.length - 1 : k);
        });
        stop = film.destroy;
      });
    };
    // Not a byte of it until the visitor has begun to scroll and the film is about a screen away.
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        start();
        pinned.addEventListener("change", start);
        tall.addEventListener("change", start);
      },
      { rootMargin: "100% 0px" },
    );
    const wake = () => io.observe(el);
    if (scrollY > 0) wake();
    else addEventListener("scroll", wake, { once: true, passive: true });
    return () => {
      off = true;
      removeEventListener("scroll", wake);
      io.disconnect();
      pinned.removeEventListener("change", start);
      tall.removeEventListener("change", start);
      stop?.();
    };
  }, []);

  const go = (k: number) => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    // Past the last step: on to what follows the film.
    window.scrollTo({ top: k < STEPS.length ? top + STEPS[k].at * (el.offsetHeight - innerHeight) : top + el.offsetHeight - innerHeight * 0.35, behavior: "smooth" });
    if (STEPS[k]) setSaid(`${STEPS[k].title}. ${STEPS[k].body}`);
  };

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
          <ol className="fm-steps w6">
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
            <button type="button" onClick={() => go(Math.max(0, step - 1))} aria-disabled={step === 0}>
              Back
            </button>
            <span className="num">
              {step + 1} of {STEPS.length}
            </span>
            <button type="button" onClick={() => go(step + 1)}>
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
