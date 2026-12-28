/**
 * TSA documentation data: one source for /copyright-checklist, /sources, /work-log and the PDFs.
 * Rule: never invent entries. Anything only the team can supply is `null` here, rendered on the
 * page as "To be added by the team", and tracked in code with TODO(team) so it can be grepped.
 */

export const TEAM_GAP = "To be added by the team";

export type AssetKind = "Image" | "Font" | "Code library" | "Original work" | "Curriculum reference";

export interface Asset {
  item: string;
  kind: AssetKind;
  creator: string;
  source: string | null;
  license: string;
  licenseUrl?: string;
  howUsed: string;
  /** Permission or licence basis for using it. */
  permission: string;
}

export const ASSETS: Asset[] = [
  {
    item: "The 3D models: 15 lesson and page pictures, their moving versions, the leaf network, the chatbot film and the glass balls in the hero",
    kind: "Original work",
    creator: "Neuronaut team, built and rendered in Blender (Cycles)",
    source: null,
    license: "Ours. Blender is free software (GNU GPL); what you make with it is yours",
    licenseUrl: "https://www.blender.org/about/license/",
    howUsed: "One picture for each of the 12 lessons, plus Review, Practice and Ask Pip, each with a five-second loop; the paper network in the home page's trainer section, which the visitor can show one of four cards; the film that plays as you scroll; and the glass balls of the network in the home page hero. The lesson models, the film and the hero pieces look like ceramic, frosted glass, copper and dark wood; the network in the trainer section looks like cut paper. They are computer graphics, not photographs of real objects. Each model is described in Python code written with Claude Code, an AI assistant, then rendered on our own Mac. No image or video model made any of these. The code is in apps/web/scripts/render.",
    permission: "Original work, AI-assisted. A short note says so wherever a large one appears.",
  },
  {
    item: "The scene pictures: the evening rooms, desk, chip, library, scales and others behind page headings",
    kind: "Image",
    creator: "Made by the Neuronaut team with Z-Image Turbo, an AI image model, on our own Mac",
    source: "https://huggingface.co/Tongyi-MAI/Z-Image-Turbo",
    license: "Model under Apache 2.0",
    licenseUrl: "https://www.apache.org/licenses/LICENSE-2.0",
    howUsed: "Large pictures at the top of pages and between parts of the home page. They look like photographs but the places are not real, and no person appears in them. The prompt, seed and settings of each one are saved in the repo in apps/web/scripts/scenes. Their depth, which lets the camera move into them, was estimated with Depth Anything V2 Small (Apache 2.0).",
    permission: "The licence allows this use. Every page that shows one says it was made with AI.",
  },
  {
    item: "The short moving scenes",
    kind: "Image",
    creator: "Made by the Neuronaut team with Wan 2.2, an AI video model, on our own Mac",
    source: "https://huggingface.co/Wan-AI/Wan2.2-T2V-A14B",
    license: "Model under Apache 2.0",
    licenseUrl: "https://www.apache.org/licenses/LICENSE-2.0",
    howUsed: "Silent loops with a pause button: rain on a window, falling cards, light moving through glass balls, a pencil on a notebook, a library aisle, an empty classroom, a school hallway and a desk by a rainy window. Not real footage. Sped up with Wan2.2-Lightning and enlarged with SeedVR2, both also under Apache 2.0. Prompts and seeds are saved in the repo in apps/web/scripts/clips.",
    permission: "The licence allows this use. Every page that shows one says it was made with AI.",
  },
  {
    item: "The drawing model on the Train page",
    kind: "Original work",
    creator: "Neuronaut team",
    source: null,
    license: "Ours",
    howUsed: "A small convolutional network written in TypeScript (packages/core/src/draw-net.ts). It trains in the visitor's browser on their own drawings; nothing is downloaded or sent.",
    permission: "Original code, AI-assisted; see How we built it.",
  },
  {
    item: "Milky Way and the Earth's horizon at night, photographed from the International Space Station",
    kind: "Image",
    creator: "NASA",
    // TODO(team): add the exact NASA image ID / URL for the ISS Milky Way photo.
    source: null,
    license: "NASA media guidelines (generally not copyrighted)",
    licenseUrl: "https://www.nasa.gov/nasa-brand-center/images-and-media/",
    howUsed: "Background of an earlier home-page hero (1024 and 1920 px, WebP and AVIF). It now appears only in the design lab.",
    permission: "No permission required; NASA asks for credit and no implied endorsement.",
  },
  {
    item: "React Bits Particles background (design lab only)",
    kind: "Code library",
    creator: "David Haz",
    source: "https://reactbits.dev/backgrounds/particles",
    license: "MIT + Commons Clause",
    howUsed: "Animated 3D particle field; was the home-page hero until December 9, 2026, now only in the design lab. Raw WebGL2, no extra packages.",
    permission: "MIT allows use with the licence notice kept. The Commons Clause bars selling software whose value comes mainly from it; Neuronaut is free and sells nothing.",
  },
  {
    item: "Photograph of a classroom",
    kind: "Image",
    creator: "@heyquilia on Unsplash",
    source: "https://unsplash.com/photos/students-in-classroom-with-teacher-presenting-zFSo6bnZJTw",
    license: "Unsplash License",
    licenseUrl: "https://unsplash.com/license",
    howUsed: "The picture at the top of About until December 27, 2026. No longer on any page.",
    permission: "Free to use without permission; the photographer is credited anyway.",
  },
  {
    item: "Source Serif 4 typeface",
    kind: "Font",
    creator: "Frank Grießhammer, Adobe (Google Fonts)",
    source: "https://fonts.google.com/specimen/Source+Serif+4",
    license: "SIL Open Font License 1.1",
    licenseUrl: "https://openfontlicense.org",
    howUsed: "The large headings on every page (weights 500 and 600), self-hosted through next/font, and the words on the tiles in the chatbot film.",
    permission: "Licence allows free use, embedding and self-hosting.",
  },
  {
    item: "IBM Plex Sans typeface",
    kind: "Font",
    creator: "Mike Abbink and Bold Monday, IBM (Google Fonts)",
    source: "https://fonts.google.com/specimen/IBM+Plex+Sans",
    license: "SIL Open Font License 1.1",
    licenseUrl: "https://openfontlicense.org",
    howUsed: "Reading text, buttons and labels on every page (weights 400, 500 and 600), self-hosted through next/font, and the percentages in the chatbot film.",
    permission: "Licence allows free use, embedding and self-hosting.",
  },
  {
    item: "Schibsted Grotesk typeface",
    kind: "Font",
    creator: "Bakken & Bæck and Henrik Kongsvoll (Google Fonts)",
    source: "https://fonts.google.com/specimen/Schibsted+Grotesk",
    license: "SIL Open Font License 1.1",
    licenseUrl: "https://openfontlicense.org",
    howUsed: "The word \"neuronaut\" in the logo only (weight 800), self-hosted through next/font.",
    permission: "Licence allows free use, embedding and self-hosting.",
  },
  {
    item: "Lucide icons",
    kind: "Code library",
    creator: "Lucide contributors",
    source: "https://lucide.dev/",
    license: "ISC License",
    licenseUrl: "https://lucide.dev/license",
    howUsed: "Interface icons (outline style only).",
    permission: "Licence allows use with the copyright notice kept in the package.",
  },
  {
    item: "Next.js, React, zod",
    kind: "Code library",
    creator: "Vercel, Meta and open-source contributors",
    source: "https://www.npmjs.com/",
    license: "MIT License",
    howUsed: "Site framework, UI and input validation.",
    permission: "MIT allows use with the licence notice kept in each package.",
  },
  {
    item: "Anthropic TypeScript SDK",
    kind: "Code library",
    creator: "Anthropic",
    source: "https://www.npmjs.com/",
    license: "MIT License",
    howUsed: "Ask Pip: sends a question and matching lesson text to Claude and streams the answer.",
    permission: "MIT allows use with the licence notice kept in each package.",
  },
  {
    item: "wasm-bindgen, js-sys, web-sys (Rust crates)",
    kind: "Code library",
    creator: "The Rust and WebAssembly working group",
    source: "https://crates.io/crates/wasm-bindgen",
    license: "MIT or Apache-2.0",
    howUsed: "Let our Rust word-planet renderer talk to the browser's WebGL2. That hero has been replaced and its compiled output removed from the site; the Rust source is kept in apps/web/planet.",
    permission: "Dual licence allows use with the notice kept.",
  },
  {
    item: "The word planet (hero 3D model and renderer)",
    kind: "Original work",
    creator: "Neuronaut team",
    source: null,
    license: "Ours",
    howUsed: "Former home-page hero, now replaced: the course's own words on a turning sphere, written in Rust, compiled to WebAssembly, drawn with WebGL2. The code is kept in apps/web/planet.",
    permission: "Original work; see How we built it for which parts were AI-assisted.",
  },
  {
    item: "Pip (mascot) and the Neuronaut mark",
    kind: "Original work",
    creator: "Neuronaut team",
    source: null,
    license: "Ours",
    howUsed: "Brand mark, guide character, and favicon.",
    permission: "Original work.",
  },
  {
    item: "Lesson text and practice questions (12 lessons)",
    kind: "Original work",
    creator: "Neuronaut team",
    source: null,
    license: "Ours",
    howUsed: "All course content. Aligned with the curriculum references below, which are linked and never copied.",
    permission: "Original work; outside frameworks are cited, not reproduced.",
  },
];

