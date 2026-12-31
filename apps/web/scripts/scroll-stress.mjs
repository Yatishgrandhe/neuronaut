#!/usr/bin/env node
// Scroll torture test. See scroll-stress.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import * as playwright from "playwright";

const { values: opt } = parseArgs({
  options: {
    base: { type: "string", default: "http://localhost:3000" },
    browser: { type: "string", default: "chromium" },
    size: { type: "string", default: "1440x900" },
    cpu: { type: "string", default: "1" },
    quick: { type: "boolean", default: false },
    pages: { type: "string" }, // comma list of paths
    only: { type: "string" }, // comma list of step names (substring)
    out: { type: "string" },
  },
});

const base = opt.base.replace(/\/$/, "");
const [W, H] = opt.size.split("x").map(Number);
const cpu = Number(opt.cpu);
const quick = opt.quick;
const out = opt.out ?? path.join(tmpdir(), "scroll-stress", `${opt.browser}-${opt.size}-x${cpu}-${Date.now().toString(36)}`);
mkdirSync(out, { recursive: true });

const FRAME_LIMIT = cpu > 1 ? 60 : 34; // ms
const SETTLE = 300; // ms after the last input by which everything must be right
const DIFF_LIMIT = 0.03; // share of pixels that may differ from the slow-scroll picture
const chromium = opt.browser === "chromium";

const failures = [];
const notes = [];
const steps = [];
let shots = 0;

function fail(step, page, y, message, shot) {
  const same = failures.find((f) => f.step === step && f.page === page && f.message === message);
  if (same) return void same.times++;
  failures.push({ step, page, y, message, shot, times: 1 });
  console.log(`  FAIL ${page} [${step}] y=${y}: ${message}${shot ? `\n       ${shot}` : ""}`);
}
const save = (name, buf) => {
  const file = path.join(out, `${String(shots++).padStart(3, "0")}-${name.replace(/[^a-z0-9]+/gi, "-")}.png`);
  writeFileSync(file, buf);
  return file;
};

/* ---------------------------------------------------------------- in-page instruments */
function instrument() {
  const s = (window.__st = { frames: [], shifts: [], rec: false, gl: [], made: 0, maxLive: 0, hidden: false, y: 0 });
  const get = HTMLCanvasElement.prototype.getContext;
  const counted = new WeakSet();
  s.live = () => s.gl.map((w) => w.deref()).filter((x) => x && !x.isContextLost());
  HTMLCanvasElement.prototype.getContext = function (type, ...a) {
    const x = get.call(this, type, ...a);
    // Weak: holding a context would stop the browser freeing it, and make a fault of our own.
    if (x && /webgl/.test(type) && !counted.has(x)) {
      counted.add(x);
      s.made++;
      s.gl.push(new WeakRef(x));
    }
    return x;
  };
  // A hidden tab: the page says so and gets no frames, as in a real browser.
  const raf = window.requestAnimationFrame.bind(window);
  const caf = window.cancelAnimationFrame.bind(window);
  const held = new Map();
  let id = 1e9;
  window.requestAnimationFrame = (cb) => {
    if (!s.hidden) return raf(cb);
    held.set(++id, cb);
    return id;
  };
  window.cancelAnimationFrame = (n) => (held.delete(n) ? undefined : caf(n));
  Object.defineProperty(document, "hidden", { get: () => s.hidden });
  Object.defineProperty(document, "visibilityState", { get: () => (s.hidden ? "hidden" : "visible") });
  s.setHidden = (v) => {
    s.hidden = v;
    document.dispatchEvent(new Event("visibilitychange"));
    if (!v) for (const [n, cb] of held) { held.delete(n); raf(cb); }
  };
  let last = 0, n = 0;
  const loop = (t) => {
    if (s.rec && last && !s.hidden) s.frames.push([Math.round(t - last), Math.round(scrollY)]);
    last = t;
    if (++n % 6 === 0) s.maxLive = Math.max(s.maxLive, s.live().length);
    raf(loop);
  };
  raf(loop);
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (s.rec && !e.hadRecentInput) s.shifts.push({ v: e.value, y: Math.round(scrollY), what: (e.sources ?? []).map((x) => { const n = x.node?.nodeType === 3 ? x.node.parentElement : x.node; return n ? `${n.tagName.toLowerCase()}.${n.className?.baseVal ?? n.className}` : "?"; }).join(", ") });
    }).observe({ type: "layout-shift" });
    s.hasShift = PerformanceObserver.supportedEntryTypes.includes("layout-shift");
  } catch {}
}

