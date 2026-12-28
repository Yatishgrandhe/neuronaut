"""The last touch on a rendered frame, so it sits beside the photos: a soft halo round whatever glows,
cooler shadows and a gentle vignette.   python3 post.py <srcdir> <dstdir>   (finished files are skipped)"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter


def grade(im):
    im = im.convert("RGB")
    w, h = im.size
    a = np.asarray(im, np.float32) / 255
    # halo: only warm, bright light blooms
    warm = np.clip((a[..., 0] - .62) / .3, 0, 1) * np.clip((a[..., 0] - a[..., 2] - .12) / .3, 0, 1)
    glow = Image.fromarray((a * warm[..., None] * 255).astype(np.uint8)).resize((w // 4, h // 4), Image.BILINEAR)
    halo = np.zeros_like(a)
    for radius, k in ((w / 320, .22), (w / 90, .34)):
        halo += k * np.asarray(glow.filter(ImageFilter.GaussianBlur(radius)).resize((w, h), Image.BILINEAR), np.float32) / 255
    a = 1 - (1 - a) * (1 - np.clip(halo, 0, 1))
    # shadows lean to navy, lights stay as they are
    lum = a @ np.array([.2126, .7152, .0722], np.float32)
    dark = np.clip(1 - lum / .45, 0, 1)[..., None]
    a = a + dark * np.array([-.006, .006, .022], np.float32)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((x / w - .5) / .72) ** 2 + ((y / h - .5) / .72) ** 2)
    a *= (1 - .28 * np.clip((r - .42) / .55, 0, 1) ** 1.6)[..., None]
    # half a step of noise keeps the dark gradients from banding
    a += (np.random.default_rng(7).random(a.shape[:2], np.float32)[..., None] - .5) / 255
    return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))


if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    os.makedirs(dst, exist_ok=True)
    for f in sorted(os.listdir(src)):
        out = os.path.join(dst, f)
        if f.endswith(".png") and not (os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(os.path.join(src, f))):
            grade(Image.open(os.path.join(src, f))).save(out)
