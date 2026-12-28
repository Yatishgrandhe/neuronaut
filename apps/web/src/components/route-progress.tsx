"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

/**
 * A 2px orange load bar at the top of the viewport for in-app navigations. Its phase is written
 * straight to the element: a state update made while a navigation is pending could sit unrendered.
 */
export function RouteProgress() {
  const path = usePathname();
  const bar = useRef<HTMLDivElement>(null);
  const timer = useRef(0);

  const to = useCallback(function to(phase: "idle" | "loading" | "done") {
    if (!bar.current) return;
    clearTimeout(timer.current);
    bar.current.dataset.phase = phase;
    // "loading" also has an end, for a navigation that never happens.
    if (phase !== "idle") timer.current = window.setTimeout(to, phase === "done" ? 400 : 10000, "idle");
  }, []);

  const finish = useCallback(() => {
    if (bar.current?.dataset.phase === "loading") to("done");
  }, [to]);

  // The new page is in: finish the bar.
  useEffect(finish, [path, finish]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      // A link back to this page calls off the one still loading.
      if (url.pathname === location.pathname) finish();
      else to("loading");
    };
    // Capture: <Link> calls preventDefault on its own clicks before they reach the document.
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", finish);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", finish);
      clearTimeout(timer.current);
    };
  }, [to, finish]);

  return <div ref={bar} className="route-bar" data-phase="idle" aria-hidden />;
}
