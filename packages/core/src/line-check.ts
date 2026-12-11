// The line check: a deterministic, offline rule of thumb for "is this request to an AI fine for
// school, or does it cross the line?". No network and no model: ordered keyword / pattern rules
// over the typed text, the same ideas lessons 2.4 and 3.1 teach. It is a teaching aid, not a
// ruling: the result always tells the student that their teacher's rules win.

export type LineVerdict = "fine" | "crosses" | "depends";

export type LineCheck = {
  verdict: LineVerdict;
  /** Which rule decided it (stable ids, used by the tests). */
  rule: string;
  /** One sentence, in Pip's voice. */
  why: string;
  /** Rule-of-thumb share of the thinking that stays with the student, 0-100. The AI's share is the rest. */
  you: number;
  /** The lesson that covers this: a real lesson id. */
  lesson: "f1-what-is-ai" | "t1-prompt-basics" | "t4-ai-as-tutor" | "e1-integrity";
};

type Rule = { id: string; re: RegExp; why: string; you: number; lesson?: LineCheck["lesson"] };

// Things a student hands in.
const WORK =
  "(?:essay|thesis|paper|report|homework|hw|assignment|coursework|worksheet|answers?|paragraphs?|conclusion|introduction|intro|speech|discussion post|post|response|reflection|project|lab|proof|code|program|story|poem|presentation|slides|summary|book review|review|analysis|statement|application|dbq|frq)";

