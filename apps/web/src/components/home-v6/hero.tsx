import Link from "next/link";
import { Suspense } from "react";
import { countWord, courseStats } from "../home-sky/content";
import { Scene } from "../scene";
import { StartCta } from "../onboarding/start-cta";
import { HeroLead } from "./hero-lead";
import { LightDraw } from "./light-draw";

/**
 * The hero (DESIGN.md v13): everything on one centre line. The promise, one orange button, then one large picture of a
 * dark room, which is the instrument: draw on it with light and watch a real network read it.
 * The headline is plain server text and nothing about it animates on load.
 */
export function Hero() {
  return (
    <section className="h6-hero" aria-labelledby="hero-h">
      <div className="w6 h6-in">
        <div className="h6-copy">
          <h1 id="hero-h" className="h6-h1">
            How AI works, and how to use it <span className="h6-under">without cheating</span>.
          </h1>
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
        <LightDraw>
          <Scene name="table" priority travel={0.6} sizes="(min-width: 1360px) 1200px, 100vw" className="h6-room" />
        </LightDraw>
      </div>
    </section>
  );
}
