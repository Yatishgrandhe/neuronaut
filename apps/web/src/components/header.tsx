"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { allLessons, dayKey, levelForXp, visibleStreak } from "@neuronaut/core";
import { Pip, Wordmark } from "./brand";
import { useStartTarget } from "./onboarding/start-cta";
import { markHeroEntry, useOnboarding } from "./onboarding/store";
import { useProgress } from "./progress";

const NAV = [
  { href: "/learn", label: "Learn" },
  { href: "/practice", label: "Practice" },
  { href: "/review", label: "Review" },
  { href: "/ask", label: "Ask Pip" },
  { href: "/dashboard", label: "Progress" },
  { href: "/about", label: "About" },
];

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

/** Routes drawn in v6 from top to bottom (DESIGN.md "v6"). Every other page keeps its v4 body under the v6 header. */
const isV6 = (path: string) => path === "/" || path === "/styleguide" || path.startsWith("/lesson/");

/**
 * The site header (v6): a sticky, full-width 72px bar with a hairline under it. Left, the logo (the
 * Pip sticker and "neuronaut"); centre, six links in a tray; right, a quiet "Build my plan" button
 * (from 1200px; it is in the phone menu below that) and the one filled button ("Start lesson 1", or "Continue 2.3" for a
 * returning visitor). Its height is fixed from the server HTML on, so nothing shifts.
 * Below 1200px the links move into a full-screen menu: a modal dialog, focus kept inside it, Esc closes.
 */
