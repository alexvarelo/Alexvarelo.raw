"""Turns the renders of hills.py into the pictures of the page: python3 hills_web.py <in> <public/footer>"""
import sys
from PIL import Image

src, out = sys.argv[1:]
for name in ("front", "back"):
    im = Image.open(f"{src}/{name}.png")
    w = im.width
    # `front` loses its foot, which never shows; `back` is hidden below the crest of `front`
    im = im.crop((0, 0, w, round(w * (0.3 if name == "front" else 0.15))))
    im.resize((2200, round(im.height * 2200 / w)), Image.LANCZOS).save(f"{out}/hill-{name}.webp", quality=66, alpha_quality=80, method=6)
    phone = im.crop((round(w * 0.27), 0, round(w * 0.73), im.height))
    phone.resize((1000, round(im.height * 1000 / phone.width)), Image.LANCZOS).save(f"{out}/hill-{name}-phone.webp", quality=62, alpha_quality=80, method=6)
