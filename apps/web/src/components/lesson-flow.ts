// Where a lesson's check-yourself questions sit between its idea cards (v6 reading view).
// This is presentation order only: the lesson content, the answer checking, the XP and the review
// schedule are untouched, and every question is still asked exactly once (plus its retries).
import type { Lesson } from "@neuronaut/core";

/**
 * For each lesson: the questions that can be answered from the first idea card alone, in the order
 * they are asked after it. Every other question follows the last card, in course order. A lesson
 * that is not listed reads all its cards first, then asks all its questions (the pre-v6 order).
 */
const AFTER_FIRST_CARD: Record<string, string[]> = {
  "f1-what-is-ai": ["q1", "q2"],
  "f2-learning-from-data": ["q1"],
  "f3-how-llms-work": ["q1"],
  "f4-limits": ["q1"],
  "t1-prompt-basics": ["q1", "q2", "q3"],
  "t2-iterate": ["q1"],
  "t3-verify": ["q5"],
  "t4-ai-as-tutor": ["q1"],
  "e1-integrity": ["q1", "q2"],
  "e2-citing-ai": ["q1"],
  "e3-bias": ["q1", "q2"],
  "e4-privacy-impact": ["q1"],
};

export type LessonStep =
  | { kind: "card"; index: number; card: Lesson["cards"][number] }
  | { kind: "question"; exercise: Lesson["exercises"][number] };

export function lessonSteps(lesson: Lesson): LessonStep[] {
  const early = (AFTER_FIRST_CARD[lesson.id] ?? []).flatMap((id) => lesson.exercises.find((e) => e.id === id) ?? []);
  const late = lesson.exercises.filter((e) => !early.includes(e));
  const [firstCard, ...rest] = lesson.cards;
  // With a single card there is nothing to sit between: card, then every question in course order.
  if (!firstCard || rest.length === 0) {
    return [...lesson.cards.map((card, index) => ({ kind: "card" as const, index, card })), ...lesson.exercises.map((exercise) => ({ kind: "question" as const, exercise }))];
  }
  return [
    { kind: "card", index: 0, card: firstCard },
    ...early.map((exercise) => ({ kind: "question" as const, exercise })),
    ...rest.map((card, i) => ({ kind: "card" as const, index: i + 1, card })),
    ...late.map((exercise) => ({ kind: "question" as const, exercise })),
  ];
}
