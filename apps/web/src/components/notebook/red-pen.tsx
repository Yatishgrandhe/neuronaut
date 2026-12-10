import type { CSSProperties } from "react";

export type RedPenShape = "circle" | "check" | "x" | "underline" | "arrow";

/* Pre-drawn, slightly wobbly paths: a hand, not a vector icon. `len` is a generous path length in
   px used for the draw-on dash; `stretch` shapes fill whatever box they are given. */
const SHAPES: Record<RedPenShape, { viewBox: string; d: string[]; len: number; stretch?: boolean }> = {
  circle: {
    viewBox: "0 0 200 80",
    d: ["M112 7C58 1 9 17 6 40c-3 25 54 36 104 34 49-2 86-16 84-38C192 14 142 4 88 9"],
    len: 1400,
    stretch: true,
  },
  check: { viewBox: "0 0 44 40", d: ["M5 22c4 3 8 8 11 14C22 22 30 11 40 4"], len: 140 },
  x: { viewBox: "0 0 40 40", d: ["M6 5c8 9 18 19 28 30", "M34 6C25 14 15 25 6 35"], len: 140 },
  underline: { viewBox: "0 0 200 12", d: ["M3 7c30-4 62-4 96-1 35 3 66 2 98-2"], len: 900, stretch: true },
  arrow: { viewBox: "0 0 96 56", d: ["M5 8c24-2 54 8 78 38", "M66 44l18 3-3-19"], len: 260 },
};

/**
 * A red-pen mark: circle, check, x, underline-scribble or arrow. Decorative (aria-hidden); say the
 * same thing in words next to it. Size and place it with `className` / `style`; "circle" and
 * "underline" stretch to their box, the others keep their shape. The stroke stays 2.5px at any size.
 *
 * draw="view" draws on (450ms) when scrolled into view (needs <InkObserver />); "now" draws when
 * inserted; "none" is static. Reduced motion: always static.
 */
export function RedPen({
  shape,
  draw = "view",
  color,
  className = "",
  style,
}: {
  shape: RedPenShape;
  draw?: "view" | "now" | "none";
  /** CSS colour; defaults to --redpen. Use var(--ok) for the correct-answer check. */
  color?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const s = SHAPES[shape];
  return (
    <svg
      className={`rp rp-${shape} ${className}`}
      viewBox={s.viewBox}
      preserveAspectRatio={s.stretch ? "none" : "xMidYMid meet"}
      data-draw={draw === "none" ? undefined : draw}
      style={{ "--rp-len": s.len, ...(color ? { color } : null), ...style } as CSSProperties}
      aria-hidden="true"
      focusable="false"
    >
      {s.d.map((d, i) => (
        <path key={i} d={d} style={{ "--rp-i": i } as CSSProperties} />
      ))}
    </svg>
  );
}
