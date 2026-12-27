# The 3D pictures, loops and film

Every lesson picture, the moving version of each one, the home page's hero and the "What happens inside a
chatbot" film are small paper models built and lit in Blender 5.3 and rendered on our own Mac with Cycles.
The models are Python code, written with Claude Code (AI). No image or video model made any of the pixels.

| File | What it does |
|---|---|
| `paper.py` | The kit: card, strips, text, lights, the table, easing |
| `scenes.py` | One looping scene per lesson, plus review, practice and ask |
| `big.py` | The hero loop and the scroll film |
| `render.py` | Renders one scene; finished frames are skipped, so a stopped run carries on |
| `all.sh` | Renders everything into `out/` (not in the repo), one job at a time |
| `encode.mjs` | Turns the frames into the files in `public/art`, `public/hero` and `public/film` |

```bash
./all.sh                  # about two hours on an M5 Max
node encode.mjs           # or one part: stills, hero, film, loops
```

After changing a scene, look at the result at 480 px and update its alt text in `packages/core/src/art.ts`.

**Memory.** Cycles sizes its work buffer for an idle machine. `all.sh` cuts it to an eighth and the
noise filter runs on the CPU, which took a render from about 12 GB to about 3 GB at the same speed. Every ten frames
`render.py` checks free memory: under 25% it waits, and it carries on at 35%.

**Fonts.** The words in the film are set in Source Serif 4 and IBM Plex Sans. Both are under the SIL Open
Font License 1.1; the licences are in `fonts/`.
