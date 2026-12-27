/**
 * Lesson artwork: 3D paper models, one per lesson, built and rendered in Blender
 * (apps/web/scripts/render). Files: apps/web/public/art/{id}-{width}.{avif,webp}, all 3:2.
 * A moving version of each is in public/art/loop.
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
  "f2-learning-from-data": a("f2-learning-from-data", "Three paper trays, each holding a different shape of white leaf, and an orange maple leaf in front waiting to be sorted"),
  "f3-how-llms-work": a("f3-how-llms-work", "A row of white paper cubes on a strip, with an orange cube added at the end"),
  "f4-limits": a("f4-limits", "A paper bridge to an orange flag, with an orange ball at the start; the supports stop halfway and the rest of the bridge sags"),
  "t1-prompt-basics": a("t1-prompt-basics", "Four paper jigsaw pieces fitted into one square, three pale and one orange"),
  "t2-iterate": a("t2-iterate", "Two crumpled balls of paper beside a neatly folded orange paper plane"),
  "t3-verify": a("t3-verify", "Three paper pages in a row, with a magnifying glass held over the orange one in the middle"),
  "t4-ai-as-tutor": a("t4-ai-as-tutor", "Paper steps climbing towards a gold flag, with one tall gap, an orange ball at the bottom and a gold block that could fill the gap"),
  "e1-integrity": a("e1-integrity", "A level paper balance scale with a white disc in one pan and an orange disc in the other"),
  "e2-citing-ai": a("e2-citing-ai", "An open book with an orange cover and a gold ribbon; the right page has lines of text, one of them orange"),
  "e3-bias": a("e3-bias", "A paper wall with a round hole that fits the orange ball in front of it but not the grey cube beside it"),
  "e4-privacy-impact": a("e4-privacy-impact", "A paper house with lit windows and a keyhole, and a gold key beside it"),
  review: a("review", "A ring of paper cards standing on a round base, with an orange card at the front"),
  practice: a("practice", "A round paper target with white and grey rings and an orange centre"),
  ask: a("ask", "Two paper speech bubbles side by side, one white with lines of text and one orange with three dots"),
} satisfies Record<string, Art>;

export type ArtKey = keyof typeof art;
export const hasArt = (id: string): id is ArtKey => id in art;
