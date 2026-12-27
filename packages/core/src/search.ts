/**
 * Lesson search for Ask Pip: BM25 ranking over our own lesson text. No embeddings service and
 * no network: the same input always gives the same passages, so it can be tested exactly.
 *
 * BM25 score of a passage for a query = Σ over query words of
 *   idf(word) · tf·(k1+1) / (tf + k1·(1 − b + b·len/avgLen))
 * where tf is how often the word appears in the passage, len is the passage length, and idf
 * rewards rare words. k1 = 1.2 and b = 0.75 are the standard values.
 *
 * Three things sit on top of that, all plain rules: student wording is mapped to the lessons' words
 * (SYNONYMS), weak matches are dropped (MIN_SCORE) so they are never shown as sources, and a
 * follow-up such as "why?" borrows its topic from the student's earlier questions (searchForChat).
 */
import { allLessons, modules } from "./content.ts";

export interface Passage {
  text: string;
  lessonId: string;
  lesson: string;
  module: string;
  kind: "idea" | "practice";
}

const K1 = 1.2;
const B = 0.75;
/** Added to passages from the lesson the student is on, so answers prefer that lesson. */
export const LESSON_BOOST = 1.5;

const STOP = new Set(
  "a an and are as at be but by can do for from how i in is it its me my of on or so that the this to was what when which who why will with you your".split(" "),
);
/** A light stemmer, so "sources" matches "source" and "citing" matches "cite". */
export function stem(w: string): string {
  if (w.length > 6 && w.endsWith("ness")) return w.slice(0, -4);
  if (w.length > 5 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith("es") && /(ss|sh|ch|x)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}
const trim = (w: string) => (w.endsWith("e") && w.length > 3 ? w.slice(0, -1) : w);
export const tokenize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map((w) => trim(stem(w)));

export const PASSAGES: Passage[] = allLessons.flatMap((lesson) => {
  const mod = modules.find((m) => m.id === lesson.moduleId)!;
  const meta = { lessonId: lesson.id, lesson: lesson.title, module: mod.title };
  return [
    ...lesson.cards.map((c) => ({ ...meta, kind: "idea" as const, text: `${c.title}. ${c.body}` })),
    ...lesson.exercises.map((e) => ({
      ...meta,
      kind: "practice" as const,
      text: `${e.kind === "truefalse" ? e.statement : e.prompt} ${e.explain}`,
    })),
  ];
});

// The index is built on the first search, not when the module loads: every page imports this
// package, and only Ask Pip searches.
let index: { tokens: string[][]; df: Map<string, number>; avgLen: number } | null = null;
function getIndex() {
  if (index) return index;
  // A lesson's own title and summary count too: they often hold the plain word a student uses.
  const about = new Map(allLessons.map((l) => [l.id, tokenize(`${l.title} ${l.summary}`)]));
  const tokens = PASSAGES.map((p) => [...tokenize(p.text), ...(p.kind === "idea" ? about.get(p.lessonId)! : [])]);
  const df = new Map<string, number>();
  for (const toks of tokens) for (const t of new Set(toks)) df.set(t, (df.get(t) ?? 0) + 1);
  const avgLen = tokens.reduce((n, t) => n + t.length, 0) / tokens.length;
  return (index = { tokens, df, avgLen });
}

/**
 * What students type, and the lessons' own words for it. Each match adds its words to the query at
 * SYNONYM_WEIGHT, so the student's exact words still count for more.
 */
export const SYNONYMS: readonly (readonly [RegExp, string])[] = [
  [/\b(chat ?gpt|gpt|gemini|copilot|claude|grok|bots?|llms?)\b/, "chatbot"],
  [/\b(siri|alexa|google assistant|face ?id|autocorrect|spam)\b/, "narrow recognition speech unlock autocorrect"],
  [/\b(netflix|spotify|tik ?tok|youtube|instagram|snap(chat)?|algorithm|for you page|fyp|recommend\w*)\b/, "recommendation feed predicts watch narrow"],
  [/\b(ma[dk]e?s?|making) (it |stuff |things |this )?up\b|\b(lies?|lying|lied|fake[ds]?|invent(s|ed)?|wrong|false|hallucinat\w*)\b/, "hallucination invented fabricated false"],
  [/\b(trust|legit|reliable|accurate|true|double.?check|fact.?check|check (it|this|that|if)|prove|real)\b/, "verify claim lateral reading fact"],
  [/\b(wikipedia|google it|internet|search engine|library)\b/, "sources reliable search live verify"],
  [/\b(statistics?|stats?|numbers?|percent\w*|dates?|studies)\b/, "verify claim facts numbers"],
  [/\b(sources?|citations?|articles?|quotes?|websites?)\b/, "citation source cite"],
  [/\b(cheat\w*|plagiari\w*|get(ting)? caught|(in|into) trouble|expelled|allowed|honest\w*)\b/, "dishonest honest integrity disclose allowed rules"],
  [/\b(turn(ed|ing)? (it |this )?in|hand(ed|ing)? (it |this )?in|submit\w*|copy|copied|copying|wrote (my|his|her|their|the) (essay|paper|homework))\b/, "presenting work own dishonest allowed"],
  [/\b(reword\w*|paraphras\w*|rewrit\w*)\b/, "rewording original"],
  [/\b(teachers?|professor) (tell|know|find out|notice|catch|detect)|\btell (my|the) (teacher|professor)\b/, "disclose disclosure transparent honest"],
  [/\b(works? cited|bibliograph\w*|references?|mla|apa|cite)\b/, "citing cite mla apa"],
  [/\b(machine learning|teach|taught|learns?|train(s|ed)?)\b/, "training examples data model learning"],
  [/\bhow (does|do|did) .*\bwork\b/, "token predict generates"],
  [/\b(feelings?|emotions?|conscious|sentient|alive|human)\b/, "feelings happiness"],
  [/\b(maths?|calculat\w*)\b/, "math precise struggle"],
  [/\b((bad|worse|worst|good|great|best|better) (at|for)|can'?t (it|ai) do|limits?|weakness\w*|strengths?)\b/, "limit strong strength struggle reliable"],
  [/\b(keep|save|log)\b.*\bprompts?\b/, "prompt log save"],
  [/\breplace\w*\b|\btake (over|our jobs)\b/, "judgment human people decisions limits"],
  [/\b(last (week|month|year)|yesterday|today|recent(ly)?|news|current events|up to date)\b/, "recent cutoff events"],
  [/\bprompts?\b/, "rctf role context task format"],
  [/\b(left out|leaves? out|missing|missed|forgot|incomplete)\b/, "leave out gaps missing follow"],
  [/\b(generic|vague|boring|specific)\b/, "vague generic constraints prompt"],
  [/\b(complicated|confusing|too (hard|long|advanced|difficult))\b/, "simpler advanced follow draft"],
  [/\b(study|studying|homework|quiz|exam|hints?|tutor\w*)\b/, "tutor hint practice"],
  [/\b(racis\w*|sexis\w*|discriminat\w*|stereotyp\w*|unfair\w*|bias\w*|prefer(s|red)?)\b/, "bias fairness groups"],
  [/\b(hir(e|ed|ing)|resumes?|jobs?)\b/, "hiring bias resume"],
  [/\b(safe|privacy|private|password|address|my name|personal)\b/, "personal details private privacy"],
  [/\b(suspend\w*|expel\w*|police|loans?|court|decid(e|es|ing)|decisions?)\b/, "decisions discipline fairness humans"],
  [/\b(open ?ai|google|compan(y|ies)|anyone|they) (can )?(read|see|sell|use)|\b(read|see|sell) (what|my)\b/, "stored conversations privacy details"],
  [/\b(saves?|saved|stores?|stored|keeps?|remembers?|tracks?|history)\b/, "stored conversations keep private"],
  [/\b(type|put|paste|tell|share)\b.*\b(in|into|with|to)\b.*\b(ai|chat ?gpt|chatbot|bot)\b/, "paste personal details type stored"],
  [/\b(deep ?fakes?|(fake|ai|edited) (videos?|images?|pictures?|photos?|pics?|voices?|nudes?)|nudes?|cloned? .*voice)\b/, "deepfakes synthetic media videos"],
];
export const SYNONYM_WEIGHT = 0.6;

/** Below this, a match rests on one ordinary word: say nothing rather than name the wrong lesson. */
export const MIN_SCORE = 2.6;
/** Passages scoring under this share of the best one are left out too. */
const RELATIVE_FLOOR = 0.4;

/** Words that carry no topic in a question. They still count when a lesson's text is indexed. */
const CHATTER = new Set(
  tokenize(
    "about actually again also answer any anything ask asking because been being best better did does doing doesn don even ever example examples explain get gets getting give gives going good got had has have help here into just know let like look make makes many mean means more much need new not now one other ought out over please put really right said same say says see should show simple simpler some someone something still stuff sure take tell than thanks thank them then there these they thing things think too try two use used using very want way were what whats when where without would write yes yeah",
  ),
);

type Query = Map<string, number>;

/** The query's words and weights: the student's own at 1, the synonyms' at SYNONYM_WEIGHT. */
function toQuery(text: string, weight = 1, into: Query = new Map()): Query {
  const add = (words: string[], w: number) => {
    for (const t of words) into.set(t, Math.max(into.get(t) ?? 0, w));
  };
  const plain = text.toLowerCase().replace(/[\u2018\u2019]/g, "'");
  add(tokenize(plain).filter((t) => !CHATTER.has(t)), weight);
  for (const [re, words] of SYNONYMS) if (re.test(plain)) add(tokenize(words), weight * SYNONYM_WEIGHT);
  return into;
}

export interface ScoredPassage extends Passage {
  score: number;
}

function rank(q: Query, k: number, boostLessonId?: string): ScoredPassage[] {
  const { tokens, df, avgLen } = getIndex();
  const N = PASSAGES.length;
  const scored = PASSAGES.map((p, i) => {
    const toks = tokens[i];
    let score = 0;
    for (const [term, weight] of q) {
      let tf = 0;
      for (const t of toks) if (t === term) tf++;
      if (!tf) continue;
      const n = df.get(term) ?? 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += (weight * idf * tf * (K1 + 1)) / (tf + K1 * (1 - B + B * (toks.length / avgLen)));
    }
    if (score > 0 && boostLessonId && p.lessonId === boostLessonId) score += LESSON_BOOST;
    return { ...p, score };
  }).sort((a, b) => b.score - a.score);
  const floor = Math.max(MIN_SCORE, scored[0].score * RELATIVE_FLOOR);
  return scored.filter((s) => s.score >= floor).slice(0, k);
}

/** The top `k` passages for `query`, best first. Weak matches are left out, so this can be empty. */
export function searchLessons(query: string, k = 4, boostLessonId?: string): ScoredPassage[] {
  const q = toQuery(query);
  // Nothing but everyday words ("Show, don't just tell"): use them, since there is nothing better.
  if (!q.size) for (const t of tokenize(query)) q.set(t, 1);
  return rank(q, k, boostLessonId);
}

const THANKS = /^(ok(ay)?|thanks?( you)?|thx|ty|cool|got it|great|nice|hi|hello|hey|bye|lol)[\s!.]*$/i;
const REFERS_BACK = /\b(it|its|that|this|those|these|they|them|one)\b/i;
const CONTINUES = /^\s*(ok(ay)?,?\s+)?(why|how come|how so|and|but|so|what about|how about|like what|walk me through|is that|are you sure)\b/i;

/** True when a message leans on what came before: "why?", "give me an example", "what about that?" */
export function isFollowUp(question: string): boolean {
  if (THANKS.test(question.trim())) return false;
  const topic = tokenize(question).filter((t) => !CHATTER.has(t));
  if (!topic.length) return true;
  return topic.length <= 3 && (REFERS_BACK.test(question) || CONTINUES.test(question));
}

/**
 * Search for a chat message. A question that finds lessons on its own is searched alone. A follow-up
 * that doesn't takes its topic from the student's last question that had one (and, faintly, the one before).
 */
export function searchForChat(
  question: string,
  earlierQuestions: readonly string[] = [],
  { k = 4, boostLessonId }: { k?: number; boostLessonId?: string } = {},
): ScoredPassage[] {
  const q = toQuery(question);
  const own = rank(q, k, boostLessonId);
  if (own.length || !isFollowUp(question)) return own;
  const topics = earlierQuestions.filter((e) => toQuery(e).size > 0).slice(-2);
  topics.reverse().forEach((e, i) => toQuery(e, i ? 0.25 : 0.9, q));
  return q.size ? rank(q, k, boostLessonId) : [];
}
