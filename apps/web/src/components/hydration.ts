"use client";

import { startTransition, useEffect, useState, useSyncExternalStore } from "react";

/* Browser-only values (progress, the setup answers) can't be in the server HTML, so a component
   first draws the server's placeholder and switches once it is running in the browser.

   useSyncExternalStore does that switch as a forced synchronous re-render straight after hydration.
   On a page with several islands that was one long main-thread task: the sync update also dragged
   every not-yet-hydrated <Suspense> section into the same task. Here the switch is a transition
   instead, so React does it in small slices and the sections hydrate one by one.

   The one thing useSyncExternalStore knows that userland can't is whether THIS render is a
   hydration (or server) render, or a fresh mount in the browser (a client-side navigation), where
   the real value must be used from the first render or the placeholder would flash. So it is still
   called, with two identical snapshots (it never schedules anything), only to learn which of its two
   getters React picks: the server getter is called exactly when rendering on the server or hydrating. */
let hydrationRender = false;
const subscribeNever = () => () => {};
const onClient = () => {
  hydrationRender = false;
  return 0;
};
const onServer = () => {
  hydrationRender = true;
  return 0;
};

/**
 * A value read from a browser store. Server render and hydration: `placeholder`. Then the real
 * value, switched in as a transition. A component mounted later in the browser gets the real value
 * at once. Afterwards it follows the store through `subscribe`.
 */
export function useBrowserValue<T>(subscribe: (onChange: () => void) => () => void, read: () => T, placeholder: T): { value: T; ready: boolean } {
  useSyncExternalStore(subscribeNever, onClient, onServer);
  const [snap, setSnap] = useState(() => (hydrationRender ? { value: placeholder, ready: false } : { value: read(), ready: true }));
  useEffect(() => {
    const sync = () => setSnap((s) => (s.ready && Object.is(s.value, read()) ? s : { value: read(), ready: true }));
    startTransition(sync);
    return subscribe(sync);
  }, [subscribe, read]);
  return snap;
}
