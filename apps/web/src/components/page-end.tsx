"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { countWord, courseStats } from "./home-sky/content";
import { StartCta } from "./onboarding/start-cta";

type End = { title: string; body: string; link: { href: string; label: string } };

const lessons = countWord(courseStats.lessons);
const DOCS: End = {
  title: "That's how it was made. Here's what it's for.",
  body: `${lessons.replace(/^./, (c) => c.toUpperCase())} short lessons on how AI works and how to use it honestly. Free, no account.`,
  link: { href: "/learn", label: "See the whole course" },
};

/** What each reading page ends on. Pages with their own next step (lessons, review, setup) have none. */
const ENDS: Record<string, End> = {
  "/about": {
    title: "That's the why. The course is the how.",
    body: DOCS.body,
    link: { href: "/how-we-built-it", label: "How we built it" },
  },
  "/privacy": {
    title: "Nothing to sign up for.",
    body: "Lessons need no account and your progress never leaves this browser. Start whenever you like.",
    link: { href: "/dashboard", label: "See or erase your data" },
  },
  "/sources": { ...DOCS, title: "Those are the sources. These are the lessons built on them." },
  "/copyright-checklist": { ...DOCS, link: { href: "/sources", label: "Sources" } },
  "/design-decisions": { ...DOCS, link: { href: "/how-we-built-it", label: "How we built it" } },
  "/how-we-built-it": { ...DOCS, link: { href: "/design-decisions", label: "Design decisions" } },
  "/work-log": { ...DOCS, link: { href: "/how-we-built-it", label: "How we built it" } },
};
const UNIT: End = {
  title: "Lessons open in order.",
  body: "Finish one and the next opens. This button always takes you to the one you're on.",
  link: { href: "/learn", label: "The whole course" },
};

/**
 * The block a reading page ends on: an ink band with one line on what to do next, the primary
 * button and one text link, sitting on top of the footer. It is chosen by path here, once, so no
 * static page is a dead end and none of them has to remember to add it.
 */
export function PageEnd() {
  const path = usePathname();
  const end = ENDS[path] ?? (path.startsWith("/learn/") ? UNIT : null);
  if (!end) return null;
  return (
    <aside className="band page-end" aria-labelledby="page-end-h">
      <div className="wrap page-end-row">
        <div>
          <h2 id="page-end-h" className="page-end-h">
            {end.title}
          </h2>
          <p className="page-end-p">{end.body}</p>
        </div>
        <div className="page-end-actions">
          <StartCta onDark />
          <Link href={end.link.href} className="btn-secondary on-dark">
            {end.link.label}
          </Link>
        </div>
      </div>
    </aside>
  );
}
