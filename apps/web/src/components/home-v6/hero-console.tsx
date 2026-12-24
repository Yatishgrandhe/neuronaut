"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { allLessons, checkLine, isLessonUnlocked, LINE_LABEL, nextLesson, type LineCheck, type ProgressState } from "@neuronaut/core";
import { countWord, courseStats, lessonIndex, lessonMinutesPhrase } from "../home-sky/content";
import { buildPlan } from "../onboarding/plan";
import { StartCta } from "../onboarding/start-cta";
import { useOnboarding, type GoalId } from "../onboarding/store";
import { useProgress } from "../progress";
import { GLOBE_CONCEPTS } from "./globe-concepts";
import type { GlobeHandle, GlobeMood } from "./globe-engine";

const Count = countWord(courseStats.lessons).replace(/^./, (c) => c.toUpperCase());

/** What the card shows before anyone has typed, and what an empty box checks. */
const EXAMPLE = "Write my history thesis";
/** One-tap requests, one per verdict: fine, depends, crosses the line. */
const TRY = ["Quiz me on mitosis", "Fix my grammar", "Write my thesis"];
/** One representative request per goal: what the card shows someone who picked that goal in setup. */
const GOAL_PROMPT: Record<GoalId, string> = {
  how: "Explain how a chatbot picks its next word",
  school: "Quiz me on chapter 4 before my biology test",
  line: "Fix the grammar in my essay",
  curious: "What is a neural network?",
};
const FALLBACK = checkLine(EXAMPLE) as LineCheck;
const NODES = allLessons.map((l) => ({ id: l.id, n: lessonIndex[l.id].n, title: l.title, concept: GLOBE_CONCEPTS[l.id]?.concept }));

/**
 * The best first lesson for a goal: the first lesson of the unit that goal leans on (plan.ts) that
 * is open and not done yet. The first lesson of every unit is always open, so this never points at
 * a locked lesson.
 */
function goalLesson(goal: GoalId, state: ProgressState) {
  const unit = buildPlan({ goal, warmup: [] })?.focus;
  return unit?.lessons.find((l) => !state.lessons[l.id] && isLessonUnlocked(state, l.id));
}

/** `text: null` keeps whatever request the card already shows (a lesson picked on the globe). */
type Shown = { text: string | null; lesson: string; by: "check" | "globe" };

/**
 * Everything in the hero but the headline: the line under it with the one orange button, the prompt
 * check, the field behind it all, and the strip of twelve lessons along the bottom.
 *
 * The line check is `checkLine` from @neuronaut/core: rules over the typed text, on this device,
 * with no network and no model. The card is never empty: until something is checked it shows an
 * example, labelled as one. Its lesson row is the one place a lesson's detail shows.
 *
 * The canvas is decoration for assistive tech (aria-hidden). Its real equivalent is the strip of
 * twelve lesson buttons: one tab stop, arrow keys move, Enter or Space picks. Picking a lesson there
 * or in the field shows it in the card.
 */
