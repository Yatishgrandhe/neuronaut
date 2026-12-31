"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { LessonArt } from "./lesson-art";
import { ConsentList } from "./pip-consent";
import { Pip } from "./Pip";
import { PipChat } from "./pip/chat";
import { useCore } from "./pip/core";
import { usePipConsent } from "./use-pip-chat";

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
          <div className="pip-hello-pip">
            <Pip size={112} pose="wave" lookAtCursor />
          </div>
          <h1>Ask Pip</h1>
          <p className="pip-sub">
            {lesson ? (
              <>
                Ask about <strong>{lesson.title}</strong>, or anything else in the course.
              </>
            ) : (
              "Ask about the lessons, writing prompts, or using AI honestly."
            )}
          </p>
        </>
      }
    />
  );
}

/**
 * The consent screen. Also the page's server HTML (without a handler), so a first-time
 * visitor sees it straight away instead of after the script loads.
 */
export function PipIntro({ onAccept }: { onAccept?: () => void }) {
  return (
    <div className="wrap tutor-consent pip-consent">
      <div className="pip-consent-text">
        <h1>Ask Pip</h1>
        <p className="pip-consent-lede">Pip is an AI tutor that answers questions about the lessons. Before you start, here&rsquo;s how it works:</p>
        <ConsentList />
        <button type="button" className="btn btn-primary btn-lg" onClick={onAccept}>
          I understand, start chatting
        </button>
        <p className="consent-note">
          See our <a href="/privacy">privacy page</a> for details.
        </p>
      </div>
      <figure className="pip-consent-art">
        <LessonArt name="ask" priority sizes="(min-width: 1024px) 560px, 100vw" loop />
        <figcaption>
          <Link href="/sources#src-assets">Picture credits</Link>
        </figcaption>
      </figure>
    </div>
  );
}
