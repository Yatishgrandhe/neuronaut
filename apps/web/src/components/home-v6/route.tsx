"use client";

import { useEffect, useState } from "react";
import { onScrollFrame, track } from "@/lib/scroll-clock";
import { units } from "../home-sky/content";
import "./route.css";

/**
 * Wide screens only: a thin copper line down the side with a stop for each unit, to show where you are.
 * It is there from the first unit to the end of the third, and the stops are ordinary in-page links.
 */
export function Route() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const find = (id: string) => {
      const el = document.getElementById(id);
      return el ? track(el) : null;
    };
    const stops = units.map((u) => ({ n: u.n, spot: find(`home-unit-${u.n}`) }));
    const after = find("home-how");
    const stop = onScrollFrame({
      write({ y, vh }) {
        const mid = y + vh / 2;
        let now = 0;
        for (const u of stops) if (u.spot && u.spot.box.top < mid) now = u.n;
        setAt(after && after.box.top < mid ? 0 : now);
      },
    });
    return () => {
      stop();
      for (const u of stops) u.spot?.release();
      after?.release();
    };
  }, []);

  return (
    <nav className="rt" aria-label="Units on this page" data-on={at ? "" : undefined}>
      <ol>
        {units.map((u) => (
          <li key={u.id} data-past={u.n < at ? "" : undefined}>
            <a href={`#home-unit-${u.n}`} aria-current={u.n === at ? "step" : undefined}>
              <span>
                Unit {u.n}
                <span className="visually-hidden">: {u.title}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
