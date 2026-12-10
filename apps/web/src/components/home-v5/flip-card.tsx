"use client";

import { useState } from "react";

/**
 * One real flashcard, as in Practice: press it to turn it over. A button, so Enter and Space work;
 * the side showing is in the text itself and announced when it changes.
 */
export function FlipCard({ lesson, front, back }: { lesson: string; front: string; back: string }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <button type="button" className="h5-card h5-flip" data-flipped={flipped || undefined} aria-pressed={flipped} onClick={() => setFlipped(!flipped)}>
      <span className="h5-flip-top">
        <span className="h5-chip">{lesson}</span>
        <span className="h5-flip-side">{flipped ? "Answer" : "True or false?"}</span>
      </span>
      <span className="h5-flip-text" aria-live="polite">
        {flipped ? back : front}
      </span>
      <span className="h5-flip-cue">{flipped ? "Press to see the claim again" : "Press to turn the card over"}</span>
    </button>
  );
}
