/**
 * One scroll clock for the whole page: one passive scroll listener, one requestAnimationFrame loop, asleep
 * when nothing moves. Client only (nothing runs at import).
 *
 *   const stop = onScrollFrame({
 *     read(f)  { ... },          // optional: look at the DOM. Every read runs before any write.
 *     write(f) { ... return moving; },  // change styles. Return true to be called again next frame.
 *   });
 *   const s = track(el);         // s.box = { top, height, width } in page coordinates, re-measured only
 *   s.release();                 // when something resizes (not each frame).
 *   wake();                      // ask for a frame (after your own state changed).
 *   x = damp(x, target, f.dt);   // time based, settles exactly on the target.
 *
 * `f` is { y, velocity (px per ms), dt (ms, at most 64), dir (-1, 0, 1), vh, max (furthest y) }.
 * A subscriber is called once straight after it joins, and again on resize, tab return and back/forward.
 */
export type Frame = { y: number; velocity: number; dt: number; dir: -1 | 0 | 1; vh: number; max: number };
export type Box = { top: number; height: number; width: number };
export type Tick = { read?: (f: Frame) => void; write: (f: Frame) => boolean | void };

const ticks = new Set<Tick>();
const tracked = new Map<{ box: Box }, Element>();
const frame: Frame = { y: 0, velocity: 0, dt: 16, dir: 0, vh: 0, max: 0 };
let raf = 0;
let last = 0;
let dirty = true;
let observer: ResizeObserver | null = null;

/** A frame's worth of the way to `to`: about 95% there after three `tau`, never further behind than that. */
export function damp(from: number, to: number, dt: number, tau = 45, eps = 0.0005) {
  const next = to + (from - to) * Math.exp(-dt / tau);
  return Math.abs(to - next) < eps ? to : next;
}

function run(now: number) {
  raf = 0;
  const y = Math.max(0, scrollY);
  // After a sleep or a hidden tab the last time means nothing.
  frame.dt = last ? Math.min(64, Math.max(1, now - last)) : 16;
  last = now;
  const moved = y - frame.y;
  frame.velocity = moved / frame.dt;
  if (moved) frame.dir = moved > 0 ? 1 : -1;
  frame.y = y;
  if (dirty) {
    dirty = false;
    frame.vh = innerHeight;
    frame.max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    for (const [t, el] of tracked) {
      const r = el.getBoundingClientRect();
      t.box.top = r.top + y;
      t.box.height = r.height;
      t.box.width = r.width;
    }
  }
  for (const t of ticks) t.read?.(frame);
  let busy = moved !== 0;
  for (const t of ticks) if (t.write(frame)) busy = true;
  if (busy || dirty) schedule();
  else last = 0;
}

function schedule() {
  if (!raf && ticks.size) raf = requestAnimationFrame(run);
}

export function wake() {
  schedule();
}

function remeasure() {
  dirty = true;
  schedule();
}

function listen(on: boolean) {
  const f = on ? addEventListener : removeEventListener;
  f("scroll", wake, { passive: true });
  f("resize", remeasure);
  f("pageshow", remeasure);
  document[on ? "addEventListener" : "removeEventListener"]("visibilitychange", remeasure);
  if (on) {
    observer = new ResizeObserver(remeasure);
    observer.observe(document.body);
    for (const el of tracked.values()) observer.observe(el);
  } else {
    observer?.disconnect();
    observer = null;
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  }
}

export function onScrollFrame(tick: Tick) {
  ticks.add(tick);
  if (ticks.size === 1) listen(true);
  remeasure();
  return () => {
    if (ticks.delete(tick) && !ticks.size) listen(false);
  };
}

export function track(el: Element) {
  const t = { box: { top: 0, height: 0, width: 0 } };
  tracked.set(t, el);
  observer?.observe(el);
  remeasure();
  return {
    box: t.box,
    release: () => {
      tracked.delete(t);
      if (![...tracked.values()].includes(el) && el !== document.body) observer?.unobserve(el);
    },
  };
}
