/**
 * A small image classifier that trains on the visitor's own device (/train).
 * No dependencies and no pre-trained weights: drawings in, 28 x 28 pixels, one convolution, max pooling,
 * one hidden layer, softmax. The gradients are written out by hand and checked numerically in the tests.
 */

/** Pixels per side of what the model sees. */
export const DRAW_SIZE = 28;
export const DRAW_PIXELS = DRAW_SIZE * DRAW_SIZE;
/** Most drawings one label may hold. */
export const DRAW_CAP = 40;
/** Fewest drawings per label before training is allowed. */
export const DRAW_MIN = 3;
/** Pen width as a share of the pad's side. */
export const PEN_WIDTH = 0.075;

export type Point = readonly [x: number, y: number];
/** Pen strokes in pad units: 0 to 1 on both axes, y pointing down. */
export type Drawing = readonly (readonly Point[])[];

/** Seeded random numbers in [0, 1) (mulberry32). */
export function drawRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Drawing to pixels ---------- */

/** Crop to the ink and centre it at one size, so where and how big you drew stops mattering. */
export function centreDrawing(d: Drawing): Drawing {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of d) for (const [x, y] of s) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  if (x1 < x0) return d;
  // A single dot has no size: the cap keeps it a dot instead of dividing by zero.
  const k = Math.min(0.72 / Math.max(x1 - x0, y1 - y0, 1e-6), 12);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return d.map((s) => s.map(([x, y]) => [0.5 + (x - cx) * k, 0.5 + (y - cy) * k] as const));
}

/** Draws the strokes into `out` at `offset`: 0 is paper, 1 is ink, with soft edges. */
export function rasterize(d: Drawing, out: Float32Array = new Float32Array(DRAW_PIXELS), offset = 0): Float32Array {
  const N = DRAW_SIZE, r = (PEN_WIDTH * N) / 2, reach = r + 0.5;
  out.fill(0, offset, offset + DRAW_PIXELS);
  for (const s of d) {
    for (let i = 0; i < s.length; i++) {
      if (i === 0 && s.length > 1) continue;
      const a = s[Math.max(0, i - 1)], b = s[i];
      const ax = a[0] * N, ay = a[1] * N, dx = b[0] * N - ax, dy = b[1] * N - ay;
      const len2 = dx * dx + dy * dy;
      const px0 = Math.max(0, Math.floor(Math.min(ax, ax + dx) - reach)), px1 = Math.min(N - 1, Math.ceil(Math.max(ax, ax + dx) + reach));
      const py0 = Math.max(0, Math.floor(Math.min(ay, ay + dy) - reach)), py1 = Math.min(N - 1, Math.ceil(Math.max(ay, ay + dy) + reach));
      for (let y = py0; y <= py1; y++) for (let x = px0; x <= px1; x++) {
        const qx = x + 0.5 - ax, qy = y + 0.5 - ay;
        const t = len2 > 0 ? Math.min(1, Math.max(0, (qx * dx + qy * dy) / len2)) : 0;
        const v = Math.min(1, reach - Math.hypot(qx - t * dx, qy - t * dy));
        const o = offset + y * N + x;
        if (v > out[o]) out[o] = v;
      }
    }
  }
  return out;
}

/** Every drawing as one block of pixels, ready to hand to a worker. */
export function toPixels(drawings: readonly Drawing[], centre: boolean): Float32Array {
  const x = new Float32Array(drawings.length * DRAW_PIXELS);
  drawings.forEach((d, i) => rasterize(centre ? centreDrawing(d) : d, x, i * DRAW_PIXELS));
  return x;
}

/* ---------- Sample drawings ---------- */

export const SAMPLE_SHAPES = ["circle", "triangle", "square"] as const;
export type SampleShape = (typeof SAMPLE_SHAPES)[number] | "zigzag" | "spiral";
export interface Placement {
  /** Centre and radius, in pad units. */
  cx: number;
  cy: number;
  r: number;
}

