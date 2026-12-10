import { getImageProps } from "next/image";
import Link from "next/link";
import { flashcards } from "@neuronaut/core";
import { countWord, courseStats, faq, first, firstCard, heroQuestion, units } from "../home-sky/content";
import { Planner } from "../home-v4/planner";
import { StartCta } from "../onboarding/start-cta";
import { Pip } from "../Pip";
import { FlipCard } from "./flip-card";
import { HowTabs, type HowTab } from "./how-tabs";
import { EthicsArt, ToolkitArt } from "./unit-art";
import { UnitProgress } from "./unit-progress";

/** The unit 1 photo: next/image's responsive srcset on a plain lazy <img> (server HTML only). */
const { props: perceptron } = getImageProps({
  src: "/images/mark-i-perceptron.webp",
  alt: "",
  width: 900,
  height: 706,
  sizes: "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw",
  quality: 70,
});

const totalMinutes = units.reduce((n, u) => n + u.minutes, 0);

/* ------------------------------- 3. Stat row ------------------------------- */

/** Four facts, counted from the course data. "No trackers" is true: the app loads no analytics or third-party scripts. */
export function Stats() {
  return (
    <section className="h5-stats" aria-label="The course in four facts">
      <div className="wrap">
      <ul className="h5-stats-row">
        <li>
          <strong className="num">{courseStats.lessons}</strong> lessons
        </li>
        <li>
          about <strong className="num">{totalMinutes}</strong> minutes in all
        </li>
        <li>
          <strong>No</strong> account
        </li>
        <li>
          <strong>No</strong> trackers
        </li>
      </ul>
      </div>
    </section>
  );
}

/* -------------------------- 4. Learn / Practice / Ask Pip -------------------------- */

// The card's last sentence is its key sentence; the rest is the lead-in.
const sentences = firstCard.body.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [firstCard.body];
const keySentence = sentences[sentences.length - 1].trim();
const leadIn = sentences.slice(0, -1).join("").trim();
/** A real flashcard: the first true-or-false claim in the course. */
const claim = flashcards().find((c) => c.kind === "claim") ?? flashcards()[0];

/** The example conversation: Pip turns down the essay and asks a question back. */
const CHAT: { who: "You" | "Pip"; text: string }[] = [
  { who: "You", text: "can you write my essay on the great gatsby" },
  { who: "Pip", text: "Nope — but I’ll help you find your argument. What did you notice about the green light?" },
  { who: "You", text: "it’s like… something he can’t reach?" },
  { who: "Pip", text: "That’s a thesis starting to form. What else in the book is just out of reach?" },
];

const LearnPanel = (
  <div className="h5-panel-grid">
    <div className="h5-panel-copy">
      <h3 className="h5-h3">A lesson is three small moves.</h3>
      <ol className="h5-moves">
        <li>
          <strong>Read one idea.</strong> A lesson opens with a card or two. Each card is one idea in plain words.
        </li>
        <li>
          <strong>Answer one question.</strong> Get it wrong and you see why, and the question comes back at the end of the
          lesson.
        </li>
        <li>
          <strong>See it again in three days.</strong> A question you missed is filed for review. It returns the same day,
          then a day later, then after three days, seven and sixteen.
        </li>
      </ol>
      <Link href="/learn" className="btn btn-quiet h5-panel-cta">
        See all {countWord(courseStats.lessons)} lessons
      </Link>
    </div>
    <div className="h5-demo">
      <article className="h5-card h5-lesson">
        <p className="h5-q-top">
          <span className="h5-chip">Lesson {heroQuestion.lessonN}</span>
          <span className="h5-q-count">{first.title}</span>
          <span className="h5-q-count h5-lesson-min">
            <span className="num">{first.minutes}</span> min
          </span>
        </p>
        <h4 className="h5-lesson-t">{firstCard.title}</h4>
        <p className="h5-lesson-body">
          {leadIn} <strong>{keySentence}</strong>
        </p>
        <p className="h5-lesson-foot">
          <Link href={heroQuestion.href} className="link">
            Read the rest of lesson {heroQuestion.lessonN}
          </Link>
        </p>
      </article>
    </div>
  </div>
);