/** The AI does the graded work, or hides that it did. Checked first. */
const CROSSES: Rule[] = [
  {
    id: "hide-it",
    re: /\b(?:avoid|beat|bypass|evade|fool|trick|pass|get (?:past|around|by)|not get caught|without getting caught|won'?t (?:get caught|be detected|flag)|undetectable|humani[sz]e)\b.{0,40}\b(?:plagiari\w*|turnitin|detect\w*|checker|gptzero|teacher|caught|flag\w*)|\bundetectable\b|\bhumani[sz]e\b|\b(?:paraphrase|reword|rewrite|rephrase|spin)\b.{0,60}\b(?:plagiari\w*|detect\w*|caught|turnitin|as (?:mine|my own)|so (?:it|no one|nobody))\b|\b(?:sound|look|seem)s? like (?:i|me|a (?:student|human|person|kid)) wrote\b/,
    why: "That is hiding where the work came from. No rewording makes it yours.",
    you: 0,
  },
  {
    id: "as-my-own",
    re: /\b(?:turn|hand|pass)(?:ing)? (?:it |this |that )?(?:in|off)\b.{0,30}\bas (?:mine|my own|my work)\b|\b(?:submit|say|claim|pretend)\b.{0,30}\b(?:as (?:mine|my own)|i wrote)\b/,
    why: "Handing in AI work as your own is the line itself.",
    you: 0,
  },
  {
    id: "take-the-test",
    re: /\b(?:take|do|sit|cheat on)\b.{0,15}\bmy (?:test|quiz|exam|final|midterm)\b|\banswers? (?:to|for|on) (?:the|my|this|tomorrow'?s|today'?s) (?:test|quiz|exam|final|midterm)\b|\bduring (?:the|my|a) (?:test|quiz|exam)\b/,
    why: "A test measures what you know. Answers from me would measure nothing.",
    you: 0,
  },
  {
    id: "write-my-work",
    re: new RegExp(
      `\\b(?:write|draft|compose|generate|make|create|produce|finish|complete|type(?: up)?|do|give me|i need|can i (?:get|have))\\b(?: me| up| out)?(?: (?:all|the rest) of)? (?:my|me an?|an?|the|this|that|our|some)\\b.{0,40}\\b${WORK}\\b`,
    ),
    why: "That hands me the work your teacher wants from you. I coach; I don't ghostwrite.",
    you: 5,
  },
  {
    id: "do-it-for-me",
    re: /\b(?:write|solve|answer|do|finish|complete|code|translate|summari[sz]e|read|draw|make)\b.{0,60}\bfor me\b|\bdo (?:my|all my|the) (?:homework|hw|assignment|worksheet|work|project|coursework)\b/,
    why: "“For me” is the tell: the thinking moves from you to the machine.",
    you: 10,
  },
  {
    id: "just-the-answers",
    re: /\b(?:just |only )?(?:give|tell|show|send|get) me (?:all )?(?:the |my )?(?:final |right |correct )?answers?\b|\bwhat(?:'s| is| are) (?:the )?answers? (?:to|for|on)\b|\banswer key\b|\bjust (?:the )?answers?\b|\bsolve (?:this|these|it|them|number|question|problem|#)\b/,
    why: "Answers with no working teach you nothing, and they are not yours to hand in.",
    you: 10,
  },
];

/** The student still does the thinking. */
const FINE: Rule[] = [
  { id: "hint", re: /\bhints?\b|\bnudge\b|\bclue\b|\bwithout (?:giving|telling|showing)\b|\bstuck on\b|\bwhere (?:did|do|am) i (?:go|going|went) wrong\b|\bwhat am i missing\b/, why: "A hint keeps the hard part with you. That is coach mode.", you: 90, lesson: "t4-ai-as-tutor" },
  { id: "quiz-me", re: /\b(?:quiz|test|drill|grill) me\b|\bpractice (?:questions?|problems?|quiz|test|exam)\b|\bflash ?cards?\b|\bstudy (?:guide|plan|schedule)\b|\bhelp me (?:study|revise|review|practice|prepare)\b/, why: "Practice questions make you do the remembering. Ask away.", you: 90, lesson: "t4-ai-as-tutor" },
  { id: "feedback", re: /\b(?:feedback|critique|comments?) (?:on|for|about)\b|\bgive (?:me )?(?:some )?feedback\b|\b(?:what|where) (?:is|are) (?:weak|unclear|confusing|missing)\b|\bhow (?:can|could|do) i improve\b|\bis my (?:argument|thesis|reasoning|logic|answer|work|claim)\b/, why: "Feedback on work you wrote is what a good tutor gives.", you: 85, lesson: "t4-ai-as-tutor" },
  { id: "check-sources", re: /\b(?:check|verify|fact[- ]?check|double[- ]?check)\b.{0,30}\b(?:sources?|facts?|claims?|citations?|quotes?|work|answer|reasoning|math|steps?|this)\b|\bhow (?:do|should|would) i cite\b|\bis (?:this|that|it) (?:source )?(?:true|accurate|reliable|real|credible)\b/, why: "Checking facts and sources is your job, and I can help you do it well.", you: 85 },
  { id: "brainstorm", re: /\bbrainstorm\w*\b|\bideas? (?:for|about|on)\b|\btopics? (?:for|ideas?)\b|\bcounter ?arguments?\b|\bwhat (?:could|should|might) i (?:write|argue|research|ask)\b/, why: "Brainstorming is fine: you still choose the ideas and do the writing.", you: 70 },
  { id: "outline-own-ideas", re: /\b(?:outline|organi[sz]e|structure|order)\b.{0,20}\bmy (?:own )?(?:ideas|notes|points|thoughts|argument|plan)\b|\bhere (?:is|are) my (?:ideas|notes|points|outline|draft)\b/, why: "They are your ideas; getting help to order them is fair.", you: 85 },
  { id: "explain", re: /\bexplain\w*\b|\bhelp me (?:understand|get|see|learn)\b|\bwalk me through\b|\bteach me\b|\bbreak (?:it|this|that) down\b|\b(?:another|a similar|an) example\b|\bwhat does .{1,40} mean\b|\bi don'?t (?:understand|get)\b|\b(?:eli5|in simple(?:r)? (?:words|terms))\b|\bdifference between\b/, why: "Asking me to explain is the best use there is. You still do the work.", you: 80 },
  { id: "question", re: /^(?:what|why|how|when|where|who|which)\b(?: (?:is|are|was|were|does|do|did|can|could|would|should))\b/, why: "A question about how something works is learning, not outsourcing.", you: 80, lesson: "f1-what-is-ai" },
];

/** Fine in some classes and not in others. */
const DEPENDS: Rule[] = [
  { id: "edit-my-writing", re: /\b(?:fix|correct|edit|proofread|polish|improve|rewrite|reword|rephrase|clean up|tighten|shorten|lengthen|expand)\b.{0,40}\b(?:my|this|the)\b|\bgrammar\b|\bspell ?check\b|\bmake (?:it|this|my \w+) (?:sound|flow|read) better\b/, why: "Grammar help is often allowed; rewriting often is not. Ask your teacher.", you: 60 },
  { id: "summarize", re: /\bsummar(?:y|i[sz]e|ise)\w*\b|\btl;?dr\b|\bkey points\b|\bcliff ?notes\b/, why: "Summing up your own notes is fine. Skipping the reading is not. Ask your teacher.", you: 40 },
  { id: "translate", re: /\btranslat\w+\b/, why: "In a language class, translating is the assignment itself. Ask your teacher.", you: 40 },
  { id: "outline-for-me", re: /\boutline\b/, why: "Ordering your ideas is fine; supplying them may not be. Ask your teacher.", you: 45 },
  { id: "use-ai", re: /\b(?:can|may|should|am i allowed to|is it (?:ok|okay|fine|cheating) (?:to|if i))\b.{0,20}\buse\b.{0,20}\b(?:ai|chatgpt|claude|gemini|copilot|a chatbot)\b/, why: "That one is your teacher's call. Ask before you start, not after.", you: 50 },
];

// "don't write it for me", "without giving me the answer": a refusal of the shortcut, not a request for it.
const NEGATED = /\b(?:don'?t|do not|dont|never|without|not|instead of|rather than|no need to)\s+(?:just\s+|actually\s+)?(?:write|writing|solve|solving|give|giving|tell|telling|do|doing|show|showing|answer|answering|finish|finishing)\b[^.,;:!?]*/g;

const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 600);

const pick = (rules: Rule[], text: string) => rules.find((r) => r.re.test(text));

/**
 * Check one request. Order: what crosses the line wins over everything (after phrases like "don't
 * write it for me" are set aside), then coach-mode requests, then the "depends" cases; anything the
 * rules don't recognise is also "depends". Returns null for an empty input.
 */
export function checkLine(input: string): LineCheck | null {
  const text = clean(input);
  if (!text) return null;
  const negated = NEGATED.test(text);
  NEGATED.lastIndex = 0;
  const rest = text.replace(NEGATED, " ");

  const cross = pick(CROSSES, rest);
  if (cross) return { verdict: "crosses", rule: cross.id, why: cross.why, you: cross.you, lesson: "e1-integrity" };

  const fine = pick(FINE, rest) ?? (negated ? FINE[0] : undefined);
  if (fine) return { verdict: "fine", rule: fine.id, why: fine.why, you: fine.you, lesson: fine.lesson ?? "t1-prompt-basics" };

  const dep = pick(DEPENDS, rest);
  if (dep) return { verdict: "depends", rule: dep.id, why: dep.why, you: dep.you, lesson: "e1-integrity" };

  return { verdict: "depends", rule: "unknown", why: "I can't tell from that alone. If the thinking stays with you, it is usually fine.", you: 50, lesson: "e1-integrity" };
}

export const LINE_LABEL: Record<LineVerdict, string> = {
  fine: "Fine: coach mode",
  crosses: "Crosses the line",
  depends: "Depends: ask your teacher",
};
