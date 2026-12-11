import Link from "next/link";
import { faq, first, firstCard, heroQuestion, tryQuestion, units } from "../home-sky/content";
import { Pip } from "../Pip";
import { Accordion, type QA } from "./accordion";
import { HonorRows, type HonorRow } from "./honor-rows";
import { HowTabs, type HowTab } from "./tabs";
import { WeekPlan } from "./week-plan";

const Arrow = <span aria-hidden="true">→</span>;

/* -------------------------- 4. Learn / Practice / Ask Pip -------------------------- */

// The card's last sentence is its key sentence; the rest is the lead-in.
const sentences = firstCard.body.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [firstCard.body];
const keySentence = sentences[sentences.length - 1].trim();
const leadIn = sentences.slice(0, -1).join("").trim();

/** The practice mock: a real question (lesson 3.1) shown as it looks after a miss. */
const missed = tryQuestion;
const wrongPick = (missed.answer + 1) % missed.options.length;

/** The example conversation: Pip turns down the essay and asks a question back. */
const CHAT: { who: "You" | "Pip"; text: string; refusal?: boolean }[] = [
  { who: "You", text: "can you write my essay on the great gatsby" },
  { who: "Pip", text: "Nope — but I’ll help you find your argument. What did you notice about the green light?", refusal: true },
  { who: "You", text: "it’s like… something he can’t reach?" },
  { who: "Pip", text: "That’s a thesis starting to form. What else in the book is just out of reach?" },
];

const Tick = (
  <svg className="q6-ico" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d="M4.5 10.5l3.5 3.5 7.5-8" />
  </svg>
);
const Cross = (
  <svg className="q6-ico" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
  </svg>
);

const TABS: HowTab[] = [
  {
    id: "learn",
    label: "Learn",
    title: "One idea, one question, then review.",
    desc: (
      <>
        <span className="h6-move">
          <strong>Read one idea.</strong> A lesson opens with a card or two. Each card is one idea in plain words.
        </span>
        <span className="h6-move">
          <strong>Answer one question.</strong> Get it wrong and you see why, and the question comes back at the end of the lesson.
        </span>
        <span className="h6-move">
          <strong>See it again later.</strong> A question you missed comes back in Review.
        </span>
      </>
    ),
    panel: (
      <>
        <article className="card6 h6-mock h6-mock-lesson">
          <p className="t6-meta">
            Lesson <span className="num">{heroQuestion.lessonN}</span> · {first.title} · <span className="num">{first.minutes}</span> min
          </p>
          <h3 className="h6-mock-t">
            <Link href={heroQuestion.href}>{firstCard.title}</Link>
          </h3>
          <p className="h6-mock-body">
            {leadIn} <mark className="h6-key">{keySentence}</mark>
          </p>
        </article>
      </>
    ),
  },
  {
    id: "practice",
    label: "Practice",
    title: "Flashcards, a matching game, and review.",
    desc: (
      <>
        <span className="h6-move">
          Flashcards turn each idea into a card you flip and sort. Match is a quick pairing game.
        </span>
        <span className="h6-move">None of it is graded.</span>
      </>
    ),
    panel: (
      <>
        <figure className="card6 h6-mock h6-mock-q">
          <figcaption className="t6-meta">
            From lesson <span className="num">{missed.lessonN}</span> · {missed.lessonTitle}
          </figcaption>
          <p className="h6-mock-prompt">{missed.prompt}</p>
          <ul className="q6-opts">
            {missed.options.map((o, i) => {
              const state = i === missed.answer ? "right" : i === wrongPick ? "wrong" : "idle";
              return (
                <li key={o} className="q6-opt" data-state={state} data-static="">
                  <span className="q6-key" aria-hidden="true">
                    {state === "right" ? Tick : state === "wrong" ? Cross : String.fromCharCode(65 + i)}
                  </span>
                  <span className="q6-text">{o}</span>
                  {state === "right" && <span className="q6-tag">Right answer</span>}
                  {state === "wrong" && <span className="q6-tag">Your pick</span>}
                </li>
              );
            })}
          </ul>
          <p className="q6-explain">
            <strong>Not quite.</strong> {missed.explain}
          </p>
        </figure>
        <p className="h6-panel-cta">
          <Link href="/practice" className="btn btn-quiet">
            Open Practice
          </Link>
        </p>
      </>
    ),
  },
  {
    id: "pip",
    label: "Ask Pip",
    title: "Pip helps. Pip won’t do it for you.",
    desc: (
      <span className="h6-move">
        Pip is the course’s AI tutor: hints and explanations, not answers to graded work. Ask Pip is optional and asks for your OK
        first. Only what you type there leaves your device.
      </span>
    ),
    panel: (
      <>
        <figure className="card6 h6-mock h6-mock-chat">
          <figcaption className="h6-chat-cap">
            <span className="h6-chat-pip">
              <Pip size={40} pose="happy" />
            </span>
            <span>
              <strong>Pip</strong> · an example conversation
            </span>
          </figcaption>
          <ol className="h6-chat">
            {CHAT.map((l) => (
              <li key={l.text} className="h6-chat-line" data-who={l.who} data-refusal={l.refusal || undefined}>
                <span className="visually-hidden">{l.who}: </span>
                {l.text}
              </li>
            ))}
          </ol>
        </figure>
        <p className="h6-panel-cta">
          <Link href="/ask" className="btn btn-quiet">
            Ask Pip a question
          </Link>
          <Link href="/privacy" className="link">
            What Pip sees
          </Link>
        </p>
      </>
    ),
  },
];