/** What should be true of the page as it stands. */
function inspect() {
  const vh = innerHeight, vw = innerWidth;
  const seen = (r) => Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)) * Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
  const opacity = (el) => {
    let o = 1;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const c = getComputedStyle(e);
      o *= Number(c.opacity);
      if (c.visibility === "hidden") return 0;
    }
    return o;
  };
  const scenes = [...document.querySelectorAll(".scene")].map((el, i) => {
    const r = el.getBoundingClientRect();
    return { i, share: seen(r) / (vw * vh), live: !!el.querySelector("canvas[data-on]"), shown: seen(r) > 0 && opacity(el) > 0.3, rect: [r.left, r.top, r.width, r.height] };
  });
  const hidden = [];
  const count = new Map();
  for (const el of document.querySelectorAll("body *")) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(el.tagName)) continue;
    const key = `${el.tagName.toLowerCase()}.${el.className?.baseVal ?? el.className} "${el.textContent.trim().slice(0, 40)}"`;
    const nth = count.get(key) ?? 0;
    count.set(key, nth + 1);
    const r = el.getBoundingClientRect();
    if (r.width <= 2 || r.height <= 2 || r.bottom < 40 || r.top > vh - 40 || r.right < 0 || r.left > vw) continue;
    if (el.closest("[aria-hidden=true], [hidden], [inert]")) continue;
    if (opacity(el) < 0.15) hidden.push(`${key} #${nth}`);
  }
  const doc = document.documentElement;
  return { y: Math.round(scrollY), scenes, hidden, wide: doc.scrollWidth - doc.clientWidth };
}

/** Is the film showing the frame that belongs to this place? null when no film is on screen. */
async function filmFrame() {
  const track = document.querySelector(".fm-track");
  const cv = track?.querySelector("canvas");
  if (!cv || !matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 480px)").matches) return null;
  const r = track.getBoundingClientRect();
  const run = r.height - innerHeight;
  const p = -r.top / run;
  if (p < 0.01 || p > 0.99) return null;
  const want = Math.round(p * 479);
  if (cv.dataset.ready !== "true" || !cv.width) return { want, problem: "film canvas is not drawn" };
  const set = matchMedia("(max-aspect-ratio: 1/1)").matches ? "tall" : "wide";
  const small = document.createElement("canvas");
  small.width = 96; small.height = 96;
  const c = small.getContext("2d", { willReadFrequently: true });
  const pixels = (src) => { c.drawImage(src, 0, 0, 96, 96); return c.getImageData(0, 0, 96, 96).data; };
  const got = pixels(cv);
  const near = [];
  for (let i = Math.max(0, want - 28); i <= Math.min(479, want + 28); i++) near.push(i);
  near.push(0);
  const scores = [];
  for (const i of near) {
    const res = await fetch(`/film/${set}-480/${String(i).padStart(3, "0")}.webp`, { cache: "force-cache" });
    if (!res.ok) continue;
    const bmp = await createImageBitmap(await res.blob());
    const ref = pixels(bmp);
    bmp.close();
    let d = 0;
    for (let k = 0; k < got.length; k += 4) d += Math.abs(got[k] - ref[k]) + Math.abs(got[k + 1] - ref[k + 1]) + Math.abs(got[k + 2] - ref[k + 2]);
    scores.push([i, d / (96 * 96 * 3)]);
  }
  if (!scores.length) return null;
  const best = scores.reduce((a, b) => (b[1] < a[1] ? b : a));
  const mine = scores.find((s) => s[0] === want);
  if (mine && Math.abs(best[0] - want) > 4 && mine[1] - best[1] > 1.2) return { want, problem: `film shows frame ~${best[0]}, this place is frame ${want}` };
  return { want };
}

