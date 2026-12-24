import { ART_WIDTHS, art, type ArtKey } from "@neuronaut/core";

/** A lesson's cut-paper picture (DESIGN.md v7). Always 3:2; the box is reserved before it loads. */
export function LessonArt({
  name,
  sizes = "(max-width: 768px) 100vw, 50vw",
  className = "",
  priority = false,
  decorative = false,
}: {
  name: ArtKey;
  sizes?: string;
  className?: string;
  priority?: boolean;
  /** True when the text beside it already says what it shows. */
  decorative?: boolean;
}) {
  const p = art[name];
  const set = (ext: string) => ART_WIDTHS.map((w) => `/art/${p.id}-${w}.${ext} ${w}w`).join(", ");
  return (
    <picture className={`lesson-art ${className}`}>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element -- already resized and encoded by scripts/art; no server work needed. */}
      <img
        src={`/art/${p.id}-960.webp`}
        srcSet={set("webp")}
        sizes={sizes}
        width={960}
        height={640}
        alt={decorative ? "" : p.alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
      />
    </picture>
  );
}
