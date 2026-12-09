"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Step = { title: string; body: string };

/**
 * "How a lesson works" as a scroll story: one lesson screen stays pinned while the three steps
 * scroll past it, and the screen switches to the step in the middle of the viewport.
 * Without JS (or before hydration) the screen shows step 1 and the text reads top to bottom.
 * Below 900px the pinned screen is hidden and each step carries its own copy of its screen.
 */
export function HowNarrative({ steps, screens }: { steps: Step[]; screens: ReactNode[] }) {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const items = Array.from(list.current?.children ?? []) as HTMLElement[];
    if (!items.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="hn" data-active={active}>
      <div className="hn-pin" aria-hidden="true">
        <div className="hn-device">
          {screens.map((s, i) => (
            <div key={i} className="hn-screen" data-on={i === active ? "" : undefined}>
              {s}
            </div>
          ))}
        </div>
        <div className="hn-dots">
          {steps.map((_, i) => (
            <i key={i} data-on={i === active ? "" : undefined} />
          ))}
        </div>
      </div>
      <ol ref={list} className="hn-steps">
        {steps.map((s, i) => (
          <li key={s.title} className="hn-step" data-i={i} data-on={i === active ? "" : undefined}>
            <span className="hn-n" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="hn-title">{s.title}</h3>
            <p className="hn-body">{s.body}</p>
            <div className="hn-inline" aria-hidden="true">
              {screens[i]}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
