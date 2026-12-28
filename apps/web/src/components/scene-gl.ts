/**
 * The depth renderer behind <Scene>: raw WebGL 2. Each frame marches the depth map for every pixel as seen
 * from a camera that has moved forward (dolly) and a little sideways (lean), so near things grow and pass
 * faster than far ones.
 *
 * One renderer for the whole page. A single hidden WebGL canvas lives as long as the page does; every scene
 * has a plain 2D canvas that the finished frame is copied into. Textures are shared, kept under a budget,
 * decoded off the main thread and uploaded one per idle slot, nearest scene first, so scrolling never waits
 * for a compile, a decode or an upload. Until a scene is ready its still picture shows.
 */
import { SCENES, type SceneName } from "@/lib/scenes";

type Options = { name: SceneName; to?: SceneName; travel: number; pointer: boolean };

const VERT = `#version 300 es
void main(){ gl_Position = vec4(vec2((gl_VertexID<<1)&2, gl_VertexID&2)*2.0-1.0, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 size;          // canvas, px
uniform vec4 fit;           // object-fit: cover as offset.xy and drawn size.zw, px
uniform vec2 fitB;          // focus of the second picture
uniform vec2 focus;
uniform sampler2D photo, depth, photoB, depthB;
uniform vec4 cam;           // dolly, lean.xy, overscan
uniform vec4 camB;          // dolly, lean.xy, how far the opening has got (-1: no second picture)
out vec4 color;

// Nearness in the units the camera moves through: the far wall still moves a little.
float near(sampler2D d, vec2 q){ return 0.1 + 0.9 * textureLod(d, q, 0.0).r; }

// Which point of the picture is seen at p? Walks from the nearest layer to the farthest.
vec3 see(sampler2D d, vec2 p, vec2 c, vec3 m){
  vec2 a = p - c;
  float prevW = 1.02, w = 1.0;
  vec2 q = p;
  const int N = 40;
  for (int i = 0; i <= N; i++){
    w = 1.02 - float(i) / float(N) * 0.94;
    q = c + (a - m.yz * (w - 0.4)) * (1.0 - m.x * w);
    float gap = near(d, q) - w;
    if (gap >= 0.0){
      float lo = w, hi = prevW;
      for (int j = 0; j < 5; j++){
        float mid = 0.5 * (lo + hi);
        vec2 r = c + (a - m.yz * (mid - 0.4)) * (1.0 - m.x * mid);
        if (near(d, r) >= mid) lo = mid; else hi = mid;
      }
      w = lo;
      return vec3(c + (a - m.yz * (w - 0.4)) * (1.0 - m.x * w), w);
    }
    prevW = w;
  }
  return vec3(q, w);
}

void main(){
  vec2 screen = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 full = (screen - fit.xy) / fit.zw;
  vec2 p = focus + (full - focus) / cam.w;
  vec2 dx = dFdx(p), dy = dFdy(p);
  vec3 a = see(depth, p, focus, cam.xyz);
  float k = 1.0 - cam.x * a.z;
  color = textureGrad(photo, a.xy, dx * k, dy * k);
  if (camB.w < 0.0) return;

  // The first picture opens from its far side around the focus point; the nearest things are last to go.
  float key = 0.85 * textureLod(depth, a.xy, 2.0).r + 0.45 * length((full - focus) * vec2(1.6, 1.0));
  float edge = clamp(fwidth(key) * 1.5, 0.012, 0.03);
  float open = smoothstep(-edge, edge, camB.w - key);
  if (open <= 0.0) return;
  vec3 b = see(depthB, focus + (full - focus) / 1.012, fitB, camB.xyz);
  vec3 next = textureGrad(photoB, b.xy, dx, dy).rgb;
  // Whatever still stands in front casts a soft shadow into the opening, so it reads as nearer.
  next *= mix(0.72, 1.0, smoothstep(0.0, 0.16, camB.w - key));
  color.rgb = mix(color.rgb, next, open);
}`;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (v: number) => v * v * (3 - 2 * v);
const idle = (cb: () => void) => {
  if ("requestIdleCallback" in window) requestIdleCallback(cb, { timeout: 400 });
  else setTimeout(cb, 16);
};

