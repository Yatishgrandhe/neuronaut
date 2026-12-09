# Neuronaut design v3: "Daylight mission control"

Status: spec, not yet built. Written 2026-12-09. Scope: `apps/web` (Next.js 16 App Router, React 19, plain CSS).
Audience: the engineers who will implement Phase 1 and Phase 2 from this document alone.

Ground rules that apply to every section below:

- Restyle, do not rewrite. Component logic, props, ARIA and class names stay. Almost all work is CSS. The few TSX edits are listed explicitly in section H.
- No new npm dependencies. No animation library on any page. Motion is CSS only.
- Two font families, both variable, loaded with `next/font/google`.
- WCAG 2.2 AA: body text 4.5:1, large text (24px+ regular or 18.66px+ bold) and UI graphics 3:1. Every text pair in section C has a measured ratio.
- 44px minimum tap target, layouts verified at 375px, `prefers-reduced-motion` honoured everywhere.
- Hero text is server HTML and paints on first frame. Nothing sits on top of it.

---

## A. Research findings

How to read this section: product pages were fetched on 2026-12-09. `duolingo.com` (client-rendered, returned no content) and `quizlet.com` (HTTP 403) could not be fetched, so claims about those two rely on the secondary sources cited and are marked as such. Third-party "design breakdown" articles give illustrative numbers, not shipped code; they are used only to understand the pattern, never to copy values.

### A1. Product by product

**Duolingo (app and web)**
- Tactile buttons: a flat bright face over a darker bottom edge about 4px deep; on press the face moves down by the edge depth and the edge disappears. Transition is very short (about 100ms). Source: https://blakecrosley.com/guides/design/duolingo (third-party analysis).
- Colour is assigned by mechanic, not decoration: one colour for "correct/primary", one for streak, one for XP, one for mistakes. Learners read state from colour before reading text. Same source.
- Answer feedback is a sheet that slides up from the bottom (about 200ms ease-out), tinted for right or wrong, carrying the verdict, the correct answer and the only button on screen. Same source.
- Lesson progress bar is thick (about 16px), fully rounded, animates on each answer (about 300ms). Same source.
- The path: one obvious next step, nodes for done / available / locked, characters appear along it. Small character animations on a correct answer are "a reward in themselves". Source: https://developer.apple.com/news/?id=jhkvppla (Apple, Behind the Design).
- Stated philosophy from the same interview: fun and motivation come first; daily practice should feel like joy, not classwork.
- February 2026 core-tab refresh: fewer type styles, tiered header sizes, left-aligned titles in a fixed position, whitespace instead of boxing every section, illustration only where it does a job ("consistency with purpose", "simplicity with clarity"). Source: https://blog.duolingo.com/core-tabs-redesign
- Streak mechanics: the count leads; a week/month row shows done vs missed days; freezes and a one-lesson minimum reduce anxiety and increased retention. Source: https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs.md
- What we adopt: tactile bottom-edge buttons, colour-by-mechanic, bottom feedback sheet, thick progress bar, single-next-step path, mascot reactions, the 2026 restraint about type styles and containers.
- What we do not adopt: see section B.

