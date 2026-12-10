import { heroQuestion } from "../home-sky/content";
import { Mark, Note, PipSticker, TapedPhoto } from "../notebook";
import { HeroLead } from "./hero-lead";
import { HeroQuestion } from "./hero-question";

/**
 * Home hero. Left: the promise, as plain text that paints on the first frame (only the highlighter
 * behind two words animates). Right: the real first question of lesson 1.1 on a notebook sheet,
 * a taped-in 1960 photo behind it, and Pip as a sticker on the corner.
 */
export function Hero() {
  return (
    <section className="hv" aria-labelledby="hero-h">
      <div className="wrap hv-grid">
        <div className="hv-copy">
          <h1 id="hero-h" className="t-display hv-h">
            How AI works, and how to use it <Mark draw="now">without cheating</Mark>.
          </h1>
          <HeroLead />
        </div>

        <div className="hv-stage">
          <TapedPhoto
            className="hv-photo"
            src="/images/mark-i-perceptron.webp"
            width={900}
            height={706}
            alt="Black-and-white photo from 1960: a man in a shirt and tie adjusts the camera of the Mark I Perceptron, which is pointed at a card showing a large letter C."
            caption="1960: a machine that learned to read letters. Mostly."
            credit="U.S. Navy / National Museum of the U.S. Navy, public domain."
            rotate={-3}
            sizes="(min-width: 1024px) 300px, 132px"
            eager
          />
          <div className="hv-sheet">
            <HeroQuestion q={heroQuestion} />
            <Note as="p" tone="graphite" rotate={-3} className="hv-pip-note">
              try one, no sign-up
            </Note>
            <PipSticker size={104} pose="wave" rotate={5} lookAtCursor className="hv-pip" />
          </div>
        </div>
      </div>
    </section>
  );
}
