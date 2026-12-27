"use client";

import { useEffect, useRef, useState } from "react";

/** Once a visitor stops one picture, the ones they meet next start still too (until they reload). */
let stoppedByVisitor = false;

/**
 * A short, silent, looping clip laid over the still picture it starts from (DESIGN.md v8).
 *
 * Decoration on top of an image that already says everything, so it is hidden from assistive tech and
 * costs nothing until needed: no request before the page has loaded and the picture is on screen, and
 * it pauses whenever it leaves the screen. It never starts by itself under reduced motion or
 * Save-Data; the button still plays it for anyone who asks. `src` has no extension: .webm and .mp4.
 */
export function LoopVideo({ src, small, label = "animation" }: { src: string; small?: string; label?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  /** null until the browser has been asked what this visitor prefers. */
  const [want, setWant] = useState<boolean | null>(null);
  const [seen, setSeen] = useState(false);
  const [file, setFile] = useState<string | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const prefer = () => setWant(!stoppedByVisitor && !calm.matches && conn?.saveData !== true);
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
      io?.disconnect();
      window.removeEventListener("load", begin);
      calm.removeEventListener("change", prefer);
    };
  }, []);

  useEffect(() => {
    const el = video.current;
    if (!el || want === null) return;
    if (!want || !seen) {
      el.pause();
      return;
    }
    if (!file) {
      setFile(small && el.clientWidth * Math.min(devicePixelRatio, 2) < 1500 ? small : src);
      return;
    }
    // Refused (low-power mode, or paused again before it began): the still picture stays.
    el.play().catch(() => {});
  }, [want, seen, file, src, small]);

  return (
    <>
      <video ref={video} className="loop-v" data-on={shown || undefined} muted loop playsInline preload="auto" tabIndex={-1} aria-hidden="true" disablePictureInPicture onPlaying={() => setShown(true)}>
        {file ? (
          <>
            <source src={`${file}.webm`} type="video/webm" />
            <source src={`${file}.mp4`} type="video/mp4" />
          </>
        ) : null}
      </video>
      {want === null ? null : (
        <button
          type="button"
          className="loop-b"
          aria-label={`${want ? "Pause" : "Play"} ${label}`}
          onClick={() => {
            stoppedByVisitor = want;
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
