// The personal path, worked out from the setup answers. Pure functions over the course data, so
// /start, /learn and /dashboard all say the same thing. Personalising is emphasis and copy only:
// it never changes which lessons are open (that stays with isLessonUnlocked in @neuronaut/core).
import { lessonIndex, units } from "../home-sky/content";
import type { GoalId, OnboardingState, UsageId } from "./store";

export const GOAL_OPTIONS: { id: GoalId; label: string; detail: string; short: string }[] = [
  { id: "how", label: "Understand how AI works", detail: "What a chatbot is actually doing when it answers.", short: "understand how AI works" },
  { id: "school", label: "Use AI well for school", detail: "Better prompts, checked facts, real studying.", short: "use AI well for school" },
  { id: "line", label: "Know where the line is", detail: "What counts as help and what counts as cheating.", short: "know where the line is" },
  { id: "curious", label: "Just curious", detail: "No plan. Show me what's here.", short: "look around" },
];

export const USAGE_OPTIONS: { id: UsageId; label: string; detail: string }[] = [
  { id: "never", label: "Never", detail: "I haven't really tried them." },
  { id: "sometimes", label: "Sometimes", detail: "A few times a month, when I'm stuck." },
  { id: "daily", label: "Most days", detail: "It's part of how I work." },
];

/** The warm-up: one real question from each unit (not lesson 1.1, which comes right after setup). */
export const WARMUP: { lessonId: string; questionId: string }[] = [
  { lessonId: "f3-how-llms-work", questionId: "q3" },
  { lessonId: "t1-prompt-basics", questionId: "q5" },
  { lessonId: "e1-integrity", questionId: "q4" },
];

/** Which unit a goal points at, and the lessons that matter most for it. */
const GOAL_PATH: Record<GoalId, { unit: string; lessons: string[] }> = {
  how: { unit: "foundations", lessons: ["f2-learning-from-data", "f3-how-llms-work", "f4-limits"] },
  school: { unit: "toolkit", lessons: ["t1-prompt-basics", "t3-verify", "t4-ai-as-tutor"] },
  line: { unit: "ethics", lessons: ["t4-ai-as-tutor", "e1-integrity", "e2-citing-ai"] },
  curious: { unit: "foundations", lessons: ["f1-what-is-ai", "t3-verify", "e4-privacy-impact"] },
};

const unitOf = (lessonId: string) => units.find((u) => u.lessons.some((l) => l.id === lessonId));
const known = (ids: string[]) => ids.filter((id) => lessonIndex[id]);

export const goalLabel = (goal: GoalId | null) => GOAL_OPTIONS.find((g) => g.id === goal)?.short ?? null;

export type Plan = {
  goal: GoalId;
  /** The unit to lean on. Every unit is still taken in order. */
  focus: (typeof units)[number];
  /** Lessons tagged "for your goal", in course order. */
  tagged: string[];
  /** Lessons whose warm-up question was missed, in course order. */
  missed: string[];
  right: number;
  asked: number;
};

/** Null until a goal has been picked. */
export function buildPlan(state: Pick<OnboardingState, "goal" | "warmup">): Plan | null {
  if (!state.goal) return null;
  const path = GOAL_PATH[state.goal];
  const order = units.flatMap((u) => u.lessons.map((l) => l.id));
  const inOrder = (ids: string[]) => [...new Set(ids)].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const missed = inOrder(known(state.warmup.filter((w) => !w.correct).map((w) => w.lessonId)));
  // "Just curious" has no unit of its own: lean on the first unit the warm-up showed a gap in.
  const focusId = state.goal === "curious" && missed.length ? (unitOf(missed[0])?.id ?? path.unit) : path.unit;
  const focus = units.find((u) => u.id === focusId) ?? units[0];
  return {
    goal: state.goal,
    focus,
    tagged: inOrder(known(path.lessons)),
    missed,
    right: state.warmup.filter((w) => w.correct).length,
    asked: state.warmup.length,
  };
}

/** "about N minutes a day, so Unit 1 takes ~X days": whole days, rounded up. */
export function pace(minutesPerDay: number) {
  const per = Math.max(1, minutesPerDay);
  const total = units.reduce((n, u) => n + u.minutes, 0);
  return { unit1Days: Math.ceil(units[0].minutes / per), courseDays: Math.ceil(total / per) };
}

export const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;
/** "2.3 The verification lab" */
export const lessonName = (id: string) => (lessonIndex[id] ? `${lessonIndex[id].n} ${lessonIndex[id].title}` : "");
