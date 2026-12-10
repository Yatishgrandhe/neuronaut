import { XP } from "@neuronaut/core";
import { heroQuestion, tryQuestion } from "../home-sky/content";
import { Mark, RedPen } from "../notebook";
import { Pip } from "../Pip";
import { HeroGoal } from "./hero-goal";
import { HeroLead } from "./hero-lead";
import { HeroQuestion } from "./hero-question";

/**
 * The hero (DESIGN.md v5): the promise, one button and the first setup question on the left; on the
 * right a fanned stack of real lesson cards. The middle card is the real first question of lesson
 * 1.1 and can be answered in place. The headline is plain server text: it paints with the HTML and
 * nothing about it animates.
 */
export function Hero() {
  return (
    <section className="h5-hero" aria-labelledby="hero-h">
      <div className="wrap h5-hero-grid">
        <div className="h5-hero-copy">
          {/* One block of text (so the h1 itself is the largest paint), broken in two by the <br> on a desktop. */}
          <h1 id="hero-h" className="h5-h1">
            How AI works, and how to <br className="h5-br" />
            use it <Mark draw="none">without cheating</Mark>.
          </h1>
          <HeroLead />
          <HeroGoal />
        </div>
        <HeroStack />
      </div>
    </section>
  );
}

/** Three real cards, fanned: a marked answer peeking out behind, the playable question, Pip's hint. */
function HeroStack() {
  return (
    <div className="h5-stack">
      {/* What a marked answer looks like, from lesson 3.1 (so it gives nothing away about the question
          in front). A picture of the feedback you get by answering: hidden from assistive tech. */}
      <div className="h5-card h5-fb" aria-hidden="true">
        <p className="h5-fb-head">
          <RedPen shape="check" draw="none" color="var(--ok)" />
          <strong>Right.</strong>
          <span className="h5-xp num">+{XP.correctFirstTry} xp</span>
        </p>
        <p className="h5-fb-body">{tryQuestion.explain}</p>
        <p className="h5-fb-from">
          Lesson {tryQuestion.lessonN} · {tryQuestion.lessonTitle}
        </p>
      </div>

      <HeroQuestion q={heroQuestion} />

      <div className="h5-hint">
        <span className="v5-pip h5-hint-pip">
          <Pip size={72} pose="wave" lookAtCursor />
        </span>
        <p className="v5-bubble h5-hint-bubble">
          <strong>Try it. Nothing is saved.</strong> Stuck in a lesson? Ask me for a hint. I explain; I don&rsquo;t hand over answers.
        </p>
      </div>
    </div>
  );
}
