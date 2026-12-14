"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUp, ArrowUpRight, Square } from "lucide-react";
import { PipSticker } from "./notebook";
import { PipAnswer } from "./pip-answer";
import { ConsentList } from "./pip-consent";
import { PIP_NOTICE, usePipChat, usePipConsent } from "./use-pip-chat";

const SUGGESTIONS = [
  "How can I tell if a citation from a chatbot is real?",
  "Why do chatbots sound confident when they're wrong?",
  "Is it okay to use AI to brainstorm for an essay?",
  "What's the difference between AI and machine learning?",
];

/** The page's query string, read on the client only, so the page itself can be prerendered whole. */
function subscribeUrl(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}
const useSearch = () => useSyncExternalStore(subscribeUrl, () => location.search, () => "");

export function AskPip() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const lessonId = params.get("lesson") ?? "";
  // The lesson library is large: load it only when the link names a lesson, so the page itself stays light.
  const [lesson, setLesson] = useState<{ id: string; title: string } | undefined>();
  useEffect(() => {
    if (!lessonId) return;
    let live = true;
    void import("@neuronaut/core").then((core) => {
      if (live) setLesson(core.getLesson(lessonId));
    });
    return () => {
      live = false;
    };
  }, [lessonId]);
  const { consented, accept } = usePipConsent();
  const { turns, error, send, stop, retry, busy } = usePipChat({ lessonId: lesson?.id });
  const [draft, setDraft] = useState("");
  // A question passed in the URL (?q=) fills the box once the URL can be read.
  const [seeded, setSeeded] = useState("");
  const q = (params.get("q") ?? "").slice(0, 1000);
  if (q && seeded !== search) {
    setSeeded(search);
    setDraft(q);
  }
  const endRef = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);

  // Follow the answer only while the reader is already at the bottom; never pull them back down.
  useEffect(() => {
    const onScroll = () => {
      pinned.current = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 120;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (pinned.current && turns.length) endRef.current?.scrollIntoView({ block: "end" });
  }, [turns]);

  const submit = (text: string) => {
    if (!text.trim() || busy) return;
    setDraft("");
    pinned.current = true;
    void send(text);
  };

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

  const empty = turns.length === 0;

  return (
    <div className="tutor chat" data-empty={empty || undefined}>
      <div className="chat-col chat-log" aria-live="polite" aria-busy={busy}>
        {empty ? (
          <div className="chat-empty">
            <PipSticker pose="idle" size={56} rotate={0} />
            <h1>Ask Pip</h1>
            <p className="chat-sub">
              {lesson ? (
                <>
                  Ask about <strong>{lesson.title}</strong>, or anything else in the course.
                </>
              ) : (
                "Questions about the lessons, writing prompts, or using AI honestly. Pip explains; you do the work."
              )}
            </p>
            <ul className="chat-starters" aria-label="Example questions">
              {SUGGESTIONS.map((s) => (
                <li key={s}>
                  <button type="button" onClick={() => submit(s)}>
                    <span>{s}</span>
                    <ArrowUpRight size={16} strokeWidth={2} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <>
            <h1 className="visually-hidden">Ask Pip</h1>
            {turns.map((t, i) =>
              t.role === "assistant" ? (
                <div key={i} className="chat-msg chat-pip">
                  <span className="chat-avatar" aria-hidden="true">
                    <PipSticker size={30} rotate={0} />
                  </span>
                  <div className="chat-pip-body">
                    <p className="chat-name">Pip</p>
                    <PipAnswer turn={t} last={i === turns.length - 1} onRetry={retry} onAsk={submit} />
                  </div>
                </div>
              ) : (
                <div key={i} className="chat-msg chat-user">
                  <p className="visually-hidden">You asked:</p>
                  <p className="chat-bubble">{t.content}</p>
                </div>
              ),
            )}
          </>
        )}
        {error && (
          <div className="tutor-error" role="alert">
            <p>{error.message}</p>
            {error.kind !== "config" ? (
              <button type="button" className="btn-secondary" onClick={retry}>
                Try again
              </button>
            ) : null}
          </div>
        )}
        <div ref={endRef} className="chat-end" />
      </div>

      <form
        className="chat-bar"
        onSubmit={(e) => {
          e.preventDefault();
          submit(draft);
        }}
      >
        <div className="chat-col">
          <div className="chat-input">
            <label className="visually-hidden" htmlFor="ask">
              Ask Pip a question
            </label>
            <textarea
              id="ask"
              rows={1}
              maxLength={1000}
              placeholder="Ask Pip anything about the course"
              value={draft}
              aria-describedby="ask-note"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit(draft);
                }
              }}
            />
            {busy ? (
              <button type="button" className="chat-send" aria-label="Stop Pip's answer" onClick={stop}>
                <Square size={12} fill="currentColor" aria-hidden />
              </button>
            ) : (
              <button type="submit" className="chat-send" aria-label="Send" disabled={!draft.trim()}>
                <ArrowUp size={18} strokeWidth={2.4} aria-hidden />
              </button>
            )}
          </div>
          <p id="ask-note" className="chat-note">
            Pip can be wrong, so check answers against the lessons. {PIP_NOTICE}
          </p>
        </div>
      </form>
    </div>
  );
}

/**
 * The consent screen. Also the page's server HTML (without a handler), so a first-time
 * visitor sees it straight away instead of after the script loads.
 */
export function PipIntro({ onAccept }: { onAccept?: () => void }) {
  return (
    <div className="wrap-narrow tutor-consent">
      <header className="page-head tutor-head">
        <PipSticker pose="happy" size={96} />
        <h1>Ask Pip</h1>
        <p className="lede">Pip is an AI tutor that answers questions about the lessons. Before you start, here&rsquo;s how it works:</p>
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
