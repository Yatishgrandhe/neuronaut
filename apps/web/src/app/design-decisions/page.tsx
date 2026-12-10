import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Design decisions",
  description: "Why Neuronaut looks and works the way it does: palette, type, layout, the hero, and accessibility.",
};

const DECISIONS: { topic: string; choice: string; why: string }[] = [
  {
    topic: "Idea",
    choice: "Show your work: the site looks like a student's notebook. White quad-ruled sheets with a red margin line, red-pen checks and circles, highlighter over the words that matter, one taped-in archival photo, and Pip as a sticker. Everything around those is plain: flat paper, ink text, thin rules.",
    why: "A course about using AI honestly should show its working. A notebook is where a student's own thinking lives, and a teacher's red pen is how mistakes get explained, so the same marks carry the quiz feedback.",
  },
  {
    topic: "Color",
    choice: "Ink on cool white paper, Pip orange for the one main button, red pen for corrections, highlighter yellow behind key words, ballpoint blue for links, focus and anything selected, and one green used only for a right answer. No gradients and no dark theme; paper is light.",
    why: "Each colour is a real writing tool with one job, so nothing has to be learned. Text on the orange button is ink, not white, which gives 5.8:1 contrast; body text is at least 4.5:1 everywhere. Right and wrong are never shown by colour alone; a mark and words say it too.",
  },
  {
    topic: "Type",
    choice: "Schibsted Grotesk (700 and 800) for headings only. Atkinson Hyperlegible Next for everything you read or press. Shantell Sans for handwritten notes, captions and Pip's name. Atkinson Hyperlegible Mono for the A to D answer keys.",
    why: "Atkinson Hyperlegible was made with the Braille Institute so that similar letters (l, I, 1; O, 0) are easy to tell apart, which matters when you read prompts on a phone. Shantell Sans looks handwritten without being hard to read, and it is kept to short notes.",
  },
  {
    topic: "Hero",
    choice: "A plain headline, one button and the first setup question on the left; on the right, a small stack of real lesson cards, with the first question of lesson 1.1 in front, which you can answer in place. The headline is plain text that paints on the first frame.",
    why: "Strong learning sites put the product near the top, so the picture in the hero is the product itself, working, rather than decoration. Asking what brings you here on the first screen means setup starts with one tap and never asks it twice. The 1960 Mark I Perceptron photo, real and credited history, now sits on the first unit's card.",
  },
  {
    topic: "Layout",
    choice: "A home page in eight parts: the hero, four facts about the course, Learn / Practice / Ask Pip tabs over one working demo, three unit cards, a fine / not fine honor code, a seven-day review planner, the questions people ask with a short note on why we made it, and one closing button.",
    why: "Each part answers one question a new visitor has. We avoided made-up testimonials, user counts, logo bars and rows of identical cards because Neuronaut is free and new, and because those say nothing about it.",
  },
  {
    topic: "Motivation",
    choice: "XP, levels, streaks with freezes, and badges, but no lives, no public leaderboards and no guilt messages.",
    why: "Progress you can see helps people come back; pressure and public ranking can make learners anxious.",
  },
  {
    topic: "Privacy",
    choice: "No account. Progress stays in your browser. Ask Pip asks first, and says on screen what it sends.",
    why: "Students shouldn’t have to hand over personal data to learn. The only thing that leaves the device is what you type into Ask Pip.",
  },
  {
    topic: "Accessibility",
    choice: "Visible focus everywhere, 44 px touch targets, real headings and labels, reduced-motion support, and layouts that work at 320 px and 200% zoom.",
    why: "We aim for WCAG 2.2 AA so every student can use it, including on a phone or a school Chromebook.",
  },
];

export default function DesignDecisionsPage() {
  return (
    <article className="wrap doc">
      <header className="doc-head">
        <h1>Design decisions</h1>
        <p className="lede">
          The choices behind Neuronaut and the reason for each. More on the process is on{" "}
          <Link href="/how-we-built-it">How we built it</Link>.
        </p>
      </header>
      <dl className="doc-dl">
        {DECISIONS.map((d) => (
          <div key={d.topic} style={{ display: "contents" }}>
            <dt>{d.topic}</dt>
            <dd>
              <p>{d.choice}</p>
              <p className="doc-why">
                <strong>Why:</strong> {d.why}
              </p>
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
