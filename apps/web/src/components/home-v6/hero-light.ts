import {
  DRAW_PIXELS, DRAW_SIZE, activations, centreDrawing, flatToHidden, hiddenToLabel, toPixels,
  type Drawing, type Point,
} from "@neuronaut/core";
import { DRAWINGS } from "@/lib/hero-drawings";
import { NAMES, heroNet } from "@/lib/hero-net";

/**
 * The hero's canvas: strokes of light, and the real network that reads them (weights: lib/hero-net.ts).
 * Every small dot is one of the 36 places its filters look at (the mean of their values there), every ball one
 * of its hidden units, and every thread one of the strongest links between them for this drawing. Nothing is made up or timed to look right.
 * It draws only while something is changing, so a page at rest costs nothing.
 */

export type Shape = (typeof NAMES)[number] | "heart";
export interface Reading { shares: number[]; /** The pen is up and the drawing has been read. */ done: boolean }
export interface HeroEls { pad: HTMLElement; net: HTMLElement; rows: HTMLElement[] }

const NET = heroNet();
const F = NET.f ?? 8, HID = NET.h ?? 24;
const FLAT = 36 * F, DOTS = 36, ROWS = Math.ceil(HID / 2);
const THREADS = 40, OUTS = 8;
const PAD_RADIUS = 20;
const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - (1 - t) ** 3;

type Box = { x: number; y: number; w: number; h: number };
type Stroke = [number, number][];

/** The heart is drawn from a formula; every other shape plays one of the real drawings. */
function heartDrawing(): Drawing {
  return [Array.from({ length: 70 }, (_, i): Point => {
    const a = (i / 69) * TAU;
    return [0.5 + 0.025 * 16 * Math.sin(a) ** 3, 0.47 - 0.025 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))];
  })];
}
function drawingOf(shape: Shape, seed: number): Drawing {
  if (shape === "heart") return heartDrawing();
  return DRAWINGS[shape][seed % 3].map((s) => {
    const pts: Point[] = [];
    for (let k = 0; k + 1 < s.length; k += 2) pts.push([s[k] / 255, s[k + 1] / 255]);
    return pts;
  });
}