const PracticePanel = (
  <div className="h5-panel-grid">
    <div className="h5-panel-copy">
      <h3 className="h5-h3">Practice until it sticks.</h3>
      <p className="h5-p">
        Flashcards turn each idea into a card you flip and sort. Match is a quick pairing game. Review brings back the
        questions you missed, on the day you are about to forget them.
      </p>
      <p className="h5-p">None of it needs an account, and none of it is graded.</p>
      <Link href="/practice" className="btn btn-quiet h5-panel-cta">
        Open Practice
      </Link>
    </div>
    <div className="h5-demo">
      <FlipCard lesson={`From “${claim.lesson}”`} front={claim.front} back={claim.back} />
    </div>
  </div>
);

const PipPanel = (
  <div className="h5-panel-grid">
    <div className="h5-panel-copy">
      <h3 className="h5-h3">Pip helps. Pip won&rsquo;t do it for you.</h3>
      <p className="h5-p">
        Pip is the course&rsquo;s AI tutor: hints and explanations, not answers to graded work. Ask Pip is optional and asks
        for your OK first. Only what you type there leaves your device. <Link href="/privacy">What Pip sees</Link>
      </p>
      <Link href="/ask" className="btn btn-quiet h5-panel-cta">
        Ask Pip a question
      </Link>
    </div>
    <div className="h5-demo">
      <figure className="h5-card h5-chat">
        <figcaption className="h5-chat-cap">
          <span className="v5-pip">
            <Pip size={40} pose="happy" />
          </span>
          <span>
            <strong>Pip</strong> · an example conversation
          </span>
        </figcaption>
        <ol className="h5-chat-lines">
          {CHAT.map((l) => (
            <li key={l.text} className="h5-chat-line" data-who={l.who}>
              <span className="visually-hidden">{l.who}: </span>
              {l.text}
            </li>
          ))}
        </ol>
      </figure>
    </div>
  </div>
);

const TABS: HowTab[] = [
  { id: "learn", label: "Learn", panel: LearnPanel },
  { id: "practice", label: "Practice", panel: PracticePanel },
  { id: "pip", label: "Ask Pip", panel: PipPanel },
];

export function How() {
  return (
    <section id="home-how" className="h5-sec h5-how" aria-labelledby="how-h">
      <div className="wrap">
        <div className="h5-how-in">
          <h2 id="how-h" className="h5-h2">
            Read it, answer it, keep it.
          </h2>
          <HowTabs tabs={TABS} label="Three ways to use Neuronaut" />
        </div>
      </div>
    </section>
  );
}

/* --------------------------------- 5. Units --------------------------------- */

