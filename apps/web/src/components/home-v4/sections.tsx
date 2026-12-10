import Link from "next/link";
import { faq } from "../home-sky/content";
import { Note } from "../notebook";
import { Planner } from "./planner";

/* ------------------------------ 7. Review planner ------------------------------ */

export function PlannerSection() {
  return (
    <section id="home-review" className="plS" aria-labelledby="pl-h">
      <div className="wrap">
        <div className="pl-head">
          <h2 id="pl-h" className="t-h2">
            Forgetting is normal. We plan for it.
          </h2>
          <p className="t-body">
            Each slip is a lesson with a question you missed, filed on the day it comes back. Get it right and it moves
            further out. <Link href="/review">Open Review</Link>
          </p>
        </div>
        <Planner />
      </div>
    </section>
  );
}

/* --------------------------------- 8. Made by --------------------------------- */

export function MadeBy() {
  return (
    <section id="home-made" className="mb" aria-labelledby="mb-h">
      <div className="wrap mb-grid">
        <div className="mb-note">
          <h2 id="mb-h" className="t-h3">
            Why we made this
          </h2>
          {/*
            TODO(owner): rewrite this note in your own voice. Everything below is taken from /about
            and nothing else: no names, school, grade or story have been invented. Add who you are,
            why you built Neuronaut and anything personal you want here.
          */}
          <p className="t-body">
            Students are already using AI. Most were never taught how it works, when it&rsquo;s wrong, or how to use it
            honestly. We built Neuronaut to teach those three things in short lessons. There is no account, no ads and no
            trackers, and your progress lives in your browser.
          </p>
          {/* TODO(owner): sign with your real name(s). */}
          <Note as="p" tone="graphite" rotate={-2} className="mb-sign">
            the Neuronaut team
          </Note>
          <p className="mb-more">
            <Link href="/about">More about Neuronaut</Link>
          </p>
        </div>
        <p className="mb-teachers">
          <strong>Teachers:</strong> it&rsquo;s free to use in class. No logins to manage.
        </p>
      </div>
    </section>
  );
}

/* ----------------------------------- 9. FAQ ----------------------------------- */

export function Faq() {
  return (
    <section id="home-qa" className="fq" aria-labelledby="fq-h">
      <div className="wrap fq-grid">
        <h2 id="fq-h" className="t-h2">
          Fair questions.
        </h2>
        <dl className="fq-list">
          {faq.map((f) => (
            <div key={f.q} className="fq-item">
              <dt>{f.q}</dt>
              <dd>{f.a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
