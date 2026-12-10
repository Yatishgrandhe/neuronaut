"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type HowTab = { id: string; label: string; panel: ReactNode };

/**
 * A segmented toggle over one demo panel (WAI-ARIA tabs, automatic activation): Left/Right move
 * and select, Home/End jump, Tab goes from the selected tab into its panel. Every panel is in the
 * server HTML; the ones not selected are `hidden`, and a <noscript> rule on the page shows them all.
 */
export function HowTabs({ tabs, label }: { tabs: HowTab[]; label: string }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (i: number) => {
    const n = (i + tabs.length) % tabs.length;
    setActive(n);
    refs.current[n]?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") select(active + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") select(active - 1);
    else if (e.key === "Home") select(0);
    else if (e.key === "End") select(tabs.length - 1);
    else return;
    e.preventDefault();
  };

  return (
    <>
      <div className="h5-tabs" role="tablist" aria-label={label} style={{ "--tab": active, "--tabs": tabs.length } as React.CSSProperties}>
        <span className="h5-tab-thumb" aria-hidden="true" />
        {tabs.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`h5-tab-${t.id}`}
            className="h5-tab"
            aria-selected={i === active}
            aria-controls={`h5-panel-${t.id}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={onKey}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.id} role="tabpanel" id={`h5-panel-${t.id}`} className="h5-panel" aria-labelledby={`h5-tab-${t.id}`} tabIndex={0} hidden={i !== active}>
          {t.panel}
        </div>
      ))}
    </>
  );
}
