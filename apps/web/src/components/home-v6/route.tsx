"use client";

import { useEffect, useState } from "react";
import { units } from "../home-sky/content";
import "./route.css";

/**
 * Wide screens only: a thin copper line down the side with a stop for each unit, to show where you are.
 * It is there from the first unit to the end of the third, and the stops are ordinary in-page links.
 */
export function Route() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      frame = 0;
      const mid = innerHeight / 2;
      const end = document.getElementById("home-how")?.getBoundingClientRect().top ?? 0;
      let now = 0;
      for (const u of units) if ((document.getElementById(`home-unit-${u.n}`)?.getBoundingClientRect().top ?? Infinity) < mid) now = u.n;
      setAt(end < mid ? 0 : now);
    };
    const wake = () => {
      frame ||= requestAnimationFrame(draw);
    };
    wake();
    addEventListener("scroll", wake, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", wake);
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
