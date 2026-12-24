import { trainSteps, type TrainJob, type TrainResult, type TrainRound } from "@neuronaut/core";
import type { WorkerReply } from "./train-worker";

export interface TrainRun {
  /** Resolves with the trained weights, or null if it was cancelled. */
  done: Promise<TrainResult | null>;
  cancel(): void;
}

/** Longest stretch of main-thread work before the page gets a turn, when there is no worker. */
const SLICE_MS = 8;

/**
 * Trains in a Web Worker that lives only for this run. If a worker cannot start (blocked, or an old
 * browser), the same steps run here in short slices, so the page stays usable either way.
 */
export function startTraining(makeJob: () => TrainJob, onRound: (r: TrainRound) => void): TrainRun {
  let cancelled = false;
  let worker: Worker | null = null;
  let finish: (r: TrainResult | null) => void = () => {};
  const done = new Promise<TrainResult | null>((resolve) => { finish = resolve; });
  const close = () => { worker?.terminate(); worker = null; };

  const onPage = () => {
    const steps = trainSteps(makeJob());
    const slice = () => {
      const stop = performance.now() + SLICE_MS;
      while (!cancelled && performance.now() < stop) {
        const r = steps.next();
        if (r.done) return finish(r.value);
        if (r.value) onRound(r.value);
      }
      if (!cancelled) setTimeout(slice, 0);
    };
    slice();
  };

  try {
    worker = new Worker(new URL("./train-worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<WorkerReply>) => {
      if (cancelled) return;
      if ("round" in data) return onRound(data.round);
      close();
      finish(data.result);
    };
    worker.onerror = (e) => {
      e.preventDefault();
      if (cancelled || !worker) return;
      close();
      onPage();
    };
    const job = makeJob();
    // The pixels move to the worker instead of being copied; the fallback builds its own.
    worker.postMessage(job, [job.x.buffer, job.y.buffer]);
  } catch {
    close();
    onPage();
  }

  return {
    done,
    cancel() {
      cancelled = true;
      close();
      finish(null);
    },
  };
}

/** A fresh seed for each run, so repeat runs really differ. */
export const newSeed = () => Math.floor(Math.random() * 2 ** 31);
