import { Film } from "@/components/home-v6/film";
import { Hero } from "@/components/home-v6/hero";
import { PromptBuilder } from "@/components/home-v6/prompt-builder";
import { PromptCheck } from "@/components/home-v6/prompt-check";
import { Route } from "@/components/home-v6/route";
import { Faq, Honor, How, Review, Train, WhereNext } from "@/components/home-v6/sections";
import { Syllabus } from "@/components/home-v6/syllabus";
import { UnitHead } from "@/components/home-v6/unit-head";
import "./home.css";
import "./home-motion.css";

// The home page is fully static; opt it out of instant-navigation validation (dev-only check).
export const instant = false;

/**
 * Home (DESIGN.md "v10"), top to bottom: the hero, the syllabus, then one journey through a school evening, a part per unit, each opening on a picture, with things
 * from that unit to try: how AI works (the film, the trainer), using AI well (the prompt builder), ethics
 * and integrity (the prompt check, the honor code). Then how the course itself works: a lesson, the review
 * week, questions, and where to go next. Server HTML throughout; the client islands only add to it.
 */
export default function Home() {
  return (
    <div className="home v6">
      <Hero />
      <Syllabus />
      <Route />
      {/* No <Suspense> around these. React holds back a big boundary's HTML for a script to put in place,
          so without JavaScript everything after the film used to be missing. */}
      <UnitHead n={1} />
      <Film />
      <Train />
      <UnitHead n={2} />
      <PromptBuilder />
      <UnitHead n={3} />
      <PromptCheck />
      <Honor />
      <How />
      <Review />
      <Faq />
      <WhereNext />
      {/* Without JavaScript the tabs and the accordion can't switch: show every panel. */}
      <noscript>
        <style>{`.h6-panel[hidden],.h6-acc-panel[hidden]{display:block!important}`}</style>
      </noscript>
    </div>
  );
}
