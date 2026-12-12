import { Suspense } from "react";
import { HeroConsole } from "./hero-console";

/**
 * The hero (DESIGN.md v6.2, "Neural field"): one dark midnight scene, full bleed. One centred column,
 * top to bottom: headline, subline, the prompt bar, the goal chips and the verdict card, all over a
 * neural field that fills the hero behind them and reshapes itself for each verdict.
 * The headline is plain server text and the page's largest paint; nothing about it animates.
 * "without cheating" carries the one hand-drawn underline on the page. Everything under it is one
 * client island (hero-console.tsx); the field's drawing code is loaded after first paint.
 */
export function Hero() {
  return (
    <>
      <section className="h6-hero" aria-labelledby="hero-h">
        <div className="w6 h6-col">
          <h1 id="hero-h" className="h6-h1" data-globe-cover="">
            How AI works, and how to use it{" "}
            <span className="h6-under">without cheating</span>.
          </h1>
        </div>
        {/* Its own hydration boundary: hydrated apart from the rest of the page, in time-sliced steps. */}
        <Suspense>
          <HeroConsole />
        </Suspense>
      </section>
      {/* The scene's soft bottom edge: midnight into the white page. */}
      <div className="h6-fade" aria-hidden="true" />
    </>
  );
}
