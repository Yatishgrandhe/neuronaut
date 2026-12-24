/**
 * Lesson artwork: cut-paper models, one per lesson, made with an image model running locally
 * (apps/web/scripts/art). Files: apps/web/public/art/{id}-{width}.{avif,webp}, all 3:2.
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
  "f1-what-is-ai": a("f1-what-is-ai", "A white paper toolbox holding a hammer, a wrench, a saw and an orange screwdriver"),
  "f2-learning-from-data": a("f2-learning-from-data", "Three paper trays, each holding a different shape of white leaf, and an orange maple leaf waiting in front to be sorted"),
  "f3-how-llms-work": a("f3-how-llms-work", "A row of six paper cubes, five white and the last one orange"),
  "f4-limits": a("f4-limits", "A paper staircase against a tower that ends well below the orange flag at the top"),
  "t1-prompt-basics": a("t1-prompt-basics", "Four paper jigsaw pieces fitted together into one shape, three white and one orange"),
  "t2-iterate": a("t2-iterate", "A crumpled ball of paper, then a creased flat sheet, then a finished orange paper boat"),
  "t3-verify": a("t3-verify", "A paper magnifying glass held over a fan of blank white cards, with an orange card in the lens"),
  "t4-ai-as-tutor": a("t4-ai-as-tutor", "A paper ladder leaning on a white wall, with a glowing orange lantern hanging partway up"),
  "e1-integrity": a("e1-integrity", "A level paper balance scale with a white disc in one pan and an orange disc in the other"),
  "e2-citing-ai": a("e2-citing-ai", "An open book with blank pages and an orange ribbon marking the place"),
  "e3-bias": a("e3-bias", "An orange ball fitting through a round hole in a paper wall, while a white cube and pyramid stand in front of it"),
  "e4-privacy-impact": a("e4-privacy-impact", "A white paper house with a large orange keyhole in the front wall"),
  review: a("review", "A white paper carousel with one orange horse at the front"),
  practice: a("practice", "A round paper target with white and grey rings and an orange centre"),
  ask: a("ask", "Two blank paper speech bubbles side by side, one white and one orange"),
} satisfies Record<string, Art>;

export type ArtKey = keyof typeof art;
export const hasArt = (id: string): id is ArtKey => id in art;
