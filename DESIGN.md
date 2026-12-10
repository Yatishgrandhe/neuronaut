# Neuronaut design system: "Show your work" (v4)

Source: the owner's redesign brief of 2026-12-09. This file is the rule book for all UI work.
It replaces `apps/web/docs/design-v3.md` ("Daylight mission control"), which stays only as history.

> **Two systems live here.** The home page (`/`) and setup (`/start`) follow
> **"v5: Modern home and onboarding"** at the end of this file, which supersedes the v4 rules for
> those two routes (including "no soft shadows", "2px sheets" and the ruled-paper page). Every other
> page is still v4, as written below. Where the v4 text below describes the home page or /start,
> it is history: v5 wins.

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
| `--paper` | #F5F7FA | Page background (cool white, not cream), under the ruled lines |
| `--sheet` | #FFFFFF | Notebook sheets and cards |
| `--grid` | #D3E0EE | Quad-rule lines, on `.sheet` surfaces only |
| `--ruled` | #E0E9F3 | The page's own ruled lines (the grid blue, lighter so text on a line stays ≥ 4.5:1) |
| `--margin` | #F2A0A8 | Red margin line on sheets (1.5px, 56px from left desktop, 28px mobile) and the page's own 1px margin line |
| `--ink` | #14171C | Text, dark bands, button lip |
| `--graphite` | #545B66 | Secondary text |
| `--pip` | #FF5A1F | Brand and primary button fill. Text on it is always `--ink`, never white |
| `--pip-deep` | #B8400E | Orange text on light backgrounds |
| `--redpen` | #D62839 | Wrong answers, corrections, annotations |
| `--highlighter` | #FFE34D | Highlight swipes behind ink text |
| `--ballpoint` | #1F3FBF | Links, info, focus ring, "selected" |
| `--ok` | #1F7A3A | Correct-answer check only, sparingly |

No other hues. No gradients except the highlighter swipe's ragged edge (SVG) and the hard-stop
line patterns that draw paper: the sheet's quad grid and the page's ruled lines. Those are the
paper itself, not atmosphere. No soft or decorative gradient anywhere.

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
- No soft blurred shadows. Sheets and photos: a firm 1.5px ink edge at 55% (`--edge-ink`, ≥ 3.8:1 on paper);
  row rules at 40%; hairlines at 22%. Never white or near-white edges on a light surface.
- Surfaces (globals.css): ruled `--paper` page; `--panel` / `--panel-warm` tinted panels (`.panel`) for grouped
  content instead of empty bordered boxes; `.sheet` for notebook work; `.band` (ink) for page endings.
  Primary button: solid lip `0 4px 0 var(--ink)`; `:active` translateY(3px), lip `0 1px 0`.
- `.sheet`: white + 24px quad grid (two linear-gradients, 1px `--grid`) + the red margin line. Use it
  ONLY for: hero question, honor code, walkthrough lesson frame, review planner (and inner-page
  equivalents: lesson question, review card).
- **The page is ruled notebook paper** (owner request, 2026-12-09): `--paper` with a crisp 1px `--ruled`
  line every 32px (one tiled hard-stop gradient on `body`) and a single 1px `--margin` line down the
  left gutter (`body::before`, fixed): 10px from the edge on phones, 20px from 800px, 56px from 1400px,
  so it always sits in the gutter and never crosses text. On every v4 page; not on `/` or `/start` (v5). Sheets (white,
  quad grid), panels (tinted), the nav and the ink bands are opaque and lie on top of it. Any text
  colour placed straight on the page must be ≥ 4.5:1 against `--ruled` as well as `--paper`. No dot
  grids, blobs, noise or soft gradients, and no second pattern.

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

## Every screen has one next action

Each screen has exactly one dominant primary action (Pip-orange button); everything else is a text link.
Content pages end on an ink `.band` with the relevant next step (components/page-end.tsx).

## Onboarding (/start) — superseded by v5

