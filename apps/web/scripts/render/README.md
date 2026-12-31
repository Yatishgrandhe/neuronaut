# The 3D pictures, loops and film

Every lesson picture, the moving version of each one, the home page's loose hero pieces and the "What happens
inside a chatbot" film are small models built and lit in Blender 5.3 and rendered on our own Mac with Cycles.
The lesson pictures, the film and the hero pieces are glazed ceramic, frosted glass, copper and dark oiled wood
under one warm lamp.
The models are Python code, written with Claude Code (AI). No image or video model made any of the pixels.

| File | What it does |
|---|---|
| `paper.py` | Easing, outlines and the render settings (and the older paper kit) |
| `studio.py` | The lesson pictures' kit: materials, shapes, the room and a drifting camera, on top of `film.py` |
| `scenes.py` | One looping scene per lesson, plus review, practice and ask |
| `film.py` | The scroll film: the table, the room, the materials and one camera (keyframes for wide and tall) |
| `pieces.py`, `pieces.mjs` | The hero pieces in `public/hero`: three balls, two cards and a contact shadow |
| `big.py` | The older paper hero loop |
| `render.py` | Renders one scene; finished frames are skipped, so a stopped run carries on |
| `look.py`, `post.py` | One frame of several scenes (look tests and stills); the halo, shade and vignette laid on after |
| `artq.sh` | Renders, finishes and publishes the lesson pictures |
| `all.sh` | Renders everything into `out/` (not in the repo), one job at a time |
| `encode.mjs` | Turns the frames into the files in `public/art`, `public/hero` and `public/film` |

```bash
./all.sh                  # about two hours on an M5 Max
node encode.mjs           # or one part: stills, hero, film, loops
```

The lesson pictures go through `artq.sh`, which queues behind the GPU lock and this Mac's shared memory gate:

```bash
./artq.sh stills && ./artq.sh publish stills   # 1440x960, 224 samples
./artq.sh loops && ./artq.sh publish loops     # 120 frames each, 1080x720, 48 samples, 24 fps
```

Raw frames are in `out/art-raw`, finished ones in `out/art`, encoded files in `out/art-new`; `publish` copies to
`public/art` only when all fifteen are there. After changing a model, delete its frames in `out/art-raw` first.
`t = 0` is the still; the camera drifts and every motion returns to it, so each loop is seamless. Each loop file has
a size budget in `encode.mjs`.

The film is 480 frames wide (1600x900) and tall (800x1000), 56 samples, denoised: about 2 to 3 s a frame.
Its five captions sit at fixed places in the take (`home-v6/film.tsx`), so keep those beats where they are.
To look at single frames first:

```bash
blender -b -P render.py -- film /tmp/look 1600 900 48 480 0,82,182,292,372,464   # TALL=1 and 800 1000 for tall
```

The hero pieces take a few seconds:

```bash
blender -b -P pieces.py -- out/pieces && node pieces.mjs out/pieces
```

The cards are 1200x466 and can be stretched as a CSS border image: `border-image-slice: 112 112 140 112 fill`.

After changing a scene, look at the result at 480 px and update its alt text in `packages/core/src/art.ts`.

**Memory.** Cycles sizes its work buffer for an idle machine. `all.sh` cuts it to an eighth and the
noise filter runs on the CPU, which took a render from about 12 GB to about 3 GB at the same speed. Every ten frames
`render.py` checks free memory: under 25% it waits, and it carries on at 35%.

**Fonts.** The words in the film are set in Source Serif 4 and IBM Plex Sans. Both are under the SIL Open
Font License 1.1; the licences are in `fonts/`.
