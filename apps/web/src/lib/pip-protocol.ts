/**
 * What the browser and /api/tutor agree on. No server or browser code here, so both sides (and the
 * tests) can import it.
 */

export const PIP_MODES = ["explain", "hint", "teach"] as const;
/** The three chat modes. "Quiz me" is its own request (/api/tutor/quiz), not a chat mode. */
export type PipMode = (typeof PIP_MODES)[number];

export const LIMITS = {
  question: 1000,
  /** One earlier message. */
  turn: 4000,
  turns: 12,
  /** All earlier messages together, in characters. */
  history: 16_000,
  /** The whole request, in characters. */
  body: 40_000,
} as const;

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface LessonRef {
  id: string;
  title: string;
}

/**
 * The answer arrives as one JSON object per line. A complete answer always ends with "done"; if the
 * lines stop without it, or an "error" arrives, the answer was cut off.
 */
export type PipEvent =
  | { type: "lessons"; lessons: LessonRef[] }
  | { type: "text"; text: string }
  | { type: "done"; followUps: string[]; /** True when the answer hit its length limit. */ long?: boolean }
  | { type: "error"; message: string };

export interface PipQuiz {
  lessonId: string;
  lesson: string;
  question: string;
  options: string[];
  /** Index of the one correct option. */
  answer: number;
  explanation: string;
}

/** Earlier messages must start with the student, take turns, and end with Pip. */
export function validHistory(history: readonly ChatTurn[]): boolean {
  if (history.length % 2 !== 0) return false;
  let size = 0;
  for (const [i, t] of history.entries()) {
    if (t.role !== (i % 2 === 0 ? "user" : "assistant") || !t.content.trim()) return false;
    size += t.content.length;
  }
  return size <= LIMITS.history;
}

/** The most recent question-and-answer pairs that fit the limits, oldest dropped first. */
export function fitHistory(history: readonly ChatTurn[]): ChatTurn[] {
  const out: ChatTurn[] = [];
  let size = 0;
  for (let i = history.length - 2; i >= 0 && out.length < LIMITS.turns; i -= 2) {
    const pair = history.slice(i, i + 2).map((t) => ({ role: t.role, content: t.content.slice(0, LIMITS.turn) }));
    size += pair[0].content.length + pair[1].content.length;
    if (size > LIMITS.history) break;
    out.unshift(...pair);
  }
  return validHistory(out) ? out : [];
}

/** Turns a stream of text pieces into events, one per complete line. */
export class EventReader {
  private rest = "";
  push(text: string): PipEvent[] {
    const lines = (this.rest + text).split("\n");
    this.rest = lines.pop() ?? "";
    return lines.filter((l) => l.trim()).map((l) => JSON.parse(l) as PipEvent);
  }
}
