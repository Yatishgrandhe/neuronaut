"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { whenReady } from "@/lib/boot";
import { lessonIndex } from "../home-sky/content";
import type { HeroLight, Reading, Shape } from "./hero-light";

/**
 * The hero's instrument (DESIGN.md v11). Draw with light anywhere in the room and a real, very small network
 * guesses while the pen moves. It knows three shapes. Then draw something else: it is just as sure, and wrong.
 * It runs on this device; nothing is sent or kept. The buttons draw for anyone who can't or doesn't want to.
 */

const NAMES = ["circle", "triangle", "square"];
const SHAPES: { shape: Shape; label: string }[] = [
  { shape: "circle", label: "Circle" },
  { shape: "triangle", label: "Triangle" },
  { shape: "star", label: "Star" },
  { shape: "heart", label: "Heart" },
];
const LESSON = "f4-limits";
const percent = (v: number) => (v >= 0.995 ? "over 99%" : v < 0.005 ? "under 1%" : `${Math.round(v * 100)}%`);

/** 0: nobody has drawn yet. 1: one drawing read. 2: more, or a shape it never learned. */
type Turn = 0 | 1 | 2;

export function LightDraw() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const light = useRef<HeroLight | null>(null);
  const pen = useRef<number | null>(null);
  const seed = useRef(3);
  /** Who made the drawing being read: the opening turn, the visitor, or a button. */
  const by = useRef<"opening" | "hand" | Shape>("opening");
  const [read, setRead] = useState<Reading | null>(null);
  const [turn, setTurn] = useState<Turn>(0);
  /** The shape a button drew that the network never learned. */
  const [odd, setOdd] = useState<Shape | null>(null);
  const [said, setSaid] = useState("");

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false;
    let timer: ReturnType<typeof setTimeout>;
    const quiet = matchMedia("(prefers-reduced-motion: reduce)");
    const cancel = whenReady(() => {
      void import("./hero-light").then(({ HeroLight }) => {
        if (gone) return;
        light.current = new HeroLight(el, quiet.matches, (r) => {
          setRead(r);
          if (!r.done) return;
          const who = by.current;
          if (who === "opening") return;
          setSaid(`The network says ${NAMES[r.shares.indexOf(Math.max(...r.shares))]}, ${percent(Math.max(...r.shares))} sure.`);
          setOdd(who === "star" || who === "heart" ? who : null);
          setTurn((t) => (t >= 1 || who === "star" || who === "heart" ? 2 : 1));
        });
        // One opening turn, so the room is never empty and shows what it is for. Then it waits.
        timer = setTimeout(() => { if (by.current === "opening" && pen.current === null) light.current?.show("circle", 3); }, 500);
      }, () => {});
    });
    const lean = (e: PointerEvent) => { if (e.pointerType === "mouse") light.current?.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); };
    addEventListener("pointermove", lean, { passive: true });
    return () => {
      gone = true;
      cancel();
      clearTimeout(timer);
      removeEventListener("pointermove", lean);
      light.current?.destroy();
      light.current = null;
    };
  }, []);

  const at = (e: { clientX: number; clientY: number }): [number, number] => {
    const b = canvas.current!.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  const lift = (e: React.PointerEvent) => {
    if (pen.current !== e.pointerId) return;
    pen.current = null;
    light.current?.up();
  };
  const best = read ? read.shares.indexOf(Math.max(...read.shares)) : -1;
  const lesson = lessonIndex[LESSON];

  return (
    <div className="lt">
      <canvas
        ref={canvas}
        className="lt-room"
        aria-hidden="true"
        onPointerDown={(e) => {
          if (pen.current !== null || e.button !== 0 || !light.current) return;
          pen.current = e.pointerId;
          by.current = "hand";
          e.currentTarget.setPointerCapture(e.pointerId);
          light.current.down(...at(e));
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" && pen.current !== e.pointerId) return;
          const moves = pen.current === e.pointerId ? (e.nativeEvent.getCoalescedEvents?.() ?? []) : [];
          for (const m of moves.length ? moves : [e.nativeEvent]) light.current?.move(...at(m));
        }}
        onPointerUp={lift}
        onPointerCancel={lift}
        onPointerLeave={() => light.current?.leave()}
      />

      <ul className="lt-says" aria-label="The three shapes the network knows">
        {NAMES.map((n, i) => (
          <li key={n} data-on={i === best || undefined}>
            <span className="lt-name">{n}</span>
            {/* A new element for each value: the text is centred, and a changing width would count as a layout shift. */}
            <span key={read ? percent(read.shares[i]) : "none"} className="lt-p num">{read ? percent(read.shares[i]) : "\u2013"}</span>
          </li>
        ))}
      </ul>
      <p className="visually-hidden" aria-live="polite">{said}</p>

      <div className="lt-ask">
        {turn === 0 ? (
          <p>
            <strong>Draw a circle, a triangle or a square in the dark.</strong> A real neural network guesses as you go.
          </p>
        ) : turn === 1 ? (
          <p>
            <strong>Now draw something it has never seen.</strong> A star, a heart, your initial.
          </p>
        ) : (
          <p>
            <strong>{odd && best >= 0 ? `That was a ${odd}. It says ${NAMES[best]}.` : "It can\u2019t say \u201cI don\u2019t know.\u201d"}</strong>{" "}
            It learned three shapes, so it always picks one.{" "}
            <Link href={`/lesson/${LESSON}`}>
              Why AI does this: lesson {lesson.n}
            </Link>
          </p>
        )}
      </div>

      <div className="lt-do" role="group" aria-label="Have a shape drawn for you">
        <span aria-hidden="true">Or have it drawn:</span>
        {SHAPES.map(({ shape, label }) => (
          <button
            key={shape}
            type="button"
            onClick={() => {
              by.current = shape;
              light.current?.show(shape, seed.current++);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="lt-note">
        Runs on your device. Drawings are not sent or saved. <Link href="/sources#src-assets">Picture credits</Link>
      </p>
    </div>
  );
}