/** Holds still whatever moves by itself, so two pictures of one place can be compared. */
function freeze(on) {
  if (!on) {
    document.getElementById("__freeze")?.remove();
    for (const a of window.__paused ?? []) a.play();
    window.__paused = [];
    return;
  }
  const style = document.createElement("style");
  style.id = "__freeze";
  // videos play on, the header depends on the way you came, the hero word changes on a timer
  style.textContent = "video,.nw,header,[data-sonner-toaster],.loop-b,.route-bar{visibility:hidden!important}*{caret-color:transparent!important}";
  document.head.append(style);
  window.__paused = document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity);
  for (const a of window.__paused) { a.pause(); a.currentTime = 0; }
}

/* ---------------------------------------------------------------- browser */
const type = playwright[opt.browser];
if (!type) throw new Error(`unknown browser ${opt.browser}`);
let browser;
try {
  browser = await type.launch(chromium ? { args: ["--use-angle=metal", "--enable-gpu", "--enable-precise-memory-info"] } : {});
} catch (e) {
  console.error(`cannot start ${opt.browser}: ${e.message.split("\n")[0]}`);
  process.exit(2);
}
const labContext = await browser.newContext();
const lab = await labContext.newPage();

/** Share of pixels that differ, and how flat the second picture is inside each rect (CSS px). */
const compare = (a, b, rects = []) =>
  lab.evaluate(async ([a, b, rects]) => {
    const load = async (s) => createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob());
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const k = Math.min(1, 480 / ib.width);
    const w = Math.round(ib.width * k), h = Math.round(ib.height * k);
    const data = (im) => {
      const c = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
      c.drawImage(im, 0, 0, w, h);
      return c.getImageData(0, 0, w, h).data;
    };
    const da = data(ia), db = data(ib);
    let n = 0;
    for (let i = 0; i < da.length; i += 4) if (Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2])) > 32) n++;
    const flat = rects.map(([x, y, rw, rh]) => {
      let sum = 0, sq = 0, m = 0;
      for (let py = Math.max(0, Math.floor(y * k)); py < Math.min(h, (y + rh) * k); py++)
        for (let px = Math.max(0, Math.floor(x * k)); px < Math.min(w, (x + rw) * k); px++) {
          const i = (py * w + px) * 4;
          const v = (db[i] + db[i + 1] + db[i + 2]) / 3;
          sum += v; sq += v * v; m++;
        }
      return m > 400 ? Math.sqrt(Math.max(0, sq / m - (sum / m) ** 2)) : 99;
    });
    return { diff: n / (w * h), flat };
  }, [a.toString("base64"), b.toString("base64"), rects]);

const ignoredConsole = /Failed to load resource|Download the React DevTools|GPU stall due to ReadPixels|preload.*not used|GL Driver Message|WebGL.*(context lost|CONTEXT_LOST)|restoreContext: context restoration not allowed/i;

