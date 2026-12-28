"use client";

import NumberFlow from "@number-flow/react";
import Link from "next/link";
import { useState, type CSSProperties, type FormEvent } from "react";
import { checkLine, isLessonUnlocked, LINE_LABEL, nextLesson, type LineCheck, type ProgressState } from "@neuronaut/core";
import { lessonIndex } from "../home-sky/content";
import { buildPlan } from "../onboarding/plan";
import { useOnboarding, type GoalId } from "../onboarding/store";
import { useProgress } from "../progress";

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

/**
 * The best first lesson for a goal: the first lesson of the unit that goal leans on (plan.ts) that
 * is open and not done yet. The first lesson of every unit is always open, so this never points at
 * a locked lesson.
 */
function goalLesson(goal: GoalId, state: ProgressState) {
  const unit = buildPlan({ goal, warmup: [] })?.focus;
  return unit?.lessons.find((l) => !state.lessons[l.id] && isLessonUnlocked(state, l.id));
}

/**
 * The prompt check: type a request, see which side of the line it falls on, why, and the lesson that
 * covers it. `checkLine` from @neuronaut/core is rules over the typed text, on this device, with no
 * network and no model. The card is never empty: until something is checked it shows an example,
 * labelled as one.
 */
export function PromptCheck() {
  const { state, ready } = useProgress();
  const ob = useOnboarding();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<string | null>(null);

  const goal = ob.ready && ready ? ob.state.goal : null;
  const shown = picked ?? (goal ? GOAL_PROMPT[goal] : EXAMPLE);
  const result = checkLine(shown) ?? FALLBACK;
  const id = (picked === null && goal ? goalLesson(goal, state)?.id : undefined) ?? result.lesson;
  const info = lessonIndex[id];
  const open = !ready || isLessonUnlocked(state, id);
  const started = ready && Object.keys(state.lessons).length > 0;
  const verb = started && nextLesson(state)?.id === id ? "Continue" : ready && state.lessons[id] ? "Open" : "Start";
  const ai = 100 - result.you;

  const run = (value: string) => {
    setText(value);
    if (checkLine(value)) setPicked(value.trim());
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    // An empty box checks the example the placeholder is offering (never a dead click).
    run(text.trim() || EXAMPLE);
  };

  return (
    <section id="home-check" className="h6-sec pc" aria-labelledby="pc-h">
      <div className="w6 pc-grid">
        <div className="pc-ask">
          <h2 id="pc-h" className="h6-h2">
            Does your prompt cross the line?
          </h2>
          <p className="t6-lead">Type something you might ask a chatbot for school. The answer comes from rules we wrote, on your device. Nothing is sent.</p>
          <form onSubmit={onSubmit}>
            <label htmlFor="lc-in" className="lc-label">
              Your prompt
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
              <button key={t} type="button" aria-pressed={picked === t} onClick={() => run(t)}>
                {t}
              </button>
            ))}
          </div>
        </div>

        <section className="lc-card" aria-label="Result" data-verdict={result.verdict}>
          <div className="lc-verdict">
            <div aria-live={picked ? "polite" : "off"} aria-atomic="true">
              <div key={shown} className="lc-swap" data-swapped={picked !== null ? "" : undefined}>
              {/* One status line. Until the visitor checks something of their own, the card says plainly that this is an example. */}
              <p className="lc-status" data-verdict={result.verdict}>
                <span className="lc-dot" aria-hidden="true" />
                {LINE_LABEL[result.verdict]}
                {picked === null && <span className="lc-eg"> · Example</span>}
              </p>
              <p className="lc-quote">
                <span className="visually-hidden">{picked === null ? "The example request: " : "You asked: "}</span>&ldquo;{shown}&rdquo;
              </p>
              <p className="lc-why">{result.why}</p>
              </div>
            </div>
            <div className="lc-scale" role="img" aria-label={`Your thinking ${result.you} percent, AI doing the work ${ai} percent. A rule of thumb.`}>
              <span className="lc-end" aria-hidden="true">
                Your thinking <b className="num">
                  <NumberFlow value={result.you} suffix="%" />
                </b>
              </span>
              <span className="lc-end" aria-hidden="true">
                AI&rsquo;s work <b className="num">
                  <NumberFlow value={ai} suffix="%" />
                </b>
              </span>
              <div className="lc-track" aria-hidden="true" style={{ "--you": `${result.you}%` } as CSSProperties}>
                <span className="lc-you" />
                <span className="lc-ai" />
              </div>
            </div>
          </div>
          <div className="lc-lesson">
            <p className="lc-lesson-t">
              <span className="lc-lesson-m">
                Covered in lesson <span className="num">{info.n}</span> · <span className="num">{info.minutes}</span> min
              </span>
              <strong>{info.title}</strong>
            </p>
            <Link href={open ? `/lesson/${id}` : "/learn"} className="lc-start">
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
      </div>
    </section>
  );
}
