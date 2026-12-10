"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { GOALS, useDailyGoal } from "../daily-goal";
import { countWord, lessonIndex, units } from "../home-sky/content";
import { Pip, type PipPose } from "../Pip";
import { TileIcon } from "./icons";
import { GOAL_OPTIONS, USAGE_OPTIONS, buildPlan, days, goalLabel, lessonName, pace } from "./plan";
import { useStartTarget } from "./start-cta";
import { ONBOARDING_KEY, cameFromHero, clearHeroEntry, useOnboarding, type GoalId, type UsageId, type WarmupAnswer } from "./store";
import { Warmup, type WarmupQuestion } from "./warmup-question";

/* Nine steps: 0 hello, 1 goal, 2 AI use, 3 "here's the plan" (reflects the goal back), 4-6 warm-up,
   7 daily pace, 8 your path. */
const TOTAL = 9;
const USAGE_STEP = 2;
const REFLECT_STEP = 3;
const FIRST_WARMUP = 4;
const GOAL_STEP = 7;
const PATH_STEP = 8;
/** The progress bar's three labelled parts. Each fills continuously across its own steps. */
const SEGMENTS = [
  { label: "About you", from: 0, to: REFLECT_STEP },
  { label: "Warm-up", from: FIRST_WARMUP, to: GOAL_STEP - 1 },
  { label: "Your plan", from: GOAL_STEP, to: PATH_STEP },
];

/* Runs while the HTML is parsed, before first paint: a visitor who has finished setup, or already
   has lesson progress, gets html[data-ob="done"], and start.css shows "You're all set" instead of
   step 1. No redirect, no flash, no layout shift. (Pattern: Next.js "preventing flash before
   hydration". The script is inert on the client, where this component already knows the answer.) */
const BEFORE_PAINT = `try{var o=JSON.parse(localStorage.getItem("${ONBOARDING_KEY}")||"{}"),p=JSON.parse(localStorage.getItem("neuronaut.progress.v1")||"{}");if(o.done||(p.lessons&&Object.keys(p.lessons).length))document.documentElement.setAttribute("data-ob","done")}catch(e){}`;

type FirstLesson = { id: string; n: string; title: string; minutes: number };

/**
 * /start. Two tracks in one flow: Pip as a tutor asks what you want and says what happens next
 * (steps 1-4, 8, 9) and a three-question warm-up plays like a lesson (steps 5-7). One step per
 * screen, one primary button. If the goal was just picked in the home hero, the flow opens on the
 * step after it (store.ts, cameFromHero).
 *
 * The server always draws step 1 and a hidden "You're all set" screen. An inline script in the
 * page sets html[data-ob="done"] before first paint for a returning visitor, and CSS shows the
 * right one, so nothing flashes or moves. After hydration this component draws only the one needed.
 */
