# AI use record (for the chapter advisor)

Taken from the website's own records on 2026-12-28, when the notes were removed from the site.
The advisor reports AI use to TSA. "Not recorded" means the team still has to confirm it.

## By part

| Part | How AI was used |
|---|---|
| Research and event rules | Claude Code ran research passes and drafted the plan. |
| Lesson text and questions | Not recorded |
| Learning engine (mastery, review, practice) | Written with Claude Code, with automated tests. |
| Word planet renderer (Rust/WebAssembly), no longer on the home page | Not recorded |
| Site code and design | Built with Claude Code. |
| 3D pictures, loops and film | The Blender scenes are Python code written with Claude Code, then rendered on our own computer. |
| Scene pictures and moving scenes | Generated on our own computer: pictures with Z-Image Turbo, short clips with Wan 2.2. Claude Code wrote the prompts and chose the results. |
| Design review | AI role-play (not real judges): Haiku agents acted as five reviewers. |

## Pictures and code

- **The 3D models: 15 lesson and page pictures, their moving versions, the leaf network, the chatbot film and the glass balls in the hero** Neuronaut team, built and rendered in Blender (Cycles). One picture for each of the 12 lessons, plus Review, Practice and Ask Pip, each with a five-second loop; the paper network in the home page's trainer section, which the visitor can show one of four cards; the film that plays as you scroll; and the glass balls of the network in the home page hero. The lesson models, the film and the hero pieces look like ceramic, frosted glass, copper and dark wood; the network in the trainer section looks like cut paper. They are computer graphics, not photographs of real objects. Each model is described in Python code written with Claude Code, an AI assistant, then rendered on our own Mac. No image or video model made any of these. The code is in apps/web/scripts/render.
- **The scene pictures: the evening rooms, desk, chip, library, scales and others behind page headings** Made by the Neuronaut team with Z-Image Turbo, an AI image model, on our own Mac. Large pictures at the top of pages and between parts of the home page. They look like photographs but the places are not real, and no person appears in them. The prompt, seed and settings of each one are saved in the repo in apps/web/scripts/scenes. Their depth, which lets the camera move into them, was estimated with Depth Anything V2 Small (Apache 2.0).
- **The short moving scenes** Made by the Neuronaut team with Wan 2.2, an AI video model, on our own Mac. Silent loops with a pause button: rain on a window, falling cards, light moving through glass balls, a pencil on a notebook, a library aisle, an empty classroom, a school hallway and a desk by a rainy window. Not real footage. Sped up with Wan2.2-Lightning and enlarged with SeedVR2, both also under Apache 2.0. Prompts and seeds are saved in the repo in apps/web/scripts/clips.
- **Drawing model on the Train page, and the word planet:** original code, AI-assisted.
- **Ask Pip:** answers and quiz questions are written live by Claude (Anthropic). This is still labelled on the site.

## By work log entry

| Date | Task | How AI was used |
|---|---|---|
| 2026-11-20 | Research and plan | Claude Code ran parallel research passes and drafted the plan. |
| 2026-11-20 | Course content | Not recorded |
| 2026-11-20 | Mascot and mark | Not recorded |
| 2026-11-20 | Hero research and word planet | Research passes by Haiku agents (see docs/hero-research.md); team to confirm who wrote the renderer. |
| 2026-11-26 | Design review (MiroFish simulation) | Claude Code with Haiku agents playing each reviewer; results in apps/web/docs/mirofish-grade.md. |
| 2026-11-26 | Compliance pages | AI-assisted (Claude Code). |
| 2026-11-26 | Home page rebuild and testing | AI-assisted (Claude Code); measurements from Chrome DevTools. |
| 2026-11-26 | Learning engine for Software Development | AI-assisted (Claude Code); five AI role-play reviewers suggested the changes. |
| 2026-11-26 | Review rounds 2-3, security and speed | AI-assisted (Claude Code); measurements from Chrome DevTools. |
| 2026-11-26 | Home page redesign | AI-assisted (Claude Code). |
| 2026-11-26 | Home page hero | AI-assisted (Claude Code); Haiku agents searched component libraries and 3D tools and tried the options in the lab. |
| 2026-12-09 | Hero redesign and animation fixes | AI-assisted (Claude Code). Research by a Claude Fable agent; the plan was graded by a MiroFish simulation (five Haiku reviewer personas, 2 rounds, 5.6 to 6.8 average, verdict "build" with conditions that were applied). Measurements from Chrome DevTools. |
| 2026-12-09 | Full UI redesign (v3, "Daylight mission control") | AI-assisted (Claude Code). Research, design spec and both build phases by Claude Fable agents; reviewed and tested by Claude Code. |
| 2026-12-09 | One-screen hero, logo-led palette and a scroll story | AI-assisted (Claude Code). Site research and palette (with computed contrast ratios) by a Claude Fable agent; built and measured by Claude Code. |
| 2026-12-09 | Redesign v4, "Show your work" (phase A: tokens, fonts, shared pieces, home page) | AI-assisted (Claude Code): design rules written from the owner's brief; built, screenshot-checked and contrast-checked by a Claude Fable agent. |
| 2026-12-10 | Redesign v6, "Editorial coursebook" (home page, lesson page, header, footer, style guide) | AI-assisted (Claude Code): built, screenshot-checked, contrast-checked and measured by a Claude Fable agent from the owner's written brief. |
| 2026-12-24 | Redesign v7, a smarter Ask Pip, and a model you train yourself | AI-assisted (Claude Code): built, tested and measured by Claude agents from the owner's request. The pictures were generated by AI. |
| 2026-12-27 | Redesign v8: 3D paper models, moving pictures and a film you scroll through | AI-assisted (Claude Code): scenes, page code and captions written, rendered and tested by Claude agents from the owner's request. |
| 2026-12-27 | Finishing pass: one column, one type scale, one light | AI-assisted (Claude Code): audited, changed and tested by a Claude agent from the owner's request. |
| 2026-12-27 | A home page hero you can try | AI-assisted (Claude Code): scene, page code and words written and rendered by Claude agents from the owner's request. |
| 2026-12-27 | Home page grouped by unit, and a prompt builder | AI-assisted (Claude Code): layout, code and words written by Claude from the owner's request. |
| 2026-12-27 | A centred hero about the course, a new menu, and motion on every page | AI-assisted (Claude Code): designed, written and tested by Claude agents from the owner's request. |
| 2026-12-27 | Redesign v10: a camera that travels, realistic pictures and the loading animation | AI-assisted (Claude Code): directed, built and tested by Claude agents from the owner's request. The scene pictures and clips were generated by AI. |
| 2026-12-28 | Smooth scrolling at any speed | AI-assisted (Claude Code): found, fixed and tested by Claude agents from the owner's report. |
| 2026-12-28 | New lesson pictures and moving scenes | AI-assisted (Claude Code): scenes written, rendered and checked by Claude agents from the owner's request. The moving scenes were generated by AI. |
| 2026-12-29 | A hero you draw in | AI-assisted (Claude Code): designed, written, trained and tested by Claude from the owner's request. |
| 2026-12-30 | Ask Pip rebuilt as a chat | AI-assisted (Claude Code): researched, designed, written and tested by Claude agents from the owner's request. |
| 2026-12-31 | Centred hero, a better trained network and a smoother film | AI-assisted (Claude Code): researched, designed, written, trained, rendered and tested by Claude agents from the owner's request. |