type View = {
  el: HTMLElement;
  img: HTMLImageElement;
  name: SceneName;
  to?: SceneName;
  travel: number;
  reach: number;
  leans: boolean;
  focus: readonly number[];
  focusB: readonly number[];
  driver: HTMLElement | null;
  /** The element whose place on the page is this scene's: itself, or what a sticky stage is pinned in. */
  box: HTMLElement;
  pinned: boolean;
  top: number;
  tall: number;
  width: number;
  height: number;
  visible: boolean;
  /** How far from the screen, in px; more if the reader is moving away. */
  far: number;
  /** photo, depth, then the second picture's pair. Chosen once, when the still has picked its file. */
  urls: string[] | null;
  canvas: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  now: number[]; // progress, lean x, lean y: what is on screen
  /** What the canvas holds now; empty when it has to be drawn again. */
  drawn: string;
  level: number;
};

type Texture = { tex: WebGLTexture; w: number; h: number; used: number };

const views = new Set<View>();
const textures = new Map<string, Texture>();
const bitmaps = new Map<string, ImageBitmap>();
const decoding = new Set<string>();
const broken = new Map<string, number>();
/** The files the scenes nearest the screen need, most urgent first. */
let wanted: string[] = [];

const isDepth = (url: string) => url.includes("-depth.");
/** How many photos stay on the GPU (their depth maps come on top, and are small). */
const budget = () => (Math.min(innerWidth, innerHeight) < 700 ? 5 : 8);

/* ---- the one context ---- */
let surface: HTMLCanvasElement | null = null;
let gl: WebGL2RenderingContext | null = null;
let uniforms: Record<"size" | "fit" | "fitB" | "focus" | "cam" | "camB", WebGLUniformLocation | null> | null = null;
let blank: WebGLTexture | null = null;
let generation = 0, losses = 0;
let dead = false; // no WebGL 2 or the shader will not link: stills only

function boot() {
  if (surface || dead) return;
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const g = c.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!g) { dead = true; return; }
  surface = c;
  gl = g;
  let revive = 0;
  c.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    if (surface !== c) return;
    forget();
    // If the browser does not hand it back, start over with a new one, a few times at most.
    revive = window.setTimeout(() => {
      if (surface !== c) return;
      surface = null;
      gl = null;
      if (++losses < 4) { boot(); request(); }
    }, 3000);
  });
  c.addEventListener("webglcontextrestored", () => {
    if (surface !== c) return;
    clearTimeout(revive);
    compile();
  });
  compile();
}

/** Everything on the GPU is gone: show the stills. */
function forget() {
  generation++;
  uniforms = null;
  textures.clear();
  for (const v of views) {
    v.drawn = "";
    if (v.canvas) delete v.canvas.dataset.on;
  }
}

function compile() {
  const g = gl;
  if (!g) return;
  const mine = ++generation;
  idle(() => {
    if (mine !== generation || g.isContextLost()) return;
    const parallel = g.getExtension("KHR_parallel_shader_compile");
    const p = g.createProgram();
    for (const [type, src] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) {
      const s = g.createShader(type)!;
      g.shaderSource(s, src);
      g.compileShader(s);
      g.attachShader(p, s);
    }
    g.linkProgram(p);
    const linked = () => {
      if (mine !== generation || g.isContextLost()) return;
      if (parallel && !g.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR)) { setTimeout(linked, 30); return; }
      if (!g.getProgramParameter(p, g.LINK_STATUS)) { dead = true; return; }
      g.useProgram(p);
      ["photo", "depth", "photoB", "depthB"].forEach((n, i) => g.uniform1i(g.getUniformLocation(p, n), i));
      const u = (n: string) => g.getUniformLocation(p, n);
      uniforms = { size: u("size"), fit: u("fit"), fitB: u("fitB"), focus: u("focus"), cam: u("cam"), camB: u("camB") };
      // A one pixel frame now, so the driver finishes building the pipeline before anyone is scrolling.
      blank = g.createTexture();
      for (let i = 0; i < 4; i++) { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, blank); }
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4));
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
      g.viewport(0, 0, 1, 1);
      g.uniform4f(uniforms.camB, 0, 0, 0, -1);
      g.drawArrays(g.TRIANGLES, 0, 3);
      plan();
    };
    linked();
  });
}

