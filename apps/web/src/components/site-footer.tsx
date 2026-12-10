import Link from "next/link";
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

/** Full-bleed ink band: big wordmark, link columns, made-by line, last-updated date, image credit. */
export function SiteFooter() {
  return (
    <footer className="ft">
      <div className="wrap">
        <p className="ft-wordmark" aria-hidden="true">
          neuronaut
        </p>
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
        <div className="ft-bottom">
          {/* TODO(owner): name the people who made Neuronaut here if you want to; /about names nobody yet. */}
          <p>Neuronaut is free. Made by the Neuronaut team to help students use AI honestly.</p>
          <p>
            Last updated <time dateTime={lastUpdatedIso}>{lastUpdated}</time>.
          </p>
          <p>
            Home page photo: Mark I Perceptron, 1960. U.S. Navy / National Museum of the U.S. Navy, public domain. Other
            photos are credited on <Link href="/about#credits">About</Link>.
          </p>
        </div>
      </div>
    </footer>
  );
}
