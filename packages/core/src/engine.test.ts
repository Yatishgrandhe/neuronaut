import { test } from "node:test";
import assert from "node:assert/strict";
import { allLessons, modules } from "./content.ts";
import { checkAnswer } from "./check.ts";
import {
  completeLesson,
  completeReview,
  completeTestOut,
  mergeProgress,
  parseProgress,
  TEST_OUT_SIZE,
  TEST_OUT_XP,
  testOutQuestions,
  createProgress,
  dueReviewKeys,
  isLessonUnlocked,
  levelForXp,
  levelProgress,
  MAX_FREEZES,
  recentDays,
  visibleStreak,
  weekDays,
  weekXp,
} from "./engine.ts";

const d = (s: string) => new Date(`${s}T12:00:00`);
const lesson = allLessons[0];
const allRight = lesson.exercises.map((e) => ({ exerciseId: e.id, correct: true, retried: false }));

test("content is well formed", () => {
  assert.equal(modules.length, 3);
  const ids = new Set<string>();
  for (const l of allLessons) {
    assert.ok(!ids.has(l.id), `duplicate ${l.id}`);
    ids.add(l.id);
    assert.ok(l.exercises.length >= 4);
    for (const e of l.exercises) {
      if (e.kind === "choice") assert.ok(e.answer < e.options.length, `${l.id}:${e.id}`);
      if (e.kind === "order") assert.ok(e.answer.every((i) => i < e.tiles.length), `${l.id}:${e.id}`);
    }
  }
});

test("levels", () => {
  assert.equal(levelForXp(0), 1);
  assert.equal(levelForXp(99), 1);
  assert.equal(levelForXp(100), 2);
  assert.equal(levelForXp(300), 3);
});

test("perfect lesson awards XP, badges, streak", () => {
  const { state, events, accuracy } = completeLesson(createProgress(), lesson, allRight, d("2026-11-20"));
  assert.equal(accuracy, 1);
  assert.equal(state.xp, 5 * 10 + 15 + 10);
  assert.ok(state.badges["first-step"]);
  assert.ok(state.badges["flawless"]);
  assert.equal(state.streak.current, 1);
  assert.ok(events.some((e) => e.type === "badge"));
});

test("streak freeze covers one missed day", () => {
  let s = completeLesson(createProgress(), lesson, allRight, d("2026-11-20")).state;
  s = completeLesson(s, lesson, allRight, d("2026-11-22")).state; // missed 21st
  assert.equal(s.streak.current, 2);
  assert.equal(s.streak.freezes, 0);
  s = completeLesson(s, lesson, allRight, d("2026-11-25")).state; // missed 23rd, 24th
  assert.equal(s.streak.current, 1);
  assert.equal(visibleStreak(s, "2026-11-25"), 1);
});

test("missed items enter review and leave after correct answers", () => {
  const results = lesson.exercises.map((e, i) => ({ exerciseId: e.id, correct: i !== 0, retried: i === 0 }));
  let s = completeLesson(createProgress(), lesson, results, d("2026-11-20")).state;
  const due = dueReviewKeys(s, "2026-11-20");
  assert.deepEqual(due, [`${lesson.id}:${lesson.exercises[0].id}`]);
  s = completeReview(s, [{ key: due[0], correct: true }], d("2026-11-20")).state;
  assert.equal(dueReviewKeys(s, "2026-11-20").length, 0);
  assert.equal(dueReviewKeys(s, "2026-11-23").length, 1);
});

test("lessons unlock in order within a module", () => {
  const s = createProgress();
  assert.ok(isLessonUnlocked(s, modules[0].lessons[0].id));
  assert.ok(!isLessonUnlocked(s, modules[0].lessons[1].id));
  assert.ok(isLessonUnlocked(s, modules[1].lessons[0].id));
});

