"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { whenReady } from "@/lib/boot";
import { lessonIndex } from "../home-sky/content";
import type { HeroLight, Reading, Shape } from "./hero-light";

/**
 * The hero's instrument (DESIGN.md v13). Draw with light on the picture and a real, very small network reads it as the
 * pen moves: along the picture's bottom edge, and in the twelve answers under it. Press an answer to watch a real person's drawing of that
 * shape. It runs on this device; nothing is sent or kept. Without JavaScript the instrument is hidden (home.css).
 */

/* The same twelve, in the order of src/lib/hero-net.ts. Repeated here so the model stays out of the client bundle. */
const NAMES: readonly Exclude<Shape, "heart">[] = [
  "circle", "triangle", "square", "star", "moon", "cloud", "lightning", "house", "smiley face", "fish", "umbrella", "flower",
];
const LESSON = "f4-limits";
/** At or above this share the network is "sure"; below it, it says so. */
const SURE = 0.6;

const percent = (v: number) => (v >= 0.995 ? "over 99%" : v < 0.005 ? "under 1%" : `${Math.round(v * 100)}%`);
/** The same, short enough for a row. */
const short = (v: number) => (v >= 0.995 ? ">99%" : v < 0.005 ? "<1%" : `${Math.round(v * 100)}%`);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const article = (name: string) => (/^[aeiou]/.test(name) ? "an" : "a");

/** 0: nobody has drawn by hand or pressed a row. 1: they have. 2: the last drawing was the heart. */
type Turn = 0 | 1 | 2;
/** Who made the drawing being read: the opening turn, the visitor, or a shape the network is shown. */
type Maker = "opening" | "hand" | Shape;

