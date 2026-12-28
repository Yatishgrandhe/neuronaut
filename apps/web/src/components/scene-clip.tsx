"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { stopped } from "./loop-video";
import "./scene-clip.css";

/**
 * The moving scenes (made with Wan 2.2 on our own Mac, see scripts/clips/PROMPTS.md).
 * Files: public/scenes/clip-<name>.<webm|mp4> and clip-<name>-<640|1280|1920>.<avif|webp>, 16:9.
 * Each poster is the clip's first frame. `focus` is the point, in percent, that a crop keeps (x, y).
 */
export const CLIPS = {
  neurons: { alt: "Frosted glass spheres joined by copper rods, with warm light passing between them.", focus: [50, 50] },
  rain: { alt: "Rain running down a window at night, with one warm window lit across the street.", focus: [50, 50] },
  cards: { alt: "Blank index cards falling slowly onto a stack on a dark wooden table.", focus: [46, 60] },
  pencil: { alt: "A pencil lying on a blank open notebook in lamp light.", focus: [40, 62] },
  library: { alt: "A walk down a dark library aisle towards an open book lit by a lamp.", focus: [50, 50] },
  stairs: { alt: "Wide stone steps leading up to an open, lit door at night.", focus: [50, 30] },
} as const satisfies Record<string, { alt: string; focus: readonly [number, number] }>;

export type ClipName = keyof typeof CLIPS;

const set = (n: string, ext: string) => [640, 1280, 1920].map((w) => `/scenes/clip-${n}-${w}.${ext} ${w}w`).join(", ");

/**
 * One moving scene, filling its positioned parent. The still is always in the HTML; the video is added
 * by script when it comes near the screen, plays only while on screen with the tab visible, and can be
 * paused (WCAG 2.2.2). Under reduced motion or Save-Data only the still is shown. Decorative unless
 * `described` is set.
 */
export function SceneClip({ name, className, described = false, sizes = "100vw" }: {
  name: ClipName; className?: string; described?: boolean; sizes?: string;
}) {
  const c = CLIPS[name];
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [calm, setCalm] = useState(true);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [tab, setTab] = useState(true);
  const [want, setWant] = useState(true);
  const [shown, setShown] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const prefer = () => setCalm(reduce.matches || conn?.saveData === true);
    const visible = () => setTab(document.visibilityState === "visible");
    const observers: IntersectionObserver[] = [];
    const begin = () => {
      prefer();
      visible();
      setWant(!stopped.byVisitor);
      const soon = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "50% 0px" });
      const on = new IntersectionObserver(([e]) => {
        setSeen(e.isIntersecting);
        // A picture stopped elsewhere on the page since this one mounted starts still too.
        if (e.isIntersecting && stopped.byVisitor) setWant(false);
      }, { threshold: 0.2 });
      soon.observe(el);
      on.observe(el);
      observers.push(soon, on);
    };
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });
    reduce.addEventListener("change", prefer);
    document.addEventListener("visibilitychange", visible);
    return () => {
      el.querySelector("video")?.pause(); // a page kept in the background must not go on playing
      observers.forEach((o) => o.disconnect());
      window.removeEventListener("load", begin);
      reduce.removeEventListener("change", prefer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);

  const load = near && !calm && !failed;

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (want && seen && tab) {
      // Refused (low-power mode, or paused again before it began): the still picture stays.
      el.play().catch(() => {});
    } else el.pause();
  }, [load, want, seen, tab]);

  // The video is removed under `calm`, so the next one has to fade in again.
  if (shown && calm) setShown(false);

  return (
    <div ref={box} className={className ? `clip ${className}` : "clip"} style={{ "--fx": `${c.focus[0]}%`, "--fy": `${c.focus[1]}%` } as CSSProperties}>
      <picture>
        <source type="image/avif" srcSet={set(name, "avif")} sizes={sizes} />
        <img src={`/scenes/clip-${name}-1280.webp`} srcSet={set(name, "webp")} sizes={sizes} width={1920} height={1080} alt={described ? c.alt : ""} loading="lazy" decoding="async" />
      </picture>
      {load ? (
        <>
          <video ref={video} data-on={shown || undefined} muted loop playsInline preload="auto" tabIndex={-1} aria-hidden="true" disablePictureInPicture onPlaying={() => setShown(true)}>
            <source src={`/scenes/clip-${name}.webm`} type="video/webm" />
            {/* The last source failing means neither could be used: keep the still, drop the button. */}
            <source src={`/scenes/clip-${name}.mp4`} type="video/mp4" onError={() => setFailed(true)} />
          </video>
          <button
            type="button"
            className="loop-b"
            aria-label={`${want ? "Pause" : "Play"} moving picture`}
            onClick={() => {
              stopped.byVisitor = want;
              setWant(!want);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {want ? <path d="M8 6h3v12H8zM13 6h3v12h-3z" /> : <path d="M9 6l9 6-9 6z" />}
            </svg>
          </button>
        </>
      ) : null}
    </div>
  );
}