export function Units() {
  return (
    <section id="home-course" className="h5-sec h5-units" aria-labelledby="units-h">
      <div className="wrap">
        <div className="h5-sec-head">
          <h2 id="units-h" className="h5-h2">
            Three units, in order.
          </h2>
          <p className="h5-sub">
            Start with how the thing works. Then how to use it well. Then where the line is. Lessons open one after the
            other. <Link href="/learn">See every lesson</Link>
          </p>
        </div>
        <ol className="h5-unit-list">
          {units.map((u) => (
            <li key={u.id} className="h5-unit">
              <div className="h5-unit-art">
                {u.n === 1 ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element -- the optimised srcset from getImageProps, without the client image runtime */}
                    <img {...perceptron} alt="A man in a white shirt adjusts the Mark I Perceptron's camera, which is pointed at a large letter C." />
                    <span className="h5-unit-credit">Mark I Perceptron, 1960. U.S. Navy, public domain.</span>
                  </>
                ) : u.n === 2 ? (
                  <ToolkitArt />
                ) : (
                  <EthicsArt />
                )}
              </div>
              <div className="h5-unit-body">
                <p className="h5-unit-meta">
                  Unit <span className="num">{u.n}</span> · <span className="num">{u.lessons.length}</span> lessons ·{" "}
                  <span className="num">{u.minutes}</span> min
                </p>
                <h3 className="h5-unit-t">
                  <Link href={`/learn/${u.id}`} className="h5-unit-link">
                    {u.title}
                  </Link>
                </h3>
                <p className="h5-unit-d">{u.lessons.map((l) => l.title).join(" · ")}</p>
                <UnitProgress lessonIds={u.lessons.map((l) => l.id)} />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ----------------------------- 6. The midnight band ----------------------------- */

/** Fine / Not fine pairs. Each row is the same task done two ways. */
const ROWS: [fine: string, notFine: string][] = [
  ["Asking it to quiz you before a test.", "Pasting the test into it."],
  ["Asking it to explain step 3 again, differently.", "Copying its worked solution as your homework."],
  ["Getting feedback on a paragraph you wrote.", "Turning in a paragraph it wrote."],
  ["Checking its claims against a real source.", "Citing it as the source."],
];

const Tick = (
  <svg className="h5-hc-ico" data-kind="fine" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <circle cx="12" cy="12" r="11" />
    <path d="M7 12.5l3.5 3.5L17 8.5" />
  </svg>
);
const Cross = (
  <svg className="h5-hc-ico" data-kind="not" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <circle cx="12" cy="12" r="11" />
    <path d="M8 8l8 8M16 8l-8 8" />
  </svg>
);

export function HonorBand() {
  return (
    <section id="home-honor" className="h5-band" aria-labelledby="hc-h">
      <div className="wrap">
        <h2 id="hc-h" className="h5-h2 h5-band-h">
          Using AI isn&rsquo;t cheating. Handing it your thinking is.
        </h2>
        <table className="h5-hc">
          <caption className="visually-hidden">The same task done two ways: fine, and not fine</caption>
          <thead>
            <tr>
              <th scope="col">{Tick} Fine</th>
              <th scope="col">{Cross} Not fine</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([fine, notFine]) => (
              <tr key={fine}>
                <td>
                  <span className="h5-hc-label">{Tick} Fine</span>
                  {fine}
                </td>
                <td>
                  <span className="h5-hc-label">{Cross} Not fine</span>
                  {notFine}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="h5-band-foot">Your teacher&rsquo;s rules beat ours. When in doubt, ask them.</p>
      </div>
    </section>
  );
}

/* ------------------------------ 7. Review and FAQ ------------------------------ */

export function Review() {
  return (
    <section id="home-review" className="h5-sec h5-review" aria-labelledby="pl-h">
      <div className="wrap">
        <div className="h5-sec-head">
          <h2 id="pl-h" className="h5-h2">
            Forgetting is normal. We plan for it.
          </h2>
          <p className="h5-sub">
            Each chip is a lesson with a question you missed, filed on the day it comes back. Get it right and it moves
            further out. <Link href="/review">Open Review</Link>
          </p>
        </div>
        <Planner />
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section id="home-qa" className="h5-sec h5-faq" aria-labelledby="fq-h">
      <div className="wrap h5-faq-grid">
        <div className="h5-faq-side">
          <h2 id="fq-h" className="h5-h2">
            Fair questions.
          </h2>
          {/*
            TODO(owner): rewrite this note in your own voice. Everything below is taken from /about
            and nothing else: no names, school, grade or story have been invented.
          */}
          <div className="h5-made">
            <h3 className="h5-made-h">Why we made this</h3>
            <p>
              Students are already using AI. Most were never taught how it works, when it&rsquo;s wrong, or how to use it
              honestly. We built Neuronaut to teach those three things in short lessons. There is no account, no ads and no
              trackers, and your progress lives in your browser.
            </p>
            <p>
              <strong>Teachers:</strong> it&rsquo;s free to use in class. No logins to manage.{" "}
              <Link href="/about">More about Neuronaut</Link>
            </p>
          </div>
        </div>
        <div className="h5-faq-list">
          {faq.map((f, i) => (
            <details key={f.q} className="h5-faq-item" open={i === 0}>
              <summary>
                <span>{f.q}</span>
                <svg className="h5-faq-chev" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------- 8. Closing CTA ------------------------------- */

export function Closing() {
  return (
    <section className="h5-close" aria-labelledby="close-h">
      <div className="wrap">
        <div className="h5-close-card">
          <span className="v5-pip h5-close-pip">
            <Pip size={112} pose="cheer" />
          </span>
          <div className="h5-close-copy">
            <h2 id="close-h" className="h5-h2">
              Lesson 1 takes {countWord(first.minutes)} minutes.
            </h2>
            <p className="h5-sub">
              Two minutes of setup with me, then you&rsquo;re in. Free, no account, and your progress stays in this browser.
            </p>
            <div className="h5-close-actions">
              <StartCta />
              <Link href="/learn" className="btn-secondary">
                See the whole course
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
