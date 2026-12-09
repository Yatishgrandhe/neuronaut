import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Design decisions",
  description: "Why Neuronaut looks and works the way it does: palette, type, layout, the hero, and accessibility.",
};

const DECISIONS: { topic: string; choice: string; why: string }[] = [
  {
    topic: "Idea",
    choice: "Daylight mission control: a bright white console, one violet for anything you can press, and Pip in tangerine. Shapes are round and chunky, and every button has a bottom edge that moves down when you press it.",
    why: "Neuronaut is “neuron” plus “astronaut”. This version keeps the space idea as small accents (the lesson path is an orbit, sparkles are four-point stars) and turns the lights on, so the site feels like a friendly learning app rather than a dark tech page.",
  },
  {
    topic: "Color",
    choice: "Dark ink on white, one violet (#5b3df5) for buttons and links, and signal colours that each mean one thing: green for right, red for not quite, yellow for XP and orange for the streak. A matching dark theme.",
    why: "One primary colour means the next step is always obvious, and white text on the violet passes 4.5:1 contrast. Right and wrong are never shown by colour alone; the icon and the words change too.",
  },
  {
    topic: "Type",
    choice: "Two typefaces: Fredoka, a rounded display face, for headings, buttons, chips and numbers, and Lexend for everything you read. (Instrument Serif is loaded only in the design lab.)",
    why: "Fredoka gives short, loud text a friendly, chunky feel. Lexend has open shapes, generous spacing and clearly different l, I and 1, which helps when reading prompts on a phone.",
  },
  {
    topic: "Hero",
    choice: "A light hero with the headline, two buttons and, beside them, the real first question of lesson 1, which you can answer in place. Pip waves from the corner of the card. The headline is plain text that paints on the first frame.",
    why: "Strong learning sites put the product in the hero, so ours is a working question rather than decoration. An earlier version had an animated WebGL particle field on a dark sky; it needed a dark canvas, said nothing about the product and added JavaScript, so it now lives only in the design lab.",
  },
  {
    topic: "Layout",
    choice: "A bright home page in clear sections: four true facts about the course, how a lesson works in three steps, three feature rows, the three units with their lessons, one more question to try, the questions people ask, and one dark closing band with the Start button.",
    why: "Each section answers one question a new visitor has. We avoided made-up testimonials, logo bars and pricing because Neuronaut is free and new.",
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
