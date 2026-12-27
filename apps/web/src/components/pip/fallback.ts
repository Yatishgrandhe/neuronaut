import type { PipQuiz } from "@/lib/pip-protocol";
import { loadCore } from "./core";

export interface LessonPassage {
  lessonId: string;
  lesson: string;
  title: string;
  text: string;
}

/** When the AI can't answer: the lesson cards that match best, found in this browser. */
export async function lessonPassages(question: string, earlier: string[], lessonId?: string, teach = false): Promise<LessonPassage[]> {
  const core = await loadCore();
  const card = (id: string, i: number): LessonPassage => {
    const l = core.getLesson(id)!;
    return { lessonId: l.id, lesson: l.title, title: l.cards[i].title, text: l.cards[i].body };
  };
  const chosen = teach && lessonId ? core.getLesson(lessonId) : undefined;
  if (chosen) return chosen.cards.map((_, i) => card(chosen.id, i));
  // A practice question can match too; show its lesson's best card instead, one per lesson.
  const best = new Map<string, number>();
  for (const p of core.searchForChat(question, earlier, { k: 10, boostLessonId: lessonId })) {
    const cards = core.getLesson(p.lessonId)!.cards;
    const i = p.kind === "idea" ? cards.findIndex((c) => p.text.startsWith(`${c.title}. `)) : -1;
    if (!best.has(p.lessonId) || (best.get(p.lessonId) === -1 && i >= 0)) best.set(p.lessonId, i);
  }
  return [...best].slice(0, 2).map(([id, i]) => card(id, Math.max(i, 0)));
}

/** When the AI can't write a question: one of the lesson's own multiple-choice questions. */
export async function lessonQuiz(lessonId: string, asked: readonly string[]): Promise<PipQuiz | null> {
  const core = await loadCore();
  const lesson = core.getLesson(lessonId);
  const choices = lesson?.exercises.filter((e) => e.kind === "choice") ?? [];
  if (!lesson || !choices.length) return null;
  const text = (c: (typeof choices)[number]) => (c.passage ? `${c.prompt}\n${c.passage}` : c.prompt);
  const e = choices.find((c) => !asked.includes(text(c).slice(0, 400))) ?? choices[asked.length % choices.length];
  return { lessonId: lesson.id, lesson: lesson.title, question: text(e), options: [...e.options], answer: e.answer, explanation: e.explain };
}
