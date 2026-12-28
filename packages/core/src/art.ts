/**
 * Lesson artwork: 3D models in ceramic, glass, copper and dark wood, one per lesson, built and rendered in Blender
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
  "f1-what-is-ai": a("f1-what-is-ai", "A white ceramic toolbox with copper corners holding a hammer, a wrench, a saw and a glowing orange screwdriver"),
  "f2-learning-from-data": a("f2-learning-from-data", "Three trays, each holding a different shape of white leaf, and a glowing orange maple leaf in front waiting to be sorted"),
  "f3-how-llms-work": a("f3-how-llms-work", "A row of white ceramic blocks on a copper track, with a glowing orange block added at the end"),
  "f4-limits": a("f4-limits", "A bridge to an orange flag, with a glowing orange ball at the start; the supports stop halfway and the rest of the bridge sags"),
  "t1-prompt-basics": a("t1-prompt-basics", "Four jigsaw pieces fitted into one square frame, three pale and one glowing orange"),
  "t2-iterate": a("t2-iterate", "Crumpled balls of paper and a pencil beside a neatly folded, glowing orange paper plane"),
  "t3-verify": a("t3-verify", "Three pages in a row, with a magnifying glass held over the glowing orange one in the middle"),
  "t4-ai-as-tutor": a("t4-ai-as-tutor", "Steps climbing towards a brass flag, with one tall gap, a glowing orange ball at the bottom and a brass block that could fill the gap"),
  "e1-integrity": a("e1-integrity", "A level brass and copper balance scale with a white disc in one pan and a glowing orange disc in the other"),
  "e2-citing-ai": a("e2-citing-ai", "An open book with an orange leather cover and a gold ribbon, a brass pen beside it; the right page has lines of text, one of them glowing orange"),
  "e3-bias": a("e3-bias", "A slate wall with a round hole that fits the glowing orange ball in front of it but not the grey cube beside it"),
  "e4-privacy-impact": a("e4-privacy-impact", "A small ceramic house with a copper roof, lit windows and a keyhole, and a brass key in front of it"),
  review: a("review", "A ring of cards standing on a round wooden base, with a glowing orange card at the front"),
  practice: a("practice", "A round target with white and dark rings and a glowing orange centre"),
  ask: a("ask", "Two speech bubbles on copper stands, one white with lines of text and one glowing orange with three dots"),
} satisfies Record<string, Art>;

export type ArtKey = keyof typeof art;
export const hasArt = (id: string): id is ArtKey => id in art;
