// The hero's neural globe: a hand-rolled 3D projection on a 2D canvas (no library). Loaded lazily
// by globe.tsx after first paint; nothing here runs during load.
//
// What is drawn: the top cap of a sphere whose midnight disc is plain CSS (.h6-dome::before). The
// canvas adds the photograph of the Earth's limb at night (NASA, from the ISS), bent to the disc's
// rim and faded into the midnight, then the wireframe arcs, the dim surface dots, the lesson
// pathway and its twelve nodes. The photo is fetched here, after first paint, and only ever drawn
// on the canvas, so it is never the page's largest paint and moves nothing. The sphere's pole leans towards the viewer and the whole thing turns about that pole.
//
// Cost: one frame is about 1,100 line segments, 300 small rects and 12 sprites. The loop stops when
// the dome is off screen or the tab is hidden, and in "still" mode (reduced motion, Save-Data, four
// cores or fewer) a frame is drawn only when something changes.

export type GlobeNode = { n: string; title: string };
export type GlobeEvents = { hover: (i: number | null) => void; select: (i: number) => void };
export type GlobeHandle = {
  /** Mark a lesson as selected; `bring` turns the globe so it is in view. */
  select: (i: number | null, bring?: boolean) => void;
  /** Show the tooltip for a lesson (keyboard focus on its button), or clear it. */
  focus: (i: number | null) => void;
  /** Send the orange pulse along the pathway. */
  pulse: () => void;
  destroy: () => void;
};

const TILT = (18 * Math.PI) / 180; // how far the pole leans towards the viewer
const SIN_T = Math.sin(TILT);
const COS_T = Math.cos(TILT);
const SPIN = (Math.PI * 2) / 150000; // one turn in 150 s
const PATH_STEPS = 10;
const PULSE_MS = 1900;
const ORANGE = "#ff5a1f";
const GOLD = "#ffb020";
const RIM = 8; // the disc sits this far below the top of its box (room for the rim glow); see .h6-dome::before
// The limb photo: a strip cut from the ISS photograph with the horizon straightened (the airglow's
// outer edge is LIMB_ROW of the way down it). Two widths; the small one is 11 KB.
const LIMB = { small: "/hero/earth-limb-960.webp", large: "/hero/earth-limb-1600.webp" };
const LIMB_ROW = 0.05;
const MIDNIGHT = "18,22,51";

const rad = (d: number) => (d * Math.PI) / 180;
/** Unit vector in the pole frame (y is the pole) for a colatitude and longitude. */
const vec = (c: number, l: number): [number, number, number] => [Math.sin(c) * Math.sin(l), Math.cos(c), Math.sin(c) * Math.cos(l)];

function glowSprite(color: string, size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (g) {
    const r = size / 2;
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, color + "88");
    grad.addColorStop(0.35, color + "33");
    grad.addColorStop(1, color + "00");
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  return c;
}

