"use client";

import { useEffect, useRef } from "react";
import { PEN_WIDTH, type Drawing, type Point } from "@neuronaut/core";

const PX = 560;
const MAX_POINTS = 1500;

/** A square of paper to draw on. The page does not scroll while a finger is on it (touch-action in train.css). */
export function DrawPad({
  value,
  onChange,
  label,
  hint,
}: {
  value: Drawing;
  /** `done` is true when the pen lifts. */
  onChange: (d: Drawing, done: boolean) => void;
  label: string;
  hint: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<Drawing>(value);
  const pen = useRef<number | null>(null);

  useEffect(() => {
    live.current = value;
    const c = canvas.current?.getContext("2d");
    if (!c) return;
    c.clearRect(0, 0, PX, PX);
    c.lineWidth = PEN_WIDTH * PX;
    c.lineCap = c.lineJoin = "round";
    c.strokeStyle = "#14171c";
    for (const s of value) {
      if (!s.length) continue;
      c.beginPath();
      c.moveTo(s[0][0] * PX, s[0][1] * PX);
      for (const [x, y] of s) c.lineTo(x * PX, y * PX);
      c.stroke();
    }
  }, [value]);

  // Give the pixels back as soon as the pad goes away.
  useEffect(() => {
    const c = canvas.current;
    if (c) c.width = c.height = PX;
    return () => { if (c) c.width = c.height = 0; };
  }, []);

  const at = (e: { clientX: number; clientY: number }): Point => {
    const b = canvas.current!.getBoundingClientRect();
    const unit = (v: number) => Math.min(1, Math.max(0, v));
    return [unit((e.clientX - b.left) / b.width), unit((e.clientY - b.top) / b.height)];
  };
  const lift = (e: React.PointerEvent) => {
    if (pen.current !== e.pointerId) return;
    pen.current = null;
    onChange(live.current, true);
  };

  return (
    <div className="tr-pad" data-empty={value.length === 0 || undefined}>
      <canvas
        ref={canvas}
        width={PX}
        height={PX}
        role="img"
        aria-label={label}
        onPointerDown={(e) => {
          if (pen.current !== null || e.button !== 0) return;
          pen.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          live.current = [...live.current, [at(e)]];
          onChange(live.current, false);
        }}
        onPointerMove={(e) => {
          if (pen.current !== e.pointerId) return;
          const before = live.current.slice(0, -1);
          const stroke = [...(live.current.at(-1) ?? [])];
          let room = MAX_POINTS - live.current.reduce((n, s) => n + s.length, 0);
          const moves = e.nativeEvent.getCoalescedEvents?.() ?? [];
          for (const m of moves.length ? moves : [e.nativeEvent]) {
            const p = at(m);
            const last = stroke.at(-1);
            if (room > 0 && (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.008)) { stroke.push(p); room--; }
          }
          live.current = [...before, stroke];
          onChange(live.current, false);
        }}
        onPointerUp={lift}
        onPointerCancel={lift}
      />
      <p className="tr-pad-hint" aria-hidden="true">{hint}</p>
    </div>
  );
}

/** A drawing in small. Coordinates are rounded so the server and the browser write the same path. */
export function Mark({ d }: { d: Drawing }) {
  const path = d.map((s) => s.map(([x, y], i) => `${i ? "L" : "M"}${(x * 100).toFixed(1)} ${(y * 100).toFixed(1)}`).join("") + (s.length === 1 ? "h.1" : "")).join("");
  return (
    <svg className="tr-mark" viewBox="0 0 100 100" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth={PEN_WIDTH * 100} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