export function LightDraw({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  const net = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const light = useRef<HeroLight | null>(null);
  const pen = useRef<number | null>(null);
  const seed = useRef(3);
  const by = useRef<Maker>("opening");
  const [read, setRead] = useState<Reading | null>(null);
  const [ink, setInk] = useState(false);
  const [turn, setTurn] = useState<Turn>(0);
  const [said, setSaid] = useState("");

  useEffect(() => {
    const el = canvas.current;
    if (!el || !pad.current || !net.current) return;
    let gone = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const quiet = matchMedia("(prefers-reduced-motion: reduce)");
    const cancel = whenReady(() => {
      void import("./hero-light").then(({ HeroLight }) => {
        if (gone) return;
        const parts = {
          pad: pad.current!,
          net: net.current!,
          rows: rows.current.filter((r): r is HTMLButtonElement => r !== null),
        };
        light.current = new HeroLight(el, parts, quiet.matches, (r) => {
          setRead(r);
          if (!r) setInk(false);
          if (!r || !r.done || by.current === "opening") return;
          const top = Math.max(...r.shares);
          const i = r.shares.indexOf(top);
          setSaid(
            top >= SURE
              ? `The network says ${NAMES[i]}, ${percent(top)} sure.`
              : `The network is not sure. Maybe ${article(NAMES[i])} ${NAMES[i]}, ${percent(top)}.`,
          );
          setTurn(by.current === "heart" ? 2 : 1);
        });
        // One opening turn, so the room is never empty and shows what it is for. Then it waits for the visitor.
        timer = setTimeout(() => {
          if (by.current === "opening" && pen.current === null) {
            light.current?.show("star", 3);
            setInk(true);
          }
        }, 500);
      }, () => {});
    });
    return () => {
      gone = true;
      cancel();
      clearTimeout(timer);
      light.current?.destroy();
      light.current = null;
    };
  }, []);

  const at = (e: { clientX: number; clientY: number }): [number, number] => {
    const b = canvas.current!.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  const lift = (e: PointerEvent) => {
    if (pen.current !== e.pointerId) return;
    pen.current = null;
    light.current?.up();
  };
  const draw = (shape: Shape) => {
    by.current = shape;
    light.current?.show(shape, seed.current++);
    setInk(true);
  };

  const best = read ? read.shares.indexOf(Math.max(...read.shares)) : -1;
  const top = read && best >= 0 ? read.shares[best] : 0;
  const sure = top >= SURE;
  const shown = (i: number) => (read ? short(read.shares[i]) : "\u2013");
  /** The answer line changes as a whole; keyed so the new text is a new element, inside a height that is reserved. */
  const answerKey = read ? `${best}-${top.toFixed(3)}` : "none";
  const lesson = lessonIndex[LESSON];

  return (
    <div className="lt">
      <canvas ref={canvas} className="lt-canvas" aria-hidden="true" />

      <div
        className="lt-pad"
        ref={pad}
        onPointerDown={(e) => {
          if (pen.current !== null || e.button !== 0 || !light.current || (e.target as Element).closest("button")) return;
          pen.current = e.pointerId;
          by.current = "hand";
          e.currentTarget.setPointerCapture(e.pointerId);
          light.current.down(...at(e));
          setInk(true);
        }}
        onPointerMove={(e) => {
          if (pen.current !== e.pointerId) return;
          const moves = e.nativeEvent.getCoalescedEvents?.() ?? [];
          for (const m of moves.length ? moves : [e.nativeEvent]) light.current?.move(...at(m));
        }}
        onPointerUp={lift}
        onPointerCancel={lift}
        onPointerLeave={() => {
          if (pen.current === null) light.current?.leave();
        }}
      >
        {children}
        <div className="lt-net" ref={net} aria-hidden="true" />
        {!ink && <p className="lt-hint">Draw here</p>}
        {ink && (
          <button
            type="button"
            className="lt-clear"
            onClick={() => {
              light.current?.clear();
            }}
          >
            Clear
          </button>
        )}
      </div>

      <ul className="lt-list" aria-label="Shapes the network knows. Choose one to have it drawn.">
        {NAMES.map((name, i) => (
          <li key={name}>
            <button
              type="button"
              ref={(el) => {
                rows.current[i] = el;
              }}
              data-on={i === best || undefined}
              onClick={() => draw(name)}
            >
              <span className="lt-name">{name === "smiley face" ? "Smiley" : cap(name)}</span>
              <span className="lt-bar">
                <i style={{ transform: `scaleX(${read ? read.shares[i] : 0})` }} />
              </span>
              <span key={shown(i)} className="lt-p num">
                {shown(i)}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="lt-answer">
        <p className="lt-say">
          {!read ? (
            <span>Draw one of these twelve.</span>
          ) : sure ? (
            <span key={answerKey}>
              {cap(NAMES[best])} <span className="lt-pct">{percent(top)} sure</span>
            </span>
          ) : (
            <span key={answerKey}>
              Not sure. Maybe {article(NAMES[best])} {NAMES[best]}. <span className="lt-pct">{percent(top)}</span>
            </span>
          )}
        </p>
        <p className="lt-help" key={`${turn}${!read}`}>
          {turn === 0 ? (
            <>
              <strong>{read ? "Your turn: draw on the picture." : "A real neural network guesses while you draw."}</strong> Or pick a shape and it is drawn for you.
            </>
          ) : turn === 1 ? (
            <>
              It learned these twelve from real people&rsquo;s drawings.{" "}
              <button type="button" className="lt-try" onClick={() => draw("heart")}>
                Try a heart, which it never learned
              </button>
            </>
          ) : (
            <>
              That was a heart. It never learned hearts, so it picked the closest shape it knows.{" "}
              <Link href={`/lesson/${LESSON}`}>Why AI does this: lesson {lesson.n}</Link>
            </>
          )}
        </p>
      </div>
      <p className="visually-hidden" aria-live="polite">
        {said}
      </p>

      <p className="lt-note">
        Runs on your device. Drawings are not sent or saved. <Link href="/sources#src-assets">Picture credits</Link>
      </p>
    </div>
  );
}
