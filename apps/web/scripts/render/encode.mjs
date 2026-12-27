#!/usr/bin/env node
/**
 * Turns rendered frames into the files the site serves.
 *   node encode.mjs [stills] [hero] [film] [loops]    (all four when none is named)
 * Reads ./out, writes public/art, public/hero and public/film. Needs ffmpeg and cwebp. One file at a time.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const store = join(here, "../../../../node_modules/.pnpm");
// sharp comes with Next.js; pnpm does not link it at the top level.
const found = readdirSync(store).find((d) => d.startsWith("sharp@"));
if (!found) throw new Error("sharp not found. Run pnpm install first.");
const sharp = createRequire(import.meta.url)(join(store, found, "node_modules/sharp"));
sharp.concurrency(2);

const OUT = join(here, "out");
const PUB = join(here, "../../public");
const want = process.argv.slice(2);
const doing = (name) => want.length === 0 || want.includes(name);
const kb = (f) => Math.round(statSync(f).size / 1024);
const frames = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".png")).sort() : []);

async function picture(src, dest, widths, avif, webp) {
  const sizes = [];
  for (const w of widths) {
    const img = sharp(src).removeAlpha().resize(w, null, { kernel: "lanczos3" });
    await img.clone().avif({ quality: avif, effort: 6 }).toFile(`${dest}-${w}.avif`);
    await img.clone().webp({ quality: webp, effort: 6 }).toFile(`${dest}-${w}.webp`);
    sizes.push(`${w}: ${kb(`${dest}-${w}.avif`)}K avif, ${kb(`${dest}-${w}.webp`)}K webp`);
  }
  console.log(dest.split("/").pop(), sizes.join("; "));
}

/** One seamless loop as .webm (VP9) and .mp4 (H.264, for browsers without VP9). */
function loop(dir, dest, width, vp9, h264) {
  const scale = `scale=${width}:-2:flags=lanczos`;
  const input = ["-y", "-loglevel", "error", "-threads", "4", "-framerate", "24", "-i", join(dir, "%04d.png"), "-an"];
  const color = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"];
  const vf = `${scale}:out_color_matrix=bt709,format=yuv420p`;
  execFileSync("ffmpeg", [...input, "-vf", vf, ...color, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", String(vp9), "-row-mt", "1", "-deadline", "good", "-cpu-used", "1", `${dest}.webm`]);
  execFileSync("ffmpeg", [...input, "-vf", vf, ...color, "-c:v", "libx264", "-preset", "slow", "-crf", String(h264), "-movflags", "+faststart", `${dest}.mp4`]);
  console.log(dest.split("/").pop(), `${kb(`${dest}.webm`)}K webm, ${kb(`${dest}.mp4`)}K mp4`);
}

for (const d of ["art/loop", "hero", "film/wide", "film/tall"]) mkdirSync(join(PUB, d), { recursive: true });

if (doing("stills")) for (const id of readdirSync(join(OUT, "still"))) await picture(join(OUT, "still", id, "0000.png"), join(PUB, "art", id), [480, 960, 1440], 78, 90);

if (doing("hero")) {
  const dir = join(OUT, "hero");
  await picture(join(dir, "0000.png"), join(PUB, "hero/network"), [960, 1440, 1920], 76, 88);
  loop(dir, join(PUB, "hero/network"), 1920, 27, 20);
  loop(dir, join(PUB, "hero/network-sm"), 1280, 28, 21);
}

if (doing("film"))
  for (const set of ["wide", "tall"]) {
    let total = 0;
    for (const f of frames(join(OUT, set))) {
      const dest = join(PUB, "film", set, `${f.slice(1, 4)}.webp`);
      execFileSync("cwebp", ["-quiet", "-q", "72", "-m", "6", "-sharp_yuv", join(OUT, set, f), "-o", dest]);
      total += kb(dest);
    }
    console.log(set, `${total}K`);
  }

if (doing("loops"))
  for (const id of readdirSync(join(OUT, "loop"))) {
    const n = frames(join(OUT, "loop", id)).length;
    if (n < 120) console.error(`${id}: ${n} of 120 frames, skipped`);
    else loop(join(OUT, "loop", id), join(PUB, "art/loop", id), 1080, 30, 22);
  }