/** Scales a drawing to fit a square of side S keeping its proportions, centred on (cx, cy). */
function fit(d: Drawing, cx: number, cy: number, S: number): Stroke[] {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const s of d) for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = S / (Math.max(x1 - x0, y1 - y0) || 1), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  return d.map((s) => s.map(([x, y]): [number, number] => [cx + (x - mx) * k, cy + (y - my) * k]));
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export class HeroLight {
  private c: CanvasRenderingContext2D;
  private W = 0; private H = 0;
  /** The drawing square: side S, centred on (cx, cy) in the middle of the pad. */
  private S = 0; private cx = 0; private cy = 0;
  private pad: Box = { x: 0, y: 0, w: 0, h: 0 };
  private net: Box = { x: 0, y: 0, w: 0, h: 0 };
  private rows: Box[] = [];
  private dotX = new Float32Array(DOTS); private dotY = new Float32Array(DOTS);
  private nodeX = new Float32Array(HID); private nodeY = new Float32Array(HID);
  private ballZ = 16;
  /** Where the threads to the winning row end. It eases to a new row. */
  private out = { x: 0, y: 0 };
  private strokes: Stroke[] = [];
  private home: Stroke[] = [];
  private pen = false;
  private final = false;
  private dirty = false;
  private settle = 0;
  private settling = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private play: { seq: { x: number; y: number; start: boolean }[]; at: number; idx: number } | null = null;
  private pixels: Float32Array = new Float32Array(DRAW_PIXELS);
  private flat = new Float64Array(DOTS); private flatTo = new Float64Array(DOTS);
  private hid = new Float64Array(HID); private hidTo = new Float64Array(HID);
  private links: { i: number; h: number; v: number }[] = [];
  private outs: { h: number; v: number }[] = [];
  private win = 0;
  private energy = 0;
  private embers: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
  private tip: { x: number; y: number } | null = null;
  private raf = 0; private last = 0; private clock = 0;
  private seen = true;
  private dead = false;
  private glow: HTMLCanvasElement;
  private ball = new Image(); private lit = new Image();
  private io: IntersectionObserver; private ro: ResizeObserver;

  constructor(private el: HTMLCanvasElement, private els: HeroEls, private still: boolean, private onRead: (r: Reading | null) => void) {
    this.c = el.getContext("2d")!;
    this.glow = document.createElement("canvas");
    this.glow.width = this.glow.height = 64;
    const g = this.glow.getContext("2d")!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,244,226,1)"); r.addColorStop(0.18, "rgba(255,190,120,.9)"); r.addColorStop(0.45, "rgba(255,90,31,.32)"); r.addColorStop(1, "rgba(255,90,31,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    this.ball.onload = this.lit.onload = () => this.wake();
    this.ball.src = "/hero/ball.webp"; this.lit.src = "/hero/ball-lit.webp";
    this.ro = new ResizeObserver(() => this.size());
    this.ro.observe(el);
    this.io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; if (this.seen) this.wake(); });
    this.io.observe(el);
    this.size();
  }

  destroy() {
    this.dead = true;
    cancelAnimationFrame(this.raf); clearTimeout(this.timer);
    this.ro.disconnect(); this.io.disconnect();
    this.el.width = this.el.height = 0;
  }

  /** Measures the pad, the network strip and the rows, relative to the canvas. Runs on resize only. */
  private size() {
    if (this.dead) return;
    const cb = this.el.getBoundingClientRect();
    if (!cb.width || !cb.height) return;
    const rel = (e: HTMLElement): Box => {
      const b = e.getBoundingClientRect();
      return { x: b.left - cb.left, y: b.top - cb.top, w: b.width, h: b.height };
    };
    const d = Math.min(2, devicePixelRatio || 1);
    const oldS = this.S, oldCx = this.cx, oldCy = this.cy;
    this.W = cb.width; this.H = cb.height;
    this.pad = rel(this.els.pad); this.net = rel(this.els.net); this.rows = this.els.rows.map(rel);
    this.cx = this.pad.x + this.pad.w / 2; // The network strip lies along the bottom of the picture: the drawing square sits in the middle of what is left.
    const free = this.net.y - this.pad.y;
    this.cy = this.pad.y + free / 2 + 4;
    this.S = Math.min(this.pad.w * 0.86, free * 0.88);
    // Keep what was drawn with the same place and size in the new square.
    const k = oldS && this.S ? this.S / oldS : 1;
    this.strokes = this.strokes.map((s) => s.map(([x, y]): [number, number] => [this.cx + (x - oldCx) * k, this.cy + (y - oldCy) * k]));
    this.el.width = Math.round(this.W * d); this.el.height = Math.round(this.H * d);
    this.c.setTransform(d, 0, 0, d, 0, 0);
    this.layoutNet();
    this.out = this.target();
    if (this.strokes.length) this.place();
    cancelAnimationFrame(this.raf); this.raf = 0;
    this.frame(performance.now());
  }

  /** Where the dots, balls and thread ends sit. A strip taller than wide flows left to right; a wide one top to bottom. */
  private layoutNet() {
    const n = this.net, tall = n.h >= n.w;
    for (let i = 0; i < DOTS; i++) {
      const f = (i + 0.5) / DOTS;
      if (tall) { this.dotX[i] = n.x + 3; this.dotY[i] = n.y + f * n.h; }
      else { this.dotX[i] = n.x + f * n.w; this.dotY[i] = n.y + 6; }
    }
    for (let h = 0; h < HID; h++) {
      const along = (Math.floor(h / 2) + 0.5) / ROWS, across = h % 2 ? 0.7 : 0.4, stagger = (h % 2 ? 0.25 : -0.25) / ROWS;
      if (tall) { this.nodeX[h] = n.x + across * n.w; this.nodeY[h] = n.y + (along + stagger) * n.h; }
      else { this.nodeX[h] = n.x + (along + stagger) * n.w; this.nodeY[h] = n.y + across * n.h; }
    }
    // Two staggered columns (or rows) of balls: each one as wide as fits between its neighbours, never more than 22.
    const line = (tall ? n.h : n.w) / ROWS, cross = tall ? n.w : n.h;
    this.ballZ = Math.max(9, Math.min(20, line - 5, cross * 0.3));
  }

  /** The end of the threads: 4px before the left edge of the winning row, or (strip above the rows) over its column. */
  private target() {
    const r = this.rows[this.win];
    if (r && this.net.w > this.net.h) return { x: r.x + r.w / 2, y: this.net.y + this.net.h };
    return r ? { x: r.x - 4, y: r.y + r.h / 2 } : { x: this.net.x + this.net.w, y: this.net.y + this.net.h / 2 };
  }

  /* ---------- The pen ---------- */

  down(x: number, y: number) {
    this.play = null;
    clearTimeout(this.timer);
    if (this.settling) this.clear();
    this.pen = true;
    this.strokes.push([[x, y]]);
    this.tip = { x, y };
    this.wake();
  }
  move(x: number, y: number) {
    this.tip = { x, y };
    if (this.pen) {
      const s = this.strokes[this.strokes.length - 1], l = s[s.length - 1], d = Math.hypot(x - l[0], y - l[1]);
      if (d > 2.5 && s.length < 1200) {
        s.push([x, y]);
        if (!this.still) for (let n = Math.min(3, d / 6); n > 0; n--) this.ember(x, y);
        this.dirty = true;
      }
    }
    this.wake();
  }
  up() {
    if (!this.pen) return;
    this.pen = false;
    // Time to lift the pen between the sides of a square.
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.finish(), 900);
  }
  leave() { if (!this.pen) { this.tip = null; this.wake(); } }

  /** Draws a shape by itself, at the speed of a hand. */
  show(shape: Shape, seed: number) {
    if (!this.S) return;
    clearTimeout(this.timer);
    this.clear();
    const pts = fit(drawingOf(shape, seed), this.cx, this.cy, this.S);
    if (this.still) {
      this.strokes = pts;
      this.finish();
      return;
    }
    // About 1.3 s for all the strokes together; each stroke starts with the pen down.
    const seq = pts.flatMap((s) => s.map(([x, y], b) => ({ x, y, start: b === 0 })));
    this.play = { seq, at: 0, idx: 0 };
    this.wake();
  }

  clear() {
    clearTimeout(this.timer);
    this.strokes = []; this.home = []; this.settling = false; this.settle = 0; this.pen = false;
    this.final = false; this.dirty = false; this.play = null;
    this.flatTo.fill(0); this.hidTo.fill(0); this.pixels.fill(0);
    this.links = []; this.outs = [];
    this.wake();
    this.onRead(null);
  }

  private finish() {
    if (this.dead) return;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const s of this.strokes) for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    // A tap is not a drawing.
    if (!(Math.max(x1 - x0, y1 - y0) > 16)) { this.clear(); return; }
    this.final = true;
    this.dirty = true;
    this.place();
    this.settling = true;
    this.settle = this.still ? 1 : 0;
    this.wake();
  }
  /** Where every point ends up: centred and at one size, exactly as the network is given it. */
  private place() {
    if (!this.strokes.length) return;
    this.home = this.norm().map((s) => s.map(([x, y]): [number, number] => [this.cx + (x - 0.5) * this.S, this.cy + (y - 0.5) * this.S]));
  }
  private norm() { return centreDrawing(this.strokes.map((s) => s.map(([x, y]) => [x / this.S, y / this.S] as const))); }

  /* ---------- The network ---------- */

  private read(done: boolean) {
    if (!this.strokes.length || !this.S) return;
    this.pixels = toPixels([this.norm()], false);
    const { flat, hidden, shares } = activations(NET, this.pixels);
    const place = new Float64Array(DOTS);
    for (let i = 0; i < FLAT; i++) place[(i / F) | 0] += flat[i];
    const mf = Math.max(1e-6, ...place), mh = Math.max(1e-6, ...hidden);
    for (let i = 0; i < DOTS; i++) this.flatTo[i] = place[i] / mf;
    for (let h = 0; h < HID; h++) this.hidTo[h] = hidden[h] / mh;
    this.win = shares.indexOf(Math.max(...shares));
    const links: { i: number; h: number; v: number }[] = [];
    for (let h = 0; h < HID; h++) if (hidden[h] > 0) for (let i = 0; i < DOTS; i++) {
      let v = 0;
      for (let f = 0; f < F; f++) v += flat[i * F + f] * flatToHidden(NET, i * F + f, h);
      if (v > 0) links.push({ i, h, v });
    }
    links.sort((a, b) => b.v - a.v);
    this.links = links.slice(0, THREADS).map((l) => ({ ...l, v: Math.sqrt(l.v / links[0].v) }));
    const outs = Array.from({ length: HID }, (_, h) => ({ h, v: hidden[h] * hiddenToLabel(NET, h, this.win) })).filter((o) => o.v > 0).sort((a, b) => b.v - a.v).slice(0, OUTS);
    this.outs = outs.map((o) => ({ h: o.h, v: Math.sqrt(o.v / outs[0].v) }));
    this.energy = 1;
    this.onRead({ shares: [...shares], done });
  }

  /* ---------- Drawing ---------- */

  private ember(x: number, y: number) {
    if (this.embers.length > 150) this.embers.shift();
    const a = Math.random() * TAU, v = 10 + Math.random() * 45;
    this.embers.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, life: 1 });
  }
  private wake() { if (!this.raf && this.seen && !this.dead) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); } }

  private frame = (now: number) => {
    this.raf = 0;
    if (this.dead || !this.W) return;
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016), c = this.c, still = this.still;
    this.last = now; this.clock += dt;
    let busy = this.pen;

    if (this.play) {
      const p = this.play, N = p.seq.length;
      p.at += (dt * N) / 1.3;
      const to = Math.min(N, Math.floor(p.at));
      while (p.idx < to) {
        const q = p.seq[p.idx++];
        if (q.start || !this.strokes.length) this.strokes.push([]);
        this.strokes[this.strokes.length - 1].push([q.x, q.y]);
        this.tip = { x: q.x, y: q.y };
        if (!still) this.ember(q.x, q.y);
        this.dirty = true;
      }
      if (p.idx >= N) { this.play = null; this.tip = null; this.timer = setTimeout(() => this.finish(), 900); }
      busy = true;
    }

    // The network is read at most once a frame, however many points came in.
    if (this.dirty) { this.dirty = false; this.read(this.final); }

    // Values follow the network with a lag that grows layer by layer, so the light is seen to travel.
    const step = (from: Float64Array, to: Float64Array, rate: number) => {
      const k = still ? 1 : 1 - Math.exp(-dt * rate);
      for (let i = 0; i < from.length; i++) { const d = to[i] - from[i]; if (Math.abs(d) > 0.004) { from[i] += d * k; busy = true; } else from[i] = to[i]; }
    };
    step(this.flat, this.flatTo, 11);
    step(this.hid, this.hidTo, 5.5);
    if (this.settling && this.settle < 1) { this.settle = Math.min(1, this.settle + dt / 0.9); busy = true; }
    if (!this.pen && !this.play && this.energy > 0) { this.energy = still ? 0 : Math.max(0, this.energy - dt / 3.2); busy = true; }

    // The threads ease to the row that wins.
    const to = this.target(), k = still ? 1 : 1 - Math.exp(-dt * 9), dx = to.x - this.out.x, dy = to.y - this.out.y;
    if (Math.abs(dx) + Math.abs(dy) > 0.1) { this.out = { x: this.out.x + dx * k, y: this.out.y + dy * k }; busy = true; }
    else this.out = to;

    c.clearRect(0, 0, this.W, this.H);
    const s = ease(this.settle), on = this.strokes.length ? 1 : 0, small = this.W <= 700;

    // Threads: dots to hidden units, hidden units to the answer.
    c.globalCompositeOperation = "lighter";
    c.lineCap = c.lineJoin = "round";
    const run = (ax: number, ay: number, bx: number, by: number, v: number, seed: number) => {
      // A slight bow, so the threads read as threads and not as a grid.
      const dx = bx - ax, dy = by - ay, mx = (ax + bx) / 2 - dy * 0.08, my = (ay + by) / 2 + dx * 0.08;
      c.strokeStyle = `rgba(255,${120 + 60 * v | 0},${60 + 40 * v | 0},${0.08 + 0.42 * v})`;
      c.lineWidth = 0.6 + 1.1 * v;
      c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, bx, by); c.stroke();
      if (this.energy > 0 && !still) {
        const t = (this.clock * 0.9 + seed * 0.618) % 1, u = 1 - t, z = 7 + 9 * v;
        c.globalAlpha = Math.min(1, this.energy * 1.6) * Math.sin(t * Math.PI) * v;
        c.drawImage(this.glow, u * u * ax + 2 * u * t * mx + t * t * bx - z / 2, u * u * ay + 2 * u * t * my + t * t * by - z / 2, z, z);
        c.globalAlpha = 1;
      }
    };
    this.links.forEach((l, n) => {
      const v = l.v * Math.min(this.flat[l.i], this.hid[l.h]);
      if (v < 0.03) return;
      run(this.dotX[l.i], this.dotY[l.i], this.nodeX[l.h], this.nodeY[l.h], v, n);
    });
    this.outs.forEach((o, n) => {
      const v = o.v * this.hid[o.h];
      if (v < 0.03) return;
      run(this.nodeX[o.h], this.nodeY[o.h], this.out.x, this.out.y, v, n + 0.5);
    });

    // The 36 places.
    for (let i = 0; i < DOTS; i++) {
      const x = this.dotX[i], y = this.dotY[i], v = this.flat[i];
      c.fillStyle = "rgba(174,182,220,0.3)";
      c.beginPath(); c.arc(x, y, 1.75, 0, TAU); c.fill();
      if (v > 0.04) { const w = 5 + 17 * v; c.globalAlpha = clamp(0.25 + v); c.drawImage(this.glow, x - w / 2, y - w / 2, w, w); c.globalAlpha = 1; }
    }

    // The hidden units, in glass.
    c.globalCompositeOperation = "source-over";
    for (let h = 0; h < HID; h++) {
      const v = this.hid[h], z = this.ballZ * (1 + 0.22 * v), x = this.nodeX[h] - z / 2, y = this.nodeY[h] - z / 2;
      if (this.ball.complete && this.ball.naturalWidth) c.drawImage(this.ball, x, y, z, z);
      if (v > 0.02 && this.lit.complete && this.lit.naturalWidth) { c.globalAlpha = clamp(v * 1.3); c.drawImage(this.lit, x, y, z, z); c.globalAlpha = 1; }
    }

    // Strokes, squares and embers stay inside the pad.
    c.save();
    roundRect(c, this.pad.x, this.pad.y, this.pad.w, this.pad.h, PAD_RADIUS);
    c.clip();
    c.globalCompositeOperation = "lighter";

    // What the network is given: 28 by 28 squares.
    if (s > 0) {
      const q = this.S / DRAW_SIZE, x0 = this.cx - this.S / 2, y0 = this.cy - this.S / 2;
      for (let i = 0; i < DRAW_PIXELS; i++) {
        const v = this.pixels[i];
        if (v < 0.04) continue;
        const gx = i % DRAW_SIZE, gy = (i / DRAW_SIZE) | 0, t = clamp(s * 2.2 - (gx + gy) / DRAW_SIZE * 0.6);
        c.fillStyle = `rgba(255,${104 + 70 * v | 0},${40 + 60 * v | 0},${0.8 * v * t})`;
        c.fillRect(x0 + gx * q + 0.75, y0 + gy * q + 0.75, q - 1.5, q - 1.5);
      }
    }

    // The strokes: a wide soft light, a flame, a white core.
    const path = () => {
      c.beginPath();
      this.strokes.forEach((st, a) => st.forEach(([x, y], b) => {
        const t = this.home[a]?.[b], px = t ? x + (t[0] - x) * s : x, py = t ? y + (t[1] - y) * s : y;
        if (b) c.lineTo(px, py); else { c.moveTo(px, py); if (st.length === 1) c.lineTo(px + 0.1, py); }
      }));
    };
    if (on) {
      const fade = 1 - 0.55 * s, w = small ? 0.75 : 1;
      path();
      for (const [lw, col, al] of [[46, "255,80,25", 0.045], [30, "255,90,31", 0.07], [17, "255,100,36", 0.16], [8.5, "255,140,66", 0.6], [3.4, "255,240,220", 1]] as const) {
        c.lineWidth = lw * w; c.strokeStyle = `rgba(${col},${al * fade})`; c.stroke();
      }
    }

    this.embers = this.embers.filter((e) => (e.life -= dt * 1.5) > 0);
    for (const e of this.embers) {
      e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 46 * dt;
      const z = 7 * e.life + 1; c.globalAlpha = e.life * 0.8; c.drawImage(this.glow, e.x - z / 2, e.y - z / 2, z, z);
      busy = true;
    }
    c.globalAlpha = 1;
    if (this.tip) { const z = this.pen || this.play ? 62 : 40; c.drawImage(this.glow, this.tip.x - z / 2, this.tip.y - z / 2, z, z); }
    c.restore();

    if (busy && this.seen) this.raf = requestAnimationFrame(this.frame);
  };
}
