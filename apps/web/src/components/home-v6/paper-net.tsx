"use client";

import { useEffect, useRef, useState } from "react";
import { stopped } from "../loop-video";
import "../../app/paper-net.css";

/**
 * The paper network in the home page's trainer section, and the four cards a visitor can show it.
 *
 * One clip holds all four turns, end to end. Every turn starts and ends on the same frame (the input card
 * edge-on, everything unlit), so going to another turn never shows a cut: the clip hurries to the end of the
 * turn it is in, then carries on from the start of the one asked for. At each answer it stops for a moment
 * so there is time to read it. The clip's first frame is the still picture's.
 *
 * It sits below the fold: the picture is lazy and the clip is asked for only once it is on screen.
 * Reduced motion, Save-Data, or a browser that refuses to play: the buttons change the still picture.
 */

/** Seconds, as laid down by scripts/render/big.py hero() and encode.mjs. */
const TURN = 4.5;
const TURNS = 4;
const LENGTH = TURN * TURNS;
/** The clip starts this far into the first turn: at its answer. */
const LEAD = 3.5;
/** How far through a turn (0 to 1) its answer has arrived, and starts to leave. */
const ANSWER = 0.76;
const LEAVE = 0.84;

const CARDS = [
  { name: "Maple", says: "It says maple leaf.", wait: 2200, icon: "M12.5 22.7L12.5 17.6L16.8 18.9L15.8 16.3L21.9 14.7L20.0 12.8L21.6 9.3L18.1 10.2L17.1 8.3L14.6 10.6L15.5 5.1L13.9 5.8L12.0 1.3L10.1 5.8L8.5 5.1L9.4 10.6L6.9 8.3L5.9 10.2L2.4 9.3L4.0 12.8L2.1 14.7L8.2 16.3L7.2 18.9L11.5 17.6L11.5 22.7z" },
  { name: "Pine", says: "It says pine.", wait: 2200, icon: "M12.8 22.7L13.1 19.2L18.4 17.0L17.8 15.7L13.4 16.2L17.4 13.9L16.9 12.6L13.4 13.1L16.4 10.9L16.0 9.6L13.4 10.1L15.4 7.8L15.1 6.6L13.4 7.0L14.4 4.8L14.2 3.5L13.4 4.0L12.0 1.0L10.6 4.0L9.8 3.5L9.6 4.8L10.6 7.0L8.9 6.6L8.6 7.8L10.6 10.1L8.0 9.6L7.6 10.9L10.6 13.1L7.1 12.6L6.6 13.9L10.6 16.2L6.2 15.7L5.6 17.0L10.9 19.2L11.2 22.7z" },
  { name: "Oval", says: "It says oval leaf.", wait: 2200, icon: "M12.0 3.8L13.9 4.3L15.7 5.6L16.9 7.5L17.6 10.0L17.8 12.8L17.3 15.6L16.4 18.1L15.1 20.0L13.6 21.3L12.0 21.8L10.4 21.3L8.9 20.0L7.6 18.1L6.7 15.6L6.2 12.8L6.4 10.0L7.1 7.5L8.3 5.6L10.1 4.3z" },
  { name: "Star", says: "It says maple leaf. It has only learned three leaves, so it guesses wrong.", wait: 5000, icon: "M12.0 2.9L9.5 9.3L2.6 9.7L7.9 14.1L6.2 20.8L12.0 17.1L17.8 20.8L16.1 14.1L21.4 9.7L14.5 9.3z" },
] as const;

/** Where in the clip a point of a turn is. */
const at = (turn: number, k: number) => (turn * TURN + k * TURN - LEAD + LENGTH) % LENGTH;
const still = (i: number, tall: boolean, w: number, ext: string) => `/hero/turn${i}${tall ? "-tall" : ""}-${w}.${ext}`;
const wide = (ext: string) => [960, 1440, 1920].map((w) => `${still(0, false, w, ext)} ${w}w`).join(", ");
const tall = (ext: string) => [600, 900].map((w) => `${still(0, true, w, ext)} ${w}w`).join(", ");

