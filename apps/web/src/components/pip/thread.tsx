"use client";

import { memo, useMemo, type RefObject } from "react";
import { PipSticker } from "../notebook";
import { PipAnswer, type AnswerActions } from "../pip-answer";
import type { PipTurn } from "../use-pip-chat";

/** One question and its answer. */
interface Pair {
  user: PipTurn;
  pip: PipTurn;
}

/**
 * One question and its answer. Memoised so that, while an answer streams, only the last pair
 * re-renders: the other pairs get busy=false and their turn objects do not change.
 */
const Turn = memo(function Turn({
  user,
  pip,
  last,
  busy,
  actions,
  endRef,
}: {
  user: PipTurn;
  pip: PipTurn;
  last: boolean;
  busy: boolean;
  actions: AnswerActions;
  endRef?: RefObject<HTMLDivElement | null>;
}) {
  return (
    <section className="pip-turn" data-last={last || undefined} data-live={busy || undefined}>
      <div className="pip-msg pip-msg-you">
        <h2 className="visually-hidden">You asked</h2>
        <p>{user.content}</p>
      </div>
      <div className="pip-msg pip-msg-pip">
        <span className="pip-avatar" aria-hidden="true">
          <PipSticker size={30} rotate={0} />
        </span>
        <div className="pip-msg-body">
          <h2 className="visually-hidden">Pip</h2>
          <PipAnswer turn={pip} last={last} busy={busy} actions={actions} />
        </div>
      </div>
      {/* Zero-height marker after the answer, so the end is found even when the last turn has empty space under a short answer. */}
      {last ? <div ref={endRef} className="pip-end" /> : null}
    </section>
  );
});

/**
 * The messages of the Ask Pip chat. `turns` is a flat list of user, assistant pairs. Keys are
 * the pair's position, because turns have no ids and older turns are only dropped by starting over.
 */
export const Thread = memo(function Thread({
  turns,
  busy,
  actions,
  logRef,
  endRef,
  variant,
}: {
  turns: PipTurn[];
  busy: boolean;
  actions: AnswerActions;
  logRef: RefObject<HTMLDivElement | null>;
  /** Receives the end marker of the last turn (for the scroll hook, if it needs a ref). */
  endRef?: RefObject<HTMLDivElement | null>;
  variant: "page" | "drawer";
}) {
  const pairs = useMemo<Pair[]>(() => {
    const out: Pair[] = [];
    for (let i = 0; i + 1 < turns.length; i += 2) out.push({ user: turns[i], pip: turns[i + 1] });
    return out;
  }, [turns]);

  return (
    <div
      ref={logRef}
      className="pip-log"
      aria-busy={busy}
      {...(variant === "drawer" ? { tabIndex: 0, role: "region", "aria-label": "Chat with Pip" } : {})}
    >
      {pairs.map((p, i) => {
        const last = i === pairs.length - 1;
        return (
          <Turn
            key={i}
            user={p.user}
            pip={p.pip}
            last={last}
            busy={last && busy}
            actions={actions}
            endRef={last ? endRef : undefined}
          />
        );
      })}
    </div>
  );
});
