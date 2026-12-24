// The hero's neural field: a hand-rolled 3D projection on a 2D canvas (no library) that fills the
// whole hero behind its text. Loaded lazily by hero-console.tsx after first paint; nothing here runs
// during load.
//
// What is drawn: a slowly turning volume of faint neurons and their links, a contoured "topography"
// floor under them, and the twelve lessons on one orbit through the middle. Neurons and links are
// wiped, softly, from behind the headline, the text and the card, so words always sit on plain midnight.
//
// Feedback: setMood() re-shapes the field for the prompt checker's verdict. "crosses" pulls every
// neuron in towards an orange core, agitated, with the outer ones gone dim (the AI doing the
// synthesis); "fine" opens the field out into an even amber and periwinkle constellation (the student
// doing the thinking). setDone() marks finished lessons, and pulse() sends a ring out from the core.
//
// Cost (DESIGN.md v7, "Memory and battery"): the loop stops when the hero is off screen or the tab is
// hidden. While nothing but the slow turn is happening it draws 30 frames a second. In "still" mode
// (reduced motion, Save-Data, four cores or fewer) a frame is drawn only when something changes. A
// steady frame allocates nothing: colours are strings made when the mood changes and strength is
// globalAlpha. The bitmap is capped at 2x and at MAX_PIXELS, and is given back on destroy().

export type GlobeNode = { n: string; title: string; concept?: string };
export type GlobeMood = "neutral" | "fine" | "depends" | "crosses";
export type GlobeEvents = { hover: (i: number | null) => void; select: (i: number) => void };
export type GlobeHandle = {
  /** Mark a lesson as selected; `bring` turns the field so it sits at the front centre. */
  select: (i: number | null, bring?: boolean) => void;
  /** Show the tooltip for a lesson and turn it to the front (keyboard focus or a hover on its dock button), or clear it. */
  focus: (i: number | null) => void;
  /** Send the pulse: the lesson pathway travels, and a ring spreads out from the core, tinted by mood. */
  pulse: () => void;
  /** Shape the field for a verdict. aiPercent is the share of the work done by the AI (0..100). */
  setMood: (mood: GlobeMood, aiPercent: number) => void;
  /** Mark finished lessons (index-aligned with the nodes). */
  setDone: (done: boolean[]) => void;
  destroy: () => void;
};

