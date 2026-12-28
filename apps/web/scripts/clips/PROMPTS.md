# Moving scenes: models, licences, prompts

Made on our own Mac on 2026-12-27. They are AI-made clips, not footage of real places.

## Models

| Step | Model | Licence on the model card |
| --- | --- | --- |
| Text to video | [Wan 2.2 T2V A14B](https://huggingface.co/Wan-AI/Wan2.2-T2V-A14B) (run locally in MLX, 4-bit) | Apache 2.0. The card claims no rights over generated content and sets use restrictions. |
| 4-step speed-up | [Wan2.2-Lightning](https://huggingface.co/lightx2v/Wan2.2-Lightning), LoRA `T2V-A14B-4steps-lora-rank64-Seko-V2.0` | Apache 2.0 |
| Upscale | [SeedVR2 3B](https://huggingface.co/ByteDance-Seed/SeedVR2-3B) through `mflux-upscale-seedvr2` | Apache 2.0. The weights repo mflux downloads, [numz/SeedVR2_comfyUI](https://huggingface.co/numz/SeedVR2_comfyUI), is also tagged Apache 2.0. |

Licences were read from the model cards' pages; the full licence files were not opened.

## How they were made

- 832x480, 81 frames at 16 fps, 4 steps. Spec with every prompt and seed: `shots.json`.
  Render: `~/wan22/go.sh scripts/clips/shots.json <id>` (one shot per `lockf -k /tmp/nn/gpu.lock`).
- Finish: `python3 scripts/clips/finish.py <name> <id>`: drop the first 4 noisy frames, SeedVR2 to 928 lines,
  play 1.25x slower, motion-interpolate to 24 fps, 1600x900, saturation 0.9, 0.8 s cross-dissolve into the loop,
  light grain, VP9 and H.264 under 1.5 MB, no audio. Posters are the loop's first frame.

## Clips used

| File | Shot | Seed | Note |
| --- | --- | --- | --- |
| clip-neurons | neurons_c | 41 | neurons_a was rejected: no light travelled between spheres. |
| clip-rain | rain_a | 22 | Ends at raw frame 62 (`--end 62`), before a car drives past. |
| clip-cards | cards_d | 88 | cards_a was rejected: the falling cards merged into each other. |
| clip-pencil | pencil_a | 24 | |
| clip-library | library_a | 25 | |
| clip-stairs | stairs_a | 26 | |

Every prompt ends with the shared style line in `shots.json`.

## Prompts

**neurons_c** (seed 41): A wide network of many frosted white glass spheres joined by thin copper rods, floating in front of a plain deep navy blue background. At first only the one sphere on the left glows warm orange and all the others are cool and unlit. A bright bead of orange light runs along a copper rod from the glowing sphere to the next sphere, which then lights up orange, then the light runs on to another sphere. The camera dollies forward very slowly.

**rain_a** (seed 22): Seen from inside a dark room at night, rain drops and thin streams of water run down a window pane in sharp focus. Across the street, far out of focus, one house has a single warm lit window with a soft orange glow, the rest of the night is deep blue. The camera is still.

**cards_d** (seed 88): A neat stack of blank white paper index cards resting on a dark wooden desk, against a plain navy blue background. One single blank card drifts slowly down through the air, tilting gently, and lands flat on top of the stack. A warm orange light from the right side catches the falling card. Slow motion, the camera is still.

**pencil_a** (seed 24): A wooden pencil lies across an open notebook with completely blank cream pages on a dark desk at night. A warm desk lamp lights the page, and tiny specks of dust drift slowly through the beam of light. The camera pushes in slowly and smoothly toward the pencil.

**library_a** (seed 25): A dark library aisle at night between tall wooden bookshelves. At the end of the aisle a small brass lamp lights a single open book on a wooden stand. The camera glides slowly and steadily forward down the empty aisle toward the book.

**stairs_a** (seed 26): Wide old stone steps at night lead up to a tall open wooden double door, warm orange light pouring out of the doorway onto the steps. The camera rises and moves slowly and steadily up the empty steps toward the open door.

## Second pass (2026-12-28)

**Loops.** The first four moving-camera clips showed a double image for 0.8 s where the end was dissolved into the
start. `finish.py` now plays such a take forward, eases it to a stop and plays it back (`--loop pingpong`), so no two
frames are mixed. `--loop fade` is kept for a locked-off camera where only rain or steam differs.

**Run.** `scripts/clips/wanq.sh <ids>` renders raw shots, then `python3 scripts/clips/finish.py <name> <id> [--loop fade]`.

**New shots** (same style line; seeds: `a` 201 to 203, `b` 331 to 333): `classroom_a/b`, `hallway_a/b`, `desk_a/b`.
Their prompts are in `shots.json`.

| File | Shot | Seed | Loop |
| --- | --- | --- | --- |
| clip-neurons | neurons_c | 41 | ping-pong |
| clip-library | library_a | 25 | ping-pong |
| clip-pencil | pencil_a | 24 | ping-pong |
| clip-stairs | stairs_a | 26 | ping-pong |
| clip-classroom | classroom_a | 201 | ping-pong |
| clip-hallway | hallway_a | 202 | ping-pong, `--gamma 0.82` |
| clip-desk | desk_a | 203 | `--loop fade --fade 1.5` (desk_b was rejected: the lamp looked doubled) |

This table replaces the loop notes for these files under "Clips used"; rain and cards are unchanged.
