"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { allLessons, dayKey, levelForXp, modules, nextLesson, visibleStreak } from "@neuronaut/core";
import { Wordmark } from "./brand";
import { useProgress } from "./progress";

const NAV = [
  { href: "/learn", label: "Learn" },
  { href: "/practice", label: "Practice" },
  { href: "/review", label: "Review" },
  { href: "/ask", label: "Ask Pip" },
  { href: "/dashboard", label: "Progress" },
  { href: "/about", label: "About" },
];

/** "2.3" for a lesson: unit number, then its place in the unit. */
function lessonNumber(id: string): string {
  for (let m = 0; m < modules.length; m++) {
    const l = modules[m].lessons.findIndex((x) => x.id === id);
    if (l >= 0) return `${m + 1}.${l + 1}`;
  }
  return "";
}

/** Streak and XP as plain numbers, in the phone menu only. Nothing for a first-time visitor. */
function MenuStats() {
  const { state, ready } = useProgress();
  const streak = ready ? visibleStreak(state, dayKey()) : 0;
  if (!ready || (streak === 0 && state.xp === 0)) return null;
  return (
    <p className="menu-stats">
      <Link href="/dashboard">
        <span className="num">{streak}</span>-day streak · <span className="num">{state.xp}</span> xp · level <span className="num">{levelForXp(state.xp)}</span>
      </Link>
    </p>
  );
}

/** Sticky 64px paper bar. A 1px rule appears once the page has scrolled 8px. */
export function Header() {
  const path = usePathname();
  const { state, ready } = useProgress();
  const [scrolled, setScrolled] = useState(false);
  const [heroCtaGone, setHeroCtaGone] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const raf = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [path]);

  // "Start free" appears once the hero CTA has scrolled out of view (home only).
  useEffect(() => {
    const cta = document.getElementById("hero-cta");
    if (!cta) return;
    const io = new IntersectionObserver(([e]) => setHeroCtaGone(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(cta);
    return () => io.disconnect();
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.documentElement.classList.add("menu-open");
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.classList.remove("menu-open");
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (path.startsWith("/lesson/") || path.startsWith("/lab")) return null; // focused lesson mode; the lab draws its own nav
  // The server (and the first client render) always says "Start lesson 1"; a returning visitor's
  // "Continue 2.3" swaps in after mount. The button has a fixed minimum width, so nothing shifts.
  const started = ready && Object.keys(state.lessons).length > 0;
  const next = (started ? nextLesson(state) : undefined) ?? allLessons[0];
  const startLabel = started && next.id !== allLessons[0].id ? `Continue ${lessonNumber(next.id)}` : "Start lesson 1";
  // One primary action per screen: the dashboard's "Next" card already says what to do.
  const showStart = path === "/dashboard" ? false : path !== "/" || heroCtaGone;

  return (
    <>
      <header className="site-header" data-scrolled={scrolled || open}>
        <div className="wrap header-row">
          <Link href="/" className="brand-link" id="nav-logo" aria-label="Neuronaut home" onClick={() => setOpen(false)}>
            <Wordmark size={28} />
          </Link>
          <nav aria-label="Main" className="main-nav">
            {NAV.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="header-right">
            <Link
              href={`/lesson/${next.id}`}
              className="btn btn-primary btn-sm nav-start"
              data-show={showStart}
              tabIndex={showStart ? undefined : -1}
              aria-hidden={showStart ? undefined : true}
            >
              {startLabel}
            </Link>
            <button
              type="button"
              className="menu-btn"
              data-open={open}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="menu-sheet"
              onClick={() => setOpen(!open)}
            >
              <span aria-hidden />
              <span aria-hidden />
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen menu sheet. */}
      {open && (
        <div id="menu-sheet" className="menu-sheet" role="dialog" aria-modal="true" aria-label="Menu">
          <nav aria-label="Menu" className="wrap menu-links">
            {NAV.map(({ href, label }, i) => (
              <div key={href} className="menu-link" style={{ "--i": i } as React.CSSProperties}>
                <Link href={href} aria-current={path.startsWith(href) ? "page" : undefined} onClick={() => setOpen(false)}>
                  {label}
                </Link>
              </div>
            ))}
          </nav>
          <div className="wrap menu-foot">
            <MenuStats />
            <Link className="btn btn-primary btn-lg btn-block" href={`/lesson/${next.id}`} onClick={() => setOpen(false)}>
              {startLabel}
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
