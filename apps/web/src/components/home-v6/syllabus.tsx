import Link from "next/link";
import type { ReactNode } from "react";
import { allLessons } from "@neuronaut/core";
import { courseStats, units } from "../home-sky/content";
import { SyllabusExplorer, type SyllabusLesson, type SyllabusUnit } from "./syllabus-explorer";

/* The home page's course section (DESIGN.md v6, "Syllabus explorer"): one split pane. Left, the
   whole course as a table of contents; right, a preview of whichever lesson is active. This file is
   the server half: the header, the lesson data and the twelve "specimens" (the picture in the
   preview's frame). Every word in a specimen is taken from the lesson it stands for. */

const totalMinutes = units.reduce((n, u) => n + u.minutes, 0);
const pad = (n: number) => String(n).padStart(2, "0");

/* ---------- Specimens ---------- */

/** Unit 1: the Mark I Perceptron, 1960 (public domain), in plain greyscale. Lazy: it is far below the fold. */
const Perceptron = (
  <figure className="sy-fig">
    <div className="sy-frame">
      <picture>
        <source type="image/avif" srcSet="/images/perceptron-gray-800.avif 800w, /images/perceptron-gray-1200.avif 1200w" sizes="(min-width: 1024px) 540px, calc(100vw - 48px)" />
        <source type="image/webp" srcSet="/images/perceptron-gray-800.webp 800w, /images/perceptron-gray-1200.webp 1200w" sizes="(min-width: 1024px) 540px, calc(100vw - 48px)" />
        {/* Pre-sized AVIF / WebP files in a <picture>: no image runtime, no layout shift. */}
        <img
          src="/images/perceptron-gray-1200.webp"
          width={1200}
          height={675}
          loading="lazy"
          decoding="async"
          alt="A man in a white shirt adjusts the camera and lamps of the Mark I Perceptron, in front of its racks of wiring."
        />
      </picture>
    </div>
    <figcaption className="sy-cap">Mark I Perceptron, 1960. U.S. Navy / National Museum of the U.S. Navy, public domain.</figcaption>
  </figure>
);

/** A prompt, before and after: the vague one struck through, the better one under it with what it added marked. */
function PromptDiff({ from, before, after, marks }: { from: string; before: string; after: string; marks: string[] }) {
  // Split `after` around each marked phrase, in order.
  const parts: ReactNode[] = [];
  let rest = after;
  marks.forEach((m, i) => {
    const at = rest.indexOf(m);
    if (at < 0) throw new Error(`Syllabus specimen: "${m}" is not in the prompt`);
    if (at > 0) parts.push(rest.slice(0, at));
    parts.push(<mark key={i}>{m}</mark>);
    rest = rest.slice(at + m.length);
  });
  if (rest) parts.push(rest);
  return (
    <figure className="sy-fig">
      <div className="sy-frame sy-type">
        <p className="sy-line">
          <span className="sy-k">Before</span>
          <del className="sy-del">{before}</del>
        </p>
        <p className="sy-line">
          <span className="sy-k">After</span>
          <ins className="sy-ins">{parts}</ins>
        </p>
      </div>
      <figcaption className="sy-cap">{from}</figcaption>
    </figure>
  );
}

/** A short passage with one phrase underlined and a note in the margin, the way a teacher marks a draft. */
function Marked({ from, text, mark, note }: { from: string; text: string; mark: string; note: string }) {
  const at = text.indexOf(mark);
  if (at < 0) throw new Error(`Syllabus specimen: "${mark}" is not in the passage`);
  return (
    <figure className="sy-fig">
      <div className="sy-frame sy-type sy-marked">
        <p className="sy-passage">
          {text.slice(0, at)}
          <u className="sy-u">{mark}</u>
          {text.slice(at + mark.length)}
        </p>
        <p className="sy-note">
          <span className="visually-hidden">Margin note on the underlined words: </span>
          {note}
        </p>
      </div>
      <figcaption className="sy-cap">{from}</figcaption>
    </figure>
  );
}

/* The text of each specimen is looked up in the lesson, not typed here, so it cannot drift from the course. */
const lesson = (id: string) => {
  const l = allLessons.find((x) => x.id === id);
  if (!l) throw new Error(`Syllabus: no lesson ${id}`);
  return l;
};
const question = (id: string, q: string) => {
  const e = lesson(id).exercises.find((x) => x.id === q);
  if (!e) throw new Error(`Syllabus: no question ${id}/${q}`);
  return e;
};
/** One of a question's options or tiles, checked to exist. */
const pick = (id: string, q: string, i: number) => {
  const e = question(id, q);
  const list = e.kind === "choice" ? e.options : e.kind === "order" ? e.tiles : [];
  if (!list[i]) throw new Error(`Syllabus: ${id}/${q} has no item ${i}`);
  return list[i].replace(/^"|"$/g, "");
};
const statement = (id: string, q: string) => {
  const e = question(id, q);
  if (e.kind !== "truefalse") throw new Error(`Syllabus: ${id}/${q} is not a statement`);
  return e.statement;
};
const napClaim = (() => {
  const e = question("t3-verify", "q1");
  if (e.kind !== "choice" || !e.passage) throw new Error("Syllabus: the verification lab's passage is missing");
  return e.passage.replace(/^"|"$/g, "");
})();
const hintTiles = question("t4-ai-as-tutor", "q4");
const disclosure = question("e1-integrity", "q3");
const tiles = (e: typeof hintTiles) => (e.kind === "order" ? e.answer.map((i) => e.tiles[i]).join(" ") : "");

