# Neuronaut design system: "Show your work" (v4)

Source: the owner's redesign brief of 2026-12-09. This file is the rule book for all UI work.
It replaces `apps/web/docs/design-v3.md` ("Daylight mission control"), which stays only as history.

## Repo adaptations (read first)

- The stack is **Next.js 16 App Router with plain CSS**, not Tailwind. Tokens are CSS variables in
  `apps/web/src/app/globals.css`; page styles live in the existing `*.css` files beside the routes.
- **Do not change** lesson content (`packages/core`), quiz logic, the review scheduler, XP/streak
  logic, localStorage keys (`components/progress.tsx`, `dashboard.tsx`, `use-pip-chat.ts`), the
  Pip chat API (`app/api`), or routes. This is a visual, layout and copy redesign.
- Older token names (`--accent`, `--select`, `--good`, `--m1`…) are used across app screens. Keep
  them as **aliases** of the new tokens so nothing breaks, then migrate.
- Lighthouse Accessibility, Best Practices and SEO must stay 100 and Performance ≥ 95 (mobile and
  desktop). The H1 must paint immediately (never opacity-0 at load).
- No new npm dependencies. Fonts via `next/font/google` (all four are available in this Next.js).
- Copy rule: never invent facts, users, schools, quotes or a biography. The "Made by" note uses
  only facts already on `/about`; anything personal is left as an obvious placeholder for the owner.
- Credit every image on the page and in `/sources` (or the copyright checklist).

## Concept

The site looks like a student's notebook where the work is visible: quad-ruled paper sheets with a
red margin line, red-pen checks and circles, highlighter swipes, taped-in archival photos, and Pip as
a sticker. ONE signature system: annotation (highlighter + red pen + handwritten notes). Everything
else is quiet, editorial, high-contrast. Tone: smart older sibling, not a startup.

## Tokens

| Token | Hex | Use |
|---|---|---|
| `--paper` | #F5F7FA | Page background (cool white, not cream) |
| `--sheet` | #FFFFFF | Notebook sheets and cards |
| `--grid` | #D3E0EE | Quad-rule lines, on `.sheet` surfaces only |
| `--margin` | #F2A0A8 | Red margin line on sheets (1.5px, 56px from left desktop, 28px mobile) |
| `--ink` | #14171C | Text, dark bands, button lip |
| `--graphite` | #545B66 | Secondary text |
| `--pip` | #FF5A1F | Brand and primary button fill. Text on it is always `--ink`, never white |
| `--pip-deep` | #B8400E | Orange text on light backgrounds |
| `--redpen` | #D62839 | Wrong answers, corrections, annotations |
| `--highlighter` | #FFE34D | Highlight swipes behind ink text |
| `--ballpoint` | #1F3FBF | Links, info, focus ring, "selected" |
| `--ok` | #1F7A3A | Correct-answer check only, sparingly |

No other hues. No gradients except the highlighter swipe's ragged edge (SVG).

## Type

- Display: **Schibsted Grotesk** 700/800, headings only.
- Body/UI: **Atkinson Hyperlegible Next** 400/500/700 (+italic).
- Annotation: **Shantell Sans** 500/600, only for handwritten notes, Pip's voice, captions, margin
  notes. Never body copy, never buttons.
- Numbers: **Atkinson Hyperlegible Mono** or `font-variant-numeric: tabular-nums`. No decorative mono.

Scale (fluid):
- display: clamp(2.75rem, 1.6rem + 5vw, 5.5rem) / 0.98 / -0.02em / 800
- h2: clamp(2rem, 1.4rem + 2.6vw, 3.5rem) / 1.05 / -0.015em / 800
- h3: 1.5rem / 1.2 / -0.01em / 700
- lead: 1.25rem / 1.5 (Atkinson 400)
- body: 1.125rem / 1.6, max 68ch
- small: 0.9375rem / 1.5
- annotation: 1.125–1.375rem Shantell, rotated between -3deg and 2deg

Never tighter than -0.03em. Never all-caps tracked labels above headings.

## Space and shape

- 4px base. Container max 1240px, 12-col grid, 24px gutters, page padding 20px mobile / 40px desktop.
- Section padding varies on purpose: 96–160px desktop, 64–96px mobile.
- Radius: sheets 2px; buttons/inputs 10px; Pip sticker and avatars round. No big rounded cards.
- No soft blurred shadows. Sheets: `0 1px 0 rgb(20 23 28 / .08)` + 1px border `rgb(20 23 28 / .12)`.
  Primary button: solid lip `0 4px 0 var(--ink)`; `:active` translateY(3px), lip `0 1px 0`.
- `.sheet`: white + 24px quad grid (two linear-gradients, 1px `--grid`) + the red margin line. Use it
  ONLY for: hero question, honor code, walkthrough lesson frame, review planner (and inner-page
  equivalents: lesson question, review card). The page background stays flat `--paper`.

## Components

- **Button/Primary**: bg `--pip`, text `--ink`, Atkinson 700 1.0625rem, padding 14px 22px, radius
  10px, 2px solid `--ink` border, lip shadow. Focus: 3px `--ballpoint` outline, offset 3px.