type RGB = [number, number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const TILT = rad(19); // the field is seen from a little above
const SIN_T = Math.sin(TILT);
const COS_T = Math.cos(TILT);
const SPIN = (Math.PI * 2) / 200000; // one turn in 200 s
const PATH_STEPS = 10;
const PULSE_MS = 1900;
const WAVE_MS = 1600; // the ring out from the core
const MOOD_MS = 750; // how long a change of shape takes
const STATIC_WAVE_MS = 600; // the single highlighted frame under reduced motion
const AMBIENT = 120;
const AMBIENT_SMALL = 48; // phones draw fewer
const RINGS = 6;
const RING_PTS = 64;
const MAX_PIXELS = 8_000_000; // 32 MB of bitmap at most: a 2560px hero is drawn at about 1.5x, not 2x
const IDLE_FRAME_MS = 30; // the slow turn alone is drawn at 30 frames a second
const WIPE = 28; // one pixel of the text mask is this many on screen; the upscaling makes its soft edge
const DASH = [3, 9];
const NO_DASH: number[] = [];
const FLOOR_Y = 0.5;
const ORANGE = "#ff5a1f";
const GOLD = "#ffb020";
const DONE = "#ffd27a";
const MIST: RGB = [174, 182, 204];
const OR: RGB = [255, 90, 31];
const AM: RGB = [255, 176, 32];
const PERI: RGB = [143, 160, 255];

// The numbers a mood looks like. Blended per frame between the old and new mood.
type Look = {
  spread: number; // radius scale of the whole field: <1 pulls in to the core, >1 opens it out
  agit: number; // 0..1: jitter of the neurons (agitation)
  hot: number; // 0..1: strength of the orange core
  dim: number; // 0..1: how far the outer neurons go quiet
  glow: number; // 0..1: an even amber light over everything
  amber: number; // 0..1: amber over the neurons and links
  cob: number; // 0..1: periwinkle pathways and a share of periwinkle neurons
};
const LOOK_KEYS = ["spread", "agit", "hot", "dim", "glow", "amber", "cob"] as const;

function aimLook(m: GlobeMood, ai: number, o: Look) {
  const a = ai / 100;
  const s = 1 - a; // how much the student is steering
  o.spread = m === "crosses" ? 1 - 0.58 * a : m === "fine" ? 1.1 + 0.08 * s : m === "depends" ? 0.9 : 1;
  o.agit = m === "crosses" ? a : m === "depends" ? 0.2 : 0;
  o.hot = m === "crosses" ? a : m === "neutral" ? 0.2 : 0;
  o.dim = m === "crosses" ? 1 : 0;
  o.glow = m === "fine" ? 0.8 * s + 0.2 : m === "depends" ? 0.3 : 0;
  o.amber = m === "fine" ? 1 : m === "depends" ? 0.55 : 0;
  o.cob = m === "fine" ? 1 : 0;
}
const copyLook = (from: Look, to: Look) => {
  for (const k of LOOK_KEYS) to[k] = from[k];
};
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const WAVE: Record<GlobeMood, string> = { neutral: css(OR), fine: "rgb(255,200,120)", depends: css(AM), crosses: css(OR) };
const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

/** A small seeded generator, so the field is the same on every visit (and on the server's idea of it). */
function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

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
  if (!maybe) return { select() {}, focus() {}, pulse() {}, setMood() {}, setDone() {}, destroy() {} };
  const ctx: CanvasRenderingContext2D = maybe;
  const N = nodes.length;
  const hero = host.closest<HTMLElement>(".h6-hero") ?? host.parentElement ?? host;

  /* ---------- Static geometry, in cylindrical coordinates about the core (r, angle, y; y is down) ---------- */
  const rand = rng(20261211);
  const aR = new Float32Array(AMBIENT);
  const aT = new Float32Array(AMBIENT);
  const aY = new Float32Array(AMBIENT);
  const aInner = new Uint8Array(AMBIENT); // near the core: these go orange in "crosses"
  const aPeri = new Uint8Array(AMBIENT); // a share that goes periwinkle in "fine"
  for (let i = 0; i < AMBIENT; i++) {
    aR[i] = 0.12 + Math.sqrt(rand()) * 1.55;
    aT[i] = rand() * Math.PI * 2;
    // Most neurons float above the core (up the screen, behind the text); the rest lie near its plane.
    aY[i] = rand() < 0.55 ? -0.25 - Math.pow(rand(), 0.85) * 2.0 : (rand() - 0.5) * 0.7;
    aInner[i] = aR[i] < 0.62 && Math.abs(aY[i]) < 0.6 ? 1 : 0;
    aPeri[i] = i % 3 === 0 ? 1 : 0;
  }
  // Links: each neuron to its two nearest (in the rest positions), without repeats.
  const edges: number[] = [];
  {
    const seen = new Set<number>();
    const pos = (i: number): [number, number, number] => [aR[i] * Math.sin(aT[i]), aY[i] * 0.7, aR[i] * Math.cos(aT[i])];
    for (let i = 0; i < AMBIENT; i++) {
      const p = pos(i);
      let b1 = -1;
      let b2 = -1;
      let d1 = Infinity;
      let d2 = Infinity;
      for (let j = 0; j < AMBIENT; j++) {
        if (j === i) continue;
        const q = pos(j);
        const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
        if (d < d1) {
          d2 = d1;
          b2 = b1;
          d1 = d;
          b1 = j;
        } else if (d < d2) {
          d2 = d;
          b2 = j;
        }
      }
      for (const j of [b1, b2]) {
        if (j < 0) continue;
        const key = Math.min(i, j) * AMBIENT + Math.max(i, j);
        if (seen.has(key)) continue;
        seen.add(key);
        edges.push(i, j);
      }
    }
  }
  // Lessons: evenly round one orbit about the core (radius 1 in orbit units), in lesson order.
  const lR = Float32Array.from(nodes, () => 1);
  const lT = Float32Array.from(nodes, (_, i) => (i * Math.PI * 2) / Math.max(1, N));
  const lY = Float32Array.from(nodes, () => 0);
  // The pathway between consecutive lessons, interpolated round the spiral. Lesson k is vertex k * PATH_STEPS.
  const pR: number[] = [];
  const pT: number[] = [];
  const pY: number[] = [];
  for (let i = 0; i < N - 1; i++) {
    for (let s = i === 0 ? 0 : 1; s <= PATH_STEPS; s++) {
      const t = s / PATH_STEPS;
      pR.push(lR[i] + (lR[i + 1] - lR[i]) * t);
      pT.push(lT[i] + (lT[i + 1] - lT[i]) * t);
      pY.push(lY[i] + (lY[i + 1] - lY[i]) * t);
    }
  }
  const P = pR.length;

  const glowO = glowSprite(ORANGE, 64);
  const glowG = glowSprite(GOLD, 64);
  const glowHot = glowSprite(ORANGE, 128);

  /* ---------- State ---------- */
  let W = 0;
  let H = 0;
  let SX = 1; // screen scale across
  let SY = 1; // screen scale down
  // The orbit: an ellipse centred under the card. OX is its half-width, OH its half-height (px).
  let OX = 1;
  let OH = 1;
  let oy = 0; // its centre (host px); the core sits here too
  let cx = 0; // the core on screen (host px)
  let cy = 0;
  let dpr = 1;
  let count = AMBIENT; // neurons drawn at this size
  let phi = rad(25) - lT[0]; // lesson 1.1 starts at the front, a little right of centre
  let touched = false; // until the visitor does something, the label stays on the front-most lesson
  let selected: number | null = null;
  let hovered: number | null = null;
  let focused: number | null = null;
  let pulseAt = 0; // start time, 0 = none
  let waveAt = 0; // start time of the ring, 0 = none
  let staticWave = false; // reduced motion: one highlighted frame, then off
  let staticTimer = 0;
  let bring: { from: number; to: number; at: number } | null = null;
  let dragging: { x: number; phi: number; moved: boolean; id: number } | null = null;
  let idleUntil = 0; // auto-rotation waits until this time after a drag
  let raf = 0;
  let last = 0;
  let clock = 0; // time for the jitter and the floor's wave (frozen in "still" mode)
  let onScreen = false;
  let dead = false;
  let mood: GlobeMood = "neutral";
  const cur: Look = { spread: 1, agit: 0, hot: 0.2, dim: 0, glow: 0, amber: 0, cob: 0 };
  const from: Look = { ...cur };
  const to: Look = { ...cur };
  let moodAt = 0;
  let doneArr: boolean[] | null = null; // null until setDone is called
  // What lies over the field (the headline, the prompt bar, the card, the dock), in the host's coordinates.
  let covers: { l: number; t: number; r: number; b: number }[] = [];
  // A tiny mask of the covers. Stretched over the canvas it wipes the neurons behind the text.
  const mask = document.createElement("canvas");
  let masked = false;
  // Colours for the current look. Rebuilt only while a mood is changing, so a steady frame makes no strings.
  const tone = { inner: "", outer: "", link: "", track: "", path: "", dot: ["", "", "", ""] };
  function restyle() {
    const inner = mix(mix(MIST, OR, cur.hot), AM, cur.amber * 0.8);
    const outer = mix(MIST, AM, cur.amber * 0.7);
    tone.inner = css(inner);
    tone.outer = css(outer);
    tone.link = css(mix(outer, PERI, cur.cob * 0.35));
    tone.track = css(mix(MIST, AM, cur.amber * 0.6));
    tone.path = css(mix([255, 138, 76], PERI, cur.cob));
    // Neurons: [far, far periwinkle, near the core, near the core periwinkle]
    for (let k = 0; k < 4; k++) {
      const c = k > 1 ? mix(MIST, OR, cur.hot) : MIST;
      tone.dot[k] = css(k % 2 ? mix(c, PERI, cur.amber * cur.cob * 0.75) : mix(c, AM, cur.amber * 0.85));
    }
  }
  // Where the verdict card's bottom edge is (host px), for the beam down to the card's lesson.
  let beamFrom: { x: number; y: number } | null = null;
  // Projected positions from this frame (CSS px in the host).
  const ax = new Float32Array(AMBIENT);
  const ay = new Float32Array(AMBIENT);
  const az = new Float32Array(AMBIENT);
  const aCurR = new Float32Array(AMBIENT);
  const sx = new Float32Array(P);
  const sy = new Float32Array(P);
  const px = new Float32Array(N);
  const py = new Float32Array(N);
  const pz = new Float32Array(N);

  // Turn by phi about the vertical axis, lean by TILT, perspective. out = [x, y, depth (-1.6 far .. 1.6 near)].
  const out = [0, 0, 0];
  const project = (r: number, a: number, y: number) => {
    const t = a + phi;
    const x = r * Math.sin(t);
    const z = r * Math.cos(t);
    const yy = y * COS_T + z * SIN_T;
    const d = z * COS_T - y * SIN_T;
    const f = 1 / (1 - Math.max(-2, Math.min(2.2, d)) * 0.16);
    out[0] = cx + x * SX * f;
    out[1] = cy + yy * SY * f;
    out[2] = d;
  };
  // The orbit's own projection: a tilted ellipse with a little perspective. `lift` moves a point down (px).
  const projectOrbit = (r: number, a: number, lift = 0) => {
    const t = a + phi;
    const d = r * Math.cos(t); // 1 = front
    const f = 1 / (1 - Math.max(-2.5, Math.min(2.5, d)) * 0.12);
    out[0] = cx + r * Math.sin(t) * OX * f;
    out[1] = oy + (d * OH + lift) * f;
    out[2] = d;
  };
  // The orbit only opens out a little in "fine" (so it stays clear of the dock), and pulls in fully in "crosses".
  const orbitR = (r: number) => r * (cur.spread > 1 ? 1 + (cur.spread - 1) * 0.35 : cur.spread);
  // Where a radius and a height go for the current shape: pulled in (or opened out) about the core.
  const spreadR = (r: number) => r * cur.spread;
  const spreadY = (y: number) => y * (0.35 + 0.65 * cur.spread);

  // The floor: rings in the plane under the core, each with a slow wave along it.
  function traceRings(fromK: number, toK: number) {
    ctx.beginPath();
    for (let k = fromK; k < toK; k++) {
      const r0 = orbitR(0.5 + k * 0.3);
      for (let s = 0; s <= RING_PTS; s++) {
        const a = (s / RING_PTS) * Math.PI * 2;
        const lift = OH * (FLOOR_Y * 0.5 + 0.08 * Math.sin(3 * a + k * 0.9 + clock * 0.0005) + 0.04 * cur.agit * Math.sin(a * 9 + clock * 0.01));
        projectOrbit(r0, a, lift);
        if (s === 0) ctx.moveTo(out[0], out[1]);
        else ctx.lineTo(out[0], out[1]);
      }
    }
  }
  // Stroke the pathway between two vertices.
  const stroke = (a: number, b: number) => {
    ctx.beginPath();
    let pen = false;
    for (let i = Math.max(0, a); i <= Math.min(P - 1, b); i++) {
      if (pen) ctx.lineTo(sx[i], sy[i]);
      else ctx.moveTo(sx[i], sy[i]);
      pen = true;
    }
    ctx.stroke();
  };

  function draw(now: number) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // The floor: the inner rings take the mood's warmth, the outer ones stay faint
    ctx.lineWidth = 1;
    ctx.strokeStyle = tone.inner;
    ctx.globalAlpha = 0.14 + 0.12 * cur.hot + 0.06 * cur.glow;
    traceRings(0, 3);
    ctx.stroke();
    ctx.strokeStyle = tone.outer;
    ctx.globalAlpha = (0.1 + 0.05 * cur.glow) * (1 - 0.5 * cur.dim);
    traceRings(3, RINGS);
    ctx.stroke();

    // Neurons: where they are this frame
    const jt = clock;
    for (let i = 0; i < count; i++) {
      let r = spreadR(aR[i]);
      let a = aT[i];
      if (cur.agit > 0.005) {
        r += cur.agit * 0.035 * Math.sin(jt * 0.011 + i * 2.3);
        a += (cur.agit * 0.05 * Math.sin(jt * 0.008 + i * 1.1)) / Math.max(0.3, r);
      }
      aCurR[i] = r;
      project(r, a, spreadY(aY[i]));
      ax[i] = out[0];
      ay[i] = out[1];
      az[i] = out[2];
    }

    // Links, in two strokes: near the core (warm in "crosses") and the rest (quiet in "crosses")
    ctx.lineWidth = 0.8;
    for (let pass = 1; pass >= 0; pass--) {
      ctx.beginPath();
      for (let e = 0; e < edges.length; e += 2) {
        const i = edges[e];
        const j = edges[e + 1];
        if (i >= count || j >= count) continue;
        if ((aInner[i] & aInner[j]) !== pass) continue;
        ctx.moveTo(ax[i], ay[i]);
        ctx.lineTo(ax[j], ay[j]);
      }
      ctx.strokeStyle = pass ? tone.inner : tone.link;
      ctx.globalAlpha = pass ? 0.26 + 0.3 * cur.hot + 0.1 * cur.glow : (0.18 + 0.1 * cur.glow) * (1 - 0.65 * cur.dim);
      ctx.stroke();
    }

    // The ring out from the core, and the radius it has reached (neurons near it light up)
    let wave = -1;
    if (waveAt) {
      const t = (now - waveAt) / WAVE_MS;
      if (t >= 1) waveAt = 0;
      else wave = Math.max(0, t);
    }
    let ringR = -1;
    let ringEnv = 0;
    if (wave >= 0) {
      ringR = 0.08 + 1.8 * (1 - Math.pow(1 - wave, 3));
      ringEnv = wave < 0.12 ? wave / 0.12 : Math.max(0, (1 - wave) / 0.88);
    } else if (still && staticWave) {
      ringR = 0.9;
      ringEnv = 1;
    }

    // Neuron dots: smaller and fainter at the back
    for (let i = 0; i < count; i++) {
      const depth = clamp01((az[i] + 1.6) / 3.2);
      let rr = 1 + 1.4 * depth;
      let al = 0.4 + 0.45 * depth;
      al *= aInner[i] ? 1 + 0.5 * cur.hot : 1 - 0.65 * cur.dim;
      let c = tone.dot[aInner[i] * 2 + aPeri[i]];
      const off = Math.abs(aCurR[i] - ringR);
      if (ringR > 0 && off < 0.14) {
        const k = ringEnv * (1 - off / 0.14);
        if (k > 0.35) c = WAVE[mood];
        rr *= 1 + 0.9 * k;
        al += 0.5 * k;
      }
      ctx.fillStyle = c;
      ctx.globalAlpha = clamp01(al);
      ctx.beginPath();
      ctx.arc(ax[i], ay[i], rr, 0, Math.PI * 2);
      ctx.fill();
    }
    if (ringR > 0 && ringEnv > 0.01) {
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = WAVE[mood];
      ctx.globalAlpha = 0.55 * ringEnv;
      ctx.beginPath();
      for (let s = 0; s <= RING_PTS; s++) {
        projectOrbit(ringR, (s / RING_PTS) * Math.PI * 2);
        if (s === 0) ctx.moveTo(out[0], out[1]);
        else ctx.lineTo(out[0], out[1]);
      }
      ctx.stroke();
    }

    // Nothing so far may sit behind words: wipe it there, with a soft edge
    ctx.globalAlpha = 1;
    if (masked) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.drawImage(mask, 0, 0, mask.width * WIPE, mask.height * WIPE);
    }

    // The mood's light goes in under all of that, unwiped, so it has no edge beside the text
    ctx.globalCompositeOperation = "destination-over";
    // Broad amber light (fine) and the orange core (crosses; a faint one at rest)
    if (cur.glow > 0.01) {
      const D = Math.max(W, H) * 1.1;
      ctx.globalAlpha = Math.min(1, 0.35 * cur.glow);
      ctx.drawImage(glowG, cx - D / 2, cy - D / 2.6, D, D / 1.3);
      ctx.globalAlpha = 1;
    }
    if (cur.hot > 0.01) {
      const D = 160 + 460 * cur.hot;
      ctx.globalAlpha = Math.min(1, cur.hot * 1.1);
      ctx.drawImage(glowHot, cx - D / 2, cy - D / 2, D, D);
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = "source-over";

    // Project the pathway and the lessons
    for (let i = 0; i < P; i++) {
      projectOrbit(orbitR(pR[i]), pT[i], pY[i]);
      sx[i] = out[0];
      sy[i] = out[1];
    }
    for (let i = 0; i < N; i++) {
      projectOrbit(orbitR(lR[i]), lT[i], lY[i]);
      px[i] = out[0];
      py[i] = out[1];
      pz[i] = out[2];
    }

    // The orbit's track: one faint full ellipse, so the twelve read as a single ring
    ctx.lineWidth = 1;
    ctx.strokeStyle = tone.track;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    for (let s = 0; s <= RING_PTS; s++) {
      projectOrbit(orbitR(1), (s / RING_PTS) * Math.PI * 2);
      if (s === 0) ctx.moveTo(out[0], out[1]);
      else ctx.lineTo(out[0], out[1]);
    }
    ctx.stroke();

    // The pathway: orange at rest, periwinkle in "fine"
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = tone.path;
    ctx.globalAlpha = 0.5 + 0.1 * cur.cob;
    stroke(0, P - 1);
    ctx.globalAlpha = 1;
    if (selected !== null) {
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = "rgba(255,217,160,0.95)";
      stroke((selected - 1) * PATH_STEPS, selected * PATH_STEPS);
      stroke(selected * PATH_STEPS, (selected + 1) * PATH_STEPS);
    }

    // The pulse travelling along the pathway
    let pulse = -1; // 0..1 along the path
    if (pulseAt) {
      const t = (now - pulseAt) / PULSE_MS;
      if (t >= 1) pulseAt = 0;
      else pulse = still ? 2 : t;
    }
    if (pulse === 2) {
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

    // The lesson beam: a warm dashed arc from the bottom of the verdict card down to the card's lesson,
    // running slowly, and a soft halo breathing on the node. Still (no running) in "still" mode.
    if (selected !== null && beamFrom && py[selected] > beamFrom.y + 12) {
      const x0 = beamFrom.x;
      const y0 = beamFrom.y + 2;
      const x1 = px[selected];
      const y1 = py[selected];
      ctx.lineCap = "round";
      ctx.strokeStyle = "#ffb48a";
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.1, y0 + (y1 - y0) * 0.8, x1, y1);
      ctx.setLineDash(DASH);
      ctx.lineDashOffset = -clock * 0.03;
      ctx.stroke();
      ctx.setLineDash(NO_DASH);
      const breathe = still ? 1 : 0.75 + 0.25 * Math.sin(clock * 0.004);
      const D = 64 * breathe;
      ctx.globalAlpha = 0.9 * breathe;
      ctx.drawImage(glowO, x1 - D / 2, y1 - D / 2, D, D);
      ctx.globalAlpha = 1;
    }

    // Lessons: finished ones bright and solid, unfinished ones hollow, the mood's glow on top
    // (front lessons sharp and bright; back ones smaller, dimmer and softer)
    for (let i = 0; i < N; i++) {
      const gold = i % 4 === 0; // the first lesson of each unit
      const hit = pulse === 2 || (pulse >= 0 && Math.abs(pulse * 1.15 - i / (N - 1)) < 0.07);
      const big = i === selected || i === hovered || i === focused;
      const depth = Math.max(0, Math.min(1, (pz[i] + 1) / 2));
      const r = ((gold ? 6.5 : 5) + (big ? 1.5 : 0) + (hit ? 2.5 : 0)) * (0.7 + 0.5 * depth);
      const done = doneArr ? doneArr[i] : null;
      let fade = 0.35 + 0.65 * depth;
      if (cur.dim > 0.005 && done !== true) fade *= 1 - 0.25 * cur.dim;
      const x = px[i];
      const y = py[i];
      const gs = r * (hit ? 7 : 5);
      ctx.globalAlpha = fade;
      if (done !== false) ctx.drawImage(gold ? glowG : glowO, x - gs, y - gs, gs * 2, gs * 2);
      if (cur.glow > 0.005) {
        const gg = gs * 1.5;
        ctx.globalAlpha = fade * cur.glow;
        ctx.drawImage(glowG, x - gg, y - gg, gg * 2, gg * 2);
        ctx.globalAlpha = fade;
      }
      if (done === true) {
        ctx.fillStyle = DONE;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, y, r * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(255,255,255,0.4)";
        ctx.beginPath();
        ctx.arc(x, y, r + 2.5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (done === false) {
        ctx.fillStyle = "rgba(18,22,51,0.85)";
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = cur.amber > 0.5 ? "rgba(255,210,122,0.8)" : "rgba(244,246,250,0.6)";
        ctx.stroke();
      } else {
        ctx.fillStyle = gold ? GOLD : ORANGE;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        if (cur.amber > 0.005) {
          ctx.globalAlpha = fade * cur.amber;
          ctx.fillStyle = GOLD;
          ctx.fill();
          ctx.globalAlpha = fade;
        }
      }
      if (i === selected) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#f4f6fa";
        ctx.beginPath();
        ctx.arc(x, y, r + 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    placeTip();
  }

  /* ---------- Tooltip (a DOM element, moved with transform only) ---------- */
  let tipFor: number | null = null;
  let tw = 0; // the label's size, read once per text (never during a frame)
  let th = 0;
  const under = (l: number, t: number, r: number, b: number) => {
    for (let k = 0; k < covers.length; k++) {
      const c = covers[k];
      if (l < c.r && r > c.l && t < c.b && b > c.t) return true;
    }
    return false;
  };
  function setTipText(i: number) {
    const nd = nodes[i];
    const main = document.createElement("span");
    main.textContent = `${nd.n} · ${nd.title}`;
    tip.replaceChildren(main);
    // The lesson's idea on a second line, unless it only repeats the title.
    if (nd.concept && W >= 360 && nd.concept.toLowerCase() !== nd.title.toLowerCase()) {
      const sub = document.createElement("span");
      sub.textContent = nd.concept;
      sub.className = "h6-tip-sub";
      tip.append(sub);
    }
    tw = tip.offsetWidth;
    th = tip.offsetHeight;
  }
  const seen = (k: number) => py[k] < H - 8 && py[k] > 0 && px[k] > 24 && px[k] < W - 24 && !under(px[k] - 6, py[k] - 6, px[k] + 6, py[k] + 6);
  const hideTip = () => {
    if (tipFor !== null) tip.dataset.show = "false";
    tipFor = null;
  };
  let tipX = -1;
  let tipY = -1;
  // Tries one spot for the label (0 below, 1 above, 2 right, 3 left of its node); moves it there if it fits.
  function trySpot(i: number, where: number) {
    let x = Math.max(8, Math.min(W - tw - 8, px[i] - tw / 2));
    let y = py[i] + 18;
    if (where === 1) y = py[i] - 18 - th;
    else if (where > 1) {
      // Beside the node and a little below it, clear of the orbit's line (which rises away from the front).
      x = where === 2 ? px[i] + 16 : px[i] - 16 - tw;
      y = py[i] + 4;
    }
    if (x < 8 || x + tw > W - 8 || y < 2 || y + th > H - 2 || under(x, y, x + tw, y + th)) return false;
    x = Math.round(x);
    y = Math.round(y);
    if (x !== tipX || y !== tipY) {
      tipX = x;
      tipY = y;
      tip.style.transform = `translate(${x}px, ${y}px)`;
    }
    return true;
  }
  function placeTip() {
    const asked = hovered ?? focused ?? (touched ? selected : null);
    let i = asked;
    if (i === null && !touched) {
      // The default label: lesson 1.1 while it is in view, otherwise whichever lesson is nearest the front.
      if (seen(0)) i = 0;
      else {
        let best = -Infinity;
        for (let k = 0; k < N; k++) {
          if (seen(k) && pz[k] > best) {
            best = pz[k];
            i = k;
          }
        }
      }
    }
    if (i === null || !(seen(i) || (i === asked && py[i] < H && py[i] > 0 && px[i] > 0 && px[i] < W))) return hideTip();
    if (tipFor !== i) {
      setTipText(i);
      tip.dataset.show = "true";
      tipFor = i;
    }
    // The beam comes down onto the card's lesson from above, so its label goes beside it first.
    const ok = i === selected && beamFrom ? trySpot(i, 2) || trySpot(i, 3) || trySpot(i, 0) || trySpot(i, 1) : trySpot(i, 0) || trySpot(i, 1) || trySpot(i, 2) || trySpot(i, 3);
    if (!ok) hideTip();
  }

  /* ---------- Loop ---------- */
  const animating = () => !still || pulseAt !== 0 || bring !== null || waveAt !== 0 || moodAt !== 0;
  function frame(now: number) {
    raf = 0;
    if (dead) return;
    const busy = bring !== null || dragging !== null || pulseAt !== 0 || waveAt !== 0 || moodAt !== 0 || cur.agit > 0.05;
    if (!still && !busy && last && now - last < IDLE_FRAME_MS) {
      if (onScreen && !document.hidden) raf = requestAnimationFrame(frame);
      return;
    }
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    if (!still) clock += dt;
    if (bring) {
      const t = Math.min(1, (now - bring.at) / 700);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // ease-in-out
      phi = bring.from + (bring.to - bring.from) * e;
      if (t >= 1) bring = null;
    } else if (!still && !dragging && now > idleUntil && hovered === null && focused === null) {
      phi += SPIN * dt;
    }
    if (moodAt) {
      const t = Math.min(1, Math.max(0, (now - moodAt) / MOOD_MS));
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      for (const k of LOOK_KEYS) cur[k] = from[k] + (to[k] - from[k]) * e;
      if (t >= 1) moodAt = 0;
      restyle();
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
    dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / (w * h)));
    // Setting either size throws the bitmap away, so only when it really changed.
    const cw = Math.round(w * dpr);
    const ch = Math.round(h * dpr);
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;
    count = w < 560 ? AMBIENT_SMALL : AMBIENT;
    measure();
    kick();
  }
  // The covers (a label is never put under them) and the core: centred in the open band between the
  // verdict card and the dock, so the field's heart is never hidden behind the card.
  function measure() {
    const b = host.getBoundingClientRect();
    covers = [];
    for (const el of hero.querySelectorAll<HTMLElement>("[data-globe-cover]")) {
      const r = el.getBoundingClientRect();
      if (r.width && r.bottom > b.top && r.top < b.bottom) covers.push({ l: r.left - b.left - 4, t: r.top - b.top - 4, r: r.right - b.left + 4, b: r.bottom - b.top + 4 });
    }
    const card = hero.querySelector(".lc-card")?.getBoundingClientRect();
    const dock = hero.querySelector(".h6-strip-in")?.getBoundingClientRect();
    const say = hero.querySelector(".h6-say")?.getBoundingClientRect();
    const top = card ? Math.max(card.bottom, say?.bottom ?? 0) - b.top : H * 0.6;
    // Only while the card sits over the orbit (one column): from beside it the beam would cross the whole field.
    beamFrom = card && Math.abs(card.left + card.width / 2 - b.left - W / 2) < 60 ? { x: card.left + card.width / 2 - b.left, y: card.bottom - b.top } : null;
    const bottom = dock && dock.top - b.top > top ? dock.top - b.top : H;
    cx = W / 2;
    SX = Math.max(Math.min(W * 0.6, 1100), 330);
    SY = Math.max(H * 0.3, 200);
    // The orbit fills the open band between the card and the dock: its front rides just above the
    // dock, its back tucks up behind the card's lower edge, and it is never wider than 1280px.
    OX = Math.min(W < 700 ? W * 0.42 : W * 0.33, 640);
    const band = Math.max(40, bottom - top);
    OH = Math.max(36, Math.min(OX * 0.24, band * 0.5 + 56));
    // (the front is drawn OH * 1.14 below the centre, after perspective; 44px leaves room for its label beside it)
    const gap = band < 120 ? 28 : 44; // short screens: the front rides a little nearer the dock, so it clears the card
    oy = Math.min(H - 36 - OH * 1.14, bottom - gap - OH * 1.14);
    cy = oy;
    // The text mask: every cover, drawn tiny.
    mask.width = Math.ceil(W / WIPE);
    mask.height = Math.ceil(H / WIPE);
    const m = mask.getContext("2d");
    masked = m !== null && mask.width > 0;
    if (m) for (const c of covers) m.fillRect(c.l / WIPE - 0.5, c.t / WIPE - 0.5, (c.r - c.l) / WIPE + 1, (c.b - c.t) / WIPE + 1);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  for (const el of hero.querySelectorAll<HTMLElement>("[data-globe-cover]")) ro.observe(el);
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
    let bd = 22 * 22;
    for (let i = 0; i < N; i++) {
      const d = (px[i] - x) ** 2 + (py[i] - y) ** 2 - pz[i] * 30; // nearer lessons win a tie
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
        phi = dragging.phi + dx / (OX * 0.9);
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

  restyle();
  resize();

  // Turn the shortest way until the lesson is at the front centre (angle + phi = 0).
  function turnTo(i: number) {
    const want = -lT[i];
    const target = phi + Math.atan2(Math.sin(want - phi), Math.cos(want - phi));
    if (still) phi = target;
    else bring = { from: phi, to: target, at: performance.now() };
  }

  return {
    select(i, bringIn) {
      selected = i;
      if (i !== null && bringIn) {
        touched = true;
        turnTo(i);
      }
      kick();
    },
    focus(i) {
      focused = i;
      if (i !== null) {
        touched = true;
        turnTo(i);
      }
      kick();
    },
    pulse() {
      pulseAt = performance.now();
      if (still) {
        staticWave = true;
        clearTimeout(staticTimer);
        staticTimer = window.setTimeout(() => {
          staticWave = false;
          kick();
        }, STATIC_WAVE_MS);
      } else {
        waveAt = performance.now();
      }
      kick();
    },
    setMood(m, aiPercent) {
      const ai = Number.isFinite(aiPercent) ? Math.max(0, Math.min(100, aiPercent)) : 0;
      mood = m;
      aimLook(m, ai, to);
      if (still) {
        copyLook(to, cur);
        moodAt = 0;
        restyle();
      } else {
        copyLook(cur, from); // blend from wherever the last blend has got to
        moodAt = performance.now();
      }
      kick();
    },
    setDone(done) {
      doneArr = Array.from({ length: N }, (_, i) => done[i] === true);
      kick();
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      clearTimeout(staticTimer);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerup", onUp);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointercancel", onCancel);
      host.style.cursor = "";
      tip.replaceChildren();
      // Give the bitmaps back now rather than whenever the elements are collected.
      for (const c of [canvas, mask, glowO, glowG, glowHot]) c.width = c.height = 0;
    },
  };
}
