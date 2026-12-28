# Scene pictures: how each was made

Made on our own Mac. Not photographs of real places.

| Model | Used for | Licence (checked on its Hugging Face model card) |
| --- | --- | --- |
| Z-Image Turbo, run as `mflux-community/z-image-turbo-mflux-q8` with mflux, 9 steps (base model `Tongyi-MAI/Z-Image-Turbo`) | the pictures | Apache 2.0 |
| `depth-anything/Depth-Anything-V2-Small-hf` | the depth maps (`depth.py`) | Apache 2.0 |

Every picture is 1920 x 1088, cropped to 16:9 by `encode.mjs`. `img.sh <out.png> 1920 1088 <seed> "<prompt> <style>"`.

**Style** (added to every prompt): Photorealistic cinematic film still, one warm orange light source, deep midnight navy blue shadows, shallow depth of field, 35mm, subtle film grain, natural materials, no people, no text, no letters, no logos.

The desk uses the same style without "no people".

| Picture | Seed | Prompt |
| --- | --- | --- |
| desk | 44 | An unoccupied wooden desk by a large window at night, still life, empty chair, nobody in the room. One open laptop with a softly glowing blank pale screen in the centre, an open spiral notebook, a yellow pencil, a ceramic mug, a small orange desk lamp, dark blue evening outside. |
| chip | 22 | Extreme macro photograph of a silicon computer processor die on a dark circuit board, intricate metal traces like a city seen from the air at night, thin lines of orange light running along a few traces toward the centre. |
| neurons | 23 | Macro photograph of a sculpture of a neural network: dozens of frosted glass spheres on thin steel rods joined by fine copper wires in a dark studio, a few spheres glowing warm orange from inside, the rest pale and cool, receding into darkness. |
| notebook | 24 | Close overhead three quarter view of an open ruled notebook on dark wood with a sharpened yellow pencil lying across it, crumpled paper balls beside it, laptop keyboard edge glowing softly in the background. |
| classroom | 25 | Wide symmetrical view of an empty high school classroom at dusk, rows of wooden exam desks each with a single blank sheet of paper and a pencil, one desk in the centre lit by a warm orange beam of light from a high window. |
| library | 26 | Old library aisle at night seen straight down the middle, tall dark wooden bookshelves on both sides receding to a vanishing point, a warm orange reading lamp glowing at the far end, one open book on a table in front. |
| leaves | 27 | Overhead macro photograph of real autumn leaves laid out in neat rows on dark navy slate like a specimen collection: orange maple leaves, green pine sprigs, brown oval leaves, crisp veins and dew. |
| scales | 28 | An antique brass balance scale on a dark wooden table, one pan holding a stack of handwritten paper, the other holding a small glowing orange glass sphere, perfectly balanced, dark blue background. |
| cards | 41 | Many blank cream index cards caught in mid air, swirling upward in a loose spiral from a neat stack of cards on a dark wooden table, some cards large and close to the camera and softly out of focus, others small and far back, each card at a different angle, warm orange lamp light from the left, dark navy background, frozen motion. |
| stairs | 30 | Looking up a wide concrete staircase at night in a modern school building, warm orange light glowing from the open doorway at the top, dark blue walls, strong symmetrical perspective. |
| window | 41 | Looking out through a rain speckled window pane at blue hour: a dark painted wooden window frame and an empty windowsill in the near foreground, beyond the wet glass a quiet suburban street, and directly across it one house with its front windows glowing warm orange while the other houses are dark, wet road reflecting the light, bare tree. |
| hallway | 32 | A long empty high school hallway at night with rows of dark navy lockers on both sides, polished reflective floor, a single open orange locker glowing warmly in the middle distance. |

## table (home page hero)

Seed 6, 1920x1088, 9 steps, Z-Image Turbo. "Straight-on symmetrical view of a wide empty dark oiled wood table in the lower half of the frame, in a dark midnight navy study room at night. The upper half is a plain, very dark, empty navy wall. The table top is empty and softly reflective, a warm orange lamp glow falls on it from the far left edge of the frame. Lots of empty negative space in the centre." + the shared style.
