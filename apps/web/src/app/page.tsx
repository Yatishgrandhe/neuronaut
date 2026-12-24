import { Suspense } from "react";
import { Hero } from "@/components/home-v6/hero";
import { Faq, Honor, How, Review, Train, WhereNext } from "@/components/home-v6/sections";
import { Syllabus } from "@/components/home-v6/syllabus";
import "./home.css";

// The home page is fully static; opt it out of instant-navigation validation (dev-only check).
export const instant = false;

/**
 * Home (DESIGN.md "v7"), top to bottom: the hero (what it is, one button, and a prompt check over the
 * neural field), a real lesson question to answer, the syllabus with each lesson's picture, the honor
 * code beside the page's one full-width picture, the trainer, the review week, questions, and where to
 * go next. The header and footer come from the layout. Server HTML throughout; the client islands are
 * the hero console (its canvas code loads after first paint), the tabs and the question in them, the
 * syllabus explorer, the honor rows, the review week and the accordion.
 */
export default function Home() {
  return (
    <div className="home v6">
      <Hero />
      {/* Nothing below suspends: each boundary only makes React hydrate that section on its own, in
          small time-sliced steps, instead of the whole page in one long task. */}
      <Suspense>
        <How />
      </Suspense>
      <Suspense>
        <Syllabus />
      </Suspense>
      <Suspense>
        <Honor />
      </Suspense>
      <Suspense>
        <Train />
        <Review />
      </Suspense>
      <Suspense>
        <Faq />
        <WhereNext />
      </Suspense>
      {/* Without JavaScript the tabs and the accordion can't switch: show every panel. */}
      <noscript>
        <style>{`.h6-panel[hidden],.h6-acc-panel[hidden]{display:block!important}`}</style>
      </noscript>
    </div>
  );
}
