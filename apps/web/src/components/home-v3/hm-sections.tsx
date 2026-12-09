import Link from "next/link";
import { Check, Lock, Repeat, Star as StarIcon, X } from "lucide-react";
import { Pip } from "../Pip";
import { courseStats, faq, first, firstCard, firstLessonHref, heroQuestion, lessonLength, steps, tryQuestion, units } from "../home-sky/content";
import { HomeQuestion } from "../home-sky/home-question";
import { Star } from "./hm-hero";
import { HowNarrative } from "./how-narrative";

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"];
/** Small counts as words ("twelve"), so headings stay true if the course changes size. */
const word = (n: number) => WORDS[n] ?? String(n);
const Word = (n: number) => word(n).replace(/^./, (c) => c.toUpperCase());

/* ------------------------------ E2. Facts strip ------------------------------ */

export function HmFacts() {
  const facts = [
    { n: String(courseStats.lessons), label: "short lessons", tone: "violet" },
    { n: lessonLength.replace("-minute", " min"), label: "per lesson", tone: "sun" },
    { n: String(courseStats.units), label: "units, in order", tone: "teal" },
    { n: "$0", label: "and no account", tone: "leaf" },
  ];
  return (
    <section className="hm-facts" aria-label="The course in numbers">
      <ul className="wrap hm-facts-grid">
        {facts.map((f) => (
          <li key={f.label} className="hm-fact" data-tone={f.tone}>
            <strong className="num">{f.n}</strong>
            <span>{f.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* --------------------------- E3. How a lesson works ---------------------------
   A scroll story, not three equal cards: one lesson screen, three states. Real lesson 1 content. */

function ScreenHead({ step }: { step: number }) {
  return (
    <div className="hs-head">
      <span className="hs-lesson">Lesson {heroQuestion.lessonN} · {first.title}</span>
      <span className="hs-bar">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} data-on={i < step ? "" : undefined} />
        ))}
      </span>
    </div>
  );
}

const SCREENS = [
  <div key="idea" className="hs">
    <ScreenHead step={1} />
    <p className="hs-kicker">Idea 1</p>
    <p className="hs-title">{firstCard.title}</p>
    <p className="hs-text">{firstCard.body}</p>
    <span className="hs-btn">Continue</span>
  </div>,
  <div key="q" className="hs">
    <ScreenHead step={3} />
    <p className="hs-title hs-prompt">{heroQuestion.prompt}</p>
    <ul className="hs-opts">
      {heroQuestion.options.slice(0, 3).map((o, i) => (
        <li key={o} data-state={i === heroQuestion.answer ? "right" : undefined}>
          <b>{String.fromCharCode(65 + i)}</b> {o}
        </li>
      ))}
    </ul>
    <p className="hs-verdict">
      <Check size={18} strokeWidth={3} /> Right. One idea, checked.
    </p>
  </div>,
  <div key="keep" className="hs">
    <ScreenHead step={6} />
    <p className="hs-kicker">Review · 3 days later</p>
    <p className="hs-title">One question is due today</p>
    <div className="hs-days">
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
        <span key={d} data-on={i === 0 || i === 3 ? "" : undefined} data-today={i === 3 ? "" : undefined}>
          {d}
        </span>
      ))}
    </div>
    <span className="hs-btn">
      <Repeat size={16} strokeWidth={2.6} /> Review now
    </span>
  </div>,
];

export function HmHow() {
  return (
    <section id="home-how" className="hm-sec hm-how" aria-labelledby="how-h">
      <div className="wrap">
        <header className="hm-head hm-head-left">
          <p className="eyebrow">How it works</p>
          <h2 id="how-h" className="t-h2">
            One idea. One question. Then it sticks.
          </h2>
        </header>
        <HowNarrative steps={steps} screens={SCREENS} />
      </div>
    </section>
  );
}

/* ------------------------------ E4. Feature rows ------------------------------ */

/** Days until a missed question returns: the review boxes in packages/core/src/engine.ts. */
const REVIEW_GAPS = ["1 day", "3 days", "7 days", "16 days"];

function PathArt() {
  return (
    <div className="hm-path" aria-hidden="true">
      <svg className="hm-path-line" viewBox="0 0 288 156" focusable="false">
        <path d="M36 104C60 104 84 76 108 76S156 104 180 104 228 76 252 76" />
        <path className="hm-path-done" pathLength="1" d="M36 104C60 104 84 76 108 76S156 104 180 104" />
      </svg>
      <span className="hm-node" data-status="done" style={{ left: 36, top: 104 }}>
        <Check size={26} strokeWidth={3} />
      </span>
      <span className="hm-node" data-status="done" style={{ left: 108, top: 76 }}>
        <Check size={26} strokeWidth={3} />
      </span>
      <span className="hm-node" data-status="current" style={{ left: 180, top: 104 }}>
        <StarIcon size={26} strokeWidth={2.6} />
        <em className="hm-flag">Start</em>
      </span>
      <span className="hm-node" data-status="locked" style={{ left: 252, top: 76 }}>
        <Lock size={22} strokeWidth={2.6} />
      </span>
    </div>
  );
}

function MemoryArt() {
  // The first sentence of a real explanation from lesson 1.
  const line = heroQuestion.explain.split(". ")[0].replace(/\.?$/, ".");
  return (
    <div className="hm-memory" aria-hidden="true">
      <div className="hm-sheet">
        <span className="hm-sheet-icon">
          <X size={20} strokeWidth={3} />
        </span>
        <div>
          <p className="hm-sheet-title">Not quite.</p>
          <p className="hm-sheet-line">{line}</p>
        </div>
        <span className="btn btn-wrong btn-sm hm-sheet-btn">Got it</span>
      </div>
      <div className="hm-gaps">
        <span className="hm-gaps-label">
          <Repeat size={16} strokeWidth={2.6} /> Comes back after
        </span>
        {REVIEW_GAPS.map((g) => (
          <span key={g} className="hm-gap">
            {g}
          </span>
        ))}
      </div>
    </div>
  );
}

