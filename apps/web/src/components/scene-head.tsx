import Link from "next/link";
import type { ReactNode } from "react";
import type { SceneName } from "@/lib/scenes";
import { Scene } from "./scene";
import { SceneClip, type ClipName } from "./scene-clip";
import "./scene-head.css";

/** Each unit's photo, in course order: its unit page, its test-out and its lessons' finish. */
export const UNIT_SCENES = ["neurons", "desk", "classroom"] as const satisfies readonly SceneName[];

/** The moving version, where a unit has one. */
export const UNIT_CLIPS: readonly (ClipName | undefined)[] = ["neurons", "pencil", "classroom"];

/** The honest label on every page with a scene photo (DESIGN.md v10). */
export function AiLine({ className = "" }: { className?: string }) {
  return (
    <p className={`ai-line ${className}`}>
      <Link href="/sources#src-assets">Pictures made with AI on our own computer.</Link>
    </p>
  );
}

/**
 * A page's picture header: a full-bleed scene under the navbar with the title, one line and the page's
 * main action on its dark part. The camera pushes in as it is scrolled past and the picture lags behind,
 * so the white page slides up over it. `full` is most of a screen, `compact` about half, `band` a strip.
 */
export function SceneHead({ name, clip, title, line, action, above, children, size = "full", className = "" }: {
  name: SceneName;
  /** A moving scene in place of the still (it has its own pause button). */
  clip?: ClipName;
  title: ReactNode;
  line?: ReactNode;
  action?: ReactNode;
  /** Above the title: a way back, or a score. */
  above?: ReactNode;
  /** Under the line: a few facts. */
  children?: ReactNode;
  size?: "full" | "compact" | "band";
  className?: string;
}) {
  return (
    // .page-head: the navbar goes dark over it (nav.css) and its links are light (inner.css).
    <header className={`page-head scene-head ${className}`} data-size={size} data-scene={clip ? "clip" : name}>
      <div className="sh-pic">
        {clip ? <SceneClip name={clip} /> : <Scene name={name} priority sizes="100vw" travel={size === "full" ? 0.7 : 0.4} />}
      </div>
      <div className="sh-in">
        {above}
        <h1>{title}</h1>
        {line ? <p className="sh-line">{line}</p> : null}
        {children}
        {action ? <div className="sh-act">{action}</div> : null}
        <AiLine />
      </div>
    </header>
  );
}
