import type { Metadata, Viewport } from "next";
import { AskPip } from "@/components/ask-pip";
import "./ask.css";

export const metadata: Metadata = {
  title: "Ask Pip",
  description: "An AI tutor that answers questions about the Neuronaut lessons, with hints instead of homework answers.",
};

// The page shrinks to the space above a phone's keyboard, so the question box stays in view.
export const viewport: Viewport = { interactiveWidget: "resizes-content" };

export default function AskPage() {
  return (
    // Prerendered whole: a first-time visitor gets the consent screen in the HTML, and hydration keeps
    // it. For a visitor who already agreed, the layout's first script hides it until the chat replaces it.
    <AskPip />
  );
}