Eight steps, one per screen, thin ink progress bar + "Step N of 8", one primary button, Back, "Skip setup".
Tutor track (Pip): greeting, goal, AI use. Lesson track: three real warm-up questions (one per unit) with
instant notebook feedback, not written to progress/XP/review. Then the existing daily goal, then "Your
path" (focus unit, "for your goal" and "missed in warm-up" tags, pace line) and "Start lesson 1.1".
Stored in `neuronaut.onboarding.v1`. Unlock order never changes.

## Home page (in order) — superseded by v5

1. **Nav**: sticky 64px, `--paper`, 1px bottom border only once scrolled. On the home page it lies
   over the hero photo with `--paper` text (same height, no layout shift): clear at the very top, an
   opaque `--ink` bar once the page moves so the hero's text passes under it, and the normal paper
   bar once the hero's bottom edge reaches it. Lowercase "neuronaut"
   wordmark (Schibsted 800) + 28px PipSticker. Links: Learn, Practice, Review, Ask Pip, Progress,
   About. Right: Primary "Start lesson 1", or "Continue 2.3" if progress exists. Mobile: wordmark +
   button + menu button opening a full-screen sheet.
2. **Hero**: a full-bleed archival photo that fills the first screen (100svh), nav included, and
   blurs as you scroll (see Motion). No badge, pill or eyebrow.
   - Focal layer (`components/home-v4/hero-focal.tsx`, the one swappable piece; its interface is
     documented at the top of that file): the 1960 Mark I Perceptron photo
     (`/images/hero-perceptron.jpg`, 2400x1879 duotone; upright phones get the
     `hero-perceptron-portrait.jpg` crop of the C card, lamps and the operator's arm) as responsive
     AVIF/WebP, over a pre-blurred copy inlined in home.css so the first paint is never blank.
   - Overlay: one flat `--ink` scrim, 62% on the sharp photo and 72% on the blurred one. No gradient.
     Text over it is `--paper`. Measured: every text block is >= 4.5:1 against the lightest pixel
     behind it at 360, 390, 768, 1024, 1280, 1440 and 1920 (H1 4.8:1 worst case at 360x640, 7.1:1 at 1440x900, 15:1 at 390x844, 17:1 over the dark
     wall; lead, link, credit and nav >= 4.8:1). 62% keeps paper text >= 4.5:1 even over pure white.
   - H1, top left over the dark wall: "How AI works, and how to use it without cheating." with Mark on
     "without cheating" (ink text on the highlighter, drawn from the first frame).
   - Along the bottom: lead (paper): "Twelve lessons, four to six minutes each. Free, no account —
     your progress stays in this browser." (counts and minutes from the course data), Primary
     "Start lesson 1 · 4 min" (id `hero-cta`, goes to /start) + text link "or ask Pip a question".
   - Returning visitor: lead becomes "Welcome back. You're on 2.3 The verification lab — 5 minutes."
     and the button "Continue" (from localStorage; render the first-visit version on the server).
   - Bottom corner, always visible: caption "1960: a machine that learned to read letters. Mostly."
     (Shantell, 768px and up) and the credit "Mark I Perceptron, 1960. Photo: U.S. Navy / National
     Museum of the U.S. Navy, public domain."
   - **First question**, the first thing under the hero, over the blurred photo: h2 "Start with a real
     question." and a `.sheet` with the REAL, playable Lesson 1.1 question (Question 1 of 5, A–D).
     Feedback with red-pen/check, "+10 xp" handwritten in the margin (not a chip), "Keep going →"
     link. PipSticker over the sheet's bottom-right corner with the note "try one, no sign-up".
   - Then the ruled paper (honor code onward) slides up over the pinned photo with a 2px ink top edge.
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
and photos the owner provides. Always duotone, taped/framed (or the home hero's full-bleed photo), captioned and credited.
Never: AI-generated images, glowing brains, robot hands, 3D blobs, stock students with laptops.

## Motion

Only: highlighter swipe-in, red-pen draw-on, quiz feedback, sticky walkthrough state changes, button
press. 150–600ms, ease-out. No parallax, no floating or bobbing, no marquee, no scroll-jacking, no
fade-up on every section. Reduced motion: final states instantly.

**Retired on 2026-12-10 (v5): the full-bleed photo hero and its blur-on-scroll. The text below is history.**

**One approved exception: the full-bleed archival photo hero that blurs as you scroll** (home,
`components/home-v4/hero.tsx` + `hero-focal.tsx`, styles in home.css). The owner approved it on
2026-12-09, which is the only reason it is allowed; it is not a licence for other scroll-linked motion.
It replaces the earlier "photo carried down the page" exception, which is gone.
- Layering, back to front: `--ink`; the pre-blurred photo; the sharp photo; the content. Both photo
  layers are pinned (sticky, 100lvh) behind the hero and the first-question section; each sits under
  its flat ink scrim (62% sharp, 72% blurred). The hero and the question scroll over them, then the
  opaque ruled paper slides up over the still-pinned photo.
- The blur: over the first 80% of a screen of scrolling the sharp layer's opacity goes 1 → 0, which
  uncovers the blurred, darker layer, and both layers scale 1 → 1.06. Only opacity and transform
  change; `filter: blur()` is never animated. It is tied to scroll position, never to a timer, and
  reverses on the way back up. CSS scroll-driven animations (`animation-timeline: scroll()`) where
  they exist; elsewhere `hero-blur-fallback.tsx` writes the same progress to `--hz-p` once per frame.
- Contrast: see Home page 2. Paper text only; >= 4.5:1 measured at every breakpoint, top and mid-scroll.
- Credit: always visible in the hero's bottom corner, and in the footer/`/sources`.
- Reduced motion: nothing is tied to scroll and nothing scales. The sharp photo is simply the hero's
  background and leaves with it; the question sits on the still, blurred photo.
- Without JavaScript: the same as with it in browsers with scroll-driven animations; a sharp, pinned
  photo elsewhere.

## BANNED

- Purple/indigo/violet anything (#6366F1, #8B5CF6, #7C3AED, #4F46E5, #A855F7, and the old #5B3DF5)
  and any blue→purple→pink gradient; gradient text; gradient buttons or borders.
- Aurora/mesh/glow blobs, neon glows, backdrop-blur glass cards, noise or grain overlays.
- Dot-grid page backgrounds (the ruled-line page is the one allowed page pattern); sparkle / four-point-star icons; emoji used as icons.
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

---

# v5: Modern home and onboarding

"The product is the picture." Owner-approved on 2026-12-10. **Scope: the home page (`/`) and setup
(`/start`) only**, plus the header those two routes draw. Every other page keeps v4. v5 supersedes,
for these two routes, the v4 rules "no soft blurred shadows", "sheets 2px / no big rounded cards",
"big soft-shadow rounded cards" (BANNED), the ruled-paper page and the photo hero.

Research basis: Brilliant, Skillshare, MasterClass — principles only (show the product working,
ask one question early, short labelled steps). Nothing of theirs is copied: no logos, mascots,
illustrations, colours, serif-italic headlines or copy.

## How it is scoped (so v4 pages cannot break)

- New tokens only: every v5 token is `--v5-*` in `apps/web/src/app/v5.css`. No v4 token changed.
- Every v5 rule sits under `.v5` (page wrapper and header), `.v5-nav`, `.h5-*` (home.css) or `.ob-*`
  (start.css). Inside `.v5` four old names are re-pointed (`--ballpoint`, `--graphite`, `--pip-deep`,
  `--paper`) so shared pieces such as links, focus rings and the review planner follow v5 there.
- `body:has(.v5-nav)` turns the ruled paper and the margin line off. The header is the first
  element in the body, so this holds from the first paint.

## Concept

A clean, light, rounded system where real lesson UI and Pip carry the page. No notebook sheets, no
ruled paper, no handwriting, no tape. Kept from v4, on purpose: **one highlighter stroke** (the
headline phrase "without cheating") and **red-pen ticks and crosses inside quiz feedback only**.

## Tokens (contrast computed: text on background)

| Token | Hex | Use and contrast |
|---|---|---|
| `--v5-ink` | #14171C | Text. 17.96 on surface, 15.87 on mist |
| `--v5-muted` | #565C66 | Secondary text. 6.73 on surface, 5.95 on mist, 5.73 on cobalt-tint, 6.05 on orange-tint |
| `--v5-surface` | #FFFFFF | Page and cards |
| `--v5-mist` | #EEF1F6 | Cool sections, stages, quiet fills |
| `--v5-orange` | #FF5A1F | Fills and large graphics. Label on it is ink (5.76). White on it fails: never |
| `--v5-orange-text` | #B93A0A | Orange text. 5.72 on surface, 5.05 on mist, 5.14 on orange-tint |
| `--v5-orange-tint` | #FFF0E8 | Chips. Ink 16.15 |
| `--v5-cobalt` | #2B3FD6 | Links, selected, focus ring. 7.54 on surface, 6.66 on mist, 6.42 on cobalt-tint; white on it 7.54 |
| `--v5-cobalt-tint` | #E9ECFD | Selected fill. Ink 15.30 |
| `--v5-midnight` | #121633 | The one dark band. Text #F4F6FA 16.33, muted #AEB6CC 8.72, orange 5.67, light cobalt #8FA0FF 7.27 |
| `--v5-midnight-2` | #1D2250 | Rows on the band. Text 13.89, muted 7.42, light cobalt 6.19, orange 4.82 (graphics only) |
| `--v5-line` | #DDE2EA | Decorative hairline. Never the only edge of a control |
| `--v5-edge` | #7C8492 | Control outline. 3.77 on surface, 3.33 on mist |
| (disabled) | #E3E7EE | Fill of a not-ready button; muted label on it 5.43 |

Quiz right/wrong only, unchanged from v4: `--ok` #1F7A3A (5.38 on white; `--ok-deep` #165A2A 7.21 on
`--ok-tint`), `--redpen` #D62839 (4.97 on white; `--redpen-deep` #A81C2B 6.28 on `--redpen-tint`).
Highlighter #FFE34D under ink (13.98). Recompute any new pair before using it.

## Type

Schibsted Grotesk 800 for headings, Atkinson Hyperlegible Next for everything else. Atkinson Mono
for the A–D keys. **No Shantell Sans on v5 pages.** No new fonts.
- h1 (home): clamp(2.125rem … 3.375rem) / 1.04 / -0.025em, two lines on a desktop, fixed by markup.
- h2: clamp(1.75rem, 1.25rem + 2.1vw, 2.75rem) / 1.08 / -0.02em. h3: 1.375rem.
- Body 1.0625–1.125rem / 1.5–1.6. Small 0.875–0.9375rem. Nothing under 0.75rem (image credit only).

## Shape and depth

- Radius: cards 20–24px (`--v5-r-card` 24), inner rows 12–16, pills full. Buttons are pills.
- Shadows, three levels, tinted with the midnight hue: `--v5-sh-1` rests, `--v5-sh-2` floats,
  `--v5-sh-3` is the hero stack and hover. Interactive cards lift on hover (translateY -2 to -6px
  and one shadow level up); `:active` scales to 0.97–0.985. Hover effects only under
  `(hover: hover) and (pointer: fine)`.
- Button/Primary: orange pill, ink label, `--v5-sh-1`; 48px (56px large, 44px small). Quiet button:
  white pill with a 1.5px `--v5-edge` inset. Not ready: flat #E3E7EE, muted label, `aria-disabled`.
- Focus: 3px cobalt outline, 3px offset (light cobalt on the midnight band).

## Home page, top to bottom

1. **Floating pill nav** (home; /start draws the same pill with the wordmark and "Skip setup"):
   a white pill in a transparent 76px header whose height never changes. Wordmark, six links, and
   "Start lesson 1" / "Continue 2.3" once `#hero-cta` has scrolled away. Menu sheet on phones.
2. **Hero**, one screen on a desktop (checked at 1280×720, 1440×900, 1920×1080). Left: h1 "How AI
   works, and how to use it without cheating." (highlighter on "without cheating"), one subline,
   primary "Start lesson 1 · 4 min" (`#hero-cta`, to /start), then the first setup question "What
   brings you here?" as four tiles; choosing one saves the goal and opens /start on the next step.
   Right: three real cards fanned on a mist stage — a marked answer peeking out behind, the
   **playable** lesson 1.1 question, and Pip's hint in a speech bubble. Fan-in is transform-only.
   The h1 is plain server text, never animated, and is the LCP element.
3. **Stat row**: lessons, total minutes (both from course data), no account, no trackers (true:
   the app loads no analytics or third-party scripts; re-check before keeping the claim).
4. **Learn / Practice / Ask Pip**: accessible tabs (tablist, arrow keys, Home/End) over one panel
   with real UI: a lesson card, a flashcard that flips, the Pip "won't write your essay" chat.
5. **Units**: three cards with one anatomy (illustration, count and minutes, title, lesson list,
   progress from localStorage, whole card links to `/learn/[unit]`). Unit 1 carries the credited
   1960 Mark I Perceptron photo; units 2 and 3 carry SVG compositions in the palette.
6. **The one midnight band**: the honor code, Fine / Not fine.
7. **Review planner** on mist, then **FAQ** (`<details>`) with the short "Why we made this" note.
8. **Closing card** with Pip and the start button, then the footer.

Pip appears as a guide in the hero, the Ask Pip tab and the closing card: at most once per
viewport, never looping; blinks stop under reduced motion.

## Onboarding (/start)

Nine steps, one per screen: hello, goal, AI use, **the plan said back** (reflects the goal and
usage answers before the warm-up), three warm-up questions, daily pace, your path. Storage key,
warm-up isolation (never written to progress/XP/review), the daily-goal key, unlock order, "You're
all set" and "Skip setup" are unchanged.
- Progress: three labelled segments (About you / Warm-up / Your plan), sized by step count, each
  filling continuously. "Step n of 9" stays for screen readers (aria-valuetext and a live region).
- Pip beside every question, in a speech bubble, in the first person.
- Answer tiles: icon + short label + one line, 2–4 per screen, native radios underneath. Icons are
  purpose-made inline SVG (`components/onboarding/icons.tsx`), ink with one orange accent. No emoji.
- Choosing enables Continue (`aria-disabled` until then). The action bar is pinned to the bottom.
- Warm-up: the question on a lesson card; instant feedback with a red-pen tick or cross, words, and
  the lesson's own explanation in an aria-live region.
- Your path: every marked lesson with its reason — the goal the learner picked, and the exact
  warm-up question they missed. One primary: "Start lesson 1.1 · 4 min".

## Motion

150–700ms, `--ease`. Allowed: the hero fan-in (once, transform only), hover lift, press scale, tab
thumb slide, step slide-in, progress fill, red-pen draw-on in feedback. Reduced motion: final states.

## BANNED on v5 pages

- Notebook sheets, quad or ruled paper, the red margin line, tape, handwriting (Shantell Sans),
  red-pen marks outside quiz feedback, more than one highlighter stroke per page.
- White text on orange. Orange text lighter than `--v5-orange-text` on light surfaces.
- A second dark band; gradients of any kind (text, button, border, background); glows; glass/
  backdrop-blur; noise; purple/violet; shadows heavier than `--v5-sh-3` or coloured shadows.
- Anything borrowed from the references: their mascots, logos, illustrations, brand greens, mint or
  crimson, serif-italic accent words, their copy.
- Discount or exit modals, countdowns, age or voice steps, signup walls, fake testimonials, user
  counts, logo walls, emoji as icons, sparkle icons, eyebrow pills above the h1.
- Non-working UI: every card that looks interactive is (the question answers, the flashcard flips,
  tabs switch). Illustrative cards are plainly static and hidden from assistive tech.
- Fonts: everything on the v4 banned list, Bricolage Grotesque included. No new fonts.
- Hero motion on the h1, opacity-0 at load, scroll-linked effects, parallax, looping animation.
