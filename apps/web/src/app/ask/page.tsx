import type { Metadata } from "next";
import { Suspense } from "react";
import { AskPip } from "@/components/ask-pip";

export const metadata: Metadata = {
  title: "Ask Pip",
  description: "An AI tutor that answers questions about the Neuronaut lessons, with hints instead of homework answers.",
};

export default function AskPage() {
  return (
    // The chat reads the URL on the client, so the server HTML is only this shell. It holds the
    // chat's full height, so the footer starts below the fold and never jumps (layout shift).
    <Suspense fallback={<div className="tutor" />}>
      <AskPip />
    </Suspense>
  );
}
