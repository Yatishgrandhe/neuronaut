"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { createProgress, mergeProgress, parseProgress, type ProgressState } from "@neuronaut/core";
import { useBrowserValue } from "./hydration";

const KEY = "neuronaut.progress.v1";
const SERVER_STATE = createProgress(new Date(0));

/* A tiny external store over localStorage, read through useBrowserValue (hydration.ts) so server
   HTML and the first client render agree, and the switch to the stored progress is not one long task. */
let cache: ProgressState | null = null;
const listeners = new Set<() => void>();

function read(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? parseProgress(JSON.parse(raw)) : createProgress();
  } catch {
    return createProgress();
  }
}
function getSnapshot(): ProgressState {
  if (!cache) cache = read();
  return cache;
}
function write(s: ProgressState) {
  cache = s;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage full or blocked: progress stays in memory for this visit */
  }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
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
interface Ctx {
  state: ProgressState;
  ready: boolean;
  setState: (s: ProgressState) => void;
  reset: () => void;
  exportJson: () => string;
  /** `before` runs once the file is known to be a real backup, before it is merged in. */
  importJson: (text: string, before?: () => void) => boolean;
}

const ProgressContext = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { value: state, ready } = useBrowserValue(subscribe, getSnapshot, SERVER_STATE);

  useEffect(() => {
    // Ask the browser to keep our data (Safari may otherwise evict it after 7 idle days).
    navigator.storage?.persist?.().catch(() => {});
  }, []);

  const setState = useCallback((s: ProgressState) => write(s), []);

  const value = useMemo<Ctx>(
    () => ({
      state,
      ready,
      setState,
      reset: () => write(createProgress()),
      exportJson: () => JSON.stringify({ app: "neuronaut", exportedAt: new Date().toISOString(), progress: state }, null, 2),
      importJson: (text: string, before?: () => void) => {
        try {
          const parsed = JSON.parse(text);
          const raw = parsed?.app === "neuronaut" ? parsed.progress : parsed;
          if (!raw || (raw.version !== 1 && raw.version !== 2)) return false;
          const incoming = parseProgress(raw);
          before?.();
          // Merge, never overwrite: importing an old backup can't wipe newer progress here.
          write(mergeProgress(read(), incoming));
          return true;
        } catch {
          return false;
        }
      },
    }),
    [state, ready, setState],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

const subscribeNever = () => () => {};

export function useProgress(): Ctx {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used inside <ProgressProvider>");
  // The provider switches to saved progress right after the root hydrates, but sections inside
  // <Suspense> hydrate later and would then read the saved progress while their server HTML shows
  // the first-visit state: a hydration mismatch. Each consumer reports the server state while it is
  // itself hydrating, and the real one straight after.
  const hydrating = useSyncExternalStore(subscribeNever, () => false, () => true);
  const serverCtx = useMemo<Ctx>(() => ({ ...ctx, state: SERVER_STATE, ready: false }), [ctx]);
  return hydrating ? serverCtx : ctx;
}