/* ---- scroll ---- */
let scroll = 0, heading = 1, scrolledAt = 0, fastUntil = 0;
/** A flick or a jump is under way: nothing heavy may start. */
const rushing = () => performance.now() < fastUntil;

function onScroll(e: Event) {
  if (e.target !== document) stale = true; // a scrolling box moved: cached places are wrong
  const time = performance.now();
  const y = window.scrollY;
  const dy = y - scroll;
  if (dy) {
    heading = Math.sign(dy);
    if (Math.abs(dy) / Math.max(16, time - scrolledAt) > 1.8) fastUntil = time + 120;
    scroll = y;
    scrolledAt = time;
  }
  request();
}

/* ---- where the scenes are ---- */
let stale = true;

function measure() {
  stale = false;
  for (const v of views) {
    const r = v.box.getBoundingClientRect();
    v.top = r.top + scroll;
    v.tall = r.height;
  }
}

const distance = (v: View) => {
  if (v.visible) return 0;
  const below = v.top - (scroll + innerHeight);
  const above = scroll - (v.top + v.tall);
  const d = Math.max(0, below, above);
  return (below > 0 ? heading < 0 : heading > 0) ? d * 2 + 1 : d + 1;
};

/** Which files does this scene need? Only once its still has chosen one (which also starts a lazy one). */
function files(v: View) {
  if (v.urls) return v.urls;
  if (!v.img.complete || !v.img.currentSrc) {
    v.img.loading = "eager";
    return null;
  }
  const big = v.width * Math.min(devicePixelRatio, 1.5) > 1300 ? 1920 : 1280;
  v.urls = [v.img.currentSrc, `/scenes/${v.name}-depth.webp`, ...(v.to ? [`/scenes/${v.to}-${big}.webp`, `/scenes/${v.to}-depth.webp`] : [])];
  return v.urls;
}

/** Decide what should be on the GPU, nearest first, and get it there. */
function plan() {
  if (!views.size) { wanted = []; return; }
  if (stale) measure();
  const order = [...views].filter((v) => v.width && v.height);
  for (const v of order) v.far = distance(v);
  order.sort((a, b) => a.far - b.far);
  const next = new Set<string>();
  let photos = 0;
  for (const v of order) {
    const cost = v.to ? 2 : 1;
    if (!v.visible && photos + cost > budget()) break;
    // Further than that keeps its still until the reader gets nearer.
    if (v.far > innerHeight * 4) break;
    photos += cost;
    for (const url of files(v) ?? []) next.add(url);
  }
  wanted = [...next];
  for (const [url, b] of bitmaps) if (!next.has(url)) { b.close(); bitmaps.delete(url); }
  decode();
  upload();
  request();
}

function decode() {
  for (const url of wanted) {
    if (decoding.size >= 2) return;
    if (textures.has(url) || bitmaps.has(url) || decoding.has(url) || (broken.get(url) ?? 0) > 1) continue;
    decoding.add(url);
    fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((b) => createImageBitmap(b))
      .then(
        (b) => { if (wanted.includes(url)) bitmaps.set(url, b); else b.close(); },
        () => { broken.set(url, (broken.get(url) ?? 0) + 1); },
      )
      .finally(() => { decoding.delete(url); decode(); upload(); });
  }
}

