"use client";

import { useEffect } from "react";

/**
 * One observer for every highlighter swipe and red-pen mark on the page: when an element with
 * data-draw="view" scrolls into view it gets data-drawn, and CSS draws it once. Renders nothing.
 * Without JavaScript a <noscript> rule (see the home page) shows everything drawn.
 */
export function InkObserver() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement | SVGElement>('[data-draw="view"]:not([data-drawn])');
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.setAttribute("data-drawn", "");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.4 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}
