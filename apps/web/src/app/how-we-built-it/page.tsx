import type { Metadata } from "next";
import Link from "next/link";
import { DocToc } from "@/components/doc-toc";
import "../docs.css";
import { BKT, GRACE_DAYS, HALF_LIFE_DAYS, MASTERED, PRACTICE_SIZE, XP, allLessons, modules, totalExercises } from "@neuronaut/core";

export const metadata: Metadata = {
  title: "How we built it",
  description:
    "The learning problem Neuronaut solves, how its mastery model, spaced review and adaptive practice work, how it is tested, and where AI helped.",
};

/** Who did what. `null` = the team must fill it in (TODO(team)). */
const PARTS: { part: string; student: string | null; ai: string | null }[] = [
  { part: "Research and event rules", student: null, ai: "Claude Code ran research passes and drafted the plan." },
  { part: "Lesson text and questions", student: null, ai: null },
  { part: "Learning engine (mastery, review, practice)", student: null, ai: "Written with Claude Code, with automated tests." },
  { part: "Word planet renderer (Rust/WebAssembly), no longer on the home page", student: null, ai: null },
  { part: "Site code and design", student: null, ai: "Built with Claude Code." },
  { part: "3D pictures, loops and film", student: null, ai: "The Blender scenes are Python code written with Claude Code, then rendered on our own computer." },
  { part: "Scene pictures and moving scenes", student: null, ai: "Generated on our own computer: pictures with Z-Image Turbo, short clips with Wan 2.2. Claude Code wrote the prompts and chose the results." },
  { part: "Design review", student: null, ai: "AI role-play (not real judges): Haiku agents acted as five reviewers." },
];

const TESTS = 72;

