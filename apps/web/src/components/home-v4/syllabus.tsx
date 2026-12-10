import Link from "next/link";
import { units } from "../home-sky/content";
import { SyllabusStatus } from "./syllabus-status";
import "../../app/syllabus.css";

/**
 * The whole course as a textbook table of contents: per unit, a sticky label column and a list of
 * lesson rows [number | title + outcome | minutes | status]. Thin ink rules, no cards.
 */
export function Syllabus() {
  return (
    <section id="home-course" className="sy" aria-labelledby="sy-h">
      <div className="wrap">
        <h2 id="sy-h" className="t-h2 sy-h">
          The whole course, on one page.
        </h2>
        {units.map((u) => (
          <div key={u.id} className="sy-unit">
            <header className="sy-unit-head">
              <h3 className="sy-unit-h">
                <span className="sy-unit-n">Unit {u.n}</span>
                <span className="sy-unit-t">{u.title}</span>
              </h3>
              <p className="sy-unit-d">{u.description}</p>
              <p className="sy-unit-m">
                <span className="num">{u.lessons.length}</span> lessons · <span className="num">{u.minutes}</span> minutes
              </p>
            </header>
            <ol className="sy-rows" aria-label={`Lessons in unit ${u.n}, ${u.title}`}>
              {u.lessons.map((l) => (
                <li key={l.id}>
                  <Link href={`/lesson/${l.id}`} className="sy-row">
                    <span className="sy-n num">{l.n}</span>
                    <span className="sy-main">
                      <span className="sy-t">{l.title}</span>
                      <span className="sy-o">{l.summary}</span>
                    </span>
                    <span className="sy-min">
                      <span className="num">{l.minutes}</span> min
                    </span>
                    <span className="sy-status">
                      <SyllabusStatus lessonId={l.id} />
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
