"use client";

import { useEffect, useState } from "react";

type Core = typeof import("@neuronaut/core");
let loading: Promise<Core> | null = null;
let ready: Core | null = null;

/** The lesson library is large, so it is fetched once, after the page is up. A failed fetch can be tried again. */
export function loadCore(): Promise<Core> {
  return (loading ??= import("@neuronaut/core").then(
    (c) => (ready = c),
    (e) => {
      loading = null;
      throw e;
    },
  ));
}

/** The lesson library, or null until it has arrived. */
export function useCore(): Core | null {
  const [core, setCore] = useState<Core | null>(ready);
  useEffect(() => {
    if (core) return;
    let live = true;
    loadCore().then(
      (c) => live && setCore(() => c),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [core]);
  return core;
}
