import { Suspense } from "react";
import { HeroConsole } from "./hero-console";

/**
 * The hero (DESIGN.md v7): one midnight scene over the neural field. It answers three things at a
 * glance. What it is and who it is for: the headline and one line under it. What to do: one orange
 * button. Beside them (under them on a phone) sits the prompt check, a taste of the course that works
 * right here. The headline is plain server text and the page's largest paint; nothing about it animates.
 */
export function Hero() {
  return (
    <section className="h6-hero" aria-labelledby="hero-h">
      <div className="w6 h6-grid">
        <h1 id="hero-h" className="h6-h1" data-globe-cover="">
          How AI works, and how to use it <span className="h6-under">without cheating</span>.
        </h1>
        {/* Its own hydration boundary: hydrated apart from the rest of the page, in time-sliced steps. */}
        <Suspense>
          <HeroConsole />
        </Suspense>
      </div>
    </section>
  );
}