**Brilliant** (https://brilliant.org/, fetched)
- Hero: a short promise, a tilted product illustration beside the text, trust badges directly under it. Body is a stack of feature blocks, each one large illustration + H3 + two lines. Closing band repeats one CTA. Uses a named tutor character (Koji).
- Agency note: ustwo describes balancing art, UI and motion so the product feels playful but still guides the learner. Source: https://ustwo.com/work/brilliant
- Adopt: the product itself is the hero illustration; feature block = illustration + H3 + two lines; one closing CTA band.

**Khan Academy / Khanmigo** (https://www.khanmigo.ai/, fetched; colour system: https://blog.khanacademy.org/how-we-rebuilt-khan-academys-color-system-from-the-ground-up)
- Colour system is two layers: primitives (hue ramps numbered by lightness) and semantic tokens named by purpose (background / border / foreground, with subtle / default / strong intensity). Every core pairing was contrast-tested: 3:1 for backgrounds and borders, 4.5:1 for foreground text.
- Marketing page: alternating text-and-screenshot rows per audience, a FAQ accordion, a closing CTA banner. Tone is warm and responsible about AI ("guidance, not answers").
- Adopt: semantic tokens with tested pairs (section C is built this way); honest-AI tone, which already matches Neuronaut's subject.

**Mimo** (https://mimo.org/, fetched)
- Hero with two CTAs and a stats row; a three-step "Learn, Practice, Build" strip with alternating screenshots; course cards with a "Beginner-friendly" tag; small all-caps eyebrow labels over section headings; closing CTA band; FAQ.
- Adopt: the three-step "how it works" strip; course cards with a short tag; eyebrow labels (ours are sentence case chips, not all caps).

**Sololearn** (https://www.sololearn.com/, fetched)
- "Tailored to you / Bite-sized / Get proof" trio: three illustration + heading + line blocks. Most sections end in a CTA.
- Adopt: the feature trio format for our "how a lesson works" strip.

**Speak** (https://www.speak.com/, fetched)
- Very short headings, generous whitespace, "three steps" method section, floating phrase cards as playful product fragments, FAQ, closing CTA.
- Adopt: floating product fragments (we use real UI miniatures: a chip, an option row, a feedback pill) as decoration instead of abstract art.

**Synthesis** (https://www.synthesis.com/tutor, fetched)
- Warm, patient tone; one-word labels on alternating rows (Deep, Personal, Adaptive, Fun, Hands-on); feature checklist with check icons.
- Adopt: one-word labels on feature rows; the reassurance line under the CTA ("Free. No account.").

**Babbel** (https://www.babbel.com/, fetched)
- Three stacked image-and-text blocks each ending in the same "Start learning" button; a three-column "method" row with icons; FAQ; closing CTA repeating the hero action.
- Adopt: the same primary action label repeated in hero, mid-page and closing band.

**Quizlet** (could not be fetched; general product knowledge, unverified today)
- Known for the flip card as the core object and a fast "match" game. We already have both; the v3 change is making the card feel physical (thick edge, spring flip).

**Award-site scan** (Awwwards listings)
- Playful education sites that get featured lean on bold type and direct graphics rather than heavy 3D: https://www.awwwards.com/sites/superplay , https://www.awwwards.com/sites/ivy-kids , https://awwwards.com/sites/project-schoolkrant
- Adopt: bold display type and simple flat shapes; skip WebGL.

### A2. Cross-product patterns and our decision

| Pattern | Seen in | Decision |
|---|---|---|
| Tactile button with darker bottom edge that depresses | Duolingo; technique: https://www.joshwcomeau.com/animation/3d-button/ | Adopt (C7, D1). Our recipe: 4px edge, 16px radius, sentence-case label. |
| Rounded friendly sans, heavy weights for headings and buttons | Duolingo, Mimo, Sololearn | Adopt with our own pairing: Fredoka + Lexend (C3). |
| One bright primary + semantic feedback colours + soft tints | Duolingo, Khan | Adopt with our own palette (C1). |
| Bottom feedback sheet | Duolingo | Adopt: restyle existing `.runner-foot` (D7). |
| Thick rounded progress bar | Duolingo, Mimo | Adopt (D5). |
| Winding path with one "start here" node | Duolingo | Already built (`.trail`); restyle (D8). |
| Streak/XP chips in the header | Duolingo, Mimo | Already built (`.chip`); restyle (D3). |
| Celebration screen: mascot, three stats, one button | Duolingo, Mimo | Already built (`.done-screen`); restyle (F3). |
| Hero = promise + two CTAs + product/mascot | All | Adopt (E1). Our product visual is a live, answerable question, which none of them have. |
| "How it works" three-step strip | Mimo, Speak, Sololearn | Adopt (E3). |
| Alternating feature rows | Brilliant, Khanmigo, Babbel, Synthesis | Adopt (E4). |
| Closing CTA band | All | Adopt (E8). |
| Supportive streak copy, recovery (freezes), no shame | Mobbin study; https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/ | Adopt in copy guidance (E, F4). Freezes already exist. |
| Spring motion via CSS `linear()` | https://developer.chrome.com/docs/css-ui/css-linear-easing-function (Chrome 113, Firefox 112, Safari 17.2) | Adopt with cubic-bezier fallback (C8). |
| Fake social proof, ratings walls, press logos | Mimo, Speak, Babbel | Reject. We have none and will not invent any. We show true facts instead (12 lessons, 3 units, free, no account). |
| Urgent/fear streak copy, countdown timers | Duolingo | Reject. Wrong for a school audience and for an "honest AI" product. |
| Uppercase tracked button labels | Duolingo | Reject. Brand signature of theirs; sentence case is also easier to read. |

A note on type legibility: Lexend was designed around reading fluency. The supporting evidence is a small study and is contested (https://www.goguardian.com/blog/could-a-change-of-font-improve-reading-fluency , https://designobserver.com/the-role-of-letterforms-in-reading-instruction/). We pick it for its open shapes, generous spacing and clear l/I/1 distinction, not on the strength of that claim.

---

## B. Brand direction

**Daylight mission control.** Neuronaut is "neuron" + "astronaut", and v2 took that literally with a dark night sky. v3 keeps the space idea but turns the lights on: a bright white console, one vivid "orbit violet" for anything you can press, Pip in tangerine as the warm counterweight, and a small set of signal colours that each mean one thing (green = right, red = not quite, yellow = XP, orange = streak). Shapes are round and chunky; every pressable thing has a visible bottom edge and physically moves when pressed. Type is a rounded display face for anything short and loud, and a wide, open sans for anything you read. Space survives as accents only: the lesson path is an orbit, sparkles are four-point stars, and the closing band is the one dark "night" moment on the page. The voice stays what it already is: short, plain, honest, never hypey.

**What we are explicitly not copying**
- No owl or any bird mascot. Pip (a round robot with an antenna) stays, unchanged in shape.
- No Duolingo green (`#58CC02`) or any part of their palette. Our primary is violet; our "correct" green is a darker teal-leaning green chosen so white text passes AA on it, which theirs does not.
- No Feather Bold, DIN Round, or the look-alike that every clone uses (Nunito). We use Fredoka + Lexend.
- No uppercase tracked button labels, no hearts/lives, no leagues, no gems, no countdown or guilt copy.
- No recreation of their pages: our home leads with a real answerable question; our app keeps a top header and a right rail rather than their left sidebar; our path nodes are circles on an orbit line with a mastery ring, not their tile shape.
- The Neuronaut name and N mark (`src/components/brand.tsx`) are kept. Only the dot colour changes (to `--spark-fill`).

---

## C. Tokens

All of this goes in `src/app/globals.css`, replacing the current `:root` blocks. Existing token names are kept so every app screen inherits the new look without edits. New tokens are marked NEW.

### C1. Colour, light theme

```css
:root {
  color-scheme: light dark;

  /* Ink and surfaces */
  --ink: #1c1a3a;            /* text. on --paper 16.69, on --paper-2 15.22 */
  --ink-2: #4e4a75;          /* secondary text. on --paper 8.20, on --paper-2 7.48, on --accent-soft 6.91 */
  --ink-3: #666290;          /* captions, placeholders. on --paper 5.65, --paper-2 5.15, --paper-warm 5.35, --accent-soft 4.76 */
  --paper: #ffffff;
  --paper-2: #f5f3ff;        /* tinted section and card fill */
  --paper-warm: #fff8ec;     /* warm card fill (flashcard back, passages) */
  --hero-tint: #f1edff;      /* NEW. hero background. --ink 14.54, --ink-2 7.15 */
  --line: #e3e0f5;           /* decorative hairlines only (1.29 on paper; never the sole boundary of a control) */
  --edge: #d6d2ee;           /* NEW. 2px card/option outline + bottom edge on white surfaces (decorative; labels identify the control) */
  --line-strong: #827eae;    /* NEW. boundaries that must be seen: inputs, idle radio rings. 3.79 on paper, 3.45 on paper-2 */

  /* Primary: orbit violet */
  --accent: #5b3df5;         /* fills. white text 6.12. as UI on paper 6.12 */
  --accent-edge: #3b21b8;    /* NEW. bottom edge of primary buttons and available nodes */
  --accent-ink: #4a2be0;     /* links and accent text. on paper 7.74, paper-2 7.06, accent-soft 6.52 */
  --accent-soft: #ede9ff;    /* selected rows, active nav pill */
  --on-accent: #ffffff;

  /* Feedback */
  --good: #0b8457;           /* correct fill. white text 4.72 */
  --good-edge: #086443;      /* NEW */
  --bad: #d42a4c;            /* wrong fill. white text 4.96 */
  --bad-edge: #a51c39;       /* NEW */

  /* Units (banner fills with white text) */
  --m1: #5b3df5;             /* unit 1, violet. white 6.12 */
  --m2: #0b7f8c;             /* unit 2, teal. white 4.74 */
  --m3: #c02a7e;             /* unit 3, magenta. white 5.42 */
  --m1-edge: #3b21b8; --m2-edge: #075f69; --m3-edge: #8f1c5c;   /* NEW */

  /* Night (closing band, footer) */
  --night: #17153a;          /* white 17.43, --sun-fill 11.03 */
  --night-2: #221f4d;
  --on-night: #ffffff;       /* NEW */
  --on-night-2: #c9c6e8;     /* NEW. 10.56 on --night */

  /* Aliases the app screens already use */
  --ink-64: var(--ink-2);
  --ink-80: #33305a;
  --fill: #e9e6f7;           /* tracks, locked nodes, quiet buttons. --ink-3 on it 4.61 */
  --surface: #ffffff;
  --surface-2: var(--paper-2);
  --link: var(--accent-ink);
  --blue: var(--accent);     /* "selected" is now the primary colour */
  --blue-soft: var(--accent-soft);

  --leaf: var(--good);
  --leaf-ink: #0a6b47;       /* green text. on paper 6.55, leaf-soft 5.79, paper-2 5.97 */
  --leaf-soft: #ddf7ea;      /* --ink on it 14.76 */

  --danger: var(--bad);
  --danger-ink: #b01238;     /* NEW. red text. on paper 7.02, danger-soft 6.02 */
  --danger-soft: #ffe8ec;    /* --ink on it 14.31 */

  --sun: #855400;            /* XP text. on paper 6.43, sun-soft 5.85 */
  --sun-fill: #ffc533;       /* XP fill. --ink on it 10.56. Never white text on this. */
  --sun-edge: #d99a00;       /* NEW */
  --sun-soft: #fff4d1;

  --spark: #b3400a;          /* streak text. on paper 5.75, spark-soft 5.09 */
  --spark-fill: #ff7a33;     /* Pip, flame, brand dot. --ink on it 6.42. Never white text on this. */
  --spark-edge: #d9541a;     /* NEW */
  --spark-soft: #ffeee3;

  --glass: rgb(255 255 255 / 0.92);
  --glass-filter: none;
  --glass-edge: var(--line);
}
```

Rules that keep the palette accessible:
1. White text is allowed only on `--accent`, `--good`, `--bad`, `--m1/2/3`, `--night`, `--ink`.
2. `--sun-fill` and `--spark-fill` are bright fills. On white they are below 3:1 (1.58 and 2.60), so they never carry meaning alone: text or icons on top use `--ink`, and a chip that uses them as an icon colour must pair the icon with a number and an `aria-label` (the header chips already do). Where an icon must stand alone, use `--sun` / `--spark` (the ink versions).
3. State is never colour alone: right/wrong also changes the icon (check / cross) and the words; selected also thickens the border.

### C2. Colour, dark theme (nice-to-have; ship tokens in Phase 1, verify screens in Phase 2)

```css
@media (prefers-color-scheme: dark) {
  :root {
    --ink: #f1efff;          /* on --paper 16.30, on --surface 14.69 */
    --ink-2: #b9b5db;        /* 9.41 / 8.48 */
    --ink-3: #9c98c4;        /* 6.77 / 6.11; on --accent-soft 5.11 */
    --ink-80: #dcd9f5;
    --paper: #131127;
    --paper-2: #1a1833;
    --paper-warm: #221c2e;
    --hero-tint: #1a1740;
    --surface: #1d1a3a;
    --line: #2c2952;
    --edge: #37336a;
    --line-strong: #7f7bae;  /* 4.70 on paper, 4.24 on surface */
    --fill: #252247;         /* --ink-3 on it 5.51 */

    --accent: #6a4dff;       /* white text 5.10 */
    --accent-edge: #4a30cc;
    --accent-ink: #b5a6ff;   /* on paper 8.67, surface 7.82, accent-soft 6.54 */
    --accent-soft: #2a2360;

    --good: #0b8457; --good-edge: #086443;      /* button fill keeps white text 4.72 */
    --leaf-ink: #4fd6a0;     /* on paper 10.08, leaf-soft 7.97 */
    --leaf-soft: #0f2e25;
    --bad: #d42a4c; --bad-edge: #a51c39;
    --danger-ink: #ff8098;   /* on paper 7.73, danger-soft 6.75 */
    --danger-soft: #3a1422;
    --sun: #ffd257;          /* 12.85 on paper */
    --sun-soft: #33280a;
    --spark: #ff9a62;        /* 8.84 on paper */
    --spark-soft: #3a1f10;

    --night: #0d0b1f; --night-2: #17153a;
    --glass: rgb(19 17 39 / 0.94);
    --sh-1: 0 1px 2px rgb(0 0 0 / 0.5);
    --sh-2: 0 8px 24px -8px rgb(0 0 0 / 0.6);
    --sh-3: 0 20px 44px -16px rgb(0 0 0 / 0.7);
  }
}
```

`--m1/2/3`, `--sun-fill`, `--spark-fill` are unchanged in dark. Update `viewport.themeColor` in `layout.tsx` to `#ffffff` (light) and `#131127` (dark).

### C3. Typography

Two variable families from Google Fonts, both via `next/font/google`, `display: "swap"`, `subsets: ["latin"]`. Variable fonts mean one file per family regardless of how many weights we use.

- **Fredoka** (display): headings, buttons, chips, numbers, nav. Rounded terminals and a slightly wide stance give the friendly, chunky feel without being a clone of anyone's brand face. Weights used: 600 and 700.
- **Lexend** (text): paragraphs, options, explanations, form fields. Open counters, generous default spacing, clearly different l / I / 1 and O / 0, which matters for a teen audience reading prompts and code-like text on phones. Weights used: 400, 500, 600.

Why not the others: Nunito is the default "Duolingo-like" choice and would read as imitation. Baloo 2 has tall line metrics that push labels off-centre in buttons. Plus Jakarta Sans and DM Sans are clean but carry no personality at heading sizes.

```css
:root {
  --font-display: var(--font-fredoka), ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif;
  --font-text: var(--font-lexend), system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-ui: var(--font-text);
  --font-body: var(--font-text);
  --font-note: var(--font-display);   /* Caveat is removed; .note falls back to the display face */
}
```

| Token / class | Family | Size | Weight | Line height | Tracking |
|---|---|---|---|---|---|
| `.t-display` (home h1) | Fredoka | `clamp(40px, 6.2vw, 72px)` | 700 | 1.04 | -0.01em |
| page `h1` (`.page-head h1`) | Fredoka | `clamp(32px, 4.6vw, 48px)` | 600 | 1.1 | -0.005em |
| `.t-h2`, `.section-h` | Fredoka | `clamp(28px, 3.8vw, 44px)` | 600 | 1.12 | 0 |
| `.t-h3` | Fredoka | `clamp(21px, 1.8vw, 26px)` | 600 | 1.2 | 0 |
| card title (`h2` inside cards) | Fredoka | 20px | 600 | 1.25 | 0 |
| `.t-lead`, `.lede` | Lexend | `clamp(17px, 0.6vw + 15px, 20px)` | 400 | 1.55 | 0 |
| body | Lexend | `clamp(16px, 0.2vw + 15.3px, 17px)` | 400 | 1.6 | 0 |
| option / answer text | Lexend | 17px | 500 | 1.4 | 0 |
| UI label, nav | Fredoka | 16px | 600 | 1.2 | 0.005em |
| button | Fredoka | 17px (`.btn-sm` 15px, `.btn-lg` 18px) | 600 | 1.1 | 0.01em |
| chip, tag | Fredoka | 14px | 600 | 1 | 0.01em |
| `.t-caption` | Lexend | 14px (13px minimum anywhere) | 500 | 1.4 | 0 |
| big stat (`.dash-big`, `.stat dd`) | Fredoka | 32-56px | 700 | 1 | 0 |

Global heading rule becomes `font-family: var(--font-display); font-weight: 600; letter-spacing: 0; line-height: 1.15`. Body `font-family: var(--font-text)`. Remove every `letter-spacing: -0.012em` on headings in `site.css`/`path.css`/`study.css` (it was tuned for the serif). `.num { font-variant-numeric: tabular-nums; }` stays; if Fredoka digits are not tabular in practice, give counters a `min-width` in `ch` (the header chips already have `min-width`).

### C4. Spacing

4px base. Add as tokens and use them in all new CSS; existing rules can keep literal values that already sit on the scale.

```css
:root {
  --s-1: 4px; --s-2: 8px; --s-3: 12px; --s-4: 16px; --s-5: 20px; --s-6: 24px;
  --s-8: 32px; --s-10: 40px; --s-12: 48px; --s-16: 64px; --s-20: 80px; --s-24: 96px;
  --pad: clamp(20px, 5vw, 48px);
  --sec-pad: clamp(64px, 8vw, 104px);
  --head-gap: clamp(28px, 4vw, 48px);
  --nav-h: 64px;             /* 56px under 768px */
}
```

### C5. Radii

```css
:root {
  --r-xs: 8px;      /* option key, small tags */
  --r-sm: 12px;     /* tiles, inputs, small buttons */
  --r-btn: 16px;    /* buttons, options */
  --r-inner: 16px;  /* existing name, nested surfaces */
  --r-card: 24px;   /* existing name, cards */
  --r-xl: 32px;     /* hero card, closing band */
  --r-pill: 999px;
  --radius: var(--r-card);
  --radius-sm: var(--r-inner);
}
@media (max-width: 767px) { :root { --r-card: 20px; --r-xl: 24px; --nav-h: 56px; } }
```

### C6. Shadows

Soft shadows are rare in this system; depth comes from the bottom edge.

```css
:root {
  --sh-1: 0 1px 2px rgb(28 26 58 / 0.08);
  --sh-2: 0 8px 24px -8px rgb(28 26 58 / 0.18);
  --sh-3: 0 20px 44px -16px rgb(28 26 58 / 0.24);
  --shadow-float: var(--sh-2);
  --depth: 4px;      /* NEW. bottom-edge depth for buttons, options, tiles */
  --depth-lg: 6px;   /* NEW. path nodes, hero card */
}
```

### C7. The bottom-edge ("3D") recipe

One recipe, used by buttons, options, tiles, path nodes and cards. The edge is a zero-blur `box-shadow`, so it takes no layout space.

```css
/* rest  */ box-shadow: 0 var(--depth) 0 var(--e);            transform: none;
/* hover */ filter: brightness(1.06);                           /* pointer: fine only */
/* press */ box-shadow: 0 0 0 var(--e);                         transform: translateY(var(--depth));
/* timing*/ transition: transform 80ms ease-out, box-shadow 80ms ease-out, filter 120ms ease;
```

- `--e` is the edge colour (e.g. `--accent-edge`). On white surfaces the element also has a 2px outline in the same colour (`box-shadow: inset 0 0 0 2px var(--edge), 0 var(--depth) 0 var(--edge)`).
- Because the edge hangs below the box, any row of edged elements needs at least `--depth` of free space under it. Containers that clip (`overflow: clip`) need `padding-bottom: var(--depth)`.
- Press movement is a direct response to touch, so it stays under reduced motion; only the transition is removed.

### C8. Motion tokens

```css
:root {
  --dur-1: 80ms;    /* press */
  --dur-2: 160ms;   /* colour, hover, small fades */
  --dur-3: 260ms;   /* sheets, cards entering */
  --dur-4: 420ms;   /* springs, flips, progress */
  --dur-5: 700ms;   /* celebration only */

  --ease: cubic-bezier(0.22, 1, 0.36, 1);          /* existing name; default ease-out */
  --ease-out: var(--ease);
  --ease-apple: var(--ease);
  --ease-in: cubic-bezier(0.5, 0, 0.9, 0.4);       /* NEW. exits */
  --ease-draw: cubic-bezier(0.22, 0.6, 0.35, 1);

  /* Spring: cubic-bezier fallback first, linear() override second. */
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --ease-spring-soft: cubic-bezier(0.3, 1.25, 0.5, 1);   /* NEW */
}
@supports (transition-timing-function: linear(0, 1)) {
  :root {
    /* damped spring, ~12% overshoot; use with --dur-4 */
    --ease-spring: linear(0, 0.103, 0.331, 0.589, 0.815, 0.98, 1.079, 1.122, 1.123, 1.101, 1.069, 1.038, 1.012, 0.996, 0.987, 0.984, 0.986, 0.989, 0.993, 0.997, 1, 1.001, 1.002, 1.002, 1.002, 1.001, 1);
    /* ~5% overshoot; use for progress bars and sheets */
    --ease-spring-soft: linear(0, 0.098, 0.306, 0.531, 0.726, 0.871, 0.965, 1.018, 1.042, 1.046, 1.04, 1.03, 1.02, 1.011, 1.005, 1.001, 0.999, 0.998, 0.998, 0.998, 0.999, 0.999, 1);
  }
}
```

Note: the existing `--ease-spring` value (`cubic-bezier(0.32, 0.72, 0, 1)`) is not a spring; it is used by `.runner-bar > span`. The new value overshoots, which is intended there (the bar "lands").

### C9. Other globals to change in `globals.css`

- `::selection { background: rgb(91 61 245 / 0.2); }`
- `:root { caret-color: var(--accent); accent-color: var(--accent); }`
- `:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; border-radius: 8px; }` On `--night` surfaces: `outline-color: var(--sun-fill)`. On accent-filled controls the 3px offset leaves a white gap, so the violet ring is 6.12:1 against the page.
- `a { color: var(--accent-ink); }` stays; links inside running text keep their underline (existing rule at the bottom of `site.css`).
- Scrollbar colour: `rgb(28 26 58 / 0.28)`.
- `.skel` base stays `--paper-2`.

---

## D. Components

Each recipe names the existing class it restyles. "Edge" means the C7 recipe.

### D1. Buttons (`.btn` and variants, `globals.css`)

The existing custom-property API (`--b` background, `--f` foreground) is kept; add `--e` (edge).

```css
.btn {
  --b: var(--accent); --f: #fff; --e: var(--accent-edge);
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  min-height: 48px; padding: 12px 24px;
  border: 0; border-radius: var(--r-btn);
  background: var(--b); color: var(--f);
  font: 600 17px/1.1 var(--font-display); letter-spacing: 0.01em;
  text-decoration: none; white-space: nowrap; cursor: pointer;
  box-shadow: 0 var(--depth) 0 var(--e);
  transition: transform var(--dur-1) ease-out, box-shadow var(--dur-1) ease-out, filter 120ms ease;
  -webkit-tap-highlight-color: transparent; user-select: none;
}
@media (hover: hover) and (pointer: fine) { .btn:hover { filter: brightness(1.06); text-decoration: none; } }
.btn:active { transform: translateY(var(--depth)); box-shadow: 0 0 0 var(--e); filter: none; }
.btn:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; border-radius: var(--r-btn); }
.btn:disabled, .btn[aria-disabled="true"] {
  --b: var(--fill); --f: var(--ink-3); --e: var(--edge);   /* 4.61:1, readable though exempt */
  cursor: not-allowed; opacity: 1; filter: none; transform: none; box-shadow: 0 var(--depth) 0 var(--e);
}
.btn-sm { min-height: 44px; padding: 8px 16px; font-size: 15px; border-radius: var(--r-sm); --depth: 3px; }
.btn-lg { min-height: 56px; padding: 14px 28px; font-size: 18px; }
.btn-block { width: 100%; }
```

| Class | `--b` | `--f` | `--e` | Use |
|---|---|---|---|---|
| `.btn-primary`, `.btn-spark`, `.btn-blue` | `--accent` | `#fff` | `--accent-edge` | the one main action per screen |
| `.btn-leaf` | `--good` | `#fff` | `--good-edge` | "Continue" after a correct answer, "I know this" |
| `.btn-wrong` | `--bad` | `#fff` | `--bad-edge` | "Got it" after a wrong answer |
| `.btn-sun` NEW | `--sun-fill` | `--ink` | `--sun-edge` | primary action on `--night` surfaces |
| `.btn-dark` | `--ink` | `--paper` | `#000` (light) | rare |
| `.btn-inverse`, `.btn-white` | `#fff` | `--ink` | `--edge` | on coloured unit banners |
| `.btn-ghost` (secondary) | `--surface` | `--accent-ink` | `--edge` | plus `box-shadow: inset 0 0 0 2px var(--edge), 0 var(--depth) 0 var(--edge)`; on press `inset 0 0 0 2px var(--edge)` |

- Secondary = `.btn-ghost` restyled as a white, outlined, edged button (it is used for "Back", "Review", "Try again", data actions). Hover: `background: var(--paper-2)`, no brightness filter.
- True ghost (text only) = `.btn-secondary` / `.chev-link`: `font: 600 16px var(--font-display); color: var(--accent-ink); min-height: 44px; padding: 0 4px;` keep the `›` and its 3px hover nudge. Hover adds underline. `.on-dark` uses `#fff`.
- `.runner-foot.is-wrong .btn-wrong` currently overrides to an outline; delete that override so the wrong-state button is the filled `--bad` button.
- `.fc-no` becomes the `.btn-ghost` look with `--f: var(--spark)`; `.fc-yes` uses the `.btn-leaf` values.
- `.send` (Ask Pip): 48px circle, `background: var(--accent)`, edge `0 3px 0 var(--accent-edge)`, press as C7; disabled as `.btn:disabled`.
- `.icon-btn`: 44px, `border-radius: var(--r-sm)`, `color: var(--ink-2)`, hover `background: var(--fill)`.

### D2. Segmented control and small pickers (`.seg`, `.goal-pick`)

- `.seg`: `background: var(--fill); border-radius: var(--r-btn); padding: 4px;`. Buttons 44px, `font: 600 15px var(--font-display); color: var(--ink-2)`. Pressed: `background: var(--surface); color: var(--accent-ink); box-shadow: 0 2px 0 var(--edge)`.
- `.goal-pick button`: white, `inset 0 0 0 2px var(--edge), 0 3px 0 var(--edge)`, radius 12px. `[aria-pressed="true"]`: `background: var(--accent-soft); color: var(--accent-ink); box-shadow: inset 0 0 0 2px var(--accent), 0 3px 0 var(--accent)`. Press as C7 with 3px.

### D3. Chips (`.chip`, `.chip-streak`, `.chip-xp`, `.level-badge`, `.fc-pile`, `.fb-xp`)

```css
.chip {
  display: inline-flex; align-items: center; gap: 6px;
  height: 36px; min-width: 60px; padding: 0 12px; border-radius: var(--r-pill);
  font: 600 15px/1 var(--font-display); letter-spacing: 0.01em;
  background: var(--fill); color: var(--ink-2);
}
.chip svg { width: 18px; height: 18px; }
.chip-streak { background: var(--spark-soft); color: var(--spark); }
.chip-streak[data-on="true"] svg { color: var(--spark-fill); fill: var(--spark-fill); stroke: var(--spark); }
.chip-streak[data-on="false"] { background: var(--fill); color: var(--ink-3); }
.chip-xp { background: var(--sun-soft); color: var(--sun); }
.chip-xp svg { fill: var(--sun-fill); stroke: var(--sun); }
```

- The wrapping link `.stat-chips` is 44px tall (`min-height: 44px; align-items: center`) so the 36px chips have a full tap target.
- On XP gain (the existing `.xp-flyer` lands on `[data-xp-target]`), the chip plays `pop` (scale 1 → 1.15 → 1, `--dur-4`, `--ease-spring`).
- `.level-badge`: `background: var(--accent-soft); color: var(--accent-ink); border-radius: var(--r-xs); font: 600 14px var(--font-display); padding: 6px 10px`.
- `.xp-flyer`: `background: var(--sun-fill); color: var(--ink); font: 700 14px var(--font-display); box-shadow: 0 3px 0 var(--sun-edge)`.

### D4. Cards (`.card`, `.rail-card`, `.rail-stats > div`, `.dash-*` panels, `.idea-card`, `.review-panel`, `.study-done`, `.lesson-row`, `.sources`, `.next-up`)

Two card styles only:

```css
/* Raised: white, outlined, with a bottom edge. For things that sit on a tinted or white page. */
.card-raised, .rail-card, .rail-stats > div, .idea-card, .lesson-row, .next-up,
.dash-level, .dash-tile, .dash-week, .dash-modules, .dash-badges, .dash-data {
  background: var(--surface); border-radius: var(--r-card);
  box-shadow: inset 0 0 0 2px var(--edge), 0 var(--depth) 0 var(--edge);
}
/* Tinted: flat fill, no outline. For quiet groupings inside a white page. */
.card-plain, .review-panel, .study-done, .sources, .consent-list, .doc-note { background: var(--paper-2); border-radius: var(--r-card); box-shadow: none; }
```

- Interactive cards (`a.card`, `.card-link`, `a.lesson-row`): hover `transform: translateY(-2px)` + edge grows to 6px (pointer: fine only); press as C7. Focus ring as global.
- Padding: 24px desktop, 20px at 560px and below. Card title `h2` 20px Fredoka 600.
- `.card-dark`: `background: var(--night); color: var(--on-night)`.
- Replace hover lifts of 3-4px elsewhere (`.lesson-row`, `.badge-grid li`) with the 2px version.

### D5. Progress bars (`.meter`, `.meter-lg`, `.runner-bar`, `.goal-meter`, `.goal-ring`)

```css
.meter, .runner-bar { height: 14px; border-radius: var(--r-pill); background: var(--fill); overflow: clip; }
.meter-lg, .runner-bar { height: 16px; }
.meter > span, .runner-bar > span {
  border-radius: inherit; background: var(--mc, var(--accent));
  min-width: 16px;                                     /* never an invisible sliver */
  box-shadow: inset 0 4px 0 rgb(255 255 255 / 0.28);   /* highlight band */
  transition: width var(--dur-4) var(--ease-spring-soft);
}
```

- Lesson runner bar uses `--accent`; level and goal meters use `--sun-fill` with a `--sun-edge` 2px inset bottom (`inset 0 -2px 0 var(--sun-edge)`) because XP is yellow; mastery/skill meters use `--good`.
- `.goal-ring`: `stroke-width: 10`, track `--fill`, fill `--sun-fill`, `stroke-linecap: round`, transition `stroke-dashoffset var(--dur-5) var(--ease)`.
- Fill against track: violet on `--fill` is 4.99:1, green on `--fill` is 3.85:1. In the dark theme the violet fill on the dark track is 2.94:1, so dark mode sets the default meter fill to `--accent-ink` (`@media (prefers-color-scheme: dark) { .meter > span, .runner-bar > span { background: var(--mc, var(--accent-ink)); } }`); green is 3.18:1 and stays. The yellow fill is below 3:1 against the track, so every yellow meter must keep its visible numeric label next to it (they all have one today: `.dash-sub`, `.goal-row p`, `.rail-sub`).

### D6. Answer options (`.option`, `.option-key`, `.tf-option`, `.tile`, `.match-tile`, `.match-card`, and the home card's `.home-sky-sq-options button`)

```css
.option {
  display: flex; align-items: center; gap: 14px; width: 100%;
  min-height: 60px; padding: 14px 16px; text-align: left;
  border: 0; border-radius: var(--r-btn); cursor: pointer;
  background: var(--surface); color: var(--ink);
  font: 500 17px/1.4 var(--font-text);
  box-shadow: inset 0 0 0 2px var(--edge), 0 var(--depth) 0 var(--edge);
  transition: transform var(--dur-1) ease-out, box-shadow var(--dur-1) ease-out, background-color var(--dur-2) ease;
}
.option-key {
  display: grid; place-items: center; flex: none; width: 32px; height: 32px; border-radius: var(--r-xs);
  font: 600 15px var(--font-display); background: var(--surface); color: var(--ink-2);
  box-shadow: inset 0 0 0 2px var(--edge);
}
```

| State | Selector (existing) | Background | Outline + edge | Key badge | Extra |
|---|---|---|---|---|---|
| Idle | `.option` | `--surface` | `--edge` | white, `--edge` ring, `--ink-2` letter | |
| Hover (fine pointer) | `.option:not(:disabled):hover` | `--paper-2` | `--edge` | | |
| Pressed | `.option:active:not(:disabled)` | | edge collapses, `translateY(4px)` | | replaces `scale(0.985)` |
| Focus | `:focus-visible` | | global ring | | |
| Selected | `.option[aria-checked="true"]` | `--accent-soft` | `--accent` (2px outline + 4px edge) | `--accent` fill, white letter | text colour `--accent-ink`, weight 600 |
| Correct | `.runner-body[data-verdict="right"] .option[aria-checked="true"]` | `--leaf-soft` | `--good` | `--good` fill, white | plays `pop` once |
| Wrong | `.runner-body[data-verdict="wrong"] .option[aria-checked="true"]`, `.tile-placed` | `--danger-soft` | `--bad` | `--bad` fill, white | plays `shake` once (existing keyframe in `study.css`; move it to `chrome.css`) |
| Locked after check | `.option:disabled` (not selected) | `--surface` | `--line`, edge 0, `translateY(4px)` | | text `--ink-3`; looks "pushed in" |

- Replace the hard-coded `#fdf0ec`, `#b42318`, `#2a1a16`, `#ff9a85`, `#9c968c` in `site.css` with the tokens above and delete the dark-mode special cases (tokens now handle dark).
- `.tf-option`: centred, `min-height: 88px` (72px on phones), `font: 600 22px var(--font-display)`.
- `.tile`: radius 12px, `inset 0 0 0 2px var(--edge), 0 3px 0 var(--edge)`; pressed: translate 3px, edge 0. `[data-used="true"]`: `background: var(--fill); color: transparent; box-shadow: inset 0 0 0 2px var(--line)` (an empty slot, instead of 30% opacity). `.tile-placed`: accent outline + edge, `pop`.
- `.order-line`: `background: var(--paper-2); border-radius: var(--r-btn); box-shadow: inset 0 0 0 2px var(--line); min-height: 72px`.
- `.match-tile[aria-pressed="true"]`: selected look. `[data-paired="true"]` keeps the per-pair `--pair` colour (set from `PAIR_COLORS` in `exercise.tsx`; Phase 2 must check each of those colours has 3:1 against `--surface` and swap any that do not for `--m1`, `--m2`, `--m3`, `--spark`, `--sun`).
- `.passage`: `background: var(--paper-warm); border-radius: var(--r-btn); box-shadow: inset 0 0 0 2px #f3e3c4` (dark: no outline). `.statement`: `background: var(--paper-2); font: 600 22px/1.3 var(--font-display)`.

### D7. Feedback bottom sheet (`.runner-foot`, `.feedback`, `.fb-*`)

The existing fixed footer becomes the sheet. No glass, no blur.

```css
.runner-foot {
  position: fixed; inset: auto 0 0 0; z-index: 40;
  padding: 16px 0 max(16px, env(safe-area-inset-bottom));
  background: var(--surface); box-shadow: 0 -2px 0 var(--line);
  transition: background-color var(--dur-2) ease;
}
.runner-foot.is-right { background: var(--leaf-soft); box-shadow: 0 -2px 0 #b6ecd2; }
.runner-foot.is-wrong { background: var(--danger-soft); box-shadow: 0 -2px 0 #ffc9d2; }
.runner-foot.is-right, .runner-foot.is-wrong { border-radius: var(--r-card) var(--r-card) 0 0; padding-top: 20px; }
.feedback { display: flex; gap: 12px; align-items: flex-start; animation: sheet-up var(--dur-3) var(--ease-spring-soft) both; }
@keyframes sheet-up { from { opacity: 0; transform: translateY(24px); } }
.fb-icon { flex: none; width: 36px; height: 36px; padding: 6px; border-radius: 50%; color: #fff; }
.is-right .fb-icon { background: var(--good); }   .is-wrong .fb-icon { background: var(--bad); }
.fb-title { font: 700 22px/1.2 var(--font-display); }
.is-right .fb-title { color: var(--leaf-ink); }   .is-wrong .fb-title { color: var(--danger-ink); }
.fb-answer { font-weight: 600; color: var(--ink); }
.fb-explain { margin-top: 4px; color: var(--ink); font-size: 16px; max-width: 60ch; }   /* 14.3-14.8:1 on the tints */
.fb-note { color: var(--ink-2); font-size: 14px; }
.runner-cta { min-width: 180px; margin-left: auto; }
```

- Dark theme borders: use `--line`.
- Under 640px (existing breakpoint): row stacks, `.runner-cta` is full width, 56px tall.
- `.runner-body` keeps `padding-bottom: 220px` so the sheet never covers the last option; raise to 260px under 640px because the stacked sheet is taller.
- Copy: titles stay as the runner writes them. Guidance for any new strings: correct = "Right." / "Nice." ; wrong = "Not quite." Never "Wrong!" or "Incorrect".
- The existing `aria-live="assertive"` hidden line and `autoFocus` on the continue button are kept.

### D8. Path (`path.css`: `.trail`, `.unit-card`, `.trail-node`, `.trail-start`, `.trail-label`)

- **Unit banner `.unit-card`**: `border-radius: var(--r-card); padding: 20px 24px; color: #fff; background: var(--u); box-shadow: 0 var(--depth) 0 var(--u-edge)`. Colour per unit in CSS, no TSX change:
  ```css
  .trail-unit:nth-child(3n + 1) { --u: var(--m1); --u-edge: var(--m1-edge); --u-soft: var(--accent-soft); }
  .trail-unit:nth-child(3n + 2) { --u: var(--m2); --u-edge: var(--m2-edge); --u-soft: #ddf5f7; }
  .trail-unit:nth-child(3n)     { --u: var(--m3); --u-edge: var(--m3-edge); --u-soft: #ffe9f4; }
  ```
  `.unit-n` and `.unit-tag`: `color: #fff` at full opacity for both `.unit-n` (14px/600) and `.unit-tag` (the current `color-mix` translucency must go: 92% white on `--m2` drops to 4.27:1; solid white is 4.74:1). `.unit-guide`: the `.btn-inverse` look at 44px (white, `--ink` text, edge `rgb(0 0 0 / 0.2)`).
- **Orbit line** (NEW, CSS only): `.trail-nodes { position: relative; }` and each `.trail-step:not(:last-child)::after` draws a 6px-wide, 22px-tall rounded connector in `--fill` centred under the node (`top: 100%` of the node area); done steps colour it `--u`. Keep it simple: straight stubs, not curves.

Nodes: 72px circles (current node 84px), `svg` 30px, 6px edge.

| State | Selector (existing) | Fill | Edge | Icon | Notes |
|---|---|---|---|---|---|
| Locked | `.trail-node[data-status="locked"]` | `--fill` | `0 6px 0 var(--edge)` | lock, `--ink-3` (4.61:1) | not a link; no hover |
| Available | `.trail-node[data-status="open"]` | `--u` | `0 6px 0 var(--u-edge)` | star outline, white | hover: `translateY(-2px)`; press: `translateY(6px)`, edge 0 |
| Current | `.trail-step[data-current] .trail-node` | `--u` | same | white | 84px; plus a pulsing halo: `::before` ring `inset: -8px; border-radius: 50%; border: 4px solid var(--u-soft)` animating scale 1 → 1.12 and opacity 1 → 0 over 1.8s, infinite |
| Done | `.trail-node[data-status="done"]` | `--good` centre with the existing conic mastery ring: ring colour `--sun-fill`, track `--fill`, gap `--paper` | `0 6px 0 var(--good-edge)` (new: done nodes keep an edge) | check or filled star, white | press 6px |
| Unit practice | `.trail-node[data-status="check"]` | `--sun-fill` | `0 6px 0 var(--sun-edge)` | dumbbell, `--ink` | radius 22px (kept) |

- `.trail-start` (the "Start" flag): `background: var(--surface); color: var(--accent-ink); font: 700 15px var(--font-display); border-radius: 12px; padding: 8px 14px; box-shadow: inset 0 0 0 2px var(--edge), 0 3px 0 var(--edge)`; arrow `border-top-color: var(--edge)`. Keeps the existing bob.
- `.trail-title`: `font: 600 15px/1.25 var(--font-display)`; locked steps `color: var(--ink-3)`. `.trail-level`: `color: var(--leaf-ink)`.
- Focus: `outline: 3px solid var(--ink); outline-offset: 6px` stays (ink reads on every node colour).
- 560px and below: `--step: 40px` stays; nodes stay 72/84px (do not shrink tap targets).

### D9. Badges (`.medal`, `.badge-grid`, `.new-badges`)

- `badge.tsx` tones already map to tokens (`--spark`, `--blue`, `--leaf`, `--sun`, `--ink`). With the new tokens `--spark` and `--sun` are the dark ink versions, which makes medals muddy. In `site.css` override the fill instead of editing TSX: `.medal-shape { fill: var(--tone); }` stays, and add a second darker hex layer by CSS filter: `.medal svg { filter: drop-shadow(0 4px 0 rgb(28 26 58 / 0.22)); }` (a bottom edge that follows the hexagon). Optional one-line TSX improvement in Phase 2: change the `TONE` map to `--spark-fill`, `--accent`, `--good`, `--sun-fill`, `--ink` and make `.medal-icon { color: var(--ink); }` for the two bright fills.
- Locked: `.medal[data-earned="false"] .medal-shape { fill: var(--fill); } .medal-icon { color: var(--ink-3); }` (replaces `#e3e3e8`, `#9c968c`).
- `.badge-grid li`: raised card (D4), radius 20px; unearned `background: var(--paper-2); box-shadow: none`. `.badge-name` Fredoka 600 16px; `.badge-desc` 14px `--ink-2`.
- Newly earned (`.new-badges li`): raised card, `--sun-soft` fill, medal plays `pop` with 300ms delay.

### D10. Header and nav (`chrome.css`: `.site-header`, `.main-nav`, `.menu-btn`, `.menu-sheet`)

Desktop (1024px and up):
- `.site-header`: `height: var(--nav-h)` (64px), `background: var(--paper)`, `box-shadow: 0 2px 0 transparent`; `[data-scrolled="true"]` → `0 2px 0 var(--line)`.
- Delete every `.site-header[data-over-hero="true"]` rule. The home hero is light now, so the header is the same on every page. (The attribute can stay in the TSX; it just has no styles.)
- `.main-nav a`: `min-height: 44px; padding: 0 14px; border-radius: var(--r-sm); font: 600 16px var(--font-display); color: var(--ink-2)`. Hover: `background: var(--fill); color: var(--ink)`. `[aria-current="page"]`: `background: var(--accent-soft); color: var(--accent-ink)`; remove the 4px dot `::after`.
- `.header-right`: chips (D3) then `.nav-start` (`.btn-primary.btn-sm`).
- Wordmark: `Wordmark` already uses `--font-display`; it becomes Fredoka 700 automatically. Size prop 24 → 26 (optional).

Mobile (under 1024px):
- `.menu-btn`: 44px, `border-radius: var(--r-sm)`, bars 2.5px thick, 18px wide, `border-radius: 2px`; `[data-open="true"]` keeps the rotate-to-X. Hover/open background `--fill`.
- `.menu-sheet`: `background: var(--paper)`, slides down 12px + fades (`--dur-3`, `--ease`).
- `.menu-links a`: `min-height: 60px; padding: 0 16px; margin: 4px 0; border-radius: var(--r-btn); font: 600 24px/1.1 var(--font-display); color: var(--ink)`. Hover/current: `background: var(--accent-soft); color: var(--accent-ink)`. Keep the 40ms stagger.
- `.menu-foot`: chips row + full-width `.btn-primary.btn-lg`.
- Under 480px the header shows logo + menu button only (existing rule).

Route bar `.route-bar`: `height: 3px; background: var(--accent)`.

### D11. Footer (`home-end.css`: `.ft*`)

- `.ft`: `background: var(--night); color: var(--on-night-2); padding: 56px 0 40px; border-radius: var(--r-xl) var(--r-xl) 0 0` (the page above stays white, so the footer reads as one rounded dark slab). All focus rings inside use `--sun-fill`.
- `.ft-h` / `.ft-toggle`: `font: 600 15px var(--font-display); color: #fff`.
- `.ft-link`: `color: var(--on-night-2)` (10.56:1), `min-height: 44px` on mobile, hover `color: #fff` + underline.
- `.ft-bottom`: top border `rgb(255 255 255 / 0.14)`; `.ft-mark` and `.ft-copy` white; `.ft-tag` `--on-night-2`.
- Mobile accordion behaviour unchanged; row borders `rgb(255 255 255 / 0.14)`.
- Dark theme: `--night` token already shifts darker than `--paper`.

### D12. Smaller pieces

- `.bubble`: `background: var(--surface); box-shadow: inset 0 0 0 2px var(--edge); border-radius: 16px; font: 500 15px var(--font-text)`; add a 10px tail with `::after` when next to Pip. `.bubble-sm`: `background: var(--ink); color: var(--paper)`.
- Inputs (`.tutor-bar textarea`): `box-shadow: inset 0 0 0 2px var(--line-strong); border-radius: var(--r-btn)`; focus `inset 0 0 0 3px var(--accent)`.
- `.back-link`: `font: 600 15px var(--font-display); color: var(--ink-2)`.
- `.module-step`, `.fc-kind`, eyebrow chips: `display: inline-flex; padding: 6px 12px; border-radius: var(--r-pill); background: var(--accent-soft); color: var(--accent-ink); font: 600 14px var(--font-display)`.
- `.msg-user .msg-bubble`: `background: var(--accent); color: #fff`. `.msg-assistant .msg-bubble`: `background: var(--paper-2)`.

---

## E. Home page

New implementation lives beside the old one (the lab at `/lab` still imports `home-sky.css`, so do not delete it). New root class `.hm`, new stylesheet `src/app/home.css`, new components in `src/components/home-v3/`. Data comes from the existing `src/components/home-sky/content.ts` (import it; do not copy it). `HomeQuestion` (`home-sky/home-question.tsx`) is reused unchanged: its `home-sky-sq*` class names are restyled in `home.css` under `.hm`.

**Decision on the WebGL particle hero: remove it from the home page.** Reasons: (1) it needs a dark canvas, which is the look the owner wants gone; (2) it is decoration that says nothing about the product, while every strong learning site puts the product in the hero; (3) it is the only thing on the page that needs a GPU check, a dynamic import and a still-frame fallback; (4) removing it deletes JavaScript from the route and makes the hero pure server HTML. Replace it with a flat `--hero-tint` background plus three CSS shapes and a handful of inline-SVG four-point stars. Keep the particle files for `/lab`.

**Decision on the intro overlay (`IntroOverlay`, `INTRO_HEAD_SCRIPT`): remove it from `layout.tsx`.** It covers the hero with a black screen for about a second on first visit. The new first impression is the bright hero itself. Delete the `.intro*`, `nn-intro*` rules from `chrome.css` at the same time.

**Remove:** `HomeIndex` (sticky "on this page" index), the Instrument Serif font, the NASA photo credit.

### E1. Hero

Purpose: say what it is, let the visitor answer a real question in under five seconds.

Desktop (1024px and up): `.hm-hero` full-width band, `background: var(--hero-tint)`, `padding: 56px 0 80px`, bottom corners `border-radius: 0 0 var(--r-xl) var(--r-xl)`. Inside `.wrap`, a two-column grid `minmax(0, 1.05fr) minmax(0, 0.95fr)`, gap 56px, vertically centred.

Left column, in order:
1. Eyebrow chip (D12 chip style): "For high schoolers · 3 units · 12 lessons" (numbers from `courseStats`).
2. `h1#hero-h.t-display`, plain server text, no per-line wrappers, no entrance animation: **"Learn how AI really works. Use it without cheating."** One word may take the accent colour: wrap "really" in `<em>` styled `font-style: normal; color: var(--accent-ink)`.
3. Sub (`.t-lead`, max 46ch): "Five-minute lessons on how chatbots work, how to prompt them, and where the line is for school."
4. Actions row, gap 12px: primary `Link#hero-cta.btn.btn-primary.btn-lg` "Start lesson 1" with a small inline meta "5 min" (`opacity` is not used for the meta; make it `font-weight: 500`); secondary `Link.btn.btn-ghost.btn-lg` "Ask Pip a question". Keep `id="hero-cta"` (the header watches it).
5. Facts row: three items with a 20px check icon in `--leaf-ink`: "Free", "No account", "Progress stays on your device". 15px Lexend 500, `--ink-2`.

Right column, the stage (`.hm-stage`, `position: relative`):
- The question card: `HomeQuestion` with `variant="hero"` inside `.hm-card` = raised card (D4) with `border-radius: var(--r-xl)`, padding 28px, `--depth-lg` edge. It is styled to look exactly like the lesson runner: a `.home-sky-sq-bar` restyled as the D5 progress bar segments, options as D6, verdict line as a mini feedback strip (tinted `--leaf-soft` / `--danger-soft` block with 16px radius, icon in a filled circle, `Fredoka 700` title). This is the page's "product screenshot", except it works.
- **Pip, pose `wave`, 132px**, sits on the top-right corner of the card, overlapping it by a third (`position: absolute; right: 24px; bottom: calc(100% - 44px)`), class `pip-float`. A `.bubble` to Pip's left says "Try one. No sign-up." When the visitor answers, nothing in Pip needs to change (no new state wiring is required); optional enhancement: pass a ref and call `react()` / `tilt()`.
- Decoration, all `aria-hidden`, CSS/inline SVG only: one 220px `--accent-soft` circle behind the card's lower left, one 120px `--sun-soft` circle upper right, five four-point stars (12-20px) in `--sun-fill` and `--accent`, two floating real-UI fragments tilted 6 degrees: a streak chip "3" and an XP chip "+10 XP" (D3 styles). No animation except a slow `bob` on the two chips (7s, disabled under reduced motion).

375px: single column, `padding: 24px 0 48px`. Order: eyebrow, h1 (40px), sub, actions stacked full width (primary first), facts as a wrapping row. Then the stage: Pip shrinks to 88px and sits centred on the card's top edge; the bubble is hidden; decoration is reduced to the two circles (stars and chips hidden) so nothing overflows. The h1, sub and primary button must fit in the first 600px of height.

LCP: the h1 is the LCP element; it has no animation, no mask, no dependency on JS. Fonts use `display: swap` with next/font's size-adjusted fallback, so the swap does not shift layout.

### E2. Facts strip

Directly under the hero, on white. A four-up row of stat tiles (two-up at 375px), each a raised card: big Fredoka 700 number in the tile's colour + one-line label.
- "12" lessons (`--accent-ink`) · "5 min" each (`--sun`) · "3" units (`--m2` at 4.74:1 as large text) · "$0" no account (`--leaf-ink`).
- Numbers come from `content.ts` (`courseStats`, `lessonLength`). These are true product facts. Do not add user counts, ratings or logos.

### E3. How a lesson works

`section#home-how`, white. Centred eyebrow chip "How it works", `h2.t-h2` "One idea. One question. Then it sticks." Three step cards in a row (stacked at 767px and below), from `steps` in `content.ts`:
- Each card: raised (D4), a 40px numbered badge (Fredoka 700, white on `--m1` / `--m2` / `--m3`), a 140px-tall mini illustration built from real component styles (`aria-hidden`), `h3`, one line.
  1. "Read one idea": a small `.idea-card` look with two grey text bars.
  2. "Answer a question": two mini option rows, one in the selected state.
  3. "Keep it": a seven-dot week row, four dots filled `--spark-fill`, with a small loop icon.
- **Pip, pose `point`, 96px**, stands at the left of the row on desktop, pointing at step 1; hidden at 767px and below.

### E4. Feature rows

`section#home-why`, three alternating rows (text / visual, then visual / text, then text / visual). Each row: one-word label chip, `h3.t-h3` (sized as `.t-h2` minus one step: `clamp(24px, 3vw, 36px)`), two lines of Lexend, optional text link. Visual is a `--paper-2` rounded panel (`--r-xl`, min-height 320px) holding a product miniature. At 767px and below every row stacks text first, visual second, panel min-height 240px.

| # | Label | Heading | Body | Visual | Pip |
|---|---|---|---|---|---|
| 1 | "Path" | "Always know what's next." | "Twelve lessons on one path. Finish one and the next unlocks." Link: "See the path" → `/learn` | Static mini path: four nodes (done, done, current with "Start" flag, locked) using D8 styles on an orbit stub | none |
| 2 | "Memory" | "Miss one? It comes back." | "Wrong answers return at the end of the lesson, then again on the day you'd forget them." Link: "How review works" → `/review` | A mini feedback sheet in the wrong state ("Not quite." + one line + "Got it" button), above a small "Back in 3 days" chip | none |
| 3 | "Tutor" | "Stuck? Ask Pip." | "Pip explains and gives hints. Pip won't write your essay." Link: "Ask Pip a question" → `/ask` | Two chat bubbles (user in violet, Pip in tint) | **Pip, pose `think`, 120px**, beside the bubbles |

### E5. The course

`section#home-course`, `background: var(--paper-2)`, rounded top and bottom (`--r-xl`), `h2` "Three units. Twelve lessons." Three unit cards in a row (stacked at 899px and below) from `units`:
- Card: raised; header band in the unit colour (`--m1/2/3`, white text): "Unit N" + title (`h3`); description under it; then an ordered list of lesson links. Each row is a 52px-tall link: number badge ("1.1", Fredoka 600, unit-soft background), title (Lexend 500), minutes chip on the right. Hover: `background: var(--paper-2)`. Keep the list's `aria-label`.

### E6. Try one more

`section#home-try`, white. `h2` "Try one from unit 3." The second `HomeQuestion` (`tryQuestion`, `variant="section"`) in a raised card, max-width 680px, centred. Same restyle as the hero card.

### E7. Questions

`section#home-qa`. `h2` "Fair questions." The three `faq` entries as three raised cards in a column (max-width 760px): `dt` as Fredoka 600 20px, `dd` Lexend `--ink-2`. Keep the `dl` markup; no accordion needed for three items.

### E8. Closing band

`.hm-close`: a `--night` slab inside `.wrap`, `border-radius: var(--r-xl)`, `padding: 56px`, margin-bottom 64px. Two columns: text left, **Pip, pose `cheer`, 160px**, right, with six `--sun-fill` stars around him.
- `h2` (white): "Lesson 1 takes five minutes."
- Line (`--on-night-2`): "Free. No account. Start now, stop whenever."
- Button: `.btn.btn-sun.btn-lg` "Start lesson 1" (ink on yellow, 10.56:1; pops on the dark slab at 11:1).
- 375px: single column, Pip 112px above the text, padding 32px 24px, button full width.

### E9. Copy rules for the home page

- Sentence case everywhere. Headings are eight words or fewer. Body lines are two sentences or fewer.
- Say the true small thing ("five minutes", "no account") rather than the big vague thing ("revolutionary").
- Pip speaks in first person only inside bubbles.
- No urgency, no streak threats, no invented numbers.

---

## F. App screens

Everything here is CSS in `site.css`, `path.css`, `study.css` unless a TSX edit is called out.

### F1. Learn path (`/learn`; `learn-path.tsx`, `path.css`)

- `.page-head` on `/learn`: `h1` Fredoka 600; add **Pip, pose `wave`, 72px** to the right of the heading if the page component already renders one; otherwise skip (no TSX requirement).
- `.learn-layout`: unchanged grid. Page background stays `--paper`.
- `.unit-card`, `.trail-node`, `.trail-start`, `.trail-label`, orbit connector: D8.
- `.rail-stats > div` and `.rail-card`: raised cards (D4). `.rail-stats dt svg` (flame): `color: var(--spark-fill)` with `stroke: var(--spark)`. `.rail-stats dd`: `font: 700 24px var(--font-display)`.
- `.goal-ring`, `.goal-pick`: D5, D2.
- `.rail-links a`: 56px rows, `border-radius: var(--r-sm)`, hover `background: var(--paper-2)`. Icons sit in 36px rounded squares: `.rail-links svg { box-sizing: content-box; padding: 8px; border-radius: 10px; background: var(--accent-soft); color: var(--accent-ink); }`.
- Under 1000px the rail is above the path (existing `order: -1`); make `.rail-stats` and the goal card a horizontal scroll-snap row only if height becomes a problem at 375px. Default: leave stacked.

### F2. Lesson player and exercises (`lesson-player.tsx`, `runner.tsx`, `exercise.tsx`)

Idea cards:
- `.cards-screen`: `background: var(--paper-2)`. `.idea-card`: raised card, `--r-xl`, padding 36px (26px/22px on phones), entrance `card-in` re-timed to `--dur-3`. `h1` Fredoka 600 `clamp(26px, 4vw, 36px)`. Body 18px Lexend, `--ink`.
- `.cards-foot`: Pip (existing) left, actions right. "Back" = `.btn-ghost`, "Next" = `.btn-spark.btn-lg`. Under 560px actions fill the width (existing rule).

Runner:
- `.runner`: `background: var(--paper)`.
- `.runner-top`: quit `.icon-btn` + `.runner-bar` (D5, 16px) + `.runner-count` (Fredoka 600 15px `--ink-2`). `.runner-combo[data-on]`: a D3 chip in `--spark-soft` / `--spark` that pops when it appears.
- `.runner-prompt`: Fredoka 600 `clamp(22px, 3vw, 28px)`, line-height 1.2. `.runner-again` ("Let's try that one again" label): eyebrow chip in `--sun-soft` / `--sun`.
- `.runner-body`: entrance re-timed to `--dur-3`; horizontal slide of 16px instead of vertical 12px to suggest moving forward (`@keyframes q-in { from { opacity: 0; transform: translateX(16px); } }`).
- Options, tiles, match: D6. Feedback sheet: D7.
- Before checking, `.runner-foot` holds `.runner-hint` (Lexend 15px `--ink-2`) and the disabled-then-enabled "Check" button. When an answer is chosen the button changes from the disabled look to primary; add `transition: background-color var(--dur-2)` on `.runner-cta`.
- `.runner-pip` (fixed, desktop only): keep; he already bounces/tilts via `PipHandle`.

### F3. Lesson complete (`.done-screen` in `lesson-player.tsx`)

Order on screen (already in the markup): burst, Pip, h1, lede, stats, streak line, level row, new badges, actions.
- `.done-screen`: `background: var(--hero-tint)`. `.done-inner`: max-width 520px.
- `.done-pip`: Pip `cheer`; `celebrate` keyframe re-timed to `--dur-5` with `--ease-spring`.
- `.burst span`: colours `--accent`, `--sun-fill`, `--spark-fill`, `--m2`, `--m3` (replace `#34c759` and the `nth-child` colours); 10px pieces, half circles, half rounded squares; travel 180px. Hidden under reduced motion (existing rule).
- `h1`: Fredoka 700 `clamp(36px, 6vw, 52px)`.
- `.done-stats .stat`: three tiles, each a raised card with a coloured 2px outline and edge in its tone and a soft fill:
  - `.stat-xp`: `--sun-soft` fill, outline/edge `--sun-edge`, label `--sun`.
  - `.stat-acc`: `--leaf-soft`, outline/edge `--good`, label `--leaf-ink`.
  - `.stat-time`: `--accent-soft`, outline/edge `--accent`, label `--accent-ink`. (There is no `.stat-time` tone rule today; add it. `.stat-streak` can stay for other callers.)
  - `dd`: Fredoka 700 32px `--ink`. Tiles enter with `card-in` staggered 0 / 80 / 160ms, then the number pops.
- `.done-streak`: D3 streak chip, larger (44px tall, 17px). `.done-combo`: plain caption.
- `.level-row`: `.level-badge` + `.meter-lg` in XP yellow; `.level-up` text Fredoka 700 `--accent-ink` with `pop`.
- `.new-badges li`: D9.
- `.done-actions`: primary first (`.btn-spark.btn-lg.btn-block`), then `.btn-ghost` buttons. On phones the primary button is sticky at the bottom: `position: sticky; bottom: max(12px, env(safe-area-inset-bottom))`.

### F4. Dashboard (`dashboard.tsx`, `.dash*`)

- `.dash-head`: `h1` + lede; Pip (existing, hidden under 900px).
- `.next-up`: the most important card. Raised, `--accent-soft` fill, outline/edge `--accent`; `.next-icon` 48px circle in `--accent` with white icon; `.btn-spark` on the right (full width under 560px).
- `.dash-top`: three raised cards. `.dash-big`: Fredoka 700. `.dash-level` meter in XP yellow. `.tile-xp > svg`: `fill: var(--sun-fill); stroke: var(--sun)`. `.tile-streak > svg`: `fill: var(--spark-fill); stroke: var(--spark)`. `.dash-label`: Lexend 500 15px `--ink-2`.
- `.freezes svg[data-on="true"]`: `color: var(--m2)` (replaces `#32ade6`); `[data-on="false"]`: `color: var(--ink-3); opacity: 1` with `fill: none` (replaces opacity 0.3, which fails contrast).
- `.dash-week .bars`: `.bar` `border-radius: 8px 8px 4px 4px; background: var(--accent-soft)`; `[data-today="true"]`: `background: var(--accent)`; `[data-future="true"]`: dashed `--line-strong` outline. Text labels already carry the values.
- `.dash-modules`: `.skills` rows keep `.meter` in `--good`; `li[data-level="Mastered"] .skill-label { color: var(--leaf-ink); }`.
- `.dash-badges`: D9.
- `.dash-data`: `.danger { color: var(--danger-ink) !important; }` (replaces `#b42318`). `.sample-banner`: `--sun-soft` tinted card, `--ink` text.
- Streak copy guidance for any string edits: state the count, then the next small step ("3 days. One lesson keeps it going."). Never "You'll lose your streak!".

### F5. Practice and review (`practice-session.tsx`, `review-session.tsx`)

- `.review-page .page-head`: standard.
- `.review-panel`: tinted card (D4), padding 48px 24px, with Pip if already rendered. `h2` Fredoka 600. Primary `.btn-spark.btn-lg`.
- `.review-earned`: `color: var(--leaf-ink) !important` (currently `--leaf`, which as text is 4.72:1; the ink version is safer on the tint).
- `.mastery-changes li`: 48px rows with a bottom hairline; `[data-up="true"]` `--leaf-ink`, `[data-up="false"]` `--spark`.
- The in-session UI is the same `Runner`, so F2 applies.

### F6. Flashcards (`flashcards.tsx`, `study.css`)

- `.fc-face`: `border-radius: var(--r-xl); background: var(--surface); box-shadow: inset 0 0 0 2px var(--edge), 0 var(--depth-lg) 0 var(--edge)`. `.fc-back`: `background: var(--paper-warm)`, outline/edge `#f3e3c4` (dark: `--edge`).
- Flip: `transition: transform var(--dur-4) var(--ease-spring-soft)`. Reduced motion: existing cross-fade.
- `.fc-card:focus-visible .fc-face`: `inset 0 0 0 3px var(--accent)` + edge.
- `.fc-kind`: eyebrow chip (D12). `.fc-text`: Fredoka 600 `clamp(22px, 3vw, 30px)`. `.fc-text-sm`: Lexend 400 18px.
- `.fc-tally .fc-pile`: D3 chips; `.fc-learning` in `--spark-soft` / `--spark`, `.fc-known` in `--leaf-soft` / `--leaf-ink`.
- `.fc-actions`: `.fc-no` (outlined, "Still learning") and `.fc-yes` (`--good`, "I know this"), both `.btn-lg`; undo `.icon-btn` between.
- `.study-done`: tinted card with Pip `happy` if present; `.study-win` `--leaf-ink`.

### F7. Match (`match-game.tsx`, `study.css`)

- `.match-card`: `border-radius: var(--r-btn); min-height: 104px; background: var(--surface); box-shadow: inset 0 0 0 2px var(--edge), 0 var(--depth) 0 var(--edge)`; `[data-side="term"]` Fredoka 600 18px; definitions Lexend 500 16px.
- Hover (fine pointer): `background: var(--paper-2)`. Press: C7.
- `[aria-pressed="true"]`: selected look (D6). `[data-miss]`: `--danger-soft` + `--bad` outline/edge + `shake`. `[data-gone]`: scale 0.92 + fade (existing), preceded by a 160ms green flash (`--leaf-soft` + `--good`) if the component sets `data-gone` after a delay; if not, skip the flash.
- `.match-clock`: D3 chip. `.check-row input`: `accent-color: var(--accent)`, 22px.

### F8. Ask Pip (`ask-pip.tsx`, `.tutor*`, `.msg*`, `.pa*`)

- `.tutor-empty`: Pip `wave` 120px above `h1`; `.suggestions button`: option-style buttons (D6 idle) with 16px radius.
- Messages: D12. `.typing i`: `background: var(--accent)`.
- `.tutor-bar`: `background: var(--paper); box-shadow: 0 -2px 0 var(--line)`. Textarea and `.send`: D12, D1.
- `.pa-next`: `.btn-ghost.btn-sm` look. `.tutor-error`: `--danger-soft` with `--danger-ink` text.

### F9. Module, about, docs pages

- `.module-hero`: left copy, right photo with `--r-xl` and a `--edge` bottom edge. `.lesson-row`: raised card, interactive (D4). `.locked-pill`: chip in `--fill` / `--ink-3`.
- `.about-cols .card`, `.brand-tile`, `.prose`, `.doc*`: inherit tokens; headings switch to Fredoka automatically. `.doc-table thead th { background: var(--paper-2); font-family: var(--font-display); }`. Print styles unchanged.

---

## G. Motion

| Interaction | Selector | Properties | Duration | Easing |
|---|---|---|---|---|
| Button / option / tile / node press | `:active` | `transform`, `box-shadow` | 80ms | ease-out |
| Button release | back to rest | same | 80ms | ease-out |
| Hover brightness / background | `:hover` (fine pointer) | `filter`, `background-color` | 120-160ms | ease |
| Card hover lift | `.card-link`, `.lesson-row` | `transform` (-2px) | 160ms | `--ease` |
| Option becomes selected | `[aria-checked="true"]` | colours | 160ms | ease |
| Correct answer | selected option, chip | `pop` (scale 1 → 1.08 → 1) | 420ms | `--ease-spring` |
| Wrong answer | selected option | `shake` (translateX ±5px) | 320ms | `--ease` |
| Feedback sheet in | `.feedback` | `sheet-up` (24px + fade) | 260ms | `--ease-spring-soft` |
| Sheet tint | `.runner-foot` | `background-color` | 160ms | ease |
| Progress bar | `.runner-bar > span`, `.meter > span` | `width` | 420ms | `--ease-spring-soft` |
| Next question in | `.runner-body` | `q-in` (16px + fade) | 260ms | `--ease` |
| Idea card in | `.idea-card` | `card-in` | 260ms | `--ease` |
| Flashcard flip | `.fc-face` | `transform: rotateY` | 420ms | `--ease-spring-soft` |
| Match pair removed | `.match-card[data-gone]` | `opacity`, `transform` | 240ms | `--ease` |
| XP flyer | `.xp-flyer` (JS-positioned) | `transform`, `opacity` | existing | `--ease` |
| Chip pop on XP | `.chip-xp` | `pop` | 420ms | `--ease-spring` |
| Path "Start" flag | `.trail-start` | bob 5px | 1.6s alternate, infinite | `--ease` |
| Current node halo | `.trail-step[data-current] .trail-node::before` | `transform`, `opacity` | 1.8s infinite | ease-out |
| Goal ring | `.goal-fill` | `stroke-dashoffset` | 700ms | `--ease` |
| Celebration Pip | `.done-pip` | `celebrate` | 700ms | `--ease-spring` |
| Confetti | `.burst span` | `transform`, `opacity` | 1050ms | `--ease` |
| Stat tiles | `.stat` | `card-in`, stagger 80ms | 260ms | `--ease` |
| Menu sheet | `.menu-sheet`, `.menu-link` | fade + 12px, stagger 40ms | 260ms | `--ease` |
| Route change | `.route` | fade + 6px | 160ms | `--ease` |
| Pip idle | `.pip-float` | bob 6px | 7s infinite | ease-in-out |
| Home scroll reveals | none | (removed; content is visible on load) | | |

Rules:
- Animate `transform` and `opacity` only, with two exceptions that are small and infrequent: `width` on progress bars and `box-shadow` on press.
- Nothing on the home page animates on load. The hero is static at first paint.
- At most one infinite animation is visible per screen region (path: flag bob + halo count as one group).
- Exits are faster than entrances and do not bounce.

Reduced motion (`@media (prefers-reduced-motion: reduce)`), add one block at the end of `chrome.css`:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 1ms !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important; scroll-behavior: auto !important; }
  .pip-float, .trail-start, .trail-step[data-current] .trail-node::before { animation: none !important; }
  .burst { display: none; }
}
```

- Press states still move (instant). Colour changes still happen (instant). Sheets, cards and questions appear without travel. The flashcard uses the existing cross-fade (give that rule `transition-duration: 160ms !important` so it wins over the global 1ms). Pip does not blink or look at the cursor (already handled in `Pip.tsx`).

---

## H. Build plan

### Phase 1: tokens, fonts, chrome, home page

Outcome: every page picks up the new palette, type and buttons through tokens; header, footer and home are fully redesigned; app screens look coherent but not yet polished.

Files to edit:

1. `src/app/layout.tsx`
   - Replace the `Gelasio` and `Caveat` imports with `Fredoka` and `Lexend`:
     `const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka", display: "swap" });`
     `const lexend = Lexend({ subsets: ["latin"], variable: "--font-lexend", display: "swap" });`
     Put both `.variable` classes on `<html>`.
   - Remove `<IntroOverlay />`, the `INTRO_HEAD_SCRIPT` `<script>` and their import.
   - `viewport.themeColor`: `#ffffff` light, `#131127` dark.
2. `src/app/globals.css`
   - Replace both `:root` token blocks with sections C1-C8 (keep every existing token name; add the NEW ones). Remove `--font-gelasio`, `--font-caveat` references.
   - Update base rules per C3 and C9 (headings, body, selection, caret, focus, scrollbar).
   - Replace the `.btn*` block with D1. Keep `.btn-secondary` / `.chev-link`.
   - Type classes `.t-display`, `.t-h2`, `.t-h3`, `.t-lead`, `.t-caption` per the C3 table.
   - Delete the last rule that forces `--font-ui` on chips and small chrome only if it conflicts; with `--font-ui` now Lexend it is harmless. Add `.chip, .pill, .level-badge, .runner-count, .bar-val, .xp-flyer { font-family: var(--font-display); }` after it.
3. `src/app/chrome.css`
   - Header and nav per D10; delete all `[data-over-hero]` rules.
   - Delete the whole "Intro" section and the `nn-intro*` rules.
   - `.chip*` per D3; `.card*` per D4; `.bubble*` per D12; `.route-bar`, `.xp-flyer`.
   - Move `@keyframes shake` here from `study.css`; redefine `pop` as `50% { transform: scale(1.08); }`; add `sheet-up`, `q-in`.
   - Add the reduced-motion block from section G.
4. `src/app/home-end.css`: footer rules (`.ft*`) per D11. Leave the `pn-`, `fq-`, `cta-` rules alone (used by legacy/lab components).
5. `src/components/brand.tsx`: in `Mark`, change the dot `fill="#e8501f"` to `fill="var(--spark-fill)"`. Nothing else.
6. `src/components/Pip.tsx`: constants only. `INK = "#1c1a3a"`, `ARM = "#d9541a"`, body circle fill `#ff7a33`, cheeks `#ffb48a`, antenna signal stays `#f2b100`. Shape, poses and logic unchanged.
7. `src/components/header.tsx`: no change required. (Optional: remove the now-unused `data-over-hero` attribute.)
8. `src/app/page.tsx`: replace the body with the new home. Remove `Instrument_Serif`, `HomeParticles`, `HomeHero`, `HomeLedger`, and the `home-sky.css` import. Import `./home.css` and render `<div className="hm"><HmHero /><HmFacts /><HmHow /><HmWhy /><HmCourse /><HmTry /><HmFaq /><HmClose /></div>`. Keep `export const instant = false`.

Files to create:

9. `src/app/home.css`: all `.hm*` rules for E1-E8, plus the restyle of `HomeQuestion`'s classes scoped as `.hm .home-sky-sq*` (card, segment bar, options with idle / right / wrong states per D6 using `[data-state]`, tags, feedback strip, "Try again" as `.btn-ghost.btn-sm` look, "Continue in lesson" as `.btn-primary.btn-sm` look).
10. `src/components/home-v3/hm-hero.tsx` (server component): markup per E1. Imports `courseStats`, `first`, `firstLessonHref`, `heroQuestion` from `../home-sky/content`, `HomeQuestion` from `../home-sky/home-question`, `Pip` from `../Pip`.
11. `src/components/home-v3/hm-sections.tsx` (server component): `HmFacts`, `HmHow`, `HmWhy`, `HmCourse`, `HmTry`, `HmFaq`, `HmClose` per E2-E8, using `steps`, `units`, `faq`, `tryQuestion`, `lessonLength` from `content.ts`. All miniatures are `aria-hidden` markup styled in `home.css`; no images, no client JS. (`Pip` is a client component; rendering it from a server component is fine.)

Do not delete: `home-sky.css`, `src/components/home-sky/*` (the lab imports them; `content.ts` and `home-question.tsx` are reused), `src/components/home/*`.

Phase 1 acceptance:
- `/` at 375px, 768px, 1280px: no horizontal scroll; h1 + sub + primary CTA visible without scrolling at 375x667.
- The hero question is answerable by mouse, touch and keyboard (arrow keys, as today).
- View source on `/` contains the h1 text. No canvas, no WebGL, no intro overlay in the DOM.
- Lighthouse (mobile) on `/`: accessibility, best practices, SEO = 100; performance 95 or better. axe: zero contrast failures in light theme.
- Every page still renders with no missing-font fallback serif anywhere (search the CSS for `Georgia`, `--font-gelasio`, `--font-caveat`, `--font-home-serif` outside `home-sky.css` and lab files).
- Tab through header, hero, footer: focus ring always visible.
- Run `graphify update .` after the code changes (repo rule).

### Phase 2: app screens

Outcome: learn path, lesson player, celebration, dashboard and study modes match sections D and F; dark theme verified.

Files to edit:

1. `src/app/path.css`: D8 and F1 (unit colours by `nth-child`, node states, orbit connector, halo, start flag, rail cards, goal ring and picker, rail links).
2. `src/app/site.css`:
   - Shared: `.page-head`, `.meter*` (D5), `.back-link`, `.icon-btn`.
   - Lesson: `.cards-screen`, `.idea-card`, `.runner*`, `.option*`, `.tf*`, `.order-*`, `.tile*`, `.match-*` (D6), `.runner-foot`, `.feedback`, `.fb-*` (D7), `.done-*`, `.burst`, `.stat*`, `.level-*`, `.new-badges` (F3).
   - Medal (D9), dashboard (F4), review/practice (F5), Ask Pip (F8), module/about/docs (F9).
   - Remove every hard-coded colour and replace with tokens. Known literals to find and replace: `#fdf0ec`, `#b42318`, `#2a1a16`, `#ff9a85`, `#9c968c`, `#ebebef`, `#e3e3e8`, `#34c759`, `#32ade6`, `rgb(120 120 128 / 0.2)`. Delete the `@media (prefers-color-scheme: dark)` special cases that only existed to patch those literals.
   - Remove `letter-spacing: -0.012em` / `-0.01em` from heading rules.
3. `src/app/study.css`: F6 and F7 (`.seg` per D2, `.fc-*`, `.match-card`, `.study-done`).
4. `src/components/exercise.tsx`: only if needed, replace entries in `PAIR_COLORS` that fall below 3:1 on white with token values (D6 note). No logic change.
5. `src/components/badge.tsx` (optional, one line): `TONE` map to bright fills per D9.

No changes to: `runner.tsx`, `lesson-player.tsx`, `learn-path.tsx`, `dashboard.tsx`, `flashcards.tsx`, `match-game.tsx`, `practice-session.tsx`, `review-session.tsx`, `progress.tsx`, anything in `packages/core`.

Phase 2 acceptance:
- Walk one full lesson at 375px and 1280px: idea cards → each exercise kind (choice, true/false, order, match) → right and wrong feedback → done screen. The sheet never covers an option; the continue button is reachable by keyboard (it is auto-focused today; keep that).
- `/learn`: all four node states visible using the dashboard's sample-progress toggle; current node has the flag and halo; locked nodes are not focusable links.
- `/dashboard`, `/review`, `/practice`, `/practice/flashcards`, `/practice/match`, `/ask`: no leftover serif, no leftover orange accent, no literal hex outside tokens (`grep -n "#[0-9a-fA-F]\{3,6\}" src/app/site.css src/app/path.css src/app/study.css` should return only the two decorative border tints named in this doc).
- Dark theme (`prefers-color-scheme: dark`): every screen above is legible; axe reports zero contrast failures.
- Reduced motion on: no travel, no bounce, no confetti; all state changes still visible.
- Lighthouse on `/learn` and one `/lesson/[id]`: accessibility 100.
- Run `graphify update .`.

### Appendix: class inventory (for the builders)

- Chrome: `.site-header`, `.header-row`, `.brand-link`, `.main-nav`, `.header-right`, `.stat-chips`, `.chip`, `.chip-streak`, `.chip-xp`, `.nav-start`, `.menu-btn`, `.menu-sheet`, `.menu-links`, `.menu-link`, `.menu-foot`, `.route-bar`, `.xp-flyer`, `.ft`, `.ft-cols`, `.ft-col`, `.ft-h`, `.ft-toggle`, `.ft-chev`, `.ft-list`, `.ft-link`, `.ft-bottom`, `.ft-brand`, `.ft-mark`, `.ft-copy`, `.ft-tag`, `.ft-docs`.
- Buttons: `.btn`, `.btn-primary`, `.btn-spark`, `.btn-leaf`, `.btn-blue`, `.btn-dark`, `.btn-inverse`, `.btn-white`, `.btn-ghost`, `.btn-wrong`, `.btn-sm`, `.btn-lg`, `.btn-block`, `.btn-secondary`, `.chev-link`, `.icon-btn`, `.back-link`, `.link-btn`, `.send`, `.pa-next`.
- Path: `.learn-layout`, `.trail`, `.trail-unit`, `.unit-card`, `.unit-n`, `.unit-tag`, `.unit-side`, `.unit-count`, `.unit-guide`, `.trail-nodes`, `.trail-step` (`[data-current]`, `--x`), `.trail-node` (`[data-status="locked|open|done|check"]`, `--m`), `.trail-check`, `.trail-start`, `.trail-label`, `.trail-title`, `.trail-level`, `.rail`, `.rail-stats`, `.rail-card`, `.rail-sub`, `.goal-row`, `.goal-ring`, `.goal-track`, `.goal-fill`, `.goal-pick`, `.rail-links`.
- Lesson: `.cards-screen`, `.module-step`, `.idea-card`, `.cards-foot`, `.cards-actions`, `.runner`, `.runner-top`, `.runner-bar`, `.runner-count`, `.runner-combo`, `.runner-body` (`[data-verdict="right|wrong"]`), `.runner-again`, `.runner-prompt`, `.runner-pip`, `.runner-foot` (`.is-right`, `.is-wrong`), `.runner-foot-row`, `.runner-hint`, `.runner-cta`, `.feedback`, `.fb-icon`, `.fb-title`, `.fb-xp`, `.fb-answer`, `.fb-explain`, `.fb-note`, `.passage`, `.statement`, `.options`, `.option` (`[aria-checked]`, `:disabled`), `.option-key`, `.tf`, `.tf-option`, `.order`, `.order-line`, `.order-hint`, `.order-bank`, `.tile` (`[data-used]`), `.tile-placed`, `.match`, `.match-help`, `.match-cols`, `.match-tile` (`[aria-pressed]`, `[data-paired]`, `--pair`).
- Done: `.done-screen`, `.done-inner`, `.burst`, `.done-pip`, `.done-stats`, `.stat`, `.stat-xp`, `.stat-acc`, `.stat-time`, `.done-streak`, `.done-combo`, `.done-note`, `.level-row`, `.level-badge`, `.level-up`, `.new-badges`, `.badge-name`, `.badge-desc`, `.done-actions`, `.locked-screen`, `.medal` (`[data-earned]`, `--tone`), `.medal-shape`, `.medal-inner`, `.medal-icon`.
- Dashboard: `.dash`, `.dash-head`, `.sample-banner`, `.dash-sample`, `.next-up`, `.next-icon`, `.next-why`, `.dash-top`, `.dash-level`, `.dash-tile`, `.tile-xp`, `.tile-streak`, `.dash-label`, `.dash-big`, `.dash-sub`, `.freezes`, `.dash-week`, `.week-head`, `.week-empty`, `.goal-meter`, `.bars`, `.bar` (`[data-today]`, `[data-future]`), `.bar-val`, `.bar-day`, `.dash-modules`, `.dash-note`, `.skill-mod`, `.skills`, `.skill-name`, `.skill-label`, `.skill-pct`, `.skill-none`, `.dash-badges`, `.badge-grid`, `.dash-data`, `.data-actions`, `.data-msg`, `.danger`, `.meter`, `.meter-lg`, `.muted`, `.small`.
- Study: `.review-page`, `.review-panel`, `.review-earned`, `.review-actions`, `.practice-result`, `.mastery-changes`, `.study`, `.study-wide`, `.study-head`, `.seg`, `.fc-tally`, `.fc-pile`, `.fc-learning`, `.fc-known`, `.fc-card` (`[data-flipped]`), `.fc-face`, `.fc-front`, `.fc-back`, `.fc-kind`, `.fc-text`, `.fc-text-sm`, `.fc-from`, `.fc-actions`, `.fc-no`, `.fc-yes`, `.study-keys`, `.study-done`, `.study-actions`, `.study-win`, `.match-bar`, `.check-row`, `.match-clock`, `.match-grid`, `.match-card` (`[data-side]`, `[aria-pressed]`, `[data-miss]`, `[data-gone]`).
- Home question (reused): `.home-sky-sq` (`[data-variant]`, `[data-done]`), `-head`, `-lesson`, `-lesson-n`, `-bar` (`span[data-on]`, `[data-now]`), `-count`, `-label`, `-prompt`, `-options` (`button[data-state="idle|right|wrong"]`), `-key`, `-text`, `-tag`, `-feedback`, `-next`, `-go`, `-again`, `-hint`.
- Pip: component `Pip` with `pose` = `idle | wave | think | point | cheer | happy`, `size`, `lookAtCursor`, `className`, `label`; ref handle `react()` and `tilt()`; helper classes `.pip-float`, `.pip-anim-bounce`, `.pip-anim-tilt`.

## Revision, 2026-12-09: logo-led palette

Violet primary on a lilac tint read as generic and came from nowhere in the logo (ink nodes plus an orange goal-dot). Primary is now Pip orange `#FF7A33` (text on it is ink `#1C1A3A`, 6.4:1; white fails at 2.6:1), with Ember `#A93A0A` for orange text, Peach `#FFE3CF` for soft fills and warm paper `#FFF8EE` for the page. Violet `#5B3DF5` is kept as `--select` and means only selected, in progress or focused. Green moved to `#0A7A50` for AA on warm paper. Tokens: `--accent*` (orange), `--on-primary`, `--select*` in `globals.css`.