async function open(url, { net, size = [W, H] } = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 2 });
  await context.addInitScript(instrument);
  if (net) await context.route(/\/(scenes|film)\//, net);
  const page = await context.newPage();
  const t = { page, context, step: "load", path: url, size, allow404: !!net };
  page.on("pageerror", (e) => fail(t.step, url, t.y ?? 0, `page error: ${e.message.slice(0, 200)}`));
  page.on("crash", () => fail(t.step, url, t.y ?? 0, "the page crashed"));
  page.on("console", (m) => {
    if (m.type() === "error" && !ignoredConsole.test(m.text())) fail(t.step, url, t.y ?? 0, `console error: ${m.text().slice(0, 200)}`);
  });
  const res = await page.goto(base + url, { waitUntil: "load" });
  if (!res?.ok()) throw new Error(`${url} answered ${res?.status()}`);
  await page.waitForFunction(() => document.documentElement.getAttribute("data-boot") !== "on", null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  if (chromium) {
    t.cdp = await context.newCDPSession(page);
    await t.cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  }
  await page.mouse.move(size[0] / 2, size[1] / 2);
  return t;
}

const wait = (t, ms) => t.page.waitForTimeout(ms);
const maxY = (t) => t.page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
const nowY = async (t) => (t.y = await t.page.evaluate(() => Math.round(scrollY)));
const jump = (t, y) => t.page.evaluate((y) => new Promise((ok) => { scrollTo({ top: y, behavior: "instant" }); requestAnimationFrame(() => requestAnimationFrame(ok)); }), y);
/** A scroll of one step per frame, done in the page (a scrollbar drag, or a slow read). */
const glide = (t, to, perFrame) =>
  t.page.evaluate(([to, per]) => new Promise((ok) => {
    let y = scrollY, n = 0;
    const end = Math.min(to, document.documentElement.scrollHeight - innerHeight);
    const go = () => {
      y = end > y ? Math.min(end, y + per) : Math.max(end, y - per);
      scrollTo({ top: y, behavior: "instant" });
      if (Math.abs(y - end) < 1 || ++n > 3000) ok();
      else requestAnimationFrame(go);
    };
    go();
  }), [to, perFrame]);

/** Wheel events with a trackpad's decay. */
async function fling(t, v0, decay = 0.93) {
  for (let v = v0; Math.abs(v) > 4; v *= decay) {
    await t.page.mouse.wheel(0, Math.round(v));
    await t.page.waitForTimeout(8);
  }
}
/** A real momentum gesture (Chromium). */
const gesture = (t, distance, speed) =>
  t.cdp.send("Input.synthesizeScrollGesture", { x: t.size[0] / 2, y: t.size[1] / 2, yDistance: -distance, speed, gestureSourceType: "mouse" });

async function snap(t) {
  const state = await t.page.evaluate(inspect);
  state.film = await t.page.evaluate(filmFrame);
  await t.page.evaluate(freeze, true);
  state.png = await t.page.screenshot({ scale: "css" });
  await t.page.evaluate(freeze, false);
  return state;
}

/** The truth: each checkpoint as a slow reader sees it. */
async function reference(url, size = [W, H]) {
  const t = await open(url, { size });
  t.step = "reference";
  // One pass downwards and no more: every scene is met for the first time, so a fault that only
  // shows on the second meeting cannot get into the truth. (Layout needs no warm-up: media have sizes.)
  const spots = await t.page.evaluate(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const all = [];
    for (const el of document.querySelectorAll(".st, .fm-track, .scene, .clip")) {
      if (el.matches(".scene") && el.closest(".st")) continue;
      const r = el.getBoundingClientRect();
      const top = r.top + scrollY, run = r.height - innerHeight;
      if (el.matches(".st")) all.push(top + run * 0.1, top + run * 0.55);
      else if (el.matches(".fm-track")) all.push(top + run * 0.17, top + run * 0.61, top + run * 0.97);
      else all.push(top + r.height / 2 - innerHeight / 2);
    }
    for (const f of [0, 0.3, 0.6, 1]) all.push(max * f);
    const list = [];
    for (const y of all.map((y) => Math.round(Math.min(max, Math.max(0, y)))).sort((a, b) => a - b)) if (!list.length || y - list.at(-1) > innerHeight * 0.35) list.push(y);
    return list;
  });
  const pick = quick && spots.length > 6 ? Array.from({ length: 6 }, (_, i) => spots[Math.round((i * (spots.length - 1)) / 5)]) : spots;
  const cps = [];
  await jump(t, 0);
  for (const y of pick) {
    await glide(t, y, 40);
    await wait(t, 1800);
    const s = await snap(t);
    cps.push({ y, ...s });
    if (s.film?.problem) fail("slow read", url, y, s.film.problem, save("slow-film", s.png));
    if (s.wide > 0) fail("slow read", url, y, `horizontal scroll of ${s.wide}px`);
  }
  // Every scene that is a fair share of the screen should be a moving one somewhere.
  for (const cp of cps)
    for (const sc of cp.scenes)
      if (sc.shown && sc.share > 0.3 && !sc.live) fail("slow read", url, cp.y, `dead scene: #${sc.i} is a still even on a first, slow read`, save("slow-dead", cp.png));
  await t.context.close();
  return cps;
}

/** After the torture: go to each checkpoint in a hurry, and it must be as the slow reader saw it, at once. */
async function verify(t, cps, { pictures = true, only } = {}) {
  const here = await nowY(t);
  const order = [...cps].sort((a, b) => Math.abs(a.y - here) - Math.abs(b.y - here));
  const list = only ? order.slice(0, only) : order;
  for (const ref of list) {
    await jump(t, ref.y > (await maxY(t)) / 2 ? 0 : 1e7);
    await jump(t, ref.y);
    await wait(t, SETTLE);
    let problems = await judge(t, ref, pictures);
    if (!problems.list.length) continue;
    await wait(t, 2000);
    const later = await judge(t, ref, pictures);
    for (const p of later.list) fail(t.step, t.path, ref.y, p, `${save(`${t.step}-got`, later.png)}  (slow read: ${save(`${t.step}-want`, ref.png)})`);
    for (const p of problems.list)
      if (!later.list.some((q) => q.split(":")[0] === p.split(":")[0])) fail(t.step, t.path, ref.y, `late, not right ${SETTLE} ms after arriving: ${p}`, save(`${t.step}-late`, problems.png));
  }
  t.y = here;
}