let uploading = false;
/** One texture per idle slot, and none while the page is rushing past. */
function upload() {
  if (uploading || !uniforms || !bitmaps.size || document.hidden) return;
  uploading = true;
  const step = () => {
    if (rushing()) { setTimeout(step, 50); return; }
    idle(() => {
      uploading = false;
      const url = wanted.find((u) => bitmaps.has(u));
      const g = gl;
      if (!url || !g || !uniforms || g.isContextLost()) return;
      const b = bitmaps.get(url)!;
      bitmaps.delete(url);
      // Make room: drop what has not been drawn for longest among those no longer wanted.
      const depth = isDepth(url);
      const same = [...textures].filter(([u]) => isDepth(u) === depth);
      const spare = same.filter(([u]) => !wanted.includes(u)).sort((a, z) => a[1].used - z[1].used);
      for (let n = same.length; n >= budget() && spare.length; n--) {
        const [old, t] = spare.shift()!;
        g.deleteTexture(t.tex);
        textures.delete(old);
      }
      const tex = g.createTexture();
      g.activeTexture(g.TEXTURE0);
      g.bindTexture(g.TEXTURE_2D, tex);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, b);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
      g.generateMipmap(g.TEXTURE_2D);
      textures.set(url, { tex, w: b.width, h: b.height, used: performance.now() });
      b.close();
      request();
      upload();
    });
  };
  step();
}

/* ---- drawing ---- */
const LEVELS = [1, 0.85, 0.72, 0.6];
let level = 0, pace = 16.7, held = 0;
const aim = [0, 0];

function progress(v: View) {
  if (v.driver) return clamp(Number.parseFloat(v.driver.style.getPropertyValue("--p")) || 0);
  let { top, tall } = v;
  if (v.pinned) {
    const r = v.el.getBoundingClientRect();
    top = r.top + scroll;
    tall = r.height;
  }
  // From the moment it shows (the top of the page for a first screen) until it has gone.
  const start = Math.max(0, top - innerHeight);
  return clamp((scroll - start) / (top + tall - start || 1));
}

const ready = (v: View) => !!uniforms && !!v.urls && v.width > 0 && v.height > 0 && v.urls.every((u) => textures.has(u));

/** Render the scene's current pose and copy it into its own canvas. Does nothing if that is what it shows. */
function paint(v: View, at: number) {
  const g = gl, s = surface, u = uniforms;
  if (!g || !s || !u || !v.urls || g.isContextLost()) return;
  const [t, lx, ly] = v.now;
  const scale = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 1.5) * LEVELS[at];
  const w = Math.round(v.width * scale), h = Math.round(v.height * scale);
  const key = `${t.toFixed(4)} ${lx.toFixed(3)} ${ly.toFixed(3)} ${w} ${h}`;
  if (key === v.drawn) return;

  let c = v.canvas;
  if (!c) {
    c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    const ctx = c.getContext("2d", { alpha: false });
    if (!ctx) return;
    // The browser may drop a 2D canvas too: draw it again when it comes back.
    c.addEventListener("contextlost", () => { v.drawn = ""; delete v.canvas?.dataset.on; });
    c.addEventListener("contextrestored", () => { v.drawn = ""; request(); });
    v.canvas = c;
    v.ctx = ctx;
  }
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  if (s.width < w || s.height < h) { s.width = Math.max(s.width, w); s.height = Math.max(s.height, h); }
  g.viewport(0, 0, w, h);

  const [photo, depth, photoB, depthB] = v.urls.map((url) => textures.get(url)!);
  const time = performance.now();
  [photo, depth, photoB, depthB].forEach((tex, i) => {
    if (tex) tex.used = time;
    g.activeTexture(g.TEXTURE0 + i);
    g.bindTexture(g.TEXTURE_2D, tex ? tex.tex : blank);
  });

  const { focus, focusB, travel, reach } = v;
  // The same sums as `object-fit: cover` with `object-position: fx fy`.
  const k = Math.max(w / photo.w, h / photo.h);
  const dw = photo.w * k, dh = photo.h * k;
  g.uniform2f(u.size, w, h);
  g.uniform4f(u.fit, (w - dw) * focus[0], (h - dh) * focus[1], dw, dh);
  g.uniform2f(u.focus, focus[0], focus[1]);
  g.uniform2f(u.fitB, focusB[0], focusB[1]);

  const lean = Math.hypot(lx, ly);
  const over = 1 + 0.03 * Math.min(1, lean + t * 3);
  if (v.to) {
    // Push into the first picture, open it, and arrive in the second still moving.
    const push = (0.3 + 0.4 * travel) * Math.max(0.6, reach) * ease(clamp(t / 0.9));
    const open = t < 0.24 ? -0.5 : -0.02 + 1.15 * clamp((t - 0.24) / 0.74);
    g.uniform4f(u.cam, push, lx * 0.012, ly * 0.008 - 0.006 * t, over + 0.22 * ease(clamp(t)));
    g.uniform4f(u.camB, 0.2 * clamp(t), lx * 0.012, ly * 0.008, open);
  } else {
    g.uniform4f(u.cam, 0.34 * reach * travel * t, lx * 0.012 * reach, (ly * 0.008 - 0.012 * travel * t) * reach, over);
    g.uniform4f(u.camB, 0, 0, 0, -1);
  }
  g.drawArrays(g.TRIANGLES, 0, 3);
  v.ctx!.drawImage(s, 0, s.height - h, w, h, 0, 0, w, h);
  v.drawn = key;
  v.level = at;

  if (!c.isConnected) v.el.append(c);
  if (!("on" in c.dataset)) requestAnimationFrame(() => { if (v.drawn) c.dataset.on = ""; });
}