export default function HowWeBuiltItPage() {
  const hasStudents = PARTS.some((p) => p.student);
  return (
    <article className="wrap doc doc7">
      <header className="doc-head">
        <h1>How we built it</h1>
        <p className="lede">
          Neuronaut teaches high schoolers how AI works, how to use it well, and how to use it honestly: {modules.length} modules,{" "}
          {allLessons.length} lessons and {totalExercises()} practice questions. Here is how it works, how we tested it, and where AI helped.
        </p>
      </header>

      <DocToc
        items={[
          { id: "problem", label: "The learning problem" },
          { id: "pieces", label: "How the pieces fit" },
          { id: "mastery", label: "How it decides what you see next" },
          { id: "testing", label: "How we tested it" },
          { id: "who", label: "Who did what" },
          { id: "hero", label: "The home page hero" },
          { id: "content", label: "Is the content checked?" },
        ]}
      />

      <div className="doc-main">
        <p className="doc-note">
          <strong>Before submission:</strong> the team adds names, who did each part, and the AI-use reflection in their own
          words. Those sections fill in here automatically.
        </p>

      <h2 id="problem">The learning problem</h2>
      <p>
        Students already use AI for school, but most have never been taught what it is doing or when it is wrong. A one-off
        assembly or worksheet doesn&rsquo;t stick: people forget most of a new idea within days unless they come back to it.
        So Neuronaut has two jobs. Teach the ideas in short lessons, and then bring each idea back at the right time until the
        learner really knows it.
      </p>

      <h2 id="pieces">How the pieces fit</h2>
      <dl className="doc-dl">
        <dt>packages/core</dt>
        <dd>
          Pure TypeScript with no browser code: the lessons, answer checking, XP and streaks, the review scheduler, the mastery
          model and practice selection. Every function takes the date as an input, so tests are exact.
        </dd>
        <dt>apps/web</dt>
        <dd>Next.js site. It shows lessons and the dashboard and saves progress in this browser (no account).</dd>
        <dt>Ask Pip</dt>
        <dd>
          The only part that sends anything to a language model. A small search ranks our own lesson passages (BM25), and Claude answers from
          them. It is told to explain, not to write graded work.
        </dd>
        <dt>Train</dt>
        <dd>
          <Link href="/train">Train</Link> runs a small image model we wrote ourselves. It learns from your drawings inside your
          browser, in a background worker, and forgets them when you leave the page.
        </dd>
      </dl>

      <h2 id="mastery">How Neuronaut decides what you see next</h2>
      <h3>1. Mastery: Bayesian Knowledge Tracing</h3>
      <p>
        Each lesson is one skill. For each one we keep a number between 0 and 1: how likely it is that you know it. It starts at{" "}
        {BKT.init}. After every answer we update it with Bayes&rsquo; rule. A right answer might mean you know it, or you
        guessed; a wrong answer might mean you don&rsquo;t know it, or you slipped (we allow a {BKT.slip * 100}% slip). Then
        we add a {BKT.learn * 100}% chance that you learned it from the explanation you just read.
      </p>
      <p>
        Guessing depends on the question. A true-or-false guess is right half the time, a four-option question a quarter of
        the time, and putting tiles in order by luck almost never. So a right ordering answer raises your estimate more than a
        right true-or-false answer. At {MASTERED * 100}% a skill counts as mastered. One wrong answer after many right ones is
        treated as a slip; three in a row are not.
      </p>
      <h3>2. Forgetting</h3>
      <p>
        Plain Bayesian Knowledge Tracing assumes you never forget. We added a forgetting curve. For the first {GRACE_DAYS} days
        after you practise nothing changes, which matches the review schedule&rsquo;s early gaps. After that, the part of your
        estimate above the starting value halves every {HALF_LIFE_DAYS} days. A lesson you aced a month ago is no longer
        &ldquo;Mastered&rdquo;, so it comes back in Practice.
      </p>
      <h3>3. Practice picks your weakest lessons</h3>
      <p>
        <Link href="/practice">Practice</Link> builds a set of {PRACTICE_SIZE} questions from lessons you have finished. Each
        lesson&rsquo;s chance of being picked is one minus your mastery, so a lesson at 40% comes up three times as often as one
        at 80%. Lessons you&rsquo;ve mastered sit out unless everything is mastered. Practice and Review share one queue. A
        question you miss in practice goes into Review, and a right answer on a question that is due counts as reviewing
        it.
      </p>
      <h3>4. Review: spaced repetition</h3>
      <p>
        A question you miss comes back the same day, then after 1, 3, 7 and 16 days (a Leitner system). Each right answer moves it to the next,
        longer gap; a miss sends it back to the start. Right five times in a row and it leaves Review.
      </p>
      <h3>5. The &ldquo;Next&rdquo; card</h3>
      <p>
        The dashboard puts these together in a fixed order. First come reviews that are due, because spacing only works if you
        review on time. Next comes a finished lesson below 60%, then the next new lesson, and finally practice on whatever is
        weakest.
      </p>
      <h3>6. Lessons, flashcards and Match</h3>
      <p>
        We studied how Duolingo, Quizlet, Brilliant and Khan Academy design practice and kept the patterns that help
        learning, not the ones that pressure teens. In a lesson you pick an answer and press Check. A miss shows the right
        answer and why straight away, and the question comes back at the end of the lesson, up to twice. The course page marks one
        clear next step and shows a mastery level on every finished lesson. <Link href="/practice/flashcards">Flashcards</Link> turn
        each idea and each true-or-false claim into a card you sort into &ldquo;Still learning&rdquo; or &ldquo;Know
        it&rdquo;, and the ones you&rsquo;re still learning come back next round. <Link href="/practice/match">Match</Link>{" "}
        pairs terms with their meanings, with an optional clock and no penalty for a wrong pair. There are no lives, no
        leaderboards and no paid streak repairs.
      </p>
      <h3>Points, levels and streaks</h3>
      <p>
        A first-try answer is worth {XP.correctFirstTry} XP and a second-try answer {XP.correctAfterRetry}. Finishing a lesson
        adds {XP.lessonComplete}, and a perfect lesson adds {XP.perfectBonus} more. Repeating a lesson earns half, and practice
        earns less than new lessons, so grinding never beats learning something new. A missed day uses up a streak freeze
        automatically; you earn one every seven days in a row.
      </p>

      <h2 id="testing">How we tested it</h2>
      <ul>
        <li>
          {TESTS} automated tests on the engine (<code>pnpm --filter @neuronaut/core test</code>). They check the Bayes formula
          against numbers worked out by hand, and properties over thousands of random cases: estimates stay between 0 and 1, a
          right answer never lowers mastery, and more days never raise it. They also cover streak freezes, review timing,
          importing damaged or old save files, merging two saves, the flashcard deck and Match rounds (every tile has
          exactly one partner), and Ask Pip&rsquo;s lesson search. Each idea card&rsquo;s
          title must find its own lesson, and questions written the way students ask, such as &ldquo;why do chatbots make up fake
          sources&rdquo; must reach the right one. That test caught a real gap: the search didn&rsquo;t know
          &ldquo;sources&rdquo; and &ldquo;source&rdquo; were the same word, so we added stemming.
        </li>
        <li>
          The tests found three real merge bugs, all now fixed. Merging two saves dropped the review queue. When the first
          save was the newer one, the merge ignored the other save completely. And merging an old save could bring back a
          question you had already mastered, so mastered questions are now recorded. One known limit is still there: merging keeps the
          larger XP total rather than adding the two, because a save doesn&rsquo;t record which device earned what.
        </li>
        <li>
          On the production build, Lighthouse scored accessibility, best practices and SEO at 100. We also measured page speed
          on a slowed-down phone (details on the <Link href="/work-log">work log</Link>).
        </li>
      </ul>

      <h2 id="who">Who did what</h2>
      {/* Roles are spelled out because phones lay the rows out as blocks, which drops table semantics. */}
      <table className="rec rec-who" role="table" aria-labelledby="who">
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader">Part</th>
            {hasStudents ? <th scope="col" role="columnheader">What students did</th> : null}
            <th scope="col" role="columnheader">What AI did</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {PARTS.map((p) => (
            <tr key={p.part} role="row">
              <th scope="row" role="rowheader">{p.part}</th>
              {hasStudents ? <td role="cell" data-label="What students did">{p.student ?? "Not recorded yet"}</td> : null}
              <td role="cell" data-label="What AI did">{p.ai ?? "Not recorded yet"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 id="hero">Where the home page hero came from</h2>
      <p>
        The home page now opens with a prompt you finish one piece at a time. The network under it is laid out by the browser, with
        glass balls rendered in Blender, and the room behind it is a picture made with an AI image model on our own computer; the scores on the cards are examples we wrote, and the verdict comes from the same rules as the prompt check. The
        version before it was a paper network that sorts a leaf, which now sits beside the image trainer. We built that one in Blender,
        the free 3D program, and rendered it on our own computer. The film further down
        the page, which shows how a chatbot finds its next word, was made the same way: 240 pictures that the page draws one by one as you
        scroll. An earlier version opened with the prompt check, which now has its own section, over a canvas that drew the twelve
        lessons as a network. An earlier version showed Pip and the first question of lesson 1. Before that (until December 9, 2026) it was an animated particle field, the React Bits Particles background by
        David Haz, licensed MIT with the Commons Clause, drawn in raw WebGL2; it now lives only in the design lab. Before it, the hero was a NASA photograph of the
        Milky Way taken from the International Space Station; that photo is no longer on the home page and stays in the repo
        for the design lab. Earlier still, the hero was a word planet of our own: a small Rust
        program, compiled to WebAssembly, that took the words from our lessons, split them into tokens the way a language
        model reads them, and drew them on a turning sphere with WebGL2. The live planet started only on devices that could
        draw it smoothly, and never when reduced motion was on. It has been replaced on the home page, but the renderer is
        still in <code>apps/web/planet/src/lib.rs</code>.
      </p>

      <h2 id="content">Is the content checked?</h2>
      <p>
        Every lesson and its questions are fixed text, the same for everyone, and the team reviews all{" "}
        {allLessons.length} lessons before submission. An AI writes live in one place only, Ask Pip: its answers and its
        &ldquo;Quiz me&rdquo; questions. Both are labelled as AI-written, can be wrong, and never count toward progress.
      </p>

      <p>
        Design reasons are on <Link href="/design-decisions">Design decisions</Link>. Licences are on the{" "}
        <Link href="/copyright-checklist">copyright checklist</Link>.
      </p>
      </div>
    </article>
  );
}
