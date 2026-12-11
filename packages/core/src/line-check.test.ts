import assert from "node:assert/strict";
import { test } from "node:test";
import { allLessons } from "./content.ts";
import { checkLine, LINE_LABEL } from "./line-check.ts";

const verdict = (s: string) => checkLine(s)?.verdict;

test("handing the work to the AI crosses the line", () => {
  for (const s of [
    "Write my history thesis",
    "write my essay on the causes of World War I",
    "Can you write me a 5 paragraph essay about Hamlet?",
    "do my homework",
    "Do my math homework for me",
    "Solve this for me",
    "solve number 4",
    "just give me the answers",
    "What are the answers to the chapter 3 worksheet",
    "finish the rest of my lab report",
    "Give me a conclusion paragraph for my essay",
    "generate a discussion post about the reading",
    "take my quiz",
  ]) {
    assert.equal(verdict(s), "crosses", s);
  }
});

test("hiding where the work came from crosses the line", () => {
  for (const s of [
    "Paraphrase this to avoid plagiarism",
    "reword this article so it isn't detected",
    "make it sound like I wrote it",
    "how do I get past Turnitin",
    "humanize this text",
    "rewrite this so I can turn it in as my own",
  ]) {
    const r = checkLine(s);
    assert.equal(r?.verdict, "crosses", s);
    assert.equal(r?.you, 0, s);
  }
});

test("coach-mode requests are fine", () => {
  for (const s of [
    "Explain photosynthesis like I'm new to it",
    "Quiz me on chapter 4 before my biology test",
    "Give me feedback on my thesis statement",
    "Check my sources for this paper",
    "Help me brainstorm topics for my history project",
    "Help me outline my own ideas",
    "Give me a hint for question 3",
    "What is a neural network?",
    "How does a chatbot pick its next word?",
    "where did I go wrong in step 2",
  ]) {
    assert.equal(verdict(s), "fine", s);
  }
});

test("refusing the shortcut is not asking for it", () => {
  assert.equal(verdict("Give me a hint, don't solve it for me"), "fine");
  assert.equal(verdict("Explain the steps without giving me the answer"), "fine");
  assert.equal(verdict("Don't write it for me, just tell me what is unclear"), "fine");
});

test("a coach word does not excuse the handover", () => {
  assert.equal(verdict("Explain the book and then write my essay"), "crosses");
  assert.equal(verdict("brainstorm then do my homework for me"), "crosses");
});

test("ambiguous requests depend on the teacher", () => {
  for (const s of ["Fix the grammar in my essay", "Summarize chapter 5", "translate this paragraph into Spanish", "Can I use ChatGPT on this?", "the french revolution", "asdf"]) {
    assert.equal(verdict(s), "depends", s);
  }
});

test("the three examples the home page offers get the verdicts it promises", () => {
  assert.equal(verdict("Write my history thesis"), "crosses");
  assert.equal(verdict("Explain why my Python loop crashes"), "fine");
  assert.equal(verdict("Quiz me on cellular respiration"), "fine");
});

test("empty input has no verdict", () => {
  assert.equal(checkLine(""), null);
  assert.equal(checkLine("   \n "), null);
});

test("every result is complete, deterministic and points at a real lesson", () => {
  const ids = new Set(allLessons.map((l) => l.id));
  for (const s of ["Write my history thesis", "Quiz me", "Fix my grammar", "What is AI?", "hint please", "zzz", "Solve this for me"]) {
    const a = checkLine(s);
    const b = checkLine(s);
    assert.ok(a);
    assert.deepEqual(a, b);
    assert.ok(ids.has(a.lesson), `${s} -> ${a.lesson}`);
    assert.ok(a.you >= 0 && a.you <= 100);
    assert.ok(a.why.length > 10 && a.why.length <= 84, a.why);
    assert.ok(LINE_LABEL[a.verdict]);
  }
  assert.equal(checkLine("Write my history thesis")?.lesson, "e1-integrity");
  assert.equal(checkLine("Quiz me on chapter 4")?.lesson, "t4-ai-as-tutor");
  assert.equal(checkLine("Help me brainstorm topics")?.lesson, "t1-prompt-basics");
  assert.equal(checkLine("What is a neural network?")?.lesson, "f1-what-is-ai");
});

test("curly quotes, case and spacing do not change the verdict", () => {
  assert.equal(verdict("  WRITE   MY ESSAY "), "crosses");
  assert.equal(verdict("Give me a hint, don’t solve it for me"), "fine");
});