async function judge(t, ref, pictures) {
  const s = await snap(t);
  const list = [];
  const shown = s.scenes.filter((x) => x.shown && x.share > 0.08);
  const { diff } = await compare(ref.png, s.png);
  for (const sc of shown) {
    const was = ref.scenes.find((x) => x.i === sc.i);
    if (was?.live && !sc.live && sc.share > 0.2) list.push(`dead scene: #${sc.i} shows its still, on a slow read it moves`);
  }
  const blank = await blankRects(s.png, ref.png, shown.map((x) => x.rect));
  for (const i of blank) list.push(`blank: scene #${shown[i].i} is a flat colour`);
  if (pictures && diff > DIFF_LIMIT) list.push(`picture: ${(diff * 100).toFixed(0)}% of pixels differ from the slow read`);
  for (const h of s.hidden) if (!ref.hidden.includes(h)) list.push(`invisible text: ${h}`);
  if (s.film?.problem) list.push(`film: ${s.film.problem}`);
  if (s.wide > 0) list.push(`horizontal scroll: ${s.wide}px`);
  return { list: list.slice(0, 6), png: s.png };
}

/** Indices of the rects that are one flat colour in `got` but were a picture in `want`. */
async function blankRects(got, want, rects) {
  if (!rects.length) return [];
  const [g, w] = await Promise.all([compare(got, got, rects), compare(want, want, rects)]);
  return g.flat.map((v, i) => (v < 3 && w.flat[i] > 8 ? i : -1)).filter((i) => i >= 0);
}

/** A picture taken in the middle of a fast pass: nothing may be flat or white. */
async function midFlight(t) {
  const s = await t.page.evaluate(inspect);
  const png = await t.page.screenshot({ scale: "css" });
  const shown = s.scenes.filter((x) => x.shown && x.share > 0.15);
  if (!shown.length) return;
  const { flat } = await compare(png, png, shown.map((x) => x.rect));
  flat.forEach((v, i) => v < 2 && fail(t.step, t.path, s.y, `blank mid-flight: scene #${shown[i].i} is a flat colour`, save("blank", png)));
}

/* ---------------------------------------------------------------- one step */
const rec = (t, on) => t.page.evaluate((on) => (window.__st.rec = on), on);
const wanted = (name) => !opt.only || opt.only.split(",").some((s) => name.includes(s));

