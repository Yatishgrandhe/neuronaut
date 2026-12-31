// Turns the trained hero weights into the app's files:
//   node scripts/hero-net/export.mjs <weights.json> <folder with <name>.ndjson and out/test.bin>
// 1. quantises every block to int8, one scale per block, into src/lib/hero-net.ts;
// 2. reloads that file and classifies the held-back drawings (out/test.bin) with core's classify;
// 3. picks three clean drawings per shape from the held-back set into src/lib/hero-drawings.ts.
import { readFileSync, statSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as D from "../../../../packages/core/src/draw-net.ts";

const here = dirname(fileURLToPath(import.meta.url));
const LIB = join(here, "../../src/lib");
const NAMES = ["circle", "triangle", "square", "star", "moon", "cloud", "lightning", "house", "smiley face", "fish", "umbrella", "flower"];
const TEST = 700, PER = 3, MIN_SHARE = 0.97;
const [weightsPath, dataDir] = process.argv.slice(2);
if (!weightsPath || !dataDir) throw new Error("usage: export.mjs <weights.json> <data folder>");

/* ---------- 1. weights to int8 ---------- */
const w = JSON.parse(readFileSync(weightsPath, "utf8"));
const { f, h, k } = w;
const expect = [f * 36, f, h * f * 36, h, k * h, k];
if (w.blocks.length !== 6 || w.blocks.some((b, i) => b.length !== expect[i])) throw new Error("weights do not match the block sizes");
const n = D.paramCount(k, f, h);
const cuts = [0];
for (const len of expect) cuts.push(cuts.at(-1) + len);
if (cuts.at(-1) !== n) throw new Error(`blocks add up to ${cuts.at(-1)}, net has ${n}`);

const q = new Int8Array(n), scales = [];
w.blocks.forEach((b, c) => {
  let max = 0;
  for (const v of b) max = Math.max(max, Math.abs(v));
  // The scale is written out with its full precision, so the file reloads to exactly these numbers.
  const scale = max > 0 ? max / 127 : 1;
  scales.push(scale);
  for (let i = 0; i < b.length; i++) q[cuts[c] + i] = Math.max(-127, Math.min(127, Math.round(b[i] / scale)));
});
// Same arithmetic as heroNet() in the written file: int8 times its block's scale, stored as Float32.
const p = new Float32Array(n);
for (let c = 0; c < 6; c++) for (let i = cuts[c]; i < cuts[c + 1]; i++) p[i] = q[i] * scales[c];
const net = { k, f, h, p };

/* ---------- 2. held-back share ---------- */
const testDir = join(dataDir, "out");
const bin = readFileSync(join(testDir, "test.bin"));
const labels = readFileSync(join(testDir, "test.labels"));
const PIX = D.DRAW_PIXELS;
if (bin.length !== labels.length * PIX) throw new Error("test.bin and test.labels do not match");
const x = Float32Array.from(bin, (v) => v / 255);
const shareOf = (net, x, labels) => {
  let right = 0;
  for (let i = 0; i < labels.length; i++) if (D.topIndex(D.classify(net, x, i * PIX)) === labels[i]) right++;
  return right / labels.length;
};
const share = shareOf(net, x, labels);
const held = Math.floor(share * 100 + 1e-9) / 100;
console.log(`held-back right: ${(share * 100).toFixed(2)}% of ${labels.length} (weights file says ${w.right}); HELD_BACK_RIGHT ${held}`);
if (Math.abs(held - w.right) > 0.01 + 1e-9) throw new Error(`HELD_BACK_RIGHT ${held} is more than 0.01 from right ${w.right}`);

/* ---------- write hero-net.ts ---------- */
const bytes = Buffer.from(q.buffer).toString("base64");
const netFile = join(LIB, "hero-net.ts");
writeFileSync(netFile, `/** Written by scripts/hero-net/export.mjs from the trained weights: int8 per block, one scale per block. */
import type { DrawNet } from "@neuronaut/core";

export const NAMES = [${NAMES.map((s) => JSON.stringify(s)).join(", ")}] as const;
/** Share right on the held-back drawings (never trained on), rounded down. */
export const HELD_BACK_RIGHT = ${held};
const CUTS = [${cuts.join(",")}];
const SCALES = [${scales.map(String).join(",")}];
const W = "${bytes}";

export function heroNet(): DrawNet {
  const b = atob(W);
  const p = new Float32Array(b.length);
  for (let i = 0, c = 0; i < p.length; i++) {
    while (i >= CUTS[c + 1]) c++;
    p[i] = ((b.charCodeAt(i) << 24) >> 24) * SCALES[c];
  }
  return { k: ${k}, f: ${f}, h: ${h}, p };
}
`);

/* ---------- reload it and check ---------- */
const mod = await import(pathToFileURL(netFile).href);
const reloaded = mod.heroNet();
if (reloaded.k !== k || reloaded.f !== f || reloaded.h !== h || reloaded.p.length !== n) throw new Error("reloaded net has the wrong size");
const share2 = shareOf(reloaded, x, labels);
if (share2 !== share) throw new Error(`reloaded share ${share2} differs from ${share}`);
if (mod.HELD_BACK_RIGHT !== held) throw new Error("HELD_BACK_RIGHT did not reload");
console.log(`reloaded hero-net.ts: same share (${(share2 * 100).toFixed(2)}%)`);

/* ---------- 3. example drawings ---------- */
// The same reading of the ndjson as data.mjs load(): recognized drawings with at least one stroke of 2+ points, in file order.
const picked = {};
NAMES.forEach((name, y) => {
  const file = join(dataDir, `${name.replace(" ", "_")}.ndjson`);
  const rows = readFileSync(file, "utf8").split("\n").slice(0, -1);
  const heldList = [];
  for (const r of rows) {
    if (heldList.length >= TEST) break;
    let o; try { o = JSON.parse(r); } catch { continue; }
    if (o.recognized && o.drawing.some((s) => s[0].length > 1)) heldList.push(o);
  }
  const found = [];
  for (const o of heldList) {
    const strokes = o.drawing.length, points = o.drawing.reduce((a, s) => a + s[0].length, 0);
    if (strokes < 1 || strokes > 6 || points < 12 || points > 70) continue;
    const d = o.drawing.map(([xs, ys]) => xs.map((v, i) => [v / 255, ys[i] / 255]));
    const pix = Uint8Array.from(D.rasterize(D.centreDrawing(d)), (v) => Math.round(v * 255));
    const shares = D.classify(net, Float32Array.from(pix, (v) => v / 255));
    if (D.topIndex(shares) === y && shares[y] > MIN_SHARE) {
      found.push(o.drawing.map(([xs, ys]) => xs.flatMap((v, i) => [v, ys[i]])));
      if (found.length === PER) break;
    }
  }
  if (found.length < PER) throw new Error(`${name}: only ${found.length} clean drawings in the held-back ${heldList.length}`);
  picked[name] = found;
  console.log(name, "picked", found.map((d) => `${d.length} strokes`).join(", "));
});
const keyOf = (name) => (/^[a-z]+$/.test(name) ? name : JSON.stringify(name));
const drawingsFile = join(LIB, "hero-drawings.ts");
writeFileSync(drawingsFile, `/** Written by scripts/hero-net/export.mjs: ${PER} real drawings per shape the network gets right, from the held-back set.
 * Each drawing is a list of strokes; each stroke is flat [x0, y0, x1, y1, ...] on a 0 to 255 grid. */
import type { NAMES } from "./hero-net";

export const DRAWINGS: Record<(typeof NAMES)[number], number[][][]> = {
${NAMES.map((name) => `  ${keyOf(name)}: ${JSON.stringify(picked[name])},`).join("\n")}
};
`);

/* ---------- check the drawings reload and still read right ---------- */
const drawings = (await import(pathToFileURL(drawingsFile).href)).DRAWINGS;
NAMES.forEach((name, y) => {
  for (const flat of drawings[name]) {
    const d = flat.map((s) => { const pts = []; for (let i = 0; i < s.length; i += 2) pts.push([s[i] / 255, s[i + 1] / 255]); return pts; });
    const pix = Uint8Array.from(D.rasterize(D.centreDrawing(d)), (v) => Math.round(v * 255));
    const s = D.classify(net, Float32Array.from(pix, (v) => v / 255));
    if (D.topIndex(s) !== y || s[y] <= MIN_SHARE) throw new Error(`${name} example no longer reads right`);
  }
});
const size = (f) => statSync(f).size;
console.log(`hero-net.ts ${size(netFile)} bytes, hero-drawings.ts ${size(drawingsFile)} bytes`);
