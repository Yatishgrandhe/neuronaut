"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  DRAW_CAP,
  DRAW_MIN,
  SAMPLE_SHAPES,
  drawRng,
  sampleDrawing,
  splitExamples,
  toPixels,
  type Drawing,
  type TrainRound,
} from "@neuronaut/core";
import { DrawPad, Mark } from "./draw-pad";
import { TestPanel } from "./test-panel";
import { newSeed, startTraining, type TrainRun } from "./train-run";

const SAMPLES = 24;
const SHOWN = 4;
const NAMES = ["Circle", "Triangle", "Square"];

interface Example { id: number; d: Drawing; sample: boolean }
interface Label { name: string; examples: Example[] }
interface Model {
  weights: Float32Array;
  k: number;
  ms: number;
  /** The held-back drawings, wrong answers first. */
  held: { d: Drawing; want: number; got: number }[];
}

const blank = (n: number): Label[] => NAMES.slice(0, n).map((name) => ({ name, examples: [] }));
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const secs = (ms: number) => (ms < 100 ? "under 0.1 seconds" : `${(ms / 1000).toFixed(1)} seconds`);

/** What the test score is worth, said plainly. */
function testNote(tested: number): string {
  if (!tested) return "Nothing was held back to test on, so there is no score yet. A label needs at least 4 drawings before one is kept for testing.";
  if (tested < 10) return `Only ${plural(tested, "drawing")} held back, so one drawing moves this score by ${Math.round(100 / tested)} points. Add more for a steadier answer.`;
  return "Held-back drawings are kept out of training, so this checks what it learned, not what it memorized.";
}

