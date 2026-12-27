"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useInView } from "./in-view";

export type HowTab = { id: string; label: string; title: string; desc: ReactNode; panel: ReactNode };

/**
 * Vertical tabs (WAI-ARIA tabs pattern, automatic activation): Up/Down (and Left/Right) move and
 * select, Home/End jump, Tab goes from the selected tab into its panel. Each tab carries its label,
 * its title and, when selected, its description (all of it is the tab's accessible name, so what is
 * read out matches what is on screen). Every panel is in the server HTML; the ones not selected are
 * `hidden`, and a <noscript> rule on the page shows them all.
 */
export function HowTabs({ tabs, label }: { tabs: HowTab[]; label: string }) {
  const [active, setActive] = useState(0);
  const [dir, setDir] = useState<"up" | "down">();
  const root = useInView<HTMLDivElement>();
  const bar = useRef<HTMLSpanElement>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (i: number) => {
    const n = (i + tabs.length) % tabs.length;
    go(n);
    refs.current[n]?.focus();
  };
  const go = (n: number) => {
    if (n !== active) setDir(n > active ? "down" : "up");
    setActive(n);
  };

  // One marker slides to the selected tab, following it while its description opens.
  useEffect(() => {
    const tab = refs.current[active];
    if (!tab) return;
    const place = () => {
      if (!bar.current) return;
      bar.current.style.transform = `translateY(${tab.offsetTop}px) scaleY(${tab.offsetHeight / 100})`;
      tab.parentElement!.dataset.marked = "";
    };
    const ro = new ResizeObserver(place);
    refs.current.forEach((t) => t && ro.observe(t));
    place();
    return () => ro.disconnect();
  }, [active]);
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") select(active + 1);
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") select(active - 1);
    else if (e.key === "Home") select(0);
    else if (e.key === "End") select(tabs.length - 1);
    else return;
    e.preventDefault();
  };

  return (
    <div className="h6-how-grid" ref={root}>
      <div className="h6-tabs" role="tablist" aria-label={label} aria-orientation="vertical">
        <span ref={bar} className="h6-tab-mark" role="presentation" />
        {tabs.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`h6-tab-${t.id}`}
            className="h6-tab"
            aria-selected={i === active}
            aria-controls={`h6-panel-${t.id}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => go(i)}
            onKeyDown={onKey}
          >
            <span id={`h6-tab-${t.id}-l`} className="t6-small h6-tab-l">
              {t.label}
            </span>
            <span className="t6-h3 h6-tab-t">
              {t.title}
            </span>
            <span className="h6-tab-d">
              <span>{t.desc}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="h6-panels" data-dir={dir}>
        {tabs.map((t, i) => (
          <div key={t.id} role="tabpanel" id={`h6-panel-${t.id}`} className="h6-panel" aria-labelledby={`h6-tab-${t.id}-l`} tabIndex={0} hidden={i !== active}>
            {t.panel}
          </div>
        ))}
      </div>
    </div>
  );
}
