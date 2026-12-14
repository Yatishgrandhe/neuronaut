import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loader } from "@/components/loader";
import { notFound } from "next/navigation";
import { getModule, modules } from "@neuronaut/core";
import { LessonStatus } from "@/components/lesson-status";
import "../../syllabus.css";

export function generateStaticParams() {
  return modules.map((m) => ({ moduleId: m.id }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[moduleId]">): Promise<Metadata> {
  const m = getModule((await params).moduleId);
  return m ? { title: m.title, description: m.description } : {};
}

export default function ModulePage({ params }: PageProps<"/learn/[moduleId]">) {
  // URL data is read inside Suspense, as on the lesson page.
  return (
    <Suspense fallback={<Loader full />}>
      <ModuleBody params={params} />
    </Suspense>
  );
}

async function ModuleBody({ params }: { params: PageProps<"/learn/[moduleId]">["params"] }) {
  const { moduleId } = await params;
  const m = getModule(moduleId);
  if (!m) notFound();
  const index = modules.indexOf(m);

  return (
    <article className="module-page">
      <header className="wrap module-hero">
        <div className="module-hero-copy">
          <Link href="/learn" className="back-link">
            Back to the course
          </Link>
          <h1>
            <span className="module-n">Unit {index + 1}</span> {m.title}
          </h1>
          <p className="lede">{m.description}</p>
        </div>
      </header>

      <div className="wrap module-body">
        <ol className="sy-rows module-rows" aria-label={`Lessons in ${m.title}`}>
          {m.lessons.map((l, i) => (
            <li key={l.id} className="module-row">
              <span className="sy-n num">
                {index + 1}.{i + 1}
              </span>
              <div className="sy-main">
                <h2 className="sy-t">{l.title}</h2>
                <p className="sy-o">{l.summary}</p>
                <p className="module-meta">
                  <span className="num">{l.minutes}</span> min · <span className="num">{l.exercises.length}</span> questions
                </p>
              </div>
              <LessonStatus lessonId={l.id} />
            </li>
          ))}
        </ol>

        <aside className="sources" aria-labelledby="src-h">
          <h2 id="src-h">Where this content comes from</h2>
          <p>Lessons are written by the Neuronaut team and aligned with these frameworks and guides:</p>
          <ul>
            {m.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url}>{s.label}</a>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </article>
  );
}
