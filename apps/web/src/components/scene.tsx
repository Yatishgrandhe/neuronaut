"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { whenReady } from "@/lib/boot";
import { SCENES, type SceneName } from "@/lib/scenes";
import "./scene.css";

const set = (n: string, ext: string) => [640, 1280, 1920].map((w) => `/scenes/${n}-${w}.${ext} ${w}w`).join(", ");

/**
 * One scene photo, filling its positioned parent, with a camera that moves into it.
 *
 * - `travel` (0 to 1): how far the camera moves in. `pointer`: whether it leans with the pointer.
 * - `to`: a second scene. The camera pushes to the focus point of `name`, which opens into `to`.
 * - Progress (0 to 1) normally comes from where the element is as the page scrolls. To drive it yourself
 *   (a sticky stage must), put `data-scene-progress` on any ancestor and set the variable INLINE on it:
 *   `stage.style.setProperty("--p", String(n))`. It is read from the style attribute, so a value that only
 *   comes from a stylesheet or a CSS animation is not seen. No events or refs into the scene are needed.
 *
 * The <img> is the picture; the page's one depth renderer (scene-gl.ts) fades a canvas in over it, nearest
 * scenes first. Reduced motion, Save-Data, no WebGL 2 or a lost context keep the still (of `name`, so a
 * page must not depend on `to` being visible). Decorative unless `described`.
 */
export function Scene({ name, to, sizes = "100vw", priority = false, travel = 0.5, pointer = true, described = false, className }: {
  name: SceneName; to?: SceneName; sizes?: string; priority?: boolean; travel?: number; pointer?: boolean; described?: boolean; className?: string;
}) {
  const s = SCENES[name];
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    if (still.matches || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    let stop: (() => void) | undefined;
    let gone = false;
    let cancel = () => {};
    // Every scene joins the renderer once the page has opened and has a moment to spare; it decides which
    // pictures to fetch and draw first.
    const ready = whenReady(() => {
      const go = () => import("./scene-gl").then(
        (gl) => { if (!gone) stop = gl.mount(el, { name, to, travel, pointer }); },
        () => {}, // the chunk did not load: the still stays
      );
      if (typeof requestIdleCallback === "function") {
        const id = requestIdleCallback(go, { timeout: 600 });
        cancel = () => cancelIdleCallback(id);
      } else {
        const id = setTimeout(go, 60);
        cancel = () => clearTimeout(id);
      }
    });
    const quit = () => {
      gone = true;
      ready();
      cancel();
      stop?.();
      stop = undefined;
    };
    const off = () => { if (still.matches) quit(); };
    still.addEventListener("change", off);
    return () => { still.removeEventListener("change", off); quit(); };
  }, [name, to, travel, pointer]);

  return (
    <div ref={ref} className={className ? `scene ${className}` : "scene"} style={{ "--fx": `${s.focus[0]}%`, "--fy": `${s.focus[1]}%` } as CSSProperties}>
      <picture>
        <source type="image/avif" srcSet={set(name, "avif")} sizes={sizes} />
        <img src={`/scenes/${name}-1280.webp`} srcSet={set(name, "webp")} sizes={sizes} width={1920} height={1080} alt={described ? s.alt : ""} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" />
      </picture>
    </div>
  );
}
