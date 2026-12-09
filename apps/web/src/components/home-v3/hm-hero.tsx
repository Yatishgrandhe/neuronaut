import Link from "next/link";
import { Check, Flame, Zap } from "lucide-react";
import { XP } from "@neuronaut/core";
import { Pip } from "../Pip";
import { courseStats, first, firstLessonHref, heroQuestion } from "../home-sky/content";
import { HomeQuestion } from "../home-sky/home-question";

/** Four-point star, the page's one "space" ornament. Decorative. */
export function Star({ className = "" }: { className?: string }) {
  return (
    <svg className={`hm-star ${className}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 0c1.2 6.3 5.7 10.8 12 12-6.3 1.2-10.8 5.7-12 12-1.2-6.3-5.7-10.8-12-12 6.3-1.2 10.8-5.7 12-12z" fill="currentColor" />
    </svg>
  );
}

const FACTS = ["Free", "No account", "Progress stays on your device"];

/**
 * Home hero: the promise on the left, a real answerable question on the right.
 * Server-rendered and static at first paint; the only client code is the question card and Pip.
 */
export function HmHero() {
  return (
    <section className="hm-hero" aria-labelledby="hero-h">
      <div className="wrap hm-hero-grid">
        <div className="hm-hero-copy">
          <p className="eyebrow">
            For high schoolers · {courseStats.units} units · {courseStats.lessons} lessons
          </p>
          <h1 id="hero-h" className="t-display">
            Learn how AI <em>really</em> works. Use it without cheating.
          </h1>
          <p className="t-lead hm-hero-sub">Short lessons on how chatbots work, how to prompt them, and where the line is for school.</p>
          <div className="hm-actions">
            <Link id="hero-cta" href={firstLessonHref} className="btn btn-primary btn-lg">
              Start lesson 1 <span className="hm-cta-meta">{first.minutes} min</span>
            </Link>
            <Link href="/ask" className="btn btn-ghost btn-lg">
              Ask Pip a question
            </Link>
          </div>
          <ul className="hm-hero-facts">
            {FACTS.map((f) => (
              <li key={f}>
                <Check size={20} strokeWidth={2.6} aria-hidden /> {f}
              </li>
            ))}
          </ul>
        </div>

        <div className="hm-stage">
          <div className="hm-deco" aria-hidden="true">
            <span className="hm-orb hm-orb-a" />
            <span className="hm-orb hm-orb-b" />
            <Star className="hm-star-1" />
            <Star className="hm-star-2" />
            <Star className="hm-star-3" />
            <Star className="hm-star-4" />
            <Star className="hm-star-5" />
          </div>
          <div className="hm-card">
            <HomeQuestion q={heroQuestion} variant="hero" />
          </div>
          <p className="bubble hm-bubble">Try one. No sign-up.</p>
          <Pip pose="wave" size={132} className="hm-hero-pip pip-float" />
          <div className="hm-deco hm-deco-front" aria-hidden="true">
            <span className="chip chip-streak hm-float hm-float-a" data-on="true">
              <Flame strokeWidth={2.4} /> 3
            </span>
            <span className="chip chip-xp hm-float hm-float-b">
              <Zap strokeWidth={2.4} /> +{XP.correctFirstTry} XP
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
