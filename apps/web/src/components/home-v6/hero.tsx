import { Suspense } from "react";
import { HeroConsole } from "./hero-console";

/**
 * The hero (DESIGN.md v6, "Centred hero"): one centred column, top to bottom: headline, subline,
 * the prompt bar, the goal chips, and the verdict card, which sits across the horizon of the globe
 * that rises from the hero's bottom edge.
 * The headline is plain server text and the page's largest paint; nothing about it animates.
 * "without cheating" carries the one hand-drawn underline on the page. Everything under it is one
 * client island (hero-console.tsx); the globe's drawing code is loaded after first paint.
 */
export function Hero() {
  return (
    <section className="h6-hero" aria-labelledby="hero-h">
      {/* The NASA sunrise behind the hero. A real <img> in the HTML, not a CSS background, so the
          browser finds it in the first bytes and fetches it at once (it is often the largest paint). */}
      <picture className="h6-hero-bg">
        {/* Phones: no photo (a narrow screen has no empty sides to fill, and the extra request would
            make it the largest paint on a slow connection). An empty 1x1 GIF, no network; CSS draws a glow. */}
        <source media="(max-width: 767px)" srcSet="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />
        <source
          media="(min-width: 768px)"
          type="image/avif"
          srcSet="/hero/iss-sunrise-960.avif 960w, /hero/iss-sunrise-1600.avif 1600w, /hero/iss-sunrise-2560.avif 2560w"
          sizes="100vw"
        />
        <img
          src="/hero/iss-sunrise-1600.webp"
          srcSet="/hero/iss-sunrise-960.webp 960w, /hero/iss-sunrise-1600.webp 1600w, /hero/iss-sunrise-2560.webp 2560w"
          sizes="100vw"
          width={2560}
          height={1707}
          alt=""
          fetchPriority="high"
          decoding="async"
        />
      </picture>
      <div className="w6 h6-col">
        <h1 id="hero-h" className="h6-h1">
          How AI works, and how to use it <span className="h6-under">without cheating</span>.
        </h1>
      </div>
      {/* Its own hydration boundary: hydrated apart from the rest of the page, in time-sliced steps. */}
      <Suspense>
        <HeroConsole />
      </Suspense>
    </section>
  );
}
