"use client";

import { useState } from "react";
import { useInView } from "./in-view";

export type HonorRow = { fine: string; not: string; why: string };

const Check = () => (
  <svg className="hc7-ico" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d="M4 10.5l4 4 8-9" pathLength={1} />
  </svg>
);

const Cross = () => (
  <svg className="hc7-ico" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d="M5 5l10 10M15 5L5 15" />
  </svg>
);

/**
 * Accordion-style list of Fine / Not fine pairs. Hovering or focusing a row previews its reason;
 * clicking pins it (click the pinned row again to unpin). Initial state is deterministic, so this
 * renders the same on the server and in the first client pass.
 */
export function HonorRows({ rows }: { rows: HonorRow[] }) {
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [focusIn, setFocusIn] = useState(false);

  const onClick = (i: number) => {
    if (pinned && active === i) {
      setPinned(false);
      return;
    }
    setActive(i);
    setPinned(true);
  };

  const spotOn = hovering || focusIn;
  const list = useInView<HTMLOListElement>(".hc7-row");

  return (
    <ol
      ref={list}
      className="hc7-rows"
      data-spot={spotOn ? "on" : "off"}
      onPointerEnter={() => setHovering(true)}
      onPointerLeave={() => setHovering(false)}
      onFocus={() => setFocusIn(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusIn(false);
      }}
    >
      {rows.map((r, i) => (
        <li key={r.fine} className="hc7-row" data-on={i === active}>
          <button
            type="button"
            className="hc7-btn"
            aria-expanded={i === active}
            aria-controls={`hc7-why-${i}`}
            onClick={() => onClick(i)}
            // Only when the pointer itself moves: rows that scroll past a resting pointer must not open,
            // because their height would push the page around in the middle of a scroll.
            onPointerMove={(e) => {
              if (!pinned && (e.movementX || e.movementY)) setActive(i);
            }}
            onFocus={() => setActive(i)}
          >
            <span className="hc7-n num" aria-hidden="true">
              {i + 1}
            </span>
            <span className="hc7-pair">
              <span className="hc7-fine">
                <Check /> <span className="visually-hidden">Fine: </span>
                {r.fine}
              </span>
              <span className="hc7-not">
                <Cross /> <span className="visually-hidden">Not fine: </span>
                <span className="hc7-strike">
                  <s>{r.not}</s>
                  {/* The line itself: a clear copy of the words, uncovered left to right. */}
                  <span className="hc7-line" aria-hidden="true">
                    {r.not}
                  </span>
                </span>
              </span>
            </span>
          </button>
          <p id={`hc7-why-${i}`} className="hc7-why" hidden={i !== active}>
            <span className="hc7-why-who">Pip:</span> {r.why}
          </p>
        </li>
      ))}
    </ol>
  );
}
