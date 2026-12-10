import { Hero } from "@/components/home-v5/hero";
import { Closing, Faq, HonorBand, How, Review, Stats, Units } from "@/components/home-v5/sections";
import "./home.css";

// The home page is fully static; opt it out of instant-navigation validation (dev-only check).
export const instant = false;

/**
 * Home (DESIGN.md "v5: Modern home and onboarding"), top to bottom: hero (headline, one button, the
 * first setup question, a fanned stack of real lesson cards), stat row, Learn / Practice / Ask Pip
 * tabs over one demo panel, three unit cards, the honor code on the one midnight band, the review
 * planner, FAQ, closing card. The floating pill nav and the footer come from the layout.
 * Server HTML throughout; the client pieces are the hero question, the returning-visitor line, the
 * goal tiles, the tabs, the flashcard, unit progress and the planner.
 */
export default function Home() {
  return (
    <div className="home v5">
      <Hero />
      <Stats />
      <How />
      <Units />
      <HonorBand />
      <Review />
      <Faq />
      <Closing />
      {/* Without JavaScript the tabs can't switch: show every panel. */}
      <noscript>
        <style>{`.h5-panel[hidden]{display:block!important}`}</style>
      </noscript>
    </div>
  );
}
