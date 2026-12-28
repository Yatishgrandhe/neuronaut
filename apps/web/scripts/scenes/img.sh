#!/bin/zsh
# img.sh <out.png> <w> <h> <seed> <prompt> : one local picture (Z-Image Turbo), waits its turn for the GPU
lockf -k /tmp/nn/gpu.lock ~/linden-art/.venv/bin/mflux-generate-z-image-turbo --model mflux-community/z-image-turbo-mflux-q8 --steps 9 --width $2 --height $3 --seed $4 --prompt "$5" --output "$1" 2>&1 | tail -2
