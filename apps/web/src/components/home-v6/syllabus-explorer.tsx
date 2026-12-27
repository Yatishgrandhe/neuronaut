"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { isLessonUnlocked, nextLesson, type ArtKey } from "@neuronaut/core";
import { LessonArt } from "../lesson-art";
import { useProgress } from "../progress";

export type SyllabusLesson = {
  id: ArtKey;
  n: string;
  title: string;
  minutes: number;
  about: string;
  /** The titles of its idea cards. */
  ideas: string[];
  questions: number;
};
export type SyllabusUnit = { n: string; title: string; minutes: number; lessons: SyllabusLesson[] };
type Status = "done" | "open" | "locked";

const WORDS: Record<Status, string> = { done: "Done", open: "Unlocked", locked: "Locked" };
const ICON: Record<Status, ReactNode> = {
  done: (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" />
    </svg>
  ),
  open: <span className="cx-dot" aria-hidden="true" />,
  locked: (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <rect x="5" y="9" width="10" height="7.5" rx="1.5" />
      <path d="M7.25 9V6.75a2.75 2.75 0 0 1 5.5 0V9" />
    </svg>
  ),
};
/** A mouse has to rest on a row this long before it previews, so crossing the list to the preview does not flick through it. */
const HOVER_MS = 90;

/**
 * The syllabus explorer's one client island: the table of contents and the preview pane.
 *
 * Contents (left): every button is in one vertical toolbar with a single tab stop. Up / Down move
 * (and preview), Home / End jump, Enter or Space selects. A unit's heading is a button too: it shows
 * that unit's first lesson. Resting a mouse on a row, or focusing it, previews it; a click selects it
 * and, in the one-column layout, brings the preview into view (a click only, never hover or focus).
 * Status is the real progress in this browser, by the same rule Learn uses: the first lesson of a
 * unit is open, each next one opens when the one before is done. It is always an icon plus words.
 *
 * Preview (right): never takes focus. What a click or key press selected is announced once through
 * a polite live region; previews by focus are not announced again, since the focused button already
 * says the lesson, its length and its status.
 *
 * The server draws a first visit (lesson 1.1). Saved progress arrives after hydration as a
 * transition (useProgress), into the same boxes, and then the visitor's next lesson is the one shown.
 */
