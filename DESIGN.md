# Neuronaut design system: "Show your work" (v4)

Source: the owner's redesign brief of 2026-12-09. This file is the rule book for all UI work.
It replaces `apps/web/docs/design-v3.md` ("Daylight mission control"), which stays only as history.

> **Three systems live here.**
> - **v6, "Editorial coursebook"** (last section of this file): the home page (`/`), a lesson
>   (`/lesson/[id]`), `/styleguide`, and the header and footer every page draws. Owner brief of
>   2026-12-10. v6 wins on those routes, including over the BANNED items it lists as exceptions.
> - **v5**: setup (`/start`) only. Its home-page half is superseded by v6.
> - **v4, "Show your work"**: every other page (learn, practice, review, ask, progress, about and
>   the record pages), as written below, under the v6 header and footer.
>
> Where the v4 or v5 text describes the home page, the nav, the footer or the lesson screen, it is
> history: v6 wins.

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

> **Superseded for `/` by v6 on 2026-12-10.** v5 now applies to `/start` only (its pill header, tokens
> in `v5.css`, `start.css`). The "Home page, top to bottom" list and the floating pill nav below are history.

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

---

# v6: Editorial coursebook

Owner brief of 2026-12-10 ("Redesign Neuronaut's homepage and lesson pages"). **Scope: the home
page (`/`), the lesson page (`/lesson/[id]`), `/styleguide`, and the site header and footer on
every page.** The copy is unchanged except for the elements the brief names ("See every lesson →",
"Build my plan", "Where to next" and its three links, "Check yourself", "Example week").

**Revised the same day (2026-12-10) by two later owner briefs and one owner decision:**
- **Palette = the live site's palette** (white page, mist, cobalt, Pip-orange button with an ink
  label, midnight dark variant). **Logo = the N mark + "neuronaut"** (was the Pip sticker until 2026-12-31) in Schibsted Grotesk 800.
- **Brief A, centred hero**: one centred column, a prompt bar with a deterministic line check, a
  verdict card, and a hand-rolled canvas globe of the twelve lessons (see "Home page" below).
- **Brief B, tactile UI**: no tilts. The pills, lips and no-shadow rules below are superseded by
  v6.1 (see "v6.1 polish" at the end of this section).
- **Deliberately not applied, per owner decision (2026-12-10):** the warm-palette parts of those
  later briefs. Wherever they say cream #FAF9F6, terracotta #E85D2A, warm stone #DCD7CD / #57534E,
  charcoal #1C1B18 / #18181B, emerald, frosted or dark-glass surfaces, a brain / node icon as the
  logo, white text on the orange button, or an altered subhead, the live equivalents are used
  instead: white page, mist for muted surfaces, the line / edge tokens for borders, muted #565C66
  for secondary text, Pip orange #FF5A1F with an ink label for the primary button and "crosses the
  line", cobalt for "fine", midnight #121633 for the globe. No glass, no blur, no emoji, no new
  dependency (the globe is plain canvas, no three.js). The subhead copy is unchanged.

The blend the first brief asks for: Brilliant's interaction and clarity for the lesson UI, MasterClass's
typography and pacing for the marketing sections. (The first brief's Skillshare-style unit cards were
replaced on 2026-12-10 by the syllabus explorer, below.) Principles only: nothing of theirs is copied.

## How it is scoped (so v4 and v5 cannot break)

- New tokens only: every v6 token is `--v6-*` in `apps/web/src/app/v6.css`. No v4 or v5 token changed.
- Every v6 rule sits under `.v6` (page wrapper), `.hd` / `.hd-sheet` (header, menu), `.ft` (footer),
  `.h6-* .lc-* .sy-* .hc6-* .wk-* .q6-*` (home.css), `lesson.css` (all under `.v6`) or `.sg-*` (styleguide).
- Inside `.v6` the old token names (`--paper`, `--ink`, `--ballpoint`, `--ok`, `--redpen`,
  `--font-text` ...) point at the v6 palette and faces, so the shared question runner, options,
  links and Pip follow v6 in a lesson without their own rules changing.
- `body:has(.v6-flag)` turns the ruled paper and margin line off. `.v6-flag` is on the header on v6
  routes (and on a hidden marker a lesson draws in the header's place), so it holds from first paint.
- The header and footer are v6 on every page. Under a v4 page the header takes that page's paper
  colour and its 1240px column, so it sits on the notebook without a seam.

## Tokens (contrast computed, text on background)

The live palette. Every ratio below is WCAG contrast, computed.

| Token | Hex | Use and contrast |
|---|---|---|
| `--v6-bg`, `--v6-surface` | #FFFFFF | The page and cards |
| `--v6-sand` (mist) | #EEF1F6 | Muted surfaces: demo stages, keycaps, the card's lesson row, the syllabus's active row and specimen frame |
| `--v6-tint` | #E9ECFD | The one soft tint: highlighted blocks, selected, correct |
| `--v6-ink` | #14171C | Text. 17.96 on white, 15.87 on mist, 15.30 on tint |
| `--v6-muted` | #565C66 | Secondary text. 6.73 on white, 5.95 on mist, 5.73 on tint |
| `--v6-accent` (cobalt) | #2B3FD6 | Links, selected, correct, "fine", focus. 7.54 on white, 6.66 on mist, 6.42 on tint; white on it 7.54 |
| `--v6-accent-deep` | #1F2FB0 | Link hover. White on it 10.04 |
| `--v6-btn` (Pip orange) | #FF5A1F | The filled button. Label is `--v6-on-btn` = ink, 5.76. **Never white text on it (3.12, fails)** |
| `--v6-btn-hover` | #FF6D36 | Filled button, hover. Ink on it 6.37 |
| `--v6-btn-lip` | #C2410C | The edge of the "crosses" badge, the verdict scale and the orange dot (no longer the button's lip, v6.1). A border only, never text |
| `--v6-orange-text` | #B93A0A | Orange as text on white, if ever needed. 5.72 |
| `--v6-red` | #A33A2C | Wrong answers, "crosses the line". 6.56 on white, 5.64 on red tint; white on it 6.56 |
| `--v6-red-tint` | #F8EBE7 | Behind a wrong answer. Ink 15.42 |
| `--v6-edge` | #7C8492 | The outline of a control. 3.77 on white, 3.33 on mist (3:1 needed) |
| `--v6-edge-deep` | #646B78 | A darker edge under white controls (no lip, v6.1). 5.36 on white |
| `--v6-line` / `--v6-line-2` | ink at 10% / 18% | Hairlines and card borders |
| `--v6-pip` | #FF5A1F | Pip himself |
| `--v6-gold` | #FFB020 | The globe's unit-opening nodes only. 9.66 on midnight |
| Dark variant `--v6-dark` | #121633 | Midnight: the globe, the honor section, the footer. Text #F4F6FA 16.33, muted #AEB6CC 8.72, accent #8FA0FF 7.27, red #F0A297 8.68, orange node 5.67, hairline near-white at 16% |

Cobalt and Pip orange are the only two hues with a job; the muted red marks what is wrong. No
green, no purple, no gradient anywhere except on the globe's canvas (the glow under a node, and the
fade that blends the horizon photo into the midnight).
Recompute any new pair.

