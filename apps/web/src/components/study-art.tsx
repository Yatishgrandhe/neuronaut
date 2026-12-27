import Link from "next/link";
import type { ArtKey } from "@neuronaut/core";
import { LessonArt } from "./lesson-art";

/** Lesson artwork with the short disclosure DESIGN.md v8 asks for under a large picture. */
export function StudyArt({ name, sizes, priority, className = "" }: { name: ArtKey; sizes?: string; priority?: boolean; className?: string }) {
  return (
    <figure className={`st-art ${className}`}>
      <LessonArt name={name} sizes={sizes} priority={priority} decorative loop />
      <figcaption>
        3D paper model, built in Blender with AI help. <Link href="/sources#src-assets">Details</Link>
      </figcaption>
    </figure>
  );
}
