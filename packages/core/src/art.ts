/**
 * Lesson artwork: cut-paper models, one per lesson, made with an image model running locally
 * (scripts/art). Files: apps/web/public/art/{id}-{width}.{avif,webp}, all 3:2.
 */
export const ART_WIDTHS = [480, 960, 1440] as const;

export interface Art {
  id: string;
  /** What is in the picture, for alt text. */
  alt: string;
}

const a = (id: string, alt: string): Art => ({ id, alt });

/** Keyed by lesson id, plus a few page pictures. */
export const art = {
  "f1-what-is-ai": a("f1-what-is-ai", "A paper toolbox with many different tools, one of them orange"),
  "f2-learning-from-data": a("f2-learning-from-data", "Paper leaves sorted into trays by shape"),
  "f3-how-llms-work": a("f3-how-llms-work", "A chain of small paper tiles with the next one, in orange, being added"),
  "f4-limits": a("f4-limits", "A paper bridge that stops halfway across a gap"),
  "t1-prompt-basics": a("t1-prompt-basics", "Four paper blocks that fit together into one shape"),
  "t2-iterate": a("t2-iterate", "A row of paper boats, each one better folded than the last"),
  "t3-verify": a("t3-verify", "A magnifying glass over stacked paper cards, one of them orange"),
  "t4-ai-as-tutor": a("t4-ai-as-tutor", "A paper ladder leaning on a wall, with an orange lantern lighting the next rung"),
  "e1-integrity": a("e1-integrity", "A paper balance scale, level, with an orange weight on one side"),
  "e2-citing-ai": a("e2-citing-ai", "Paper cards joined to one another by orange thread"),
  "e3-bias": a("e3-bias", "A paper sieve letting only one shape through"),
  "e4-privacy-impact": a("e4-privacy-impact", "A paper house with an orange keyhole"),
  review: a("review", "Paper cards going round on a carousel"),
  practice: a("practice", "Paper targets on stands, one with an orange centre"),
  ask: a("ask", "Two paper speech bubbles, one of them orange"),
} satisfies Record<string, Art>;

export type ArtKey = keyof typeof art;
export const hasArt = (id: string): id is ArtKey => id in art;
