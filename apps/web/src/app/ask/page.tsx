import type { Metadata } from "next";
import { AskPip } from "@/components/ask-pip";

const PIP_OK_SCRIPT = `try{localStorage.getItem("neuronaut.ai-consent")==="yes"&&document.documentElement.setAttribute("data-pip-ok","")}catch(e){}`;

export const metadata: Metadata = {
  title: "Ask Pip",
  description: "An AI tutor that answers questions about the Neuronaut lessons, with hints instead of homework answers.",
};

export default function AskPage() {
  return (
    // Prerendered whole: a first-time visitor gets the consent screen in the HTML, and hydration keeps
    // it. A visitor who already agreed gets it hidden by this script before paint, until the chat replaces it.
    <>
      <script dangerouslySetInnerHTML={{ __html: PIP_OK_SCRIPT }} />
      <AskPip />
    </>
  );
}
