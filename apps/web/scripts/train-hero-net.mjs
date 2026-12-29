// Trains the small network behind the home page hero and writes its weights (8 bits each) to src/lib/hero-net.ts.
// Same code as the Train page (packages/core/src/draw-net.ts). Run: node scripts/train-hero-net.mjs
import { writeFileSync } from "node:fs";
import * as D from "../../../packages/core/src/draw-net.ts";

const rng = D.drawRng(20261229);
const between = (a, b) => a + (b - a) * rng();
/** Formula drawings, made messier: turned, sheared, stretched, and often not quite closed. */
export function messy(shape) {
  let [s] = D.sampleDrawing(shape, rng);
  if (rng() < 0.5) s = s.slice(0, Math.ceil(s.length * between(0.86, 1)));
  const t = between(-0.3, 0.3), c = Math.cos(t), n = Math.sin(t), kx = between(0.72, 1.25), sh = between(-0.18, 0.18);
  return [s.map(([x, y]) => { const u = (x - 0.5) * kx + (y - 0.5) * sh, v = y - 0.5; return [u * c - v * n + 0.5, u * n + v * c + 0.5]; })];
}
const set = (n) => { const y = Uint8Array.from({ length: n }, (_, i) => i % 3); return { y, x: D.toPixels([...y].map((c) => messy(D.SAMPLE_SHAPES[c])), true) }; };

const N = 4200, a = set(N), all = Array.from({ length: N }, (_, i) => i);
const steps = D.trainSteps({ ...a, k: 3, train: all, test: [], seed: 7 });
let r = steps.next();
while (!r.done) { if (r.value) console.log(r.value.round, r.value.loss.toFixed(4)); r = steps.next(); }
const p = r.value.weights;
// 8 bits per weight, one scale per layer block.
const CUTS = [0, 288, 296, 296 + 288 * 24, 296 + 288 * 24 + 24, 296 + 288 * 24 + 24 + 72, p.length];
const q = new Int8Array(p.length), scales = [];
for (let b = 0; b < 6; b++) {
  let m = 0; for (let i = CUTS[b]; i < CUTS[b + 1]; i++) m = Math.max(m, Math.abs(p[i]));
  const k = m / 127; scales.push(+k.toPrecision(6));
  for (let i = CUTS[b]; i < CUTS[b + 1]; i++) q[i] = Math.round(p[i] / k);
}
const back = Float32Array.from(q, (v, i) => v * scales[CUTS.findIndex((c) => c > i) - 1]);
const net = { k: 3, p: back }, t = set(3000);
let right = 0; for (let i = 0; i < 3000; i++) if (D.topIndex(D.classify(net, t.x, i * D.DRAW_PIXELS)) === t.y[i]) right++;
console.log("new sample drawings right:", right, "of 3000");
const star = [Array.from({ length: 11 }, (_, i) => { const r = i % 2 ? 0.42 : 1, a = -Math.PI / 2 + (i * Math.PI) / 5; return [0.5 + 0.35 * r * Math.cos(a), 0.5 + 0.35 * r * Math.sin(a)]; })];
const odd = { star, heart: [Array.from({ length: 40 }, (_, i) => { const a = (i / 39) * 2 * Math.PI; return [0.5 + 0.02 * 16 * Math.sin(a) ** 3, 0.5 - 0.02 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; })],
  house: [[[.2,.5],[.5,.15],[.8,.5],[.8,.85],[.2,.85],[.2,.5]]], A: [[[.2,.9],[.5,.1],[.8,.9]],[[.32,.6],[.68,.6]]], line: [[[.1,.5],[.9,.5]]], S: [[[.75,.2],[.5,.1],[.25,.25],[.35,.45],[.65,.55],[.75,.75],[.5,.9],[.25,.8]]],
  X: [[[.2,.2],[.8,.8]],[[.8,.2],[.2,.8]]], zigzag: D.sampleDrawing("zigzag", rng), spiral: D.sampleDrawing("spiral", rng) };
for (const [n, d] of Object.entries(odd)) console.log(n.padEnd(8), D.classify(net, D.toPixels([d], true)).map((v, i) => `${D.SAMPLE_SHAPES[i]} ${(v * 100).toFixed(1)}`).join("  "));
writeFileSync(new URL("../src/lib/hero-net.ts", import.meta.url), `/** Written by scripts/train-hero-net.mjs: a network that knows circle, triangle and square, and nothing else. */
const CUTS = ${JSON.stringify(CUTS)};
const SCALES = ${JSON.stringify(scales)};
const W = "${Buffer.from(q.buffer).toString("base64")}";

export function heroNet() {
  const b = atob(W);
  const p = new Float32Array(b.length);
  for (let i = 0, c = 0; i < p.length; i++) {
    while (i >= CUTS[c + 1]) c++;
    p[i] = ((b.charCodeAt(i) << 24) >> 24) * SCALES[c];
  }
  return { k: 3, p };
}
`);