## Type

- Display: **Source Serif 4** (variable, optical-size axis), weight 500, for h1 and h2, plus the
  places the brief names: the stats numbers, unit titles, and the lesson title in the syllabus preview.
- **Logo** (owner request 2026-12-31): the N from the loading screen (`Mark`: four nodes, an orange dot) + lowercase "neuronaut"
  in **Schibsted Grotesk 800** (`Wordmark` in `components/brand.tsx`), in the header and the footer.
  The loading screen flies its N into this one, so both must stay the same drawing. The N takes the
  colour of the word beside it. The favicon, `icon.svg` and the Apple icon are the same N in white on a midnight tile, a little bolder
  so it reads at 16px on light and dark tabs.
- Keycaps, the scale's tick labels and the globe's lesson buttons use the system monospace stack
  (`--v6-mono`): no font is downloaded for them.
  Always drawn at optical size 60 (`font-variation-settings`, see v6.css) so its width is a fixed
  ratio of the fallback's.
- Body/UI: **IBM Plex Sans** (variable), 400 / 500 / 600. h3 and h4 are Plex 600.
- Both via `next/font/google`, the only two preloaded faces. Fallbacks are metric-matched per weight
  ("Source Serif Fallback" on Georgia, "Plex Sans Fallback" on Arial; measured to within 0.1%).
- No Atkinson or Shantell on a v6 page (they still serve v4 pages, not preloaded). Schibsted is the logo only.

| Role | Desktop / phone | Line height |
|---|---|---|
| h1 | 64 / 40 (`--v6-h1`) | 1.05 |
| h2 | 44 / 30 (`--v6-h2`); the honor line runs to 76 | 1.1 |
| h3 | 24 / 20 (`--v6-h3`) | 1.25 |
| lead | 20 / 18, muted, max 48ch | 1.5 |
| body | 18 / 17 (`--v6-body`), max 65ch | 1.6 |
| small | 14 | 1.5 |
| meta | 13, caps, +0.08em, Plex 500: "Unit 1 · 4 lessons · 18 min". Caps are for lesson numbers and metadata only (owner, 2026-12-10); labels such as "Example", "Before / After", "Fine / Not fine" and margin notes are sentence case | 1.4 |

Measures are set in em (48ch = 28.8em, 65ch = 39em), not ch, so nothing rewraps when the web font
replaces the fallback. `text-wrap: balance` on every heading.

## Spacing

8px base and only these steps: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160 (`--v6-s4` ... `--v6-s160`).
- Section padding (revised 2026-12-10, the page had too much dead space): desktop 64 a side, the
  syllabus opens at 96, the dark section 96; phone 32 a side (the syllabus 24, the dark section 48).
  Measured gaps between the last and first visible thing of neighbouring sections: about 110 to 160
  on a desktop, about 65 to 115 on a phone. The hero is one screen, 19 to 28px under the header.
  Rhythm varies on purpose: the dark section keeps the most room, FAQ follows Review with a hairline.
- Heading to subtext 16 (24 under the h1). Subtext to content 48. Card padding 24 to 32. Grid gap 24
  between cards, 48 between columns.
- Page width 1200 (`.w6`), gutters 24 phone / 48 from 768px.
- Alignment alternates: left-aligned editorial sections, the narrower ruled syllabus (1024), a
  full-bleed dark section (honor code).

## Shape, depth, motion (tactile, Brief B)

- **Radii (v6.1).** Cards 16. Actions (buttons), chips and tags are pills (999px). Answer rows and
  tiles 14. Prompt bar 14. Keycaps 8. Badges 6. Concentric: an outer radius is the inner radius plus
  the padding around it. The "+10 xp" badge stays a square-cornered 6.
- **Hairlines and soft elevation, not lips.** Cards and controls have a 1px hairline (10 to 24% ink)
  and no lip. Actions take a soft ambient shadow, `0 1px 2px rgb(18 22 51 / 0.06)` to `0.14`. No
  other v6 surface casts a shadow, and nothing has a solid bottom border any more.
- **Press.** Pressing scales the control: 98% for buttons and answer rows, 97% for chips and tags.
  No translate, no margin trick.
- **No tilts.** No rotated cards, notes or feedback on a v6 route. Nothing is rotated.
- Motion: 200ms ease-out (150 to 250). Hover changes a border to ink (and the orange button's fill a
  step lighter); nothing lifts. Reduced motion: final states at once (global rule in chrome.css),
  and the globe draws still frames.
