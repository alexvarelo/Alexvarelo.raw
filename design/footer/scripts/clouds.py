"""Lit cumulus clouds as a seamless strip: public/footer/clouds.webp (python3 clouds.py)."""
import numpy as np
from PIL import Image

NX, NY, NZ = 1000, 260, 110
rng = np.random.default_rng(4)


# Noise filtered by frequency: the same in every direction, and periodic
kz = np.fft.fftfreq(NZ)[:, None, None]
ky = np.fft.fftfreq(NY)[None, :, None]
kx = np.fft.rfftfreq(NX)[None, None, :]
k = np.sqrt(kx**2 + ky**2 + kz**2).astype(np.float32)
fbm = np.zeros((NZ, NY, NX), np.float32)
amp = 1.0
for size in (90, 48, 25, 13, 7, 4):
    band = np.exp(-((np.log(np.maximum(k, 1e-6) * size)) ** 2) / 0.25)
    n = np.fft.irfftn(np.fft.rfftn(rng.standard_normal(fbm.shape).astype(np.float32)) * band, fbm.shape)
    n /= n.std()
    fbm += amp * (n if size > 60 else np.abs(n) * 1.5).astype(np.float32)  # round puffs, creases between
    amp *= 0.62
fbm = (fbm - fbm.mean()) / fbm.std()

z, y, x = np.meshgrid(np.linspace(-1, 1, NZ), np.arange(NY), np.arange(NX), indexing="ij", sparse=True)
shape = np.full((NZ, NY, NX), -9.0, np.float32)
# (centre x, base y, width, height): puffs heaped on a flat base
for cx, base, w, h in [(330, 225, 330, 175), (760, 170, 210, 95), (565, 120, 120, 40), (60, 120, 170, 60), (930, 236, 130, 40)]:
    for _ in range(34):
        u = rng.uniform(-1, 1)
        r = h * rng.uniform(0.13, 0.32) * (1.15 - abs(u) * 0.75)
        py = base - r * 0.5 - rng.random() * max(h * (1 - abs(u) ** 1.6) - 1.4 * r, 0)
        px, pz = cx + u * w / 2, rng.uniform(-0.4, 0.4)
        dx = (x - px + NX / 2) % NX - NX / 2
        d = (r - np.sqrt(dx**2 + (y - py) ** 2 + ((z - pz) * 62) ** 2)) / 20
        d = np.minimum(d, (base - y) / 11.0)
        shape = np.maximum(shape, d.astype(np.float32))
dens = np.clip((np.minimum(shape, 1.6) + fbm * 0.6 - 0.05) * 1.1, 0, 1)
del shape

# Sunlight: how much cloud there is towards the upper left, a bit in front
shade = np.zeros_like(dens)
for i in range(1, 15):
    s = int(i * 3.2)
    m = np.roll(dens, (s // 3, s, int(s * 0.7)), (0, 1, 2))
    m[:, :s] = 0
    shade += m * 0.9
light = np.exp(-shade * 0.36) * 0.72 + np.exp(-shade * 0.08) * 0.28

T = np.ones((NY, NX), np.float32)
L = np.zeros((NY, NX), np.float32)
for k in range(NZ):
    a = 1 - np.exp(-dens[k] * 0.16)
    L += T * a * light[k]
    T *= 1 - a
alpha = 1 - T
lum = np.where(alpha > 1e-3, L / np.maximum(alpha, 1e-3), 1)
lum = np.clip(lum * 1.35, 0, 1) ** 0.75
lo, hi = np.array([132, 152, 184.0]), np.array([255, 253, 248.0])
rgb = lo + (hi - lo) * lum[..., None]
out = np.dstack([rgb, np.clip(alpha * 1.05, 0, 1) * 255]).astype(np.uint8)
Image.fromarray(out, "RGBA").resize((2000, 520), Image.LANCZOS).save("public/footer/clouds.webp", quality=78, alpha_quality=85, method=6)
