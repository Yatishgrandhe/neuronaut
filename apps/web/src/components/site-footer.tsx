import Link from "next/link";
import { Wordmark } from "./brand";
import { modules } from "@neuronaut/core";
import { WORK_LOG } from "@/lib/records";

type Col = { title: string; links: { href: string; label: string }[] };

const COLUMNS: Col[] = [
  { title: "Learn", links: modules.map((m) => ({ href: `/learn/${m.id}`, label: m.title })) },
  {
    title: "Practice",
    links: [
      { href: "/practice", label: "Practice" },
      { href: "/practice/flashcards", label: "Flashcards" },
      { href: "/practice/match", label: "Match" },
      { href: "/review", label: "Review" },
      { href: "/ask", label: "Ask Pip" },
      { href: "/dashboard", label: "Progress" },
    ],
  },
  {
    title: "About",
    links: [
      { href: "/about", label: "About" },
      { href: "/how-we-built-it", label: "How we built it" },
      { href: "/design-decisions", label: "Design decisions" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
  {
    title: "Records",
    links: [
      { href: "/sources", label: "Sources" },
      { href: "/copyright-checklist", label: "Copyright checklist" },
      { href: "/work-log", label: "Work log" },
    ],
  },
];

/** The newest work-log date, so "last updated" can't drift from the record. */
const lastUpdatedIso = WORK_LOG.reduce((max, e) => (e.date > max ? e.date : max), WORK_LOG[0].date);
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const [y, m, d] = lastUpdatedIso.split("-").map(Number);
const lastUpdated = `${MONTHS[m - 1]} ${d}, ${y}`;

/**
 * The site footer: the wordmark and a short mission line, link columns, the privacy promise in
 * plain words, then small print (last updated, image credits).
 */
export function SiteFooter() {
  return (
    <footer className="ft">
      <div className="w6 ft-grid">
        <div className="ft-brand">
          <Link href="/" className="ft-logo" aria-label="Neuronaut home"><Wordmark size={26} /></Link>
          {/* TODO(owner): name the people who made Neuronaut here if you want to; /about names nobody yet. */}
          <p className="ft-mission">Neuronaut is a free course that helps students understand how AI works and use it honestly.</p>
          <p className="ft-made">Made by the Neuronaut team for classrooms and self-learners.</p>
        </div>
        <nav className="ft-cols" aria-label="Footer">
          {COLUMNS.map((col) => (
            <div key={col.title} className="ft-col">
              <h2 className="ft-h">{col.title}</h2>
              <ul className="ft-list">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="ft-link">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="w6 ft-bar">
        <p className="ft-promise">No ads, no trackers. Your progress stays in this browser.</p>
        <span className="ft-tag">Free for students and classrooms</span>
      </div>
      <div className="w6 ft-small">
        <p>
          Last updated <time dateTime={lastUpdatedIso}>{lastUpdated}</time>.
        </p>
        <p>
          Home page globe: the Earth&rsquo;s horizon at night, photographed from the International Space Station. NASA.
          Hero photo: orbital sunrise over the Pacific, photographed from the ISS by NASA astronaut Jessica Meir (iss074e0796544). NASA, public domain.
          Other photos are credited on{" "}
          <Link href="/about#credits">About</Link>.
        </p>
      </div>
    </footer>
  );
}
