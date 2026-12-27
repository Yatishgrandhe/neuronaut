"use client";

import Link from "next/link";
import { ConsentList } from "./pip-consent";
import { PipChat } from "./pip/chat";
import { usePipConsent } from "./use-pip-chat";

/**
 * The Ask Pip chat, sized for the lesson drawer. Same consent and the same conversation as /ask (it
 * is kept for this tab, so "Open the full page" carries it over).
 */
export function PipDrawerChat({ lessonId, lessonTitle }: { lessonId: string; lessonTitle: string }) {
  const { consented, accept } = usePipConsent();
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
  return <PipChat variant="drawer" lesson={{ id: lessonId, title: lessonTitle }} intro={<p className="pip-empty-h">What do you want to know?</p>} />;
}
