#!/usr/bin/env node
/**
 * Turns rendered frames into the files the site serves.
 *   node encode.mjs [stills] [hero] [film] [pack] [loops]    (all when none is named; film includes pack)
 * Reads ./out, writes public/art, public/hero and public/film. Needs ffmpeg and cwebp. One file at a time.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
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

for (const d of ["art/loop", "hero", "film/wide-480", "film/tall-480"]) mkdirSync(join(PUB, d), { recursive: true });

// The lesson pictures are written to out/art-new first and copied over public/art only when a whole set is there,
// so the site never shows a mix (all.sh).
const ART = join(OUT, "art-new");
if (doing("stills")) {
  mkdirSync(ART, { recursive: true });
  for (const f of readdirSync(join(OUT, "art/still")).filter((f) => f.endsWith(".png")).sort()) await picture(join(OUT, "art/still", f), join(ART, f.slice(0, -4)), [480, 960, 1440], 74, 88);
}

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
  for (const set of ["wide-480", "tall-480"]) {
    let total = 0;
    for (const f of frames(join(OUT, set))) {
      const dest = join(PUB, "film", set, `${f.slice(1, 4)}.webp`);
      const q = f === "0000.png" ? "90" : "56"; // the first frame is the poster
      execFileSync("cwebp", ["-quiet", "-q", q, "-m", "6", "-sharp_yuv", join(OUT, set, f), "-o", dest]);
      total += kb(dest);
    }
    console.log(set, `${total}K`);
  }

// Every second frame once more, small, in one file: film-engine.ts keeps it all decoded, so there is always a
// right picture to paint. Made from the served frames, so it needs no render. Layout, little endian:
// frame count, each frame's length, then the frames (WebP).
if (doing("film") || doing("pack"))
  for (const [set, width, quality] of [["wide-480", 480, 38], ["tall-480", 240, 35]]) {
    const small = [];
    for (let i = 0; ; i += 2) {
      const from = join(PUB, "film", set, `${String(i).padStart(3, "0")}.webp`);
      if (!existsSync(from)) break;
      small.push(await sharp(from).resize(width).webp({ quality, effort: 6 }).toBuffer());
    }
    const head = Buffer.alloc(4 * (small.length + 1));
    [small.length, ...small.map((b) => b.length)].forEach((n, k) => head.writeUInt32LE(n, k * 4));
    writeFileSync(join(PUB, "film", `${set}.pack`), Buffer.concat([head, ...small]));
    console.log(`${set}.pack`, `${small.length} frames, ${kb(join(PUB, "film", `${set}.pack`))}K`);
  }

// Each lesson loop has a size budget (bytes): about 1.3 times the files it replaced. The quality setting is
// raised one step at a time until both files fit.
const BUDGET = {
  "ask": [207000, 108000], "e1-integrity": [229000, 135000], "e2-citing-ai": [325000, 194000], "e3-bias": [228000, 94000],
  "e4-privacy-impact": [168000, 106000], "f1-what-is-ai": [208000, 135000], "f2-learning-from-data": [258000, 146000],
  "f3-how-llms-work": [191000, 80000], "f4-limits": [150000, 81000], "practice": [382000, 285000], "review": [825000, 651000],
  "t1-prompt-basics": [325000, 160000], "t2-iterate": [305000, 137000], "t3-verify": [418000, 288000], "t4-ai-as-tutor": [209000, 105000],
};

function lessonLoop(dir, dest, [mp4, webm]) {
  const input = ["-y", "-loglevel", "error", "-threads", "4", "-framerate", "24", "-i", join(dir, "%04d.png"), "-an"];
  const color = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"];
  // a light denoise: render noise and fine grain cost more bits than they show
  const vf = "scale=1080:-2:flags=lanczos:out_color_matrix=bt709,hqdn3d=1.5:1.5:5:5,format=yuv420p";
  for (const [ext, max, first, codec] of [
    ["webm", webm, 32, ["-c:v", "libvpx-vp9", "-b:v", "0", "-row-mt", "1", "-deadline", "good", "-cpu-used", "2", "-g", "120"]],
    ["mp4", mp4, 24, ["-c:v", "libx264", "-preset", "slow", "-movflags", "+faststart", "-g", "120"]],
  ])
    for (let crf = first; ; crf += 2) {
      execFileSync("ffmpeg", [...input, "-vf", vf, ...color, ...codec, "-crf", String(crf), `${dest}.${ext}`]);
      if (statSync(`${dest}.${ext}`).size <= max || crf >= (ext === "mp4" ? 36 : 52)) break;
    }
  console.log(dest.split("/").pop(), `${kb(`${dest}.webm`)}K webm, ${kb(`${dest}.mp4`)}K mp4`);
}

if (doing("loops")) {
  mkdirSync(join(ART, "loop"), { recursive: true });
  const only = process.env.LOOP_ONLY;
  for (const id of readdirSync(join(OUT, "art/loop")).sort().filter((d) => !only || d === only)) {
    const n = frames(join(OUT, "art/loop", id)).length;
    if (n < 120) console.error(`${id}: ${n} of 120 frames, skipped`);
    else lessonLoop(join(OUT, "art/loop", id), join(ART, "loop", id), BUDGET[id]);
  }
}
