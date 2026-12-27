"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { LessonArt } from "./lesson-art";
import { ConsentList } from "./pip-consent";
import { PipChat } from "./pip/chat";
import { useCore } from "./pip/core";
import { usePipConsent, type PipTurn } from "./use-pip-chat";
import { hasArt } from "@neuronaut/core";

/** The page's query string, read on the client only, so the page itself can be prerendered whole. */
function subscribeUrl(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}
const useSearch = () => useSyncExternalStore(subscribeUrl, () => location.search, () => "");

export function AskPip() {
  const params = new URLSearchParams(useSearch());
  const core = useCore();
  const lesson = core?.getLesson(params.get("lesson") ?? "");
  const { consented, accept } = usePipConsent();

  if (!consented) {
    return (
      <PipIntro
        onAccept={() => {
          accept();
          // The chat replaces this (taller) page: start at its top, not wherever the button was.
          window.scrollTo(0, 0);
        }}
      />
    );
  }
  return (
    <PipChat
      variant="page"
      lesson={lesson}
      seed={(params.get("q") ?? "").slice(0, 1000)}
      intro={
        <>
          <h1>Ask Pip</h1>
          <p className="pip-sub">
            {lesson ? (
              <>
                Ask about <strong>{lesson.title}</strong>, or anything else in the course.
              </>
            ) : (
              "Questions about the lessons, writing prompts, or using AI honestly. Pip explains; you do the work."
            )}
          </p>
        </>
      }
      aside={(turns) => <Beside turns={turns} />}
    />
  );
}

/** Wide screens only: the lessons behind the latest reply, or a picture before the first question. */
function Beside({ turns }: { turns: PipTurn[] }) {
  const core = useCore();
  const last = turns.findLast((t) => t.role === "assistant" && (t.lessons?.length || t.quiz || t.passages?.length));
  const ids = [...new Set(last?.quiz ? [last.quiz.lessonId] : last?.passages?.map((p) => p.lessonId) ?? last?.lessons?.map((l) => l.id) ?? [])];
  const lessons = ids.slice(0, 3).flatMap((id) => core?.getLesson(id) ?? []);
  if (!lessons.length) {
    return (
      <figure className="pip-aside-art">
        <LessonArt name="ask" sizes="(min-width: 1800px) 480px, 340px" loop />
        <figcaption>3D paper model, built in Blender with AI help</figcaption>
      </figure>
    );
  }
  return (
    <section aria-labelledby="pip-aside-h">
      <h2 id="pip-aside-h">{lessons.length > 1 ? "Lessons behind this reply" : "Lesson behind this reply"}</h2>
      {hasArt(lessons[0].id) ? (
        <figure className="pip-aside-art">
          <LessonArt name={lessons[0].id} sizes="(min-width: 1800px) 480px, 340px" decorative />
          <figcaption>3D paper model, built in Blender with AI help</figcaption>
        </figure>
      ) : null}
      <ul>
        {lessons.map((l) => (
          <li key={l.id}>
            <Link href={`/lesson/${l.id}`}>{l.title}</Link>
            <p>{l.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * The consent screen. Also the page's server HTML (without a handler), so a first-time
 * visitor sees it straight away instead of after the script loads.
 */
export function PipIntro({ onAccept }: { onAccept?: () => void }) {
  return (
    <div className="wrap tutor-consent pip-consent">
      <header className="page-head">
        <div>
          <h1>Ask Pip</h1>
          <p className="lede">Pip is an AI tutor that answers questions about the lessons. Before you start, here&rsquo;s how it works:</p>
        </div>
        <figure className="pip-consent-art">
          <LessonArt name="ask" sizes="(min-width: 1800px) 480px, 360px" priority loop />
          <figcaption>3D paper model, built in Blender with AI help</figcaption>
        </figure>
      </header>
      <ConsentList />
      <button type="button" className="btn btn-primary btn-lg" onClick={onAccept}>
        I understand, start chatting
      </button>
      <p className="consent-note">
        See our <a href="/privacy">privacy page</a> for details.
      </p>
    </div>
  );
}
