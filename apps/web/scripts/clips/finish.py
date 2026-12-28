"""Raw Wan shot -> looping web clip and posters.

Run from apps/web:  python3 scripts/clips/finish.py <name> <shot id> [--loop pingpong|fade] [--skip 4] ...
Steps: drop the noisy first frames, upscale with SeedVR2, interpolate, make it loop, encode VP9 and
H.264 under 1.5 MB, cut posters from the first frame.

Two ways to loop. pingpong: the take plays forward, eases to a stop and plays back, so no two frames are ever
mixed (for shots whose only motion is the camera, light or dust). fade: the end is dissolved into the start
(only for a locked-off camera, where nothing but rain or steam differs).
"""
import argparse, os, shutil, subprocess
from pathlib import Path
from PIL import Image

RAW = Path.home() / "wan22/out/neuronaut"
SEEDVR = Path.home() / "linden-art/.venv/bin/mflux-upscale-seedvr2"
OUT = Path("public/scenes")
FPS, LIMIT = 24, 1_500_000
DENSE = 72  # ping-pong picks its frames from this many a second, so the easing stays smooth
GATE = Path(os.environ.get("HEAVY_GATE", "/nonexistent"))  # optional: a script that waits for free memory
CHUNK = 24  # frames upscaled per turn on the GPU


def run(*cmd):
    subprocess.run([str(c) for c in cmd], check=True)


def ff(*args):
    run("ffmpeg", "-v", "error", "-y", *args)


def travel(seconds, length, ramp):
    """Where the take is after `seconds` of one leg: eases away from rest, runs evenly, eases to rest."""
    total = length + ramp
    def area(u):  # the integral of smoothstep from 0 to u
        return u ** 3 - u ** 4 / 2
    x = min(max(seconds, 0), total)
    if x < ramp:
        return ramp * area(x / ramp)
    if x > total - ramp:
        return length - ramp * area((total - x) / ramp)
    return x - ramp / 2


def main():
    p = argparse.ArgumentParser()
    p.add_argument("name")
    p.add_argument("shot")
    p.add_argument("--skip", type=int, default=4)
    p.add_argument("--end", type=int, default=80)  # last raw frame to use
    p.add_argument("--slow", type=float, default=1.25)
    p.add_argument("--sat", type=float, default=0.9)
    p.add_argument("--upscale-only", action="store_true")
    p.add_argument("--gamma", type=float, default=1.0)  # under 1 darkens a take that came out too bright
    p.add_argument("--loop", choices=("pingpong", "fade"), default="pingpong")
    p.add_argument("--fade", type=float, default=1.5)  # seconds
    p.add_argument("--ramp", type=float, default=1.1)  # seconds to ease in and out of each turn
    a = p.parse_args()
    work = RAW.parent / "work" / a.shot
    raw, up, mid, loop = (work / d for d in ("raw", "up", "mid", "loop"))
    for d in (raw, mid, loop):
        shutil.rmtree(d, ignore_errors=True)
    for d in (raw, up, mid, loop):
        d.mkdir(parents=True, exist_ok=True)

    ff("-i", RAW / f"{a.shot}.mp4", "-vf", f"select='between(n,{a.skip},{a.end})'", "-fps_mode", "passthrough", raw / "%03d.png")
    frames = sorted(raw.glob("*.png"))
    for stale in up.glob("up_*.png"):  # left over from a run with a longer range
        if int(stale.stem[3:]) > len(frames):
            stale.unlink()
    todo = [f for f in frames if not (up / f"up_{f.name}").exists()]
    # IN_TURN: a caller that already holds the GPU lock and the gate (they must never nest)
    turn = [] if os.environ.get("IN_TURN") else ["lockf", "-k", "/tmp/nn/gpu.lock"] + (["python3", GATE, "--"] if GATE.exists() else [])
    for i in range(0, len(todo), CHUNK):
        run(*turn, SEEDVR, "--low-ram", "--resolution", 928, "--seed", 1,
            "--image-path", *todo[i:i + CHUNK], "--output", up / "up.png")
    if a.upscale_only:
        return

    rate = DENSE if a.loop == "pingpong" else FPS
    ff("-framerate", 16, "-start_number", 1, "-i", up / "up_%03d.png", "-vf",
       f"setpts={a.slow}*PTS,minterpolate=fps={rate}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,"
       f"scale=1600:-2:flags=lanczos,crop=1600:900,eq=saturation={a.sat}:gamma={a.gamma}", "-threads", 4, mid / "%04d.png")

    seq = sorted(mid.glob("*.png"))
    if a.loop == "pingpong":
        length = (len(seq) - 1) / DENSE
        leg = length + a.ramp
        n = round(2 * leg * FPS)
        for i in range(n):
            x = i * 2 * leg / n
            at = travel(x if x <= leg else 2 * leg - x, length, a.ramp)
            os.link(seq[min(len(seq) - 1, round(at * DENSE))], loop / f"{i:04d}.png")
    else:
        fade = round(a.fade * FPS)
        n = len(seq) - fade
        for i in range(n):
            im = Image.open(seq[i + fade]).convert("RGB")
            j = i - (n - fade)  # position inside the dissolve
            if j >= 0:
                im = Image.blend(im, Image.open(seq[j]).convert("RGB"), (j + 1) / (fade + 1))
            im.save(loop / f"{i:04d}.png")

    src = ["-framerate", FPS, "-i", loop / "%04d.png"]
    grain = "noise=c0s=1:c0f=t,format=yuv420p"
    for ext, crf, codec in (
        ("webm", 31, ["-c:v", "libvpx-vp9", "-b:v", "0", "-row-mt", "1", "-deadline", "good", "-cpu-used", "2"]),
        ("mp4", 22, ["-c:v", "libx264", "-preset", "slow", "-movflags", "+faststart"]),
    ):
        file = OUT / f"clip-{a.name}.{ext}"
        while True:
            ff(*src, "-vf", grain, *codec, "-crf", crf, "-threads", 4, "-an", file)
            if file.stat().st_size <= LIMIT:
                break
            crf += 2
        print(file, file.stat().st_size, "crf", crf)

    run("node", "scripts/clips/posters.mjs", f"{a.name}={loop / '0000.png'}")
    shutil.rmtree(work)  # hundreds of megabytes of frames; the raw take is all that is needed again


main()
