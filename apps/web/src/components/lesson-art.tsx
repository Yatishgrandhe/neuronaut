import { ART_WIDTHS, art, type ArtKey } from "@neuronaut/core";
import { LoopVideo } from "./loop-video";

/**
 * A lesson's cut-paper picture (DESIGN.md v8). Always 3:2; the box is reserved before it loads. With
 * `loop`, the same scene also moves once it is on screen: for large pictures only, one or two a page.
 */
export function LessonArt({
  name,
  sizes = "(max-width: 768px) 100vw, 50vw",
  className = "",
  priority = false,
  decorative = false,
  loop = false,
}: {
  name: ArtKey;
  sizes?: string;
  className?: string;
  priority?: boolean;
  /** True when the text beside it already says what it shows. */
  decorative?: boolean;
  loop?: boolean;
}) {
  const p = art[name];
  const set = (ext: string) => ART_WIDTHS.map((w) => `/art/${p.id}-${w}.${ext} ${w}w`).join(", ");
  return (
    <span className={`lesson-art ${className}`}>
      <picture>
        <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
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
      {loop ? <LoopVideo src={`/art/loop/${p.id}`} label="the picture" /> : null}
    </span>
  );
}
