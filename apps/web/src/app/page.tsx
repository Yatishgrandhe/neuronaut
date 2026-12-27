import { Film } from "@/components/home-v6/film";
import { Hero } from "@/components/home-v6/hero";
import { PromptCheck } from "@/components/home-v6/prompt-check";
import { Faq, Honor, How, Review, Train, WhereNext } from "@/components/home-v6/sections";
import { Syllabus } from "@/components/home-v6/syllabus";
import "./home.css";

// The home page is fully static; opt it out of instant-navigation validation (dev-only check).
export const instant = false;

/**
 * Home (DESIGN.md "v8"), top to bottom: the hero (what it is and one button, over the paper network),
 * the film of what happens inside a chatbot, the prompt check, a real lesson question to answer, the
 * syllabus with each lesson's picture, the honor code, the trainer, the review week, questions, and
 * where to go next. The header and footer come from the layout. Server HTML throughout; the client
 * islands only add to it.
 */
export default function Home() {
  return (
    <div className="home v6">
      <Hero />
      {/* No <Suspense> around these. React holds back a big boundary's HTML for a script to put in place,
          so without JavaScript everything after the film used to be missing. */}
      <Film />
      <PromptCheck />
      <How />
      <Syllabus />
      <Honor />
      <Train />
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