/** One wobbly, hand-like drawing of a shape, made by a formula. */
export function sampleDrawing(shape: SampleShape, rng: () => number, at?: Placement): Drawing {
  const between = (a: number, b: number) => a + (b - a) * rng();
  const r = at?.r ?? between(0.2, 0.38);
  const cx = at?.cx ?? between(r + 0.05, 0.95 - r), cy = at?.cy ?? between(r + 0.05, 0.95 - r);
  const turn = between(-0.35, 0.35), sx = between(0.82, 1), sy = between(0.82, 1);
  const w1 = between(0, 6.3), w2 = between(0, 6.3), wobble = between(0.01, 0.05);
  /** Unit shape to pad: wobble, stretch, turn, scale, move. */
  const place = (x: number, y: number, t: number): Point => {
    const u = (x + wobble * Math.sin(t * 7 + w1)) * sx, v = (y + wobble * Math.sin(t * 5 + w2)) * sy;
    const c = Math.cos(turn), s = Math.sin(turn);
    return [cx + r * (u * c - v * s), cy + r * (u * s + v * c)];
  };
  const curve = (n: number, f: (t: number) => [number, number]) =>
    [Array.from({ length: n + 1 }, (_, i) => place(...f(i / n), i / n))];

  if (shape === "circle") {
    const start = between(0, 6.3), sweep = between(6, 6.7);
    return curve(28, (t) => [Math.cos(start + sweep * t), Math.sin(start + sweep * t)]);
  }
  if (shape === "spiral") {
    const start = between(0, 6.3);
    return curve(40, (t) => [(0.1 + 0.9 * t) * Math.cos(start + 14 * t), (0.1 + 0.9 * t) * Math.sin(start + 14 * t)]);
  }
  const corners: [number, number][] =
    shape === "triangle" ? [[0, -1], [0.92, 0.75], [-0.92, 0.75]]
    : shape === "square" ? [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]
    : [[-1, 0.4], [-0.5, -0.5], [0, 0.4], [0.5, -0.5], [1, 0.4]];
  const c = corners.map(([x, y]) => [x + between(-0.12, 0.12), y + between(-0.12, 0.12)] as [number, number]);
  if (shape !== "zigzag") {
    // Start at any corner, and close the outline almost exactly.
    const k = Math.floor(rng() * c.length);
    c.push(...c.splice(0, k));
    c.push([c[0][0] + between(-0.08, 0.08), c[0][1] + between(-0.08, 0.08)]);
  }
  const sides = c.length - 1;
  return curve(sides * 8, (t) => {
    const i = Math.min(sides - 1, Math.floor(t * sides)), f = t * sides - i;
    return [c[i][0] + (c[i + 1][0] - c[i][0]) * f, c[i][1] + (c[i + 1][1] - c[i][1]) * f];
  });
}

/* ---------- The network ---------- */

// Default: 8 filters of 6 x 6, step 2 -> 12 x 12 x 8, max pool 2 -> 6 x 6 x 8 = 288, hidden 24, then one score per label.
// A net can say its own filter and hidden counts (f, h); a net that does not gets these.
const K = 6, STEP = 2, C = 12, POOLED = 6, DEF_F = 8, DEF_H = 24;

type Floats = Float32Array | Float64Array;
export interface DrawNet {
  /** How many labels it chooses between. */
  k: number;
  /** Every weight, in one block: filters, filter biases, hidden weights, hidden biases, label weights, label biases. */
  p: Floats;
  /** Filters (default 8). */
  f?: number;
  /** Hidden units (default 24). */
  h?: number;
}

/** Where each block starts in p, for k labels, f filters and h hidden units. */
interface Layout { k: number; f: number; h: number; FLAT: number; CB: number; HW: number; HB: number; OW: number }
function layout(k: number, f: number, h: number): Layout {
  const FLAT = POOLED * POOLED * f, CB = f * K * K, HW = CB + f, HB = HW + FLAT * h, OW = HB + h;
  return { k, f, h, FLAT, CB, HW, HB, OW };
}
export const paramCount = (k: number, f = DEF_F, h = DEF_H) => { const L = layout(k, f, h); return L.OW + h * k + k; };

export function createNet(k: number, seed: number, precision: 32 | 64 = 32, f = DEF_F, h = DEF_H): DrawNet {
  const L = layout(k, f, h), n = paramCount(k, f, h), p = precision === 64 ? new Float64Array(n) : new Float32Array(n), rng = drawRng(seed);
  const fill = (from: number, to: number, scale: number) => { for (let i = from; i < to; i++) p[i] = (rng() * 2 - 1) * scale; };
  fill(0, L.CB, Math.sqrt(6 / (K * K)) * 0.6);
  p.fill(0.01, L.CB, L.HW);
  fill(L.HW, L.HB, Math.sqrt(6 / L.FLAT));
  p.fill(0.01, L.HB, L.OW);
  fill(L.OW, L.OW + h * k, Math.sqrt(3 / h));
  return { k, p, f, h };
}

