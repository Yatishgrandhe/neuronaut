/**
 * Plays a pre-rendered film by scroll position: the page's place in the track picks the frame.
 *
 * Two copies of the film. A small one (the "pack": every frame, a few hundred kilobytes) is fetched and
 * decoded once, in idle time, and stays decoded, so there is always a right picture to paint, however
 * fast the page moves. The full frames (a few megabytes compressed) are fetched coarse to fine while the
 * film is near, and only those about to be shown are decoded (about 6 MB each) and freed again. A full
 * frame sharpens the small one a moment later; when the film runs too fast to keep up, detail is what
 * gives way, never time.
 *
 * The position follows the scroll with time-based damping, so it is never more than a few hundredths of
 * a second behind. At slow speeds the two frames either side of the exact place are blended; at rest it
 * settles on a whole frame, so words are never doubled. Nothing runs while the page is still.
 */
import { damp, onScrollFrame, track as watch, wake, type Frame } from "@/lib/scroll-clock";

export interface FilmHandle {
  destroy(): void;
}

export interface FilmOptions {
  count: number;
  width: number;
  height: number;
  frame(i: number): string;
  pack: string;
  /** The frame now on screen, and how fast the film is running (frames a second). */
  onShow(i: number, speed: number): void;
}

const KEEP = 8; // full frames kept decoded on each side of the current one
const FETCHES = 6;
const DECODES = 3;
const JUMP = 48; // frames in one screen refresh
const TOO_FAST = 220; // frames a second: beyond this the small copy alone is shown

/** Waits for a quiet moment (or a short while, where the browser has no such signal). */
const quiet = () => new Promise<void>((r) => ("requestIdleCallback" in window ? requestIdleCallback(() => r(), { timeout: 250 }) : setTimeout(r, 40)));