ASSETS.push({
  item: "Knowledge tracing (the mastery model's method)",
  kind: "Curriculum reference",
  creator: "Albert Corbett and John Anderson, 1995",
  source: "https://doi.org/10.1007/BF01099821",
  license: "Published research, cited not copied",
  howUsed: "The Bayesian Knowledge Tracing method behind the Skills estimates and Practice. Our code is our own implementation.",
  permission: "Ideas and formulas are not copyrighted; the paper is cited.",
});

export interface LogEntry {
  date: string; // ISO date
  task: string;
  detail: string;
  /** Who did it. null = the team must fill it in. */
  who: string | null;
  /** Minutes spent. null = the team must fill it in. */
  minutes: number | null;
  /** How AI was used, if at all. null = the team must confirm it. */
  ai: string | null;
}

// TODO(team): add names and minutes for every row, plus any work done before 2026-11-20.
export const WORK_LOG: LogEntry[] = [
  {
    date: "2026-11-20",
    task: "Research and plan",
    detail: "Read the 2026-27 Webmaster and Software Development event pages and general rules; wrote RESEARCH_AND_PLAN.md.",
    who: null,
    minutes: null,
    ai: "Claude Code ran parallel research passes and drafted the plan.",
  },
  {
    date: "2026-11-20",
    task: "Course content",
    detail: "Wrote 3 modules and 12 lessons with practice questions in packages/core/src/content.ts.",
    who: null,
    minutes: null,
    ai: null,
  },
  {
    date: "2026-11-20",
    task: "Mascot and mark",
    detail: "Drew Pip and the Neuronaut N mark as SVG components.",
    who: null,
    minutes: null,
    ai: null,
  },
  {
    date: "2026-11-20",
    task: "Hero research and word planet",
    detail: "Researched hero options (docs/hero-research.md), then built the word planet in Rust/WebAssembly (apps/web/planet, files dated 2026-11-20 20:43–20:51) and rendered its stills.",
    who: null,
    minutes: null,
    ai: "Research passes by Haiku agents (see docs/hero-research.md); team to confirm who wrote the renderer.",
  },
  {
    date: "2026-11-26",
    task: "Design review (MiroFish simulation)",
    detail: "Five simulated reviewers (Webmaster judge, Software Dev judge, student, teacher, design critic) graded the site over 8 rounds; the ideas and build prompts reached 9.5/10. Found that the checklist and work-log links returned 404.",
    who: null,
    minutes: null,
    ai: "Claude Code with Haiku agents playing each reviewer; results in apps/web/docs/mirofish-grade.md.",
  },
  {
    date: "2026-11-26",
    task: "Compliance pages",
    detail: "Added Copyright checklist, Work log, Sources, How we built it and Design decisions pages and their PDFs; corrected the privacy page (what Ask Pip sends, 13+) and the font credits; added sources to every lesson page. No AI-practice label was needed: the practice API is not used anywhere in the interface.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code).",
  },
  {
    date: "2026-11-26",
    task: "Home page rebuild and testing",
    detail: "Rebuilt the home page as five sections (hero, your course, one lesson step by step with real screenshots, live Ask Pip, questions people ask) and added a dark theme. Tests on the production build: Lighthouse accessibility 100 on home, work log, how we built it and copyright checklist (one link-contrast issue found and fixed); best practices and SEO 100. Mobile LCP with 4x CPU slowdown and slow 4G: 5.5 s before, 2.73 s after (2.68 s with reduced motion), still above the 2.5 s goal; CLS 0. Ask Pip homework tests not run yet: no API key on the test machine.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code); measurements from Chrome DevTools.",
  },
  {
    date: "2026-11-26",
    task: "Learning engine for Software Development",
    detail: "Added a mastery model (Bayesian Knowledge Tracing with a 21-day forgetting curve), adaptive Practice that picks questions from the weakest lessons, a \"Do this next\" recommendation and a Skills view on the dashboard. Save format moved to version 2 with a migration. Engine tests went from 7 to 28 and found two merge bugs, both fixed. Removed an unused AI practice-question route.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code); five AI role-play reviewers suggested the changes.",
  },
  {
    date: "2026-11-26",
    task: "Review rounds 2-3, security and speed",
    detail: "Fixed what three review rounds found. Practice now counts as review for due questions. Mastery has a 3-day grace before fading. The week chart and week total use the same Monday-to-Sunday window. A merge can no longer bring back a mastered question. A wrong answer marks the picked option, and \"Show me the answer\" appears after a second try. Ask Pip's lesson search moved into the tested engine and gained word stemming, after a test showed \"sources\" didn't match \"source\". Security: the Ask Pip rate limit no longer trusts a header the visitor can set, and a site-wide cap limits API cost. Engine tests: 40. Mobile LCP with 4x CPU slowdown and Slow 4G, after a smaller 720 px phone poster: 2.31 s and 2.46 s on two runs, under the 2.5 s goal (was 2.73 s).",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code); measurements from Chrome DevTools.",
  },
  {
    date: "2026-11-26",
    task: "Home page redesign",
    detail: "Explored five home page directions in a local design lab, chose Night sky, then compared three body layouts and chose Ledger.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code).",
  },
  {
    date: "2026-11-26",
    task: "Home page hero",
    detail: "Home page hero: compared three ready-made 3D backgrounds in the design lab and chose React Bits Particles. The three were React Bits Galaxy, React Bits Particles and a react-three-fiber star field (about 250 KB more JavaScript); the star field and its packages were removed.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code); Haiku agents searched component libraries and 3D tools and tried the options in the lab.",
  },
  {
    date: "2026-12-09",
    task: "Hero redesign and animation fixes",
    detail: "Rebuilt the home hero as a split layout: the pitch on the left, and on the right the real first question of lesson 1 as a lesson-player card you can answer in place (radio group with arrow keys, right and wrong shown with icons and words, nothing saved). The lower \"Try a question\" section now uses a question from Unit 3 so the page doesn't repeat itself. Fixed the intro: the logo flew over the legible headline; now the intro stays opaque until the logo has reached the nav, and the headline is painted underneath from the first frame (Lighthouse always loads as a first visit, so a hidden headline cost 2 s of LCP) with only a small transform lift. The whole intro is about 1 s instead of 2.35 s and shows a skip hint. The particle background now starts when the browser is idle and compiles its shaders without blocking the main thread (KHR_parallel_shader_compile), which removed about 260 ms of blocking time. On software-only WebGL (no GPU, as in headless test browsers), 2 or fewer CPU cores, or Save-Data, the particles draw one still frame instead of animating on the CPU; PageSpeed desktop had measured 14.8 s of blocking time from that. Ledger rows slide in with CSS scroll-driven animations where supported. On the home page the scrolled header stays dark and its start button matches the hero. Styles are now inlined in the HTML. Production build, mobile, 4x CPU slowdown and Slow 4G, first visit with the intro: LCP 784 ms (was 2.47 s on a repeat visit), TBT 0 ms, CLS 0. Lighthouse accessibility, best practices and SEO 100 on mobile and desktop.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code). Research by a Claude Fable agent; the plan was graded by a MiroFish simulation (five Haiku reviewer personas, 2 rounds, 5.6 to 6.8 average, verdict \"build\" with conditions that were applied). Measurements from Chrome DevTools.",
  },
  {
    date: "2026-12-09",
    task: "Full UI redesign (v3, \"Daylight mission control\")",
    detail: "Redesigned the whole site as a bright, playful learning app after studying how top learning products work (Duolingo, Brilliant, Khan Academy, Quizlet, Synthesis and others; research and spec in apps/web/docs/design-v3.md). Patterns adopted, not brand identity: our own violet palette, Fredoka and Lexend fonts, and Pip as the mascot. New: buttons, answer options and path nodes with a pressable bottom edge; a tinted feedback sheet after each answer; colour that always means one thing (green right, red not quite, yellow XP, tangerine streak); a home page with Pip and the answerable lesson-1 question in the hero; a path coloured by unit with a halo on the current lesson; a lesson-complete screen with XP, accuracy and time tiles. Removed: the dark particle hero and the logo intro animation (both kept in the repo; the particles are in the design lab). The phone menu no longer uses an animation library.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code). Research, design spec and both build phases by Claude Fable agents; reviewed and tested by Claude Code.",
  },
  {
    date: "2026-12-09",
    task: "One-screen hero, logo-led palette and a scroll story",
    detail: "Studied cinematic AI product sites (Linear, OpenAI, Perplexity, Cursor) and tutoring sites (Khanmigo, Synthesis Tutor, Brilliant, Varsity Tutors, Wyzant). Changed the palette: the violet-on-lilac look came from no part of the logo, so Pip's orange (the logo's goal-dot) is now the primary colour on warm paper, with ink text on orange buttons; violet now only means selected, in progress or focused. The hero fits one screen on desktop (checked at 1024x768, 1280x720, 1440x900 and 1920x1080) and is a lit stage: the question card swings in from depth, a light sweeps across it, Pip drops in on an orbit, the stage tilts toward the pointer and separates into depth layers as you scroll away. The three-card \"How it works\" section is now a scroll story: one lesson screen stays pinned and switches between reading the idea, answering the question and reviewing it later as each step scrolls past. Later sections rise into place with scroll-driven animations (transform only, so text keeps full contrast). All motion stops under reduced motion. Production build, mobile, 4x CPU and Slow 4G: LCP 1.0 s, CLS 0; Lighthouse accessibility, best practices and SEO 100 on mobile and desktop.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code). Site research and palette (with computed contrast ratios) by a Claude Fable agent; built and measured by Claude Code.",
  },
  {
    date: "2026-12-09",
    task: "Redesign v4, \"Show your work\" (phase A: tokens, fonts, shared pieces, home page)",
    detail: "Rebuilt the look around a student's notebook (rules in DESIGN.md): flat cool paper, white quad-ruled sheets with a red margin line, red-pen marks, highlighter swipes, one taped-in archival photo and Pip as a sticker. New palette (ink, graphite, Pip orange, red pen, highlighter, ballpoint blue, one green for right answers), light only; the old colour names are kept as aliases so the app screens still work. New typefaces: Schibsted Grotesk for headings, Atkinson Hyperlegible Next for text, Shantell Sans for handwritten notes and Atkinson Hyperlegible Mono for letter keys. New header and footer. New home page: a hero with the real first question of lesson 1.1 and a 1960 U.S. Navy photo of the Mark I Perceptron, a fine / not fine honor code, a three-step walkthrough of a lesson, the whole course as a table of contents, an example Ask Pip conversation, a seven-day review planner, a note on why we made it, and the FAQ. Removed from the home page: the lit stage, pointer tilt, floating chips, four-point stars, scroll reveals and the facts strip.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code): design rules written from the owner's brief; built, screenshot-checked and contrast-checked by a Claude Fable agent.",
  },
  {
    date: "2026-12-10",
    task: "Redesign v6, \"Editorial coursebook\" (home page, lesson page, header, footer, style guide)",
    detail: "Rebuilt the home page, the lesson page and the site header and footer from the owner's brief (rules in DESIGN.md, \"v6\"), keeping the copy. New tokens and a style guide at /styleguide first: a warm off-white page, near-black ink, one ink-blue accent, hairlines instead of shadows, an 8px spacing scale, Source Serif 4 for the wordmark and large headings and IBM Plex Sans for everything else. Home: a split hero with a playable mini lesson 1.1 and \"What brings you here?\" chips that point the start button at the right first lesson; a ruled stats strip; Learn / Practice / Ask Pip as keyboard-operable tabs over real UI; three numbered unit cards with open, done and locked lessons from saved progress; the honor code on a dark section; an example review week; an FAQ accordion; \"Where to next\". Lesson: a 680px reading view where idea cards and check-yourself questions stack down the page, a progress bar on top, one button pinned to the bottom and Pip in a side drawer; quiz logic, XP and the review schedule are unchanged. The other pages keep the notebook look under the new header and footer. Checked at 375, 390, 768, 1280, 1440 and 1600px with no horizontal overflow. Production build, phone profile (4x CPU, Slow 4G): LCP 0.9 s, CLS 0.00, longest task about 120 ms; Lighthouse accessibility, best practices and SEO 100 on phone and desktop for /, /styleguide, a lesson, /start and /learn.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code): built, screenshot-checked, contrast-checked and measured by a Claude Fable agent from the owner's written brief.",
  },
  {
    date: "2026-12-24",
    task: "Redesign v7, a smarter Ask Pip, and a model you train yourself",
    detail: "Ask Pip: four ways to ask (Explain, Hint, Quiz me, Teach Pip), follow-up suggestions, and matching lesson text shown when the AI is unavailable. Its lesson search now handles follow-ups such as \"why?\" by reading the recent questions. On 66 questions we tuned it with, the right lesson came first 57 times, up from 31; on 12 questions kept aside it was 7, up from 6, so the gain on new wording is small. The server now talks to Claude through Anthropic's own library only, and stops the request when a student presses Stop. New Train page: a small image model learns from the visitor's own drawings inside the browser, and a \"Break it\" test shows what happens when a group is left out. Pictures: 15 cut-paper models made with Z-Image Turbo, an AI image model running on our own Mac; prompts and settings are saved in the repo. Every page was redesigned and checked at ten screen sizes from 320 to 2560 pixels wide, including a phone on its side: no sideways scrolling and no touch target under 44 pixels. Fixed: a matching question could be marked wrong when two tiles had the same words; Quit did nothing in Practice and Review; a backup imported while the sample was showing was lost. Memory: after 30 trips around four pages the browser's script memory levelled off near 6 MB. Removed unused photos, one font and one code library.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code): built, tested and measured by Claude agents from the owner's request. The pictures were generated by AI.",
  },
  {
    date: "2026-12-27",
    task: "Redesign v8: 3D paper models, moving pictures and a film you scroll through",
    detail: "Replaced the 15 pictures made with an image model by 3D paper models of our own, built and rendered in Blender from Python code. Each lesson's picture now has a five-second loop that plays only while it is on screen, with a pause button. New home page hero: a paper neural network that sorts a leaf; it takes the place of the canvas field. New section, \"What happens inside a chatbot\": a film of a five-step explanation, played by scrolling, with captions and Back and Next buttons. With reduced motion, data saving or no JavaScript it is five still pictures with the same words. The prompt check moved to its own section. Corrected lesson 1.3's first question to say a likely next token is picked, matching the lesson's own card. Memory: rendering went from about 12 GB to about 3 GB at the same speed.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code): scenes, page code and captions written, rendered and tested by Claude agents from the owner's request.",
  },
  {
    date: "2026-12-27",
    task: "Finishing pass: one column, one type scale, one light",
    detail: "Every page, the header and the footer now share the same left and right edge; before, the header and the page were up to 240 pixels apart on wide screens. Text uses four main sizes plus the page title, and spacing sits on an 8-pixel grid with a 4-pixel half step. One orange button at the top of a page: the header's copy waits as an outline until you scroll. Shadows fall down and to the right, tinted midnight, like the light in the 3D pictures. The frosted-glass header became solid paper, and page bands show the edges of stacked sheets. Link previews drawn for the home page, the units and the lessons. Error messages say what went wrong. The home picture is asked for earlier and is smaller on a phone: on a slowed-down test phone it appears after about 0.9 seconds, from 1.5.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code): audited, changed and tested by a Claude agent from the owner's request.",
  },
  {
    date: "2026-12-27",
    task: "A home page hero you can try",
    detail: "Rebuilt the top of the home page. The visitor picks one of four cards, maple, pine, oval or star, and the paper network shows signals passing from layer to layer until one of three answers lights up, with the answer in words beside the cards. It has only learned three leaves, so it calls the star a maple leaf, and the page says that is wrong. It is an animation we rendered ahead of time in Blender, not a live model. All four cards are in one clip, which stops at each answer so it can be read. On wide screens the headline runs across the top and the network fills the right two thirds; phones get a square picture of their own with the cards under it. With reduced motion, data saving or no autoplay the buttons change a still picture; without JavaScript there is only the picture.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code): scene, page code and words written and rendered by Claude agents from the owner's request.",
  },
  {
    date: "2026-12-27",
    task: "Home page grouped by unit, and a prompt builder",
    detail: "Put the home page in the order of the course: the syllabus first, then one part for each unit with something to try, then how lessons and review work. Unit 1 has the chatbot film and the image trainer; Unit 3 has the prompt check and the honor code. Unit 2 had nothing on the home page, so it got a prompt builder: switch on a role, context and a format, and read what each one adds, using lesson 2.1's own example. It runs in the page and calls no AI model. Removed the logo screen that covered the first page of a visit.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code): layout, code and words written by Claude from the owner's request.",
  },
  {
    date: "2026-12-27",
    task: "A centred hero about the course, a new menu, and motion on every page",
    detail: "The home page now opens with one centred column that fits one screen. Under the headline the visitor finishes a prompt one piece at a time: a paper network scores what could come next, they pick, and the finished prompt is judged by the same rules as the prompt check. The scores are examples and the page says so; no AI model is called. The network is drawn with HTML and SVG. The leaf network from the earlier hero moved to the section about training an image model. The menu went from seven links to four, with panels for the units and the ways to practise. Added movement that answers an action or explains something across the home page and the inner pages, all of it off under reduced motion.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code): designed, written and tested by Claude agents from the owner's request.",
  },
  {
    date: "2026-12-27",
    task: "Redesign v10: a camera that travels, realistic pictures and the loading animation",
    detail: "The loading animation is back: the N draws itself, then flies into the header as the page opens. It plays once in full on each page load and never when moving between pages. Added realistic pictures of one school evening, made with Z-Image Turbo on our own Mac, and a few short moving scenes made with Wan 2.2. Each picture has a depth map, so scrolling moves the camera into it, and on the home page one scene leads into the next part to try. The hero's network is now glass and copper on a table in one of those rooms. The chatbot film was rendered again in Blender with the same materials. Inner pages open with a picture too. Every page that shows an AI-made picture says so. With reduced motion everything is still, and without JavaScript all the content is there.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code): directed, built and tested by Claude agents from the owner's request. The scene pictures and clips were generated by AI.",
  },
  {
    date: "2026-12-28",
    task: "Smooth scrolling at any speed",
    detail: "Scrolling fast could freeze the moving pictures for good: the page gave a picture's graphics context back to the browser, then mistook that for a failure. Fixed, and rebuilt so it cannot come back: all moving pictures now share one context. The chatbot film keeps a small copy of every frame ready, so a fast scroll shows the right moment and sharpens after. Its captions wait until the film slows down. Videos start only when scrolling slows, two at most. Moving between lessons no longer shows a loading screen in between. Rows in the honor code section no longer open when the page scrolls under a resting mouse, which moved the text. Added a stress test that flicks, jumps and reverses through the pages and looks for frozen or blank pictures.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code): found, fixed and tested by Claude agents from the owner's report.",
  },
  {
    date: "2026-12-28",
    task: "New lesson pictures and moving scenes",
    detail: "All 15 lesson and page pictures and their five-second loops were built and rendered again in Blender, in ceramic, copper, glass and dark wood, so they match the film and the hero instead of looking like cut paper. Each still shows the same idea as before. Three new moving scenes made with Wan 2.2 on our own Mac: a classroom at the top of unit 3, a hallway on the page-not-found page and a desk at the top of Ask Pip. The older moving-camera clips showed a double image where they looped; they now move forward, slow to a stop and move back.",
    who: null,
    minutes: null,
    ai: "AI-assisted (Claude Code): scenes written, rendered and checked by Claude agents from the owner's request. The moving scenes were generated by AI.",
  },
];