- **Link/Text**: `--ballpoint`, underline 1.5px, offset 3px. No trailing arrows.
- **Mark** (highlight): inline span with an SVG highlighter stroke behind the text (ragged edges,
  `--highlighter`, -1deg skew). scaleX 0→1 over 600ms once in view; static under reduced motion.
- **RedPen**: SVG circle, check, underline-scribble, arrow; stroke `--redpen` 2.5px, round caps,
  hand-wobbled pre-drawn paths. Draw-on via stroke-dashoffset 450ms.
- **Note**: Shantell text in `--redpen` or `--graphite`, slightly rotated, in a sheet's margin.
- **TapedPhoto**: image in a white 10px border, rotated -3..3deg, two tape strips
  (`rgb(255 227 77 / .55)`), Shantell caption below. Photos are pre-processed ink→paper duotones.
- **PipSticker**: Pip, flat orange `--pip` body, 3px `--ink` outline, 6px white sticker border, small
  hard `--ink` 15% offset shadow. Pip appears at most once per viewport.
- **QuizOption**: full-width row, 2px `--ink` border, radius 10px, letter key A–D in a 32px square,
  hover bg #FFF4EC. Correct: green check drawn in the margin + `--ok` border. Wrong: red-pen circle
  around the chosen option + Shantell note with the reason. Keys 1–4 / A–D select.
- **SyllabusRow**: [lesson no. | title + one-line outcome | minutes | status]. Status from
  localStorage: "Done" (red-pen check), "Up next" (highlighter), or blank.

## Home page (in order)

1. **Nav**: sticky 64px, `--paper`, 1px bottom border only once scrolled. Lowercase "neuronaut"
   wordmark (Schibsted 800) + 28px PipSticker. Links: Learn, Practice, Review, Ask Pip, Progress,
   About. Right: Primary "Start lesson 1", or "Continue 2.3" if progress exists. Mobile: wordmark +
   button + menu button opening a full-screen sheet.
2. **Hero** (7/5 split desktop; stacked mobile). No badge, pill or eyebrow.
   - H1: "How AI works, and how to use it without cheating." with Mark on "without cheating".
   - Lead (graphite): "Twelve lessons, four to six minutes each. Free, no account — your progress
     stays in this browser." (Derive the counts and minutes from the course data.)
   - Primary "Start lesson 1 · 4 min" + text link "or ask Pip a question".
   - Returning visitor: lead becomes "Welcome back. You're on 2.3 The verification lab — 5 minutes."
     and the button "Continue" (from localStorage; render the first-visit version on the server).
   - Right: a `.sheet` with the REAL, playable Lesson 1.1 question (Question 1 of 5, A–D). Feedback
     with red-pen/check, "+10 xp" handwritten in the margin (not a chip), "Keep going →" link.
   - Behind it, up-left and partly covered: TapedPhoto of the Mark I Perceptron
     (`/images/mark-i-perceptron.webp`, rotate -3deg). Caption: "1960: a machine that learned to read
     letters. Mostly." Credit: "U.S. Navy / National Museum of the U.S. Navy, public domain."
   - PipSticker over the sheet's bottom-right corner with the note "try one, no sign-up".
   - Desktop: the hero fits one viewport under the nav. Mobile: photo becomes a small taped thumbnail.
3. **Honor code**: h2 "Using AI isn't cheating. Handing it your thinking is." A full-width `.sheet`
   with Fine / Not fine columns (red-pen check / X headers), 4–6 concrete rows, e.g.
   - Asking it to quiz you before a test. | Pasting the test into it.
   - Asking it to explain step 3 again, differently. | Copying its worked solution as your homework.
   - Getting feedback on a paragraph you wrote. | Turning in a paragraph it wrote.
   - Checking its claims against a real source. | Citing it as the source.
   Footnote (Shantell): "Your teacher's rules beat ours. When in doubt, ask them."
   Mobile: paired rows, Fine above Not fine.
4. **Walkthrough** (replaces "How it works" and the feature rows): desktop 5/7 split, left scrolls
   three text blocks with verb headings and no numerals ("Read one idea." "Answer one question."
   "See it again in three days."); right is a sticky `.sheet` lesson frame whose state changes per
   block: (a) lesson text with a highlighted key sentence, (b) the question answered with red-pen
   feedback, (c) a review card "filed" into the planner with the note "back on Thursday". Red-pen
   annotations point at parts ("one idea", "one question", "spaced review"). "Stuck? Ask Pip" is a
   small annotation on the frame. Mobile: no sticky; each block followed by its static frame.
   Reduced motion: no swapping; all three states stacked.
5. **Syllabus** ("The whole course, on one page."): textbook table of contents. Per unit: left 4
   cols (sticky on desktop) with "Unit 2" in Schibsted 800, title, one-sentence purpose, total
   minutes; right 8 cols of SyllabusRows with outcome, minutes, status. Thin ink rules, no cards.