test("answer checking", () => {
  for (const l of allLessons)
    for (const e of l.exercises) {
      if (e.kind === "choice") assert.ok(checkAnswer(e, { kind: "choice", index: e.answer }));
      if (e.kind === "truefalse") assert.ok(checkAnswer(e, { kind: "truefalse", value: e.answer }));
      if (e.kind === "order") assert.ok(checkAnswer(e, { kind: "order", sequence: e.answer }));
      if (e.kind === "match") assert.ok(checkAnswer(e, { kind: "match", pairs: e.pairs.map((_, i) => [i, i]) }));
    }
});

test("wrong answers are rejected for every question type", () => {
  for (const l of allLessons)
    for (const e of l.exercises) {
      if (e.kind === "choice") assert.ok(!checkAnswer(e, { kind: "choice", index: (e.answer + 1) % e.options.length }));
      if (e.kind === "truefalse") assert.ok(!checkAnswer(e, { kind: "truefalse", value: !e.answer }));
      if (e.kind === "order" && e.answer.length > 1) assert.ok(!checkAnswer(e, { kind: "order", sequence: [...e.answer].reverse() }));
      if (e.kind === "match" && e.pairs.length > 1) assert.ok(!checkAnswer(e, { kind: "match", pairs: e.pairs.map((_, i) => [i, (i + 1) % e.pairs.length]) }));
      assert.ok(!checkAnswer(e, { kind: "truefalse", value: true }) || e.kind === "truefalse", "wrong answer kind is never right");
    }
});

test("repeat runs earn half XP; level progress adds up", () => {
  const first = completeLesson(createProgress(), lesson, allRight, d("2026-11-20")).state;
  const again = completeLesson(first, lesson, allRight, d("2026-11-20")).state;
  assert.equal(again.xp - first.xp, Math.round((5 * 10 + 15 + 10) / 2));
  assert.equal(again.lessons[lesson.id].attempts, 2);
  const { level, into, span } = levelProgress(250);
  assert.deepEqual([level, into, span], [2, 150, 200]);
});

test("a seven-day streak earns a freeze, capped at two", () => {
  let s = createProgress();
  for (let i = 0; i < 21; i++) {
    const day = new Date(Date.UTC(2026, 10, 1 + i, 12));
    s = completeLesson(s, lesson, allRight, new Date(`${day.toISOString().slice(0, 10)}T12:00:00`)).state;
  }
  assert.equal(s.streak.current, 21);
  assert.equal(s.streak.freezes, MAX_FREEZES);
  assert.ok(s.badges["streak-7"]);
});

test("week XP counts from Monday only", () => {
  let s = completeLesson(createProgress(), lesson, allRight, d("2026-11-22")).state; // Sunday
  s = completeLesson(s, allLessons[1], allLessons[1].exercises.map((e) => ({ exerciseId: e.id, correct: true, retried: false })), d("2026-11-23")).state; // Monday
  assert.equal(weekXp(s, d("2026-11-23")), s.history["2026-11-23"]);
  assert.equal(recentDays(s, 7, d("2026-11-23")).length, 7);
});

test("the review queue never contains a mastered item", () => {
  const results = lesson.exercises.map((e, i) => ({ exerciseId: e.id, correct: true, retried: i === 0 }));
  let s = completeLesson(createProgress(), lesson, results, d("2026-11-01")).state;
  const key = `${lesson.id}:${lesson.exercises[0].id}`;
  const days = ["2026-11-01", "2026-11-02", "2026-11-05", "2026-11-12", "2026-11-28"];
  for (const day of days) {
    assert.ok(dueReviewKeys(s, day).includes(key), `due on ${day}`);
    s = completeReview(s, [{ key, correct: true }], d(day)).state;
  }
  assert.equal(s.review[key], undefined, "five right answers in a row = mastered");
});

