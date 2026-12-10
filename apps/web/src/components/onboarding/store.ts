"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Why the learner is here (step 2). */
export type GoalId = "how" | "school" | "line" | "curious";
/** How much they use AI tools now (step 3). */
export type UsageId = "never" | "sometimes" | "daily";
/** One warm-up answer. It lives only here: never in progress, XP, streak or review. */
export type WarmupAnswer = { lessonId: string; questionId: string; pick: number; correct: boolean };

export type OnboardingState = {
  done: boolean;
  goal: GoalId | null;
  usage: UsageId | null;
  warmup: WarmupAnswer[];
  /** ISO time setup was finished or skipped. */
  at: string | null;
  skipped?: boolean;
};

/** Read by the inline script in app/start/page.tsx too: keep the two in step. */
export const ONBOARDING_KEY = "neuronaut.onboarding.v1";
export const EMPTY: OnboardingState = { done: false, goal: null, usage: null, warmup: [], at: null };

const GOALS: GoalId[] = ["how", "school", "line", "curious"];
const USAGE: UsageId[] = ["never", "sometimes", "daily"];

function parse(raw: unknown): OnboardingState {
  if (!raw || typeof raw !== "object") return EMPTY;
  const r = raw as Record<string, unknown>;
  const warmup = Array.isArray(r.warmup)
    ? r.warmup.flatMap((w): WarmupAnswer[] => {
        if (!w || typeof w !== "object") return [];
        const a = w as Record<string, unknown>;
        return typeof a.lessonId === "string" && typeof a.questionId === "string" && typeof a.pick === "number"
          ? [{ lessonId: a.lessonId, questionId: a.questionId, pick: a.pick, correct: a.correct === true }]
          : [];
      })
    : [];
  return {
    done: r.done === true,
    goal: GOALS.includes(r.goal as GoalId) ? (r.goal as GoalId) : null,
    usage: USAGE.includes(r.usage as UsageId) ? (r.usage as UsageId) : null,
    warmup,
    at: typeof r.at === "string" ? r.at : null,
    skipped: r.skipped === true || undefined,
  };
}

/* The same tiny external store as components/progress.tsx: a cached snapshot over localStorage,
   read through useSyncExternalStore so the server HTML and the first client render agree. */
let cache: OnboardingState | null = null;
const listeners = new Set<() => void>();

function read(): OnboardingState {
  try {
    const raw = localStorage.getItem(ONBOARDING_KEY);
    return raw ? parse(JSON.parse(raw)) : EMPTY;
  } catch {
    return EMPTY;
  }
}
function getSnapshot(): OnboardingState {
  if (!cache) cache = read();
  return cache;
}
function write(s: OnboardingState) {
  cache = s;
  try {
    localStorage.setItem(ONBOARDING_KEY, JSON.stringify(s));
  } catch {
    /* storage full or blocked: the answers stay in memory for this visit */
  }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === ONBOARDING_KEY || e.key === null) {
      cache = read();
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}
const noop = () => () => {};

/**
 * The setup answers kept in this browser. `ready` is false on the server and during hydration,
 * so callers can draw the first-visit version first and swap after mount.
 */
export function useOnboarding() {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const update = useCallback((patch: Partial<OnboardingState>) => write({ ...getSnapshot(), ...patch }), []);
  const finish = useCallback((patch: Partial<OnboardingState> = {}) => {
    const now = getSnapshot();
    write({ ...now, ...patch, done: true, at: now.done && now.at ? now.at : new Date().toISOString() });
  }, []);
  return { state, ready, update, finish };
}

/* The home hero asks the first setup question ("What brings you here?"). When it is answered there,
   /start should open on the step after it instead of asking again. This is the hand-off: a
   module-level note that lives for one client-side navigation, not a storage key. A hard load of
   /start starts at step 1 as always. */
let entryFromHero = false;
/** Called by the hero's goal tiles, after the goal has been saved. */
export const markHeroEntry = () => {
  entryFromHero = true;
};
/** True if this visit arrived from the hero's goal question. Pure: safe to read while rendering. */
export const cameFromHero = () => entryFromHero;
export const clearHeroEntry = () => {
  entryFromHero = false;
};
