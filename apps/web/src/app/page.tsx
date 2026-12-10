import { AskPipSection } from "@/components/home-v4/ask-pip";
import { Hero } from "@/components/home-v4/hero";
import { HonorCode } from "@/components/home-v4/honor-code";
import { Faq, MadeBy, PlannerSection } from "@/components/home-v4/sections";
import { Syllabus } from "@/components/home-v4/syllabus";
import { WalkSection } from "@/components/home-v4/walk-section";
import { InkObserver } from "@/components/notebook";
import "./home.css";

// The home page is fully static; opt it out of instant-navigation validation (dev-only check).
export const instant = false;

/**
 * Home, in DESIGN.md order: hero, honor code, walkthrough, syllabus, Ask Pip, review planner,
 * made by, FAQ. (Nav and footer come from the layout.) Server HTML throughout; the client pieces
 * are the hero question, the returning-visitor line, the walkthrough's sticky frame, lesson
 * status, the planner and Pip.
 */
export default function Home() {
  return (
    <div className="home">
      <Hero />
      <HonorCode />
      <WalkSection />
      <Syllabus />
      <AskPipSection />
      <PlannerSection />
      <MadeBy />
      <Faq />
      <InkObserver />
      {/* Without JavaScript nothing scrolls into view "for the first time": show every mark drawn. */}
      <noscript>
        <style>{`.rp[data-draw="view"] path{visibility:visible!important}.mark[data-draw="view"]{--mark-w:100%!important}`}</style>
      </noscript>
    </div>
  );
}
