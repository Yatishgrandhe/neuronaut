# Lesson pictures

Every picture in `public/art` was made with AI, on our own Mac. Nothing was sent to an online image service.

- Model: Z-Image Turbo by Tongyi-MAI, Apache-2.0, https://huggingface.co/Tongyi-MAI/Z-Image-Turbo
- Weights used: the 8-bit MLX conversion by MFlux-Community, Apache-2.0, https://huggingface.co/mflux-community/z-image-turbo-mflux-q8
- Program: `mflux-generate-z-image-turbo` (mflux 0.25.0), offline
- Prompt, seed, size and steps for each picture: `prompts.json`
- Colour: `grade.mjs` shifts the navy ground to the site's midnight and takes the lavender tint out of the white paper. Shapes are not retouched.

## Make them again

```bash
export MFLUX_BIN=/path/to/mflux-generate-z-image-turbo   # if it is not on your PATH
export ART_OUT=~/neuronaut-art                           # raw PNGs, kept out of the repo
node generate.mjs --only f1-what-is-ai                   # no --only: all of them
node generate.mjs --only f1-what-is-ai --seeds 21,22     # try other seeds
node encode.mjs --only f1-what-is-ai                     # writes public/art/{id}-{480,960,1440}.{avif,webp}
```

To change a picture, edit its prompt, try seeds, put the chosen seed in `prompts.json`, encode, look at it at
480 px, and update its alt text in `packages/core/src/art.ts`.

## Memory

`generate.mjs` makes one picture per process and holds a lock, so two never run together. It waits until 40% of memory
is free and stops the run if free memory falls under 20% (`ART_START_FREE`, `ART_STOP_FREE`). Set `ART_QUEUE` to a
wrapper command to share a queue with other heavy jobs. Seconds, peak and lowest free memory go to `runs.jsonl` in `ART_OUT`.

Measured on an M5 Max with 36 GB at 1248x832, 9 steps: `--ssd-stream` (on in `prompts.json`) peaks at 3.2 GB and takes
about 20 to 26 seconds. Without it the peak is 8.9 GB for about the same time.

The 1440 files are a 1.15x enlargement of the 1248 px originals.
