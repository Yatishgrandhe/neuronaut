import type { Metadata } from "next";
import Link from "next/link";
import { DocToc } from "@/components/doc-toc";
import "../docs.css";

export const metadata: Metadata = {
  title: "Design decisions",
  description: "Why Neuronaut looks and works the way it does: pictures, palette, type, the hero, the film, the progress page and accessibility.",
};

const DECISIONS: { topic: string; choice: string; why: string }[] = [
  {
    topic: "Idea",
    choice: "An illustrated coursebook you can answer back to. White pages, a serif for headlines, thin rules between things, a midnight band at the top of each page, and questions that work wherever they appear.",
    why: "The site started as a student's notebook, with ruled paper, tape and handwriting. Those props took attention from the lessons, so we took them out and kept what they were for: seeing your own working and why an answer is wrong.",
  },
  {
    topic: "Pictures",
    choice: "Every lesson has one small 3D model on a dark wooden table, in ceramic, copper and glass with one glowing orange part, built and rendered in Blender. Each shows the idea of its lesson: a bridge whose supports stop halfway for the limits of AI, a wall with a hole that lets only one shape through for bias.",
    why: "One style makes twelve lessons feel like one course, in a way a mix of stock photos did not. A course about honest AI use has to be honest about its own, so every large picture says the scene was built with AI help, and the copyright checklist says how.",
  },
  {
    topic: "Scenes",
    choice: "Large, realistic pictures of one school evening: a desk, a library, a classroom, a lit door. They have depth, so scrolling moves the camera into them, and one scene leads into the next thing to try. They were made with an AI image model on our own computer.",
    why: "AI lives in ordinary places, a desk or a classroom, not in glowing robots. The movement says where you are in the course. A site about disclosing AI has to disclose its own, so every page with one of these pictures says so.",
  },
  {
    topic: "Color",
    choice: "Ink on white, midnight for the page bands, and Pip orange for the main button and for anything in progress. Muted red marks a miss, and cobalt is the focus ring.",
    why: "One loud colour means the next step is always easy to find. Text on the orange button is ink, not white, which gives 5.8:1 contrast; body text is at least 4.5:1 everywhere. Right and wrong are never shown by colour alone; a mark and words say it too.",
  },
  {
    topic: "Type",
    choice: "Source Serif 4 for large headings, IBM Plex Sans for everything you read or press, and Schibsted Grotesk for the logo.",
    why: "The serif says coursebook; the sans stays clear at small sizes on a phone. Numbers use figures of equal width so columns and timers do not jitter.",
  },
  {
    topic: "Hero",
    choice: "The home page opens with one centred column that fits one screen: a headline, one start button, and a prompt you finish one piece at a time. A network of glass and copper scores what could come next, you pick, and the page says whether your prompt crosses the line.",
    why: "It is the whole course in one toy: how a chatbot chooses words, and how to use one without cheating. The scores are examples, and the page says so. The headline is plain text that paints on the first frame.",
  },
  {
    topic: "Film",
    choice: "The home page explains how a chatbot finds its next word with a short film that you play by scrolling. It has five captions, with Back and Next buttons.",
    why: "The steps happen in order, so you can stop on any one and look. Nobody has to watch it move: with reduced motion, data saving or no JavaScript it becomes five pictures with the same words.",
  },
  {
    topic: "Prompt check",
    choice: "You type something you might ask an AI for schoolwork, and the page says where it falls: fine, depends on your teacher, or over the line.",
    why: "The answer comes from rules we wrote, on your device, not from a language model, so it is instant and nothing you type is sent.",
  },
  {
    topic: "Progress page",
    choice: "One next step at the top, then every lesson with its mastery as a bar and a number, sorted into strong, still learning and fading.",
    why: "A list of points says what you did. This says what to do next, and shows what you are forgetting before a test does.",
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
  {
    topic: "Screen sizes",
    choice: "We check every page at ten sizes, from a 320 px phone to a 2560 px monitor, and on a phone turned sideways.",
    why: "A wide screen gets a second column or a larger picture, not a phone page in the middle of white space.",
  },
];
const id = (topic: string) => topic.toLowerCase().replace(/\W+/g, "-");

export default function DesignDecisionsPage() {
  return (
    <article className="wrap doc doc7">
      <header className="doc-head">
        <h1>Design decisions</h1>
        <p className="lede">
          The choices behind Neuronaut and the reason for each. More on the process is on{" "}
          <Link href="/how-we-built-it">How we built it</Link>.
        </p>
      </header>

      <DocToc items={DECISIONS.map((d) => ({ id: id(d.topic), label: d.topic }))} />

      <div className="doc-main">
        {DECISIONS.map((d) => (
          <section key={d.topic} className="dd" aria-labelledby={id(d.topic)}>
            <h2 id={id(d.topic)}>{d.topic}</h2>
            <div>
              <p>{d.choice}</p>
              <p className="doc-why">
                <strong>Why:</strong> {d.why}
              </p>
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}
