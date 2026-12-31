"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { PipTurn } from "../use-pip-chat";

/** The reader's motion setting, read when it is needed (not per frame). */
function reducedMotion() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Scroll behaviour for the Ask Pip chat, on the page (the page scrolls) and in the lesson drawer
 * (the log scrolls). It never follows a streaming answer: it moves to a new question once, when it
 * is sent, and reports whether the end of the chat is out of sight below.
 */
export function useChatScroll({
  variant,
  log,
  question,
  busy,
}: {
  variant: "page" | "drawer";
  log: RefObject<HTMLDivElement | null>;
  /** The latest question. A new object is a new question, even when the oldest ones are dropped. */
  question: PipTurn | undefined;
  busy: boolean;
}): { away: boolean; toEnd(): void } {
  const [away, setAway] = useState(false);
  const live = useRef(busy);

  /* ---- A new question moves to the top of the view ---- */
  useLayoutEffect(() => {
    live.current = busy;
  }, [busy]);
  useLayoutEffect(() => {
    if (!question) return;
    // A question just sent glides up; a chat restored on load is simply there.
    const behavior = live.current && !reducedMotion() ? "smooth" : "instant";
    log.current?.querySelector(".pip-turn[data-last]")?.scrollIntoView({ block: "start", behavior });
  }, [question, log]);

  /* ---- Is the end of the chat below the visible part? ---- */
  useEffect(() => {
    const node = log.current;
    const marker = node?.querySelector<HTMLElement>(".pip-end");
    if (!marker) return;
    // On the page the composer covers the bottom of the viewport, so the end counts as out of sight above it.
    const io = new IntersectionObserver(
      ([entry]) => {
        const root = entry.rootBounds;
        // Only an end that is below the visible part counts. One above it (the reader has read past it) does not.
        const below = !!root && entry.boundingClientRect.top >= root.bottom;
        setAway(!entry.isIntersecting && below);
      },
      {
        root: variant === "drawer" ? node : null,
        rootMargin: variant === "page" ? "0px 0px -120px 0px" : "0px",
        threshold: 0,
      },
    );
    io.observe(marker);
    return () => {
      io.disconnect();
      setAway(false);
    };
  }, [question, log, variant]);

  const [toEnd] = useState(() => () => {
    log.current?.querySelector(".pip-end")?.scrollIntoView({ block: "end", behavior: reducedMotion() ? "instant" : "smooth" });
  });

  return { away, toEnd };
}
