import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loader } from "@/components/loader";
import { notFound } from "next/navigation";
import { getModule, hasArt, modules } from "@neuronaut/core";
import { LessonArt } from "@/components/lesson-art";
import { ArtCredit, TRAIN_LESSONS, TrainExtra } from "@/components/path-bits";
import { LessonStatus } from "@/components/lesson-status";
import { preview } from "@/lib/preview";
import "../../syllabus.css";

export function generateStaticParams() {
  return modules.map((m) => ({ moduleId: m.id }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[moduleId]">): Promise<Metadata> {
  const m = getModule((await params).moduleId);
  return m ? { title: m.title, description: m.description, ...preview(m.id, `${m.title}, a free Neuronaut unit`) } : {};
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
  const nextUnit = modules[index + 1];
  // The unit's own picture is its last lesson's: the first one is the next thing on the page.
  const heroId = m.lessons[m.lessons.length - 1].id;
  const heroArt = hasArt(heroId) ? heroId : null;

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
          <p className="module-hero-facts num">
            {m.lessons.length} lessons, {m.lessons.reduce((t, l) => t + l.minutes, 0)} minutes, {m.lessons.reduce((t, l) => t + l.exercises.length, 0)} questions
          </p>
        </div>
        {heroArt ? (
          <div className="module-hero-art">
            <LessonArt name={heroArt} sizes="(max-width: 767px) 1px, 42vw" priority loop />
            <ArtCredit />
          </div>
        ) : null}
      </header>

      <div className="wrap module-body">
        <div>
          <ol className="ml-rows" aria-label={`Lessons in ${m.title}`}>
            {m.lessons.map((l, i) => (
              <li key={l.id} className="ml-row">
                <div className="ml-art">{hasArt(l.id) ? <LessonArt name={l.id} sizes="(max-width: 599px) 100vw, 40vw" priority={i === 0} /> : null}</div>
                <div>
                  <h2>
                    <span className="ml-n num">
                      Lesson {index + 1}.{i + 1}, {l.minutes} min, {l.exercises.length} questions
                    </span>
                    {l.title}
                  </h2>
                  <p className="ml-sum">{l.summary}</p>
                  <ul className="ml-ideas" aria-label="Ideas in this lesson">
                    {l.cards.map((c) => (
                      <li key={c.title}>{c.title}</li>
                    ))}
                  </ul>
                  <LessonStatus lessonId={l.id} />
                  {TRAIN_LESSONS.includes(l.id) ? <TrainExtra /> : null}
                </div>
              </li>
            ))}
          </ol>
          {nextUnit ? (
            <p className="module-next">
              <Link href={`/learn/${nextUnit.id}`}>
                Unit {index + 2}: {nextUnit.title}
              </Link>
            </p>
          ) : null}
        </div>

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
