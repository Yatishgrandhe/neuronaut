import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DRAW_PIXELS, DRAW_SIZE, SAMPLE_SHAPES, centreDrawing, classify, createNet, drawRng, lossAndGradient, occlusionMap, paramCount,
  rasterize, roundsFor, sampleDrawing, skewSet, splitExamples, toPixels, topIndex, trainSteps,
  type Drawing, type SkewGroup, type SkewKind, type TrainJob, type TrainRound,
} from "./draw-net.ts";

function run(job: TrainJob) {
  const steps = trainSteps(job), rounds: TrainRound[] = [];
  let r = steps.next();
  while (!r.done) { if (r.value) rounds.push(r.value); r = steps.next(); }
  return { ...r.value, rounds };
}
function samples(k: number, per: number, seed: number) {
  const rng = drawRng(seed), y = Uint8Array.from({ length: k * per }, (_, i) => i % k);
  return { x: toPixels(Array.from(y, (c) => sampleDrawing(SAMPLE_SHAPES[c], rng)), true), y, k };
}
const share = (weights: Float32Array, k: number, x: Float32Array, y: Uint8Array) =>
  Array.from(y).filter((c, i) => topIndex(classify({ k, p: weights }, x, i * DRAW_PIXELS)) === c).length / y.length;

test("the hand-written gradient matches a numerical one", () => {
  for (const [k, seed] of [[2, 1], [3, 2]]) {
    const net = createNet(k, seed, 64), x = Float64Array.from(rasterize(sampleDrawing("triangle", drawRng(seed))));
    const { gradient } = lossAndGradient(net, x, 1), rng = drawRng(9), e = 1e-5;
    // Every bias and output weight, plus a spread of filter and hidden weights.
    const picks = [...Array.from({ length: 296 }, (_, i) => i), ...Array.from({ length: 400 }, () => 296 + Math.floor(rng() * (paramCount(k) - 296)))];
    let moved = 0;
    for (const i of picks) {
      const keep = net.p[i];
      net.p[i] = keep + e;
      const up = lossAndGradient(net, x, 1).loss;
      net.p[i] = keep - e;
      const down = lossAndGradient(net, x, 1).loss;
      net.p[i] = keep;
      const numeric = (up - down) / (2 * e);
      if (Math.abs(numeric) > 1e-6) moved++;
      assert.ok(Math.abs(numeric - gradient[i]) < 1e-5 + 1e-3 * Math.abs(numeric), `weight ${i}: ${numeric} vs ${gradient[i]}`);
    }
    assert.ok(moved > 200, `only ${moved} weights had a gradient to compare`);
  }
});

test("the same seed trains the same model, another seed does not", () => {
  const d = samples(2, 8, 5), job = { ...d, ...splitExamples(d.y, 2, 3), seed: 3 };
  const a = run(job), b = run(job);
  assert.deepEqual(a.weights, b.weights);
  assert.deepEqual(a.rounds, b.rounds);
  assert.notDeepEqual(a.weights, run({ ...job, seed: 4 }).weights);
});

test("it learns the sample drawings and gets new ones right", () => {
  for (const k of [2, 3]) {
    const d = samples(k, 24, 11), split = splitExamples(d.y, k, 1), out = run({ ...d, ...split, seed: 1 }), last = out.rounds.at(-1)!;
    assert.equal(last.tested, 6 * k);
    assert.equal(last.round, roundsFor(split.train.length));
    assert.ok(last.loss < out.rounds[0].loss / 4, `loss ${out.rounds[0].loss} -> ${last.loss}`);
    assert.equal(out.guesses.filter((g, i) => g === d.y[split.test[i]]).length, last.right);
    const fresh = samples(k, 60, 777);
    assert.ok(share(out.weights, k, fresh.x, fresh.y) >= 0.9);
  }
});

