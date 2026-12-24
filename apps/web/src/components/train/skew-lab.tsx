"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { DRAW_PIXELS, classify, skewSet, toPixels, topIndex, type Drawing, type SkewKind } from "@neuronaut/core";
import { Mark } from "./draw-pad";
import { newSeed, startTraining, type TrainRun } from "./train-run";

const TRAIN_N = 80;
const TEST_N = 100;
const LABELS = ["circle", "triangle"];
const KINDS: Record<SkewKind, { pick: string; seen: string; missing: string }> = {
  size: { pick: "Only small shapes", seen: "small shapes", missing: "large shapes" },
  place: { pick: "Only the top-left corner", seen: "top-left shapes", missing: "shapes in other corners" },
};
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

type TestSet = ReturnType<typeof skewSet>;
interface Tested { right: number; wrong: { d: Drawing; want: number; got: number }[] }
interface Scores { seen: Tested; missing: Tested }

function testOn(weights: Float32Array, set: TestSet): Tested {
  const x = toPixels(set.drawings, false), net = { k: 2, p: weights }, out: Tested = { right: 0, wrong: [] };
  set.drawings.forEach((d, i) => {
    const got = topIndex(classify(net, x, i * DRAW_PIXELS));
    if (got === set.y[i]) out.right++;
    else out.wrong.push({ d, want: set.y[i], got });
  });
  return out;
}

/** Written from the counts alone, whichever way they come out. */
function skewVerdict(kind: SkewKind, s: Scores): string {
  const { seen, missing } = KINDS[kind], a = s.seen.right, b = s.missing.right, both = Math.round((a + b) / 2);
  if (a - b >= 10)
    return `It never trained on ${missing}, and it shows: ${b} of ${TEST_N} right, against ${a} for ${seen}.${b <= 60 ? " Guessing would get about 50." : ""} One overall score, ${both}%, would hide that.`;
  if (b - a >= 10)
    return `A surprise: it did better on ${missing} (${b}) than on ${seen} (${a}), even though it never trained on them. You only find that out by testing each group. Run it again and see if it holds.`;
  return `The gap is small this time: ${a} for ${seen}, ${b} for ${missing}. Skewed examples don't always do visible harm, so each group has to be tested, not assumed. Run it again for new drawings.`;
}
function mixedVerdict(kind: SkewKind, before: Scores, after: Scores): string {
  const { seen, missing } = KINDS[kind], up = after.missing.right - before.missing.right, cost = before.seen.right - after.seen.right;
  const main =
    up >= 10 ? `The mixed model saw the same number of examples, split across both groups. ${cap(missing)} went from ${before.missing.right} to ${after.missing.right} right.`
    : up <= -10 ? `Mixing the examples did not help here: ${missing} fell from ${before.missing.right} to ${after.missing.right} right. One run is one result, so try again.`
    : `Mixing the examples changed little for ${missing}: ${before.missing.right} right before, ${after.missing.right} after.`;
  return cost >= 5 ? `${main} It lost ${cost} on ${seen}, which it now saw half as often.` : main;
}