function TutorArt() {
  return (
    <div className="hm-chat">
      <div className="hm-chat-msgs" aria-hidden="true">
        <p className="hm-msg hm-msg-user">Can you write my essay on bias in AI?</p>
        <p className="hm-msg hm-msg-pip">I won&apos;t write it. I can help you plan it, though. What&apos;s your main point?</p>
      </div>
      <Pip pose="think" size={120} className="hm-chat-pip" />
    </div>
  );
}

export function HmWhy() {
  const rows = [
    {
      label: "Path",
      h: "Always know what's next.",
      body: `${Word(courseStats.lessons)} lessons on one path. Finish one and the next unlocks.`,
      link: { href: "/learn", text: "See the path" },
      art: <PathArt />,
    },
    {
      label: "Memory",
      h: "Miss one? It comes back.",
      body: "Wrong answers return at the end of the lesson, then again on the day you'd forget them.",
      link: { href: "/review", text: "How review works" },
      art: <MemoryArt />,
    },
    {
      label: "Tutor",
      h: "Stuck? Ask Pip.",
      body: "Pip explains and gives hints. Pip won't write your essay.",
      link: { href: "/ask", text: "Ask Pip a question" },
      art: <TutorArt />,
    },
  ];
  return (
    <section id="home-why" className="hm-sec hm-why" aria-label="Why it works">
      <div className="wrap hm-rows">
        {rows.map((r) => (
          <article key={r.label} className="hm-row">
            <div className="hm-row-text">
              <p className="eyebrow">{r.label}</p>
              <h3 className="hm-row-h">{r.h}</h3>
              <p className="hm-row-body">{r.body}</p>
              <Link href={r.link.href} className="chev-link">
                {r.link.text}
              </Link>
            </div>
            <div className="hm-panel">{r.art}</div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------- E5. The course ------------------------------- */

export function HmCourse() {
  return (
    <section id="home-course" className="hm-course" aria-labelledby="course-h">
      <div className="wrap">
        <header className="hm-head">
          <p className="eyebrow">The course</p>
          <h2 id="course-h" className="t-h2">
            {Word(courseStats.units)} units. {Word(courseStats.lessons)} lessons.
          </h2>
        </header>
        <div className="hm-units">
          {units.map((u) => (
            <article key={u.id} className="hm-unit" data-unit={((u.n - 1) % 3) + 1}>
              <header className="hm-unit-head">
                <p className="hm-unit-n">Unit {u.n}</p>
                <h3>{u.title}</h3>
              </header>
              <p className="hm-unit-desc">{u.description}</p>
              <ol className="hm-lessons" aria-label={`Lessons in unit ${u.n}, ${u.title}`}>
                {u.lessons.map((l, i) => (
                  <li key={l.id}>
                    <Link href={`/lesson/${l.id}`} className="hm-lesson">
                      <span className="hm-lesson-n num" aria-hidden="true">
                        {u.n}.{i + 1}
                      </span>
                      <span className="hm-lesson-t">{l.title}</span>
                      <span className="hm-lesson-min num">{l.minutes} min</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- E6. Try one more ------------------------------ */

export function HmTry() {
  const unit = tryQuestion.lessonN.split(".")[0];
  return (
    <section id="home-try" className="hm-sec" aria-labelledby="try-h">
      <div className="wrap">
        <header className="hm-head">
          <p className="eyebrow">Try it</p>
          <h2 id="try-h" className="t-h2">
            Try one from unit {unit}.
          </h2>
        </header>
        <div className="hm-card hm-try-card">
          <HomeQuestion q={tryQuestion} variant="section" />
        </div>
      </div>
    </section>
  );
}

/* --------------------------------- E7. Questions -------------------------------- */

export function HmFaq() {
  return (
    <section id="home-qa" className="hm-sec hm-qa" aria-labelledby="qa-h">
      <div className="wrap">
        <header className="hm-head">
          <p className="eyebrow">Questions</p>
          <h2 id="qa-h" className="t-h2">
            Fair questions.
          </h2>
        </header>
        <dl className="hm-faq">
          {faq.map((f) => (
            <div key={f.q} className="hm-faq-item">
              <dt>{f.q}</dt>
              <dd>{f.a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* -------------------------------- E8. Closing band ------------------------------ */

export function HmClose() {
  return (
    <section className="wrap hm-close-wrap" aria-labelledby="close-h">
      <div className="hm-close">
        <div className="hm-close-text">
          <h2 id="close-h" className="t-h2">
            Lesson 1 takes {word(first.minutes)} minutes.
          </h2>
          <p>Free. No account. Start now, stop whenever.</p>
          <Link href={firstLessonHref} className="btn btn-sun btn-lg">
            Start lesson 1
          </Link>
        </div>
        <div className="hm-close-art" aria-hidden="true">
          <Star className="hm-cstar-1" />
          <Star className="hm-cstar-2" />
          <Star className="hm-cstar-3" />
          <Star className="hm-cstar-4" />
          <Star className="hm-cstar-5" />
          <Star className="hm-cstar-6" />
          <Pip pose="cheer" size={160} className="hm-close-pip" />
        </div>
      </div>
    </section>
  );
}