test("held-back drawings are never trained on, and small groups hold none back", () => {
  const y = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1], { train, test: held } = splitExamples(y, 2, 1);
  assert.equal(held.length, 2);
  assert.ok(held.every((i) => y[i] === 0));
  assert.deepEqual([...train, ...held].sort((a, b) => a - b), y.map((_, i) => i));
});

test("blank paper, a dot, full ink and strokes off the pad never give NaN", () => {
  const full: Drawing = [Array.from({ length: 400 }, (_, i) => [(i % 20) / 19, Math.floor(i / 20) / 19] as const)];
  const odd: Drawing[] = [[], [[]], [[[0.5, 0.5]]], full, [[[-3, 0.5], [4, 0.5]]]];
  const x = toPixels([...odd, ...odd.map(centreDrawing)], true);
  assert.ok(x.every((v) => v >= 0 && v <= 1));
  x.fill(1, 0, DRAW_PIXELS);
  const y = Uint8Array.from({ length: 10 }, (_, i) => i % 2);
  const { weights, rounds } = run({ x, y, k: 2, train: [...y.keys()], test: [], seed: 1 });
  assert.ok(weights.every(Number.isFinite) && rounds.every((r) => Number.isFinite(r.loss)));
  for (const at of [0, 1, 3]) {
    const one = x.slice(at * DRAW_PIXELS, (at + 1) * DRAW_PIXELS), p = classify({ k: 2, p: weights }, one);
    assert.ok(Math.abs(p[0] + p[1] - 1) < 1e-9);
    assert.ok(occlusionMap({ k: 2, p: weights }, one).every((v) => v >= 0 && v <= 1));
  }
  assert.ok(occlusionMap({ k: 2, p: weights }, new Float32Array(DRAW_PIXELS)).every((v) => v === 0));
});

test("centring undoes size and place; without it the model sees both", () => {
  const at = (r: number, c: number) => sampleDrawing("circle", drawRng(4), { r, cx: c, cy: c });
  const small = at(0.12, 0.2), big = at(0.4, 0.5);
  const gap = (a: Float32Array, b: Float32Array) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);
  assert.ok(gap(toPixels([small], true), toPixels([big], true)) < 1e-3);
  assert.ok(gap(toPixels([small], false), toPixels([big], false)) > 0.9);
});

test("the occlusion map only marks ink", () => {
  const d = samples(2, 12, 2), { weights } = run({ ...d, train: [...d.y.keys()], test: [], seed: 1 });
  const x = d.x.slice(0, DRAW_PIXELS), map = occlusionMap({ k: 2, p: weights }, x);
  assert.equal(map.length, DRAW_SIZE * DRAW_SIZE);
  assert.ok(map.every((v, i) => v === 0 || x[i] > 0));
  assert.ok(Math.max(...map) === 1);
});

test("the bias experiment is real: leaving a group out costs accuracy on it, adding it back recovers most", () => {
  for (const kind of ["size", "place"] as SkewKind[]) {
    const fit = (sets: ReturnType<typeof skewSet>[]) => {
      const y = Uint8Array.from(sets.flatMap((s) => [...s.y]));
      return run({ x: toPixels(sets.flatMap((s) => s.drawings), false), y, k: 2, train: [...y.keys()], test: [], seed: 1 }).weights;
    };
    const score = (w: Float32Array, group: SkewGroup) => { const t = skewSet(kind, group, 100, 900); return share(w, 2, toPixels(t.drawings, false), t.y); };
    const skewed = fit([skewSet(kind, "seen", 80, 1)]);
    const mixed = fit([skewSet(kind, "seen", 40, 1), skewSet(kind, "missing", 40, 2)]);
    assert.ok(score(skewed, "seen") > 0.85, `${kind}: seen ${score(skewed, "seen")}`);
    assert.ok(score(skewed, "seen") - score(skewed, "missing") > 0.1, `${kind}: missing ${score(skewed, "missing")}`);
    assert.ok(score(mixed, "missing") > score(skewed, "missing") + 0.1, `${kind}: mixed ${score(mixed, "missing")}`);
  }
});
