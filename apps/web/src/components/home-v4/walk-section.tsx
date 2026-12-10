import { first, firstCard, heroQuestion } from "../home-sky/content";
import { Mark, Note, RedPen } from "../notebook";
import { Walkthrough, type WalkStep } from "./walkthrough";

/* Everything in the frames is real lesson 1.1 content. */

// The card's last sentence is its key sentence; the rest is the lead-in.
const sentences = firstCard.body.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [firstCard.body];
const keySentence = sentences[sentences.length - 1].trim();
const leadIn = sentences.slice(0, -1).join("").trim();
// A wrong pick to show the correction on: the first option that isn't the answer.
const wrongIx = heroQuestion.options.findIndex((_, i) => i !== heroQuestion.answer);
const why = heroQuestion.explain.split(". ")[0].replace(/\.?$/, ".");

function FrameHead({ part }: { part: string }) {
  return (
    <p className="wf-head">
      Lesson {heroQuestion.lessonN} · {first.title} <span className="wf-part">{part}</span>
    </p>
  );
}

const ReadFrame = (
  <div className="wf">
    <FrameHead part="Read" />
    <p className="wf-title">{firstCard.title}</p>
    <p className="wf-text">
      {leadIn} <Mark draw="none">{keySentence}</Mark>
    </p>
    <div className="wf-anno wf-anno-read">
      <RedPen shape="arrow" draw="none" />
      <Note as="span" rotate={-3}>
        one idea
      </Note>
    </div>
  </div>
);

const AnswerFrame = (
  <div className="wf">
    <FrameHead part="Answer" />
    <p className="wf-title">{heroQuestion.prompt}</p>
    <ul className="wf-opts">
      {heroQuestion.options.map((o, i) => (
        <li key={o} data-state={i === heroQuestion.answer ? "right" : i === wrongIx ? "wrong" : undefined}>
          {i === heroQuestion.answer && <RedPen shape="check" draw="none" color="var(--ok)" className="wf-check" />}
          <b>{String.fromCharCode(65 + i)}</b>
          <span>{o}</span>
          {i === wrongIx && <RedPen shape="circle" draw="none" className="wf-circle" />}
        </li>
      ))}
    </ul>
    <Note rotate={-1} className="wf-why">
      {why}
    </Note>
    <div className="wf-anno wf-anno-answer">
      <Note as="span" rotate={-3}>
        one question
      </Note>
    </div>
  </div>
);

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const ReviewFrame = (
  <div className="wf">
    <FrameHead part="Review" />
    <p className="wf-title">Missed on Monday. Filed for Thursday.</p>
    <ol className="wf-week">
      {DAYS.map((d, i) => (
        <li key={d} data-due={i === 3 ? "" : undefined}>
          <span className="wf-day">{d}</span>
          {i === 0 && <s className="wf-slip wf-slip-missed">{heroQuestion.lessonN}</s>}
          {i === 3 && <span className="wf-slip">{heroQuestion.lessonN}</span>}
        </li>
      ))}
    </ol>
    <div className="wf-anno wf-anno-review">
      <RedPen shape="arrow" draw="none" />
      <Note as="span" rotate={-2}>
        back on Thursday
      </Note>
    </div>
    <Note as="p" tone="graphite" rotate={1} className="wf-spaced">
      spaced review
    </Note>
  </div>
);

const STEPS: WalkStep[] = [
  {
    title: "Read one idea.",
    body: "A lesson opens with a card or two. Each card is one idea in plain words, with the sentence that matters marked.",
    frame: ReadFrame,
  },
  {
    title: "Answer one question.",
    body: "Then you answer. Get it wrong and you see why, and the question comes back at the end of the lesson.",
    frame: AnswerFrame,
  },
  {
    title: "See it again in three days.",
    body: "A question you missed is filed for review. It returns the same day, then a day later, then after three days, seven and sixteen, moving out one step each time you get it right.",
    frame: ReviewFrame,
  },
];

export function WalkSection() {
  return (
    <section id="home-how" className="wkS" aria-labelledby="wk-h">
      <div className="wrap">
        <h2 id="wk-h" className="t-h2 wk-h">
          A lesson is three small moves.
        </h2>
        <Walkthrough steps={STEPS} />
      </div>
    </section>
  );
}
