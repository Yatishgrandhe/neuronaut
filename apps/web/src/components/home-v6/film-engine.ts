/**
 * Plays a pre-rendered film by scroll position: the page's place in the track picks the frame.
 *
 * The compressed frames (a few megabytes) are fetched coarse to fine, so a rough version of the whole
 * film is there almost at once, and only while the track is near the screen. Decoded frames are large
 * (about 6 MB each), so only the ones around the current place are kept, and freed as it moves on.
 * While the film moves, the two frames either side of the exact place are blended, so slow scrolling
 * shows no steps. At rest it settles on a whole frame, so words are never doubled.
 * Nothing runs while the page is still.
 */
export interface FilmHandle {
  destroy(): void;
}

const KEEP = 7; // decoded frames kept on each side of the current one
const FETCHES = 6;
const DECODES = 3;

export function mountFilm(track: HTMLElement, canvas: HTMLCanvasElement, url: (i: number) => string, count: number, onProgress: (p: number) => void): FilmHandle {
  const ctx = canvas.getContext("2d", { alpha: false });
  const blobs: (Blob | undefined)[] = new Array(count);
  const bitmaps = new Map<number, ImageBitmap>();
  const decoding = new Set<number>();
  const abort = new AbortController();
  // 0, 16, 32 ... first, then the frames between them, and so on. The last frame belongs to the first pass.
  const passes = [16, 8, 4, 2, 1].map((step) => {
    const list: number[] = [];
    for (let i = 0; i < count; i += step) if (step === 16 || i % (step * 2) !== 0) list.push(i);
    return list;
  });
  if (!passes[0].includes(count - 1)) {
    passes.forEach((p, k) => (passes[k] = p.filter((i) => i !== count - 1)));
    passes[0].push(count - 1);
  }

  let near = false;
  let fetching = 0;
  let goal = 0;
  let at = -1;
  let drawn = -1;
  let drawnKey = "";
  let raf = 0;

  const frame = () => Math.round(Math.max(0, at) * (count - 1));

  function fetchMore() {
    while (near && fetching < FETCHES && !abort.signal.aborted) {
      const pass = passes.find((p) => p.length);
      if (!pass) return;
      const here = frame();
      let best = 0;
      for (let k = 1; k < pass.length; k++) if (Math.abs(pass[k] - here) < Math.abs(pass[best] - here)) best = k;
      const [i] = pass.splice(best, 1);
      fetching++;
      fetch(url(i), { signal: abort.signal })
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
        .then((b) => {
          blobs[i] = b;
          wake();
        })
        .catch(() => {}) // a missing frame is skipped: its neighbour is drawn instead
        .finally(() => {
          fetching--;
          fetchMore();
        });
    }
  }

  /** The loaded frame closest to i. */
  function closest(i: number) {
    for (let d = 0; d < count; d++) {
      if (blobs[i - d]) return i - d;
      if (blobs[i + d]) return i + d;
    }
    return -1;
  }

  function decode(i: number) {
    const blob = blobs[i];
    if (!blob || bitmaps.has(i) || decoding.has(i) || decoding.size >= DECODES) return;
    decoding.add(i);
    createImageBitmap(blob)
      .then((bmp) => {
        if (abort.signal.aborted) bmp.close();
        else bitmaps.set(i, bmp);
      })
      .catch(() => {
        blobs[i] = undefined;
      })
      .finally(() => {
        decoding.delete(i);
        wake();
      });
  }

  /** Draws the exact place in the film: one frame, or two neighbours blended. `i` is the loaded frame nearest it. */
  function paint(i: number) {
    if (!ctx) return;
    const exact = Math.max(0, at) * (count - 1);
    const lo = Math.floor(exact);
    let under = bitmaps.get(lo);
    let over = bitmaps.get(lo + 1);
    let mix = Math.round((exact - lo) * 20) / 20;
    let show = lo;
    if (!under || !over || mix <= 0 || mix >= 1) {
      // Not both there, or right on a frame: the nearest one that is decoded.
      show = -1;
      for (const k of bitmaps.keys()) if (show < 0 || Math.abs(k - i) < Math.abs(show - i)) show = k;
      under = bitmaps.get(show);
      over = undefined;
      mix = 0;
    }
    const key = `${show}:${mix}`;
    if (!under || key === drawnKey) return;
    if (canvas.width !== under.width) {
      canvas.width = under.width;
      canvas.height = under.height;
    }
    ctx.globalAlpha = 1;
    ctx.drawImage(under, 0, 0);
    if (over) {
      ctx.globalAlpha = mix;
      ctx.drawImage(over, 0, 0);
    }
    drawn = show;
    drawnKey = key;
    canvas.dataset.ready = "true";
  }

  function tick() {
    raf = 0;
    if (abort.signal.aborted) return;
    if (at < 0) at = goal;
    at += (goal - at) * 0.2;
    if (Math.abs(goal - at) < 0.3 / count) at = goal;
    onProgress(at);
    const i = closest(frame());
    if (i >= 0) {
      decode(i);
      for (let d = 1; d <= KEEP; d++) {
        decode(goal >= at ? i + d : i - d);
        decode(goal >= at ? i - d : i + d);
      }
      paint(i);
      for (const [k, bmp] of bitmaps) {
        if (Math.abs(k - i) > KEEP + 1 && k !== drawn) {
          bmp.close();
          bitmaps.delete(k);
        }
      }
    }
    if (at !== goal) wake();
  }
  function wake() {
    if (!raf && !abort.signal.aborted && near) raf = requestAnimationFrame(tick);
  }

  function read() {
    const box = track.getBoundingClientRect();
    const run = box.height - innerHeight;
    const p = run > 0 ? Math.min(1, Math.max(0, -box.top / run)) : 0;
    goal = Math.round(p * (count - 1)) / (count - 1); // rest on a whole frame
    wake();
  }

  const io = new IntersectionObserver(
    ([e]) => {
      near = e.isIntersecting;
      if (near) {
        read();
        fetchMore();
      }
    },
    { rootMargin: "150% 0px" },
  );
  io.observe(track);
  addEventListener("scroll", read, { passive: true });
  addEventListener("resize", read);

  return {
    destroy() {
      abort.abort();
      io.disconnect();
      removeEventListener("scroll", read);
      removeEventListener("resize", read);
      cancelAnimationFrame(raf);
      for (const bmp of bitmaps.values()) bmp.close();
      bitmaps.clear();
      canvas.width = canvas.height = 0;
      delete canvas.dataset.ready;
    },
  };
}
