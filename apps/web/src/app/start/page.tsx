import type { Metadata } from "next";
import { first, pickQuestion, units } from "@/components/home-sky/content";
import { Onboarding } from "@/components/onboarding/onboarding";
import { WARMUP } from "@/components/onboarding/plan";
import "../start.css";

export const metadata: Metadata = {
  title: "Set up your path",
  description: "Two minutes with Pip: say what you want from the course, try three warm-up questions, pick a daily pace, and start lesson 1.1.",
};

/** The warm-up: one real multiple-choice question per unit, picked the same way as the home page's. */
const questions = WARMUP.map(({ lessonId, questionId }) => ({
  ...pickQuestion(lessonId, questionId),
  lessonId,
  questionId,
  unitN: units.find((u) => u.lessons.some((l) => l.id === lessonId))?.n ?? 1,
}));

const firstLesson = { id: first.id, n: units[0].lessons[0].n, title: first.title, minutes: first.minutes };

export default function StartPage() {
  return (
    <Onboarding questions={questions} first={firstLesson} />
  );
}
