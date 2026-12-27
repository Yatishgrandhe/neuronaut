"use client";

import { useEffect, useRef, useState } from "react";

const entries = () => document.querySelectorAll<HTMLDetailsElement>("details.log-more");

/** Opens or closes every work-log entry at once, and opens them all while the page is printed. */
export function LogControls() {
  const [open, setOpen] = useState(false);
  const closed = useRef<HTMLDetailsElement[]>([]);

  useEffect(() => {
    const before = () => {
      closed.current = [...entries()].filter((d) => !d.open);
      closed.current.forEach((d) => (d.open = true));
    };
    const after = () => {
      closed.current.forEach((d) => (d.open = false));
      closed.current = [];
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);

  return (
    <button
      type="button"
      className="btn btn-ghost log-all"
      onClick={() => {
        entries().forEach((d) => (d.open = !open));
        setOpen(!open);
      }}
    >
      {open ? "Close every entry" : "Open every entry"}
    </button>
  );
}
