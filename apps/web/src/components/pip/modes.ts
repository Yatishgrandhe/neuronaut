import type { PipMode } from "@/lib/pip-protocol";

export type ChatMode = PipMode | "quiz";

/** The four ways Pip can help. `hint` describes a mode to screen readers and in its tooltip. */
export const MODES: { id: ChatMode; label: string; hint: string; placeholder: string }[] = [
  { id: "explain", label: "Explain", hint: "Ask a question and get a short answer from the lessons.", placeholder: "Ask about AI, prompts or a lesson" },
  { id: "hint", label: "Hint", hint: "One hint at a time. Pip won't give you the answer.", placeholder: "What are you stuck on? You'll get one hint" },
  { id: "quiz", label: "Quiz me", hint: "One multiple-choice question on a lesson you pick.", placeholder: "" },
  { id: "teach", label: "Teach Pip", hint: "Explain an idea in your own words. Pip checks it against the lesson.", placeholder: "Explain it in your own words" },
];

export const STARTERS: Record<PipMode, string[]> = {
  explain: [
    "How can I tell if a citation from a chatbot is real?",
    "Why do chatbots sound confident when they're wrong?",
    "Is it okay to use AI to brainstorm for an essay?",
    "What's the difference between AI and machine learning?",
  ],
  hint: ["Is a spam filter narrow AI or generative AI?", "My prompt keeps getting a generic answer. What should I change?"],
  teach: ["A hallucination is when", "Lateral reading means", "A model learns by"],
};