// A phone gets a square picture of its own.
const PHONE = "(max-width: 899px)";

export function PaperNet() {
  const video = useRef<HTMLVideoElement>(null);
  /** null until the browser has been asked what this visitor prefers. */
  const [want, setWant] = useState<boolean | null>(null);
  const [seen, setSeen] = useState(false);
  const [file, setFile] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  /** Which card is in, and whether the answer has come out. The first picture shows card 0 answered. */
  const [now, setNow] = useState({ turn: 0, answered: true });
  /** The visitor has chosen a card: the answer then stays until they do something else. */
  const [chose, setChose] = useState(false);
  const [resting, setResting] = useState(false);
  /** What the clip has been asked to do, read once per frame. `from` is the turn being hurried out of. */
  const ask = useRef<{ turn: number | null; from: number | null; again: boolean }>({ turn: null, from: null, again: false });
  /** The card the visitor chose, until they press play again. */
  const goal = useRef<number | null>(null);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const prefer = () => setWant(!stopped.byVisitor && !calm.matches && conn?.saveData !== true);
    let io: IntersectionObserver | undefined;
    const begin = () => {
      prefer();
      io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.2 });
      io.observe(el);
    };
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });
    calm.addEventListener("change", prefer);
    return () => {
      el.pause(); // a page kept in the background must not go on playing
      io?.disconnect();
      window.removeEventListener("load", begin);
      calm.removeEventListener("change", prefer);
    };
  }, []);

  useEffect(() => {
    const el = video.current;
    if (!el || want === null) return;
    if (!want || !seen || resting) {
      el.pause();
      return;
    }
    if (!file) {
      const tall = matchMedia(PHONE).matches;
      setFile(tall ? "/hero/turns-tall" : el.clientWidth * Math.min(devicePixelRatio, 2) < 1500 ? "/hero/turns-sm" : "/hero/turns");
      return;
    }
    let frame = 0;
    let gone = false;
    let until = 0;
    let holding = false;
    const run = () => {
      if (!el.paused) return;
      el.play().catch((e: DOMException) => {
        // Refused (low-power mode): the buttons change the still picture instead.
        if (!gone && e.name === "NotAllowedError") setWant(false);
      });
    };
    const tick = (t: number) => {
      frame = requestAnimationFrame(tick);
      if (el.dataset.on === undefined || el.seeking || el.readyState < 2) {
        run();
        return;
      }
      const whole = (el.currentTime + LEAD) % LENGTH;
      const turn = Math.min(Math.floor(whole / TURN), TURNS - 1);
      const k = whole / TURN - turn;
      const a = ask.current;
      if (a.turn !== null) {
        if (a.from === null && turn === a.turn && !a.again && k < ANSWER) {
          a.turn = null; // already on its way
          el.playbackRate = 1;
        }
        else if (a.from === null) {
          a.from = turn;
          el.playbackRate = Math.min(Math.max(((1 - k) * TURN) / 0.45, 1), 8);
        } else if (turn !== a.from) {
          el.playbackRate = 1;
          if (turn !== a.turn) el.currentTime = at(a.turn, 0.002);
          a.turn = a.from = null;
        }
        holding = false;
        run();
        return;
      }
      // A chosen card whose answer slipped by (a hidden tab, a long stall): go back to it.
      if (goal.current !== null && (turn !== goal.current || k >= LEAVE)) {
        // Stop there at once: on a very busy computer it could slip by again and again.
        el.pause();
        el.currentTime = at(goal.current, 0.78);
        setNow({ turn: goal.current, answered: true });
        setResting(true);
        return;
      }
      if (k >= ANSWER && k < LEAVE) {
        if (!holding) {
          holding = true;
          until = t + CARDS[turn].wait;
          setNow({ turn, answered: true });
          if (chose) {
            setResting(true);
            return;
          }
        }
        if (t < until) {
          el.pause();
          return;
        }
      } else {
        holding = false;
        if (k < ANSWER) setNow((n) => (n.turn === turn && !n.answered ? n : { turn, answered: false }));
      }
      run();
    };
    frame = requestAnimationFrame(tick);
    const hide = () => document.hidden && el.pause();
    document.addEventListener("visibilitychange", hide);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", hide);
      cancelAnimationFrame(frame);
    };
  }, [want, seen, file, resting, chose]);

  const playing = want === true && !resting;

  const pick = (i: number) => {
    setChose(true);
    if (want !== false) {
      goal.current = i;
      ask.current = { turn: i, from: null, again: now.answered && shown };
      setNow({ turn: i, answered: false });
      setResting(false);
    } else setNow({ turn: i, answered: true });
  };

  const toggle = () => {
    if (playing) {
      stopped.byVisitor = true;
      setWant(false);
      return;
    }
    stopped.byVisitor = false;
    setChose(false);
    goal.current = null;
    // From here on, the next card.
    if (now.answered) {
      const next = (now.turn + 1) % TURNS;
      ask.current = { turn: next, from: null, again: false };
      setNow({ turn: next, answered: false });
    }
    setResting(false);
    setWant(true);
    // Safari only starts a refused clip from inside the tap itself.
    if (file) video.current?.play().catch(() => {});
  };

  /** A chosen card's still, over the clip: no motion wanted, or no clip to show yet. */
  const flat = chose && (want === false || !shown) ? now.turn : null;

  return (
    <div className="pn">
      <div className="pn-shot">
        <picture>
          <source media={PHONE} type="image/avif" srcSet={tall("avif")} sizes="100vw" />
          <source media={PHONE} type="image/webp" srcSet={tall("webp")} sizes="100vw" />
          <source type="image/avif" srcSet={wide("avif")} sizes="(min-width: 1088px) 1440px, 135vw" />
          <img
            src={still(0, false, 1440, "webp")}
            srcSet={wide("webp")}
            sizes="(min-width: 1088px) 1440px, 135vw"
            width={1920}
            height={1080}
            alt="A small neural network made of paper. A card with an orange maple leaf stands on the left. Orange strips run from it through three layers of discs to the maple leaf, one of three answer cards on the right."
            loading="lazy"
            decoding="async"
          />
        </picture>
        <video ref={video} className="loop-v" data-on={shown || undefined} muted loop playsInline preload="auto" tabIndex={-1} aria-hidden="true" disablePictureInPicture onPlaying={() => setShown(true)}>
          {file ? (
            <>
              <source src={`${file}.webm`} type="video/webm" />
              <source src={`${file}.mp4`} type="video/mp4" onError={() => setWant(false)} />
            </>
          ) : null}
        </video>
        {flat === null ? null : (
          <picture key={flat}>
            <source media={PHONE} type="image/avif" srcSet={still(flat, true, 900, "avif")} />
            <source media={PHONE} srcSet={still(flat, true, 900, "webp")} />
            <source type="image/avif" srcSet={still(flat, false, 1440, "avif")} />
            <img src={still(flat, false, 1440, "webp")} alt="" width={1920} height={1080} />
          </picture>
        )}
      </div>
      <div className="pn-try">
          <div className="pn-out">
            <p className="pn-ask">Show it a card</p>
            <p aria-live={playing && !chose ? "off" : "polite"} className="pn-says">
              {now.answered || flat !== null ? CARDS[now.turn].says : "Working it out, layer by layer."}
            </p>
          </div>
          <div className="pn-cards" role="group" aria-label="Show the paper AI a card">
            {CARDS.map((c, i) => (
              <button key={c.name} type="button" aria-pressed={now.turn === i} onClick={() => pick(i)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={c.icon} />
                </svg>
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