function release(v: View) {
  if (!v.canvas) return;
  v.canvas.width = v.canvas.height = 0;
  v.canvas.remove();
  v.canvas = v.ctx = null;
  v.drawn = "";
}

let frame = 0, last = 0, planned = 0;
function request() {
  if (!frame && views.size && !document.hidden) frame = requestAnimationFrame(tick);
}

function tick(time: number) {
  frame = 0;
  scroll = window.scrollY;
  const dt = last ? Math.min(0.25, (time - last) / 1000) : 1 / 60;
  if (stale) measure();
  if (time - planned > 200) { planned = time; plan(); }

  let moving = false, ahead: View | null = null;
  for (const v of views) {
    if (!v.visible) {
      v.far = distance(v);
      // Far behind: give the canvas's memory back. Near: get one scene drawn before it is seen.
      if (v.far > innerHeight * 5) release(v);
      else if (v.far < innerHeight * 3 && ready(v) && !v.drawn && (!ahead || v.far < ahead.far)) ahead = v;
      continue;
    }
    if (!ready(v)) continue;
    // A driven scene never lags its goal, so while the page scrolls keep timing frames for `pace` here.
    if (time - scrolledAt < 200) moving = true;
    const goal = [progress(v), v.leans ? aim[0] : 0, v.leans ? aim[1] : 0];
    // The first frame on screen is the still itself; the camera then eases to where the page is.
    if (!v.canvas) v.now = [v.driver ? goal[0] : 0, 0, 0];
    for (let i = 0; i < 3; i++) {
      // A driven scene takes its progress as it is: whoever drives it has done the damping.
      if (i === 0 && v.driver) { v.now[0] = goal[0]; continue; }
      v.now[i] += (goal[i] - v.now[i]) * (1 - Math.exp(-dt * (i ? 4 : 8)));
      if (Math.abs(goal[i] - v.now[i]) > 0.0006) moving = true;
      else v.now[i] = goal[i];
    }
    paint(v, level);
  }

  if (ahead) {
    if (!rushing()) {
      ahead.now = [progress(ahead), 0, 0];
      paint(ahead, 0);
    }
    moving = true;
  }

  // Slow frames: draw smaller. Fast again, or at rest: sharp.
  if (last) pace += (Math.min(100, time - last) - pace) * 0.1;
  if (++held > 20) {
    if (pace > 23 && level < LEVELS.length - 1) { level++; held = 0; }
    else if (pace < 18 && level > 0 && held > 90) { level--; held = 0; }
  }
  if (moving) {
    last = time;
    request();
  } else {
    last = 0;
    pace = 16.7;
    for (const v of views) if (v.visible && v.level > 0 && ready(v)) { v.drawn = ""; paint(v, 0); }
  }
}

