import type { Metadata } from "next";
import Link from "next/link";
import { Accordion } from "@/components/home-v6/accordion";
import { faq } from "@/components/home-sky/content";
import { Loader } from "@/components/loader";
import { StudyArt } from "@/components/study-art";
import "../home.css";
import "../study.css";
import "../progress.css";
import "./styleguide.css";

export const metadata: Metadata = {
  title: "Style guide",
  description: "Neuronaut's design system on one page: colour, type, spacing, shape and the components the home page and lessons are built from.",
};

const COLORS: { name: string; token: string; hex: string; use: string; dark?: boolean; edge?: boolean }[] = [
  { name: "Page", token: "--v6-bg", hex: "#FFFFFF", use: "The page and cards. White.", edge: true },
  { name: "Mist", token: "--v6-sand", hex: "#EEF1F6", use: "Muted surfaces: bands, stages, keycaps.", edge: true },
  { name: "Tint", token: "--v6-tint", hex: "#FFF0E8", use: "The one soft tint: the next step, a chosen option, the back of a flashcard.", edge: true },
  { name: "Ink", token: "--v6-ink", hex: "#14171C", use: "Text. 17.96 on white, 15.87 on mist.", dark: true },
  { name: "Muted", token: "--v6-muted", hex: "#565C66", use: "Secondary text. 6.73 on white, 5.95 on mist.", dark: true },
  { name: "Cobalt", token: "--v6-accent", hex: "#2B3FD6", use: "Focus rings and the correct-answer tick. 7.54 on white. Links are ink.", dark: true },
  { name: "Cobalt, deep", token: "--v6-accent-deep", hex: "#1F2FB0", use: "Cobalt, pressed or hovered.", dark: true },
  { name: "Pip orange", token: "--v6-btn", hex: "#FF5A1F", use: "The filled button, with an ink label (5.76). Never white text on it (3.12)." },
  { name: "Orange edge", token: "--v6-btn-lip", hex: "#C2410C", use: "The edge of the crosses badge, the verdict scale and the orange dot. Never text.", dark: true },
  { name: "Orange text", token: "--v6-orange-text", hex: "#B93A0A", use: "Orange as text. 5.72 on white, 5.14 on the orange tint.", dark: true },
  { name: "Orange line", token: "--v6-orange-line", hex: "#F5C2A8", use: "The edge of anything on the tint." },
  { name: "Muted red", token: "--v6-red", hex: "#A33A2C", use: "Wrong answers, “crosses the line”. 6.56 on white, 5.64 on its tint.", dark: true },
  { name: "Red tint", token: "--v6-red-tint", hex: "#F8EBE7", use: "Behind a wrong answer.", edge: true },
  { name: "Edge", token: "--v6-edge", hex: "#7C8492", use: "The outline of a control. 3.77 on white, 3.33 on mist.", dark: true },
  { name: "Edge, deep", token: "--v6-edge-deep", hex: "#646B78", use: "A darker edge under white controls (no lip). 5.36 on white.", dark: true },
  { name: "Midnight", token: "--v6-dark", hex: "#121633", use: "Page bands, the footer, the ground of every picture, and a mastered skill.", dark: true },
  { name: "Gold", token: "--v6-gold", hex: "#FFB020", use: "Paper details in the pictures. 9.66 on midnight." },
];

const TYPE: { cls: string; label: string; spec: string; sample: string }[] = [
  { cls: "t6-h1", label: "h1", spec: "Source Serif 4, 500 · 64 / 40 · 1.05", sample: "How AI works." },
  { cls: "t6-h2", label: "h2", spec: "Source Serif 4, 500 · 44 / 30 · 1.1", sample: "Three units, in order." },
  { cls: "t6-h3", label: "h3", spec: "IBM Plex Sans, 600 · 24 / 20 · 1.25", sample: "A lesson is three small moves." },
  { cls: "t6-lead", label: "Lead", spec: "IBM Plex Sans, 400 · 20 / 18 · 1.5 · muted · 48ch", sample: "Twelve lessons, four to six minutes each." },
  { cls: "t6-body", label: "Body", spec: "IBM Plex Sans, 400 · 18 / 17 · 1.6 · 65ch", sample: "Each card is one idea in plain words. Get a question wrong and you see why." },
  { cls: "t6-small", label: "Small", spec: "IBM Plex Sans, 400 · 14 · 1.5", sample: "Mark I Perceptron, 1960. U.S. Navy, public domain." },
  { cls: "t6-meta", label: "Meta", spec: "IBM Plex Sans, 500 · 13 · caps, +0.08em", sample: "Unit 1 · 4 lessons · 18 min" },
];

const SPACE = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160];

const VERDICTS = [
  { id: "fine", label: "Fine: coach mode", d: "M4.5 10.5l3.5 3.5 7.5-8" },
  { id: "depends", label: "Depends: ask your teacher", d: "M7.4 7.6a2.7 2.7 0 1 1 3.9 2.4c-.8.5-1.3 1-1.3 2M10 14.9v.1" },
  { id: "crosses", label: "Crosses the line", d: "M5.5 5.5l9 9M14.5 5.5l-9 9" },
];

