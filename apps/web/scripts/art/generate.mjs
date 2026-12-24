#!/usr/bin/env node
/**
 * Draws the lesson pictures with Z-Image Turbo (mflux) on this Mac. See README.md.
 *   node generate.mjs --only f1-what-is-ai,review [--seeds 11,12] [--out DIR]
 * One picture per process, so the model leaves memory after each one.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, appendFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const conf = JSON.parse(readFileSync(join(here, "prompts.json"), "utf8"));
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);

const BIN = process.env.MFLUX_BIN ?? "mflux-generate-z-image-turbo";
const QUEUE = (process.env.ART_QUEUE ?? "").split(" ").filter(Boolean); // optional wrapper command shared with other heavy jobs
const START_FREE = Number(process.env.ART_START_FREE ?? 40); // % free memory needed to start
const STOP_FREE = Number(process.env.ART_STOP_FREE ?? 20); // stop the run below this
const OUT = opt("out", process.env.ART_OUT ?? join(homedir(), "neuronaut-art"));
const LOCK = join(tmpdir(), "neuronaut-art.lock");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function freeMemory() {
  const text = spawnSync("memory_pressure", { encoding: "utf8" }).stdout ?? "";
  const found = /free percentage: (\d+)%/.exec(text);
  if (!found) throw new Error("Could not read free memory (memory_pressure, macOS only)");
  return Number(found[1]);
}

function lock() {
  if (existsSync(LOCK)) {
    try {
      process.kill(Number(readFileSync(LOCK, "utf8")), 0);
    } catch {
      rmSync(LOCK, { force: true });
    }
  }
  writeFileSync(LOCK, String(process.pid), { flag: "wx" }); // throws if another run holds it
  process.on("exit", () => rmSync(LOCK, { force: true }));
}

async function drawOne(id, seed) {
  lock();
  for (let i = 0; freeMemory() < START_FREE; i++) {
    if (i === 30) throw new Error(`Less than ${START_FREE}% of memory is free. Not started.`);
    await sleep(10_000);
  }
  const { settings: s, model, style, pictures } = conf;
  const prompt = style.replace("{subject}", pictures[id].prompt);
  const file = join(OUT, `${id}-${seed}.png`);
  const part = join(OUT, `${id}-${seed}.part.png`);
  const flags = ["--model", model.weights, "--steps", s.steps, "--width", s.width, "--height", s.height, "--seed", seed,
    "--mlx-cache-limit-gb", s.mlxCacheLimitGb, "--vae-tiling", ...(s.lowRam ? ["--low-ram"] : []), ...(s.ssdStream ? ["--ssd-stream"] : []),
    "--no-metadata", "--prompt", prompt, "--output", part].map(String);
  const began = Date.now();
  let low = 100;
  let log = "";
  let stopped = false;
  const run = spawn("/usr/bin/time", ["-l", BIN, ...flags], { env: { ...process.env, HF_HUB_OFFLINE: "1" }, detached: true });
  const stop = () => { try { process.kill(-run.pid, "SIGTERM"); } catch { /* already gone */ } };
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => { stop(); process.exit(1); });
  run.stdout.on("data", (d) => (log += d));
  run.stderr.on("data", (d) => (log += d));
  const watch = setInterval(() => {
    const free = freeMemory();
    low = Math.min(low, free);
    if (free < STOP_FREE) { stopped = true; stop(); }
  }, 1000);
  const code = await new Promise((done, fail) => { run.on("close", done); run.on("error", fail); });
  clearInterval(watch);
  if (stopped) throw new Error(`Stopped: free memory fell to ${low}%. Use lighter settings.`);
  if (code || !existsSync(part)) throw new Error(`The model failed:\n${log.slice(-1500)}`);
  renameSync(part, file);
  const row = { id, seed, seconds: Math.round((Date.now() - began) / 100) / 10,
    peakGb: Math.round(Number(/(\d+)\s+peak memory footprint/.exec(log)?.[1] ?? 0) / 1e7) / 100, lowestFree: low };
  appendFileSync(join(OUT, "runs.jsonl"), JSON.stringify(row) + "\n");
  console.log(JSON.stringify(row));
}

mkdirSync(OUT, { recursive: true });
if (args.includes("--one")) {
  await drawOne(opt("one"), Number(opt("seed"))).catch((e) => { console.error(e.message); process.exitCode = 1; });
} else {
  const ids = opt("only")?.split(",") ?? Object.keys(conf.pictures);
  for (const id of ids) {
    if (!conf.pictures[id]) throw new Error(`No picture called ${id} in prompts.json`);
    for (const seed of opt("seeds", String(conf.pictures[id].seed)).split(",")) {
      const cmd = [...QUEUE, process.execPath, fileURLToPath(import.meta.url), "--one", id, "--seed", seed, "--out", OUT];
      if (spawnSync(cmd[0], cmd.slice(1), { stdio: "inherit" }).status) process.exit(1);
    }
  }
}
