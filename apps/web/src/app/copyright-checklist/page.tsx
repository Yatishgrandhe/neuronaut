import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { DocToc } from "@/components/doc-toc";
import { ASSETS, TEAM_GAP, type Asset } from "@/lib/records";
import "../docs.css";

export const metadata: Metadata = {
  title: "Copyright checklist",
  description: "Every image, font, library and original asset in Neuronaut, with its creator, licence and how we used it.",
};

const CHECKS = [
  "All lesson text and practice questions were written for Neuronaut; outside frameworks are linked, not copied.",
  "Every outside image, font and code library is listed below with its licence.",
  "Every photographer is credited, where the photo appears or on the About page.",
  "No music, sound or video from other creators is used.",
  "The only live AI text, Ask Pip\u2019s answers, is labelled on screen as AI-written.",
];

const PLURAL: Partial<Record<Asset["kind"], string>> = {
  Image: "Images",
  Font: "Fonts",
  "Code library": "Code libraries",
  "Curriculum reference": "Curriculum references",
};
const slug = (kind: string) => `a-${kind.toLowerCase().replace(/\W+/g, "-")}`;
const KINDS = [...new Set(ASSETS.map((a) => a.kind))].map((kind) => ({
  kind,
  title: PLURAL[kind] ?? kind,
  assets: ASSETS.filter((a) => a.kind === kind),
}));

export default function CopyrightChecklistPage() {
  return (
    <article className="wrap doc doc7">
      <header className="doc-head">
        <h1>Copyright checklist</h1>
        <p className="lede">
          Everything on Neuronaut that we didn&rsquo;t make ourselves, and everything we did, with who made it and the licence
          that lets us use it.
        </p>
        <p className="doc-actions">
          <a href="/docs/student-copyright-checklist.pdf" download>
            <Download size={18} aria-hidden /> Download as PDF
          </a>
          <Link href="/sources">All sources</Link>
        </p>
      </header>

      <DocToc items={[{ id: "checks", label: "Checks" }, ...KINDS.map((k) => ({ id: slug(k.kind), label: k.title, note: String(k.assets.length) }))]} />

      <div className="doc-main">
        <h2 id="checks">Checks</h2>
        <ul className="doc-checks">
          {CHECKS.map((c) => (
            <li key={c}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                <path d="M20 6 9 17l-5-5" />
              </svg>
              <span>{c}</span>
            </li>
          ))}
        </ul>

        {/* Roles are spelled out because phones lay the rows out as blocks, which drops table semantics. */}
        {KINDS.map((k) => (
          <section key={k.kind} aria-labelledby={slug(k.kind)}>
            <h2 id={slug(k.kind)}>{k.title}</h2>
            <table className="rec" role="table" aria-labelledby={slug(k.kind)}>
              <thead role="rowgroup">
                <tr role="row">
                  <th scope="col" role="columnheader">Item and creator</th>
                  <th scope="col" role="columnheader">How we used it</th>
                  <th scope="col" role="columnheader">Licence and permission</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {k.assets.map((a) => (
                  <tr key={a.item} role="row">
                    <th scope="row" role="rowheader">
                      <span className="rec-item">{a.source ? <a href={a.source}>{a.item}</a> : a.item}</span>
                      <span className="rec-by">{a.creator}</span>
                      {a.kind !== "Original work" && !a.source ? <span className="doc-gap">Source link: {TEAM_GAP.toLowerCase()}</span> : null}
                    </th>
                    <td role="cell" data-label="How we used it">
                      {a.howUsed}
                    </td>
                    <td role="cell" data-label="Licence and permission">
                      <span className="rec-lic">{a.licenseUrl ? <a href={a.licenseUrl}>{a.license}</a> : a.license}</span> {a.permission}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>
    </article>
  );
}
