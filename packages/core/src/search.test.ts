import { test } from "node:test";
import assert from "node:assert/strict";
import { allLessons } from "./content.ts";
import { isFollowUp, MIN_SCORE, PASSAGES, searchForChat, searchLessons, tokenize } from "./search.ts";
import { FOLLOW_UPS, FRESH, OFF_TOPIC, TUNED, type Labelled } from "./search.eval.ts";

test("every lesson passage is searchable", () => {
  assert.equal(PASSAGES.length, allLessons.reduce((n, l) => n + l.cards.length + l.exercises.length, 0));
});

test("each idea card's own title finds its lesson first (retrieval hit rate)", () => {
  let hits = 0, total = 0;
  const misses: string[] = [];
  for (const l of allLessons)
    for (const c of l.cards) {
      total++;
      const top = searchLessons(c.title, 1)[0];
      if (top?.lessonId === l.id) hits++;
      else misses.push(`${c.title} -> ${top?.lessonId}`);
    }
  // Card titles are short, so a few can fairly match a sibling lesson. Require 80% top-1 and
  // 100% in the top 4 (what Pip actually reads).
  assert.ok(hits / total >= 0.8, `top-1 ${hits}/${total}: ${misses.join("; ")}`);
  for (const l of allLessons)
    for (const c of l.cards) assert.ok(searchLessons(c.title, 4).some((p) => p.lessonId === l.id), c.title);
});

test("student-style questions reach the right lesson", () => {
  const cases: [string, string][] = [
    ["why do chatbots make up fake sources and citations", "verification"],
    ["is it cheating to use AI for my homework", "integrity"],
    ["how should I cite ChatGPT in my essay", "citing"],
    ["what is a token", "chatbot"],
  ];
  for (const [q, want] of cases) {
    const top = searchLessons(q, 4).map((p) => `${p.lessonId} ${p.lesson}`.toLowerCase());
    assert.ok(top.some((t) => t.includes(want)), `${q} -> ${top.join(" | ")}`);
  }
});

test("stemming joins word forms", () => {
  assert.deepEqual(tokenize("sources source"), tokenize("source sources"));
  assert.equal(tokenize("citing")[0], tokenize("cite")[0]);
  assert.equal(tokenize("citations")[0], tokenize("citation")[0]);
});

test("search is deterministic, ignores stopwords, and returns nothing for gibberish", () => {
  assert.deepEqual(searchLessons("what is a token"), searchLessons("what is a token"));
  assert.deepEqual(tokenize("What is the AI?"), []);
  assert.deepEqual(searchLessons("zzqx flurble"), []);
});

test("the current lesson is preferred when it matches", () => {
  const l = allLessons[5];
  const q = l.cards[0].title;
  assert.equal(searchLessons(q, 1, l.id)[0].lessonId, l.id);
});

function hitRate(set: readonly Labelled[]) {
  const got = set.map((c) => ({ ...c, ids: searchLessons(c.q, 4).map((p) => p.lessonId) }));
  return {
    top1: got.filter((c) => c.want.includes(c.ids[0])).length / set.length,
    top4: got.filter((c) => c.ids.some((id) => c.want.includes(id))).length / set.length,
    misses: got.filter((c) => !c.ids.some((id) => c.want.includes(id))).map((c) => `${c.q} -> ${c.ids}`).join("; "),
  };
}

test("labelled student questions find the right lesson", () => {
  // Before synonyms: 31/66 first, 54/66 in the top 4. After: 57/66 and 65/66.
  const r = hitRate(TUNED);
  assert.ok(r.top1 >= 0.85, `top-1 ${r.top1}`);
  assert.ok(r.top4 >= 0.97, `top-4 ${r.top4}: ${r.misses}`);
});

test("questions the synonyms were not written for mostly still work", () => {
  // Never tuned against, so this is the honest number: 7/12 first, 8/12 in the top 4.
  const r = hitRate(FRESH);
  assert.ok(r.top4 >= 0.6, `top-4 ${r.top4}: ${r.misses}`);
});

test("off-topic messages name no lesson, even mid-conversation", () => {
  for (const q of OFF_TOPIC) assert.deepEqual(searchLessons(q), [], q);
  for (const q of ["thanks!", "who won the super bowl", "ok"]) assert.deepEqual(searchForChat(q, ["What is a hallucination?"]), [], q);
});

test("follow-ups keep the topic of the earlier question", () => {
  for (const f of FOLLOW_UPS) assert.ok(f.want.includes(searchForChat(f.q, f.before)[0]?.lessonId), f.q);
  assert.equal(isFollowUp("why?"), true);
  assert.equal(isFollowUp("What is lateral reading?"), false);
  assert.deepEqual(searchForChat("why?", []), []);
});

test("every match is at or above the floor, best first", () => {
  const r = searchLessons("why do chatbots invent citations", 8);
  assert.ok(r.length > 0);
  r.forEach((p, i) => assert.ok(p.score >= MIN_SCORE && (i === 0 || p.score <= r[i - 1].score)));
});