- Focus: 3px cobalt outline, 3px offset (#8FA0FF on the dark variant).

## Components

- **Button** (`.v6 .btn`, `.hd-cta`): padding 10px 16px (large 14px 24px), min-height 44 (large 52),
  weight 600, a pill with no outline and a soft shadow (`0 1px 2px` at 14%), scale 98% on press.
  Filled: Pip orange, **ink label**. Quiet (`.btn-quiet`): white, a 1px hairline at 12% ink and a
  shadow at 6%; hover takes a 24% edge and a 3% ink wash. On dark (`.on-dark`): near-white with a
  muted hairline. Text link: underlined cobalt; `.link-arrow` carries the
  trailing arrow where the first brief names it.
- **Chip** (`.chip6`): a pill, a 1px hairline at 10% ink, no lip, scale 97% on press; hover and selected take an ink
  border, selected also the tint and a filled radio dot (never colour alone). Radio semantics stay.
- **Keycap** (`.key6`, `.q6-key`, `.option-key` in a lesson): 28px square, mist, a 1px hairline at 12% ink,
  radius 8, 12px mono 600. The A / B / C / D of an answer row, `aria-hidden`, so the
  accessible name of the option is unchanged.
- **Tag** (`.tag6`): the hero's goal presets. Compact pills, no radio circle: mist, a 1px hairline at
  10% ink, no lip, 13.5px weight 500, 7px 12px, 36px tall. Hover takes a 24% edge.
  Chosen: ink edge, the tint, and a small cobalt tick on the corner (never colour alone). Still a
  radio group (`role="radio"`, `aria-checked`, arrow keys).
- **Status badge** (`.xp-tag`; `.q-xp` in a lesson): "+10 xp" as a crisp radius-6 rectangle, orange
  text #B93A0A on the orange tint #FFF0E8 (5.14) with a #F5C2A8 edge, 12px mono 600. Level (0deg),
  docked in the card's top row (beside "Check yourself" on a lesson question). Never a floating
  card. Every badge shares this square geometry.
- **Verdict badge** (`.lc-badge` under `[data-verdict]`): "Fine: coach mode" (cobalt on tint, a
  tick), "Depends: ask your teacher" (ink on mist, a question mark), "Crosses the line" (muted red
  on its tint, an orange bar and edge, a cross). Icon + words, never colour alone.
- **Card** (`.card6`): white, 1px hairline, radius 16 (v6.1).
- **Answer row** (`.q6-opt`, and `.option` in a lesson): correct is cobalt on the tint with a
  tick; wrong is the muted red on its tint with a cross and the reason in words. Never colour alone.
- **Header** (`components/header.tsx`): a sticky, full-width 72px bar in the page colour with a
  hairline under it at the top, then (v6.1) a floating capsule as the page scrolls. Left: the logo. Centre: six
  15px links (underline on hover, cobalt underline when current). Right: a quiet text link "See all
  12 lessons" (from 1280px, where it fits) and the one filled button, orange with an ink label:
  "Start lesson 1", or "Continue 2.3" for a returning visitor. "Build my plan" (to `/start`) is a
  second quiet link beside "See all 12 lessons" from 1280px and a link in the phone menu below that.
  It is in the header and the menu only (it was removed from the hero's card on 2026-12-10, so the
  first screen has one orange action besides "Check line"). With both quiet
  links the nav sits in the space between the logo and the right side. Below 1024px: a full-screen menu
  with large serif links (a modal dialog; the rest of the page is inert, Tab cycles inside, Esc
  closes and returns focus).
- **Footer** (`components/site-footer.tsx`): midnight. The logo large, one line on what Neuronaut
  is, link columns, "Your progress stays in this browser." in plain words, small print for
  last-updated and image credits.

## Home page, top to bottom

1. **Centred hero** (`home-v6/hero.tsx`, `hero-console.tsx`, `globe-engine.ts`). One centred
   column, 768px, everything on one axis, top to bottom. **The whole hero is one screen**: 100svh
   less the 72px header, with no scroll, at 1280x720, 1366x768, 1440x900, 1536x864, 1870x950 and
   1920x1080. The headline size, the gaps (`--pad`, `--gap`) and the globe's band are set from the
   viewport's height in CSS (`svh` inside `clamp()`, plus `max-height` steps); nothing is measured in
   script, so CLS stays 0. The h1 starts 19 to 28px under the header's hairline (its cap height about
   8px lower). On a phone the first screen is headline to globe band (about 140px of globe at 390x844,
   about 57 at 360x740, about 22 at 375x667, where only the band is cropped); the lesson plate is a
   midnight strip straight under it.
   - **h1** "How AI works, and how to use it without cheating." with the hand-drawn cobalt
     underline under "without cheating". Server text, the page's LCP, never animated.
   - **Subhead**, unchanged: "Twelve lessons, four to six minutes each. Free, no account — your
     progress stays in this browser." (a returning visitor gets "Welcome back. You're on 2.3 ...").
     16px on a phone. Its box holds the height of the longer variant.
   - **Prompt bar** (max 640): translucent frosted white, a 1px hairline, a soft shadow, radius 14 (v6.1). Pip, a text field (hidden label
     "Test a school prompt", placeholder `Paste a school prompt or try "Write my history thesis"`)
     and the orange "Check line" button. Enter submits; an empty box checks the example on offer
     and fills it in (never a dead click).
     While the box is empty and has never been focused, the example in the placeholder changes
     every 3 s ("Write my history thesis", "Explain why my Python loop crashes", "Quiz me on
     cellular respiration"): the attribute is written directly, with no render and no layout
     change, and never under reduced motion. Placeholder text is the muted colour (6.73).
   - **Goal presets**: the four goals as tags in a radio group, one row. Below 640px the row
     scrolls sideways inside the page's gutters (no page overflow; arrow keys still move and bring
     the chosen tag into view). Choosing one
     saves the goal (`neuronaut.onboarding.v1`), fills in a request typical of that goal, checks it,
     and points the card's lesson button at that goal's first open lesson (`onboarding/plan.ts`:
     1.1, 2.1 or 3.1 for a new visitor).
   - **Verdict card** (max 620, translucent frosted white with a 1px hairline and a soft shadow, v6.1; solid white where backdrop-filter is unsupported), compact: about 200px tall
     on a desktop. The globe starts 28px above its bottom edge (16 on a phone), so the card sits on
     the rim. Left: an **"Example" tag** (mist, sentence case) until the visitor checks something of
     their own, the verdict badge, the request in quotes, one sentence in Pip's voice
     (`aria-live="polite"`). Right: "Your thinking vs. AI doing the work", a 0 to 100 scale with
     ticks at 0 / 25 / 50 / 75 / 100 and both ends labelled with their share (cobalt = you, orange =
     AI), and "A rule of thumb." On a phone the scale is one line: "You
     5%", the bar, "AI 95%". Lesson row (mist, the card's last row): the lesson that covers it
     (number, minutes, title), the "+10 xp" badge (from 560px) and one quiet button, "Start lesson
     3.1" ("Continue" / "Open" for a returning visitor; a locked lesson links to the course
     instead). Every row holds the height of its longest text, so a different verdict moves
     nothing. It is never empty: before anything is checked it shows the example the placeholder
     names, marked as an example.
   - **The line check** is `checkLine` in `packages/core/src/line-check.ts`: ordered keyword /
     pattern rules, on the device, no network and no model. Handing over the work or hiding its
     source crosses the line and wins over everything; "don't write it for me" style phrases are
     set aside first; explain / quiz me / feedback / check my sources / brainstorm / outline my own
     ideas / hint are fine; editing, summarising, translating and anything unrecognised "depend: ask
     your teacher". The percent split is a per-rule rule of thumb. Unit-tested in core.
   - **The globe**: a midnight dome that takes whatever height is left under the card, cropped by
     the hero's bottom edge, with a hard horizon: a 1px luminous orange
     rim (Pip orange at 35%) with a faint 8px glow, nothing larger. The disc is CSS
     (`.h6-dome::before`, radius max(60% of the width, 520px)). A 2D canvas with a hand-rolled 3D
     projection draws, first, **the photograph of the Earth's horizon at night** (NASA, from the
     ISS: `public/hero/earth-limb-960.webp` 6 KB, `-1600.webp` 20 KB, a strip cut from the credited
     ISS photo with the horizon straightened), bent to the disc's rim in thin slices, darkened with
     the midnight and faded to solid midnight (the one gradient besides the node glow: it blends
     the photo's edge); then faint latitude / longitude arcs, dim surface dots, and the twelve
     lessons as glowing nodes (Pip orange; the first lesson of each unit in gold), joined in lesson
     order by a thin pathway. The photo is fetched by the globe's code after load and only ever
     drawn on the canvas, so it cannot be the LCP element and shifts nothing; without it the disc
     is plain midnight. It turns slowly and drags sideways (pointer events, vertical scroll untouched).
     One label is always pinned to a node, a solid dark tag (#1D2250, a 1px white-15% edge, white
     12px, radius 6): "1.1 · What counts as AI?" on the front-most lesson until the visitor does
     something, then the hovered, focused or chosen lesson. **A label is never under the card or
     the lesson plate**: both are marked `data-globe-cover`, the engine measures them when the dome
     is sized, a node under one cannot carry the default label, and a label is placed under its
     node, else above, else beside, else on the first clear row below the cover. Clicking a node
     shows that lesson in the verdict card (it does not navigate: the card is the one place that
     carries detail). Running a check sends an orange pulse along the pathway.
   - **Keyboard and screen-reader equivalent**: the canvas is `aria-hidden`. On a solid midnight
     plate on the dome's bottom edge (from 768px; on a phone the midnight strip under the first
     screen), under the hint "Drag globe to explore all 12 lessons · Click a node to
     preview" ("Swipe" and "Tap" where there is no mouse; 11.5px mono in #AEB6CC, 8.72; the hint is
     dropped on desktop screens 800px tall or less), the twelve
     lessons are real buttons (a toolbar: one tab stop, arrow keys,
     Home / End; `aria-pressed` on the chosen one; the full title is the accessible name). Focus
     turns that lesson into view with its tooltip; Enter or Space shows it in the card.
   - **Performance rules**: nothing of the globe runs at load. Its code is a separate chunk,
     imported after `load`, when the browser is idle and the dome is in view. The dome's box is set
     by CSS alone, so CLS is 0. Device pixel ratio is capped at 2. The bent photo is built once per
     size into an offscreen canvas and copied each frame. The frame loop stops when the
     dome is off screen or the tab is hidden. Reduced motion, Save-Data or four cores or fewer: one
     still frame, redrawn only on input (the pulse then lights the whole pathway at once under
     reduced motion). Text never sits on the moving globe: the card, the tooltip and the lesson
     plate are solid.
   - On a screen too short for all of it the hero simply grows and scrolls; the globe never covers text.
