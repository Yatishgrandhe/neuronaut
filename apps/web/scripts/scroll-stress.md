# Scroll torture test

```
node scripts/scroll-stress.mjs --base <url> [--browser chromium|webkit|firefox] [--size 1440x900]
                               [--cpu 4] [--quick] [--pages /,/learn] [--only "wheel,End"] [--out <dir>]
```

Run from `apps/web`, against a **production** build (frame times from `next dev` mean nothing).
Exit code 0: passed. 1: failures. 2: that browser is not installed. Pictures and `report.json` go to `--out`
(default: a folder under the system temp directory). `STRESS_TIME=1` prints how long each step takes.

On this Mac, hold the locks: `lockf -k /tmp/nn/browser.lock python3 <heavy.py> -- node scripts/...`
(runs under a minute may skip the gate).

## How it judges

First it reads the page slowly, once, and keeps a picture and the state of each **checkpoint** (scenes, film,
page ends). That is the truth. After each kind of torture it jumps to the checkpoints and, **300 ms** later, asks:

- **dead scene**: a scene that moved on the slow read now shows its still.
- **blank**: a scene is one flat colour. Also checked in pictures taken mid-flick.
- **picture**: over 3% of pixels differ from the slow read. Videos, the navbar, the hero's changing word and
  endless CSS animations are held still or hidden for both.
- **invisible text**: text in view with opacity near 0 that the slow reader could see.
- **film**: the frame shown is more than 2 from the frame that belongs to the place.
- horizontal scroll.

Anything marked **late** was right 2 s later: slow to recover. Without "late" it stayed wrong.

While scrolling it also checks page and console errors, frame gaps (2 or more over 34 ms, 60 ms with `--cpu`;
p95, p99 and the place of the worst are printed), layout shift over 0.02 (Chromium), live WebGL contexts over 4,
and after many passes the JS heap (Chromium), DOM nodes and event listeners.

## Steps

Slow read; wheel flicks with trackpad-like decay at four strengths; pictures mid-flight; momentum gestures
(Chromium); direction flips; End/Home/PageUp/PageDown; scrollbar drag; anchor links; resize and rotate
mid-flick; tab hidden mid-flick (simulated: `document.hidden` and no frames); back and forward with scroll
restoration; WebGL context lost and restored; 20 full passes. The home page also gets slow scene and film
files, and missing ones (404).

The home page gets the whole list and all checkpoints; other pages (`/learn`, the first unit, `/practice`,
`/review`, `/dashboard`, a lesson) get the same steps with 4 checkpoints and 8 passes. `--quick` keeps one
flick strength, one gesture, 6 checkpoints (3 rechecked) and 4 passes.

## Full runs

```
node scripts/scroll-stress.mjs --base <url>
node scripts/scroll-stress.mjs --base <url> --browser webkit
node scripts/scroll-stress.mjs --base <url> --cpu 4 --quick
node scripts/scroll-stress.mjs --base <url> --size 390x844 --quick
```

## Limits

- It looks for `.scene` with `canvas[data-on]`, `.fm-track canvas` with `data-ready`, and the film frames at
  `/film/<wide|tall>/000.webp` to `239.webp`. If those change, change the script.
- Frame gaps on a busy machine are noisy: repeat a frame-only failure before believing it.
- The context pressure of a real phone, real tab switching and real rotation are not reproduced.

## Proof that it bites

Against a build of the commit before e298578 (scenes switching themselves off), `--quick --only "wheel flicks,End"`
fails with permanent `dead scene` #0, #2 and #4.
