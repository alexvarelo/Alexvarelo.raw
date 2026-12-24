"""Packs the renders of flowers.py: 7 x 2 sharp cells of 300 px and, below, the same ones out of
focus (a little, and a lot) in cells of 150 px. The order is the one of SPRITES in flowers.ts."""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

src, out = sys.argv[1:]
NAMES = "white-a white-b white-c white-d pink-a pink-b rose-a rose-b coral bud blue-a blue-b yellow leaf".split()
atlas = Image.new("RGBA", (2100, 900))


def soft(im, sigma):
    a = np.asarray(im).astype(float) / 255
    a[..., :3] *= a[..., 3:]                        # blur with the alpha already in, or edges go dark
    a = np.stack([gaussian_filter(a[..., c], sigma) for c in range(4)], -1)
    a[..., :3] /= np.maximum(a[..., 3:], 1e-4)
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype("uint8"))


for i, name in enumerate(NAMES):
    im = Image.open(f"{src}/{name}.png").convert("RGBA")
    atlas.paste(im.resize((300, 300), Image.LANCZOS), (i % 7 * 300, i // 7 * 300))
    for k, sigma in enumerate((2.2, 11)):
        # a lot of blur needs room around the flower
        cell = im if k == 0 else Image.new("RGBA", im.size)
        if k: cell.paste(im.resize((300, 300), Image.LANCZOS), (60, 60))
        cell = soft(cell.resize((150, 150), Image.LANCZOS), sigma * (1 if k == 0 else 0.9))
        atlas.paste(cell, (k * 1050 + i % 7 * 150, 600 + i // 7 * 150))
atlas.save(f"{out}/flowers.webp", quality=84, method=6, alpha_quality=90)
