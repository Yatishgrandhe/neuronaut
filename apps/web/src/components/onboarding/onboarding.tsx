"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { GOALS, useDailyGoal } from "../daily-goal";
import { hasArt, type ArtKey } from "@neuronaut/core";
import { lessonIndex, units } from "../home-sky/content";
import { LessonArt } from "../lesson-art";
import { ArtCredit } from "../path-bits";
import { Pip, type PipPose } from "../Pip";
import { TileIcon } from "./icons";
import { GOAL_OPTIONS, buildPlan, days, goalLabel, pace } from "./plan";
import { useStartTarget } from "./start-cta";
import { ONBOARDING_KEY, cameFromHero, clearHeroEntry, useOnboarding, type GoalId } from "./store";

/* Three steps: 0 your goal, 1 daily pace, 2 your plan. */
const TOTAL = 3;
const PACE_STEP = 1;
const PATH_STEP = 2;
const STEP_LABELS = ["Your goal", "Your pace", "Your plan"];

/* Runs while the HTML is parsed, before first paint: a visitor who has finished setup, or already
   has lesson progress, gets html[data-ob="done"], and start.css shows "You're all set" instead of
   step 1. No redirect, no flash, no layout shift. (Pattern: Next.js "preventing flash before
   hydration". The script is inert on the client, where this component already knows the answer.) */
const BEFORE_PAINT = `try{var o=JSON.parse(localStorage.getItem("${ONBOARDING_KEY}")||"{}"),p=JSON.parse(localStorage.getItem("neuronaut.progress.v1")||"{}");if(o.done||(p.lessons&&Object.keys(p.lessons).length))document.documentElement.setAttribute("data-ob","done")}catch(e){}`;

type FirstLesson = { id: string; n: string; title: string; minutes: number };

/**
 * /start. Three steps: your goal, your daily pace, your plan. One step per screen, one primary button. If the goal was just picked in the home hero, the flow opens on the
 * step after it (store.ts, cameFromHero).
 *
 * The server always draws step 1 and a hidden "You're all set" screen. An inline script in the
 * page sets html[data-ob="done"] before first paint for a returning visitor, and CSS shows the
 * right one, so nothing flashes or moves. After hydration this component draws only the one needed.
 */
