"use client";

import { useState, type ReactNode } from "react";

export type QA = { q: string; a: ReactNode };

/**
 * The FAQ accordion: each question is a real button in a heading, with aria-expanded and
 * aria-controls; its answer is a labelled region. Any number can be open. The first starts open.
 * Without JavaScript a <noscript> rule on the page shows every answer.
 */
export function Accordion({ items }: { items: QA[] }) {
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set([0]));
  const toggle = (i: number) =>
    setOpen((s) => {
      const n = new Set(s);
      if (!n.delete(i)) n.add(i);
      return n;
    });

  return (
    <div className="h6-acc">
      {items.map((it, i) => {
        const isOpen = open.has(i);
        return (
          <div key={it.q} className="h6-acc-item">
            <h3 className="h6-acc-h">
              <button type="button" id={`h6-acc-b${i}`} className="h6-acc-btn" aria-expanded={isOpen} aria-controls={`h6-acc-p${i}`} onClick={() => toggle(i)}>
                <span>{it.q}</span>
                <svg className="h6-acc-ico" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                  <path d="M4 10h12" />
                  <path className="h6-acc-v" d="M10 4v12" />
                </svg>
              </button>
            </h3>
            <div id={`h6-acc-p${i}`} className="h6-acc-panel" role="region" aria-labelledby={`h6-acc-b${i}`} hidden={!isOpen}>
              {it.a}
            </div>
          </div>
        );
      })}
    </div>
  );
}