/** Working memory for one pass, reused between passes. */
interface Scratch extends Layout { flat: Float64Array; from: Int32Array; hidden: Float64Array; out: Float64Array; dh: Float64Array }
const scratchFor = (net: DrawNet): Scratch => {
  const L = layout(net.k, net.f ?? DEF_F, net.h ?? DEF_H);
  return { ...L, flat: new Float64Array(L.FLAT), from: new Int32Array(L.FLAT), hidden: new Float64Array(L.h), out: new Float64Array(L.k), dh: new Float64Array(L.h) };
};

/** Leaves the raw scores in s.out. */
function forward({ p }: DrawNet, x: Floats, o: number, s: Scratch) {
  const { k, f: nf, h: nh, FLAT, CB, HW, HB, OW, flat, from, hidden, out } = s;
  for (let f = 0; f < nf; f++) {
    const w = f * K * K, bias = p[CB + f];
    for (let gy = 0; gy < POOLED; gy++) for (let gx = 0; gx < POOLED; gx++) {
      let best = -Infinity, at = 0;
      for (let q = 0; q < 4; q++) {
        const top = o + (gy * 2 + (q >> 1)) * STEP * DRAW_SIZE + (gx * 2 + (q & 1)) * STEP;
        let sum = bias;
        for (let ky = 0; ky < K; ky++) {
          const row = top + ky * DRAW_SIZE, wr = w + ky * K;
          for (let kx = 0; kx < K; kx++) sum += p[wr + kx] * x[row + kx];
        }
        if (sum > best) { best = sum; at = top; }
      }
      const i = (gy * POOLED + gx) * nf + f;
      flat[i] = best > 0 ? best : 0;
      from[i] = at - o;
    }
  }
  for (let h = 0; h < nh; h++) {
    let sum = p[HB + h];
    const w = HW + h * FLAT;
    for (let i = 0; i < FLAT; i++) sum += p[w + i] * flat[i];
    hidden[h] = sum > 0 ? sum : 0;
  }
  for (let c = 0; c < k; c++) {
    let sum = p[OW + nh * k + c];
    for (let h = 0; h < nh; h++) sum += p[OW + c * nh + h] * hidden[h];
    out[c] = sum;
  }
}

/** Raw scores to shares that add up to 1, in place. */
function softmax(v: Float64Array) {
  let max = -Infinity, sum = 0;
  for (const a of v) if (a > max) max = a;
  for (let i = 0; i < v.length; i++) sum += v[i] = Math.exp(v[i] - max);
  for (let i = 0; i < v.length; i++) v[i] /= sum;
}

/** Cross-entropy loss of one drawing; adds its gradient, times `scale`, to g. */
function backward(net: DrawNet, x: Floats, o: number, y: number, g: Floats, scale: number, s: Scratch): number {
  const { p } = net, { k, f: nf, h: nh, FLAT, CB, HW, HB, OW, flat, from, hidden, out, dh } = s;
  forward(net, x, o, s);
  softmax(out);
  const loss = -Math.log(Math.max(out[y], 1e-12));
  dh.fill(0);
  for (let c = 0; c < k; c++) {
    const d = (out[c] - (c === y ? 1 : 0)) * scale;
    g[OW + nh * k + c] += d;
    for (let h = 0; h < nh; h++) { g[OW + c * nh + h] += d * hidden[h]; dh[h] += d * p[OW + c * nh + h]; }
  }
  for (let h = 0; h < nh; h++) {
    if (hidden[h] <= 0) { dh[h] = 0; continue; }
    g[HB + h] += dh[h];
    const w = HW + h * FLAT, d = dh[h];
    for (let i = 0; i < FLAT; i++) g[w + i] += d * flat[i];
  }
  for (let i = 0; i < FLAT; i++) {
    if (flat[i] <= 0) continue;
    let d = 0;
    for (let h = 0; h < nh; h++) d += dh[h] * p[HW + h * FLAT + i];
    const f = i % nf, top = o + from[i], w = f * K * K;
    g[CB + f] += d;
    for (let ky = 0; ky < K; ky++) for (let kx = 0; kx < K; kx++) g[w + ky * K + kx] += d * x[top + ky * DRAW_SIZE + kx];
  }
  return loss;
}