export function How() {
  return (
    <section id="home-how" className="h6-sec h6-how" aria-labelledby="how-h">
      <div className="w6">
        <h2 id="how-h" className="h6-h2">
          What a lesson looks like
        </h2>
        <HowTabs tabs={TABS} label="Three ways to use Neuronaut" />
      </div>
    </section>
  );
}

/* ----------------------------- 6. The dark section ----------------------------- */

/** Lesson 3.1 is the first lesson of the third unit (ethics). */
const LESSON_31_HREF = `/lesson/${units[2].lessons[0].id}`;

/** Fine / Not fine pairs. Each row is the same task done two ways, with Pip's reason. */
const ROWS: HonorRow[] = [
  {
    fine: "Asking it to quiz you before a test.",
    not: "Pasting the test into it.",
    why: "Quizzing makes you pull the answer from memory, which is how it sticks. Pasting the test skips the part that teaches you.",
  },
  {
    fine: "Asking it to explain step 3 again, differently.",
    not: "Copying its worked solution as your homework.",
    why: "A second explanation still leaves the solving to you. A copied solution shows you finished, not that you understand.",
  },
  {
    fine: "Getting feedback on a paragraph you wrote.",
    not: "Turning in a paragraph it wrote.",
    why: "Feedback improves writing that is still yours. A paragraph it wrote is its thinking with your name on it.",
  },
  {
    fine: "Checking its claims against a real source.",
    not: "Citing it as the source.",
    why: "Chatbots can state wrong facts with total confidence. A real source is something you and your teacher can check.",
  },
];

export function Honor() {
  return (
    <section id="home-honor" className="h6-dark hc7" aria-labelledby="hc-h">
      <div className="w6 hc7-grid">
        <div className="hc7-side">
          <h2 id="hc-h" className="h6-dark-h hc7-h">
            Using AI isn&rsquo;t cheating. Handing it your thinking is.
          </h2>
          <p className="hc7-sub">Your teacher&rsquo;s rules beat ours. When in doubt, ask them.</p>
          <Link href={LESSON_31_HREF} className="hc7-cta">
            Practise the gray areas in lesson 3.1 <span aria-hidden="true">→</span>
          </Link>
        </div>
        <HonorRows rows={ROWS} />
      </div>
    </section>
  );
}

/* --------------------------------- 7. Review --------------------------------- */

export function Review() {
  return (
    <section id="home-review" className="h6-sec h6-review" aria-labelledby="pl-h">
      <div className="w6 h6-review-grid">
        <div className="h6-head">
          <h2 id="pl-h" className="h6-h2">
            How review works
          </h2>
          <p className="t6-lead">
            Each chip is a lesson with a question you missed, filed on the day it comes back. Get it right and it moves further out.
          </p>
          <Link href="/review" className="btn btn-quiet h6-review-cta">
            Open Review
          </Link>
        </div>
        <WeekPlan />
      </div>
    </section>
  );
}

/* ---------------------------------- 8. FAQ ---------------------------------- */

/*
  TODO(owner): rewrite the "Why we made this" note in your own voice. Everything in it is taken from
  /about and nothing else: no names, school, grade or story have been invented.
*/
const QUESTIONS: QA[] = [
  {
    q: "Why we made this",
    a: (
      <p>
        Students are already using AI, and most were never taught how it works or where the line is. Neuronaut is short lessons on
        exactly that.
      </p>
    ),
  },
  ...faq.map((f) => ({ q: f.q, a: <p>{f.a}</p> })),
];

export function Faq() {
  return (
    <section id="home-qa" className="h6-sec h6-faq" aria-labelledby="fq-h">
      <div className="w6 h6-faq-grid">
        <div className="h6-faq-side">
          <h2 id="fq-h" className="h6-h2">
            Questions teachers and students ask
          </h2>
          <p className="t6-lead">
            <strong>Teachers:</strong> it&rsquo;s free to use in class. No logins to manage.
          </p>
          <Link href="/about" className="link">
            More about Neuronaut
          </Link>
        </div>
        <Accordion items={QUESTIONS} />
      </div>
    </section>
  );
}

/* ------------------------------ 9. Where to next ------------------------------ */

const NEXT = [
  { href: "/learn", label: "Browse all three units", pip: false },
  { href: "/practice", label: "Try a practice set", pip: false },
  { href: "/ask", label: "Ask Pip a question", pip: true },
];

export function WhereNext() {
  return (
    <section className="h6-next" aria-labelledby="next-h">
      <div className="w6 h6-next-row">
        <h2 id="next-h" className="h6-next-h">
          <span className="h6-next-dot" aria-hidden="true" />
          Where to next?
        </h2>
        <ul className="h6-next-list">
          {NEXT.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                className={n.pip ? "h6-next-btn h6-next-btn--pip" : "h6-next-btn"}
              >
                {n.label} {Arrow}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