6. **Ask Pip**: 5/7 split. Left: large PipSticker, h2 "Pip helps. Pip won't do it for you.", one
   line on what Pip is plus the privacy note. Right: a transcript on a `.sheet`:
   You: "can you write my essay on the great gatsby" / Pip: "Nope — but I'll help you find your
   argument. What did you notice about the green light?" / You: "it's like… something he can't
   reach?" / Pip: "That's a thesis starting to form. What else in the book is just out of reach?"
   Below: Primary "Ask Pip a question". Pip's lines in Atkinson; only the label "Pip" in Shantell.
7. **Review planner** ("Forgetting is normal. We plan for it."): a 7-day `.sheet` strip, today
   highlighted, review slips (lesson numbers) per day; without data, a realistic example labelled
   "example week". Beside it: "3-day streak · 140 xp" as plain tabular numbers. Mobile: scroll-snap.
8. **Made by**: short first-person note (owner edits it; use only facts on /about), signature in
   Shantell, plus: "Teachers: it's free to use in class. No logins to manage."
9. **FAQ**: plain definition list.
10. **Footer**: full-bleed `--ink` band, paper text, big "neuronaut" wordmark, link columns, made-by
    line, last-updated date, image credit line. No social icons.

## Inner pages

- **Learn**: the syllabus component at full size.
- **Lesson**: one centred 68ch reading column, body Atkinson 1.1875rem, key sentence with Mark,
  question in a `.sheet`, progress as "Question 2 of 5" + thin ink bar.
- **Review**: today's cards as a stack of `.sheet` index cards, shortcuts as plain text.
- **Progress**: a "report card": lesson table with status and review counts, a small annotated
  SVG line chart (ink line, red-pen notes).
- **Ask Pip**: transcript full height, input fixed at the bottom, note "Pip can be wrong — check it".

## Imagery

Allowed: public-domain archival photos (Mark I Perceptron; NASA "Human Computers of 1947"; NASA
X-4 human computer; Mark I operator's manual fig. 2), free Unsplash notebook photos (not Unsplash+),
and photos the owner provides. Always duotone, taped/framed, captioned and credited.
Never: AI-generated images, glowing brains, robot hands, 3D blobs, stock students with laptops.

## Motion

Only: highlighter swipe-in, red-pen draw-on, quiz feedback, sticky walkthrough state changes, button
press. 150–600ms, ease-out. No parallax, no floating or bobbing, no marquee, no scroll-jacking, no
fade-up on every section. Reduced motion: final states instantly.

## BANNED

- Purple/indigo/violet anything (#6366F1, #8B5CF6, #7C3AED, #4F46E5, #A855F7, and the old #5B3DF5)
  and any blue→purple→pink gradient; gradient text; gradient buttons or borders.
- Aurora/mesh/glow blobs, neon glows, backdrop-blur glass cards, noise or grain overlays.
- Dot-grid page backgrounds; sparkle / four-point-star icons; emoji used as icons.
- Pill, badge or eyebrow above the H1; "Label — Headline" or all-caps tracked labels above headings;
  01/02/03 numerals.
- Three equal cards in a row; icon-in-rounded-square feature cards; bento grids; round-number stats
  strips; logo walls; fake testimonials or user counts.
- Fonts: Inter, Geist, Roboto, Arial, system-ui (as a chosen face), Space Grotesk, Sora, Instrument
  Serif, Fraunces, Bricolage Grotesque, Newsreader, Nunito, Fredoka, Poppins, Lexend. No serif-italic
  accent word inside a sans headline.
- Cream (#FAF8F5) backgrounds, sage/forest/emerald (#10B981) accents, terracotta.
- Big soft-shadow rounded cards; Lucide icons in tinted squares; trailing arrows after every link;
  centred-everything layouts.
- Copy: unlock, supercharge, seamless, elevate, empower, journey, revolutionize, next-gen,
  AI-powered, "in today's fast-paced world", rhetorical "Ready to…?" CTAs.

## Copy

Short, specific, a little dry. Numbers over adjectives. Every heading passes the cover-the-logo
test. Pip gets the jokes; the interface doesn't. Real lesson titles and quiz content only.

## Accessibility (WCAG 2.2 AA)

Body text ≥ 4.5:1; ink text on orange; one H1; landmarks; quiz as a radio group with an
aria-live result and icon + text (never colour alone); 3px ballpoint focus ring; skip link;
44×44 targets; decorative SVG aria-hidden; alt text and visible credits; reduced motion honoured;
200% zoom without horizontal scroll.

## Responsive

Breakpoints 640 / 768 / 1024 / 1280. Mobile-first. Test at 360, 390, 768, 1024, 1440 (and the hero
at 1280×720, 1440×900, 1920×1080). No horizontal overflow; nothing important hidden on mobile.

## Acceptance

- Zero BANNED items (grep hexes, font names, banned words).
- Hero question answerable with real quiz data; returning-visitor state works.
- One annotation system; Pip at most once per viewport; no section of three equal columns.
- All images credited; contrast passes; keyboard-only run through the hero quiz works.
- Cover the logo: every section still clearly belongs to Neuronaut.
