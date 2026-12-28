/**
 * The boot contract (components/loader.tsx draws the screen, app/boot.css styles it).
 *
 * On every full page load the inline script sets <html data-boot="on"> before first paint. While it is
 * set, every CSS animation outside the loader is paused. It is removed, and `nn:ready` fires on window,
 * the moment the reveal starts (with a timer fallback, so it always happens). Without JavaScript, with
 * reduced motion and on client navigations it is never set.
 *
 * Script-driven entrances (timers, Web Animations, canvas loops, observers) start through `whenReady`.
 */
export function whenReady(cb: () => void): () => void {
  if (typeof document === "undefined") return () => {};
  if (document.documentElement.getAttribute("data-boot") !== "on") {
    cb();
    return () => {};
  }
  const run = () => cb();
  window.addEventListener("nn:ready", run, { once: true });
  return () => window.removeEventListener("nn:ready", run);
}
