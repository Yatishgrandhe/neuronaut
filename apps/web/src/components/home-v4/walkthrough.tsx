"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

export type WalkStep = { title: string; body: string; frame: ReactNode };

/**
 * "How a lesson works" as a walkthrough. On a wide screen with motion allowed, the three text
 * blocks scroll past one sticky lesson frame, and the frame shows the state for the block nearest
 * the middle of the viewport. On phones, and under reduced motion at any size, nothing is sticky
 * and nothing swaps: each block is followed by its own frame (CSS decides; see home.css).
 * Without JavaScript the sticky frame stays on the first state and the text reads top to bottom.
 */
export function Walkthrough({ steps }: { steps: WalkStep[] }) {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);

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

  const stuck = (
    <p className="wk-stuck">
      <Link href="/ask">Stuck? Ask Pip</Link>
    </p>
  );

  return (
    <div className="wk">
      <div ref={list} className="wk-steps">
        {steps.map((s, i) => (
          <article key={s.title} className="wk-step" data-i={i}>
            <h3 className="wk-title">{s.title}</h3>
            <p className="wk-body">{s.body}</p>
            {/* Phone / reduced-motion copy of this step's frame. */}
            <div className="sheet wk-frame wk-inline">{s.frame}</div>
            {i === steps.length - 1 ? <div className="wk-inline">{stuck}</div> : null}
          </article>
        ))}
      </div>
      <div className="wk-pin">
        {/* The sticky frame repeats what the text says, so it is hidden from assistive tech. */}
        <div className="sheet wk-frame wk-stack" aria-hidden="true">
          {steps.map((s, i) => (
            <div key={s.title} className="wk-state" data-on={i === active ? "" : undefined}>
              {s.frame}
            </div>
          ))}
        </div>
        {stuck}
      </div>
    </div>
  );
}
