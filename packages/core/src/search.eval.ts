/**
 * Labelled questions for Ask Pip's lesson search, written the way students type. Each names every
 * lesson that would be a right place to send the student. Used by search.test.ts only.
 *
 * TUNED was used while choosing the synonyms and the score floor. FRESH was written after both were
 * settled, so its hit rate is the fairer number. Neither comes from real students.
 */
export interface Labelled {
  q: string;
  /** Any of these lessons is a correct hit. */
  want: string[];
}

export const TUNED: Labelled[] = [
  { q: "why does chatgpt lie", want: ["f3-how-llms-work", "t3-verify"] },
  { q: "chatgpt gave me a source that doesnt exist", want: ["t3-verify"] },
  { q: "is it made up?? how do i know if its made up", want: ["t3-verify", "f3-how-llms-work"] },
  { q: "is using chatgpt cheating", want: ["e1-integrity", "t4-ai-as-tutor"] },
  { q: "is it plagiarism if i reword what the ai wrote", want: ["e1-integrity"] },
  { q: "can my teacher tell i used ai", want: ["e1-integrity"] },
  { q: "how do i put chatgpt in my works cited", want: ["e2-citing-ai"] },
  { q: "mla for ai", want: ["e2-citing-ai"] },
  { q: "do i have to tell my teacher i used ai", want: ["e1-integrity", "t4-ai-as-tutor"] },
  { q: "what even is a token", want: ["f3-how-llms-work"] },
  { q: "how does chatgpt actually work", want: ["f3-how-llms-work"] },
  { q: "difference between ai and machine learning", want: ["f1-what-is-ai", "f2-learning-from-data"] },
  { q: "is siri ai", want: ["f1-what-is-ai"] },
  { q: "how do they teach the ai stuff", want: ["f2-learning-from-data"] },
  { q: "why is ai bad at math", want: ["f4-limits"] },
  { q: "does ai have feelings", want: ["f4-limits"] },
  { q: "how do i write a better prompt", want: ["t1-prompt-basics"] },
  { q: "what does rctf stand for", want: ["t1-prompt-basics"] },
  { q: "the answer it gave me was too complicated what do i say", want: ["t2-iterate"] },
  { q: "how can i use ai to study for a test without it just giving me the answers", want: ["t4-ai-as-tutor"] },
  { q: "is ai racist", want: ["e3-bias", "f2-learning-from-data"] },
  { q: "is it safe to put my name and address in chatgpt", want: ["e4-privacy-impact", "t1-prompt-basics"] },
  { q: "how do i spot a fake video", want: ["e4-privacy-impact"] },
  { q: "can i trust what chatgpt says", want: ["t3-verify", "f3-how-llms-work"] },
  { q: "does chatgpt save my chats", want: ["e4-privacy-impact"] },
  { q: "why doesnt it know about stuff that happened last week", want: ["f3-how-llms-work", "f4-limits"] },
  { q: "my bot invented a quote", want: ["t3-verify", "f3-how-llms-work"] },
  { q: "will i get in trouble for using ai on my essay", want: ["e1-integrity", "t4-ai-as-tutor"] },
  { q: "whats a deepfake", want: ["e4-privacy-impact"] },
  { q: "how to double check an ai answer", want: ["t3-verify"] },
  { q: "what is few shot", want: ["t2-iterate"] },
  { q: "why did the hiring ai prefer men", want: ["e3-bias"] },
  { q: "can gemini help me with my homework", want: ["t4-ai-as-tutor", "e1-integrity"] },
  { q: "do i need to cite ai if i only used it for ideas", want: ["e2-citing-ai", "e1-integrity"] },
  { q: "how does it learn from pictures", want: ["f2-learning-from-data"] },
  { q: "what should i not type into a chatbot", want: ["e4-privacy-impact", "t1-prompt-basics"] },
  { q: "is a calculator ai", want: ["f1-what-is-ai"] },
  { q: "how do i get it to stop giving boring generic answers", want: ["t1-prompt-basics", "t2-iterate"] },
  { q: "what does generative mean", want: ["f1-what-is-ai"] },
  { q: "are video recommendations on youtube ai", want: ["f1-what-is-ai"] },
  { q: "what happens if the training data is bad", want: ["f2-learning-from-data", "e3-bias"] },
  { q: "does it understand what its saying or just guess the next word", want: ["f3-how-llms-work", "f1-what-is-ai"] },
  { q: "what is ai actually good for", want: ["f4-limits"] },
  { q: "should i give the ai a role", want: ["t1-prompt-basics"] },
  { q: "my first answer sucked what now", want: ["t2-iterate"] },
  { q: "it gave me a statistic, where do i check it", want: ["t3-verify"] },
  { q: "can ai give me feedback on my own essay", want: ["t4-ai-as-tutor"] },
  { q: "my friend turned in an essay chatgpt wrote is that bad", want: ["e1-integrity", "t4-ai-as-tutor"] },
  { q: "what do i write in an ai disclosure", want: ["e1-integrity", "e2-citing-ai"] },
  { q: "should i keep the prompts i used", want: ["e2-citing-ai"] },
  { q: "why does face recognition work worse for some people", want: ["e3-bias", "f2-learning-from-data"] },
  { q: "someone made a fake nude of a girl at my school with ai", want: ["e4-privacy-impact"] },
  { q: "is netflix picking shows for me ai", want: ["f1-what-is-ai"] },
  { q: "what's the difference between training and testing a model", want: ["f2-learning-from-data"] },
  { q: "how come it sounds so sure when its wrong", want: ["f3-how-llms-work", "f1-what-is-ai"] },
  { q: "can ai replace doctors", want: ["f4-limits", "e3-bias"] },
  { q: "what format should i ask for", want: ["t1-prompt-basics"] },
  { q: "how do i get it to show me what it left out", want: ["t2-iterate"] },
  { q: "is wikipedia better than chatgpt", want: ["t3-verify"] },
  { q: "how do i get unstuck on a math problem without cheating", want: ["t4-ai-as-tutor"] },
  { q: "my school says no ai at all what now", want: ["e1-integrity", "t4-ai-as-tutor"] },
  { q: "do i cite chatgpt like a website", want: ["e2-citing-ai"] },
  { q: "is it fair to use ai to decide who gets suspended", want: ["e3-bias"] },
  { q: "can openai read what i write", want: ["e4-privacy-impact"] },
  { q: "someone sent me a video of a celebrity saying something crazy", want: ["e4-privacy-impact"] },
  { q: "does it search the internet", want: ["f3-how-llms-work", "f1-what-is-ai"] },
];

