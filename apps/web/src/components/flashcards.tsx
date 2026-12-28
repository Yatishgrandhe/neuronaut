"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flashcards, seededShuffle, type StudyCard } from "@neuronaut/core";
import { useProgress } from "./progress";
import { StudyArt } from "./study-art";
import "../app/study.css";

type Scope = "finished" | "all";

/**
 * Flashcards in the Quizlet pattern: flip a card, then sort it into "Still learning" or "Know it".
 * Cards you're still learning come back in the next round until the pile is empty.
 */
export function Flashcards() {
  const { state, ready } = useProgress();
  const finished = Object.keys(state.lessons);
  const [scope, setScope] = useState<Scope | null>(null);
  const active: Scope = scope ?? (finished.length ? "finished" : "all");
  const [round, setRound] = useState(1);
  const [deck, setDeck] = useState<StudyCard[] | null>(null);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [learning, setLearning] = useState<StudyCard[]>([]);
  const [known, setKnown] = useState(0);

  const base = useMemo(
    () => (ready ? seededShuffle(flashcards(active === "finished" ? finished : undefined), `${active}-${finished.length}`) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, active, finished.length],
  );
  const cards = deck ?? base;
  const card = cards[i];
  const doneRound = ready && i >= cards.length && cards.length > 0;
  // The card and its buttons go away at the end of a round: move focus to the result.
  const doneH = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (doneRound) doneH.current?.focus();
  }, [doneRound]);

  const start = (s: Scope) => {
    setScope(s);
    setDeck(null);
    setI(0);
    setFlipped(false);
    setLearning([]);
    setKnown(0);
    setRound(1);
  };

  const sort = useCallback(
    (know: boolean) => {
      if (!card) return;
      if (know) setKnown((k) => k + 1);
      else setLearning((l) => [...l, card]);
      setFlipped(false);
      setI((n) => n + 1);
    },
    [card],
  );

  const undo = () => {
    if (i === 0) return;
    const prev = cards[i - 1];
    if (learning.at(-1)?.id === prev.id) setLearning((l) => l.slice(0, -1));
    else setKnown((k) => Math.max(0, k - 1));
    setFlipped(false);
    setI(i - 1);
  };

  const again = () => {
    setDeck(learning);
    setLearning([]);
    setI(0);
    setFlipped(false);
    setRound((r) => r + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Leave browser shortcuts (Alt+Left goes back) and held-down keys alone.
      if (!card || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.target instanceof Element && e.target.closest("dialog, textarea, input, select")) return;
      if (e.key === " ") {
        // A focused button or link handles Space itself.
        if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement) return;
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowLeft") sort(false);
      else if (e.key === "ArrowRight") sort(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, sort]);

  const left = Math.max(0, cards.length - i);
  const share = (n: number) => `${cards.length ? (n / cards.length) * 100 : 0}%`;

  return (
    <div className="wrap study study-wrap fc-page">
      <header className="study-head">
        <h1>Flashcards</h1>
        <p className="lede">Read the front, say the answer in your head, then flip.</p>
      </header>

      <div className="fc-layout">
        <div className="fc-main">
          {!ready ? (
            <div className="fc-card fc-wait" aria-hidden />
          ) : doneRound ? (
            <section className="study-done">
              <div>
                <h2 ref={doneH} tabIndex={-1}>
                  Round {round} done
                </h2>
                <p className="num">
                  {learning.length
                    ? `${cards.length - learning.length} of ${cards.length} went into Know it. ${learning.length} to go over again.`
                    : "You sorted every card into Know it."}
                </p>
                <div className="study-actions">
                  {learning.length ? (
                    <button type="button" className="btn btn-primary btn-lg" onClick={again}>
                      Study the {learning.length} again
                    </button>
                  ) : (
                    <Link className="btn btn-primary btn-lg" href="/practice">
                      Test yourself in Practice
                    </Link>
                  )}
                  <button type="button" className="btn-secondary" onClick={() => start(active)}>
                    Start over
                  </button>
                </div>
              </div>
              <StudyArt name="practice" sizes="(min-width: 1024px) 420px, 100vw" />
            </section>
          ) : card ? (
            <>
              <button type="button" className="fc-card" data-flipped={flipped} data-stack={Math.min(2, left - 1)} onClick={() => setFlipped((f) => !f)}>
                <span key={`${round}-${card.id}`} className="fc-body">
                  {/* The card's thickness: thin layers between the two faces. */}
                  <span className="fc-edge" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="fc-face fc-front" aria-hidden={flipped}>
                    <span className="fc-kind">{card.kind === "idea" ? "Big idea" : "True or false?"}</span>
                    <span className="fc-text">{card.front}</span>
                    <span className="fc-from">
                      <span>{card.lesson}</span>
                      <span>Flip</span>
                    </span>
                  </span>
                  <span className="fc-face fc-back" aria-hidden={!flipped}>
                    <span className="fc-kind">Answer</span>
                    <span className="fc-text fc-text-sm">{card.back}</span>
                    <span className="fc-from">
                      <span>{card.lesson}</span>
                      <span>Flip back</span>
                    </span>
                  </span>
                </span>
              </button>
              <p className="visually-hidden" aria-live="polite">
                {flipped ? card.back : `Card ${i + 1} of ${cards.length}`}
              </p>
              <div className="fc-actions">
                <button type="button" className="btn btn-ghost btn-lg" onClick={() => sort(false)}>
                  Still learning
                </button>
                <button type="button" className="btn btn-primary btn-lg" onClick={() => sort(true)}>
                  Know it
                </button>
              </div>
            </>
          ) : null}
        </div>

        <aside className="fc-side" aria-label="Deck">
          <div className="fc-tally num">
            <p>
              <strong>{doneRound ? "All sorted" : `Card ${Math.min(i + 1, cards.length)} of ${cards.length}`}</strong>
              {round > 1 ? <span>Round {round}</span> : null}
            </p>
            {/* This round's cards: known, still learning, not seen yet. The numbers are written out below. */}
            <span className="fc-split" aria-hidden="true">
              <i data-k="known" style={{ width: share(i - learning.length) }} />
              <i data-k="learning" style={{ width: share(learning.length) }} />
            </span>
            <dl>
              <div data-k="known">
                <dt>Know it</dt>
                <dd>{known}</dd>
              </div>
              <div data-k="learning">
                <dt>Still learning</dt>
                <dd>{learning.length}</dd>
              </div>
              <div>
                <dt>To go</dt>
                <dd>{left}</dd>
              </div>
            </dl>
            <button type="button" className="btn-secondary fc-undo" onClick={undo} disabled={i === 0}>
              Undo last card
            </button>
          </div>
          <div className="fc-deck">
            <h2>Which cards</h2>
            <div className="seg" role="group" aria-label="Which cards">
              <button type="button" aria-pressed={active === "finished"} disabled={!finished.length} onClick={() => start("finished")}>
                Lessons I&rsquo;ve done{finished.length ? ` (${finished.length})` : ""}
              </button>
              <button type="button" aria-pressed={active === "all"} onClick={() => start("all")}>
                Whole course
              </button>
            </div>
          </div>
          <p className="study-keys st-keys">Keys: Space flips. Left arrow, still learning. Right arrow, know it.</p>
        </aside>
      </div>
    </div>
  );
}
