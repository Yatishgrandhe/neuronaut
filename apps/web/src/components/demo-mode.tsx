"use client";

import { useCallback, useEffect, useState } from "react";
import { createProgress, parseProgress, sampleProgress } from "@neuronaut/core";
import { useProgress } from "./progress";

/* Demo mode: swaps in sample progress (six days of lessons run through the real engine) so a
   visitor or a judge can see a streak, a level, badges and an open map in one click, and swaps the
   visitor's own progress back when it is turned off. Their own progress waits in BACKUP meanwhile. */
const FLAG = "neuronaut.sample";
const BACKUP = "neuronaut.sample.backup";
const EVENT = "neuronaut-demo";

const readFlag = () => {
  try {
    return localStorage.getItem(FLAG) === "1";
  } catch {
    return false;
  }
};

export function useDemoMode() {
  const { state, setState } = useProgress();
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(readFlag());
    const id = requestAnimationFrame(sync);
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const enable = useCallback(() => {
    try {
      if (!readFlag()) localStorage.setItem(BACKUP, JSON.stringify(state));
      localStorage.setItem(FLAG, "1");
    } catch {
      /* storage blocked: the sample still shows for this visit */
    }
    setState(sampleProgress());
    window.dispatchEvent(new Event(EVENT));
  }, [state, setState]);

  const disable = useCallback(() => {
    let restored = createProgress();
    try {
      const raw = localStorage.getItem(BACKUP);
      if (raw) restored = parseProgress(JSON.parse(raw));
      localStorage.removeItem(BACKUP);
      localStorage.removeItem(FLAG);
    } catch {
      /* fall back to a fresh start */
    }
    setState(restored);
    window.dispatchEvent(new Event(EVENT));
  }, [setState]);

  return { on, enable, disable };
}

/** The footer switch: "Preview an active student", and back. */
export function DemoToggle() {
  const { on, enable, disable } = useDemoMode();
  return (
    <button type="button" className="ft-demo" aria-pressed={on} onClick={on ? disable : enable}>
      <span className="ft-demo-dot" aria-hidden="true" />
      {on ? "Previewing sample progress · Restore mine" : "Preview an active student"}
    </button>
  );
}
