import Image from "next/image";
import type { CSSProperties } from "react";

/**
 * An archival photo taped into the notebook: white border, a slight tilt, two strips of tape,
 * a handwritten caption and a visible credit. Photos are pre-processed ink-to-paper duotones.
 */
export function TapedPhoto({
  src,
  width,
  height,
  alt,
  caption,
  credit,
  rotate = -3,
  sizes,
  eager,
  className = "",
}: {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption?: string;
  credit: string;
  /** Degrees, between -3 and 3. */
  rotate?: number;
  sizes: string;
  /** Load at once (for a photo that is on screen at first paint). */
  eager?: boolean;
  className?: string;
}) {
  const deg = Math.max(-3, Math.min(3, rotate));
  return (
    <figure className={`taped ${className}`} style={{ "--tape-rot": `${deg}deg` } as CSSProperties}>
      <span className="taped-frame">
        <span className="taped-tape taped-tape-a" aria-hidden="true" />
        <span className="taped-tape taped-tape-b" aria-hidden="true" />
        <Image src={src} width={width} height={height} alt={alt} sizes={sizes} loading={eager ? "eager" : "lazy"} />
      </span>
      <figcaption className="taped-cap">
        {caption ? <span className="taped-caption">{caption}</span> : null}
        <span className="taped-credit">{credit}</span>
      </figcaption>
    </figure>
  );
}