/** /styleguide: the v6 tokens and components on one page (DESIGN.md "v6"). Built first, kept as the reference. */
export default function StyleGuide() {
  return (
    <div className="v6 sg">
      <header className="w6 sg-head">
        <p className="t6-meta">Neuronaut design system, v7</p>
        <h1>Style guide</h1>
        <p className="t6-lead">
          The tokens and pieces the home page and the lessons are built from. Editorial serif for headlines, a plain sans for
          everything you read or press, midnight behind the pictures, Pip orange for the one filled button, and controls you
          can feel: a hairline edge, a soft shadow and a small give when pressed.
        </p>
      </header>

      <section className="w6 sg-sec" aria-labelledby="sg-colour">
        <h2 id="sg-colour">Colour</h2>
        <ul className="sg-swatches">
          {COLORS.map((c) => (
            <li key={c.token} className="sg-swatch">
              <span className="sg-chip" style={{ background: `var(${c.token})` }} data-edge={c.edge || undefined} />
              <strong>{c.name}</strong>
              <code>
                {c.hex} · {c.token}
              </code>
              <span className="t6-small">{c.use}</span>
            </li>
          ))}
        </ul>
        <div className="sg-dark">
          <p className="t6-meta">Dark variant</p>
          <p className="t6-h2">Midnight background, near-white text.</p>
          <p>
            Text #F4F6FA (16.33), muted <span className="sg-dark-muted">#AEB6CC</span> (8.72), accent{" "}
            <span className="sg-dark-accent">#8FA0FF</span> (7.27), red <span className="sg-dark-red">#F0A297</span> (8.68), hairlines at 16%.
          </p>
        </div>
      </section>

      <section className="w6 sg-sec" aria-labelledby="sg-type">
        <h2 id="sg-type">Type</h2>
        <dl className="sg-type">
          {TYPE.map((t) => (
            <div key={t.label} className="sg-type-row">
              <dt>
                <strong>{t.label}</strong>
                <span className="t6-small">{t.spec}</span>
              </dt>
              <dd className={t.cls}>{t.sample}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="w6 sg-sec" aria-labelledby="sg-space">
        <h2 id="sg-space">Spacing</h2>
        <p className="t6-lead">An 8px base and only these steps. Sections: 128 desktop, 80 tablet, 64 phone. Page width 1200, growing past a 1500px screen, gutters 48 / 24.</p>
        <ul className="sg-space">
          {SPACE.map((s) => (
            <li key={s}>
              <span className="sg-bar" style={{ width: s }} />
              <span className="num">{s}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="w6 sg-sec" aria-labelledby="sg-shape">
        <h2 id="sg-shape">Shape, depth, motion</h2>
        <ul className="sg-shapes">
          <li className="card6">
            <strong>Card</strong>
            <span className="t6-small">Radius 16, a 1px hairline, 16 to 24px of padding. Try space and a hairline before a card, and never put a card inside a card.</span>
          </li>
          <li className="card6 sg-elevation">
            <strong>Elevation</strong>
            <span className="t6-small">No lips. Things you press have a 1px hairline (or none, on the orange button), a soft shadow, and scale to 98% (97% on chips and tags) when pressed.</span>
          </li>
          <li className="card6">
            <strong>Radius</strong>
            <span className="t6-small">Cards 16. Actions, chips and tags are pills. Answer rows 14. Keycaps 8. Badges 6.</span>
          </li>
        </ul>
      </section>

      <section className="w6 sg-sec" aria-labelledby="sg-art">
        <h2 id="sg-art">Pictures</h2>
        <div className="sg-art">
          <StudyArt name="practice" sizes="(min-width: 768px) 560px, 100vw" />
          <p>
            One picture system: small ceramic, copper and glass models on a dark wooden table, always 3:2, each showing the idea of its lesson. They are
            3D scenes built in Blender with AI help, and a large one says so underneath. A large one may also move, with a pause button. A grey box standing in for a picture is a bug.
          </p>
        </div>
      </section>

      <section className="w6 sg-sec" aria-labelledby="sg-prog">
        <h2 id="sg-prog">Mastery bars</h2>
        <p className="t6-small sg-note">
          Orange is on its way, midnight is mastered, stripes are what has faded since the last practice. The percentage and a word are
          always beside the bar, so nothing depends on colour. These three are examples.
        </p>
        <ul className="sg-bars">
          <li data-group="learning">
            <span>Still learning</span> <span className="num">62%</span>
            <span className="pg-meter" aria-hidden="true">
              <span style={{ width: "62%" }} />
            </span>
          </li>
          <li data-group="strong">
            <span>Mastered</span> <span className="num">97%</span>
            <span className="pg-meter" aria-hidden="true">
              <span style={{ width: "97%" }} />
            </span>
          </li>
          <li data-group="fading">
            <span>Fading, was 96%</span> <span className="num">71%</span>
            <span className="pg-meter" aria-hidden="true">
              <span style={{ width: "71%" }} />
              <i style={{ left: "71%", width: "25%" }} />
            </span>
          </li>
        </ul>
      </section>

      <section className="w6 sg-sec" aria-labelledby="sg-comp">
        <h2 id="sg-comp">Components</h2>

        <h3>Buttons and links</h3>
        <p className="t6-small sg-note">
          Pills, weight 600, a soft shadow and no outline. Press one: it scales to 98%.
          The filled button is Pip orange with an ink label; the quiet one is white with a hairline edge.
        </p>
        <div className="sg-row">
          <Link href="/start" className="btn btn-primary btn-lg">
            Start lesson 1 · 4 min
          </Link>
          <button type="button" className="btn btn-primary">
            Check line
          </button>
          <Link href="/review" className="btn btn-quiet">
            Open Review
          </Link>
          <button type="button" className="btn btn-quiet btn-sm">
            Start lesson 3.1
          </button>
          <button type="button" className="btn" disabled>
            Check
          </button>
          <Link href="/about" className="link">
            More about Neuronaut
          </Link>
        </div>
        <div className="sg-row sg-on-dark">
          <button type="button" className="btn on-dark">
            On the dark variant
          </button>
        </div>

        <h3>Loading</h3>
        <p className="t6-small sg-note">
          The &ldquo;N&rdquo; as a tiny network: an orange signal runs node to node, each node lights as it arrives, then the goal-dot pops.
          It fades in after 180ms, so quick page changes never flash it. With reduced motion it shows the finished mark, still.
        </p>
        <div className="sg-row">
          <Loader />
        </div>

        <h3>Chips</h3>
        <p className="t6-small sg-note">Pills with a 1px hairline and no lip. Hover and selected take an ink edge; the dot fills when chosen.</p>
        <div className="sg-row">
          <span className="chip6">
            <span className="chip6-dot" aria-hidden="true" />
            Understand how AI works
          </span>
          <span className="chip6" data-on="">
            <span className="chip6-dot" aria-hidden="true" />
            Use AI well for school <span className="visually-hidden">(selected)</span>
          </span>
        </div>

        <h3>Tags</h3>
        <p className="t6-small sg-note">Compact pill presets (the hero’s goals): mist, a 1px hairline, no lip, no radio circle. Chosen takes an ink edge, the tint and a tick on the corner.</p>
        <div className="sg-row">
          <span className="tag6">Understand how AI works</span>
          <span className="tag6" data-on="">
            Know where the line is <span className="visually-hidden">(selected)</span>
            <svg className="tag6-on" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
              <path d="M2.5 6.4l2.3 2.3 4.7-5.2" />
            </svg>
          </span>
        </div>

        <h3>Keycaps and badges</h3>
        <p className="t6-small sg-note">Answer letters are keycaps: mist, a 1px hairline, radius 8, 12px mono. “+10 xp” is a square-cornered badge, orange text on the orange tint (5.14), level, in a card’s top row.</p>
        <div className="sg-row">
          {["A", "B", "C", "D"].map((k) => (
            <span key={k} className="key6">
              {k}
            </span>
          ))}
          <span className="xp-tag">+10 xp</span>
        </div>

        <h3>Verdict badges</h3>
        <p className="t6-small sg-note">The line check’s three answers. Each has its own icon and words, never colour alone.</p>
        <ul className="sg-row sg-verdicts">
          {VERDICTS.map((v) => (
            <li key={v.id} data-verdict={v.id}>
              <span className="lc-badge">
                <svg className="lc-ico" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                  <path d={v.d} />
                </svg>
                {v.label}
              </span>
            </li>
          ))}
        </ul>

        <h3>Answer states</h3>
        <ul className="q6-opts sg-opts">
          <li className="q6-opt" data-static="" data-state="idle">
            <span className="q6-key" aria-hidden="true">A</span>
            <span className="q6-text">Not picked</span>
          </li>
          <li className="q6-opt" data-static="" data-state="right">
            <span className="q6-key" aria-hidden="true">
              <svg className="q6-ico" viewBox="0 0 20 20" focusable="false">
                <path d="M4.5 10.5l3.5 3.5 7.5-8" />
              </svg>
            </span>
            <span className="q6-text">Correct is cobalt, with a tick</span>
            <span className="q6-tag">Right answer</span>
          </li>
          <li className="q6-opt" data-static="" data-state="wrong">
            <span className="q6-key" aria-hidden="true">
              <svg className="q6-ico" viewBox="0 0 20 20" focusable="false">
                <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
              </svg>
            </span>
            <span className="q6-text">Wrong is a muted red, with the reason in words</span>
            <span className="q6-tag">Your pick</span>
          </li>
        </ul>

        <h3>Accordion</h3>
        <div className="sg-acc">
          <Accordion items={faq.slice(0, 2).map((f) => ({ q: f.q, a: <p>{f.a}</p> }))} />
        </div>
      </section>
    </div>
  );
}
