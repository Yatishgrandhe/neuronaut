#!/bin/zsh
# The fifteen lesson pictures.   ./artq.sh stills|loops [id ...]   then   ./artq.sh publish stills|loops
# Several per turn on the GPU (at most about 10 minutes). Frames on disk are kept, so a stopped run carries on.
# After changing a model, delete its frames in out/art-raw first.
cd ${0:A:h}
export CYCLES_CONCURRENT_STATES_FACTOR=0.125
ALL=(f1-what-is-ai f2-learning-from-data f3-how-llms-work f4-limits t1-prompt-basics t2-iterate t3-verify t4-ai-as-tutor e1-integrity e2-citing-ai e3-bias e4-privacy-impact review practice ask)
kind=$1; shift
gate=${HEAVY_GATE:-/nonexistent}  # optional: a script that waits for free memory
if [ -f $gate ]; then turn=(lockf -k /tmp/nn/gpu.lock python3 $gate -- caffeinate -i); else turn=(); fi
ids=(${@:-$ALL})
case $kind in
  stills)
    mkdir -p out/art-raw/still
    # all of them fit in one turn; finished ones are skipped
    KEEP=1 $turn blender -b -P look.py -- out/art-raw/still 1440 960 224 0 $ids 2>&1 | grep -E "^DONE|^FAIL|Error|line "
    python3 post.py out/art-raw/still out/art/still && node encode.mjs stills ;;
  loops)
    # turns of about 9 minutes: render frames until the time is up, then queue again. Each finished loop is
    # encoded at once and its frames removed, because this disk has little room.
    encoded() { [ -f out/art-new/loop/$1.webm ] && [ -f out/art-new/loop/$1.mp4 ] }
    count() { ls out/art-raw/loop/$1 2>/dev/null | wc -l }
    wrap() {
      for id in $ids; do
        if ! encoded $id && [ $(count $id) -ge 120 ]; then
          python3 post.py out/art-raw/loop/$id out/art/loop/$id && LOOP_ONLY=$id node encode.mjs loops && encoded $id && rm -rf out/art-raw/loop/$id out/art/loop/$id
        fi
      done
    }
    left() { for id in $ids; do encoded $id || [ $(count $id) -ge 120 ] || echo $id; done }
    wrap
    while todo=($(left)); [ ${#todo} -gt 0 ]; do
      before=$(find out/art-raw/loop -name '*.png' 2>/dev/null | wc -l)
      $turn zsh -c 'export DEADLINE=$(( $(date +%s) + 540 ))
        for id in "$@"; do
          [ $(date +%s) -ge $DEADLINE ] && break
          blender -b -P render.py -- $id out/art-raw/loop/$id 1080 720 48 120 2>&1 | grep -E "Error|line |memory"
          echo "rendered $id $(ls out/art-raw/loop/$id | wc -l) $(date +%T)"
        done' turn $todo
      [ $(find out/art-raw/loop -name '*.png' 2>/dev/null | wc -l) -eq $before ] && { echo "no progress, stopping"; exit 1 }
      wrap
    done
    echo "loops done: $(ls out/art-new/loop | wc -l) files" ;;
  publish)
    # only a whole set goes to the site
    if [ $1 = stills ]; then
      [ $(ls out/art-new/*.avif | wc -l) -eq 45 ] && [ $(ls out/art-new/*.webp | wc -l) -eq 45 ] && cp out/art-new/*.avif out/art-new/*.webp ../../public/art/ && echo published
    else
      [ $(ls out/art-new/loop/*.webm | wc -l) -eq 15 ] && [ $(ls out/art-new/loop/*.mp4 | wc -l) -eq 15 ] && cp out/art-new/loop/*.webm out/art-new/loop/*.mp4 ../../public/art/loop/ && echo published
    fi ;;
esac
