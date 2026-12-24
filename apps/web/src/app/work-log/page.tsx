import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { DocToc } from "@/components/doc-toc";
import { LogControls } from "@/components/log-controls";
import { TEAM_GAP, WORK_LOG, type LogEntry } from "@/lib/records";
import "../docs.css";

export const metadata: Metadata = {
  title: "Work log",
  description: "A dated record of how Neuronaut was researched, designed, built and tested, including where AI helped.",
};

const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", ...opts });

/** Entries grouped by date, in the order of the log. */
const DAYS = WORK_LOG.reduce<{ date: string; entries: LogEntry[] }[]>((days, e) => {
  const last = days.at(-1);
  if (last?.date === e.date) last.entries.push(e);
  else days.push({ date: e.date, entries: [e] });
  return days;
}, []);

/** A long entry shows its first sentence; the rest is folded, but always in the page. */
function split(detail: string): [string, string | null] {
  if (detail.length < 320) return [detail, null];
  const m = detail.match(/^[^]{40,}?[.!?](?=\s+["“]?[A-Z])/);
  return m ? [m[0], detail.slice(m[0].length).trim()] : [detail, null];
}

export default function WorkLogPage() {
  const hasWho = WORK_LOG.some((e) => e.who);
  const hasTime = WORK_LOG.some((e) => e.minutes != null);
  return (
    <article className="wrap doc doc7">
      <header className="doc-head">
        <h1>Work log</h1>
        <p className="lede">
          What we did, when, and where AI helped. Newest entries are at the bottom. How the pieces fit together is on{" "}
          <Link href="/how-we-built-it">How we built it</Link>.
        </p>
        <p className="doc-actions">
          <a href="/docs/student-work-log.pdf" download>
            <Download size={18} aria-hidden /> Download as PDF
          </a>
        </p>
      </header>

      <DocToc
        items={DAYS.map((d) => ({
          id: `d-${d.date}`,
          label: fmt(d.date, { month: "long", day: "numeric" }),
          note: `${d.entries.length} ${d.entries.length === 1 ? "entry" : "entries"}`,
        }))}
      />

      <div className="doc-main">
        {!hasWho || !hasTime ? (
          <p className="doc-note">
            <strong>Before submission:</strong> the team adds who did each task and how long it took, and confirms AI use where an entry
            says it is not recorded yet. Names and times appear here automatically once they are filled in.
          </p>
        ) : null}
        <p className="log-bar">
          <span className="num">
            {WORK_LOG.length} entries over {DAYS.length} days
          </span>
          <LogControls />
        </p>
        {DAYS.map((d) => (
          <section key={d.date} className="log-day" aria-labelledby={`d-${d.date}`}>
            <h2 id={`d-${d.date}`}>
              <time dateTime={d.date}>{fmt(d.date, { month: "long", day: "numeric", year: "numeric" })}</time>
            </h2>
            <ol>
              {d.entries.map((e, i) => {
                const [lead, rest] = split(e.detail);
                return (
                  <li key={i}>
                    <h3>{e.task}</h3>
                    <div className="log-body">
                      <p>{lead}</p>
                      {rest ? (
                        <details className="log-more">
                          <summary>
                            Read the rest<span className="visually-hidden"> of this entry: {e.task}</span>
                          </summary>
                          <p>{rest}</p>
                        </details>
                      ) : null}
                      <dl className="log-facts">
                        {hasWho ? (
                          <div>
                            <dt>Who</dt>
                            <dd>{e.who ?? <span className="doc-gap">{TEAM_GAP}</span>}</dd>
                          </div>
                        ) : null}
                        {hasTime ? (
                          <div>
                            <dt>Time</dt>
                            <dd>{e.minutes != null ? `${e.minutes} min` : <span className="doc-gap">{TEAM_GAP}</span>}</dd>
                          </div>
                        ) : null}
                        <div>
                          <dt>AI use</dt>
                          <dd>{e.ai ?? <span className="doc-gap">Not recorded yet</span>}</dd>
                        </div>
                      </dl>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </article>
  );
}
