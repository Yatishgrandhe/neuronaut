import type { CSSProperties, ReactNode } from "react";

/**
 * A handwritten note (Shantell Sans), slightly rotated. Red pen for corrections and pointers,
 * graphite for asides. Notes are real text: keep them short and true.
 */
export function Note({
  children,
  tone = "redpen",
  rotate = -2,
  as: Tag = "p",
  className = "",
  style,
}: {
  children: ReactNode;
  tone?: "redpen" | "graphite" | "ok";
  /** Degrees, between -3 and 2. */
  rotate?: number;
  as?: "p" | "span" | "div" | "figcaption";
  className?: string;
  style?: CSSProperties;
}) {
  const deg = Math.max(-3, Math.min(2, rotate));
  return (
    <Tag className={`nb-note ${className}`} data-tone={tone} style={{ "--note-rot": `${deg}deg`, ...style } as CSSProperties}>
      {children}
    </Tag>
  );
}
