import Link from "next/link";
import { Suspense } from "react";
import { countWord, courseStats } from "../home-sky/content";
import { Scene } from "../scene";
import { StartCta } from "../onboarding/start-cta";
import { HeroLead } from "./hero-lead";
import { NextWord } from "./next-word";

/**
 * The hero (DESIGN.md v9, v10): one centred column that fits one screen. The promise, one orange button, and the
 * course's two halves in one toy: pick the next word the way a chatbot does, and see whether the request you
 * end up with crosses the line. It stands on a table in the evening room the rest
 * of the page travels through. The headline is plain server text and nothing about it animates.
 */
export function Hero() {
  return (
    <section className="h6-hero" aria-labelledby="hero-h">
      <Scene name="table" priority travel={0.35} className="h6-room" />
      <div className="w6 h6-in">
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
        <NextWord />
      </div>
    </section>
  );
}
