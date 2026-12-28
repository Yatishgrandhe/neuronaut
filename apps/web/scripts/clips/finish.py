"""Raw Wan shot -> looping web clip and posters.

Run from apps/web:  python3 scripts/clips/finish.py <name> <shot id> [--skip 4] [--slow 1.25] [--sat 0.9]
Steps: drop the noisy first frames, upscale with SeedVR2, interpolate to 24 fps, cross-dissolve the
end into the start, encode VP9 and H.264 under 1.5 MB, cut posters from the first frame.
"""
import argparse, shutil, subprocess, tempfile
from pathlib import Path
from PIL import Image

RAW = Path.home() / "wan22/out/neuronaut"
SEEDVR = Path.home() / "linden-art/.venv/bin/mflux-upscale-seedvr2"
OUT = Path("public/scenes")
FPS, FADE, LIMIT = 24, 19, 1_500_000  # 19 frames is 0.8 s


def run(*cmd):
    subprocess.run([str(c) for c in cmd], check=True)


def ff(*args):
    run("ffmpeg", "-v", "error", "-y", *args)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("name")
    p.add_argument("shot")
    p.add_argument("--skip", type=int, default=4)
    p.add_argument("--end", type=int, default=80)  # last raw frame to use
    p.add_argument("--slow", type=float, default=1.25)
    p.add_argument("--sat", type=float, default=0.9)
    a = p.parse_args()
    work = Path(tempfile.gettempdir()) / "nn-clips" / a.shot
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
    if todo:
        run("lockf", "-k", "/tmp/nn/gpu.lock", SEEDVR, "--low-ram", "--resolution", 928, "--seed", 1,
            "--image-path", *todo, "--output", up / "up.png")

    ff("-framerate", 16, "-start_number", 1, "-i", up / "up_%03d.png", "-vf",
       f"setpts={a.slow}*PTS,minterpolate=fps={FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,"
       f"scale=1600:-2:flags=lanczos,crop=1600:900,eq=saturation={a.sat}", mid / "%04d.png")

    seq = sorted(mid.glob("*.png"))
    n = len(seq) - FADE
    for i in range(n):
        im = Image.open(seq[i + FADE])
        j = i - (n - FADE)  # position inside the dissolve
        if j >= 0:
            im = Image.blend(im.convert("RGB"), Image.open(seq[j]).convert("RGB"), (j + 1) / (FADE + 1))
        im.save(loop / f"{i:04d}.png")

    src = ["-framerate", FPS, "-i", loop / "%04d.png"]
    grain = "noise=c0s=2:c0f=t,format=yuv420p"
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


main()
