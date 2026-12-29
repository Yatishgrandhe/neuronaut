import {
  DRAW_PIXELS, DRAW_SIZE, activations, centreDrawing, drawRng, flatToHidden, hiddenToLabel, sampleDrawing, toPixels,
  type Drawing, type Point,
} from "@neuronaut/core";
import { heroNet } from "@/lib/hero-net";

/**
 * The hero's canvas: strokes of light, and the real network that reads them (weights: lib/hero-net.ts).
 * Every small dot is one of its 288 filter values, every ball one of its 24 hidden units, and every thread one
 * of the strongest links between them for this drawing. Nothing is made up or timed to look right.
 * It draws only while something is changing, so a page at rest costs nothing.
 */

export type Shape = "circle" | "triangle" | "square" | "star" | "heart";
export interface Reading { shares: number[]; /** The pen is up and the drawing has been read. */ done: boolean }

const net = heroNet();
const DOTS = 288, HIDDEN = 24, PER = 8;
const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - (1 - t) ** 3;

/** The 36 places the filters look at, in order around the middle: a dot sits on the side of the drawing it reads. */
const SPOKE = (() => {
  const by = Array.from({ length: 36 }, (_, i) => ({ i, a: Math.atan2(Math.floor(i / 6) - 2.5, (i % 6) - 2.5) })).sort((p, q) => p.a - q.a);
  const at = new Array<number>(36);
  by.forEach((p, n) => { at[p.i] = n; });
  return at;
})();

function dense(corners: [number, number][], n = 14): Drawing {
  return [corners.slice(1).flatMap((b, i) => Array.from({ length: n }, (_, k): Point => {
    const a = corners[i], t = k / (n - 1);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }))];
}
/** A drawing to play back, for the opening turn and the buttons. */
export function shapeDrawing(shape: Shape, seed: number): Drawing {
  if (shape === "star") return dense(Array.from({ length: 11 }, (_, i) => {
    const r = i % 2 ? 0.18 : 0.44, a = -Math.PI / 2 + (i * Math.PI) / 5;
    return [0.5 + r * Math.cos(a), 0.53 + r * Math.sin(a)];
  }), 10);
  if (shape === "heart") return [Array.from({ length: 70 }, (_, i): Point => {
    const a = (i / 69) * TAU;
    return [0.5 + 0.025 * 16 * Math.sin(a) ** 3, 0.47 - 0.025 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))];
  })];
  return sampleDrawing(shape, drawRng(seed), { cx: 0.5, cy: 0.5, r: 0.4 });
}

export class HeroLight {
  private c: CanvasRenderingContext2D;
  private W = 0; private H = 0; private S = 0; private cx = 0; private cy = 0;
  private strokes: [number, number][][] = [];
  private home: [number, number][][] = [];
  private pen = false;
  private settle = 0;
  private settling = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private play: { pts: Drawing; from: number; at: number } | null = null;
  private pixels: Float32Array = new Float32Array(DRAW_PIXELS);
  private flat = new Float64Array(DOTS); private flatTo = new Float64Array(DOTS);
  private hid = new Float64Array(HIDDEN); private hidTo = new Float64Array(HIDDEN);
  private links: { i: number; h: number; v: number }[] = [];
  private outs: { h: number; v: number }[] = [];
  private win = 0;
  private energy = 0;
  private embers: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
  private tip: { x: number; y: number } | null = null;
  private lean = { x: 0, y: 0, tx: 0, ty: 0 };
  private raf = 0; private last = 0; private clock = 0;
  private seen = true;
  private dead = false;
  private glow: HTMLCanvasElement;
  private ball = new Image(); private lit = new Image();
  private io: IntersectionObserver; private ro: ResizeObserver;