export function SkewLab() {
  const [kind, setKind] = useState<SkewKind>("size");
  const [skewed, setSkewed] = useState<Scores | null>(null);
  const [mixed, setMixed] = useState<Scores | null>(null);
  const [busy, setBusy] = useState<"skewed" | "mixed" | null>(null);
  const run = useRef<TrainRun | null>(null);
  /** Both models face the same test drawings. */
  const tests = useRef<{ seen: TestSet; missing: TestSet } | null>(null);

  const reset = () => {
    run.current?.cancel();
    run.current = null;
    tests.current = null;
    setSkewed(null);
    setMixed(null);
    setBusy(null);
  };
  useEffect(() => () => { run.current?.cancel(); tests.current = null; }, []);

  const examples = useMemo(
    () => (["seen", "missing"] as const).map((g) => skewSet(kind, g, 4, 21).drawings),
    [kind],
  );
  const words = KINDS[kind];

  async function train(which: "skewed" | "mixed") {
    const seed = newSeed();
    if (which === "skewed" || !tests.current) {
      setSkewed(null);
      setMixed(null);
      tests.current = { seen: skewSet(kind, "seen", TEST_N, seed ^ 0x51ed), missing: skewSet(kind, "missing", TEST_N, seed ^ 0x2f6b) };
    }
    const sets = which === "skewed" ? [skewSet(kind, "seen", TRAIN_N, seed)] : [skewSet(kind, "seen", TRAIN_N / 2, seed), skewSet(kind, "missing", TRAIN_N / 2, seed + 1)];
    setBusy(which);
    const now = startTraining(() => {
      const y = Uint8Array.from(sets.flatMap((s) => [...s.y]));
      return { x: toPixels(sets.flatMap((s) => s.drawings), false), y, k: 2, train: [...y.keys()], test: [], seed };
    }, () => {});
    run.current = now;
    const out = await now.done;
    if (!out || run.current !== now || !tests.current) return;
    run.current = null;
    const scores = { seen: testOn(out.weights, tests.current.seen), missing: testOn(out.weights, tests.current.missing) };
    if (which === "skewed") setSkewed(scores);
    else setMixed(scores);
    setBusy(null);
  }

  const verdict = skewed ? skewVerdict(kind, skewed) : "";
  const after = skewed && mixed ? mixedVerdict(kind, skewed, mixed) : "";
  const misses = skewed ? skewed.missing.wrong.slice(0, 6) : [];
  const cell = (t: Tested | undefined) =>
    t ? <><span className="num">{t.right} of {TEST_N}</span><span className="tr-bar" aria-hidden="true"><i style={{ transform: `scaleX(${t.right / TEST_N})` }} /></span></> : <span className="muted">Not trained yet</span>;

  return (
    <section className="tr-break" aria-labelledby="tr-break-h">
      <div className="tr-break-setup">
        <h2 id="tr-break-h">Break it</h2>
        <p>
          Give a new model lopsided examples, then test it on what you left out. It gets {TRAIN_N} sample circles and triangles, and is
          tested on {TEST_N} new ones from each group.
        </p>
        <fieldset className="tr-kinds">
          <legend>What it trains on</legend>
          {(Object.keys(KINDS) as SkewKind[]).map((k) => (
            <label key={k} data-on={kind === k || undefined}>
              <input type="radio" name="skew" value={k} checked={kind === k} onChange={() => { reset(); setKind(k); }} />
              <span className="tr-dot" aria-hidden="true" />
              {KINDS[k].pick}
            </label>
          ))}
        </fieldset>
        <dl className="tr-groups">
          {examples.map((set, i) => (
            <div key={i}>
              <dt>{i ? `Left out: ${words.missing}` : `Trains on: ${words.seen}`}</dt>
              <dd>{set.map((d, j) => <span key={j} className="tr-tile"><Mark d={d} /></span>)}</dd>
            </div>
          ))}
        </dl>
        <div className="tr-actions">
          <button type="button" className={`btn ${skewed ? "btn-ghost" : "btn-primary"}`} aria-disabled={busy !== null} onClick={() => { if (!busy) void train("skewed"); }}>
            {busy === "skewed" ? "Training…" : skewed ? "Run it again" : "Train the skewed model"}
          </button>
          {skewed ? (
            <button type="button" className={`btn ${mixed ? "btn-ghost" : "btn-primary"}`} aria-disabled={busy !== null} onClick={() => { if (!busy) void train("mixed"); }}>
              {busy === "mixed" ? "Training…" : mixed ? "Mix again" : "Now train on both"}
            </button>
          ) : null}
        </div>
      </div>
      <div className="tr-break-out">
        <table className="tr-table">
          <caption>Right answers for each group</caption>
          <thead>
            <tr><th scope="col">Tested on</th><th scope="col">Skewed model</th><th scope="col">Mixed model</th></tr>
          </thead>
          <tbody>
            {(["seen", "missing"] as const).map((g) => (
              <tr key={g}>
                <th scope="row">{cap(words[g])}</th>
                <td>{cell(skewed?.[g])}</td>
                <td>{cell(mixed?.[g])}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div role="status" className="tr-verdict">
          {verdict ? <p>{verdict}</p> : null}
          {after ? <p>{after}</p> : null}
        </div>
        {misses.length ? (
          <div className="tr-misses">
            <h3>Some the skewed model got wrong</h3>
            <ul>
              {misses.map((m, i) => (
                <li key={i}>
                  <span className="tr-tile"><Mark d={m.d} /></span>
                  <span><span className="visually-hidden">A {LABELS[m.want]}. </span>It said {LABELS[m.got]}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <p className="tr-note">
          Cropping and centering are off in this experiment. The model above gets every drawing cropped and centered first, which hides size
          and place from it. That is one fix. Wider examples are another, and <Link href="/lesson/e3-bias">lesson 3.3</Link> covers why
          teams test each group.
        </p>
      </div>
    </section>
  );
}
