import type { Metadata } from "next";
import Link from "next/link";
import { modules, photoCredit, photos } from "@neuronaut/core";
import { DocToc } from "@/components/doc-toc";
import { USED_PHOTOS } from "@/components/photo";
import { ASSETS, TEAM_GAP } from "@/lib/records";
import "../docs.css";

export const metadata: Metadata = {
  title: "Sources",
  description: "The curriculum frameworks Neuronaut's lessons are aligned with, plus every image, font and library we use.",
};

const OUTSIDE = ASSETS.filter((a) => a.kind !== "Original work");
const KINDS = [...new Set(OUTSIDE.map((a) => a.kind))];

export default function SourcesPage() {
  return (
    <article className="wrap doc doc7">
      <header className="doc-head">
        <h1>Sources</h1>
        <p className="lede">
          Our lessons are our own writing. We checked them against these frameworks and guides and link to them instead of
          copying them. Licences for every asset are on the <Link href="/copyright-checklist">copyright checklist</Link>.
        </p>
      </header>

      <DocToc
        items={[
          ...modules.map((m) => ({ id: `src-${m.id}`, label: m.title })),
          { id: "src-assets", label: "Images, fonts and code" },
          { id: "src-photos", label: "Photographers" },
        ]}
      />

      <div className="doc-main">
        {modules.map((m) => (
          <section key={m.id} aria-labelledby={`src-${m.id}`}>
            <h2 id={`src-${m.id}`}>{m.title}</h2>
            <ul className="doc-refs">
              {m.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url}>{s.label}</a>
                  {s.note ? <span>{s.note}</span> : null}
                </li>
              ))}
            </ul>
            <p className="doc-aside">
              Used in:{" "}
              {m.lessons.map((l, i) => (
                <span key={l.id}>
                  {i > 0 ? ", " : ""}
                  <Link href={`/lesson/${l.id}`}>{l.title}</Link>
                </span>
              ))}
              .
            </p>
          </section>
        ))}

        <section aria-labelledby="src-assets">
          <h2 id="src-assets">Images, fonts and code</h2>
          {KINDS.map((k) => (
            <section key={k} className="doc-kind" aria-label={k}>
              <h3>{k}</h3>
              <ul className="doc-refs">
                {OUTSIDE.filter((a) => a.kind === k).map((a) => (
                  <li key={a.item}>
                    {a.source ? <a href={a.source}>{a.item}</a> : a.item}
                    <span>
                      {a.creator}. {a.license}.{!a.source ? ` Source link: ${TEAM_GAP.toLowerCase()}.` : null}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </section>

        <section aria-labelledby="src-photos">
          <h2 id="src-photos">Photographers</h2>
          <ul className="doc-refs">
            {USED_PHOTOS.map((k) => {
              const p = photos[k];
              const c = photoCredit(p);
              return (
                <li key={k}>
                  <a href={c.photoUrl}>{p.alt}</a>
                  <span>
                    <a href={c.photographerUrl}>@{p.by}</a> on Unsplash
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </article>
  );
}
