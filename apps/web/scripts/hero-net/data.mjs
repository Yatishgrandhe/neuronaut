// Turns real people's drawings (Google Quick, Draw!, CC BY 4.0) into the 28 x 28 pixels the hero's network sees.
//   node scripts/hero-net/data.mjs <folder with circle.ndjson ...> <out folder>
// The pixels come from the same code the page uses (packages/core/src/draw-net.ts), so training and use match.
import { closeSync, openSync, readFileSync, writeFileSync, writeSync } from "node:fs";
import { join } from "node:path";
import * as D from "../../../../packages/core/src/draw-net.ts";

export const NAMES = ["circle", "triangle", "square", "star", "moon", "cloud", "lightning", "house", "smiley face", "fish", "umbrella", "flower"];
const [dir, out] = process.argv.slice(2);
const TRAIN = 14000, TEST = 700, COPIES = 2;
const rng = D.drawRng(20261231), between = (a, b) => a + (b - a) * rng();

function load(name) {
  const rows = readFileSync(join(dir, `${name.replace(" ", "_")}.ndjson`), "utf8").split("\n").slice(0, -1);
  const list = [];
  for (const r of rows) {
    if (list.length >= TRAIN + TEST) break;
    let o; try { o = JSON.parse(r); } catch { continue; }
    if (o.recognized && o.drawing.some((s) => s[0].length > 1)) list.push(o.drawing.map(([x, y]) => x.map((v, i) => [v / 255, y[i] / 255])));
  }
  return list;
}
/** The same drawing as another hand might make it: turned, leaned, stretched, shaky, or not quite finished. */
function another(d) {
  const t = between(-0.3, 0.3), c = Math.cos(t), n = Math.sin(t), kx = between(0.75, 1.3), sh = between(-0.15, 0.15), j = between(0, 0.012);
  let s = d.map((l) => l.map(([x, y]) => { const u = (x - 0.5) * kx + (y - 0.5) * sh, v = y - 0.5; return [u * c - v * n + 0.5 + between(-j, j), u * n + v * c + 0.5 + between(-j, j)]; }));
  if (rng() < 0.3) { const l = s.at(-1); s = [...s.slice(0, -1), l.slice(0, Math.max(2, Math.ceil(l.length * between(0.8, 1))))]; }
  return s;
}
const files = { train: openSync(join(out, "train.bin"), "w"), test: openSync(join(out, "test.bin"), "w") }, labels = { train: [], test: [] };
const put = (kind, d, y) => {
  const p = D.rasterize(D.centreDrawing(d));
  writeSync(files[kind], Uint8Array.from(p, (v) => Math.round(v * 255)));
  labels[kind].push(y);
};
const plain = ["circle", "triangle", "square"];
NAMES.forEach((name, y) => {
  const all = load(name);
  const held = all.splice(0, TEST); // never trained on
  held.forEach((d) => put("test", d, y));
  for (const d of all) { put("train", d, y); for (let i = 1; i < COPIES; i++) put("train", another(d), y); }
  if (plain.includes(name)) for (let i = 0; i < 2500; i++) put("train", another(D.sampleDrawing(name, rng)), y);
  console.log(name, all.length, "to learn from,", held.length, "held back");
});
for (const k of ["train", "test"]) { closeSync(files[k]); writeFileSync(join(out, `${k}.labels`), Uint8Array.from(labels[k])); }
