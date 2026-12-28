"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { damp, onScrollFrame, track } from "@/lib/scroll-clock";

/**
 * Drives the camera of the scene inside it (`data-scene-progress`, components/scene.tsx) from the moment
 * the box appears until the reader reaches the end of the page, so the climb finishes where they do.
 */
export function Climb({ children, className }: { children: ReactNode; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const spot = track(el);
    let at: number | null = null;
    let drawn = "";
    const stop = onScrollFrame({
      write({ y, dt, vh, max }) {
        const { top, height } = spot.box;
        const start = top - vh;
        const end = Math.min(top + height, max + vh) - vh * 0.5;
        const to = Math.min(1, Math.max(0, (y - start) / (end - start || 1)));
        at = at === null ? to : damp(at, to, dt);
        const p = at.toFixed(4);
        if (p !== drawn) el.style.setProperty("--p", (drawn = p));
        return at !== to;
      },
    });
    return () => {
      stop();
      spot.release();
    };
  }, []);
  return (
    <div ref={ref} className={className} data-scene-progress="">
      {children}
    </div>
  );
}
