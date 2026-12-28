"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { whenReady } from "@/lib/boot";
import { onScrollFrame, wake } from "@/lib/scroll-clock";

/** Once a visitor stops one picture, the ones they meet next start still too (until they reload). */
export const stopped = { byVisitor: false };

/* ----- Whose turn it is -----
   Every moving picture on the page is scheduled here, so a flick past ten of them starts none, and no
   more than two ever decode at once. Leaving the screen or hiding the tab pauses at once; fetching and
   starting wait until the scroll has slowed. A paused video keeps its frame and goes on from it. */

type Turn = {
  video: () => HTMLVideoElement | null;
  on: boolean;
  near: boolean;
  /** How much of it is on screen, 0 to 1. */
  seen: number;
  load: () => void;
};

const AT_ONCE = 2;
const turns = new Set<Turn>();
let hold = 0;
let settled = false;
let stopClock: (() => void) | null = null;

function decide() {
  const playing = document.hidden ? [] : [...turns].filter((t) => t.on && t.seen >= 0.2).sort((a, b) => b.seen - a.seen).slice(0, AT_ONCE);
  for (const t of turns) {
    const video = t.video();
    if (!playing.includes(t)) {
      if (video && !video.paused) video.pause();
    } else if (settled && video?.paused) {
      // Refused (low-power mode, or paused again before it began): the still picture stays.
      video.play().catch(() => {});
    }
    if (settled && t.on && t.near) t.load();
  }
}

function join(turn: Turn) {
  turns.add(turn);
  if (turns.size === 1) {
    stopClock = onScrollFrame({
      write(f) {
        const now = performance.now();
        if (Math.abs(f.velocity) > 1.2) hold = now + 150;
        settled = now >= hold;
        decide();
        return !settled;
      },
    });
    // No frames are drawn in a hidden tab, so this cannot wait for the clock.
    document.addEventListener("visibilitychange", decide);
  }
  return () => {
    turns.delete(turn);
    turn.video()?.pause(); // a page kept in the background must not go on playing
    if (turns.size) return wake();
    stopClock?.();
    stopClock = null;
    document.removeEventListener("visibilitychange", decide);
  };
}

/**
 * Gives a video its turns. `on` is whether it should move at all; the answer is whether to give it its
 * files yet. `onSight` runs each time the box comes on screen.
 */
export function useTurn(box: RefObject<Element | null>, video: RefObject<HTMLVideoElement | null>, on: boolean, onSight?: () => void) {
  const [load, setLoad] = useState(false);
  const turn = useRef<Turn | null>(null);
  const sight = useRef(onSight);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const t: Turn = { video: () => video.current, on: false, near: false, seen: 0, load: () => setLoad(true) };
    turn.current = t;
    let leave: (() => void) | undefined;
    const observers: IntersectionObserver[] = [];
    const begin = () => {
      leave = join(t);
      const soon = new IntersectionObserver(([e]) => {
        t.near = e.isIntersecting;
        wake();
      }, { rootMargin: "50% 0px" });
      const now = new IntersectionObserver(([e]) => {
        t.seen = e.isIntersecting ? e.intersectionRatio : 0;
        if (e.isIntersecting) sight.current?.();
        decide();
        wake();
      }, { threshold: [0, 0.2, 0.5, 0.8, 1] });
      soon.observe(el);
      now.observe(el);
      observers.push(soon, now);
    };
    // Not before the page has loaded and the loading screen has gone.
    let unready: (() => void) | undefined;
    const loaded = () => { unready = whenReady(begin); };
    if (document.readyState === "complete") loaded();
    else window.addEventListener("load", loaded, { once: true });
    return () => {
      window.removeEventListener("load", loaded);
      unready?.();
      observers.forEach((o) => o.disconnect());
      leave?.();
      turn.current = null;
    };
  }, [box, video]);

  useEffect(() => {
    sight.current = onSight;
    if (!turn.current) return;
    turn.current.on = on;
    decide();
    wake();
  });

  return load;
}

/**
 * A short, silent, looping clip laid over the still picture it starts from (DESIGN.md v8).
 *
 * Decoration on top of an image that already says everything, so it is hidden from assistive tech and
 * costs nothing until needed: no request before the page has loaded and the picture is near the screen,
 * and it pauses whenever it leaves the screen. It never starts by itself under reduced motion or
 * Save-Data; the button still plays it for anyone who asks. `src` has no extension: .webm and .mp4.
 */
export function LoopVideo({ src, label = "animation" }: { src: string; label?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  /** null until the browser has been asked what this visitor prefers. */
  const [want, setWant] = useState<boolean | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const prefer = () => setWant(!stopped.byVisitor && !calm.matches && conn?.saveData !== true);
    prefer();
    calm.addEventListener("change", prefer);
    return () => calm.removeEventListener("change", prefer);
  }, []);

  const load = useTurn(video, video, want === true);
  return (
    <>
      <video ref={video} className="loop-v" data-on={shown || undefined} muted loop playsInline preload="auto" tabIndex={-1} aria-hidden="true" disablePictureInPicture onPlaying={() => setShown(true)}>
        {load ? (
          <>
            <source src={`${src}.webm`} type="video/webm" />
            <source src={`${src}.mp4`} type="video/mp4" />
          </>
        ) : null}
      </video>
      {want === null ? null : (
        <button
          type="button"
          className="loop-b"
          aria-label={`${want ? "Pause" : "Play"} ${label}`}
          onClick={() => {
            stopped.byVisitor = want;
            setWant(!want);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {want ? <path d="M8 6h3v12H8zM13 6h3v12h-3z" /> : <path d="M9 6l9 6-9 6z" />}
          </svg>
        </button>
      )}
    </>
  );
}
