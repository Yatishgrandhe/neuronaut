#!/bin/zsh
S="Photorealistic cinematic film still, one warm orange light source, deep midnight navy blue shadows, shallow depth of field, 35mm, subtle film grain, natural materials, no people, no text, no letters, no logos."
g(){ [ -f /tmp/nn/p/$1.png ] || /tmp/nn/img.sh /tmp/nn/p/$1.png 1920 1088 $2 "$3 $S"; echo $1; }
mkdir -p /tmp/nn/p
g desk 21 "Wide shot of a high school student's wooden desk at night: an open laptop with a softly glowing blank screen, an open spiral notebook with pencil sketches, a yellow pencil, a mug, dark blue evening through a large window behind, a small orange desk lamp."
g chip 22 "Extreme macro photograph of a silicon computer processor die on a dark circuit board, intricate metal traces like a city seen from the air at night, thin lines of orange light running along a few traces toward the centre."
g neurons 23 "Macro photograph of a sculpture of a neural network: dozens of frosted glass spheres on thin steel rods joined by fine copper wires in a dark studio, a few spheres glowing warm orange from inside, the rest pale and cool, receding into darkness."
g notebook 24 "Close overhead three quarter view of an open ruled notebook on dark wood with a sharpened yellow pencil lying across it, crumpled paper balls beside it, laptop keyboard edge glowing softly in the background."
g classroom 25 "Wide symmetrical view of an empty high school classroom at dusk, rows of wooden exam desks each with a single blank sheet of paper and a pencil, one desk in the centre lit by a warm orange beam of light from a high window."
g library 26 "Old library aisle at night seen straight down the middle, tall dark wooden bookshelves on both sides receding to a vanishing point, a warm orange reading lamp glowing at the far end, one open book on a table in front."
g leaves 27 "Overhead macro photograph of real autumn leaves laid out in neat rows on dark navy slate like a specimen collection: orange maple leaves, green pine sprigs, brown oval leaves, crisp veins and dew."
g scales 28 "An antique brass balance scale on a dark wooden table, one pan holding a stack of handwritten paper, the other holding a small glowing orange glass sphere, perfectly balanced, dark blue background."
g cards 29 "A neat stack of thick blank cream index cards on dark wood, three cards caught in mid air flipping above the stack, warm orange rim light from the left, frozen motion."
g stairs 30 "Looking up a wide concrete staircase at night in a modern school building, warm orange light glowing from the open doorway at the top, dark blue walls, strong symmetrical perspective."
g window 31 "A view through a rain speckled bedroom window at blue hour over a sleeping suburban neighbourhood, one single house window glowing warm orange in the distance, soft bokeh."
g hallway 32 "A long empty high school hallway at night with rows of dark navy lockers on both sides, polished reflective floor, a single open orange locker glowing warmly in the middle distance."
