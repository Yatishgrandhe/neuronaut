#!/bin/bash
# Renders everything into $1 (default ./out), one job at a time. Safe to stop and run again: finished frames are kept.
cd "$(dirname "$0")"; O=${1:-out}; mkdir -p "$O"
# Cycles sizes its work buffer for a whole idle GPU. An eighth of it is as fast here: about 3 GB in all, not 12.
export CYCLES_CONCURRENT_STATES_FACTOR=0.125
r() { blender -b -P render.py -- "$@" 2>&1 | grep -E "Error|line " ; }
r hero "$O/hero" 1920 1080 64 432
TALL=1 r hero "$O/hero-tall" 900 900 64 432
r film "$O/wide-480" 1600 900 56 480
TALL=1 r film "$O/tall-480" 800 1000 56 480
./artq.sh stills && ./artq.sh loops   # the lesson pictures
echo done
