"""Depth maps for the scene photos: masters/<name>.png -> public/scenes/<name>-depth.webp (960x540, near = white).

Model: Depth Anything V2 Small (depth-anything/Depth-Anything-V2-Small-hf), Apache 2.0. Runs on this machine.
Do not swap in the Base or Large weights: they are not licensed for this use.
Setup: uv venv /tmp/nn/depth/venv && uv pip install --python /tmp/nn/depth/venv/bin/python torch transformers pillow numpy scipy
Usage: python scripts/scenes/depth.py [name ...]
"""
import sys
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from scipy.ndimage import gaussian_filter, grey_dilation, uniform_filter
from transformers import AutoImageProcessor, AutoModelForDepthEstimation

ID = "depth-anything/Depth-Anything-V2-Small-hf"
HERE = Path(__file__).parent
OUT = HERE / "../../public/scenes"
W, H = 960, 540


def guided(guide, src, r=6, eps=2e-3):
    """Snaps the depth edges to the edges in the photo."""
    box = lambda a: uniform_filter(a, 2 * r + 1)
    mg, ms = box(guide), box(src)
    a = (box(guide * src) - mg * ms) / (box(guide * guide) - mg * mg + eps)
    return box(a) * guide + box(ms - a * mg)


def crop169(im):
    w, h = im.size
    th = round(w * 9 / 16)
    if th <= h:
        return im.crop((0, (h - th) // 2, w, (h - th) // 2 + th))
    tw = round(h * 16 / 9)
    return im.crop(((w - tw) // 2, 0, (w - tw) // 2 + tw, h))


proc = AutoImageProcessor.from_pretrained(ID)
model = AutoModelForDepthEstimation.from_pretrained(ID).eval()
for f in sorted((HERE / "masters").glob("*.png")):
    if sys.argv[1:] and f.stem not in sys.argv[1:]:
        continue
    im = crop169(Image.open(f).convert("RGB"))
    inputs = proc(images=im, return_tensors="pt", size={"height": 770, "width": 1372})
    with torch.no_grad():
        d = model(**inputs).predicted_depth[None]
    d = torch.nn.functional.interpolate(d, (H, W), mode="bicubic")[0, 0].numpy()
    lo, hi = np.percentile(d, [0.5, 99.5])
    d = np.clip((d - lo) / (hi - lo), 0, 1)
    grey = np.asarray(im.resize((W, H), Image.LANCZOS).convert("L"), np.float32) / 255
    d = np.clip(guided(grey, d), 0, 1)
    # Grow the near side a little, so a near edge carries its own outline instead of tearing.
    d = gaussian_filter(grey_dilation(d, size=(5, 5)), 1.1)
    Image.fromarray((d * 255).round().astype(np.uint8)).save(OUT / f"{f.stem}-depth.webp", quality=90, method=6)
    print(f.stem)
