import type { ReactNode } from "react";

/**
 * Highlighter swipe behind ink text. The swipe is a background image on an inline box, so the
 * text itself never moves or fades and a phrase that wraps gets a swipe on each line.
 *
 * draw="view": swipes in (600ms) the first time it scrolls into view; needs <InkObserver /> on the page.
 * draw="now":  swipes in when it is inserted (for text that is on screen at load, or appears later).
 * draw="none": always drawn.
 * Under reduced motion every mode is simply drawn.
 */
export function Mark({ children, draw = "view", className = "" }: { children: ReactNode; draw?: "view" | "now" | "none"; className?: string }) {
  return (
    <span className={`mark ${className}`} data-draw={draw === "none" ? undefined : draw}>
      {children}
    </span>
  );
}