export function Header() {
  const path = usePathname();
  const start = useStartTarget();
  const ob = useOnboarding();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);

  // Scroll-linked bar. Every animation frame with a scroll, three CSS variables are written straight
  // to the header (no React re-render, one layout read per frame); CSS turns them into transform
  // and opacity only, so the page never reflows:
  //  --hd-p:    0..1, how far the bar has "settled" over the first 96px (shadow, rail, tray, logo).
  //  --hd-y:    0..-H px, the bar's slide. It moves by exactly the distance scrolled (down hides,
  //             up reveals) and is capped by the scroll position, so at the top it is always shown.
  //  --hd-read: 0..1 page progress, the orange rail along the bottom edge.
  // When scrolling stops with the bar half out, it snaps to fully in or fully out.
  // The bar never slides while its menu is open, while something in it has focus, or with reduced motion.
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const SETTLE = 96;
    let lastY = window.scrollY;
    let offset = 0; // px the bar is slid up
    let frame = 0;
    let idle = 0;
    const pinned = () => still.matches || header.contains(document.activeElement) || document.documentElement.classList.contains("menu-open");
    const write = () => {
      header.style.setProperty("--hd-y", `${-offset}px`);
    };
    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      const h = header.offsetHeight + 2; // +2: the rail and shadow go too
      const max = document.documentElement.scrollHeight - window.innerHeight;
      header.style.setProperty("--hd-read", max > 0 ? Math.min(1, y / max).toFixed(4) : "0");
      header.style.setProperty("--hd-p", Math.min(1, y / SETTLE).toFixed(3));
      delete header.dataset.snap; // scrolling again: follow the finger, no easing
      offset = pinned() ? 0 : Math.min(Math.max(offset + (y - lastY), 0), h, y);
      lastY = y;
      write();
      clearTimeout(idle);
      idle = window.setTimeout(() => {
        // Settle a half-hidden bar: past halfway and away from the top, finish hiding; otherwise show.
        if (offset > 0 && offset < h) {
          header.dataset.snap = "true";
          offset = offset > h / 2 && y > h ? h : 0;
          write();
        }
      }, 140);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const reveal = () => {
      header.dataset.snap = "true";
      offset = 0;
      write();
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    header.addEventListener("focusin", reveal);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(idle);
      window.removeEventListener("scroll", onScroll);
      header.removeEventListener("focusin", reveal);
    };
  }, [path]);

  // While the menu is open: the rest of the page is inert, Tab cycles inside the header and the
  // menu, Esc closes it and hands focus back to the menu button. A resize up to the desktop bar closes it.
  useEffect(() => {
    if (!open) return;
    const header = headerRef.current;
    const sheet = sheetRef.current;
    if (!header || !sheet) return;
    const others = Array.from(document.body.children).filter((el): el is HTMLElement => el instanceof HTMLElement && el !== header && el !== sheet && !el.inert);
    others.forEach((el) => (el.inert = true));
    document.documentElement.classList.add("menu-open");
    sheet.querySelector<HTMLElement>("a")?.focus();

    const focusables = () =>
      [...header.querySelectorAll<HTMLElement>("a, button"), ...sheet.querySelectorAll<HTMLElement>("a, button")].filter(
        (el) => el.tabIndex !== -1 && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden",
      );
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuBtn.current?.focus();
      } else if (e.key === "Tab") {
        const f = focusables();
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    const wide = window.matchMedia("(min-width: 1200px)");
    const onWide = () => wide.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      others.forEach((el) => (el.inert = false));
      document.documentElement.classList.remove("menu-open");
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  if (path.startsWith("/lab")) return null; // the lab draws its own nav
  // Focused lesson mode has no site header; the hidden marker keeps the v6 page colour from the first paint.
  if (path.startsWith("/lesson/")) return <span className="v6-flag" hidden />;
  if (path === "/start") return <SetupHeader />; // focused setup: wordmark and one way out
  // The server (and the first client render) always says "Start lesson 1" and points at /start
  // (setup). A returning visitor's "Continue 2.3", or the straight lesson link for someone who has
  // done setup, swaps in after mount. The button has a fixed minimum width, so nothing shifts.
  // One primary action per screen: the dashboard's "Next" card already says what to do.
  const showStart = path !== "/dashboard";
  // "Build my plan": a goal already picked on the home page is not asked again in setup.
  const toPlan = () => {
    if (ob.ready && ob.state.goal && start.needsSetup) markHeroEntry();
    setOpen(false);
  };
  const current = (href: string) => (path === href || path.startsWith(`${href}/`) ? ("page" as const) : undefined);

  return (
    <>
      <header ref={headerRef} className={isV6(path) ? "hd v6-flag" : "hd"}>
        <span className="hd-rail" aria-hidden="true" />
        <div className="w6 hd-row">
          <Link href="/" className="hd-brand" id="nav-logo" aria-label="Neuronaut home" onClick={() => setOpen(false)}>
            <Wordmark size={30} />
          </Link>
          <nav aria-label="Main" className="hd-nav">
            {NAV.map(({ href, label }) => (
              <Link key={href} href={href} className="hd-link" aria-current={current(href)}>
                {href === "/ask" && (
                  <span className="hd-link-ico" aria-hidden="true">
                    <Pip size={18} />
                  </span>
                )}
                {label}
              </Link>
            ))}
          </nav>
          <div className="hd-right">
            {showStart && (
              <Link href="/start" className="hd-plan" onClick={toPlan}>
                Build my plan
              </Link>
            )}
            <Link
              href={start.href}
              className="hd-cta"
              data-show={showStart}
              tabIndex={showStart ? undefined : -1}
              aria-hidden={showStart ? undefined : true}
              onClick={() => setOpen(false)}
            >
              {start.label}
            </Link>
            <button
              ref={menuBtn}
              type="button"
              className="hd-menu"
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

      {open && (
        <div ref={sheetRef} id="menu-sheet" className="hd-sheet" role="dialog" aria-modal="true" aria-label="Menu">
          <nav aria-label="Menu" className="w6">
            <ul className="hd-sheet-links">
              {NAV.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="hd-sheet-link" aria-current={current(href)} onClick={() => setOpen(false)}>
                    {href === "/ask" && (
                      <span className="hd-link-ico" aria-hidden="true">
                        <Pip size={18} />
                      </span>
                    )}
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="w6 hd-sheet-foot">
            {showStart && (
              <Link href={start.href} className="hd-cta hd-sheet-cta" onClick={() => setOpen(false)}>
                {start.label}
              </Link>
            )}
            <Link href="/start" className="hd-plan hd-sheet-plan-btn" onClick={toPlan}>
              Build my plan
            </Link>
            <MenuStats />
          </div>
        </div>
      )}
    </>
  );
}

/**
 * /start: the bar is only the wordmark and "Skip setup", which goes straight to lesson 1.1 and
 * remembers that setup was skipped. usePathname is known while the server renders this static
 * route, so the full nav is never drawn first and nothing shifts.
 */
function SetupHeader() {
  const ob = useOnboarding();
  const start = useStartTarget();
  const leaving = ob.ready && (ob.state.done || start.started);
  return (
    <header className="site-header setup-header v5 v5-nav v5-setup">
      <div className="wrap header-row">
        <Link href="/" className="brand-link" aria-label="Neuronaut home">
          <Wordmark size={28} />
        </Link>
        <div className="header-right">
          {leaving ? (
            <Link href="/learn" className="btn-secondary setup-skip">
              The course
            </Link>
          ) : (
            <Link href={`/lesson/${allLessons[0].id}`} className="btn-secondary setup-skip" onClick={() => ob.finish({ skipped: true })}>
              Skip setup
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
