"use client";

import { usePathname } from "next/navigation";
import { Component, ViewTransition, type ReactNode } from "react";

/**
 * Travel between routes (the CSS is in app/boot.css). Each route is keyed by its path, so a navigation
 * removes one <ViewTransition> and inserts another: the browser animates the two as one camera move.
 * Browsers without view transitions get the short .route fade.
 */
export function RouteFade({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <Direction path={path}>
      <ViewTransition key={path} enter="travel" exit="travel" default="none">
        <div className="route">{children}</div>
      </ViewTransition>
    </Direction>
  );
}

/**
 * The same photo on two pages moves from one to the other instead of fading. Give both the same name
 * and wrap the element that draws it:
 *
 *   home section:  <SharedPhoto name="unit-basics"><Scene name="neurons" /></SharedPhoto>
 *   unit page:     <SharedPhoto name="unit-basics"><Scene name="neurons" priority /></SharedPhoto>
 *
 * The name must be unique on a page, the child must be one DOM element with its own box, and the unit
 * page must render it at once (not behind a Suspense fallback), or there is nothing to pair with.
 */
export function SharedPhoto({ name, children }: { name: string; children: ReactNode }) {
  return (
    <ViewTransition name={name} share="shared-photo" default="none">
      {children}
    </ViewTransition>
  );
}

const depth = (path: string) => (path === "/" ? 0 : path.startsWith("/lesson/") ? 3 : path.split("/").length - 1);
const middle = () => `${Math.round(window.innerHeight / 2 - (document.getElementById("main")?.getBoundingClientRect().top ?? 0))}px`;

/**
 * Tells the CSS which way the camera goes and where the middle of the screen is, on the old page (before
 * React changes the DOM) and on the new one (after Next has set the scroll). A class, because only a
 * class can read the DOM before the change.
 */
class Direction extends Component<{ path: string; children: ReactNode }> {
  // The browser's Back and Forward apply at once (React cannot hold them for a transition), so with a
  // mouse the arriving page still settles back into place. Touch screens have their own swipe motion.
  popped = false;
  onPop = () => {
    // A hash-only step stays on this page and must not count for the next navigation.
    this.popped = window.location.pathname !== this.props.path;
  };
  // A click after a Back or Forward that changed nothing must not inherit its animation.
  onClick = () => {
    this.popped = false;
  };
  componentDidMount() {
    window.addEventListener("popstate", this.onPop);
    window.addEventListener("click", this.onClick, true);
  }
  componentWillUnmount() {
    window.removeEventListener("popstate", this.onPop);
    window.removeEventListener("click", this.onClick, true);
  }
  getSnapshotBeforeUpdate(prev: { path: string }) {
    return prev.path === this.props.path ? null : middle();
  }
  componentDidUpdate(prev: { path: string }, _: unknown, from?: string | null) {
    if (!from) return;
    const root = document.documentElement;
    root.setAttribute("data-travel", depth(this.props.path) < depth(prev.path) ? "out" : "in");
    root.style.setProperty("--travel-old-y", from);
    root.style.setProperty("--travel-new-y", middle());
    const popped = this.popped;
    this.popped = false;
    if (!popped || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const out = root.getAttribute("data-travel") === "out";
    const page = [...document.querySelectorAll<HTMLElement>("#main > .route")].find((el) => el.getClientRects().length);
    // Safari's scroll anchoring reads the zoom below as content moving, and shifts the restored place.
    root.style.overflowAnchor = "none";
    const move = page?.animate(
      [
        { opacity: 0, transform: `scale(${out ? 1.08 : 0.93})`, transformOrigin: `50% ${middle()}` },
        { opacity: 1, transform: "none", transformOrigin: `50% ${middle()}` },
      ],
      { duration: 460, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );
    const free = () => root.style.removeProperty("overflow-anchor");
    if (move) move.finished.then(free, free);
    else free();
  }
  render() {
    return this.props.children;
  }
}