export function Onboarding({ questions, first }: { questions: WarmupQuestion[]; first: FirstLesson }) {
  const ob = useOnboarding();
  const target = useStartTarget();
  // Arriving from the hero's goal question (a client-side navigation, so there is no server HTML to
  // match): the goal is saved, open on the next step.
  const [step, setStep] = useState(() => (cameFromHero() ? USAGE_STEP : 0));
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
          questions={questions}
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
  questions,
  first,
  step,
  setStep,
  onBegin,
  focusFirst,
}: {
  questions: WarmupQuestion[];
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

  const warmIx = step - FIRST_WARMUP;
  const q = warmIx >= 0 && warmIx < questions.length ? questions[warmIx] : null;
  const savedFor = (w: WarmupQuestion) => state.warmup.find((a) => a.lessonId === w.lessonId && a.questionId === w.questionId);
  const lessonHref = `/lesson/${first.id}`;

  const valid = step === 1 ? state.goal !== null : step === 2 ? state.usage !== null : q ? Boolean(savedFor(q)) : true;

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

  const onAnswer = useCallback(
    (w: WarmupQuestion, pick: number, correct: boolean) => {
      const rest = state.warmup.filter((a) => !(a.lessonId === w.lessonId && a.questionId === w.questionId));
      const next: WarmupAnswer[] = [...rest, { lessonId: w.lessonId, questionId: w.questionId, pick, correct }];
      const order = questions.map((x) => `${x.lessonId}:${x.questionId}`);
      next.sort((a, b) => order.indexOf(`${a.lessonId}:${a.questionId}`) - order.indexOf(`${b.lessonId}:${b.questionId}`));
      update({ warmup: next });
    },
    [state.warmup, questions, update],
  );

  const hintId = `${hid}-hint`;
  const plan = buildPlan(state);
  let pose: PipPose = "think";
  /** What Pip says under the heading, in the first person. */
  let say: ReactNode = null;
  let heading: ReactNode;
  let body: ReactNode = null;
  let cta = "Continue";
  let hint: string | null = null;

  if (step === 0) {
    pose = "wave";
    heading = "Two minutes, then lesson one.";
    say = "Hi, I’m Pip. I’m the tutor here.";
    cta = "Let’s set up";
    body = (
      <div className="ob-prose">
        <p>
          Students already use AI, and most were never taught how it works, when it&rsquo;s wrong, or where help ends and
          cheating starts. This course is {countWord(units.reduce((n, u) => n + u.lessons.length, 0))} short lessons on
          exactly that.
        </p>
        <p>
          First I&rsquo;ll ask two things about you, then three warm-up questions, then you pick a pace. About two minutes. I
          use your answers to mark the lessons that matter most for you.
        </p>
        <p className="ob-private">Nothing you answer here leaves this browser. No account, no email.</p>
      </div>
    );
  } else if (step === 1) {
    heading = "What brings you here?";
    say = "There’s no wrong answer. I use it to pick your lessons.";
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
  } else if (step === USAGE_STEP) {
    heading = "How much do you use AI tools now?";
    say = "Be honest. I won’t tell.";
    hint = valid ? null : "Pick one to continue.";
    body = (
      <Choices<UsageId>
        name="usage"
        labelledBy={hid}
        options={USAGE_OPTIONS.map((o) => ({ ...o, icon: o.id }))}
        value={state.usage}
        onChange={(usage) => update({ usage })}
      />
    );
  } else if (step === REFLECT_STEP) {
    pose = "point";
    heading = REFLECT[state.goal ?? "curious"];
    say = "Here’s how I’ll get you there.";
    cta = "Start the warm-up";
    body = <Reflect usage={state.usage} focus={plan?.focus ?? units[0]} tagged={plan?.tagged ?? []} count={questions.length} />;
  } else if (q) {
    const saved = savedFor(q);
    pose = saved ? (saved.correct ? "happy" : "point") : "think";
    say =
      warmIx === 0
        ? `Warm-up, question 1 of ${questions.length}. A guess is fine: I’m not scoring this.`
        : warmIx === questions.length - 1
          ? `Last one, from Unit ${q.unitN}. Then you pick a pace.`
          : `Question ${warmIx + 1} of ${questions.length}. This one is from Unit ${q.unitN}.`;
    heading = q.prompt;
    cta = warmIx === questions.length - 1 ? "Finish warm-up" : "Next question";
    hint = valid ? null : "Answer to continue.";
    body = (
      <Warmup
        key={q.lessonId + q.questionId}
        q={q}
        saved={saved ? saved.pick : null}
        onAnswer={(pick, correct) => onAnswer(q, pick, correct)}
      />
    );
  } else if (step === GOAL_STEP) {
    heading = "How much time a day?";
    say = "Small is fine. Small gets done.";
    cta = "See my path";
    body = (
      <>
        <Choices<string>
          name="daily-goal"
          labelledBy={hid}
          options={GOALS.map((g, i) => ({
            id: String(g.xp),
            label: g.label,
            detail: `About ${g.minutes} minutes a day · ${g.xp} XP`,
            icon: `pace${i + 1}`,
          }))}
          value={String(goalXp)}
          onChange={(v) => setGoalXp(Number(v))}
        />
        <p className="ob-aside">This is the same daily goal shown on the course page. You can change it there any time.</p>
      </>
    );
  } else {
    pose = "cheer";
    heading = "Your path";
    say = "Here’s what I marked for you, and why.";
    body = <Path first={first} goalXp={goalXp} questions={questions} />;
  }

  const seg = SEGMENTS.find((x) => step >= x.from && step <= x.to) ?? SEGMENTS[0];
  const stepText = `Step ${step + 1} of ${TOTAL}`;
  const h1 = (
    <h1 id={hid} ref={headingRef} tabIndex={-1} className={`ob-h${q ? " ob-h-q" : ""}`}>
      {heading}
    </h1>
  );

  return (
    <form className="ob-first ob-flow" onSubmit={onSubmit} onKeyDown={onKeyDown} noValidate>
      <div className="ob-wrap ob-top">
        <div
          className="ob-prog"
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={1}
          aria-valuemax={TOTAL}
          aria-valuenow={step + 1}
          aria-valuetext={`${stepText}: ${seg.label}`}
        >
          {SEGMENTS.map((x) => {
            const fill = Math.min(1, Math.max(0, (step - x.from + 1) / (x.to - x.from + 1)));
            return (
              <span key={x.label} className="ob-seg" style={{ flexGrow: x.to - x.from + 1 }} data-state={x === seg ? "now" : fill === 1 ? "done" : "todo"}>
                <span className="ob-seg-track">
                  <span style={{ transform: `scaleX(${fill})` }} />
                </span>
                <span className="ob-seg-label">{x.label}</span>
              </span>
            );
          })}
        </div>
        {/* Read out when the step changes; the bar above shows the same thing. */}
        <p className="visually-hidden" aria-live="polite" aria-atomic="true">
          {stepText}
          {q ? `, warm-up question ${warmIx + 1} of ${questions.length}` : `, ${seg.label}`}
        </p>
      </div>

      <div className="ob-wrap ob-body" key={step} data-step={step}>
        <div className="ob-tutor">
          <span className="v5-pip ob-pip">
            <Pip size={76} pose={pose} />
          </span>
          <div className="v5-bubble ob-bubble">
            {q ? null : h1}
            {say ? <p className="ob-say">{say}</p> : null}
          </div>
        </div>
        {q ? <div className="ob-qcard">{h1}{body}</div> : body}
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

/** Step 4's heading: the chosen goal, said back. */
const REFLECT: Record<GoalId, string> = {
  how: "You want to understand how AI works.",
  school: "You want to use AI well for school.",
  line: "You want to know where the line is.",
  curious: "You’re here to look around.",
};

/** Step 4: what happens between here and lesson one, built from the two answers so far. */
function Reflect({ usage, focus, tagged, count }: { usage: UsageId | null; focus: (typeof units)[number]; tagged: string[]; count: number }) {
  const names = tagged.map((id) => lessonName(id)).filter(Boolean);
  const usageLine =
    usage === "never"
      ? "You said you haven’t really tried AI tools. Nothing here assumes you have."
      : usage === "daily"
        ? "You said you use AI most days, so I’ll point out where confident answers go wrong."
        : usage === "sometimes"
          ? "You said you use AI now and then, so most of the examples will look familiar."
          : null;
  return (
    <ol className="ob-steps">
      <li>
        <TileIcon name="quiz" />
        <p>
          <strong>{countWord(count).replace(/^./, (c) => c.toUpperCase())} warm-up questions, right now.</strong> One from each unit. I don&rsquo;t
          score them. What you miss tells me which lessons to mark.
        </p>
      </li>
      <li>
        <TileIcon name="how" />
        <p>
          <strong>
            Your goal points at Unit {focus.n}, {focus.title}.
          </strong>{" "}
          {names.length ? <>The lessons that matter most for it: {names.join(", ")}.</> : null} {usageLine}
        </p>
      </li>
      <li>
        <TileIcon name="pace2" />
        <p>
          <strong>Then you pick a pace</strong> and I show you the path. Lessons still open in order, starting with 1.1.
        </p>
      </li>
    </ol>
  );
}

/* ------------------------------------------------------------------ */

/** Answer tiles over native radios: an icon, a short label, a line of detail. Arrows move and choose; the whole tile is the target. */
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

/** Step 9: Pip explains the plan, then lists every lesson marked for this learner with the reason for each: their goal, and the warm-up question they missed. */
function Path({ first, goalXp, questions }: { first: FirstLesson; goalXp: number; questions: WarmupQuestion[] }) {
  const { state } = useOnboarding();
  const plan = buildPlan(state);
  const minutes = GOALS.find((g) => g.xp === goalXp)?.minutes ?? 5;
  const p = pace(minutes);
  const focus = plan?.focus ?? units[0];
  const verify = lessonName("t3-verify");
  const recs = units.flatMap((u) => u.lessons).filter((l) => plan?.tagged.includes(l.id) || plan?.missed.includes(l.id));

  const why =
    plan?.goal === "how" ? (
      <>You want to know how AI works. That&rsquo;s Unit {focus.n}, {focus.title}, and it comes first anyway, so your focus starts today.</>
    ) : plan?.goal === "school" ? (
      <>
        You want to use AI well for school, so your focus is Unit {focus.n}, {focus.title}. Unit 1 comes first: the habits in
        Unit {focus.n} make more sense once you know what a chatbot is doing.
      </>
    ) : plan?.goal === "line" ? (
      <>
        You want to know where the line is, so your focus is Unit {focus.n}, {focus.title}. The first two units are short,
        and the line is easier to see once you know what the tool does.
      </>
    ) : plan?.missed.length ? (
      <>
        You&rsquo;re here to look around, so I picked one lesson from each unit. Your warm-up says Unit {focus.n}, {focus.title},
        is the one to slow down on.
      </>
    ) : (
      <>You&rsquo;re here to look around, so I picked one lesson from each unit and you start at the start.</>
    );

  const warm = !plan?.asked ? null : plan.right === plan.asked ? (
    <>
      Warm-up: {plan.right} of {plan.asked}. You know some of this already, so the early lessons should go quickly.
    </>
  ) : (
    <>
      Warm-up: {plan.right} of {plan.asked}, which is what a warm-up is for. I marked {plan.missed.length === 1 ? "the lesson" : "the lessons"} that{" "}
      {plan.missed.length === 1 ? "covers" : "cover"} what you missed.
    </>
  );

  const usage =
    state.usage === "never"
      ? "You haven't used AI tools much, and nothing here assumes you have."
      : state.usage === "daily" && verify
        ? `You use AI most days, so take ${verify} slowly: it's about catching answers that sound sure and are wrong.`
        : state.usage === "sometimes"
          ? "You use AI now and then, so most of the examples will look familiar."
          : null;

  return (
    <>
      <div className="ob-prose">
        <p>{why}</p>
        {warm || usage ? (
          <p>
            {warm}
            {warm && usage ? " " : null}
            {usage}
          </p>
        ) : null}
        <p>
          At about <span className="num">{minutes}</span> minutes a day, Unit 1 takes about <span className="num">{days(p.unit1Days)}</span> and
          the whole course about <span className="num">{days(p.courseDays)}</span>. Lessons still open in order, one after the
          other. I only marked the ones that matter most for you.
        </p>
      </div>

      <h2 className="ob-recs-h">{recs.length ? "Lessons I marked for you" : "Your three units"}</h2>
      {recs.length ? (
        <ol className="ob-recs">
          {recs.map((l) => {
            const missedQ = questions.find((x) => x.lessonId === l.id && plan?.missed.includes(l.id));
            return (
              <li key={l.id} className="ob-rec">
                <span className="ob-rec-n num">{l.n}</span>
                <div className="ob-rec-main">
                  <p className="ob-rec-t">
                    {l.title}{" "}
                    <span className="ob-rec-min">
                      <span className="num">{l.minutes}</span> min
                    </span>
                  </p>
                  <ul className="ob-rec-why">
                    {plan?.tagged.includes(l.id) ? (
                      <li data-why="goal">
                        <strong>Your goal.</strong> You said you want to {goalLabel(plan.goal)}.
                      </li>
                    ) : null}
                    {missedQ ? (
                      <li data-why="missed">
                        <strong>Your warm-up.</strong> You missed &ldquo;{missedQ.prompt}&rdquo; This lesson covers it.
                      </li>
                    ) : null}
                  </ul>
                </div>
              </li>
            );
          })}
        </ol>
      ) : null}
      <ul className="ob-units" aria-label="The three units">
        {units.map((u) => (
          <li key={u.id} data-focus={u.id === focus.id || undefined}>
            <span className="ob-units-n">Unit {u.n}</span>
            <span className="ob-units-t">{u.title}</span>
            <span className="ob-units-m num">
              {u.lessons.length} lessons · {u.minutes} min
            </span>
            {u.id === focus.id ? <span className="ob-units-f">Your focus</span> : null}
          </li>
        ))}
      </ul>
      <p className="ob-aside">
        You start with <span className="num">{first.n}</span> {first.title}, about <span className="num">{first.minutes}</span> minutes.{" "}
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
      <div className="ob-wrap ob-body">
        <div className="ob-tutor">
          <span className="v5-pip ob-pip">
            <Pip size={76} pose="happy" />
          </span>
          <div className="v5-bubble ob-bubble">
            <h1 id="ob-set-h" className="ob-h">
              You&rsquo;re all set
            </h1>
            <p className="ob-say">Welcome back. I kept your place.</p>
          </div>
        </div>
        <div className="ob-prose ob-set-copy">
          <p>{where}</p>
          <p>
            {label
              ? `Your goal: ${label}. Redo setup to change it or to try the warm-up again.`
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
