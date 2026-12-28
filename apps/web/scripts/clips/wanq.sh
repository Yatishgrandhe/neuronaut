#!/bin/zsh
# wanq.sh <shot id ...> : raw Wan shots, three at a time. A turn on the GPU is either the first half (text and
# high-noise stages, about 7 minutes) or the second (low-noise and decode, about 9), behind the GPU lock and the
# shared memory gate. Stages already on disk are skipped, so a stopped run carries on.
spec=${0:A:h}/shots.json
cd ~/wan22
gate=${HEAVY_GATE:-/nonexistent}  # optional: a script that waits for free memory
[ -f $gate ] && heavy=(python3 $gate --min-free 52 --) || heavy=()
ids=($@)
for ((i = 1; i <= ${#ids}; i += 3)); do
  group=${(j:,:)ids[i,i+2]}
  for half in "text high" "low vae"; do
    echo "== $group $half $(date +%T)"
    OMP_NUM_THREADS=1 lockf -k /tmp/nn/gpu.lock $heavy caffeinate -i zsh -c \
      'for s in ${=1}; do .venv/bin/python run.py $s $2 $3 || exit 1; done' turn "$half" $spec $group || { echo "FAILED $group $half"; break }
  done
done
echo WANDONE
