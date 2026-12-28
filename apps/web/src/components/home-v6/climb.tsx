"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Drives the camera of the scene inside it (`data-scene-progress`, components/scene.tsx) from the moment
 * the box appears until the reader reaches the end of the page, so the climb finishes where they do.
 */
export function Climb({ children, className }: { children: ReactNode; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const top = el.getBoundingClientRect().top + scrollY;
      const start = top - innerHeight;
      const end = Math.min(top + el.offsetHeight, document.documentElement.scrollHeight) - innerHeight * 0.5;
      el.style.setProperty("--p", Math.min(1, Math.max(0, (scrollY - start) / (end - start || 1))).toFixed(4));
    };
    const wake = () => {
      frame ||= requestAnimationFrame(draw);
    };
    wake();
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", wake);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", wake);
      removeEventListener("resize", wake);
    };
  }, []);
  return (
    <div ref={ref} className={className} data-scene-progress="">
      {children}
    </div>
  );
}
