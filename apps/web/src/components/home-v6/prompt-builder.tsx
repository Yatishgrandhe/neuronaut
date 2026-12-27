"use client";

import Link from "next/link";
import { useState } from "react";
import { lessonIndex } from "../home-sky/content";

/** Lesson 2.1's own pattern and its own example, in the lesson's order. The task is always there. */
const PARTS = [
  { id: "role", name: "Role", hint: "Who should it act as?", text: "Act as a chemistry tutor.", missing: "It doesn’t know who to be, so it picks its own tone and level. Add a role." },
  { id: "context", name: "Context", hint: "What should it know about you?", text: "I’m in 10th grade, studying for a quiz on bonds.", missing: "It doesn’t know your grade or your topic, so it has to guess. Add context." },
  { id: "task", name: "Task", hint: "What do you want?", text: "Quiz me with 5 questions.", missing: "" },
  { id: "format", name: "Format", hint: "How should it answer?", text: "One at a time, and wait for my answer.", missing: "It may give you every question and answer at once. Add a format." },
] as const;
type PartId = (typeof PARTS)[number]["id"];

const LESSON = "t1-prompt-basics";
const COUNT = ["No parts", "One part", "Two parts", "Three parts", "All four parts"];

/** The home page's piece of Unit 2: switch the parts of a prompt on and read what each one adds. No model is called. */
export function PromptBuilder() {
  const [on, setOn] = useState<ReadonlySet<PartId>>(new Set(["task"]));
  const [touched, setTouched] = useState(false);
  const info = lessonIndex[LESSON];
  const [up, setUp] = useState(true);
  const gap = PARTS.find((p) => !on.has(p.id));
  const flip = (id: PartId) => {
    setTouched(true);
    setUp(!on.has(id));
    setOn((s) => {
      const n = new Set(s);
      if (!n.delete(id)) n.add(id);
      return n;
    });
  };
  return (
    <section id="home-prompt" className="h6-sec pc" aria-labelledby="pb-h">
      <div className="w6 pc-grid">
        <div className="pc-ask">
          <h2 id="pb-h" className="h6-h2">
            Build a prompt that works
          </h2>
          <p className="t6-lead">A strong prompt has four parts. Switch them on and watch it get clearer.</p>
          <div className="pb-parts" role="group" aria-label="Parts of the prompt">
            {PARTS.map((p) =>
              p.id === "task" ? (
                <p key={p.id} className="pb-part" data-on="">
                  <Tick />
                  <span>
                    <b>{p.name}</b> {p.hint} <i>Always in.</i>
                  </span>
                </p>
              ) : (
                <button key={p.id} type="button" className="pb-part" data-on={on.has(p.id) ? "" : undefined} aria-pressed={on.has(p.id)} onClick={() => flip(p.id)}>
                  <Tick />
                  <span>
                    <b>{p.name}</b> {p.hint}
                  </span>
                </button>
              ),
            )}
          </div>
        </div>
        <section className="lc-card" aria-label="Your prompt so far">
          <div className="lc-verdict" aria-live={touched ? "polite" : "off"} aria-atomic="true">
            <p className="lc-status pb-count">
              <span key={on.size} data-roll={touched ? (up ? "up" : "down") : undefined}>
                {COUNT[on.size]}
              </span>
            </p>
            <span className="pb-meter" aria-hidden="true">
              {PARTS.map((p, i) => (
                <i key={p.id} data-on={i < on.size ? "" : undefined} />
              ))}
            </span>
            {/* Each part has its own line, in the lesson's order, so its words land where they belong. */}
            <p className="pb-text">
              {PARTS.map((p) =>
                on.has(p.id) ? (
                  <span key={p.id} className="pb-line">
                    <span data-new={touched && p.id !== "task" ? "" : undefined}>{p.text}</span>{" "}
                  </span>
                ) : (
                  <span key={`${p.id}-gap`} className="pb-line pb-gap" aria-hidden="true">
                    {p.name}
                  </span>
                ),
              )}
            </p>
            <p className="lc-why pb-why">{gap ? gap.missing : "It knows who to be, who you are, what to do and how to answer. You still do the thinking."}</p>
          </div>
          <div className="lc-lesson">
            <p className="lc-lesson-t">
              <span className="lc-lesson-m">
                Covered in lesson <span className="num">{info.n}</span> · <span className="num">{info.minutes}</span> min
              </span>
              <strong>{info.title}</strong>
            </p>
            <Link href={`/lesson/${LESSON}`} className="lc-start">
              <span>
                Open <span className="visually-hidden">lesson </span>
                <span className="num">{info.n}</span>
              </span>
            </Link>
          </div>
        </section>
      </div>
    </section>
  );
}

function Tick() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 12.5l4 4 8-9" pathLength={1} />
    </svg>
  );
}
