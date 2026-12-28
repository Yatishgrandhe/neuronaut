"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import type { SceneName } from "@/lib/scenes";
import { Scene } from "../scene";
import "./stage.css";

/** Where a picture's blank surface is (1920 by 1080 photo pixels, clockwise from top left), and what it grows into. */
export type Portal = {
  quad: readonly (readonly [number, number])[];
  /** The surface's own colour in the photo; it ends as the paper of the section that follows. */
  colour: string;
  /** A still of the photo that the camera flies into. Without it the surface grows over the scene. */
  still?: SceneName;
  /** The point (percent) and scale the scene's camera has reached by then, to line the surface up. */
  at?: { x: number; y: number; scale: number };
};

export type StageProps = {
  n: 1 | 2 | 3;
  id: string;
  lines: readonly string[];
  about: string;
  href: string;
  lessons: readonly { id: string; n: string; title: string }[];
  from: SceneName;
  to: SceneName;
  portal?: Portal;
};

const PAPER = [238, 241, 246]; // --v6-sand
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (v: number) => v * v * (3 - 2 * v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Each unit's beats along its pinned scroll (0 to 1): when the camera travels, when the words leave, and,
 * with a portal, when the still takes over, when the camera flies in and when the surface opens.
 */
const BEATS = {
  1: { travel: [0.04, 0.72], leave: [0.3, 0.42], veil: [0.62, 0.78], still: [1, 1], fly: [1, 1], open: [1, 1] },
  2: { travel: [0.02, 0.32], leave: [0.18, 0.28], veil: [1, 1], still: [0.27, 0.35], fly: [0.33, 0.56], open: [0.42, 0.62] },
  3: { travel: [0.04, 0.52], leave: [0.22, 0.34], veil: [1, 1], still: [1, 1], fly: [1, 1], open: [0.45, 0.63] },
} as const;

/**
 * One unit's opening: a full screen picture that stays while the page scrolls under it. The unit's name
 * arrives line by line with its lessons, the camera pushes on, and the picture hands over to what comes
 * next. Without JavaScript or with reduced motion it is one screen: the still picture and the words.
 */
export function Stage({ n, id, lines, about, href, lessons, from, to, portal }: StageProps) {
  const root = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const cam = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const driver = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const box = pin.current;
    if (!el || !box) return;
    const moving = matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 500px)");
    const beat = BEATS[n];
    let frame = 0;
    let near = false;

    const reset = () => {
      el.removeAttribute("data-live");
      for (const v of ["--e", "--out", "--veil"]) el.style.removeProperty(v);
      driver.current?.style.removeProperty("--p");
      still.current?.removeAttribute("style");
      cam.current?.removeAttribute("style");
      sheet.current?.removeAttribute("style");
    };

    const draw = () => {
      frame = 0;
      if (!moving.matches) return reset();
      const r = el.getBoundingClientRect();
      const W = box.clientWidth;
      const H = box.clientHeight;
      const e = clamp((innerHeight - r.top) / innerHeight);
      const p = clamp(-r.top / (r.height - H || 1));
      el.dataset.live = "";
      el.style.setProperty("--e", e.toFixed(4));
      el.style.setProperty("--out", ease(span(p, beat.leave[0], beat.leave[1])).toFixed(4));
      el.style.setProperty("--veil", span(p, beat.veil[0], beat.veil[1]).toFixed(4));
      // While the words are up the camera only drifts; then it pushes on.
      const t = span(p, beat.travel[0], beat.travel[1]);
      const sp = t < 0.35 ? (t / 0.35) * 0.2 : 0.2 + ((t - 0.35) / 0.65) * 0.8;
      driver.current?.style.setProperty("--p", sp.toFixed(4));

      if (!portal) return;
      // `object-fit: cover`, then the camera: a zoom that brings the surface to the middle of the screen.
      const k = Math.max(W / 1920, H / 1080);
      const midX = portal.quad.reduce((s, q) => s + q[0], 0) / 4;
      const midY = portal.quad.reduce((s, q) => s + q[1], 0) / 4;
      let left = (W - 1920 * k) / 2;
      let top = (H - 1080 * k) / 2;
      let zoom = 1;
      let dx = 0;
      let dy = 0;
      if (portal.still && still.current && cam.current) {
        // A tall screen crops around the surface itself.
        left = Math.min(0, Math.max(W - 1920 * k, W / 2 - midX * k));
        const fly = ease(span(p, beat.fly[0], beat.fly[1]));
        zoom = mix(1.04 + 0.04 * span(p, beat.still[0], beat.fly[0]), Math.max(2.1, (0.72 * W) / (340 * k)), fly);
        dx = mix(0, W / 2 - (left + midX * k), fly);
        dy = mix(0, H / 2 - (top + midY * k), fly);
        still.current.style.opacity = String(ease(span(p, beat.still[0], beat.still[1])));
        still.current.style.visibility = p > beat.still[0] ? "visible" : "hidden";
        Object.assign(cam.current.style, {
          width: `${1920 * k}px`,
          height: `${1080 * k}px`,
          transformOrigin: `${midX * k}px ${midY * k}px`,
          transform: `translate3d(${left + dx}px, ${top + dy}px, 0) scale(${zoom})`,
        });
      } else if (portal.at) {
        left = (W - 1920 * k) * (portal.at.x / 100);
        top = (H - 1080 * k) * (portal.at.y / 100);
        zoom = portal.at.scale;
      }
      const s = sheet.current;
      if (!s) return;
      const g = span(p, beat.open[0], beat.open[1]);
      if (g <= 0) {
        s.style.visibility = "hidden";
        return;
      }
      const grow = g * g * g * (g * (g * 6 - 15) + 10);
      const full = [[-2, -2], [W + 2, -2], [W + 2, H + 2], [-2, H + 2]];
      const points = portal.quad.map(([qx, qy], i) => {
        let x: number;
        let y: number;
        if (portal.still) {
          x = left + dx + midX * k + (qx - midX) * k * zoom;
          y = top + dy + midY * k + (qy - midY) * k * zoom;
        } else {
          const ox = W * ((portal.at?.x ?? 50) / 100);
          const oy = H * ((portal.at?.y ?? 50) / 100);
          x = ox + (left + qx * k - ox) * zoom;
          y = oy + (top + qy * k - oy) * zoom;
        }
        return `${mix(x, full[i][0], grow).toFixed(1)}px ${mix(y, full[i][1], grow).toFixed(1)}px`;
      });
      const hex = portal.colour;
      const rgb = [1, 3, 5].map((i, c) => Math.round(mix(parseInt(hex.slice(i, i + 2), 16), PAPER[c], ease(grow))));
      s.style.visibility = "visible";
      s.style.opacity = String(clamp(g * 6));
      s.style.background = `rgb(${rgb.join(" ")})`;
      s.style.clipPath = `polygon(${points.join(",")})`;
    };

    const wake = () => {
      if (near && !frame) frame = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([x]) => {
      near = x.isIntersecting;
      if (!frame) frame = requestAnimationFrame(draw);
    }, { rootMargin: "20% 0px" });
    io.observe(el);
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", wake);
    moving.addEventListener("change", draw);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener("scroll", wake);
      removeEventListener("resize", wake);
      moving.removeEventListener("change", draw);
      reset();
    };
  }, [n, portal]);

  return (
    <section ref={root} id={id} className={`st st-${n}`} aria-labelledby={`${id}-h`}>
      <div ref={pin} className="st-pin">
        <div ref={driver} className="st-scene" data-scene-progress="">
          <Scene name={from} to={to} travel={n === 1 ? 0.8 : 0.6} />
        </div>
        {portal?.still ? (
          <div ref={still} className="st-still" aria-hidden="true">
            <div ref={cam} className="st-cam">
              <picture>
                <source type="image/avif" srcSet={`/scenes/${portal.still}-1920.avif`} />
                <img src={`/scenes/${portal.still}-1920.webp`} width={1920} height={1080} alt="" loading="lazy" decoding="async" />
              </picture>
            </div>
          </div>
        ) : null}
        <div className="st-shade" aria-hidden="true" />
        <div className="st-veil" aria-hidden="true" />
        {portal ? <div ref={sheet} className="st-sheet" aria-hidden="true" /> : null}
        <div className="st-copy w6">
          <h2 id={`${id}-h`} className="st-t">
            <span className="st-line st-unit" style={{ "--i": 0 } as CSSProperties}>
              Unit <span className="num">{n}</span>
              <span className="visually-hidden">: </span>
            </span>
            {lines.map((l, i) => (
              <span key={l} className="st-line" style={{ "--i": i + 1 } as CSSProperties}>
                {l}{" "}
              </span>
            ))}
          </h2>
          <p className="st-about st-line" style={{ "--i": 3 } as CSSProperties}>
            {about}
          </p>
          <ol className="st-lessons">
            {lessons.map((l, i) => (
              <li key={l.id} className="st-line" style={{ "--i": 3.4 + i * 0.35 } as CSSProperties}>
                <Link href={`/lesson/${l.id}`}>
                  <span className="num">{l.n}</span> {l.title}
                </Link>
              </li>
            ))}
          </ol>
          <p className="st-foot st-line" style={{ "--i": 4.6 } as CSSProperties}>
            <Link href={href}>Open the unit</Link>
            <span className="st-cred">
              Pictures made with AI on our own computer. <Link href="/sources#src-assets">How</Link>
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
