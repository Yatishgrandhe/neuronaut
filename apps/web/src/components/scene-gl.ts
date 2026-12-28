/**
 * The depth renderer behind <Scene>: raw WebGL 2. Each frame marches the depth map for every pixel as seen
 * from a camera that has moved forward (dolly) and a little sideways (lean), so near things grow and pass
 * faster than far ones. At most two contexts are live; other scenes show their still picture.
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

const loadImage = (src: string) => new Promise<HTMLImageElement>((ok, fail) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = fail;
  im.src = src;
});

function program(gl: WebGL2RenderingContext) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
  gl.useProgram(p);
  return p;
}

function texture(gl: WebGL2RenderingContext, unit: number, im: HTMLImageElement, mip: boolean) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
}

/* ---- the two-context limit: the scenes with most on screen hold them ---- */
type Slot = { area: number; live: boolean; start: () => void; end: () => void };
const slots = new Set<Slot>();

function share() {
  const want = [...slots].filter((s) => s.area > 0).sort((a, b) => b.area - a.area || Number(b.live) - Number(a.live)).slice(0, 2);
  // A scene that has left the screen keeps its context until someone else needs it.
  const keep = [...slots].filter((s) => s.live && !want.includes(s)).slice(0, 2 - want.length);
  for (const s of slots) if (s.live && !want.includes(s) && !keep.includes(s)) s.end();
  for (const s of want) if (!s.live) s.start();
}

