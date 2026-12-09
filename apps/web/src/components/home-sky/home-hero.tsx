import type { ReactNode } from "react";
import Link from "next/link";
import { courseStats, first, firstLessonHref, heroQuestion } from "./content";
import { HomeQuestion } from "./home-question";

/**
 * Night sky hero, split: the pitch on the left, a real answerable question from lesson 1 on the right.
 * Phones stack the pitch first (headline, sub and the start button fit the first screen) and the card below.
 *
 * The headline is in the server HTML and painted at first paint on every visit (it is the LCP element).
 * Each line sits in a mask (.hl-line) so the first-visit intro can lift the lines in with a transform only;
 * repeat visits and reduced motion get no headline motion at all (see home-sky.css).
 *
 * `backdrop` replaces the photo (for a canvas background); the shade stays above it.
 */
export function HomeHero({ backdrop }: { backdrop?: ReactNode }) {
  return (
    <section className="home-sky-hero" aria-labelledby="hero-h">
      {backdrop ? (
        <div className="home-sky-backdrop">{backdrop}</div>
      ) : (
        <picture className="home-sky-photo">
          <source
            type="image/avif"
            srcSet="/hero/iss-milky-way-1024.avif 1024w, /hero/iss-milky-way-1920.avif 1920w"
            sizes="100vw"
          />
          <source
            type="image/webp"
            srcSet="/hero/iss-milky-way-1024.webp 1024w, /hero/iss-milky-way-1920.webp 1920w"
            sizes="100vw"
          />
          <img src="/hero/iss-milky-way-1920.webp" alt="" width={1920} height={1280} fetchPriority="high" />
        </picture>
      )}
      <div className="home-sky-shade" aria-hidden />

      <div className="home-sky-hero-grid">
        <div className="home-sky-hero-text">
          <p className="home-sky-eyebrow hl-rise" style={{ "--d": 0 } as React.CSSProperties}>
            For high schoolers <span aria-hidden>·</span> {courseStats.units} units <span aria-hidden>·</span>{" "}
            {courseStats.lessons} lessons
          </p>
          <h1 id="hero-h">
            <span className="hl-line" style={{ "--d": 1 } as React.CSSProperties}>
              <span>Short lessons on how AI works,</span>
            </span>{" "}
            <span className="hl-line" style={{ "--d": 2 } as React.CSSProperties}>
              <span>and how to use it</span>
            </span>{" "}
            <span className="hl-line" style={{ "--d": 3 } as React.CSSProperties}>
              <span>
                <em>honestly</em>.
              </span>
            </span>
          </h1>
          <p className="home-sky-sub hl-rise" style={{ "--d": 4 } as React.CSSProperties}>
            How chatbots work, how to prompt them, and how to use them for school without cheating.
          </p>
          <div className="home-sky-actions hl-rise" style={{ "--d": 5 } as React.CSSProperties}>
            <Link id="hero-cta" href={firstLessonHref} className="home-sky-btn">
              Start lesson 1 <span className="home-sky-btn-meta">{first.minutes} min</span>
            </Link>
            <Link href="/ask" className="home-sky-ghost">
              Ask Pip a question
            </Link>
          </div>
          <ul className="home-sky-facts hl-rise" style={{ "--d": 6 } as React.CSSProperties}>
            <li>Free</li>
            <li>No account</li>
            <li>Progress stays on your device</li>
          </ul>
        </div>

        <div className="home-sky-hero-card hl-card" aria-label="Try the first question of lesson 1" role="region">
          <HomeQuestion q={heroQuestion} variant="hero" />
        </div>
      </div>

      {!backdrop && (
        <p className="home-sky-credit">Sky: the Milky Way photographed from the International Space Station (NASA).</p>
      )}
    </section>
  );
}