export function TrainLab() {
  const [labels, setLabels] = useState<Label[]>(() => blank(2));
  const [pad, setPad] = useState<Drawing>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [undo, setUndo] = useState<{ at: number; index: number; ex: Example } | null>(null);
  const [rounds, setRounds] = useState<TrainRound[]>([]);
  const [model, setModel] = useState<Model | null>(null);
  const [busy, setBusy] = useState(false);
  const [stale, setStale] = useState(false);
  const [say, setSay] = useState("");
  const run = useRef<TrainRun | null>(null);
  const ids = useRef(0);

  // Leaving stops the worker and drops every drawing, even if the router keeps this page in the background.
  useEffect(() => () => {
    run.current?.cancel();
    run.current = null;
    setLabels(blank(2));
    setPad([]);
    setUndo(null);
    setRounds([]);
    setModel(null);
    setBusy(false);
  }, []);

  const names = labels.map((l, i) => l.name.trim() || `Label ${i + 1}`);
  const total = labels.reduce((n, l) => n + l.examples.length, 0);
  const short = labels.filter((l) => l.examples.length < DRAW_MIN);
  const ready = short.length === 0;
  const last = rounds.at(-1);
  // Samples only fit labels that still say what they show.
  const namesMatch = labels.every((l, i) => l.name.trim().toLowerCase() === NAMES[i].toLowerCase());

  const edit = (at: number, change: (l: Label) => Label) => {
    setLabels((all) => all.map((l, i) => (i === at ? change(l) : l)));
  };
  const changed = () => { if (model || busy) setStale(true); };

  function add(at: number) {
    if (!pad.length || labels[at].examples.length >= DRAW_CAP) return;
    const ex = { id: ++ids.current, d: pad, sample: false };
    edit(at, (l) => ({ ...l, examples: [ex, ...l.examples] }));
    setPad([]);
    setUndo(null);
    changed();
    setSay(`Added to ${names[at]}. It has ${plural(labels[at].examples.length + 1, "drawing")}.`);
  }
  function remove(at: number, index: number, from: HTMLElement) {
    const ex = labels[at].examples[index];
    // Keep keyboard focus nearby: the next drawing, else the one before, else the name field.
    const row = from.closest(".tr-label");
    const next = from.nextElementSibling ?? from.previousElementSibling ?? row?.querySelector("input");
    edit(at, (l) => ({ ...l, examples: l.examples.filter((e) => e !== ex) }));
    setUndo({ at, index, ex });
    changed();
    setSay(`Deleted one drawing from ${names[at]}.`);
    (next as HTMLElement | null)?.focus({ preventScroll: true });
  }
  function fillSamples() {
    const rng = drawRng(newSeed());
    setLabels(labels.map((l, c) => {
      const own = namesMatch ? l.examples.filter((e) => !e.sample) : [];
      const fresh = Array.from({ length: Math.min(SAMPLES, DRAW_CAP - own.length) }, () => ({ id: ++ids.current, d: sampleDrawing(SAMPLE_SHAPES[c], rng), sample: true }));
      return { name: namesMatch ? l.name : NAMES[c], examples: [...own, ...fresh] };
    }));
    setUndo(null);
    if (namesMatch) changed();
    else {
      // The labels change meaning, so a model trained on the old ones must go.
      run.current?.cancel();
      run.current = null;
      setModel(null);
      setRounds([]);
      setBusy(false);
      setStale(false);
    }
    setSay(`Sample drawings are in: ${labels.map((_, c) => NAMES[c]).join(", ")}.`);
  }
  function setCount(n: number) {
    // The model has one output per label, so a different number of labels needs a new model.
    run.current?.cancel();
    run.current = null;
    setLabels(n > labels.length ? [...labels, { name: NAMES[labels.length], examples: [] }] : labels.slice(0, n));
    setModel(null);
    setRounds([]);
    setBusy(false);
    setStale(false);
    setUndo(null);
  }
  function startOver() {
    run.current?.cancel();
    run.current = null;
    setLabels(blank(2));
    setPad([]);
    setModel(null);
    setRounds([]);
    setBusy(false);
    setStale(false);
    setUndo(null);
    setSay("Cleared. Start with new examples.");
  }

  async function train() {
    if (busy || !ready) return;
    const drawings = labels.flatMap((l) => l.examples.map((e) => e.d));
    const want = labels.flatMap((l, c) => l.examples.map(() => c));
    const k = labels.length, seed = newSeed(), split = splitExamples(want, k, seed), began = performance.now();
    setBusy(true);
    setStale(false);
    setModel(null);
    setRounds([]);
    setSay("Training.");
    const heard: TrainRound[] = [];
    const now = startTraining(
      () => ({ x: toPixels(drawings, true), y: Uint8Array.from(want), k, ...split, seed }),
      (r) => { heard.push(r); setRounds([...heard]); },
    );
    run.current = now;
    const out = await now.done;
    if (!out || run.current !== now) return;
    run.current = null;
    // Wrong ones first, then one of each label in turn.
    const met = labels.map(() => 0);
    const held = split.test
      .map((i, n) => ({ d: drawings[i], want: want[i], got: out.guesses[n], turn: met[want[i]]++ }))
      .sort((a, b) => Number(a.want === a.got) - Number(b.want === b.got) || a.turn - b.turn);
    setModel({ weights: out.weights, k, ms: performance.now() - began, held });
    setBusy(false);
    const end = heard.at(-1);
    setSay(`Trained for ${plural(end?.rounds ?? 0, "round")}. ${end?.tested ? `${end.right} of ${end.tested} held-back drawings right.` : "No drawings were held back to test on."}`);
  }
  function stop() {
    run.current?.cancel();
    run.current = null;
    setBusy(false);
    setRounds([]);
    setSay("Training stopped.");
  }

  const top = Math.max(rounds[0]?.loss ?? 1, ...rounds.map((r) => r.loss), 0.01);
  const line = rounds.map((r) => `${((r.round - 1) / Math.max(1, r.rounds - 1)) * 300},${78 - (r.loss / top) * 74}`).join(" ");

  return (
    <>
      <div className="tr-bench" id="tr-bench">
        <section className="tr-col tr-examples" aria-labelledby="tr-ex-h">
          <div className="tr-colhead">
            <h2 id="tr-ex-h">Give it examples</h2>
            {total ? <button type="button" className="tr-textbtn" onClick={startOver}>Start over</button> : null}
          </div>
          <p className="tr-sub">Name your labels, then draw 8 or more of each.</p>
          <div className="tr-ex-row">
            <div className="tr-padcol">
              <DrawPad value={pad} onChange={(d) => setPad(d)} label={pad.length ? "Drawing pad with a drawing on it" : "Drawing pad, empty. Sample drawings are the keyboard alternative."} hint="Draw here" />
              <div className="tr-addrow">
                {names.map((n, i) => (
                  <button key={i} type="button" className="btn btn-ghost btn-sm" disabled={!pad.length || labels[i].examples.length >= DRAW_CAP} onClick={() => add(i)}>
                    <span>Add to {n}</span>
                  </button>
                ))}
                <button type="button" className="tr-textbtn" disabled={!pad.length} onClick={() => setPad([])}>Clear pad</button>
              </div>
            </div>
            <div className="tr-labels">
              <button type="button" className={`btn ${total ? "btn-ghost btn-sm" : "btn-primary"} tr-samples`} onClick={fillSamples}>
                {namesMatch ? (total ? "New sample drawings" : "Use sample drawings") : "Replace with samples"}
              </button>
              {labels.map((l, i) => {
                const samples = l.examples.filter((e) => e.sample).length, own = l.examples.length - samples;
                const all = open === i, shown = all ? l.examples : l.examples.slice(0, SHOWN);
                return (
                  <div key={i} className="tr-label">
                    <div className="tr-label-head">
                      <label className="visually-hidden" htmlFor={`tr-name-${i}`}>Name of label {i + 1}</label>
                      <input id={`tr-name-${i}`} value={l.name} maxLength={18} autoComplete="off" placeholder={`Label ${i + 1}`} onChange={(e) => edit(i, (x) => ({ ...x, name: e.target.value }))} />
                      {i === 2 ? <button type="button" className="tr-textbtn" onClick={() => setCount(2)}>Remove</button> : null}
                    </div>
                    <p className="tr-count num">
                      {l.examples.length ? [own ? `${own} drawn by you` : "", samples ? plural(samples, "sample") : ""].filter(Boolean).join(", ") : "No drawings yet"}
                      {l.examples.length >= DRAW_CAP ? " (full)" : ""}
                    </p>
                    {l.examples.length ? (
                      <div className="tr-thumbs" role="group" aria-label={`${names[i]} drawings. Press one to delete it.`}>
                        {shown.map((e, n) => (
                          <button key={e.id} type="button" className="tr-thumb tr-del" data-sample={e.sample || undefined} aria-label={`Delete ${names[i]} ${e.sample ? "sample" : "drawing"} ${n + 1}`} title="Delete" onClick={(ev) => remove(i, n, ev.currentTarget)}>
                            <Mark d={e.d} />
                            <X className="tr-x" size={14} strokeWidth={3} aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    ) : null}
                    {l.examples.length > SHOWN ? (
                      <button type="button" className="tr-textbtn" aria-expanded={all} onClick={() => setOpen(all ? null : i)}>
                        {all ? "Show fewer" : `Show all ${l.examples.length}`}<span className="visually-hidden"> {names[i]} drawings</span>
                      </button>
                    ) : null}
                  </div>
                );
              })}
              <div className="tr-labelfoot">
                {labels.length < 3 ? <button type="button" className="tr-textbtn" onClick={() => setCount(3)}>Add a third label</button> : null}
                {undo ? (
                  <button type="button" className="tr-textbtn" onClick={() => {
                    edit(undo.at, (l) => ({ ...l, examples: [...l.examples.slice(0, undo.index), undo.ex, ...l.examples.slice(undo.index)] }));
                    setUndo(null);
                    changed();
                    setSay("Drawing put back.");
                  }}>
                    Undo delete
                  </button>
                ) : null}
              </div>
              {labels.some((l) => l.examples.some((e) => e.sample)) ? <p className="tr-tiny">Dashed frames are samples made by a formula, not by a person.</p> : null}
            </div>
          </div>
        </section>

        <section className="tr-col tr-train" aria-labelledby="tr-train-h">
          <h2 id="tr-train-h">Train it</h2>
          <p className="tr-sub">
            {!ready
              ? `It needs at least ${DRAW_MIN} drawings for each label. Still short: ${short.map((l) => names[labels.indexOf(l)]).join(", ")}.`
              : stale && !busy
                ? "Your examples changed since it last trained. Train again to include them."
                : "It guesses, checks its error, and adjusts itself, round after round."}
          </p>
          {busy ? (
            <button type="button" className="btn btn-ghost" onClick={stop}>Stop</button>
          ) : (
            <button type="button" className={`btn ${ready && (!model || stale) ? "btn-primary" : "btn-ghost"}`} disabled={!ready} onClick={() => void train()}>
              {model ? "Train again" : "Train the model"}
            </button>
          )}
          <dl className="tr-stats num">
            <div><dt>Rounds</dt><dd>{last ? `${last.round} of ${last.rounds}` : "–"}</dd></div>
            <div><dt>Held-back drawings right</dt><dd>{last ? (last.tested ? `${last.right} of ${last.tested}` : "Not tested") : "–"}</dd></div>
          </dl>
          <figure className="tr-loss">
            <svg viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 79H300" className="tr-axis" />
              {rounds.length > 1 ? <polyline points={line} className="tr-line" /> : null}
            </svg>
            <figcaption className="num">
              {last ? `Error, round by round: ${rounds[0].loss.toFixed(2)} at the start, ${last.loss < 0.005 ? "under 0.01" : last.loss.toFixed(2)} now. Lower is better.` : "The error after each round is drawn here. It should fall."}
            </figcaption>
          </figure>
          {model && last ? (
            <div className="tr-after">
              <p className="tr-tiny">{testNote(last.tested)}</p>
              {model.held.length ? (
                <ul className="tr-held" aria-label="Held-back drawings, wrong answers first">
                  {model.held.slice(0, 6).map((h, i) => (
                    <li key={i} data-wrong={h.want !== h.got || undefined}>
                      <span className="tr-tile"><Mark d={h.d} /></span>
                      <span>{h.want === h.got ? "Right" : "Wrong"}<span className="visually-hidden">: labeled {names[h.want]}, it said {names[h.got]}</span></span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="tr-tiny">Trained in {secs(model.ms)} on this device.</p>
            </div>
          ) : null}
        </section>

        <TestPanel net={model ? { k: model.k, p: model.weights } : null} names={names} />
      </div>
      <p className="visually-hidden" role="status">{say}</p>
    </>
  );
}
