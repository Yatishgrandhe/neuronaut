import { HmHero } from "@/components/home-v3/hm-hero";
import { HmClose, HmCourse, HmFacts, HmFaq, HmHow, HmTry, HmWhy } from "@/components/home-v3/hm-sections";
import "./home.css";

// The home page is fully static; opt it out of instant-navigation validation (dev-only check).
export const instant = false;

export default function Home() {
  // Everything here is server HTML. The only client code is the two answerable questions and Pip.
  return (
    <div className="hm">
      <HmHero />
      <HmFacts />
      <HmHow />
      <HmWhy />
      <HmCourse />
      <HmTry />
      <HmFaq />
      <HmClose />
    </div>
  );
}