export function mountGlobe(host: HTMLElement, canvas: HTMLCanvasElement, tip: HTMLElement, nodes: GlobeNode[], on: GlobeEvents, still: boolean): GlobeHandle {
  const maybe = canvas.getContext("2d");
  if (!maybe) return { select() {}, focus() {}, pulse() {}, destroy() {} };
  const ctx: CanvasRenderingContext2D = maybe;
  const N = nodes.length;

  /* ---------- Static geometry, in the pole frame ---------- */
  // Lesson nodes: a spiral out from the pole, in lesson order.
  const nodeV = nodes.map((_, i) => vec(rad(9 + (15 * i) / Math.max(1, N - 1)), rad(i * 49)));
  // The pathway: great-circle arcs between consecutive lessons.
  const pathV: [number, number, number][] = [];
  for (let i = 0; i < N - 1; i++) {
    const a = nodeV[i];
    const b = nodeV[i + 1];
    const om = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    const so = Math.sin(om) || 1;
    for (let s = i === 0 ? 0 : 1; s <= PATH_STEPS; s++) {
      const t = s / PATH_STEPS;
      const ka = Math.sin((1 - t) * om) / so;
      const kb = Math.sin(t * om) / so;
      pathV.push([a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb, a[2] * ka + b[2] * kb]);
    }
  }
  // Wireframe: latitude rings and meridians over the cap that can come into view.
  const rings: [number, number, number][][] = [];
  for (let c = 7; c <= 63; c += 7) {
    const ring: [number, number, number][] = [];
    for (let l = 0; l <= 360; l += 5) ring.push(vec(rad(c), rad(l)));
    rings.push(ring);
  }
  for (let l = 0; l < 360; l += 20) {
    const mer: [number, number, number][] = [];
    for (let c = 7; c <= 63; c += 4) mer.push(vec(rad(c), rad(l)));
    rings.push(mer);
  }
  // Surface dots: a Fibonacci lattice, kept where it can be seen.
  const dots: [number, number, number][] = [];
  const TOTAL = 1500;
  const GA = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < TOTAL; i++) {
    const y = 1 - (i + 0.5) * (2 / TOTAL);
    if (y < 0.48) break;
    const r = Math.sqrt(1 - y * y);
    dots.push([Math.cos(GA * i) * r, y, Math.sin(GA * i) * r]);
  }

  const glowO = glowSprite(ORANGE, 64);
  const glowG = glowSprite(GOLD, 64);

  /* ---------- State ---------- */
  let W = 0;
  let H = 0;
  let R = 1;
  let dpr = 1;
  let phi = rad(20); // lesson 1.1 starts at the front, a little right of centre
  let touched = false; // until the visitor does something, the label stays on the front-most lesson
  let selected: number | null = null;
  let hovered: number | null = null;
  let focused: number | null = null;
  let pulseAt = 0; // start time, 0 = none
  let bring: { from: number; to: number; at: number } | null = null;
  let dragging: { x: number; phi: number; moved: boolean; id: number } | null = null;
  let idleUntil = 0; // auto-rotation waits until this time after a drag
  let raf = 0;
  let last = 0;
  let onScreen = false;
  let dead = false;
  // The limb photo, tinted once (strip), then bent to the rim at the canvas's size (backdrop).
  let strip: HTMLCanvasElement | null = null;
  let backdrop: HTMLCanvasElement | null = null;
  // What lies over the dome (the verdict card, the lesson plate), in the host's coordinates: a label is never put under them.
  let covers: { l: number; t: number; r: number; b: number }[] = [];
  // Projected node positions from the last frame (CSS px in the host), for hit-testing and the tooltip.
  const P = pathV.length;
  const sx = new Float32Array(P);
  const sy = new Float32Array(P);
  const sz = new Float32Array(P);
  const px = new Float32Array(N);
  const py = new Float32Array(N);
  const pz = new Float32Array(N);

  // Rotate about the pole by phi, lean by TILT, project straight on. out = [x, y, depth].
  let sinP = 0;
  let cosP = 1;
  const out = [0, 0, 0];
  const project = (v: [number, number, number]) => {
    const x = v[0] * cosP + v[2] * sinP;
    const z = -v[0] * sinP + v[2] * cosP;
    const y = v[1] * COS_T - z * SIN_T;
    out[0] = W / 2 + R * x;
    out[1] = RIM + R * (1 - y);
    out[2] = v[1] * SIN_T + z * COS_T;
  };

  function draw(now: number) {
    sinP = Math.sin(phi);
    cosP = Math.cos(phi);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (backdrop) ctx.drawImage(backdrop, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const maxY = H + 8;

    // Wireframe arcs
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(143,160,255,0.2)";
    ctx.beginPath();
    for (const ring of rings) {
      let pen = false;
      for (const v of ring) {
        project(v);
        if (out[2] <= 0.02 || out[1] > maxY) {
          pen = false;
          continue;
        }
        if (pen) ctx.lineTo(out[0], out[1]);
        else ctx.moveTo(out[0], out[1]);
        pen = true;
      }
    }
    ctx.stroke();

    // Surface dots, dimmer towards the limb
    ctx.fillStyle = "rgba(190,198,222,0.62)";
    ctx.beginPath();
    for (const v of dots) {
      project(v);
      if (out[2] <= 0.12 || out[1] > maxY) continue;
      const s = out[2] > 0.4 ? 2.2 : 1.6;
      ctx.rect(out[0] - s / 2, out[1] - s / 2, s, s);
    }
    ctx.fill();

    // The pathway, then the pulse travelling along it
    for (let i = 0; i < P; i++) {
      project(pathV[i]);
      sx[i] = out[0];
      sy[i] = out[1];
      sz[i] = out[2];
    }
    const stroke = (from: number, to: number) => {
      ctx.beginPath();
      let pen = false;
      for (let i = Math.max(0, from); i <= Math.min(P - 1, to); i++) {
        if (sz[i] <= 0.02) {
          pen = false;
          continue;
        }
        if (pen) ctx.lineTo(sx[i], sy[i]);
        else ctx.moveTo(sx[i], sy[i]);
        pen = true;
      }
      ctx.stroke();
    };
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = "rgba(255,138,76,0.5)";
    stroke(0, P - 1);

    let pulse = -1; // 0..1 along the path
    if (pulseAt) {
      const t = (now - pulseAt) / PULSE_MS;
      if (t >= 1) pulseAt = 0;
      else pulse = still && matchMedia("(prefers-reduced-motion: reduce)").matches ? 2 : t;
    }
    if (pulse === 2) {
      // Reduced motion: the whole pathway lights at once, no travel.
      ctx.lineWidth = 3;
      ctx.strokeStyle = ORANGE;
      stroke(0, P - 1);
    } else if (pulse >= 0) {
      const head = pulse * 1.15 * (P - 1);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = ORANGE;
      stroke(Math.floor(head - P * 0.15), Math.floor(head));
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#ffd9a0";
      stroke(Math.floor(head - P * 0.04), Math.floor(head));
    }

    // Lesson nodes
    for (let i = 0; i < N; i++) {
      project(nodeV[i]);
      px[i] = out[0];
      py[i] = out[1];
      pz[i] = out[2];
      if (out[2] <= 0.03 || out[1] > maxY) continue;
      const gold = i % 4 === 0; // the first lesson of each unit
      const hit = pulse === 2 || (pulse >= 0 && Math.abs(pulse * 1.15 - i / (N - 1)) < 0.07);
      const big = i === selected || i === hovered || i === focused;
      const r = (gold ? 6 : 4.5) + (big ? 1.5 : 0) + (hit ? 2.5 : 0);
      const fade = Math.min(1, out[2] * 5);
      ctx.globalAlpha = fade;
      const g = r * (hit ? 7 : 5);
      ctx.drawImage(gold ? glowG : glowO, out[0] - g, out[1] - g, g * 2, g * 2);
      ctx.fillStyle = gold ? GOLD : ORANGE;
      ctx.beginPath();
      ctx.arc(out[0], out[1], r, 0, Math.PI * 2);
      ctx.fill();
      if (i === selected) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#f4f6fa";
        ctx.beginPath();
        ctx.arc(out[0], out[1], r + 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    placeTip();
  }

  /* ---------- Tooltip (a DOM element, moved with transform only) ---------- */
  let tipFor: number | null = null;
  const under = (l: number, t: number, r: number, b: number) => covers.some((c) => l < c.r && r > c.l && t < c.b && b > c.t);
  function placeTip() {
    // A lesson can carry the label when its node is on the front, on screen and not under the card or the plate.
    const seen = (k: number) => pz[k] > 0.05 && py[k] < H - 8 && py[k] > 0 && px[k] > 24 && px[k] < W - 24 && !under(px[k] - 6, py[k] - 6, px[k] + 6, py[k] + 6);
    const asked = hovered ?? focused ?? (touched ? selected : null);
    let i = asked;
    if (i === null && !touched) {
      // The default label: lesson 1.1 while it is in view, otherwise whichever lesson is nearest the front.
      if (seen(0)) i = 0;
      else {
        let best = 0;
        for (let k = 0; k < N; k++) {
          if (seen(k) && pz[k] > best) {
            best = pz[k];
            i = k;
          }
        }
      }
    }
    // A lesson the visitor asked for keeps its label while it is on the front at all (it is then put clear of the card).
    const ok = i !== null && (seen(i) || (i === asked && pz[i] > 0.05 && py[i] < H && px[i] > 0 && px[i] < W));
    if (!ok || i === null) {
      if (tipFor !== null) {
        tip.dataset.show = "false";
        tipFor = null;
      }
      return;
    }
    if (tipFor !== i) {
      tip.textContent = `${nodes[i].n} \u00b7 ${nodes[i].title}`;
      tip.dataset.show = "true";
      tipFor = i;
    }
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    const x = Math.max(8, Math.min(W - tw - 8, px[i] - tw / 2));
    // Under the node if that is clear, else above it, else beside it; never under the card or the plate.
    const fits = (tx: number, ty: number) => tx >= 8 && tx + tw <= W - 8 && ty >= 2 && ty + th <= H - 2 && !under(tx, ty, tx + tw, ty + th);
    const spots: [number, number][] = [
      [x, py[i] + 18],
      [x, py[i] - 18 - th],
      [px[i] + 16, py[i] - th / 2],
      [px[i] - 16 - tw, py[i] - th / 2],
    ];
    let spot = spots.find(([tx, ty]) => fits(tx, ty));
    if (!spot) {
      // No clear spot by the node: the first clear row below whatever covers it.
      let ty = Math.max(2, py[i] + 18);
      for (const c of covers) if (x < c.r && x + tw > c.l && ty < c.b && ty + th > c.t) ty = c.b + 6;
      spot = [x, Math.min(H - th - 2, ty)];
      if (under(spot[0], spot[1], spot[0] + tw, spot[1] + th)) {
        tip.dataset.show = "false";
        tipFor = null;
        return;
      }
    }
    tip.style.transform = `translate(${Math.round(spot[0])}px, ${Math.round(spot[1])}px)`;
  }

  /* ---------- Loop ---------- */
  const animating = () => !still || pulseAt !== 0 || bring !== null;
  function frame(now: number) {
    raf = 0;
    if (dead) return;
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    if (bring) {
      const t = Math.min(1, (now - bring.at) / 700);
      const e = 1 - Math.pow(1 - t, 3);
      phi = bring.from + (bring.to - bring.from) * e;
      if (t >= 1) bring = null;
    } else if (!still && !dragging && now > idleUntil && hovered === null && focused === null) {
      phi += SPIN * dt;
    }
    draw(now);
    if (animating() && onScreen && !document.hidden) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  const kick = () => {
    if (!raf && !dead && onScreen && !document.hidden) raf = requestAnimationFrame(frame);
  };

  /* ---------- Size ---------- */
  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    W = w;
    H = h;
    R = Math.max(0.6 * w, 520); // the same circle as .h6-dome::before
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    measureCovers();
    bend();
    kick();
  }
  function measureCovers() {
    const b = host.getBoundingClientRect();
    covers = [];
    for (const el of host.parentElement?.querySelectorAll<HTMLElement>("[data-globe-cover]") ?? []) {
      const r = el.getBoundingClientRect();
      if (r.width && r.bottom > b.top && r.top < b.bottom) covers.push({ l: r.left - b.left - 4, t: r.top - b.top - 4, r: r.right - b.left + 4, b: r.bottom - b.top + 4 });
    }
  }
  // Bend the photo strip to the disc: thin vertical slices, each hung from the rim at its x. Done
  // once per size, into a canvas the frame loop only copies.
  function bend() {
    if (!strip || !W) return;
    const c = backdrop ?? document.createElement("canvas");
    c.width = canvas.width;
    c.height = canvas.height;
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cy = RIM + R;
    g.beginPath();
    g.arc(W / 2, cy, R - 0.5, 0, Math.PI * 2);
    g.clip();
    const iw = strip.width;
    const ih = strip.height;
    // Wide: the strip spans the width. Narrow: it is as deep as the band of globe in view, so it has faded out by the bottom edge.
    const drop = R - Math.sqrt(Math.max(0, R * R - (W / 2) * (W / 2)));
    const depth = W >= 700 ? Math.max(200, (W / iw) * ih) : Math.max(60, H - drop - 4);
    const k = Math.max(W / iw, depth / ih);
    const STEP = 3;
    for (let x = 0; x < W; x += STEP) {
      const dx = x + STEP / 2 - W / 2;
      if (Math.abs(dx) >= R) continue;
      const edge = cy - Math.sqrt(R * R - dx * dx);
      if (edge > H) continue;
      const from = Math.max(0, Math.min(iw - STEP / k, (x - W / 2) / k + iw / 2));
      g.drawImage(strip, from, 0, STEP / k, ih, x, edge - LIMB_ROW * ih * k, STEP + 0.6, ih * k);
    }
    backdrop = c;
  }
  const photo = new Image();
  photo.decoding = "async";
  photo.onload = () => {
    if (dead) return;
    // Tint once: the midnight over the photo, light at the rim and solid by the strip's bottom edge, so
    // the nodes and their labels keep their contrast and the photo ends in the disc's own colour.
    const c = document.createElement("canvas");
    c.width = photo.naturalWidth;
    c.height = photo.naturalHeight;
    const g = c.getContext("2d");
    if (!g) return;
    g.drawImage(photo, 0, 0);
    const fade = g.createLinearGradient(0, 0, 0, c.height);
    fade.addColorStop(0, `rgba(${MIDNIGHT},0.12)`);
    fade.addColorStop(0.3, `rgba(${MIDNIGHT},0.5)`);
    fade.addColorStop(0.7, `rgba(${MIDNIGHT},0.82)`);
    fade.addColorStop(1, `rgba(${MIDNIGHT},1)`);
    g.fillStyle = fade;
    g.fillRect(0, 0, c.width, c.height);
    strip = c;
    bend();
    kick();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const io = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (onScreen) kick();
  });
  io.observe(host);
  const onVis = () => kick();
  document.addEventListener("visibilitychange", onVis);

  /* ---------- Pointer ---------- */
  const at = (e: PointerEvent) => {
    const b = host.getBoundingClientRect();
    const x = e.clientX - b.left;
    const y = e.clientY - b.top;
    let best = -1;
    let bd = 24 * 24;
    for (let i = 0; i < N; i++) {
      if (pz[i] <= 0.03) continue;
      const d = (px[i] - x) ** 2 + (py[i] - y) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  };
  const setHover = (i: number | null) => {
    if (i === hovered) return;
    hovered = i;
    if (i !== null) touched = true;
    host.style.cursor = i === null ? "" : "pointer";
    on.hover(i);
    kick();
  };
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    dragging = { x: e.clientX, phi, moved: false, id: e.pointerId };
    bring = null;
  };
  const onMove = (e: PointerEvent) => {
    if (dragging && e.pointerId === dragging.id) {
      const dx = e.clientX - dragging.x;
      if (!dragging.moved && Math.abs(dx) > 5) {
        dragging.moved = true;
        touched = true;
        host.setPointerCapture(e.pointerId);
        host.dataset.drag = "true";
        setHover(null);
      }
      if (dragging.moved) {
        phi = dragging.phi + dx / (R * 0.42);
        kick();
      }
      return;
    }
    if (e.pointerType !== "touch") {
      const i = at(e);
      setHover(i < 0 ? null : i);
    }
  };
  const onUp = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    const moved = dragging.moved;
    dragging = null;
    delete host.dataset.drag;
    idleUntil = performance.now() + 2500;
    if (!moved) {
      const i = at(e);
      if (i >= 0) {
        touched = true;
        on.select(i);
      }
    }
    kick();
  };
  const onLeave = () => setHover(null);
  const onCancel = () => {
    dragging = null;
    delete host.dataset.drag;
  };
  host.addEventListener("pointerdown", onDown);
  host.addEventListener("pointermove", onMove);
  host.addEventListener("pointerup", onUp);
  host.addEventListener("pointerleave", onLeave);
  host.addEventListener("pointercancel", onCancel);

  resize();
  photo.src = W * dpr > 1000 ? LIMB.large : LIMB.small;

  // Turn the shortest way so the node sits at the front right: well round to the side on a wide
  // screen (higher up, so it is in the first screen), nearer the middle on a phone (so it is on it).
  function turnTo(i: number) {
    const lon = Math.atan2(nodeV[i][0], nodeV[i][2]);
    const want = rad(W < 700 ? 30 : 68) - lon;
    const to = phi + Math.atan2(Math.sin(want - phi), Math.cos(want - phi));
    if (still) phi = to;
    else bring = { from: phi, to, at: performance.now() };
  }

  return {
    select(i, toView) {
      selected = i;
      if (i !== null && toView) {
        touched = true;
        turnTo(i);
      }
      kick();
    },
    focus(i) {
      focused = i;
      // Keyboard focus turns the lesson into view, so its label can always be shown.
      if (i !== null) {
        touched = true;
        turnTo(i);
      }
      kick();
    },
    pulse() {
      pulseAt = performance.now();
      kick();
    },
    destroy() {
      dead = true;
      photo.onload = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerup", onUp);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointercancel", onCancel);
    },
  };
}
