"use client";

import { useProgress } from "../progress";

/**
 * How much of a unit is done, from this browser's saved progress. The server draws the empty bar
 * and "Not started"; the real numbers swap in after load into the same box.
 */
export function UnitProgress({ lessonIds }: { lessonIds: string[] }) {
  const { state, ready } = useProgress();
  const total = lessonIds.length;
  const done = ready ? lessonIds.filter((id) => state.lessons[id]).length : 0;
  const text = done === 0 ? "Not started" : done === total ? "Finished" : `${done} of ${total} done`;
  return (
    <span className="h5-unit-prog">
      <span className="h5-unit-bar" aria-hidden="true">
        <span style={{ transform: `scaleX(${done / total})` }} />
      </span>
      <span className="h5-unit-prog-text num">{text}</span>
    </span>
  );
}
