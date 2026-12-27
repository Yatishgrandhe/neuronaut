import Link from "next/link";
import { Suspense } from "react";
import { preload } from "react-dom";
import { countWord, courseStats } from "../home-sky/content";
import { StartCta } from "../onboarding/start-cta";
import { HeroLead } from "./hero-lead";
import { HeroStage } from "./hero-stage";

const wide = (ext: string) => [960, 1440, 1920].map((w) => `/hero/turn0-${w}.${ext} ${w}w`).join(", ");
const tall = (ext: string) => [600, 900].map((w) => `/hero/turn0-tall-${w}.${ext} ${w}w`).join(", ");

// A phone gets a square picture of its own. Its scene is soft-lit: the 600 file is sharp enough on most.
const PHONE = "(max-width: 899px)";
const TALL_SIZES = "74vw";

/**
 * The hero (DESIGN.md v8.2): a promise, one orange button, and a small image model built out of card. Show
 * it a card and signals pass from layer to layer until one of three answers lights up; show it a star, which
 * it never learned, and it is wrong. It is a picture first (server HTML); hero-stage.tsx adds the moving
 * version and the buttons. The headline is plain server text and nothing about it animates.
 */
export function Hero() {
  // React does not preload a picture inside <picture>, so it is asked for here, ahead of the styles.
  preload("/hero/turn0-1440.avif", { as: "image", type: "image/avif", media: "(min-width: 900px)", imageSrcSet: wide("avif"), imageSizes: "100vw", fetchPriority: "high" });
  preload("/hero/turn0-tall-600.avif", { as: "image", type: "image/avif", media: PHONE, imageSrcSet: tall("avif"), imageSizes: TALL_SIZES, fetchPriority: "high" });
  return (
    <section className="h6-hero" aria-labelledby="hero-h">
      <div className="w6 h6-in">
        <h1 id="hero-h" className="h6-h1">
          How AI works, and how to use it <span className="h6-under">without cheating</span>.
        </h1>
        <div className="h6-say">
          {/* Its own hydration boundary: hydrated apart from the rest of the page, in time-sliced steps. */}
          <Suspense>
            <HeroLead />
            <div className="h6-act">
              <StartCta className="btn btn-lg" />
              <Link href="/learn" className="h6-all">
                See all {countWord(courseStats.lessons)} lessons
              </Link>
            </div>
          </Suspense>
        </div>
      </div>
      {/* Not in a Suspense of its own: React may send a large one late, and the page below would jump. */}
      <HeroStage>
        <picture>
          <source media={PHONE} type="image/avif" srcSet={tall("avif")} sizes={TALL_SIZES} />
          <source media={PHONE} type="image/webp" srcSet={tall("webp")} sizes={TALL_SIZES} />
          <source type="image/avif" srcSet={wide("avif")} sizes="100vw" />
          <img
            src="/hero/turn0-1440.webp"
            srcSet={wide("webp")}
            sizes="100vw"
            width={1920}
            height={1080}
            alt="A small neural network made of paper. A card with an orange maple leaf stands on the left. Orange strips run from it through three layers of discs to the maple leaf, one of three answer cards on the right."
            fetchPriority="high"
            decoding="async"
          />
        </picture>
      </HeroStage>
    </section>
  );
}
