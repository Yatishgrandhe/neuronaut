"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The hero "camera". On a fine pointer with motion allowed, the stage tilts toward the cursor and a
 * soft key light follows it. Writes two CSS variables (--px, --py in -1..1) once per frame at most;
 * every visual response is a CSS transform, so nothing here causes layout.
 */
export function HeroStage({ children }: { children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const ok = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    if (!ok.matches) return;

    let raf = 0;
    let x = 0;
    let y = 0;
    const write = () => {
      raf = 0;
      node.style.setProperty("--px", x.toFixed(3));
      node.style.setProperty("--py", y.toFixed(3));
    };
    const onMove = (e: PointerEvent) => {
      const r = node.getBoundingClientRect();
      x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      if (!raf) raf = requestAnimationFrame(write);
    };
    const onLeave = () => {
      x = 0;
      y = 0;
      if (!raf) raf = requestAnimationFrame(write);
    };
    const hero = node.closest("section") ?? node;
    hero.addEventListener("pointermove", onMove as EventListener, { passive: true });
    hero.addEventListener("pointerleave", onLeave);
    node.dataset.live = "";
    return () => {
      hero.removeEventListener("pointermove", onMove as EventListener);
      hero.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
      delete node.dataset.live;
    };
  }, []);

  return (
    <div ref={el} className="hm-stage">
      {children}
    </div>
  );
}
