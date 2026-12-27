import Link from "next/link";
import { Suspense } from "react";
import { preload } from "react-dom";
import { countWord, courseStats } from "../home-sky/content";
import { LoopVideo } from "../loop-video";
import { StartCta } from "../onboarding/start-cta";
import { HeroLead } from "./hero-lead";

const set = (ext: string) => [960, 1440, 1920].map((w) => `/hero/network-${w}.${ext} ${w}w`).join(", ");

// On a phone the scene is cropped and soft-lit: the 960 file is sharp enough and lands sooner.
const SIZES = "(max-width: 899px) 340px, 100vw";

/**
 * The hero (DESIGN.md v8): a promise, one orange button, and a small image model built out of card. A
 * leaf goes in on the left, signals pass from layer to layer, and one of three answers lights up. It is
 * a picture first (server HTML); the moving version of the same shot fades in over it later. The
 * headline is plain server text and nothing about it animates.
 */
export function Hero() {
  // React does not preload a picture inside <picture>, so it is asked for here, ahead of the styles.
  preload("/hero/network-1440.avif", { as: "image", type: "image/avif", imageSrcSet: set("avif"), imageSizes: SIZES, fetchPriority: "high" });
  return (
    <section className="h6-hero" aria-labelledby="hero-h">
      <div className="h6-shot">
        <picture>
          <source type="image/avif" srcSet={set("avif")} sizes={SIZES} />
          <img
            src="/hero/network-1440.webp"
            srcSet={set("webp")}
            sizes={SIZES}
            width={1920}
            height={1080}
            alt="A small neural network made of paper: a card with an orange leaf on the left, twelve white discs joined by strips, and three answer cards on the right."
            fetchPriority="high"
            decoding="async"
          />
        </picture>
        <LoopVideo src="/hero/network" small="/hero/network-sm" label="the background" />
      </div>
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
    </section>
  );
}