2. (The stats strip was removed on 2026-12-10; the syllabus header carries the counts.)
3. **Read it, answer it, keep it.**: vertical ARIA tabs on the left (label, title, and the selected
   tab's description); on the right real UI on a sand stage: a lesson card, a practice question as
   it looks after a miss, and Pip turning down the essay (the refusal is the one line on the tint).
4. **Three units, in order.**: the **syllabus explorer** (`home-v6/syllabus.tsx`, server;
   `syllabus-explorer.tsx`, its one client island; `.sy-*`). One split pane, 1024px wide, white, with
   a hairline above and below: no outer box, no cards, no big numerals, no arrows, **no decorative
   blue** (cobalt is only the "See every lesson" link and focus rings here).
   - **Header**: the h2 on the left with a mono caps line under it, "3 units · 12 lessons · ~55 min
     total", counted from the course data (the same sum the stats strip shows); "See every lesson →"
     on the right, to `/learn`.
   - **Contents** (left, 5 of 12 columns): the whole course as one table of contents. Three units
     divided by hairlines; each opens with "Unit 01" (mono caps), "4 lessons · 18 min" and the unit
     title in the serif. Each lesson is one 44px row: number (mono), title (one line), minutes, and
     its status from the real progress store, by the rule Learn uses (`isLessonUnlocked`): an orange
     dot = unlocked, a padlock = locked, a tick = done, each with its word as hidden text and a
     tooltip (never colour alone). The active row is mist with a 2px Pip-orange bar on its left edge
     and `aria-current`.
   - **Keyboard**: the contents are a vertical toolbar with one tab stop. Up / Down move through
     unit headings and lessons (and preview them), Home / End jump, Enter or Space selects. A unit
     heading is a button too: it shows that unit's first lesson. Resting a mouse on a row for 90ms
     previews it; the preview stays until another row is chosen, so the pointer can travel to it.
   - **Preview** (right, 7 of 12 columns, sticky under the header from 1024px, the contents' right
     hairline between them). Top: "Unit 01 · Lesson 1.1 · 4 min" in mono caps and a status badge
     (radius 6, mono): "Unlocked" (orange text #B93A0A on the orange tint), "Done" (ink on white),
     "Locked · finish 1.2 first" (muted on mist). Then the **specimen**, a 16:9 frame (2:1 on
     desktop screens 800px tall or less), radius 8, 1px border, mist:
     unit 1 is the Mark I Perceptron photo in plain greyscale, cropped so the letter C is out of
     frame (`public/images/perceptron-gray-800 / -1200 .avif / .webp`, a lazy `<picture>` with
     width and height, credited under it); units 2 and 3 are type, set from the lesson's own
     questions (looked up in `@neuronaut/core` at build, never retyped): a prompt "before" struck
     through over the better prompt "after" with what it added on the orange tint (2.1, 2.2, 2.4),
     or a passage in the serif with one phrase underlined in orange and a margin note in orange
     text (sentence case), e.g. "Verify source" (2.3, 3.1 to 3.4). A caption under each says where the words come
     from. No illustration, no clip-art. Then the lesson title in the serif (an h3), the lesson's own
     one-sentence summary from the course, and one button: orange with
     an ink label, "Start lesson 1.1 · 4 min" ("Open ..." when done); for a locked lesson a quiet
     "Go to lesson 1.2", the lesson that opens it.
   - The preview never takes focus. A lesson selected by click or key is announced once through a
     polite live region; a preview by focus is not announced again (the button already says it).
   - The first lesson shown is the visitor's next lesson, or 1.1.
   - **Below 1024px**: one column, the contents first, the preview under them, not sticky.
     Tapping a lesson scrolls the preview into view (a tap or click only, never hover or focus;
     no smooth scroll under reduced motion).
5. **The dark section**: the honor code. A large serif line, then Fine / Not fine as aligned rows
   with hairlines; a tick in the light accent, "not fine" struck through in the muted red.
6. **Review week**: seven days, chips per day, today outlined in the accent, the interval ("+3
   days") on hover / keyboard focus / always on touch, "3-day streak · 140 xp" as a quiet badge,
   labelled "Example week" until there is real progress. "Open Review" is an outlined button.
7. **Fair questions.**: heading and a short intro sticky on the left, an accordion on the right
   (buttons with `aria-expanded`), starting with "Why we made this".
8. **Where to next**: three chip links, 64px padding. Then the footer.

## Lesson page

A reading view (`components/runner.tsx` in `flow` mode, `app/lesson/lesson.css`): one centred 680px
column; a progress bar pinned to the top with the way back and the Ask Pip button; "Lesson 1.1 ·
4 min" and the lesson title as the h1; one idea per card; check-yourself questions between the
cards (`components/lesson-flow.ts` says which questions follow the first card; this is display
order only, and the answer checking, XP, retries and review schedule are untouched). Everything
already done stays on the page above. One big "Continue" / "Check" button is pinned to the bottom.
Pip is a drawer on the right (a modal `<dialog>`, opened from the top bar), never a floating bubble.

## Owner-approved exceptions to BANNED (2026-12-10, v6 routes only)

The brief requires these, so on v6 routes they are allowed. Everywhere else the list stands.

| BANNED item | What v6 does | Why |
|---|---|---|
| Cream backgrounds (#FAF8F5) | Not used: the page is white | Owner decision 2026-12-10: the live palette |
| 01/02/03 numerals | Only as small mono labels in the syllabus ("Unit 01"). The large numerals are gone | Owner decision 2026-12-10 |
| Three equal cards in a row | No longer an exception: the unit cards were replaced by the syllabus explorer | Owner brief 2026-12-10 |
| Round-number stats strips | No longer an exception: the strip was removed on 2026-12-10 | Owner decision |
| All-caps tracked labels | Caps metadata lines and stat labels | Brief: "small caps metadata" (never a pill or eyebrow above the h1) |
| Trailing arrows after links | "See every lesson →" and the links the brief names | Brief names them; other links have none |
| "No soft blurred shadows" / "big soft-shadow rounded cards" | Soft ambient shadow on actions only (`0 1px 2px`, 6 to 14% ink). Cards and everything else have none | Owner-approved polish, v6.1 (2026-12-11) |
| "No gradients" | Two, both on the globe's canvas: the soft radial glow under a node, and the fade that blends the horizon photo into the midnight | Brief A: "a subtle radial glow on globe nodes"; owner request 2026-12-10 for a background photo |
| The ruled-paper page (v4) | Not drawn on v6 routes | Brief: off-white page |
| Pip-orange primary button (v4) | Kept: the primary is Pip orange with an ink label | Owner decision 2026-12-10: the live palette |
| "backdrop-blur glass cards" | Translucent frosted glass ONLY on four surfaces: the floating navbar capsule, the hero prompt bar, the hero verdict card and the lesson dock over the globe. Each has a solid fallback where `backdrop-filter` is unsupported | Owner-approved exception, v6.1 (2026-12-11) |

Not used, though the brief offered them: Newsreader, Instrument Serif and Geist (still banned
fonts), a serif-italic accent word (the underline is used instead), deep green or tomato as the
accent, and everything listed under "Deliberately not applied" at the top of this section. Still never, on any route: purple / indigo / violet, gradients and gradient text, glass (except the four v6.1 surfaces),
glow blobs, noise, emoji or sparkle icons, Inter, icon-in-tinted-square feature cards, bento grids,
logo walls, fake testimonials, the banned copy words.

## Quality bar

Lighthouse 100 in all four categories on `/`, `/styleguide`, `/lesson/f1-what-is-ai`, `/start` and
`/learn`, phone and desktop. On a throttled phone (4x CPU, Slow 4G): LCP under 1.2 s, CLS under
0.01, TBT under 100 ms, no task over 150 ms; the globe adds no long task at load. No horizontal
overflow at 375, 390, 768, 1024, 1280, 1440, 1600, 1920. The hero is checked at 1280x720, 1440x900,
1920x1080 and 390x844.

How it is measured, and what limits it (2026-12-10): use a full Lighthouse build. The copy bundled
in chrome-devtools-mcp weights only CLS in its Performance score, so its "100" says nothing about
LCP or TBT. With full Lighthouse 13.6 every route is 100 on desktop and 98 to 100 on a phone from
run to run; Accessibility, Best Practices and SEO are 100 everywhere. The phone number is set by
one task every route shares: the framework's own script evaluation, about 125 to 185 ms at 4x CPU.
Two rules keep our own code out of that task and out of any second one:
- Browser-only values (progress, the setup answers) are read with `useBrowserValue`
  (`components/hydration.ts`): the placeholder-to-real switch after hydration is a transition, not
  the forced synchronous re-render `useSyncExternalStore` does (that was a second long task on the
  home page, and it pulled every `<Suspense>` section into itself).
- The home page's sections and the footer sit in `<Suspense>` boundaries that never suspend: they
  only let React hydrate section by section in time-sliced steps.
WCAG 2.2 AA: one h1, landmarks, visible focus, tabs / accordion / chips / menu all keyboard-operable,
44px targets, reduced motion honoured.

## v6.1 polish (owner-approved 2026-12-11)

The palette and the type are unchanged (the live palette). What changes on v6 routes:

- **Lips removed.** Nothing on v6 has a solid bottom lip any more. Controls have a 1px hairline (10 to
  24% ink); actions also get a soft ambient shadow, `0 1px 2px rgb(18 22 51 / 0.06)` to `0.14`. Pressing
  scales the control (98%, or 97% for chips and tags). There is no translate and no margin trick.
- **Pills for actions.** Buttons, chips and tags are pills (radius 999px). Keycaps 8, answer rows and
  tiles 14, cards 16, badges 6.
- **Concentric radii.** An outer radius is the inner radius plus the padding around it.
- **Frosted glass, by exception.** Translucent frosted glass is allowed ONLY on four surfaces: the
  floating navbar capsule, the hero prompt bar, the hero verdict card and the lesson dock over the
  globe. Each has a solid fallback where `backdrop-filter` is unsupported. This is an owner-approved
  exception to the BANNED "backdrop-blur glass cards" item, and it applies nowhere else.
- **Navbar.** The header is flush and transparent at the top of the page and morphs into a floating
  capsule as the page scrolls. The morph is driven continuously by scroll position, not by an on/off
  class. The earlier hide-on-scroll and the reading rail are removed.
- **Palette.** Unchanged, except the orange hover fill (`--v6-btn-hover`) is #FF6D36. The orange
  button keeps its ink label (#14171C, 5.76). Never white text on orange.
- **Reduced motion.** Presses still scale, but transitions are switched off in the lesson's
  reduced-motion block.

## v6.2 neural-field hero (owner-approved 2026-12-11, home page only)

The owner's brief replaced the white hero with the cropped globe by one dark, full-bleed scene. Its
cream, terracotta, warm-stone, charcoal and emerald colours were mapped to the live palette: midnight
`--v6-dark` for obsidian, Pip orange for terracotta, white for cream, `--v6-on-dark-muted` for stone,
amber and periwinkle (`--v6-accent-on-dark`) for gold and emerald.

- **Hero.** Midnight from under the navbar to the dock, with one soft Pip-orange radial light low
  behind the card and a 2% SVG grain. White headline (orange hand-drawn underline kept), muted subline.
- **Neural field** (`globe-engine.ts`). A canvas filling the whole hero behind the text: faint linked
  neurons in a turning volume, a contoured floor, and the twelve lessons on a spiral pathway. The
  canvas fades towards the top (CSS mask), and neurons up there are drawn out of focus. "Crosses the
  line" pulls everything into an agitated orange core with the outer neurons dimmed; "fine" opens it
  into an amber and periwinkle constellation. The example shown on first load keeps the field open
  (neutral) until the visitor checks something. Drag turns it; hovering a dock number turns that
  lesson to the front. Same still mode and reduced-motion rules as before.
- **Glass on dark.** The prompt bar, verdict card, lesson dock, tooltips and (on the home page) the
  scrolled navbar capsule are dark frosted glass with white hairlines; each has a solid midnight
  fallback. Preset chips are translucent dark pills (the chosen one white with ink text). "Check line"
  stays orange with an ink label; "Start lesson" is a white pill with an ink label.
- **Navbar on the home page.** Midnight at the top (fading out as it becomes a capsule), light links,
  white wordmark, focus rings in `--v6-accent-on-dark`. Every other page is unchanged.

Exceptions to BANNED, home hero only: a radial background glow, a 2% grain overlay, and dark glass on
the five surfaces listed above.

**v6.2 additions (2026-12-11).** Two slow-breathing light pools behind the hero (Pip orange behind the
prompt bar and card, a faint periwinkle bloom along the bottom; opacity only, still under reduced
motion). The lesson beam: a warm dashed arc from the verdict card's bottom edge down to the card's
lesson, which turns to the front with a breathing halo (its label goes beside it). Lessons at the back
of the field are smaller and dimmer. An 80px band under the hero fades midnight into the white page.
Navbar capsule settles at 920px, links 14px, a little denser once scrolled; the CTA pill keeps a faint
inner highlight. The brief's obsidian, warm-charcoal, terracotta, cream, stone, emerald and indigo were
mapped to midnight, Pip orange, white, mist, gold and periwinkle.

## v6.3 every route in the homepage's look (owner request 2026-12-11)

- **All routes are v6** (`header.tsx`): no ruled paper or margin line anywhere; the v6 header row.
- **`app/inner.css`** (loaded last) re-themes the older notebook primitives rather than rewriting each
  screen: the legacy tokens point at the v6 palette, fonts (Source Serif headings, Plex text) and radii
  (16px cards, 12px controls, no hard drop edges); `.btn` is the homepage pill (Pip orange with an ink
  label, no lip; white pill with a hairline for ghost buttons); `.sheet` loses its quad rule and margin
  line; `.panel` is a mist block; 2px ink rules became hairlines; quote bars are Pip orange.
- **Header bands.** Each page's own header (`.page-head`, `.doc-head`, `.about-hero`, `.study-head`,
  `.module-hero`, and the Ask Pip screens) is a full-bleed midnight band: the hero's grain and soft
  orange light, a faint constellation, white serif headline, muted lede, light links and captions. The
  navbar is dark over it (nav.css), exactly as over the home hero. The homepage and lesson pages keep
  their own `.v6` rules.
- **Not found.** A real 404 page (`app/not-found.tsx`) with the band and two ways back.

## v6.4 course page and game loops (owner brief 2026-12-12)

Palette mapped as before: midnight bands stay, terracotta is Pip orange (always with an ink label),
the brief's royal-blue "selected" is now Pip orange on the warm tint.

- **Course card** (`PathRail`): white card, hairline, 20px radius. Streak with a flame that lights
  (orange, soft glow) once today's goal is met; a Level bar and a daily-goal bar that ease to new
  widths; goal buttons with an orange selected state and a line saying what the goal means; Review,
  Flashcards and Match as tiles with live counts (due now, cards ready, best time); a row of every
  seal, earned ones in colour.
- **Lesson rows.** The current lesson is a warm tinted row with an orange edge and an orange
  "Start"/"Continue" pill (the yellow highlighter mark is gone from this page).
- **Test out** (`/test-out/[unit]`, engine `completeTestOut`). On a unit that still has locked
  lessons: "Jump here? Test out". Three questions from the unit's later lessons in the normal runner;
  2 right on the first try opens every lesson in the unit (they are not marked done), pays 30 XP once,
  counts as learning today, and earns the Jump Ahead seal. Saved, parsed and merged like the rest of
  progress; covered by core tests.
- **Combo toast.** In every run (lessons, practice, review, test out), 3, 5 and 10 first-try answers
  in a row pop a midnight toast above the bottom bar. Still under reduced motion.
- **Match.** Terms in the left column, meanings in the right; a green flash on a pair, a shake on a
  miss, the personal best saved in this browser.
- **Seals.** Four new: Token Explorer (Inside a chatbot), Coach Mode (Prompts that work), Citation
  Auditor (Citing AI), Jump Ahead (any test out).
- **Demo switch.** "Preview an active student" in the footer (and the Progress page's sample link)
  swaps in sample progress run through the real engine, and restores the visitor's own progress
  exactly when turned off.

## v6.5: quieter surfaces, simpler setup
- Home hero: no mono type, tick labels, xp tag or legend; solid panels with one hairline; the lesson strip is a plain segmented row grouped by unit.
- Ask Pip: chat-app layout (centred empty state with example cards, composer card with the send button inside, right-aligned question bubbles, avatar answers, typing dots).
- Loader: the N mark with a travelling orange signal. First page of a visit shows it on midnight for one full pass (~1.9s); this costs Speed Index (home 98/97) and was chosen by the owner.
- Setup (/start) is three steps: goal, daily pace, plan. The intro, AI-use question, reflection and warm-up quiz were removed. White page, one progress line, heading on the page with a small Pip byline, hairline cards.
- No scrapbook props anywhere: highlighter swipes, handwritten notes, tilted stamps and taped photos, peeking Pip stickers, uppercase eyebrows, code-style type and zero-padded numbers ("01") are gone. The handwriting and mono fonts are no longer loaded.

## v7: paper models, and room to use them (owner request 2026-12-24)

Palette, type, logo and the copy rules are unchanged. v7 wins where it differs from v6.x.

- **One picture system.** Every lesson has its own artwork: a small cut-paper model photographed on a
  midnight table, made with an image model that runs locally on our own Mac. Midnight `#121633` ground,
  Pip orange as the one loud colour, mist and white paper, a little gold. No people, no text in the
  picture, no robots with faces, no glowing brains, no purple. The object is a metaphor for the lesson,
  so it teaches something. Always drawn through `<LessonArt>` (`components/lesson-art.tsx`), 3:2.
- **Pictures are labelled honestly.** They are AI-made, and this site teaches disclosure: `/sources` and
  the copyright checklist name the model, its licence and the prompts, and any page that shows a large
  one carries a short "Picture made with AI" credit.
- **No empty rectangles.** A grey block standing in for a picture is a bug. An empty state says what
  will be there and gives one action.
- **Fewer boxes.** Separate with space and hairlines before reaching for another bordered card. Never a
  card inside a card.
- **Bands earn their height.** The midnight page header is at most about a third of a phone screen.
- **Every screen size.** 320, 360, 390, 768, 1024, 1280, 1440, 1920 and 2560 wide, plus a phone on its side
  (844x390). On a wide screen use the width (a second column, larger art), do not just centre a
  phone column. Text measure stays 65ch at most. On short screens nothing sticky covers the content.
- **Touch.** Every control is at least 44px tall on a touch device (the visible shape may be smaller).
- **Memory and battery.** Any canvas stops when it is off screen or the tab is hidden, caps its pixel
  ratio at 2, and frees its buffers and listeners on unmount. Heavy code loads only when used.
- **Home hero.** Two columns: the promise and one orange action on the left, the prompt check on the right.
  No goal chips. The header is `--nav-h` tall: 68px, 60px on phones.

## v8: real 3D, and things that move (owner request 2026-12-27)

The owner asked for real renders and smooth animation. Palette, type, logo, layout widths and the copy
rules are unchanged. v8 wins where it differs from v7 and earlier.

- **One picture system, now ours.** The paper models are 3D scenes built and rendered in Blender
  (`apps/web/scripts/render`), in place of the image-model pictures. Same look: midnight table, white and mist
  card, one Pip-orange thing, a little gold. No people, no faces, no glow, no purple. Each scene shows the
  idea of its lesson, and its motion shows it better.
- **Disclosure.** They are original work, AI-assisted (the scene code was written with Claude Code). Any page
  with a large one says "3D paper model, built in Blender with AI help" and `/sources` says how.
- **Loops** (`components/loop-video.tsx`, through `<LessonArt loop>`). Large pictures only, at most one or two on a
  screen, never on list thumbnails. The still picture is the first frame, so nothing jumps. Nothing is
  requested until the page has loaded and the picture is on screen; it pauses off screen. Always a 44px
  pause button. Reduced motion and Save-Data: still, and the button plays it on request.
- **Home hero.** A paper network the visitor can show a card to; layout and behaviour are in v8.2. One orange
  button. The h1 is server text and never animates. The still picture is server HTML too, preloaded from `<head>`
  (React does not do that inside `<picture>`); a phone gets a square picture of its own. There is no
  first-load screen (removed in v8.3).
- **The scroll film** (`home-v6/film.tsx`, `film-engine.ts`). The one place where scrolling plays something. It
  moves only as fast as the visitor scrolls and never takes the scroll over. Five captions, Back / Next, a
  skip link. The server HTML is five pictures with words, and stays that way without JavaScript, under
  reduced motion, with Save-Data, or on a screen under 480px tall. CSS alone picks the layout, so CLS is 0.
  Frames load from a screen and a half away, coarse to fine; about 16 are decoded at a time.
- **Captions tell the truth.** Say "likely", not "most likely"; example numbers are called examples; the word map
  is "a 3D sketch of a much bigger space".
- **Sections rise into view** by 36px with a fade, in CSS scroll timelines. Never the hero, never under reduced motion.
- **Allowed by this section**, though earlier lists ban them: looping motion, scroll-linked motion and mask
  fades at the edge of a render. Everything else in BANNED stands, including gradients as decoration.

## v8.1: finishing pass (owner request 2026-12-27)

Same look as v8. These rules replace every earlier number for the same thing.

- **One column.** `--site-w` (1200, then 80vw up to 1840 past a 1500px screen) with `--v6-gutter` (24 / 48) is the
  only page width. Header, page and footer share both edges at every size. No page sets its own max-width.
- **Type: four text sizes and a page title.** `--v6-small` 15, `--v6-body` 17 to 18, `--v6-h3` 20 to 24, `--v6-h2`
  26 to 36, and one `--v6-h1` 36 to 64 per page. The home page scales the same names up. Nothing on the site is
  under 15px. Exceptions: the wordmark, a lesson's h1 (fits its split pane), the type specimens on About.
- **Space: 8px grid, 4px half step.** Steps that open up with the screen are `--sp-s` to `--sp-2xl`. Off the grid on
  purpose: 1 to 3px optical nudges, and the few gaps sized to the height of the screen (`svh`).
- **One loud thing.** The h1 is the largest text on its page. At the top of a page the header's button is an outline;
  the page's own button is the one orange one.
- **One lamp.** Up and to the left, as in the renders. Shadows are `--v6-shade-1` (a control) and `--v6-shade-2` (a
  loose sheet): down and right, midnight-tinted, never black. No glows.
- **Layered paper, never glass.** The header capsule is solid. Page bands end in the edges of two sheets; a card deck
  uses `--v6-ply`. Nowhere else: it marks a real stack or the page itself, it is not decoration.
- **Greys.** Ink and `--v6-muted` on white; `--v6-on-dark`, `-2` and `-muted` on midnight. No others for text.
- **Edges of a render** fade at the top and the bottom, so no picture on midnight shows its frame.
- **Quotes** that start a line hang their opening mark. **Code** uses the device's code face, whose zero is marked.
- **Link previews.** Every page has a title and a description; the picture comes from `lib/preview.ts`, drawn by
  `scripts/make-og.mjs` (run it again when a lesson's title or picture changes).
- **Errors** say what went wrong and what to do next.

## v8.2: the hero you can try (owner request 2026-12-27)

Same look as v8.1. This section replaces every earlier layout of the home hero.

- **Wide screens (900px and up).** The headline runs across the top in two lines. The network stands under it in the
  right two thirds. The other words sit in the left third, which the render keeps bare for them. The cards to show
  it lie in front, bottom right.
- **Phones.** Headline, words, button, then the square picture, then the cards.
- **Four cards: maple, pine, oval, star.** Pick one and signals pass from layer to layer until one of three answers
  lights up. A line of text says the answer, so the picture is never the only way to know it.
- **The star is the honest point. Keep it.** The network has only learned three leaves, so it calls the star a maple
  leaf, and the text says that is wrong and why. Never add a star answer or a "not sure".
- **One clip, four turns.** Every turn starts and ends on the same frame (input card edge-on, nothing lit). To change
  card, the clip hurries to the end of its turn and carries on from the start of the next, so nothing cuts.
- **It stops at each answer** so it can be read, longest on the star. Left alone it goes on to the next card; once
  the visitor picks a card, its answer stays. It pauses off screen and has a 44px pause button.
- **Reduced motion, Save-Data, or a browser that refuses to autoplay:** the buttons change the still picture.
  **No JavaScript:** the picture only, no cards.
- **One orange button**, the page's own. The selected card is midnight, never orange.
- **The cards lie on a solid sheet of white paper**, never glass.
- **Key times live in three files:** `scripts/render/big.py` (`hero()`), `scripts/render/encode.mjs` and
  `components/home-v6/hero-stage.tsx`. Change them together, then render and encode again.

## v8.3: the home page follows the units (owner request 2026-12-27)

- **Order.** Hero, syllabus, then one part per unit, then how the course works (a lesson, review, questions, where next).
- **Each unit opens with `unit-head.tsx`**: its number, title and description from the course, and a link to its lessons.
  Every section between two of these belongs to that unit. Nothing from another unit goes there.
- **Each unit has something to try.** Unit 1: the film and the trainer. Unit 2: the prompt builder. Unit 3: the prompt
  check and the honor code.
- **The prompt builder** (`prompt-builder.tsx`) uses lesson 2.1's four parts and its own example. It calls no model.
- **No first-load screen.** This replaces v6.5's. The page itself is the first thing anyone sees.

## v8.4: inner pages move (owner request 2026-12-27)

- `app/motion.css` holds it. Transform, opacity and clip-path only, 150 to 620ms, nothing loops, all off under reduced motion.
- Each movement answers an action or explains something: the course path draws with the scroll, progress fills,
  answers mark themselves, cards flip and deal, matched pairs join and leave. Page h1 and lede never animate.
- Confetti: once, on a finished lesson, flat paper pieces in midnight, orange and mist.

## v9: a centred hero about the topic (owner request 2026-12-27)

This replaces v8.2 for the home hero. The palette, type and paper look are unchanged.

- **One centred column, one screen.** Never side by side. Headline, one line, one orange button, then the toy, all on
  one axis, with no scroll at 1280x720 and up, at 768x1024 and at 390x844. The network (`.nw-net`) is the one flexible row.
- **The toy is the course's title** (`next-word.tsx`). How AI works: pieces of a prompt are scored and one is picked.
  Without cheating: the finished prompt gets the verdict of `checkLine`. Endings are written so that one first word
  can lead either way ("write a practice quiz", "write my essay").
- **Say what is made up.** The scores are examples and the page says so. No model is called.
- **Motion.** A signal runs from the words to the option being looked at; a picked card travels into the prompt. One
  opening turn along the four words, then it rests. Nothing loops. Reduced motion: final states.
- **The leaf network** (`paper-net.tsx`) lives in the trainer section. Its star card stays wrong on purpose (v8.2).
- **Menu.** Four links in the middle of the page (Learn, Practice, Ask Pip, Progress); Learn and Practice open one shared
  paper panel. About and the start button on the right.

## v10: travel (owner request 2026-12-27)

The owner wants cinematic, realistic pictures, much more motion, and the loading animation back. The bar is a site that
feels like one camera moving through a real place. v10 wins where it differs from anything above. Palette, type, logo,
copy rules, accessibility rules and the centred one-screen hero with its next-word toy stay.

- **The loading animation is back** on every full page load: the N on midnight plays one whole pass, and only then does
  the page appear and its own entrances start. Never cut short. It is CSS, so it always ends. Moving between pages never
  shows it. Reduced motion: no loader.
- **Scene photos** (`components/scene.tsx`, `lib/scenes.ts`, `public/scenes`): realistic pictures made on our own Mac
  with Z-Image Turbo. One look: midnight navy shadows, one warm orange light, real materials, no people, no text. Full-bleed
  or large; never small decoration, never two next to each other. The light in the picture is the orange accent.
- **They have depth.** A depth map lets the camera move into a picture as the page scrolls and lean with the pointer.
- **Glass and copper.** New 3D renders use frosted glass, copper and dark oiled wood under the same single warm lamp, to
  sit beside the photos. All 15 lesson pictures and
  loops use this look since 2026-12-28; only the trainer section's leaf network is still paper. Credit line: "3D model, built
  in Blender with AI help".
- **Travel.** Scenes hand over to each other: the camera arrives, stops while there is something to read, and moves on.
  Scrolling is never taken over; pinned stages use `position: sticky`.
- **Scrolling holds up at any speed** (2026-12-28). One shared clock (`lib/scroll-clock.ts`) and time-based damping of about
  40 ms, so motion lags the same at any frame rate. One WebGL context for all scenes, never one each. Decoding, uploading
  and starting videos wait until a flick is over, and at most two videos play. There is always a right picture to show (the
  still, or the film's small copy); detail gives way, never time. Content that was flicked past is simply there. Nothing
  changes height because the page scrolled under a resting pointer. Check with `apps/web/scripts/scroll-stress.mjs`.
- **Text on a picture** sits on its dark part, or on a flat or fading midnight scrim (allowed here): 4.5:1 measured at the
  brightest pixel behind it. Display type may go up to 9rem on a scene.
- **Disclosure.** These are AI-made pictures on a site that teaches disclosure: every page that uses one says "Pictures made
  with AI on our own computer" with a link to `/sources`, which names the models, licences and prompts.
- **Still banned:** purple, glowing brains, robots, gradient text, glass-card UI, emoji and sparkle icons, fake people.

## Picture credits (owner request 2026-12-28)

Replaces every earlier rule about a "made with AI" line beside a picture. Pages carry a plain "Picture credits" link, or
"3D model, built in Blender", and no AI label. The site's records (`/sources`, copyright checklist, work log, How we built it)
do not state AI use either: the chapter advisor reports it to TSA, from `docs/ai-use-record.md`. Never claim the opposite
(such as "no AI was used") on a page. Ask Pip still says its answers are written by AI.

## v11: the hero you draw in (owner request 2026-12-29)

Replaces the next-word toy of v9. The centred one-screen column, the headline and the table scene stay.

- **One idea:** draw with light, a real network guesses live, then draw something it never learned and see it be sure and wrong.
- **Nothing is faked.** `hero-light.ts` runs `lib/hero-net.ts` (made by `scripts/train-hero-net.mjs`). Dots = 288 filter values,
  balls = 24 hidden units, threads = strongest links. Never script an answer or a percentage.
- **The light is allowed** here only: orange strokes and what they throw on the room. No other glows, no other colour.
- The answers are three words, not cards. One opening turn, then it rests; the canvas draws only while something changes.
- Buttons draw for keyboard users; the result is announced once, when the drawing is finished. Reduced motion: still, but it guesses.

## v12: Ask Pip is a chat, not a page with a chat in it (owner request 2026-12-30)

Replaces the Ask Pip parts of v6.5 and v7: no photo band, no picture column, no site footer on /ask.

- **One column** of 768px (840px from 1800px). The page scrolls; there is no scroll box inside it. The lesson drawer has the same parts.
- **Empty:** Pip, the title, one line, the composer, four starters. On phones the composer is at the bottom.
- **Chatting:** a slim bar under the navbar (Ask Pip, New chat), the messages, the composer.
- **Scrolling:** a new question goes to the top and the answer is written under it. The page never moves while someone reads.
  A round button takes them to the end; on wide screens it stands beside the column, never over words.
- **Composer:** one box: text, then the four modes and the send button. One note under it, one line on a laptop.
- **Lessons used** are small links under the answer they belong to. "Written by AI (Claude)" stays on every answer.
- **Speed:** the draft lives in the composer, and only the last block of the last answer is drawn while it streams.

## v13: the centred hero (owner request 2026-12-31)

Replaces the layout of v11; its idea and its rules on honesty stay. Never split the hero into columns.

- **One centre line:** headline, one line, the actions, one large picture (full content width, 20px corners), twelve answers in a
  row, the answer in words, one line of help, one note. The page behind is flat midnight; the photo is only in the picture.
- **The picture is the instrument.** You draw on it with light. The network runs along its bottom edge: 36 places, 32 hidden units,
  threads down to the winning answer. Nothing crosses the drawing.
- **The answers are the buttons:** pick one and a real person's drawing of it is played. No row of pills under the hero.
- **The network** (`scripts/hero-net/`: data.mjs, train.py, export.mjs) learned 12 shapes from Quick, Draw! (CC BY 4.0, credited on
  /sources) and its percentages are calibrated on held-back drawings. Under 60% it says "Not sure". A heart stays unlearned on purpose.
- **The film** has 480 frames; sharp frames up to 1,400 a second, blended when slow, so it glides.
- **Scroll moves** (end of `home-motion.css`): CSS timelines, transform, opacity and clip-path only, finished by a third of the screen.
