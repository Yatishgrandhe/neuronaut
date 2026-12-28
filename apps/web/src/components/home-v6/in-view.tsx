"use client";

import { useEffect, useRef, type HTMLAttributes, type RefObject } from "react";

/**
 * Marks what is still below the fold `data-view="wait"`, then `"in"` as it arrives, so CSS can play once
 * (home-motion.css). Without JavaScript, under reduced motion, or for anything already on screen, no
 * attribute is set and everything is simply there. So is anything that was flicked or jumped past: it
 * never plays late, and nothing is left waiting.
 */
const waiting = new Map<Element, (() => void) | undefined>();
let observer: IntersectionObserver | null = null;

function arrive(entries: IntersectionObserverEntry[]) {
  for (const e of entries) {
    if (!e.isIntersecting || !waiting.has(e.target)) continue;
    const el = e.target as HTMLElement;
    // Already high up the screen (or above it): it was passed at speed, so there is nothing to play.
    if (e.boundingClientRect.top < innerHeight * 0.45) delete el.dataset.view;
    else {
      waiting.get(el)?.();
      el.dataset.view = "in";
    }
    observer?.unobserve(el);
    waiting.delete(el);
  }
}

function watch(el: Element, onIn?: () => void) {
  // The huge top margin makes everything above the screen count as arrived, so a jump cannot skip it.
  observer ??= new IntersectionObserver(arrive, { rootMargin: "1000000px 0px -15% 0px" });
  waiting.set(el, onIn);
  observer.observe(el);
}

export function useInView<T extends HTMLElement>(selector?: string, onIn?: (el: HTMLElement) => void): RefObject<T | null> {
  const ref = useRef<T>(null);
  const cb = useRef(onIn);
  useEffect(() => {
    cb.current = onIn;
  });
  useEffect(() => {
    const root = ref.current;
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = [...(selector ? root.querySelectorAll<HTMLElement>(selector) : [root])].filter((el) => el.getBoundingClientRect().top >= innerHeight * 0.85);
    for (const el of els) {
      el.dataset.view = "wait";
      watch(el, () => cb.current?.(el));
    }
    return () => {
      for (const el of els) {
        observer?.unobserve(el);
        waiting.delete(el);
      }
    };
  }, [selector]);
  return ref;
}

export function InView(props: HTMLAttributes<HTMLDivElement>) {
  const ref = useInView<HTMLDivElement>();
  return <div ref={ref} {...props} />;
}
