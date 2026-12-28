#!/usr/bin/env node
/**
 * Turns rendered frames into the files the site serves.
 *   node encode.mjs [stills] [hero] [film] [loops]    (all four when none is named)
 * Reads ./out, writes public/art, public/hero and public/film. Needs ffmpeg and cwebp. One file at a time.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, symlinkSync } from "node:fs";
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
function loop(dir, dest, width, vp9, h264, more = []) {
  const scale = `scale=${width}:-2:flags=lanczos`;
  const input = ["-y", "-loglevel", "error", "-threads", "4", "-framerate", "24", "-i", join(dir, "%04d.png"), "-an"];
  const color = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"];
  const vf = `${scale}:out_color_matrix=bt709,format=yuv420p`;
  execFileSync("ffmpeg", [...input, "-vf", vf, ...color, ...more, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", String(vp9), "-row-mt", "1", "-deadline", "good", "-cpu-used", "1", `${dest}.webm`]);
  execFileSync("ffmpeg", [...input, "-vf", vf, ...color, ...more, "-c:v", "libx264", "-preset", "slow", "-crf", String(h264), "-movflags", "+faststart", `${dest}.mp4`]);
  console.log(dest.split("/").pop(), `${kb(`${dest}.webm`)}K webm, ${kb(`${dest}.mp4`)}K mp4`);
}

for (const d of ["art/loop", "hero", "film/wide", "film/tall"]) mkdirSync(join(PUB, d), { recursive: true });

if (doing("stills")) for (const id of readdirSync(join(OUT, "still"))) await picture(join(OUT, "still", id, "0000.png"), join(PUB, "art", id), [480, 960, 1440], 78, 90);

// Four turns of 108 frames. Each turn's answer is up at frame 84; the clip starts on the first one, which is
// also the still picture, and has a key frame wherever hero-stage.tsx may jump to.
if (doing("hero"))
  for (const [name, tall] of [["hero", ""], ["hero-tall", "-tall"]]) {
    const dir = join(OUT, name);
    const all = frames(dir);
    if (all.length !== 432) throw new Error(`${name}: ${all.length} of 432 frames`);
    const widths = tall ? [600, 900] : [960, 1440, 1920];
    for (let i = 0; i < 4; i++) await picture(join(dir, all[i * 108 + 84]), join(PUB, `hero/turn${i}${tall}`), i ? [tall ? 900 : 1440] : widths, 76, 88);
    const turned = join(OUT, `${name}-turned`);
    rmSync(turned, { recursive: true, force: true });
    mkdirSync(turned);
    all.forEach((_, n) => symlinkSync(join(dir, all[(n + 84) % 432]), join(turned, `${String(n).padStart(4, "0")}.png`)));
    const keys = ["-force_key_frames", "0,1,5.5,10,14.5"];
    if (tall) loop(turned, join(PUB, "hero/turns-tall"), 900, 34, 24, keys);
    else {
      loop(turned, join(PUB, "hero/turns"), 1920, 32, 23, keys);
      loop(turned, join(PUB, "hero/turns-sm"), 1280, 33, 24, keys);
    }
    rmSync(turned, { recursive: true });
  }

if (doing("film"))
  for (const set of ["wide", "tall"]) {
    let total = 0;
    for (const f of frames(join(OUT, set))) {
      const dest = join(PUB, "film", set, `${f.slice(1, 4)}.webp`);
      const q = f === "0000.png" ? "92" : "70"; // the first frame is the poster
      execFileSync("cwebp", ["-quiet", "-q", q, "-m", "6", "-sharp_yuv", join(OUT, set, f), "-o", dest]);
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
