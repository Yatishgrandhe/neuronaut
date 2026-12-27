"use client";

import { useEffect, useRef, type HTMLAttributes, type RefObject } from "react";

/**
 * Marks what is still below the fold `data-view="wait"`, then `"in"` as it arrives, so CSS can play once
 * (home-motion.css). Without JavaScript, under reduced motion, or for anything already on screen, no
 * attribute is set and everything is simply there.
 */
export function useInView<T extends HTMLElement>(selector?: string, onIn?: (el: HTMLElement) => void): RefObject<T | null> {
  const ref = useRef<T>(null);
  const cb = useRef(onIn);
  useEffect(() => {
    cb.current = onIn;
  });
  useEffect(() => {
    const root = ref.current;
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          cb.current?.(el);
          el.dataset.view = "in";
          io.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    const els = selector ? root.querySelectorAll<HTMLElement>(selector) : [root];
    els.forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight * 0.85) return;
      el.dataset.view = "wait";
      io.observe(el);
    });
    return () => io.disconnect();
  }, [selector]);
  return ref;
}

export function InView(props: HTMLAttributes<HTMLDivElement>) {
  const ref = useInView<HTMLDivElement>();
  return <div ref={ref} {...props} />;
}
