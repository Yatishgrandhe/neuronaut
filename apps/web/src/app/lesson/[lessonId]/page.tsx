import { preview } from "@/lib/preview";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { allLessons, getLesson, getModule } from "@neuronaut/core";
import { LessonPlayer } from "@/components/lesson-player";
import "../lesson.css";

export function generateStaticParams() {
  return allLessons.map((l) => ({ lessonId: l.id }));
}

export async function generateMetadata({ params }: PageProps<"/lesson/[lessonId]">): Promise<Metadata> {
  const l = getLesson((await params).lessonId);
  return l ? { title: l.title, description: l.summary, ...preview(l.id, `${l.title}, a free Neuronaut lesson`) } : {};
}

// No Suspense fallback: the page you are on stays until this one is whole, so the camera travels onto
// real content. Every id is prerendered (generateStaticParams), so the wait is one static file.
export const instant = false;

export default async function LessonPage({ params }: PageProps<"/lesson/[lessonId]">) {
  const { lessonId } = await params;
  const lesson = getLesson(lessonId);
  if (!lesson) notFound();
  const mod = getModule(lesson.moduleId);
  return (
    <div className="v6 lesson6">
      <LessonPlayer lessonId={lessonId} />
      {mod ? (
        <aside className="wrap-read lesson-sources" aria-label="Sources for this lesson">
          <p>
            <strong>Sources.</strong> Written by the Neuronaut team and checked against{" "}
            {mod.sources.map((s, i) => (
              <span key={s.url}>
                {i > 0 ? (i === mod.sources.length - 1 ? " and " : ", ") : ""}
                <a href={s.url}>{s.label}</a>
              </span>
            ))}
            . <Link href="/sources">All sources</Link>
          </p>
        </aside>
      ) : null}
    </div>
  );
}
