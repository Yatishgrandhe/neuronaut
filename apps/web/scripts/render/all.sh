#!/bin/bash
# Renders everything into $1 (default ./out), one job at a time. Safe to stop and run again: finished frames are kept.
cd "$(dirname "$0")"; O=${1:-out}; mkdir -p "$O"
# Cycles sizes its work buffer for a whole idle GPU. An eighth of it is as fast here: about 3 GB in all, not 12.
export CYCLES_CONCURRENT_STATES_FACTOR=0.125
r() { blender -b -P render.py -- "$@" 2>&1 | grep -E "Error|line " ; }
L="f1-what-is-ai f2-learning-from-data f3-how-llms-work f4-limits t1-prompt-basics t2-iterate t3-verify t4-ai-as-tutor e1-integrity e2-citing-ai e3-bias e4-privacy-impact review practice ask"
for s in $L; do r $s "$O/still/$s" 1440 960 160 120 0; done
r hero "$O/hero" 1920 1080 64 432
TALL=1 r hero "$O/hero-tall" 900 900 64 432
r film "$O/wide" 1600 900 64 240
TALL=1 r film "$O/tall" 800 1000 64 240
for s in $L; do r $s "$O/loop/$s" 1080 720 48 120; done
echo done