const SPECIMEN: Record<string, ReactNode> = {
  // 2.1: two answers to "Which prompt will most likely get a useful study aid?"
  "t1-prompt-basics": (
    <PromptDiff
      from="Two of the prompts lesson 2.1 asks you to choose between."
      before={pick("t1-prompt-basics", "q1", 1)}
      after={pick("t1-prompt-basics", "q1", 2)}
      marks={["Act as a biology tutor.", "I'm in 9th grade", "in a 4-row table", "ask me one check question"]}
    />
  ),
  // 2.2: two follow-ups from "Which follow-up best helps you find gaps in an AI summary?"
  "t2-iterate": (
    <PromptDiff
      from="Two follow-ups from lesson 2.2: one asks for more, one asks what is missing."
      before={pick("t2-iterate", "q4", 2)}
      after={pick("t2-iterate", "q4", 1)}
      marks={["important points or counterarguments", "leave out"]}
    />
  ),
  // 2.3: the AI answer the lesson asks you to inspect.
  "t3-verify": <Marked from="The AI answer lesson 2.3 asks you to inspect. The journal is made up." text={napClaim} mark="(Johnson & Lee, Journal of Teen Sleep Science, 2019, p. 212)" note="Verify source" />,
  // 2.4: the hint-only prompt the lesson has you build, against its distractor tile.
  "t4-ai-as-tutor": (
    <PromptDiff
      from="The hint-only prompt you build in lesson 2.4."
      before={pick("t4-ai-as-tutor", "q4", 3)}
      after={tiles(hintTiles)}
      marks={["Don't give me the answer.", "a hint for the next step"]}
    />
  ),
  // 3.1: the disclosure statement the lesson has you put in order.
  "e1-integrity": <Marked from="The disclosure note you put in order in lesson 3.1." text={tiles(disclosure)} mark="I used ChatGPT" note={lesson("e1-integrity").cards[1].title} />,
  // 3.2: a statement from the lesson (it is true).
  "e2-citing-ai": <Marked from="A statement from lesson 3.2. It is true." text={statement("e2-citing-ai", "q2")} mark="after confirming they exist" note="Verify source" />,
  // 3.3: a statement from the lesson (it is false).
  "e3-bias": <Marked from="A statement from lesson 3.3. It is false." text={statement("e3-bias", "q2")} mark="automatically neutral" note="Question this" />,
  // 3.4: a statement from the lesson (it is true), and the action the lesson pairs with a suspected deepfake.
  "e4-privacy-impact": <Marked from="A statement from lesson 3.4. It is true." text={statement("e4-privacy-impact", "q2")} mark="could be AI-generated" note="Find the original source" />,
};

/* ---------- Data for the client island ---------- */

const UNITS: SyllabusUnit[] = units.map((u) => ({
  n: pad(u.n),
  title: u.title,
  minutes: u.minutes,
  lessons: u.lessons.map((l): SyllabusLesson => {
    return {
      id: l.id,
      n: l.n,
      title: l.title,
      minutes: l.minutes,
      // The lesson's own summary, as written in the course.
      about: l.summary,
      specimen: u.n === 1 ? "photo" : l.id,
    };
  }),
}));
for (const u of UNITS) for (const l of u.lessons) if (l.specimen !== "photo" && !SPECIMEN[l.specimen]) throw new Error(`Syllabus: no specimen for ${l.id}`);

export function Syllabus() {
  return (
    <section id="home-course" className="h6-sec sy" aria-labelledby="units-h">
      <div className="w6 sy-w">
        <div className="sy-head">
          <div>
            <h2 id="units-h" className="h6-h2">
              Three units, in order.
            </h2>
            <p className="sy-meta">
              <span className="num">{courseStats.units}</span> units · <span className="num">{courseStats.lessons}</span> lessons ·{" "}
              <span aria-hidden="true">~</span>
              <span className="visually-hidden">about </span>
              <span className="num">{totalMinutes}</span> min total
            </p>
          </div>
          <Link href="/learn" className="link-arrow sy-all">
            See every lesson <span aria-hidden="true">→</span>
          </Link>
        </div>
        <SyllabusExplorer units={UNITS} specimens={{ photo: Perceptron, ...SPECIMEN }} />
      </div>
    </section>
  );
}
