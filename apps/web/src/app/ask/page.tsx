import type { Metadata } from "next";
import { Suspense } from "react";
import { AskPip, PipIntro } from "@/components/ask-pip";

const PIP_OK_SCRIPT = `try{localStorage.getItem("neuronaut.ai-consent")==="yes"&&document.documentElement.setAttribute("data-pip-ok","")}catch(e){}`;

export const metadata: Metadata = {
  title: "Ask Pip",
  description: "An AI tutor that answers questions about the Neuronaut lessons, with hints instead of homework answers.",
};

export default function AskPage() {
  return (
    // The chat reads the URL on the client. Its server HTML is the consent screen, which is what a
    // first-time visitor sees; a visitor who already agreed gets it hidden (by the script, before
    // paint) until the chat takes its place. Both hold the full height, so the footer never jumps.
    <Suspense
      fallback={
        <div className="pip-shell">
          <script dangerouslySetInnerHTML={{ __html: PIP_OK_SCRIPT }} />
          <PipIntro />
        </div>
      }
    >
      <AskPip />
    </Suspense>
  );
}
