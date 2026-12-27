import type { Metadata } from "next";
import Link from "next/link";
import { modules, photoCredit, photos } from "@neuronaut/core";
import { LessonArt } from "@/components/lesson-art";
import { Photo, PhotoCredit, USED_PHOTOS } from "@/components/photo";
import { Mark, Pip } from "@/components/brand";
import "../docs.css";

export const metadata: Metadata = {
  title: "About & sources",
  description: "Why Neuronaut exists, how it's designed, where the content comes from, and photo credits.",
};

export default function AboutPage() {
  return (
    <div className="about ab">
      <header className="wrap about-hero">
        <div>
          <h1>Why Neuronaut exists</h1>
          <p className="lede">
            Students are already using AI. Most were never taught how it works, when it&rsquo;s wrong, or how to use it
            honestly. Neuronaut teaches those three things in short lessons that feel like progress, not a lecture.
          </p>
        </div>
        <figure className="ab-photo">
          <Photo name="classroom" width={720} height={480} priority sizes="(min-width: 1024px) 520px, 100vw" />
          <figcaption>
            <PhotoCredit name="classroom" />
          </figcaption>
        </figure>
      </header>

      <section className="wrap ab-sec" aria-labelledby="design-h">
        <h2 id="design-h">How it&rsquo;s designed</h2>
        <dl className="ab-rows">
          <div>
            <dt>Learning science first</dt>
            <dd>
              Short lessons, retrieval practice with immediate explanations, and spaced review of missed questions. These are
              well-studied ways to make learning last.
            </dd>
          </div>
          <div>
            <dt>Motivation without pressure</dt>
            <dd>
              XP, levels, streaks and badges make progress visible. Streak freezes cover missed days, mistakes never cost
              lives, and there are no public leaderboards.
            </dd>
          </div>
          <div>
            <dt>Private by default</dt>
            <dd>
              No account, no ads, no trackers. Progress lives in your browser. Ask Pip sends only your questions to Claude, and
              only after you agree.
            </dd>
          </div>
        </dl>
      </section>

      <section className="wrap ab-sec" aria-labelledby="brand-h">
        <h2 id="brand-h">The mark and the mascot</h2>
        <div className="ab-brand">
          <figure>
            <Mark size={112} />
            <figcaption>
              The Neuronaut mark is an <strong>N</strong> drawn as a neural pathway. It climbs from a starting node, through
              practice, to the goal: the orange dot.
            </figcaption>
          </figure>
          <figure>
            <Pip mood="happy" size={112} />
            <figcaption>
              <strong>Pip</strong>, our guide, is one of those nodes come to life. Pip cheers when you&rsquo;re right and thinks with
              you when you&rsquo;re not.
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="wrap ab-sec" aria-labelledby="src-h">
        <h2 id="src-h">Curriculum sources</h2>
        <div>
          <p className="ab-intro">
            All lesson text and questions were written for Neuronaut. We aligned them with these frameworks and guides; we
            link to them rather than copy them.
          </p>
          <div className="ab-src">
            {modules.map((m) => (
              <div key={m.id}>
                <h3>{m.title}</h3>
                <ul className="src-list">
                  {m.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url}>{s.label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap ab-sec" id="tsa" aria-labelledby="tsa-h">
        <h2 id="tsa-h">TSA documentation</h2>
        <div>
          <ul className="ab-docs">
            <li>
              <Link href="/copyright-checklist">Copyright checklist</Link>
              <a href="/docs/student-copyright-checklist.pdf">PDF</a>
            </li>
            <li>
              <Link href="/work-log">Work log</Link>
              <a href="/docs/student-work-log.pdf">PDF</a>
            </li>
            <li>
              <Link href="/sources">Sources</Link>
            </li>
            <li>
              <Link href="/how-we-built-it">How we built it</Link>
            </li>
            <li>
              <Link href="/design-decisions">Design decisions</Link>
            </li>
          </ul>
        </div>
      </section>

      <section className="wrap ab-sec" id="credits" aria-labelledby="cr-h">
        <h2 id="cr-h">Picture and type credits</h2>
        <ul className="ab-credits">
          {USED_PHOTOS.map((k) => {
            const p = photos[k];
            const c = photoCredit(p);
            return (
              <li key={k}>
                <Photo name={k} width={480} height={320} sizes="(min-width: 768px) 260px, 100vw" />
                <div>
                  <h3>{p.alt}</h3>
                  <p>
                    Photo by <a href={c.photographerUrl}>@{p.by}</a> on <a href={c.photoUrl}>Unsplash</a>, used under the{" "}
                    <a href="https://unsplash.com/license">Unsplash License</a>. At the top of this page.
                  </p>
                </div>
              </li>
            );
          })}
          <li>
            <LessonArt name="f3-how-llms-work" sizes="(min-width: 768px) 260px, 100vw" />
            <div>
              <h3>The paper models</h3>
              <p>
                Every lesson picture is a small 3D scene we built and rendered in Blender on our own computer. The code that describes each
                scene was written with Claude Code, an AI assistant. Details are on <Link href="/sources#src-assets">Sources</Link>.
              </p>
            </div>
          </li>
          <li>
            <span className="ab-type" aria-hidden="true">
              Aa
            </span>
            <div>
              <h3>Type and icons</h3>
              <p>
                Source Serif 4 (Frank Grießhammer, Adobe), IBM Plex Sans (Mike Abbink, Bold Monday, IBM) and Schibsted Grotesk
                (Bakken &amp; Bæck, Henrik Kongsvoll), all under the SIL Open Font License 1.1 and self-hosted. Icons are Lucide
                (ISC License).
              </p>
            </div>
          </li>
        </ul>
        <p className="ab-intro ab-all">
          Every asset and licence, including ones from earlier versions of the site, is on the{" "}
          <Link href="/copyright-checklist">copyright checklist</Link>.
        </p>
      </section>
    </div>
  );
}
