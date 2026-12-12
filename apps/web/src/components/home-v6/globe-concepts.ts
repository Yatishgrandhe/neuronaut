// One AI concept per lesson, taken from what that lesson actually teaches, and one example student
// prompt that exercises it in the hero's "Check line" tool.
export type GlobeConcept = { concept: string; prompt: string };
export const GLOBE_CONCEPTS: Record<string, GlobeConcept> = {
  "f1-what-is-ai": { concept: "Narrow AI", prompt: "What's the difference between narrow AI and general AI?" },
  "f2-learning-from-data": { concept: "Training Data", prompt: "Why does training data change what a model can recognize?" },
  "f3-how-llms-work": { concept: "Next-Word Prediction", prompt: "Explain how a chatbot picks its next word." },
  "f4-limits": { concept: "Hallucinations", prompt: "Is it okay to use AI for facts in my report?" },
  "t1-prompt-basics": { concept: "Prompting", prompt: "Act as a biology tutor and quiz me on mitosis." },
  "t2-iterate": { concept: "Iteration", prompt: "Rewrite my intro to sound smarter." },
  "t3-verify": { concept: "Verification", prompt: "Check if this source is real: Johnson & Lee, 2019." },
  "t4-ai-as-tutor": { concept: "Ghostwriting", prompt: "Write my lab report for me." },
  "e1-integrity": { concept: "Academic Integrity", prompt: "Write my essay on WWI causes." },
  "e2-citing-ai": { concept: "Citing AI", prompt: "How do I cite ChatGPT in my essay?" },
  "e3-bias": { concept: "Bias", prompt: "Can I use AI to screen job applicants fairly?" },
  "e4-privacy-impact": { concept: "Deepfakes", prompt: "Explain how to spot a deepfake video." },
};