export function mountFilm(track: HTMLElement, canvas: HTMLCanvasElement, { count, width, height, frame, pack, onShow }: FilmOptions): FilmHandle {
  const ctx = canvas.getContext("2d", { alpha: false });
  canvas.width = width;
  canvas.height = height;
  if (ctx) ctx.imageSmoothingQuality = "medium";

  const low: (ImageBitmap | undefined)[] = new Array(count);
  const blobs: (Blob | undefined)[] = new Array(count);
  const full = new Map<number, ImageBitmap>();
  const decoding = new Set<number>();
  const abort = new AbortController();
  // 0, 16, 32 ... first, then the frames between them, and so on. The last frame belongs to the first pass.
  const passes = [16, 8, 4, 2, 1].map((step, k) => {
    const list: number[] = [];
    for (let i = 0; i < count - 1; i += step) if (k === 0 || i % (step * 2) !== 0) list.push(i);
    return list;
  });
  passes[0].push(count - 1);

  let near = false;
  let fetching = 0;
  let goal = 0;
  let at = -1;
  let vel = 0; // frames per millisecond, signed and smoothed
  let drawnKey = "";
  let shown = -1;
  let latency = 12; // of one full decode, in ms

  const clamp = (i: number) => Math.min(count - 1, Math.max(0, i));
  const speed = () => Math.abs(vel) * 1000;

  // ---- The small copy ----
  async function loadPack() {
    const res = await fetch(pack, { signal: abort.signal, priority: "low" });
    if (!res.ok) return;
    const data = await res.arrayBuffer();
    const view = new DataView(data);
    const n = view.getUint32(0, true);
    const parts: Blob[] = [];
    for (let i = 0, from = 4 * (n + 1); i < n; i++) {
      const size = view.getUint32(4 * (i + 1), true);
      parts.push(new Blob([new Uint8Array(data, from, size)], { type: "image/webp" }));
      from += size;
    }
    // Every eighth frame first, so a rough film is there almost at once.
    const todo = [...parts.keys()].filter((i) => i < count);
    todo.sort((a, b) => Number(a % 8 !== 0) - Number(b % 8 !== 0) || a - b);
    while (todo.length && !abort.signal.aborted) {
      if (!near) await quiet();
      // On screen already: the frames around this place cannot wait.
      else todo.sort((a, b) => Math.abs(a - at) - Math.abs(b - at));
      await Promise.all(
        todo.splice(0, 6).map(async (i) => {
          const bmp = await createImageBitmap(parts[i]).catch(() => undefined);
          if (abort.signal.aborted) bmp?.close();
          else low[i] = bmp;
        }),
      );
      wake();
    }
  }

  // ---- The full frames ----
  function fetchMore() {
    while (near && fetching < FETCHES && !abort.signal.aborted) {
      const pass = passes.find((p) => p.length);
      if (!pass) return;
      let best = 0;
      for (let k = 1; k < pass.length; k++) if (Math.abs(pass[k] - goal) < Math.abs(pass[best] - goal)) best = k;
      const [i] = pass.splice(best, 1);
      fetching++;
      fetch(frame(i), { signal: abort.signal, priority: "low" })
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
        .then((b) => {
          blobs[i] = b;
          wake();
        })
        .catch(() => {}) // a missing frame is skipped: the small copy stands in
        .finally(() => {
          fetching--;
          fetchMore();
        });
    }
  }

  function decode(i: number) {
    const blob = blobs[i];
    if (!blob || full.has(i) || decoding.has(i)) return;
    decoding.add(i);
    const from = performance.now();
    createImageBitmap(blob)
      .then((bmp) => {
        latency += (Math.min(80, performance.now() - from) - latency) * 0.2;
        // Passed by while it was being decoded: drop it.
        if (abort.signal.aborted || !near || Math.abs(i - at) > KEEP * 2) bmp.close();
        else full.set(i, bmp);
      })
      .catch(() => {
        blobs[i] = undefined;
      })
      .finally(() => {
        decoding.delete(i);
        if (!abort.signal.aborted) wake();
      });
  }

  /**
   * Starts decodes for what will be on screen next. Nothing is queued: each time a slot is free, the
   * list is made again from where the film is now, so a stale frame is never waited for.
   */
  function pump() {
    if (speed() > TOO_FAST) return;
    const dir = vel < 0 ? -1 : 1;
    const moving = speed() > 4;
    const stride = moving ? Math.max(1, Math.round(speed() / 60)) : 1;
    // Where the film will be when a decode started now is finished (never past where it is heading,
    // unless the scroll is still carrying it there).
    const want = moving ? clamp(Math.round(at + vel * (latency + 16))) : Math.round(at);
    const list = [want];
    for (let d = 1; d <= KEEP - 2; d++) {
      list.push(want + dir * d * stride);
      if (!moving) list.push(want - dir * d);
    }
    for (const i of list) {
      if (decoding.size >= DECODES) return;
      if (i >= 0 && i < count) decode(i);
    }
  }

  function nearest(i: number, from: (k: number) => boolean) {
    for (let d = 0; d < count; d++) {
      if (from(i - d)) return i - d;
      if (from(i + d)) return i + d;
    }
    return -1;
  }

  function paint() {
    if (!ctx) return;
    const n = Math.round(at);
    const lo = Math.floor(at);
    let mix = Math.round((at - lo) * 20) / 20;
    let under: ImageBitmap | undefined;
    let over: ImageBitmap | undefined;
    let i = n;
    let sharp = true;
    const fast = speed() > TOO_FAST;
    if (!fast && mix > 0 && mix < 1 && full.has(lo) && full.has(lo + 1)) {
      under = full.get(lo);
      over = full.get(lo + 1);
    } else {
      mix = 0;
      // The very frame, sharp. While moving, a neighbour one off looks the same. Else the small copy of
      // the very frame: right beats sharp.
      const slack = speed() > 4 ? 1 : 0;
      const k = fast ? -1 : full.has(n) ? n : slack && full.has(n + (vel < 0 ? -1 : 1)) ? n + (vel < 0 ? -1 : 1) : slack && full.has(n - (vel < 0 ? -1 : 1)) ? n - (vel < 0 ? -1 : 1) : -1;
      if (k >= 0) {
        i = k;
        under = full.get(k);
      } else {
        sharp = false;
        i = low[n] ? n : nearest(n, (j) => !!low[j]);
        under = low[i];
        // The small copy not in yet (or not to be had): the closest full frame.
        const j = i === n ? -1 : nearest(n, (x) => full.has(x));
        if (j >= 0 && (i < 0 || Math.abs(j - n) < Math.abs(i - n))) {
          i = j;
          under = full.get(j);
          sharp = true;
        }
      }
    }
    if (!under) return;
    shown = i;
    const key = `${i}:${mix}:${sharp}`;
    if (key === drawnKey) return;
    ctx.globalAlpha = 1;
    ctx.drawImage(under, 0, 0, width, height);
    if (over) {
      ctx.globalAlpha = mix;
      ctx.drawImage(over, 0, 0, width, height);
    }
    drawnKey = key;
    canvas.dataset.ready = "true";
    canvas.dataset.frame = String(i + mix);
    canvas.dataset.sharp = String(sharp);
  }

  /** Frees full frames: those far from the current place, or all of them. */
  function trim(all = false) {
    for (const [k, bmp] of full) {
      if (all || Math.abs(k - at) > KEEP + 1) {
        bmp.close();
        full.delete(k);
      }
    }
  }

  const spot = watch(track);
  function write({ y, vh, dt }: Frame) {
    const { top, height: tall } = spot.box;
    if (!tall) return;
    const run = tall - vh;
    const p = run > 0 ? Math.min(1, Math.max(0, (y - top) / run)) : 0;
    const before_goal = goal;
    goal = Math.round(p * (count - 1)); // rest on a whole frame
    // Far in one frame is a jump (End, an anchor, back), not a scroll: there is nothing to play through.
    const jumped = Math.abs(goal - before_goal) > JUMP;
    const was = near;
    near = y + vh * 2.5 > top && y < top + tall + vh * 1.5;
    if (near && !was) fetchMore();
    if (at < 0 || !near || jumped) {
      // Off screen, or a jump: nothing to ease, be in the right place already.
      at = goal;
      vel = 0;
    } else {
      const before = at;
      at = damp(at, goal, dt, 40, 0.2);
      vel = damp(vel, (at - before) / dt, dt, 35, 0.002);
    }
    if (near) {
      pump();
      trim();
    } else if (was) trim(true);
    paint();
    if (shown >= 0) onShow(near ? shown : goal, speed());
    return at !== goal || vel !== 0;
  }
  const unsubscribe = onScrollFrame({ write });

  // A canvas can lose its contents (GPU reset, memory pressure): draw it again.
  const redraw = () => {
    drawnKey = "";
    wake();
  };
  canvas.addEventListener("contextrestored", redraw);
  loadPack().catch(() => {}); // without it the full frames carry the film alone

  return {
    destroy() {
      abort.abort();
      unsubscribe();
      spot.release();
      canvas.removeEventListener("contextrestored", redraw);
      trim(true);
      for (const bmp of low) bmp?.close();
      low.length = blobs.length = 0;
      canvas.width = canvas.height = 0;
      delete canvas.dataset.ready;
    },
  };
}