  constructor(private el: HTMLCanvasElement, private still: boolean, private onRead: (r: Reading) => void) {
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

  private size() {
    const b = this.el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    if (!b.width || !b.height || (b.width === this.W && b.height === this.H)) return;
    // Keep what was drawn in the middle of the new size.
    const k = this.H ? b.height / this.H : 1, ox = this.cx, oy = this.cy;
    this.W = b.width; this.H = b.height;
    this.cx = this.W / 2; this.cy = this.H * 0.49;
    this.S = Math.min(this.H * 0.62, this.W * 0.46);
    this.strokes = this.strokes.map((s) => s.map(([x, y]) => [this.cx + (x - ox) * k, this.cy + (y - oy) * k]));
    this.el.width = Math.round(this.W * d); this.el.height = Math.round(this.H * d);
    this.c.setTransform(d, 0, 0, d, 0, 0);
    if (this.strokes.length) this.place();
    cancelAnimationFrame(this.raf); this.raf = 0;
    this.frame(performance.now());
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
        this.read(false);
      }
    }
    this.wake();
  }
  up() {
    if (!this.pen) return;
    this.pen = false;
    // Time to lift the pen between the sides of a square.
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.finish(), 750);
  }
  leave() { if (!this.pen) { this.tip = null; this.wake(); } }
  point(nx: number, ny: number) { if (!this.still) { this.lean.tx = nx; this.lean.ty = ny; this.wake(); } }

  /** Draws a shape by itself, at the speed of a hand. */
  show(shape: Shape, seed: number) {
    clearTimeout(this.timer);
    this.clear();
    const pts = shapeDrawing(shape, seed);
    if (this.still) {
      this.strokes = pts.map((s) => s.map(([x, y]) => this.toStage(x, y)));
      this.finish();
      return;
    }
    this.play = { pts, from: 0, at: 0 };
    this.strokes = [[]];
    this.wake();
  }

  private toStage(x: number, y: number): [number, number] { return [this.cx + (x - 0.5) * this.S, this.cy + (y - 0.5) * this.S]; }
  private clear() {
    this.strokes = []; this.home = []; this.settling = false; this.settle = 0; this.pen = false;
    this.flatTo.fill(0); this.hidTo.fill(0); this.links = []; this.outs = [];
  }

  private finish() {
    if (this.dead) return;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const s of this.strokes) for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    // A tap is not a drawing.
    if (!(Math.max(x1 - x0, y1 - y0) > 16)) { this.clear(); this.wake(); return; }
    this.read(true);
    this.place();
    this.settling = true;
    this.settle = this.still ? 1 : 0;
    this.wake();
  }
  /** Where every point ends up: centred and at one size, exactly as the network is given it. */
  private place() {
    this.home = this.norm().map((s) => s.map(([x, y]) => this.toStage(x, y)));
  }
  private norm() { return centreDrawing(this.strokes.map((s) => s.map(([x, y]) => [x / this.S, y / this.S] as const))); }

  /* ---------- The network ---------- */

  private read(done: boolean) {
    this.pixels = toPixels([this.norm()], false);
    const { flat, hidden, shares } = activations(net, this.pixels);
    const mf = Math.max(1e-6, ...flat), mh = Math.max(1e-6, ...hidden);
    for (let i = 0; i < DOTS; i++) this.flatTo[i] = flat[i] / mf;
    for (let h = 0; h < HIDDEN; h++) this.hidTo[h] = hidden[h] / mh;
    this.win = shares.indexOf(Math.max(...shares));
    const links: { i: number; h: number; v: number }[] = [];
    for (let h = 0; h < HIDDEN; h++) if (hidden[h] > 0) for (let i = 0; i < DOTS; i++) {
      const v = flat[i] * flatToHidden(net, i, h);
      if (v > 0) links.push({ i, h, v });
    }
    links.sort((a, b) => b.v - a.v);
    this.links = links.slice(0, 64).map((l) => ({ ...l, v: Math.sqrt(l.v / links[0].v) }));
    const outs = Array.from({ length: HIDDEN }, (_, h) => ({ h, v: hidden[h] * hiddenToLabel(net, h, this.win) })).filter((o) => o.v > 0).sort((a, b) => b.v - a.v).slice(0, 8);
    this.outs = outs.map((o) => ({ h: o.h, v: Math.sqrt(o.v / outs[0].v) }));
    this.energy = 1;
    this.onRead({ shares, done });
  }

  /* ---------- Drawing ---------- */

  private ember(x: number, y: number) {
    if (this.embers.length > 150) this.embers.shift();
    const a = Math.random() * TAU, v = 10 + Math.random() * 45;
    this.embers.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, life: 1 });
  }
  private wake() { if (!this.raf && this.seen && !this.dead) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); } }

  /** A tilted ring around the drawing. `d` is depth: 0 far side, 1 near side. */
  private ring(a: number, r: number) {
    const wide = this.W > 700, m = this.S * 0.5;
    const rx = wide ? m * 1.32 + (this.W * 0.44 - m * 1.32) * r : m * 1.12 + (this.W * 0.465 - m * 1.12) * r;
    const ry = m * 1.04 + (this.H * 0.435 - m * 1.04) * r;
    const d = (Math.sin(a) + 1) / 2, near = 0.35 + r;
    return { x: this.cx + Math.cos(a) * rx + this.lean.x * 16 * near, y: this.cy + Math.sin(a) * ry + this.lean.y * 7 * near, d };
  }
  private dot(i: number) {
    const f = i % PER, n = SPOKE[(i - f) / PER];
    return this.ring(-Math.PI + ((n + 0.5) / 36) * TAU + f * 0.012, (f / (PER - 1)) * 0.62);
  }
  private node(h: number) { return this.ring(-Math.PI + ((h + 0.5) / HIDDEN) * TAU, 1); }

  private frame = (now: number) => {
    this.raf = 0;
    if (this.dead || !this.W) return;
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016), c = this.c, still = this.still;
    this.last = now; this.clock += dt;
    let busy = this.pen;

    if (this.play) {
      const p = this.play, all = p.pts[0], end = all.length;
      p.at += (dt / 1.25) * end;
      const to = Math.min(end, Math.ceil(p.at));
      for (let i = p.from; i < to; i++) {
        const q = this.toStage(all[i][0], all[i][1]);
        this.strokes[0].push(q); this.tip = { x: q[0], y: q[1] }; this.ember(q[0], q[1]);
      }
      if (to > p.from && to > 3) this.read(false);
      p.from = to;
      if (to >= end) { this.play = null; this.tip = null; this.timer = setTimeout(() => this.finish(), 350); }
      busy = true;
    }

    // Values follow the network with a lag that grows layer by layer, so the light is seen to travel.
    const step = (from: Float64Array, to: Float64Array, rate: number) => {
      const k = still ? 1 : 1 - Math.exp(-dt * rate);
      for (let i = 0; i < from.length; i++) { const d = to[i] - from[i]; if (Math.abs(d) > 0.004) { from[i] += d * k; busy = true; } else from[i] = to[i]; }
    };
    step(this.flat, this.flatTo, 11);
    step(this.hid, this.hidTo, 5.5);
    if (this.settling && this.settle < 1) { this.settle = Math.min(1, this.settle + dt / 0.9); busy = true; }
    if (!this.pen && !this.play && this.energy > 0) { this.energy = still ? 0 : Math.max(0, this.energy - dt / 3.2); busy = true; }
    for (const k of ["x", "y"] as const) {
      const d = this.lean[k === "x" ? "tx" : "ty"] - this.lean[k];
      if (Math.abs(d) > 0.002) { this.lean[k] += d * (1 - Math.exp(-dt * 6)); busy = true; }
    }

    c.clearRect(0, 0, this.W, this.H);
    const s = ease(this.settle), on = this.strokes.length ? 1 : 0, small = this.W <= 700;
    c.globalCompositeOperation = "lighter";

    // The light the drawing throws on the room.
    if (on) {
      const r = this.H * 0.49, wide = Math.min(2.2, (this.W * 0.5) / r);
      c.save(); c.translate(this.cx, this.cy); c.scale(wide, 1);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, "rgba(255,110,40,.2)"); g.addColorStop(0.5, "rgba(255,110,40,.07)"); g.addColorStop(1, "rgba(255,110,40,0)");
      c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r);
      c.restore();
    }

    // Threads: filters to hidden units, hidden units to the answer.
    c.lineCap = c.lineJoin = "round";
    const run = (ax: number, ay: number, bx: number, by: number, v: number, seed: number, bend: number) => {
      const mx = (ax + bx) / 2 + (ax - this.cx) * bend, my = (ay + by) / 2 + (ay - this.cy) * bend;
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
      const a = this.dot(l.i), b = this.node(l.h);
      run(a.x, a.y, b.x, b.y, v, n, 0.16);
    });
    const ox = this.cx + (this.win - 1) * Math.min(this.W * 0.31, 250), oy = this.H + 4;
    this.outs.forEach((o, n) => {
      const v = o.v * this.hid[o.h];
      if (v < 0.03) return;
      const a = this.node(o.h);
      run(a.x, a.y, ox, oy, v, n + 0.5, 0.05);
    });

    // The 288 filter values.
    for (let i = 0; i < DOTS; i++) {
      const p = this.dot(i), v = this.flat[i], z = (small ? 0.75 : 1) * (0.7 + 0.6 * p.d);
      c.fillStyle = `rgba(174,182,220,${0.16 + 0.2 * p.d})`;
      c.beginPath(); c.arc(p.x, p.y, 1.25 * z, 0, TAU); c.fill();
      if (v > 0.04) { const w = (5 + 17 * v) * z; c.globalAlpha = clamp(0.25 + v); c.drawImage(this.glow, p.x - w / 2, p.y - w / 2, w, w); c.globalAlpha = 1; }
    }

    // The 24 hidden units, in glass.
    c.globalCompositeOperation = "source-over";
    for (let h = 0; h < HIDDEN; h++) {
      const p = this.node(h), v = this.hid[h], z = (small ? 11 : Math.min(30, this.H * 0.075)) * (0.72 + 0.5 * p.d) * (1 + 0.22 * v);
      if (this.ball.complete && this.ball.naturalWidth) c.drawImage(this.ball, p.x - z / 2, p.y - z / 2, z, z);
      if (v > 0.02 && this.lit.complete && this.lit.naturalWidth) { c.globalAlpha = clamp(v * 1.3); c.drawImage(this.lit, p.x - z / 2, p.y - z / 2, z, z); c.globalAlpha = 1; }
    }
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

    if (busy && this.seen) this.raf = requestAnimationFrame(this.frame);
  };
}