async function step(t, name, cps, run, check = {}) {
  if (!wanted(name)) return;
  t.step = name;
  const t0 = Date.now();
  await t.page.evaluate(() => { const s = window.__st; s.frames = []; s.shifts = []; s.maxLive = 0; });
  try {
    await rec(t, true);
    await run();
    await rec(t, false);
    const s = await t.page.evaluate(() => { const s = window.__st; return { frames: s.frames, shifts: s.shifts, made: s.made, maxLive: s.maxLive }; });
    const gaps = s.frames.map((f) => f[0]).sort((a, b) => a - b);
    const at = (q) => gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * q))] ?? 0;
    const worst = s.frames.reduce((a, f) => (f[0] > a[0] ? f : a), [0, 0]);
    const over = s.frames.filter((f) => f[0] > FRAME_LIMIT).length;
    const row = { page: t.path, step: name, frames: gaps.length, p95: at(0.95), p99: at(0.99), worst: worst[0], worstY: worst[1], over, contexts: s.maxLive };
    steps.push(row);
    if (gaps.length) console.log(`${t.path} ${name}: p95 ${row.p95} p99 ${row.p99} worst ${row.worst}@y=${row.worstY} over${FRAME_LIMIT}=${over}/${gaps.length} gl<=${s.maxLive}`);
    // one late frame can be the machine; two are a pattern
    if (check.frames !== false && over >= 2) fail(name, t.path, worst[1], `frame gaps: ${over} frames over ${FRAME_LIMIT} ms (p99 ${row.p99}, worst ${row.worst})`);
    const shift = s.shifts.reduce((a, b) => a + b.v, 0);
    if (check.shift !== false && shift > 0.02) {
      const big = s.shifts.reduce((a, b) => (b.v > a.v ? b : a));
      fail(name, t.path, big.y, `layout shift ${shift.toFixed(3)} while scrolling (${big.what})`);
    }
    if (s.maxLive > 4) fail(name, t.path, worst[1], `${s.maxLive} WebGL contexts live at once`);
    if (cps) await verify(t, cps, check.verify);
  } catch (e) {
    await rec(t, false).catch(() => {});
    fail(name, t.path, t.y ?? 0, `the step itself failed: ${e.message.split("\n")[0]}`, await t.page.screenshot({ scale: "css" }).then((b) => save("step", b), () => ""));
  }
  if (process.env.STRESS_TIME) console.log(`  (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}

/* ---------------------------------------------------------------- the torture */
async function torture(url, full) {
  console.log(`\n== ${url} ==`);
  const cps = await reference(url);
  console.log(`${cps.length} checkpoints`);
  let t = await open(url);
  const some = { verify: { only: quick ? 3 : full ? undefined : 4 } };

  await step(t, "slow read", cps, async () => { await glide(t, 1e7, 14); }, some);

  for (const [label, v] of quick ? [["strong", 1400]] : [["gentle", 180], ["medium", 600], ["strong", 1400], ["violent", 3500]]) {
    await step(t, `wheel flicks ${label}`, cps, async () => {
      await jump(t, 0);
      const n = Math.min(14, Math.ceil((await maxY(t)) / (v * 12)) + 1);
      for (let i = 0; i < n; i++) await fling(t, v);
      for (let i = 0; i < n; i++) await fling(t, -v);
      for (let i = 0; i < Math.ceil(n / 2); i++) await fling(t, v);
    }, some);
  }
  await step(t, "mid-flight pictures", null, async () => {
    await jump(t, 0);
    for (let i = 0; i < (quick ? 4 : 10); i++) { await fling(t, 1600, 0.9); await midFlight(t); }
  }, { frames: false });

  if (t.cdp) {
    for (const speed of quick ? [12000] : [1500, 5000, 16000]) {
      await step(t, `momentum gesture ${speed}px/s`, cps, async () => {
        await jump(t, 0);
        const max = await maxY(t);
        const d = Math.min(max, speed * 1.5);
        await gesture(t, d, speed);
        await gesture(t, -d * 0.6, speed);
        await gesture(t, d, speed);
      }, some);
    }
  } else notes.push("momentum gesture (CDP): Chromium only, skipped");

  await step(t, "direction flips", cps, async () => {
    await jump(t, (await maxY(t)) * 0.3);
    for (let i = 0; i < (quick ? 20 : 60); i++) {
      await t.page.mouse.wheel(0, i % 2 ? -900 : 1100);
      await wait(t, 16 + (i % 5) * 12);
    }
  }, some);

  await step(t, "End / Home", cps, async () => {
    for (const k of ["End", "Home", "End", "Home", "End"]) { await t.page.keyboard.press(k); await wait(t, 60); }
    await wait(t, 500);
    for (const k of ["Home", "PageDown", "PageDown", "End", "PageUp", "Home"]) { await t.page.keyboard.press(k); await wait(t, 90); }
    await wait(t, 500);
  }, some);

  await step(t, "scrollbar drag", cps, async () => {
    const max = await maxY(t);
    await jump(t, 0);
    for (const [to, per] of [[1, 160], [0, 400], [0.7, 900], [0.2, 260], [0.9, 60], [0.05, 2500], [1, 5000], [0, 700]]) await glide(t, max * to, per);
  }, some);

  await step(t, "anchor links", cps, async () => {
    const hrefs = await t.page.evaluate(() => [...new Set([...document.querySelectorAll('#main a[href^="#"]')].map((a) => a.getAttribute("href")))].filter((h) => h.length > 1));
    for (const h of hrefs.slice(0, quick ? 3 : 10)) {
      await t.page.evaluate((h) => document.querySelector(`#main a[href="${h}"]`)?.click(), h);
      await wait(t, 120);
    }
    for (const h of hrefs.slice(0, 4).reverse()) {
      await t.page.evaluate((h) => { location.hash = ""; location.hash = h; }, h);
      await wait(t, 200);
    }
    await wait(t, 800);
    await t.page.evaluate(() => history.replaceState(history.state, "", location.pathname));
  }, some);

  await step(t, "resize and rotate mid-flick", cps, async () => {
    await jump(t, (await maxY(t)) * 0.15);
    const flick = fling(t, 700, 0.96);
    for (const [w, h] of [[W, H - 140], [Math.round(W * 0.7), H], [H, W], [390, 844], [844, 390], [W, H]]) {
      await wait(t, 90);
      await t.page.setViewportSize({ width: w, height: h });
    }
    await flick;
    await fling(t, 900);
    await wait(t, 500);
  }, { frames: false, shift: false, ...some });

  await step(t, "tab hidden mid-flick", cps, async () => {
    await jump(t, 0);
    for (let i = 0; i < (quick ? 2 : 5); i++) {
      const flick = fling(t, 800, 0.95);
      await wait(t, 120);
      await t.page.evaluate(() => window.__st.setHidden(true));
      await flick;
      await wait(t, 400);
      await t.page.evaluate(() => window.__st.setHidden(false));
      await wait(t, 120);
    }
  }, { frames: false, ...some });

  await step(t, "back and forward", cps, async () => {
    const y = Math.round((await maxY(t)) * 0.45);
    await jump(t, y);
    await wait(t, 300);
    const other = url === "/learn" ? "/practice" : "/learn";
    await rec(t, false);
    for (let i = 0; i < 2; i++) {
      const went = await t.page.evaluate((o) => { const a = document.querySelector(`a[href="${o}"]`); a?.click(); return !!a; }, other);
      if (!went) return void notes.push(`${url}: no link to ${other}, back/forward skipped`);
      await t.page.waitForURL(`**${other}`);
      await fling(t, 500);
      await t.page.goBack();
      await t.page.waitForURL((u) => new URL(u).pathname === url);
      await wait(t, 900);
      const got = await nowY(t);
      const reachable = Math.min(y, await maxY(t));
      if (Math.abs(got - reachable) > 80) fail(t.step, url, got, `back: scroll restored to ${got}, left at ${y}`, await t.page.screenshot({ scale: "css" }).then((b) => save("back", b)));
      if (i) { await t.page.goForward(); await t.page.waitForURL(`**${other}`); await t.page.goBack(); await wait(t, 900); }
    }
    await rec(t, true);
  }, { frames: false, shift: false, ...some });

  await step(t, "WebGL context lost and restored", cps, async () => {
    let any = 0;
    for (const f of [0, 0.4, 0.75]) {
      await jump(t, (await maxY(t)) * f);
      await wait(t, 1200);
      const lost = await t.page.evaluate(() => {
        const live = window.__st.live().map((x) => x.getExtension("WEBGL_lose_context")).filter(Boolean);
        for (const ext of live) ext.loseContext();
        window.__lost = live;
        return live.length;
      });
      any += lost;
      await wait(t, 250);
      await t.page.evaluate(() => { for (const ext of window.__lost) try { ext.restoreContext(); } catch {} window.__lost = null; });
      await wait(t, 600);
      await fling(t, 300);
    }
    if (!any) notes.push(`${url}: no live WebGL context to lose`);
  }, { frames: false, ...some });

  await step(t, `${quick ? 4 : 20} full passes`, cps, async () => {
    const passes = quick ? 4 : full ? 20 : 8;
    const warm = quick ? 1 : 2;
    const measure = async () => {
      if (t.cdp) {
        await t.cdp.send("HeapProfiler.collectGarbage");
        await wait(t, 300);
        await t.cdp.send("HeapProfiler.collectGarbage");
        const d = await t.cdp.send("Memory.getDOMCounters");
        await t.cdp.send("Performance.enable");
        const m = (await t.cdp.send("Performance.getMetrics")).metrics;
        return { heap: m.find((x) => x.name === "JSHeapUsedSize").value / 2 ** 20, nodes: d.nodes, listeners: d.jsEventListeners };
      }
      return { nodes: await t.page.evaluate(() => document.getElementsByTagName("*").length) };
    };
    let first;
    for (let i = 0; i < passes; i++) {
      await glide(t, 1e7, 260);
      await glide(t, 0, 320);
      if (i === warm - 1) { await rec(t, false); await wait(t, 500); first = await measure(); await rec(t, true); }
    }
    await rec(t, false);
    await wait(t, 500);
    const last = await measure();
    await rec(t, true);
    console.log(`  memory after ${warm} passes ${JSON.stringify(first)} after ${passes} ${JSON.stringify(last)}`);
    const y = await nowY(t);
    if (first.heap && last.heap - first.heap > Math.max(8, first.heap * 0.25)) fail(t.step, url, y, `JS heap grew ${first.heap.toFixed(0)} -> ${last.heap.toFixed(0)} MB`);
    if (last.nodes - first.nodes > Math.max(200, first.nodes * 0.1)) fail(t.step, url, y, `DOM nodes grew ${first.nodes} -> ${last.nodes}`);
    if (last.listeners - first.listeners > 60) fail(t.step, url, y, `event listeners grew ${first.listeners} -> ${last.listeners}`);
  }, some);
  await t.context.close();

  if (!full) return;

  // Slow network: the same places must be right once everything has arrived.
  if (wanted("slow network")) {
    t = await open(url, { net: async (route) => { await new Promise((r) => setTimeout(r, 700 + (route.request().url().length % 7) * 250)); await route.continue().catch(() => {}); } });
    await step(t, "slow network", cps, async () => {
      await rec(t, false);
      for (let i = 0; i < 6; i++) { await fling(t, 1200); await midFlight(t); }
      for (let i = 0; i < 6; i++) await fling(t, -1200);
      await glide(t, 1e7, 200);
      await glide(t, 0, 200);
      await wait(t, 6000);
    }, { frames: false, ...some });
    await t.context.close();
  }
  if (wanted("missing files")) {
    t = await open(url, { net: async (route) => {
      const u = route.request().url();
      if (/-depth\.webp|\/film\/[\w-]+\/\d*[369]\.webp|\.(mp4|webm)/.test(u)) await route.fulfill({ status: 404, body: "" }).catch(() => {});
      else await route.continue().catch(() => {});
    } });
    // no moving scenes without their depth maps, so only blankness, text and the film are judged
    const plain = cps.map((c) => ({ ...c, scenes: c.scenes.map((s) => ({ ...s, live: false })) }));
    await step(t, "missing files (404)", plain, async () => {
      for (let i = 0; i < 6; i++) { await fling(t, 1200); await midFlight(t); }
      for (let i = 0; i < 6; i++) await fling(t, -1200);
      await wait(t, 1000);
    }, { frames: false, verify: { pictures: false, only: some.verify.only } });
    await t.context.close();
  }
}