export function Onboarding({ first }: { first: FirstLesson }) {
  const ob = useOnboarding();
  const target = useStartTarget();
  // Arriving from the hero's goal question (a client-side navigation, so there is no server HTML to
  // match): the goal is saved, open on the next step.
  const [step, setStep] = useState(() => (cameFromHero() ? PACE_STEP : 0));
  /** True once this visit has started (or restarted) the flow, so finishing it doesn't swap screens. */
  const [active, setActive] = useState(() => cameFromHero());
  useEffect(() => clearHeroEntry(), []);
  const ready = ob.ready && target.ready;
  const allSet = ready && !active && (ob.state.done || target.started);

  return (
    <div className="ob v5" data-pre={ready ? undefined : ""}>
      <script
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: BEFORE_PAINT }}
      />
      {!ready || !allSet ? (
        <Flow
          first={first}
          step={step}
          setStep={setStep}
          onBegin={() => setActive(true)}
          focusFirst={active}
        />
      ) : null}
      {!ready || allSet ? (
        <AllSet
          first={first}
          onRedo={() => {
            ob.update({ warmup: [] });
            setStep(0);
            setActive(true);
          }}
        />
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Flow({
  first,
  step,
  setStep,
  onBegin,
  focusFirst,
}: {
  first: FirstLesson;
  step: number;
  setStep: (n: number) => void;
  onBegin: () => void;
  /** "Redo setup" swapped this in: put focus on the first heading. */
  focusFirst: boolean;
}) {
  const router = useRouter();
  const { state, update, finish } = useOnboarding();
  const [goalXp, setGoalXp] = useDailyGoal();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hid = useId();
  const moved = useRef(focusFirst);

  const lessonHref = `/lesson/${first.id}`;

  const valid = step === 0 ? state.goal !== null : true;

  // A new step: back to the top, and focus goes to its heading (which a screen reader then reads).
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const go = (to: number) => {
    moved.current = true;
    setStep(to);
  };
  const advance = () => {
    if (!valid) return;
    if (step === 0) onBegin();
    if (step === PATH_STEP) {
      finish();
      router.push(lessonHref);
      return;
    }
    if (step + 1 === PATH_STEP) finish();
    go(step + 1);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    advance();
  };
  // Enter moves on from anywhere in the step except a control that has its own Enter (a link, a
  // button, an unanswered option). An answered option is inert, so Enter on it moves on too.
  const onKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== "Enter" || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target as HTMLElement;
    if (t.closest("a")) return;
    const btn = t.closest("button");
    if (btn && btn.getAttribute("aria-disabled") !== "true") return;
    if (btn && btn.type === "submit") return;
    e.preventDefault();
    advance();
  };

  const hintId = `${hid}-hint`;
  let pose: PipPose = "think";
  /** What Pip says under the heading, in the first person. */
  let say: ReactNode = null;
  let heading: ReactNode;
  let body: ReactNode = null;
  let cta = "Continue";
  let hint: string | null = null;

  if (step === 0) {
    pose = "wave";
    heading = "What brings you here?";
    say = "Two quick questions, then lesson one. Nothing you pick leaves this browser.";
    hint = valid ? null : "Pick one to continue.";
    body = (
      <Choices<GoalId>
        name="goal"
        labelledBy={hid}
        options={GOAL_OPTIONS.map((o) => ({ ...o, icon: o.id }))}
        value={state.goal}
        onChange={(goal) => update({ goal })}
      />
    );
  } else if (step === PACE_STEP) {
    heading = "How much time a day?";
    say = "Small is fine. You can change it later on the course page.";
    cta = "See my plan";
    body = (
      <Choices<string>
        name="daily-goal"
        labelledBy={hid}
        options={GOALS.map((g, i) => ({
          id: String(g.xp),
          label: g.label,
          detail: `About ${g.minutes} minutes a day`,
          icon: `pace${i + 1}`,
        }))}
        value={String(goalXp)}
        onChange={(v) => setGoalXp(Number(v))}
      />
    );
  } else {
    pose = "cheer";
    heading = "Your plan";
    say = "Lessons open in order. I marked the ones that matter most for you.";
    body = <Path first={first} goalXp={goalXp} />;
  }

  const seg = { label: STEP_LABELS[step] ?? STEP_LABELS[0] };
  const stepText = `Step ${step + 1} of ${TOTAL}`;
  const h1 = (
    <h1 id={hid} ref={headingRef} tabIndex={-1} className="ob-h">
      {heading}
    </h1>
  );

  return (
    <form className="ob-first ob-flow" onSubmit={onSubmit} onKeyDown={onKeyDown} noValidate>
      <Stage step={step} />
      <div className="ob-wrap ob-top">
        <div className="ob-prog-row" aria-hidden="true">
          <span className="ob-prog-step">{stepText}</span>
          <span className="ob-prog-seg">{seg.label}</span>
        </div>
        <div
          className="ob-prog"
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={1}
          aria-valuemax={TOTAL}
          aria-valuenow={step + 1}
          aria-valuetext={`${stepText}: ${seg.label}`}
        >
          <span style={{ transform: `scaleX(${(step + 1) / TOTAL})` }} />
        </div>
        {/* Read out when the step changes; the bar above shows the same thing. */}
        <p className="visually-hidden" aria-live="polite" aria-atomic="true">
          {stepText}
          {`, ${seg.label}`}
        </p>
      </div>

      <div className="ob-wrap ob-body" key={step} data-step={step}>
        <div className="ob-head">
          {h1}
          {say ? (
            <p className="ob-say">
              <span className="ob-say-pip" aria-hidden="true">
                <Pip size={30} pose={pose} />
              </span>
              <span>{say}</span>
            </p>
          ) : null}
        </div>
        {body}
      </div>

      <div className="ob-foot">
        <div className="ob-wrap ob-foot-row">
          {step > 0 ? (
            <button type="button" className="btn-secondary ob-back" onClick={() => go(step - 1)}>
              Back
            </button>
          ) : (
            <span />
          )}
          <p className="ob-hint" id={hintId}>
            {hint}
          </p>
          {step === PATH_STEP ? (
            <Link href={lessonHref} className="btn btn-primary btn-lg ob-cta" onClick={() => finish()}>
              <span>
                Start lesson {first.n} · <span className="num">{first.minutes}</span> min
              </span>
            </Link>
          ) : (
            <button type="submit" className="btn btn-primary btn-lg ob-cta" aria-disabled={!valid} aria-describedby={hint ? hintId : undefined}>
              {cta}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */

const STEP_ART: ArtKey[] = ["t4-ai-as-tutor", "t2-iterate"];

/**
 * Wide screens only: a midnight panel beside the questions, with a lesson's picture and the three
 * units. The unit your goal leans on lights up as you choose. The same facts are in the steps
 * themselves, so nothing is missing on a phone.
 */
function Stage({ step }: { step: number }) {
  const { state } = useOnboarding();
  const plan = buildPlan(state);
  const focus = plan && plan.goal !== "curious" ? plan.focus.id : null;
  const marked = plan?.tagged[0];
  const art = STEP_ART[step] ?? (marked && hasArt(marked) ? marked : "f1-what-is-ai");
  return (
    <aside className="ob-stage" aria-label="The course">
      <div className="ob-stage-art">
        <LessonArt name={art} sizes="(max-width: 1023px) 1px, 42vw" decorative />
        <ArtCredit />
      </div>
      <ol className="ob-stage-units">
        {units.map((u) => (
          <li key={u.id} data-focus={focus === u.id || undefined}>
            <span className="ob-stage-n">Unit {u.n}</span>
            <span className="ob-stage-t">{u.title}</span>
            <span className="ob-stage-m num">{focus === u.id ? "Your focus" : `${u.minutes} min`}</span>
          </li>
        ))}
      </ol>
    </aside>
  );
}

function Choices<T extends string>({
  name,
  labelledBy,
  options,
  value,
  onChange,
}: {
  name: string;
  labelledBy: string;
  options: { id: T; label: string; detail?: string; icon: string }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <div className="ob-choices" data-n={options.length} role="radiogroup" aria-labelledby={labelledBy}>
      {options.map((o) => (
        <label key={o.id} className="ob-choice" data-on={value === o.id || undefined}>
          <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} />
          <span className="ob-choice-icon">
            <TileIcon name={o.icon} />
          </span>
          <span className="ob-choice-text">
            <span className="ob-choice-label">{o.label}</span>
            {o.detail ? <span className="ob-choice-detail">{o.detail}</span> : null}
          </span>
          <svg className="ob-choice-check" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="12" cy="12" r="12" />
            <path d="M7 12.5l3.5 3.5L17 8.5" />
          </svg>
        </label>
      ))}
    </div>
  );
}

/** The last step: the plan in a sentence, then the lessons marked for this learner. */
function Path({ first, goalXp }: { first: FirstLesson; goalXp: number }) {
  const { state } = useOnboarding();
  const plan = buildPlan(state);
  const minutes = GOALS.find((g) => g.xp === goalXp)?.minutes ?? 5;
  const p = pace(minutes);
  const focus = plan?.focus ?? units[0];
  const recs = units.flatMap((u) => u.lessons).filter((l) => plan?.tagged.includes(l.id));

  return (
    <>
      <p className="ob-summary">
        {plan?.goal === "curious" ? "One lesson from each unit is marked. " : <>Your focus is Unit {focus.n}, {focus.title}. </>}
        At about <span className="num">{minutes}</span> minutes a day, the whole course takes about{" "}
        <span className="num">{days(p.courseDays)}</span>.
      </p>
      {recs.length ? (
        <ol className="ob-recs" aria-label="Lessons marked for you">
          {recs.map((l) => (
            <li key={l.id} className="ob-rec">
              <span className="ob-rec-art">{hasArt(l.id) ? <LessonArt name={l.id} sizes="112px" decorative /> : null}</span>
              <span className="ob-rec-t">
                <span className="num">{l.n}</span> {l.title}
              </span>
              <span className="ob-rec-min">
                <span className="num">{l.minutes}</span> min
              </span>
            </li>
          ))}
        </ol>
      ) : null}
      <p className="ob-aside">
        You start with <span className="num">{first.n}</span> {first.title}.{" "}
        <Link href="/learn" className="link ob-all">
          See the whole course
        </Link>
      </p>
    </>
  );
}

/** Returning visitor: setup is done (or lessons already are). One button on, one way back in. */
function AllSet({ first, onRedo }: { first: FirstLesson; onRedo: () => void }) {
  const { state } = useOnboarding();
  const t = useStartTarget();
  const label = goalLabel(state.goal);
  const next = t.next ? lessonIndex[t.next.id] : undefined;
  // Before hydration this is server HTML that a returning visitor can already see, and the server
  // doesn't know their place: say only what is true for everyone, then fill in the rest.
  const href = !t.ready ? "/learn" : t.finished ? "/review" : t.started && t.next ? `/lesson/${t.next.id}` : `/lesson/${first.id}`;
  const cta = !t.ready ? "Continue" : t.finished ? "Open Review" : t.started && next ? `Continue ${next.n}` : `Start lesson ${first.n}`;
  const where = !t.ready
    ? "Your place and your answers are saved in this browser."
    : t.finished
      ? "You've finished every lesson. Review keeps them from fading."
      : t.started && next
        ? `Next up is ${next.n} ${next.title}, about ${next.minutes} minutes.`
        : `Setup is done. Lesson ${first.n}, ${first.title}, takes about ${first.minutes} minutes.`;

  return (
    <section className="ob-set" aria-labelledby="ob-set-h">
      <Stage step={PATH_STEP} />
      <div className="ob-wrap ob-body">
        <div className="ob-head">
          <h1 id="ob-set-h" className="ob-h">
            You&rsquo;re all set
          </h1>
          <p className="ob-say">
            <span className="ob-say-pip" aria-hidden="true">
              <Pip size={30} pose="happy" />
            </span>
            <span>Welcome back. I kept your place.</span>
          </p>
        </div>
        <div className="ob-prose ob-set-copy">
          <p>{where}</p>
          <p>
            {label
              ? `Your goal: ${label}. Redo setup to change it.`
              : "Setup takes two minutes: it sets a goal and marks the lessons that matter most for it."}
          </p>
        </div>
        <div className="ob-set-actions">
          <Link href={href} className="btn btn-primary btn-lg ob-cta">
            {cta}
          </Link>
          <button type="button" className="btn-secondary" onClick={onRedo}>
            {!t.ready || label ? "Redo setup" : "Run setup"}
          </button>
          <Link href="/learn" className="btn-secondary">
            See the whole course
          </Link>
        </div>
      </div>
    </section>
  );
}
