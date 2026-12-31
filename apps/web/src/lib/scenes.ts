/**
 * The scene photos (DESIGN.md v10): made with Z-Image Turbo on our own Mac, not photographs of real places.
 * Files: public/scenes/<name>-<640|1280|1920>.<avif|webp>, 16:9, and <name>-depth.webp (near is white).
 * `focus` is the point, in percent, that a crop keeps and the camera travels towards.
 * `reach` (default 1) shortens the camera's travel where thin things (chains, rods, chair legs) would smear.
 */
export const SCENES = {
  table: { alt: "An empty wooden table in a dark room, with one lamp on at the left.", focus: [6, 38], reach: 0.6 },
  desk: { alt: "A desk by a window at night: an open laptop, a notebook, a pencil and an orange lamp.", focus: [50, 55], reach: 0.85 },
  chip: { alt: "A computer chip up close, with a few of its fine lines lit orange.", focus: [54, 46] },
  neurons: { alt: "Frosted glass spheres joined by thin copper rods. The one in the middle glows orange.", focus: [41, 47], reach: 0.55 },
  notebook: { alt: "An open notebook with a pencil across it, crumpled paper beside it and a laptop behind.", focus: [46, 52] },
  classroom: { alt: "An empty classroom at dusk. Every desk has one blank sheet of paper.", focus: [50, 48], reach: 0.65 },
  library: { alt: "A library aisle at night, with a lamp lighting one open book.", focus: [38, 66] },
  leaves: { alt: "Rows of maple leaves, pine sprigs and oval leaves laid out on slate.", focus: [50, 50] },
  scales: { alt: "A brass balance. One pan holds handwritten pages, the other a glowing glass ball.", focus: [50, 50], reach: 0.25 },
  cards: { alt: "Blank index cards flying up from a stack on a wooden table, beside a lit lamp.", focus: [47, 52], reach: 0.6 },
  stairs: { alt: "Wide steps leading up to an open, lit school door at night.", focus: [50, 38] },
  window: { alt: "A rainy evening seen through a window. Across the wet street, one house has its lights on.", focus: [45, 46], reach: 0.3 },
  hallway: { alt: "A dark hallway of lockers. One of them is open and lit orange.", focus: [47, 50] },
} as const satisfies Record<string, { alt: string; focus: readonly [number, number]; reach?: number }>;

export type SceneName = keyof typeof SCENES;
