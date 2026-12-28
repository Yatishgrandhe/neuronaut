#!/usr/bin/env node
/** node pieces.mjs <dir with pieces.py's PNGs>: writes public/hero/*.webp, adding the lit glow and the contact shadow. */
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const store = join(here, "../../../../node_modules/.pnpm");
const found = readdirSync(store).find((d) => d.startsWith("sharp@"));
if (!found) throw new Error("sharp not found. Run pnpm install first.");
const sharp = createRequire(import.meta.url)(join(store, found, "node_modules/sharp"));
const src = process.argv[2];
const dest = join(here, "../../public/hero");
const webp = { quality: 90, alphaQuality: 100, effort: 6, smartSubsample: true };

/** A soft warm falloff just outside the silhouette, fading to nothing before the edge of the picture. */
async function glow(file) {
  const { data, info } = await sharp(file).extractChannel("alpha").blur(11).raw().toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < data.length; i++) rgba.set([255, 128, 52, Math.round(data[i] * 0.42)], i * 4);
  const halo = await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
  return sharp(halo).composite([{ input: file }]);
}

for (const name of ["ball", "ball-goal", "card", "card-lit"]) await sharp(join(src, `${name}.png`)).webp(webp).toFile(join(dest, `${name}.webp`));
await (await glow(join(src, "ball-lit.png"))).webp(webp).toFile(join(dest, "ball-lit.webp"));

// The contact shadow: a flat ellipse, darkest under the middle.
const W = 512;
const H = 160;
const px = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const d = Math.hypot((x + 0.5 - W / 2) / (W / 2), (y + 0.5 - H / 2) / (H / 2));
    const k = Math.max(0, 1 - d);
    const core = Math.max(0, 1 - d * 1.9);
    px.set([3, 4, 14, Math.round(255 * Math.min(1, 0.62 * k * k * (3 - 2 * k) + 0.25 * core * core))], (y * W + x) * 4);
  }
await sharp(px, { raw: { width: W, height: H, channels: 4 } }).webp(webp).toFile(join(dest, "shadow.webp"));

// a look at them all on the site's midnight
const sheet = await sharp({ create: { width: 1600, height: 1120, channels: 4, background: "#121633" } })
  .composite([
    ...["ball", "ball-lit", "ball-goal"].map((n, i) => ({ input: join(dest, `${n}.webp`), left: 20 + i * 530, top: 0 })),
    { input: join(dest, "card.webp"), left: 0, top: 540 },
    { input: join(dest, "card-lit.webp"), left: 400, top: 660 },
    { input: join(dest, "shadow.webp"), left: 1088, top: 420 },
  ])
  .png()
  .toBuffer();
await sharp(sheet).toFile(join(src, "sheet.png"));