test("the week chart and the week total always agree", () => {
  let s = createProgress();
  for (const day of ["2026-11-19", "2026-11-21", "2026-11-22", "2026-11-23", "2026-11-25"]) s = completeLesson(s, lesson, allRight, d(day)).state;
  for (const now of ["2026-11-25", "2026-11-26", "2026-11-29"]) {
    const days = weekDays(s, d(now));
    assert.equal(days[0].day, "2026-11-23", "the week starts on Monday");
    assert.equal(days.reduce((n, x) => n + x.xp, 0), weekXp(s, d(now)), now);
    assert.ok(days.every((x) => !x.future || x.xp === 0));
  }
});

test("test-out: three questions from a unit's later lessons, each with one answer", () => {
  for (const m of modules) {
    const qs = testOutQuestions(m.id);
    assert.equal(qs.length, TEST_OUT_SIZE);
    for (const q of qs) {
      assert.ok(q.exercise.kind === "choice" || q.exercise.kind === "truefalse");
      assert.notEqual(q.lessonId, m.lessons[0].id);
    }
  }
  assert.deepEqual(testOutQuestions("nope"), []);
});

test("test-out: passing opens every lesson in the unit, pays XP once, earns Jump Ahead", () => {
  const m = modules[1];
  const s0 = createProgress(d("2026-03-02"));
  assert.equal(isLessonUnlocked(s0, m.lessons[2].id), false);
  const fail = completeTestOut(s0, m.id, 1, d("2026-03-02"));
  assert.equal(fail.passed, false);
  assert.equal(fail.state, s0);
  const pass = completeTestOut(s0, m.id, 2, d("2026-03-02"));
  assert.equal(pass.passed, true);
  for (const l of m.lessons) assert.equal(isLessonUnlocked(pass.state, l.id), true);
  assert.equal(pass.state.xp, TEST_OUT_XP);
  assert.equal(Object.keys(pass.state.lessons).length, 0, "lessons are opened, not marked done");
  assert.ok(pass.state.badges["jump-ahead"]);
  assert.equal(pass.state.streak.current, 1, "a test-out counts as learning today");
  const again = completeTestOut(pass.state, m.id, 3, d("2026-03-03"));
  assert.equal(again.state.xp, TEST_OUT_XP, "no second payout");
  // Other units stay in order.
  assert.equal(isLessonUnlocked(pass.state, modules[2].lessons[2].id), false);
});

test("test-out survives save, load and merge", () => {
  const m = modules[2];
  const passed = completeTestOut(createProgress(d("2026-03-02")), m.id, 3, d("2026-03-02")).state;
  const loaded = parseProgress(JSON.parse(JSON.stringify(passed)));
  assert.ok(loaded.testedOut[m.id]);
  assert.deepEqual(parseProgress({ ...passed, testedOut: { bogus: "x", [m.id]: 5 } }).testedOut, {});
  const merged = mergeProgress(createProgress(d("2026-03-01")), loaded);
  assert.ok(merged.testedOut[m.id]);
  // An old save without the field loads with none.
  const { testedOut: _drop, ...old } = passed;
  assert.deepEqual(parseProgress(old).testedOut, {});
});

test("mastery seals: finishing their lesson earns them", () => {
  const lesson = allLessons.find((l) => l.id === "t1-prompt-basics")!;
  const results = lesson.exercises.map((e) => ({ exerciseId: e.id, correct: true, retried: false }));
  const r = completeLesson(createProgress(d("2026-03-02")), lesson, results, d("2026-03-02"));
  assert.ok(r.state.badges["coach-mode"]);
  assert.equal(r.state.badges["token-explorer"], undefined);
});

test("match: tiles with the same words are interchangeable, tiles with different words are not", () => {
  const ex = allLessons.flatMap((l) => l.exercises).find((e) => e.kind === "match" && e.pairs[0][1] === e.pairs[2]?.[1]);
  assert.ok(ex && ex.kind === "match");
  assert.ok(checkAnswer(ex, { kind: "match", pairs: [[0, 2], [1, 1], [2, 0], [3, 3]] }));
  assert.ok(!checkAnswer(ex, { kind: "match", pairs: [[0, 1], [1, 0], [2, 2], [3, 3]] }));
});
