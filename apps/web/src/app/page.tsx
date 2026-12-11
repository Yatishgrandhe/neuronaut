import { Suspense } from "react";
import { Hero } from "@/components/home-v6/hero";
import { Faq, Honor, How, Review, WhereNext } from "@/components/home-v6/sections";
import { Syllabus } from "@/components/home-v6/syllabus";
import "./home.css";

// The home page is fully static; opt it out of instant-navigation validation (dev-only check).
export const instant = false;

/**
 * Home (DESIGN.md "v6"), top to bottom: the one-screen hero (headline, prompt bar and line check,
 * goal presets, the verdict card on the rim of the lesson globe), Learn / Practice / Ask Pip tabs
 * over real UI, the syllabus explorer (contents and a lesson preview), the honor code on the dark
 * section, the review week, FAQ, and "Where to next". The header and footer come from the layout.
 * Server HTML throughout; the client islands are the hero console (its globe code loads after first
 * paint), the tabs, the syllabus explorer, the review week and the accordion.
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