export function SyllabusExplorer({ units }: { units: SyllabusUnit[] }) {
  const { state, ready } = useProgress();
  const [picked, setPicked] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const [stop, setStop] = useState<string | null>(null);
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const pane = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const toc = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  // Which way the last change went, so the preview slides the same way. Empty until the visitor picks.
  const [dir, setDir] = useState<"" | "up" | "down">("");
  useEffect(() => () => clearTimeout(timer.current), []);

  const lessons = units.flatMap((u) => u.lessons);
  const statusOf = (l: SyllabusLesson, i: number): Status =>
    ready ? (state.lessons[l.id] ? "done" : isLessonUnlocked(state, l.id) ? "open" : "locked") : i === 0 ? "open" : "locked";

  // Until the visitor picks one: their next lesson, or 1.1.
  const upNext = ready && Object.keys(state.lessons).length > 0 ? nextLesson(state)?.id : undefined;
  const activeId = picked ?? upNext ?? lessons[0].id;
  const unit = units.find((u) => u.lessons.some((l) => l.id === activeId)) ?? units[0];
  const at = unit.lessons.findIndex((l) => l.id === activeId);
  const lesson = unit.lessons[at];
  const status = statusOf(lesson, at);
  // A locked lesson points at the lesson that opens it: the first one in its unit that is open and not done.
  const door = status === "locked" ? unit.lessons.find((l, i) => statusOf(l, i) === "open") : undefined;
  const before = at > 0 ? unit.lessons[at - 1] : undefined;
  const badge = status === "locked" && before ? `Locked · finish ${before.n} first` : WORDS[status];

  /* ----- The selection marker: one block that slides to the current row ----- */
  useLayoutEffect(() => {
    const box = toc.current;
    if (!box) return;
    const place = () => {
      const row = refs.current.get(activeId);
      if (!row || !mark.current) return;
      const a = row.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      mark.current.style.height = `${a.height}px`;
      mark.current.style.transform = `translateY(${a.top - b.top}px)`;
      box.dataset.marked = "";
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box);
    return () => ro.disconnect();
  }, [activeId]);

  /* ----- Contents: one tab stop, arrow keys ----- */
  const keys = units.flatMap((u) => [`u${u.n}`, ...u.lessons.map((l) => l.id)]);
  const tabStop = stop ?? activeId;
  const show = (id: string) => {
    if (id !== activeId) setDir(keys.indexOf(id) > keys.indexOf(activeId) ? "down" : "up");
    setPicked(id);
  };
  const preview = (id: string) => {
    clearTimeout(timer.current);
    show(id);
  };
  const select = (l: SyllabusLesson, i: number, scroll: boolean) => {
    preview(l.id);
    const st = statusOf(l, i);
    const prev = i > 0 ? units.find((u) => u.lessons.includes(l))?.lessons[i - 1] : undefined;
    setSaid(`Showing lesson ${l.n}, ${l.title}. ${l.minutes} minutes. ${st === "locked" && prev ? `Locked: finish ${prev.n} first` : WORDS[st]}.`);
    // One column: the preview is under the list, so a click (only a click) brings it into view.
    if (scroll && matchMedia("(max-width: 1023.98px)").matches) {
      const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
      requestAnimationFrame(() => pane.current?.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "auto" }));
    }
  };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, key: string) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const i = keys.indexOf(key);
    const to = e.key === "ArrowDown" ? Math.min(keys.length - 1, i + 1) : e.key === "ArrowUp" ? Math.max(0, i - 1) : e.key === "Home" ? 0 : e.key === "End" ? keys.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    refs.current.get(keys[to])?.focus();
  };
  const bind = (key: string) => (el: HTMLButtonElement | null) => {
    if (el) refs.current.set(key, el);
    else refs.current.delete(key);
  };
  const hover = (id: string) => ({
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => show(id), HOVER_MS);
    },
    onPointerLeave: () => clearTimeout(timer.current),
  });

  return (
    <div className="cx-grid">
      <div className="cx-toc" ref={toc} role="toolbar" aria-orientation="vertical" aria-label="Course contents" aria-describedby="cx-how">
        <span id="cx-how" className="visually-hidden">
          Up and down arrows move through the units and lessons. Enter shows a lesson in the preview.
        </span>
        <span ref={mark} className="cx-mark" aria-hidden="true" />
        {units.map((u) => (
          <div key={u.n} className="cx-unit" role="group" aria-labelledby={`cx-u${u.n}`}>
            <button
              ref={bind(`u${u.n}`)}
              type="button"
              id={`cx-u${u.n}`}
              className="cx-uh"
              tabIndex={tabStop === `u${u.n}` ? 0 : -1}
              onClick={() => select(u.lessons[0], 0, true)}
              onFocus={() => {
                setStop(`u${u.n}`);
                preview(u.lessons[0].id);
              }}
              onKeyDown={(e) => onKey(e, `u${u.n}`)}
              {...hover(u.lessons[0].id)}
            >
              <span className="cx-uh-n">
                Unit <span className="num">{u.n}</span>
              </span>
              <span className="cx-uh-t">{u.title}</span>
              <span className="cx-uh-m">
                <span className="num">{u.lessons.length}</span> lessons · <span className="num">{u.minutes}</span> min
              </span>
            </button>
            <ol className="cx-list">
              {u.lessons.map((l, i) => {
                const st = statusOf(l, i);
                return (
                  <li key={l.id}>
                    <button
                      ref={bind(l.id)}
                      type="button"
                      className="cx-row"
                      data-status={st}
                      aria-current={l.id === activeId ? "true" : undefined}
                      tabIndex={tabStop === l.id ? 0 : -1}
                      onClick={() => select(l, i, true)}
                      onFocus={() => {
                        setStop(l.id);
                        preview(l.id);
                      }}
                      onKeyDown={(e) => onKey(e, l.id)}
                      {...hover(l.id)}
                    >
                      <span className="cx-row-n num">{l.n}</span>
                      <span className="cx-row-t">{l.title}</span>
                      <span className="cx-row-m">
                        <span className="num">{l.minutes}</span> min
                      </span>
                      <span className="cx-row-s" title={WORDS[st]}>
                        {ICON[st]}
                        <span className="visually-hidden">{WORDS[st]}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>

      <div className="cx-pane" ref={pane}>
        <div className="cx-pane-in">
          <div key={lesson.id} className="cx-swap" data-dir={dir || undefined}>
            {/* Keyed (the whole preview), so a new lesson never shows the last one's picture while its own is loading. */}
            <LessonArt name={lesson.id} sizes="(min-width: 1024px) 55vw, 100vw" className="cx-art" loop />
            <p className="cx-top">
              <span className="cx-tag">
                Lesson <span className="num">{lesson.n}</span> · <span className="num">{lesson.minutes}</span> min
              </span>
              <span className="cx-badge" data-status={status}>
                {badge}
              </span>
            </p>
            <h3 className="cx-title">{lesson.title}</h3>
            <p className="cx-about">{lesson.about}</p>
            <p className="cx-cta">
              {status === "locked" ? (
                <Link href={door ? `/lesson/${door.id}` : "/learn"} className="btn btn-quiet">
                  {door ? (
                    <span>
                      Go to lesson <span className="num">{door.n}</span>
                    </span>
                  ) : (
                    "See the course"
                  )}
                </Link>
              ) : (
                <Link href={`/lesson/${lesson.id}`} className="btn">
                  <span>
                    {status === "done" ? "Open" : "Start"} lesson <span className="num">{lesson.n}</span> · <span className="num">{lesson.minutes}</span> min
                  </span>
                </Link>
              )}
            </p>
            <p className="cx-ideas">
              <strong>What you&rsquo;ll read:</strong> {lesson.ideas.join("; ")}. Then <span className="num">{lesson.questions}</span> questions.
            </p>
            <p className="cx-cred">
              3D paper model, built in Blender with AI help. <Link href="/sources#src-assets">How we made it</Link>
            </p>
          </div>
        </div>
        <p className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
          {said}
        </p>
      </div>
    </div>
  );
}
