"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent as ReactFocusEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { allLessons, dayKey, hasArt, levelForXp, visibleStreak } from "@neuronaut/core";
import { Pip, Wordmark } from "./brand";
import { units } from "./home-sky/content";
import { LessonArt } from "./lesson-art";
import { useStartTarget } from "./onboarding/start-cta";
import { markHeroEntry, useOnboarding } from "./onboarding/store";
import { useProgress } from "./progress";

type MenuKey = "learn" | "practice";

const PRACTICE = [
  { href: "/practice", label: "Practice set", note: "Questions from the lessons you know least." },
  { href: "/practice/flashcards", label: "Flashcards", note: "Flip a card and check what you remember." },
  { href: "/practice/match", label: "Match", note: "Pair each term with its meaning." },
  { href: "/review", label: "Review", note: "Missed questions, back when they are due." },
  { href: "/train", label: "Train a model", note: "Give it examples and watch what it learns." },
];

/** The stagger position of an item, read by nav.css. */
const at = (i: number) => ({ "--i": i }) as CSSProperties;

function Chevron() {
  return (
    <svg className="hd-chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PipIcon() {
  return (
    <span className="hd-link-ico" aria-hidden="true">
      <Pip size={18} />
    </span>
  );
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

/** Routes drawn in v6 from top to bottom (DESIGN.md "v6"). Every other page keeps its v4 body under the v6 header. */
// Every route now wears the v6 system (DESIGN.md v6.3): no ruled paper, the v6 header row.
const isV6 = (path: string) => path.length > 0;

/**
 * The site header (v6): a sticky, full-width 68px bar. As the page scrolls it morphs into a floating
 * capsule (nav.css, driven by --hd-p). Left, the logo; centred on the page, Learn and Practice (each
 * opens the one shared panel), Ask Pip and Progress; right, a quiet About link and the one filled
 * button ("Start lesson 1", or "Continue 2.3" for a returning visitor). "Build my plan" is in the
 * Learn panel. Its height is fixed from the server HTML on, so nothing shifts.
 * Below 1024px the links move into a full-screen menu: a modal dialog, focus kept inside it, Esc closes.
 */
export function Header() {
  const path = usePathname();
  const start = useStartTarget();
  const ob = useOnboarding();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);

  // The desktop panel: which menu is open, and which nav item the highlight pill is following.
  const [menu, setMenu] = useState<MenuKey | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [shown, setShown] = useState<MenuKey | null>(null); // the last one opened, still drawn while the panel fades out
  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const lastMenu = useRef<MenuKey | null>(null);
  const byHover = useRef(false);
  const timer = useRef(0);

  // A route change closes everything.
  const [route, setRoute] = useState(path);
  if (route !== path) {
    setRoute(path);
    setMenu(null);
    setHover(null);
    setOpen(false);
  }

  const inSection = (href: string) => path === href || path.startsWith(`${href}/`);
  const section = inSection("/learn") ? "learn" : ["/practice", "/review", "/train"].some(inSection) ? "practice" : inSection("/ask") ? "ask" : inSection("/dashboard") ? "progress" : null;

  const stay = () => window.clearTimeout(timer.current);
  const show = (key: MenuKey) => {
    stay();
    setShown(key);
    setMenu(key);
  };
  const closeMenu = () => {
    stay();
    setMenu(null);
  };
  const fine = (type: string) => type === "mouse" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const leave = (type: string) => {
    if (!fine(type) || !byHover.current) return;
    stay();
    timer.current = window.setTimeout(() => setMenu(null), 160);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Esc, a press outside, or the window narrowing to the phone layout closes the panel.
  useEffect(() => {
    if (!menu) return;
    const trigger = () => navRef.current?.querySelector<HTMLElement>(`[data-nav="${menu}"]`);
    const inside = (el: EventTarget | null) => el instanceof Node && (navRef.current?.contains(el) || panelRef.current?.contains(el));
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const refocus = inside(document.activeElement) || document.activeElement === document.body;
      setMenu(null);
      if (refocus) trigger()?.focus();
    };
    const onDown = (e: PointerEvent) => !inside(e.target) && setMenu(null);
    const narrow = window.matchMedia("(max-width: 1023px)");
    const onNarrow = () => narrow.matches && setMenu(null);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    narrow.addEventListener("change", onNarrow);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      narrow.removeEventListener("change", onNarrow);
    };
  }, [menu]);

  // The pill slides to the hovered or focused item, else the open menu, else the current section.
  useLayoutEffect(() => {
    const nav = navRef.current;
    const pill = pillRef.current;
    if (!nav || !pill) return;
    const place = () => {
      const key = hover ?? menu ?? section;
      const item = key ? nav.querySelector<HTMLElement>(`[data-nav="${key}"]`) : null;
      if (!item || !item.offsetWidth) {
        pill.removeAttribute("data-on");
        return;
      }
      if (!pill.hasAttribute("data-on")) {
        pill.style.transition = "none"; // appear in place rather than fly in from the edge
        requestAnimationFrame(() => (pill.style.transition = ""));
      }
      pill.style.width = `${item.offsetWidth}px`;
      pill.style.translate = `${item.offsetLeft}px 0`;
      pill.setAttribute("data-on", "");
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(nav);
    return () => watch.disconnect();
  }, [hover, menu, section, path]);

  // One panel: it takes the size of the open menu and sits under its button, gliding between the two.
  useLayoutEffect(() => {
    const was = lastMenu.current;
    lastMenu.current = menu;
    const panel = panelRef.current;
    const header = headerRef.current;
    if (!menu || !panel || !header) return;
    const place = () => {
      const body = panel.querySelector<HTMLElement>(`#hd-panel-${menu}`);
      const trigger = navRef.current?.querySelector<HTMLElement>(`[data-nav="${menu}"]`);
      if (!body || !trigger) return;
      const t = trigger.getBoundingClientRect();
      const centre = t.left + t.width / 2 - header.getBoundingClientRect().left;
      const width = body.offsetWidth + 2;
      const left = Math.round(Math.max(16, Math.min(centre - width / 2, header.clientWidth - width - 16)));
      panel.style.width = `${width}px`;
      panel.style.height = `${body.offsetHeight + 2}px`;
      panel.style.left = `${left}px`;
      panel.style.transformOrigin = `${centre - left}px 0`;
    };
    panel.toggleAttribute("data-glide", was !== null);
    place();
    const watch = new ResizeObserver(place);
    watch.observe(header);
    return () => watch.disconnect();
  }, [menu]);

  // Scroll-linked morph. On every animation frame with a scroll, one CSS variable is written straight
  // to the header (no React re-render); nav.css turns it into the capsule, the links and the logo, so
  // the header keeps its height and the page never reflows:
  //  --hd-p: 0..1, how far the bar has become a capsule over the first 48px of scroll.
  // With reduced motion the same variable only snaps (0 at the top, 1 once the page has moved on):
  // an appearance change, not movement.
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const RAMP = 48;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      const p = still.matches ? (y > 24 ? 1 : 0) : Math.min(1, y / RAMP);
      header.style.setProperty("--hd-p", p.toFixed(3));
      header.toggleAttribute("data-moved", p >= 0.5);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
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
    const wide = window.matchMedia("(min-width: 1024px)");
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
    setMenu(null);
    setOpen(false);
  };
  const current = (href: string) => (path === href ? ("page" as const) : undefined);
  const within = (href: string) => (inSection(href) ? ("page" as const) : undefined);
  const done = () => {
    closeMenu();
    setOpen(false);
  };
  const panelLinks = () => [...(panelRef.current?.querySelectorAll<HTMLElement>(`#hd-panel-${menu} a`) ?? [])];

  // The panel comes after the bar in the page, so Tab is steered: button, its links, then the next item.
  const fromTrigger = (key: MenuKey) => (e: ReactKeyboardEvent) => {
    if (e.key !== "Tab" || e.shiftKey || menu !== key) return;
    e.preventDefault();
    panelLinks()[0]?.focus();
  };
  const fromPanel = (e: ReactKeyboardEvent) => {
    if (e.key !== "Tab" || !menu) return;
    const links = panelLinks();
    const trigger = navRef.current?.querySelector<HTMLElement>(`[data-nav="${menu}"]`);
    if (e.shiftKey && document.activeElement === links[0]) {
      e.preventDefault();
      trigger?.focus();
    } else if (!e.shiftKey && document.activeElement === links[links.length - 1]) {
      e.preventDefault();
      closeMenu();
      (trigger?.nextElementSibling as HTMLElement | null)?.focus();
    }
  };
  // Focus moving somewhere else closes the panel. (No new target: a press, handled above.)
  const onBlur = (e: ReactFocusEvent) => {
    const to = e.relatedTarget;
    if (!to) return;
    if (!navRef.current?.contains(to)) setHover(null);
    if (!navRef.current?.contains(to) && !panelRef.current?.contains(to)) closeMenu();
  };

  const trigger = (key: MenuKey, label: string) => (
    <button
      type="button"
      className="hd-link"
      data-nav={key}
      data-current={section === key || undefined}
      aria-expanded={menu === key}
      aria-controls={`hd-panel-${key}`}
      onClick={() => {
        // A click on a menu the pointer just opened keeps it open; otherwise it toggles.
        if (menu === key && !byHover.current) return closeMenu();
        byHover.current = false;
        show(key);
      }}
      onPointerEnter={(e) => {
        setHover(key);
        if (!fine(e.pointerType)) return;
        if (menu !== key) byHover.current = true;
        show(key);
      }}
      onPointerLeave={(e) => leave(e.pointerType)}
      onFocus={() => {
        setHover(key);
        if (menu && menu !== key) closeMenu();
      }}
      onKeyDown={fromTrigger(key)}
    >
      {label}
      <Chevron />
    </button>
  );

  const item = (key: string, href: string, label: string) => (
    <Link
      href={href}
      className="hd-link"
      data-nav={key}
      aria-current={within(href)}
      onClick={done}
      onPointerEnter={(e) => {
        setHover(key);
        leave(e.pointerType);
      }}
      onFocus={() => {
        setHover(key);
        closeMenu();
      }}
    >
      {key === "ask" && <PipIcon />}
      {label}
    </Link>
  );

  const big = (href: string, label: string, i: number) => (
    <Link href={href} className="hd-m-top hd-rise" style={at(i)} aria-current={current(href)} onClick={done}>
      {href === "/ask" && <PipIcon />}
      {label}
    </Link>
  );
  const small = (href: string, label: string, onClick: () => void = done) => (
    <li>
      <Link href={href} className="hd-m-sub" aria-current={current(href)} onClick={onClick}>
        {label}
      </Link>
    </li>
  );

  return (
    <>
      <header ref={headerRef} className={isV6(path) ? "hd v6-flag" : "hd"}>
        <span className="hd-shell" aria-hidden="true" />
        <div className="w6 hd-row">
          <Link href="/" className="hd-brand" id="nav-logo" aria-label="Neuronaut home" onClick={done}>
            <Wordmark size={30} />
          </Link>
          <nav ref={navRef} aria-label="Main" className="hd-nav" onPointerLeave={() => setHover(null)} onBlur={onBlur}>
            <span ref={pillRef} className="hd-pill" aria-hidden="true" />
            {trigger("learn", "Learn")}
            {trigger("practice", "Practice")}
            {item("ask", "/ask", "Ask Pip")}
            {item("progress", "/dashboard", "Progress")}
          </nav>
          <div className="hd-right">
            <Link href="/about" className="hd-quiet" aria-current={within("/about")} onClick={done}>
              About
            </Link>
            <Link
              href={start.href}
              className="hd-cta"
              data-show={showStart}
              tabIndex={showStart ? undefined : -1}
              aria-hidden={showStart ? undefined : true}
              onClick={done}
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

        <div
          ref={panelRef}
          className="hd-panel"
          data-open={menu !== null}
          onPointerEnter={stay}
          onPointerLeave={(e) => leave(e.pointerType)}
          onKeyDown={fromPanel}
          onBlur={onBlur}
        >
          <div className="hd-panel-clip">
            <div id="hd-panel-learn" className="hd-panel-body hd-panel-learn" data-active={shown === "learn"}>
              <ul>
                {units.map((u, i) => (
                  <li key={u.id} className="hd-item" style={at(i)}>
                    <Link href={`/learn/${u.id}`} className="hd-row-link hd-unit" aria-current={current(`/learn/${u.id}`)} onClick={done}>
                      <span className="hd-unit-art">{shown && hasArt(u.lessons[0].id) && <LessonArt name={u.lessons[0].id} sizes="96px" decorative />}</span>
                      <span>
                        <span className="hd-row-title">{u.title}</span>
                        <span className="hd-row-note">
                          Unit {u.n}, {u.lessons.length} lessons
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="hd-panel-foot hd-item" style={at(units.length)}>
                <Link href="/learn" className="hd-foot-link" aria-current={current("/learn")} onClick={done}>
                  The whole course
                </Link>
                <Link href="/start" className="hd-foot-link" onClick={toPlan}>
                  Build my plan
                </Link>
              </div>
            </div>
            <div id="hd-panel-practice" className="hd-panel-body hd-panel-practice" data-active={shown === "practice"}>
              <ul>
                {PRACTICE.map((p, i) => (
                  <li key={p.href} className="hd-item" style={at(i)}>
                    <Link href={p.href} className="hd-row-link" aria-current={current(p.href)} onClick={done}>
                      <span className="hd-row-title">{p.label}</span>
                      <span className="hd-row-note">{p.note}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </header>

      {open && (
        <div ref={sheetRef} id="menu-sheet" className="hd-sheet" role="dialog" aria-modal="true" aria-label="Menu">
          <nav aria-label="Menu" className="hd-m-scroll">
            <ul className="w6 hd-m-list">
              <li>
                {big("/learn", "Learn", 0)}
                <ul className="hd-m-group hd-rise" style={at(1)}>
                  {units.map((u) => (
                    <li key={u.id}>
                      <Link href={`/learn/${u.id}`} className="hd-m-sub" aria-current={current(`/learn/${u.id}`)} onClick={done}>
                        {u.title}
                      </Link>
                    </li>
                  ))}
                  {small("/start", "Build my plan", toPlan)}
                </ul>
              </li>
              <li>
                {big("/practice", "Practice", 2)}
                <ul className="hd-m-group hd-m-pair hd-rise" style={at(3)}>
                  {PRACTICE.slice(1).map((p) => (
                    <li key={p.href}>
                      <Link href={p.href} className="hd-m-sub" aria-current={current(p.href)} onClick={done}>
                        {p.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
              <li>{big("/ask", "Ask Pip", 4)}</li>
              <li>{big("/dashboard", "Progress", 5)}</li>
              <li>{big("/about", "About", 6)}</li>
            </ul>
          </nav>
          <div className="w6 hd-sheet-foot">
            {showStart && (
              <Link href={start.href} className="hd-cta hd-sheet-cta" onClick={done}>
                {start.label}
              </Link>
            )}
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