export function mount(el: HTMLElement, { name, to, travel, pointer }: Options) {
  const img = el.querySelector("img")!;
  const focus = SCENES[name].focus.map((v) => v / 100);
  const focusB = to ? SCENES[to].focus.map((v) => v / 100) : focus;
  const driver = el.closest<HTMLElement>("[data-scene-progress]");
  const { reach = 1 } = SCENES[name] as { reach?: number };
  const leans = pointer && matchMedia("(hover: hover) and (pointer: fine)").matches;
  const abort = new AbortController();
  const { signal } = abort;

  let canvas: HTMLCanvasElement | null = null;
  let draw: ((s: number[]) => void) | null = null;
  let frame = 0, last = 0, turn = 0, failed = false;
  let width = 0, height = 0;
  const now = [0, 0, 0]; // progress, lean x, lean y: what is on screen, easing towards the target
  const aim = [0, 0];

  function progress() {
    if (driver) return clamp(Number.parseFloat(driver.style.getPropertyValue("--p")) || 0);
    const r = el.getBoundingClientRect();
    const top = r.top + window.scrollY;
    // From the moment it shows (the top of the page for a first screen) until it has gone.
    const start = Math.max(0, top - window.innerHeight);
    return clamp((window.scrollY - start) / (top + r.height - start || 1));
  }

  function tick(time: number) {
    frame = 0;
    if (!draw) return;
    const dt = last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
    last = time;
    const goal = [progress(), aim[0], aim[1]];
    let moving = false;
    for (let i = 0; i < 3; i++) {
      now[i] += (goal[i] - now[i]) * (1 - Math.exp(-dt * (i ? 4 : 8)));
      if (Math.abs(goal[i] - now[i]) > 0.0004) moving = true;
      else now[i] = goal[i];
    }
    draw(now);
    if (moving) wake();
    else last = 0;
  }
  function wake() {
    if (!frame && draw && slot.area > 0 && !document.hidden) frame = requestAnimationFrame(tick);
  }

  async function start() {
    const mine = ++turn;
    slot.live = true;
    try {
      if (!img.complete || !img.naturalWidth) await new Promise((ok, fail) => { img.addEventListener("load", ok, { once: true, signal }); img.addEventListener("error", fail, { once: true, signal }); });
      const big = el.clientWidth * Math.min(devicePixelRatio, 1.5) > 1300 ? 1920 : 1280;
      const [photo, depth, photoB, depthB] = await Promise.all([
        loadImage(img.currentSrc),
        loadImage(`/scenes/${name}-depth.webp`),
        to ? loadImage(`/scenes/${to}-${big}.webp`) : null,
        to ? loadImage(`/scenes/${to}-depth.webp`) : null,
      ]);
      if (mine !== turn || !slot.live) return;

      const c = document.createElement("canvas");
      c.setAttribute("aria-hidden", "true");
      const gl = c.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
      if (!gl) throw new Error("no webgl2");
      canvas = c;
      const p = program(gl);
      const u = (n: string) => gl.getUniformLocation(p, n);
      texture(gl, 0, photo, true);
      texture(gl, 1, depth, true);
      if (photoB && depthB) { texture(gl, 2, photoB, true); texture(gl, 3, depthB, false); }
      ["photo", "depth", "photoB", "depthB"].forEach((n, i) => gl.uniform1i(u(n), to || i < 2 ? i : 0));
      gl.uniform2f(u("focus"), focus[0], focus[1]);
      gl.uniform2f(u("fitB"), focusB[0], focusB[1]);
      const uSize = u("size"), uFit = u("fit"), uCam = u("cam"), uCamB = u("camB");

      draw = ([t, lx, ly]) => {
        const scale = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 1.5);
        const w = Math.round(width * scale), h = Math.round(height * scale);
        if (!w || !h) return;
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
        // The same sums as `object-fit: cover` with `object-position: fx fy`.
        const k = Math.max(w / photo.naturalWidth, h / photo.naturalHeight);
        const dw = photo.naturalWidth * k, dh = photo.naturalHeight * k;
        gl.uniform2f(uSize, w, h);
        gl.uniform4f(uFit, (w - dw) * focus[0], (h - dh) * focus[1], dw, dh);

        const lean = Math.hypot(lx, ly);
        const over = 1 + 0.03 * Math.min(1, lean + t * 3);
        if (to) {
          // Push into the first picture, open it, and arrive in the second still moving.
          const push = (0.3 + 0.4 * travel) * Math.max(0.6, reach) * ease(clamp(t / 0.9));
          const open = t < 0.24 ? -0.5 : -0.02 + 1.15 * clamp((t - 0.24) / 0.74);
          gl.uniform4f(uCam, push, lx * 0.012, ly * 0.008 - 0.006 * t, over + 0.22 * ease(clamp(t)));
          gl.uniform4f(uCamB, 0.2 * clamp(t), lx * 0.012, ly * 0.008, open);
        } else {
          gl.uniform4f(uCam, 0.34 * reach * travel * t, lx * 0.012 * reach, (ly * 0.008 - 0.012 * travel * t) * reach, over);
          gl.uniform4f(uCamB, 0, 0, 0, -1);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };

      // Only a real loss counts: end() gives the context back itself, and this event then arrives late.
      c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (canvas !== c) return; failed = true; end(); }, { once: true });
      width = el.clientWidth;
      height = el.clientHeight;
      // First frame is the still itself, pixel for pixel; the camera then eases to where the page is.
      now.fill(0);
      draw(now);
      el.append(c);
      requestAnimationFrame(() => { c.dataset.on = ""; });
      last = 0;
      wake();
    } catch {
      failed = true;
      if (mine === turn) end();
    }
  }

  function end() {
    turn++;
    slot.live = false;
    cancelAnimationFrame(frame);
    frame = 0;
    draw = null;
    if (canvas) {
      canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
      canvas = null;
    }
    if (failed) slot.area = 0;
  }

  const slot: Slot = { area: 0, live: false, start: () => { if (!failed) void start(); }, end };
  slots.add(slot);

  const io = new IntersectionObserver(([e]) => {
    slot.area = failed || !e.isIntersecting ? 0 : e.intersectionRect.width * e.intersectionRect.height;
    share();
    wake();
  }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
  io.observe(el);

  const ro = new ResizeObserver(() => { width = el.clientWidth; height = el.clientHeight; if (draw) draw(now); wake(); });
  ro.observe(el);
  const mo = driver ? new MutationObserver(wake) : null;
  mo?.observe(driver!, { attributes: true, attributeFilter: ["style"] });

  window.addEventListener("scroll", wake, { passive: true, capture: true, signal });
  document.addEventListener("visibilitychange", () => { last = 0; wake(); }, { signal });
  if (leans) window.addEventListener("pointermove", (e) => {
    aim[0] = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1);
    aim[1] = clamp((e.clientY / innerHeight) * 2 - 1, -1, 1);
    wake();
  }, { passive: true, signal });

  return () => {
    abort.abort();
    io.disconnect();
    ro.disconnect();
    mo?.disconnect();
    end();
    slots.delete(slot);
    share();
  };
}