export const FRESH: Labelled[] = [
  { q: "is autocorrect ai or nah", want: ["f1-what-is-ai"] },
  { q: "how many examples does it need to learn", want: ["f2-learning-from-data"] },
  { q: "why do i get a different answer every time i ask", want: ["f3-how-llms-work"] },
  { q: "whats ai terrible at", want: ["f4-limits"] },
  { q: "can you give me a prompt for making flashcards", want: ["t1-prompt-basics", "t4-ai-as-tutor"] },
  { q: "how do i make it sound more like me", want: ["t2-iterate"] },
  { q: "the journal it told me about has no results on google", want: ["t3-verify"] },
  { q: "how can i use it to practice spanish", want: ["t4-ai-as-tutor"] },
  { q: "is grammarly allowed", want: ["e1-integrity"] },
  { q: "what do i put for the author if chatgpt wrote it", want: ["e2-citing-ai"] },
  { q: "why are all the ceo pictures white guys", want: ["e3-bias"] },
  { q: "someone cloned my moms voice to ask for money", want: ["e4-privacy-impact"] },
];

/** Nothing in the lessons answers these, so no lesson should be named as the source. */
export const OFF_TOPIC: string[] = [
  "who won the super bowl",
  "what's a good recipe for banana bread",
  "tell me a joke",
  "how do i ask someone to prom",
  "what is the powerhouse of the cell",
  "when did world war 2 end",
  "how tall is mount everest",
  "hi",
  "what's the weather tomorrow",
  "thanks!",
];

/** Follow-ups that only make sense with the earlier questions. */
export const FOLLOW_UPS: { before: string[]; q: string; want: string[] }[] = [
  { before: ["What is a hallucination?"], q: "why?", want: ["f3-how-llms-work"] },
  { before: ["How do I cite ChatGPT in MLA?"], q: "give me an example", want: ["e2-citing-ai"] },
  { before: ["What is lateral reading?"], q: "how do i do that", want: ["t3-verify"] },
  { before: ["What is RCTF?", "why?"], q: "can you explain it simpler", want: ["t1-prompt-basics"] },
  { before: ["What is a token?"], q: "ok now how do i spot a deepfake", want: ["e4-privacy-impact"] },
];