/** Loss and gradient of one drawing. Training uses the same code; this is the entry the tests check. */
export function lossAndGradient(net: DrawNet, x: Floats, y: number): { loss: number; gradient: Float64Array } {
  const gradient = new Float64Array(net.p.length);
  return { loss: backward(net, x, 0, y, gradient, 1, scratchFor(net)), gradient };
}

/** One share per label; they always add up to 1, whatever was drawn. */
export function classify(net: DrawNet, x: Floats, offset = 0): number[] {
  const s = scratchFor(net);
  forward(net, x, offset, s);
  softmax(s.out);
  return [...s.out];
}

/** Every unit's value for one drawing (the home page hero draws them): the pooled filters, the hidden layer, the shares. */
export function activations(net: DrawNet, x: Floats): { flat: Float64Array; hidden: Float64Array; shares: number[] } {
  const s = scratchFor(net);
  forward(net, x, 0, s);
  softmax(s.out);
  return { flat: s.flat, hidden: s.hidden, shares: [...s.out] };
}
// The two below repeat layout()'s arithmetic without allocating, because the page calls them in loops.
/** How strongly filter value `i` feeds hidden unit `h`. */
export function flatToHidden(net: DrawNet, i: number, h: number) {
  const f = net.f ?? DEF_F, FLAT = POOLED * POOLED * f, HW = f * K * K + f;
  return net.p[HW + h * FLAT + i];
}
/** How strongly hidden unit `h` feeds label `c`. */
export function hiddenToLabel(net: DrawNet, h: number, c: number) {
  const f = net.f ?? DEF_F, nh = net.h ?? DEF_H, HB = f * K * K + f + POOLED * POOLED * f * nh, OW = HB + nh;
  return net.p[OW + c * nh + h];
}

export const topIndex = (v: ArrayLike<number>) => {
  let b = 0;
  for (let i = 1; i < v.length; i++) if (v[i] > v[b]) b = i;
  return b;
};

/**
 * What the choice rested on: hide a 4 x 4 patch, ask again, and record how far the winning label's lead
 * fell. One value per pixel, 0 to 1 against the largest fall; all zero if hiding never lowered the lead.
 */
export function occlusionMap(net: DrawNet, x: Floats): Float32Array {
  const s = scratchFor(net), copy = Float32Array.from(x), map = new Float32Array(DRAW_PIXELS), hits = new Uint8Array(DRAW_PIXELS);
  forward(net, copy, 0, s);
  const win = topIndex(s.out);
  const lead = () => {
    let other = -Infinity;
    for (let c = 0; c < s.k; c++) if (c !== win && s.out[c] > other) other = s.out[c];
    return s.out[win] - other;
  };
  const full = lead(), P = 4;
  for (let y = 0; y <= DRAW_SIZE - P; y += 2) for (let x0 = 0; x0 <= DRAW_SIZE - P; x0 += 2) {
    let ink = 0;
    for (let i = 0; i < P * P; i++) { const o = (y + (i >> 2)) * DRAW_SIZE + x0 + (i & 3); ink += copy[o]; copy[o] = 0; }
    let drop = 0;
    if (ink > 0) { forward(net, copy, 0, s); drop = full - lead(); }
    for (let i = 0; i < P * P; i++) { const o = (y + (i >> 2)) * DRAW_SIZE + x0 + (i & 3); copy[o] = x[o]; map[o] += drop; hits[o]++; }
  }
  let max = 0;
  for (let i = 0; i < DRAW_PIXELS; i++) { map[i] = x[i] > 0 ? Math.max(0, map[i] / hits[i]) : 0; if (map[i] > max) max = map[i]; }
  if (max > 1e-6) for (let i = 0; i < DRAW_PIXELS; i++) map[i] /= max;
  else map.fill(0);
  return map;
}

/* ---------- Training ---------- */

