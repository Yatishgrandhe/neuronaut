"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DRAW_SIZE,
  classify,
  drawRng,
  occlusionMap,
  sampleDrawing,
  toPixels,
  topIndex,
  type DrawNet,
  type Drawing,
  type SampleShape,
} from "@neuronaut/core";
import { DrawPad, Mark } from "./draw-pad";

const SHAPES: SampleShape[] = ["circle", "triangle", "square", "zigzag", "spiral"];

/** Never "100%" or "0%": a softmax score gets close to both and reaches neither. */
export const sharePct = (v: number) => (v > 0.99 ? "over 99%" : v < 0.01 ? "under 1%" : `${Math.round(v * 100)}%`);

function strongest(map: Float32Array): string {
  const i = topIndex(map), x = i % DRAW_SIZE, y = Math.floor(i / DRAW_SIZE), third = DRAW_SIZE / 3;
  const v = y < third ? "top" : y >= 2 * third ? "bottom" : "", h = x < third ? "left" : x >= 2 * third ? "right" : "";
  return v || h ? `${v} ${h}`.trim() : "middle";
}

/** The model's own input, with the ink tinted by how much each part held up the choice. */
function PixelView({ x, map, label }: { x: Float32Array; map: Float32Array; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    const img = c.createImageData(DRAW_SIZE, DRAW_SIZE);
    for (let i = 0; i < x.length; i++) {
      const m = map[i];
      img.data[i * 4] = 20 + (255 - 20) * m;
      img.data[i * 4 + 1] = 23 + (90 - 23) * m;
      img.data[i * 4 + 2] = 28 + (31 - 28) * m;
      img.data[i * 4 + 3] = 255 * x[i];
    }
    c.putImageData(img, 0, 0);
  }, [x, map]);
  return <canvas ref={ref} className="tr-pixels" width={DRAW_SIZE} height={DRAW_SIZE} role="img" aria-label={label} />;
}

export function TestPanel({ net, names }: { net: DrawNet | null; names: string[] }) {
  const [drawing, setDrawing] = useState<Drawing>([]);
  // The map and the announcement wait for the pen to lift; the scores follow it.
  const [settled, setSettled] = useState(true);
  const [batch, setBatch] = useState(1);
  const picks = useMemo(() => {
    const rng = drawRng(batch * 7919);
    return SHAPES.map((shape) => ({ shape, d: sampleDrawing(shape, rng, { r: 0.32 + 0.06 * rng(), cx: 0.5, cy: 0.5 }) }));
  }, [batch]);

  // Drawings never outlive the visit, even when the router keeps this page in the background.
  useEffect(() => () => setDrawing([]), []);

  const empty = drawing.length === 0;
  const x = useMemo(() => (empty ? null : toPixels([drawing], true)), [drawing, empty]);
  const scores = useMemo(() => (net && x ? classify(net, x) : null), [net, x]);
  const map = useMemo(() => (net && x && settled ? occlusionMap(net, x) : null), [net, x, settled]);
  const win = scores ? topIndex(scores) : -1;
  const mapSays = map ? (map[topIndex(map)] > 0 ? `Strongest at the ${strongest(map)}.` : "No single patch mattered here.") : "";

  return (
    <section className="tr-col tr-test" aria-labelledby="tr-test-h">
      <h2 id="tr-test-h">Test it</h2>
      <p className="tr-sub">Draw something new, or pick one it has never seen.</p>
      <div className="tr-picks" role="group" aria-label="Ready-made test drawings">
        {picks.map(({ shape, d }) => (
          <button key={shape} type="button" className="tr-thumb" aria-label={`Test with a ${shape}`} title={`Test with a ${shape}`} onClick={() => { setDrawing(d); setSettled(true); }}>
            <Mark d={d} />
          </button>
        ))}
        <button type="button" className="tr-textbtn" onClick={() => setBatch((b) => b + 1)}>New ones</button>
      </div>
      <div className="tr-test-row">
        <div className="tr-padcol">
          <DrawPad
            value={drawing}
            onChange={(d, done) => { setDrawing(d); setSettled(done); }}
            label={empty ? "Test pad, empty" : "Test pad with a drawing on it"}
            hint="Draw a test here"
          />
          <button type="button" className="btn btn-ghost btn-sm tr-clear" disabled={empty} onClick={() => { setDrawing([]); setSettled(true); }}>
            Clear
          </button>
        </div>
        <div className="tr-read">
          {net ? (
            <>
              <p className="tr-pick">{scores ? <>It picks <strong>{names[win]}</strong></> : "Waiting for a drawing"}</p>
              <ul className="tr-scores">
                {names.map((name, i) => (
                  <li key={i} data-win={i === win || undefined}>
                    <span className="tr-score-name">{name}</span>
                    <span className="num">{scores ? sharePct(scores[i]) : "–"}</span>
                    <span className="tr-bar" aria-hidden="true"><i style={{ transform: `scaleX(${scores ? scores[i] : 0})` }} /></span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="tr-sub">Scores for each label show up here once the model has trained.</p>
          )}
        </div>
      </div>
      {x && map ? (
        <figure className="tr-look">
          <PixelView x={x} map={map} label={`The drawing as the model sees it, ${DRAW_SIZE} by ${DRAW_SIZE} pixels. ${mapSays}`} />
          <figcaption>
            <b>What it looks at.</b> Cropped, centered, {DRAW_SIZE} by {DRAW_SIZE} pixels. Hiding the orange parts weakens its choice most. {mapSays}
          </figcaption>
        </figure>
      ) : null}
      <p className="visually-hidden" role="status">
        {scores && settled ? `It picks ${names[win]}. ${names.map((n, i) => `${n} ${sharePct(scores[i])}`).join(", ")}.` : ""}
      </p>
    </section>
  );
}