/** Draw everything again from scratch: back from a hidden tab or the back/forward cache. */
function refresh() {
  if (document.hidden) { cancelAnimationFrame(frame); frame = 0; return; }
  for (const v of views) v.drawn = "";
  broken.clear();
  stale = true;
  scroll = window.scrollY;
  last = planned = 0;
  if (surface && gl && !gl.isContextLost() && !uniforms) compile();
  plan();
}

let wired = false;
function wire() {
  if (wired) return;
  wired = true;
  scroll = window.scrollY;
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });
  window.addEventListener("resize", () => {
    stale = true;
    // Let the shared canvas shrink to what the new window needs.
    if (surface) surface.width = surface.height = 1;
    for (const v of views) v.drawn = "";
    planned = 0;
    request();
  }, { passive: true });
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", (e) => { if (e.persisted) refresh(); });
  window.addEventListener("load", () => { stale = true; request(); });
  window.addEventListener("pointermove", (e) => {
    aim[0] = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1);
    aim[1] = clamp((e.clientY / innerHeight) * 2 - 1, -1, 1);
    for (const v of views) if (v.visible && v.leans) { request(); break; }
  }, { passive: true });
  // Content arriving above a scene moves it.
  new ResizeObserver(() => { stale = true; request(); }).observe(document.body);
}

export function mount(el: HTMLElement, { name, to, travel, pointer }: Options) {
  wire();
  boot();
  let box = el, pinned = false;
  for (let a: HTMLElement | null = el; a && a !== document.body; a = a.parentElement) {
    if (getComputedStyle(a).position === "sticky" && a.parentElement) { box = a.parentElement; pinned = true; break; }
  }
  const { reach = 1 } = SCENES[name] as { reach?: number };
  const focus = SCENES[name].focus.map((n) => n / 100);
  const driver = el.closest<HTMLElement>("[data-scene-progress]");
  const v: View = {
    el, name, to, travel, reach, focus, driver, box, pinned,
    img: el.querySelector("img")!,
    leans: pointer && matchMedia("(hover: hover) and (pointer: fine)").matches,
    focusB: to ? SCENES[to].focus.map((n) => n / 100) : focus,
    top: 0, tall: 0, width: el.clientWidth, height: el.clientHeight, visible: false, far: Infinity,
    urls: null, canvas: null, ctx: null, now: [0, 0, 0], drawn: "", level: 0,
  };
  views.add(v);
  stale = true;

  const replan = () => { planned = 0; request(); };
  v.img.addEventListener("load", replan);
  const io = new IntersectionObserver((entries) => {
    const e = entries[entries.length - 1];
    const was = v.visible;
    v.visible = e.isIntersecting && e.intersectionRect.width * e.intersectionRect.height > 0;
    if (v.visible === was) return;
    // Coming back into view it starts where the page is, with no catching up to do.
    if (v.visible && v.canvas && ready(v)) v.now = [progress(v), 0, 0];
    replan();
  }, { threshold: [0, 0.001] });
  io.observe(el);
  const ro = new ResizeObserver(() => {
    v.width = el.clientWidth;
    v.height = el.clientHeight;
    stale = true;
    replan();
  });
  ro.observe(el);
  // Drawn at once, in the same frame as whatever else moved with this value, so the two line up.
  const mo = driver ? new MutationObserver(() => {
    if (!v.visible || !v.canvas || !ready(v)) { request(); return; }
    const t = progress(v);
    if (t === v.now[0]) return;
    v.now[0] = t;
    paint(v, level);
    request();
  }) : null;
  mo?.observe(driver!, { attributes: true, attributeFilter: ["style"] });
  replan();

  return () => {
    v.img.removeEventListener("load", replan);
    io.disconnect();
    ro.disconnect();
    mo?.disconnect();
    release(v);
    views.delete(v);
    if (views.size) replan();
    else { cancelAnimationFrame(frame); frame = 0; wanted = []; }
  };
}
