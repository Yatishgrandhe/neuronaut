"use client";

import { nextLesson } from "@neuronaut/core";
import { Mark, RedPen } from "../notebook";
import { useProgress } from "../progress";

/**
 * A lesson's status from this browser's saved progress: "Done" with a red-pen check, "Up next" in
 * highlighter (only once you have started), or nothing. Renders nothing on the server; the cell
 * it sits in has a fixed width, so nothing moves when it appears.
 */
export function SyllabusStatus({ lessonId }: { lessonId: string }) {
  const { state, ready } = useProgress();
  if (!ready) return null;
  if (state.lessons[lessonId])
    return (
      <span className="sy-done">
        <RedPen shape="check" draw="now" /> Done
      </span>
    );
  if (Object.keys(state.lessons).length > 0 && nextLesson(state)?.id === lessonId) return <Mark draw="now">Up next</Mark>;
  return null;
}