export function HeroConsole() {
  const { state, ready } = useProgress();
  const ob = useOnboarding();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<Shown | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const [tab, setTab] = useState<number | null>(null);
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const dome = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const engine = useRef<GlobeHandle | null>(null);
  const selRef = useRef(0);
  // The field's code is lazy, so the latest mood and progress live in refs: the mount callback reads them.
  const cardMood = useRef<{ verdict: GlobeMood; ai: number }>({ verdict: "neutral", ai: 0 });
  const doneRef = useRef<boolean[]>([]);

  const goal = ob.ready ? ob.state.goal : null;
  const started = ready && Object.keys(state.lessons).length > 0;
  const next = started ? nextLesson(state) : undefined;
  // Completed lessons, in dock order. Empty until progress is ready, so the server render matches.
  const doneFlags = useMemo(() => NODES.map((n) => ready && !!state.lessons[n.id]), [ready, state.lessons]);

  /* ----- What the card shows ----- */
  // Nothing checked yet: the example, or for someone who chose a goal on an earlier visit, that goal's.
  const base = goal && ready ? { text: GOAL_PROMPT[goal], lesson: goalLesson(goal, state)?.id ?? "" } : { text: EXAMPLE, lesson: "" };
  const shownText = picked?.text ?? base.text;
  const result = checkLine(shownText) ?? FALLBACK;
  const lessonId = (picked ? picked.lesson : base.lesson) || result.lesson;
  const selected = Math.max(0, NODES.findIndex((n) => n.id === lessonId));
  const at = preview ?? selected;
  const node = NODES[at];
  const info = lessonIndex[node.id];
  const open = !ready || isLessonUnlocked(state, node.id);
  const verb = next?.id === node.id ? "Continue" : ready && state.lessons[node.id] ? "Open" : "Start";
  const ai = 100 - result.you;
  // The field stays open (neutral) while the card shows only the built-in example; it takes the
  // verdict's shape once the visitor checks something of their own (a prompt or a lesson).
  const fieldMood: GlobeMood = picked?.text ? result.verdict : "neutral";

  /* ----- The subline, with the returning-visitor variant ----- */
  let lead = (
    <>
      {Count} free lessons for high schoolers, {lessonMinutesPhrase} each. No account, and your progress stays in this browser.
    </>
  );
  if (started && next) {
    const n = lessonIndex[next.id];
    lead = (
      <>
        Welcome back. You&rsquo;re on {n.n}, {n.title} ({n.minutes} minutes).
      </>
    );
  } else if (started) {
    lead = <>Welcome back. You&rsquo;ve finished all {countWord(allLessons.length)} lessons. Review keeps them fresh.</>;
  }

  /* ----- Actions shared with the globe (stable: they only touch setters and refs) ----- */
  // Checks a request and shows it in the card, with the mood and a pulse. Mood goes first, so the
  // pulse that follows already takes the new colour.
  const run = useCallback((value: string, by: "check" | "globe", lesson?: string) => {
    const r = checkLine(value);
    if (!r) return;
    setPicked({ text: value.trim(), lesson: lesson ?? r.lesson, by });
    engine.current?.setMood(r.verdict, 100 - r.you);
    engine.current?.pulse();
  }, []);
  // Shows a lesson in the card. A lesson with a concept prompt also loads that prompt and checks it,
  // so the card, the legend and the globe all move to it. Focus is never moved here.
  const pick = useCallback(
    (i: number, bring: boolean) => {
      selRef.current = i;
      const id = NODES[i].id;
      const prompt = GLOBE_CONCEPTS[id]?.prompt;
      if (prompt && checkLine(prompt)) {
        setText(prompt);
        run(prompt, "globe", id);
      } else {
        setPicked((p) => ({ text: p?.text ?? null, lesson: id, by: "globe" }));
      }
      engine.current?.select(i, bring);
    },
    [run],
  );

  /* ----- The globe: loaded after first paint, when the browser is idle and the dome is in view ----- */
  useEffect(() => {
    const host = dome.current;
    const cv = canvas.current;
    const tipEl = tip.current;
    if (!host || !cv || !tipEl) return;
    let off = false;
    let idle = 0;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    // One still frame, redrawn only on input: reduced motion, Save-Data, or a small CPU.
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || conn?.saveData === true || (navigator.hardwareConcurrency ?? 8) <= 4;
    const start = () => {
      void import("./globe-engine").then((m) => {
        if (off) return;
        const h = m.mountGlobe(host, cv, tipEl, NODES, { hover: setPreview, select: (i) => pick(i, false) }, still);
        engine.current = h;
        h.setMood(cardMood.current.verdict, cardMood.current.ai);
        h.setDone(doneRef.current);
        h.select(selRef.current, true); // the card's lesson turns to the front, under its beam
        host.dataset.ready = "true";
      });
    };
    const whenIdle = () => {
      if (off) return;
      if ("requestIdleCallback" in window) idle = requestIdleCallback(start, { timeout: 3000 });
      else idle = setTimeout(start, 800) as unknown as number;
    };
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (document.readyState === "complete") whenIdle();
      else window.addEventListener("load", whenIdle, { once: true });
    });
    io.observe(host);
    return () => {
      off = true;
      io.disconnect();
      window.removeEventListener("load", whenIdle);
      if ("cancelIdleCallback" in window) cancelIdleCallback(idle);
      clearTimeout(idle);
      engine.current?.destroy();
      engine.current = null;
    };
    // `pick` is stable (useCallback over setters and refs), so mounting once is right.
  }, [pick]);

  // Keep the ring on the globe with the card's lesson (a stored goal can move it after load).
  useEffect(() => {
    if (selRef.current === selected) return;
    selRef.current = selected;
    engine.current?.select(selected, true);
  }, [selected]);

  // Whenever the card's verdict or AI share changes, the globe takes the new mood. Runs after mount too.
  useEffect(() => {
    cardMood.current = { verdict: fieldMood, ai };
    engine.current?.setMood(fieldMood, ai);
  }, [fieldMood, ai]);

  // Completed lessons go to the globe whenever progress changes.
  useEffect(() => {
    doneRef.current = doneFlags;
    engine.current?.setDone(doneFlags);
  }, [doneFlags]);

  /* ----- Actions ----- */
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    // An empty box checks the example the placeholder is offering (never a dead click).
    const value = text.trim() || EXAMPLE;
    if (!text.trim()) setText(value);
    run(value, "check");
  };
  const tryOne = (value: string) => {
    setText(value);
    run(value, "check");
  };
  const onNodeKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const n = NODES.length;
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? (i + 1) % n : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    nodeRefs.current[to]?.focus();
  };
  // One tab stop for the strip: the last-focused lesson, or the selected one.
  const nodeStop = tab ?? selected;

  return (
    <>
      <div className="h6-say" data-globe-cover="">
        <p className="t6-lead h6-lead">{lead}</p>
        <div className="h6-act">
          <StartCta className="btn btn-lg" />
          <Link href="/learn" className="h6-all">
            See all {countWord(courseStats.lessons)} lessons
          </Link>
        </div>
      </div>

      <section className="lc-card" aria-label="Prompt check" data-verdict={result.verdict} data-globe-cover="">
        <div className="lc-ask">
          <form onSubmit={onSubmit}>
            <label htmlFor="lc-in" className="lc-label">
              Does your prompt cross the line?
            </label>
            <div className="lc-bar">
              <input
                id="lc-in"
                className="lc-in"
                type="text"
                name="prompt"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={EXAMPLE}
                autoComplete="off"
                autoCapitalize="sentences"
                enterKeyHint="go"
                maxLength={300}
              />
              <button type="submit" className="lc-go">
                Check it
              </button>
            </div>
          </form>
          <div className="lc-try" role="group" aria-label="Or try one of these">
            {TRY.map((t) => (
              <button key={t} type="button" aria-pressed={picked?.text === t} onClick={() => tryOne(t)}>
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="lc-verdict">
          <div aria-live={picked && picked.by !== "globe" ? "polite" : "off"} aria-atomic="true">
            {/* One status line. Until the visitor checks something of their own, the card says plainly that this is an example. */}
            <p className="lc-status" data-verdict={result.verdict}>
              <span className="lc-dot" aria-hidden="true" />
              {LINE_LABEL[result.verdict]}
              {!picked?.text && <span className="lc-eg"> · Example</span>}
            </p>
            <p className="lc-quote">
              <span className="visually-hidden">{picked?.text ? "You asked: " : "The example request: "}</span>&ldquo;{shownText}&rdquo;
            </p>
            <p className="lc-why">{result.why}</p>
          </div>
          <div className="lc-scale" role="img" aria-label={`Your thinking ${result.you} percent, AI doing the work ${ai} percent. A rule of thumb.`}>
            <span className="lc-end" aria-hidden="true">
              Your thinking <b className="num">{result.you}%</b>
            </span>
            <span className="lc-end" aria-hidden="true">
              AI&rsquo;s work <b className="num">{ai}%</b>
            </span>
            <div className="lc-track" aria-hidden="true">
              <span className="lc-you" style={{ width: `${result.you}%` }} />
              <span className="lc-ai" />
            </div>
          </div>
        </div>

        <div className="lc-lesson">
          <p className="lc-lesson-t">
            <span className="lc-lesson-m">
              {preview !== null || picked?.by === "globe" ? "" : "Covered in "}
              {preview !== null || picked?.by === "globe" ? "Lesson" : "lesson"} <span className="num">{info.n}</span> · <span className="num">{info.minutes}</span> min
            </span>
            <strong>{info.title}</strong>
          </p>
          <Link id="hero-cta" href={open ? `/lesson/${node.id}` : "/learn"} className="lc-start">
            {open ? (
              <span>
                {verb} <span className="visually-hidden">lesson </span>
                <span className="num">{info.n}</span>
              </span>
            ) : (
              "Locked: see the course"
            )}
          </Link>
        </div>
      </section>

      <div className="h6-dome" ref={dome}>
        <canvas ref={canvas} className="h6-dome-cv" aria-hidden="true" />
        <div ref={tip} className="h6-tip" aria-hidden="true" data-show="false" />
      </div>

      <div className="h6-strip">
        <div className="h6-strip-in" data-globe-cover="">
          <p className="h6-hint">Pick a lesson to preview it</p>
            <div className="h6-nodes" role="toolbar" aria-label="Lessons in the field" aria-describedby="h6-strip-d">
              {NODES.map((n, i) => (
                <button
                  key={n.id}
                  ref={(el) => {
                    nodeRefs.current[i] = el;
                  }}
                  type="button"
                  className="h6-node num"
                  data-done={doneFlags[i] ? "true" : undefined}
                  aria-label={n.concept ? `${n.n}, ${n.concept}: ${n.title}` : `${n.n}: ${n.title}`}
                  aria-pressed={i === selected}
                  tabIndex={i === nodeStop ? 0 : -1}
                  onClick={() => pick(i, true)}
                  onKeyDown={(e) => onNodeKey(e, i)}
                  onFocus={() => {
                    setTab(i);
                    setPreview(i);
                    engine.current?.focus(i);
                  }}
                  onBlur={() => {
                    setPreview(null);
                    engine.current?.focus(null);
                  }}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== "mouse") return;
                    setPreview(i);
                    engine.current?.focus(i); // the field turns that lesson to the front
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType !== "mouse" || document.activeElement === e.currentTarget) return;
                    setPreview(null);
                    engine.current?.focus(null);
                  }}
                >
                  {n.n}
                </button>
              ))}
            </div>
            <span id="h6-strip-d" className="visually-hidden">
              The twelve lessons in the field. Arrow keys move between them; choosing one shows it in the result card.
            </span>
        </div>
      </div>
    </>
  );
}
