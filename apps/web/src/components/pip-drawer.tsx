"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { Pip } from "./Pip";

// The chat itself is only fetched when the drawer is first opened.
const PipDrawerChat = dynamic(() => import("./pip-drawer-chat").then((m) => m.PipDrawerChat), {
  ssr: false,
  loading: () => <p className="pd-wait">Getting Pip…</p>,
});

/**
 * Pip in a lesson: a button in the top bar that opens a small drawer on the right. Never a floating
 * bubble over the reading column. The drawer is a native modal <dialog>: focus stays inside it,
 * Esc closes it, and focus returns to the button.
 */
export function PipDrawer({ lessonId, lessonTitle }: { lessonId: string; lessonTitle: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);

  return (
    <>
      <button
        type="button"
        className="pd-open"
        aria-haspopup="dialog"
        onClick={() => {
          setOpened(true);
          dialog.current?.showModal();
        }}
      >
        <span className="pd-open-pip" aria-hidden="true">
          <Pip size={24} pose="idle" />
        </span>
        Ask Pip
      </button>
      <dialog
        ref={dialog}
        className="pd"
        aria-labelledby="pd-h"
        onClick={(e) => {
          // A click on the backdrop (the dialog element itself, outside its panel) closes it.
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="pd-in">
          <header className="pd-head">
            <div>
              <h2 id="pd-h" className="pd-h">
                Ask Pip
              </h2>
              <p className="pd-about">Asking about: {lessonTitle}</p>
            </div>
            <button type="button" className="pd-close" aria-label="Close Ask Pip" onClick={() => dialog.current?.close()}>
              <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </header>
          {opened ? <PipDrawerChat lessonId={lessonId} lessonTitle={lessonTitle} /> : null}
        </div>
      </dialog>
    </>
  );
}
