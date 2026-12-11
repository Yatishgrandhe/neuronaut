"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PipAnswer } from "./pip-answer";
import { ConsentList } from "./pip-consent";
import { PIP_NOTICE, usePipChat, usePipConsent } from "./use-pip-chat";

/**
 * The Ask Pip chat, sized for the lesson drawer. Same consent, same chat hook and the same
 * conversation as /ask (it is kept for this tab, so "Open the full page" carries it over).
 */
export function PipDrawerChat({ lessonId }: { lessonId: string }) {
  const { consented, accept } = usePipConsent();
  const { turns, error, send, stop, retry, busy } = usePipChat({ lessonId });
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ block: "end" });
  }, [turns]);

  const submit = (text: string) => {
    if (!text.trim() || busy) return;
    setDraft("");
    void send(text);
  };

  if (!consented) {
    return (
      <div className="pd-body pd-consent">
        <p>Pip is an AI tutor that answers questions about the lessons. Before you start, here&rsquo;s how it works:</p>
        <ConsentList />
        <button type="button" className="btn btn-primary" onClick={accept}>
          I understand, start chatting
        </button>
        <p className="pd-note">
          See our <Link href="/privacy">privacy page</Link> for details.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="pd-body pd-log" aria-live="polite" aria-busy={busy}>
        {turns.length === 0 ? <p className="pd-empty">What do you want to know?</p> : null}
        {turns.map((t, i) => (
          <div key={i} className={`msg msg-${t.role}`}>
            <p className="msg-who">{t.role === "assistant" ? "Pip" : "You"}</p>
            <div className="msg-body">
              {t.role === "assistant" ? <PipAnswer turn={t} last={i === turns.length - 1} onRetry={retry} onAsk={submit} /> : <p>{t.content}</p>}
            </div>
          </div>
        ))}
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
        <div ref={end} />
      </div>
      <form
        className="pd-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit(draft);
        }}
      >
        <div className="pd-form-row">
          <label className="visually-hidden" htmlFor="pd-ask">
            Ask Pip a question
          </label>
          <textarea
            id="pd-ask"
            rows={2}
            maxLength={1000}
            placeholder="Ask about AI, prompts, or using it honestly…"
            value={draft}
            aria-describedby="pd-ask-note"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit(draft);
              }
            }}
          />
          {busy ? (
            <button type="button" className="btn btn-quiet btn-sm" onClick={stop}>
              Stop
            </button>
          ) : (
            <button type="submit" className="btn btn-primary btn-sm" disabled={!draft.trim()}>
              Send
            </button>
          )}
        </div>
        <p id="pd-ask-note" className="pd-note">
          Pip can be wrong — check it. {PIP_NOTICE}{" "}
          <Link href={`/ask?lesson=${lessonId}`}>Open the full page</Link>
        </p>
      </form>
    </>
  );
}