/* ---------------------------------------------------------------- run */
let pages = opt.pages?.split(",");
if (!pages) {
  const t = await open("/learn");
  const unit = await t.page.evaluate(() => document.querySelector('#main a[href^="/learn/"]')?.getAttribute("href"));
  await t.context.close();
  pages = ["/", "/learn", unit ?? "/learn/foundations", "/practice", "/review", "/dashboard", "/lesson/f3-how-llms-work"];
}

const started = Date.now();
for (const [i, url] of pages.entries()) {
  try {
    await torture(url, url === "/" || (pages.length === 1 && i === 0));
  } catch (e) {
    fail("setup", url, 0, `could not run: ${e.message.split("\n")[0]}`);
  }
}
await browser.close();

writeFileSync(path.join(out, "report.json"), JSON.stringify({ opt, failures, steps, notes: [...new Set(notes)] }, null, 1));
console.log(`\n${"=".repeat(60)}\n${opt.browser} ${opt.size} cpu x${cpu}${quick ? " quick" : ""} ${base}  (${Math.round((Date.now() - started) / 1000)}s)`);
for (const n of new Set(notes)) console.log(`note: ${n}`);
for (const f of failures) console.log(`FAIL ${f.page} [${f.step}] y=${f.y}${f.times > 1 ? ` (x${f.times})` : ""}: ${f.message}`);
console.log(failures.length ? `${failures.length} failures. Pictures and report.json: ${out}` : `all passed. ${out}`);
process.exit(failures.length ? 1 : 0);