/** Holds back a quarter of each label for testing (none from a label with three or fewer). */
export function splitExamples(y: ArrayLike<number>, k: number, seed: number): { train: number[]; test: number[] } {
  const rng = drawRng(seed), train: number[] = [], test: number[] = [];
  for (let c = 0; c < k; c++) {
    const own: number[] = [];
    for (let i = 0; i < y.length; i++) if (y[i] === c) own.push(i);
    shuffle(own, rng);
    const hold = Math.floor(own.length / 4);
    test.push(...own.slice(0, hold));
    train.push(...own.slice(hold));
  }
  return { train, test };
}
function shuffle(a: number[], rng: () => number) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
}

export interface TrainJob {
  /** Pixels of every drawing, one after another. */
  x: Float32Array;
  y: Uint8Array;
  k: number;
  /** Which drawings to learn from, and which to only test on. */
  train: number[];
  test: number[];
  seed: number;
}
export interface TrainRound { round: number; rounds: number; loss: number; right: number; tested: number }
export interface TrainResult { weights: Float32Array; /** Its choice for each held-back drawing, in the order of job.test. */ guesses: number[] }

const BATCH = 8;
/** More passes over a small set, fewer over a big one: about the same number of steps either way. */
export const roundsFor = (n: number) => Math.min(80, Math.max(25, Math.ceil(300 / Math.ceil(n / BATCH))));

/**
 * Trains step by step (Adam). Yields after every small batch, with a report at the end of each round, so the
 * caller decides when to pause: a worker runs straight through, the main thread stops every few milliseconds.
 */
export function* trainSteps(job: TrainJob): Generator<TrainRound | null, TrainResult, void> {
  const { x, y, k, train, test, seed } = job;
  const net = createNet(k, seed), p = net.p, n = p.length, s = scratchFor(net), rng = drawRng(seed ^ 0x9e3779b9);
  const g = new Float32Array(n), m = new Float32Array(n), v = new Float32Array(n);
  const order = [...train], rounds = roundsFor(train.length);
  let step = 0;
  const ask = (i: number) => { forward(net, x, i * DRAW_PIXELS, s); return topIndex(s.out); };
  for (let round = 1; round <= rounds; round++) {
    shuffle(order, rng);
    let total = 0;
    for (let b = 0; b < order.length; b += BATCH) {
      const end = Math.min(order.length, b + BATCH);
      g.fill(0);
      for (let i = b; i < end; i++) total += backward(net, x, order[i] * DRAW_PIXELS, y[order[i]], g, 1 / (end - b), s);
      step++;
      const lr = (0.004 * Math.sqrt(1 - 0.999 ** step)) / (1 - 0.9 ** step);
      for (let i = 0; i < n; i++) {
        const d = g[i];
        m[i] += 0.1 * (d - m[i]);
        v[i] += 0.001 * (d * d - v[i]);
        p[i] -= (lr * m[i]) / (Math.sqrt(v[i]) + 1e-7);
      }
      yield null;
    }
    let right = 0;
    for (const i of test) if (ask(i) === y[i]) right++;
    yield { round, rounds, loss: order.length ? total / order.length : 0, right, tested: test.length };
  }
  return { weights: p as Float32Array, guesses: test.map(ask) };
}

/* ---------- The bias experiment ---------- */

export type SkewKind = "size" | "place";
/** "seen" is the group the skewed model trains on; "missing" is the one left out of its examples. */
export type SkewGroup = "seen" | "missing";

/** Sample circles (0) and triangles (1), half each, all from one group. Sizes and places are kept: use toPixels(d, false). */
export function skewSet(kind: SkewKind, group: SkewGroup, n: number, seed: number): { drawings: Drawing[]; y: Uint8Array } {
  const rng = drawRng(seed), between = (a: number, b: number) => a + (b - a) * rng();
  const y = Uint8Array.from({ length: n }, (_, i) => i % 2);
  const drawings = Array.from(y, (c) => {
    let at: Placement;
    if (kind === "size") {
      const r = group === "seen" ? between(0.15, 0.2) : between(0.34, 0.42);
      // Both sizes sit near the middle, so size is the only thing that differs.
      at = { r, cx: between(0.45, 0.55), cy: between(0.45, 0.55) };
    } else {
      const corner = group === "seen" ? 0 : 1 + Math.floor(rng() * 3), r = between(0.14, 0.19), near = () => between(0.22, 0.3);
      at = { r, cx: corner & 1 ? 1 - near() : near(), cy: corner & 2 ? 1 - near() : near() };
    }
    return sampleDrawing(SAMPLE_SHAPES[c], rng, at);
  });
  return { drawings, y };
}
