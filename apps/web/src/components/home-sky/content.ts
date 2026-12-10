// Home page content, built from the course in @neuronaut/core.
import { allLessons, modules } from "@neuronaut/core";

export const first = allLessons[0];
export const firstLessonHref = `/lesson/${first.id}`;
/** Lesson 1's opening idea card, shown in the "How it works" screen. */
export const firstCard = first.cards[0];

const lengths = allLessons.map((l) => l.minutes);
const minMin = Math.min(...lengths);
const maxMin = Math.max(...lengths);
/** "5–7-minute" when lessons vary in length, "5-minute" when they all match. */
export const lessonLength = minMin === maxMin ? `${minMin}-minute` : `${minMin}–${maxMin}-minute`;

export const units = modules.map((m, i) => ({
  n: i + 1,
  id: m.id,
  title: m.title,
  description: m.description,
  minutes: m.lessons.reduce((sum, l) => sum + l.minutes, 0),
  lessons: m.lessons.map((l, j) => ({ id: l.id, n: `${i + 1}.${j + 1}`, title: l.title, summary: l.summary, minutes: l.minutes })),
}));

/** "2.3" style number, title and minutes for every lesson, keyed by lesson id. */
export const lessonIndex: Record<string, { n: string; title: string; minutes: number }> = Object.fromEntries(
  units.flatMap((u) => u.lessons.map((l) => [l.id, { n: l.n, title: l.title, minutes: l.minutes }])),
);

const COUNT_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"];
/** Small counts as words ("twelve"), so copy stays true if the course changes size. */
export const countWord = (n: number) => COUNT_WORDS[n] ?? String(n);
/** "four to six minutes" (or "five minutes" when every lesson is the same length). */
export const lessonMinutesPhrase = minMin === maxMin ? `${countWord(minMin)} minutes` : `${countWord(minMin)} to ${countWord(maxMin)} minutes`;

/** A real multiple-choice question, with where it comes from, for the answer cards on the home page. */
export type SampleQuestion = {
  prompt: string;
  options: string[];
  answer: number;
  explain: string;
  /** "1.1" style lesson number and the lesson title. */
  lessonN: string;
  lessonTitle: string;
  href: string;
  /** Position of the question in its lesson ("Question 1 of 5"). */
  index: number;
  total: number;
};

export function pickQuestion(lessonId: string, questionId: string): SampleQuestion {
  const mi = modules.findIndex((m) => m.lessons.some((l) => l.id === lessonId));
  const mod = modules[mi];
  const li = mod ? mod.lessons.findIndex((l) => l.id === lessonId) : -1;
  const lesson = mod?.lessons[li];
  const qi = lesson ? lesson.exercises.findIndex((e) => e.id === questionId) : -1;
  const ex = lesson?.exercises[qi];
  if (!lesson || !ex || ex.kind !== "choice") throw new Error(`Home sample question ${lessonId}/${questionId} is missing or not multiple choice`);
  return {
    prompt: ex.prompt,
    options: ex.options,
    answer: ex.answer,
    explain: ex.explain,
    lessonN: `${mi + 1}.${li + 1}`,
    lessonTitle: lesson.title,
    href: `/lesson/${lesson.id}`,
    index: qi + 1,
    total: lesson.exercises.length,
  };
}

/** Hero card: the first question of lesson 1 (a fact question, so "right" and "not quite" are fair words). */
export const heroQuestion = pickQuestion(first.id, "q1");
/** Lower "Try a question" section: a different unit, so the page doesn't ask the same thing twice. */
export const tryQuestion = pickQuestion("e1-integrity", "q1");

/** Course size for the hero eyebrow, counted from the course so it can't drift. */
export const courseStats = { units: modules.length, lessons: allLessons.length };

export const steps = [
  { title: "Read one idea", body: "Each lesson opens with a short card or two. One idea at a time." },
  { title: "Answer a question", body: "Check your answer. Miss it and you see why, then it comes back at the end." },
  { title: "Keep it", body: "Questions you got wrong return on the day you're about to forget them." },
];

export const faq = [
  {
    q: "Is using this cheating?",
    a: "No. Neuronaut teaches you about AI; it doesn't do your schoolwork. Pip gives hints and explanations, not answers to graded work.",
  },
  {
    q: "What does Pip see?",
    a: "Only what you type into Ask Pip and the lesson passages that match. Your lessons and progress never leave your device.",
  },
  {
    q: "Can my teacher use it in class?",
    a: `Yes. It's free, needs no accounts, and each of the ${allLessons.length} lessons fits in about five minutes.`,
  },
];
