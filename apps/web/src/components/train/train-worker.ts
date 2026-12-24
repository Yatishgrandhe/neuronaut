import { trainSteps, type TrainJob, type TrainResult, type TrainRound } from "@neuronaut/core";

export type WorkerReply = { round: TrainRound } | { result: TrainResult };

// Typed by hand: the app's tsconfig has the DOM library, not the worker one.
const scope = self as unknown as {
  onmessage: ((e: MessageEvent<TrainJob>) => void) | null;
  postMessage(reply: WorkerReply, transfer?: Transferable[]): void;
};

scope.onmessage = ({ data }) => {
  const steps = trainSteps(data);
  let r = steps.next();
  while (!r.done) {
    if (r.value) scope.postMessage({ round: r.value });
    r = steps.next();
  }
  scope.postMessage({ result: r.value }, [r.value.weights.buffer]);
};
