/**
 * The meadow, painted on canvas. A thick coat of short overlapping blades is painted once; a
 * lighter coat on top is redrawn every frame so the wind can move through it.
 */

/** Crest of the hill: depth below its highest possible point, in hundredths of its height. */
const CREST = [
  32, 26, 23, 18, 15, 11, 8, 5, 4, 2, 2, 2, 3, 6, 8, 10, 14, 18, 20, 22, 23, 26,
  25, 28, 29,
];

/** From sunlit tips to deep shade. */
const LIGHT = [
  "#b4b552",
  "#a0a844",
  "#8c9c3a",
  "#788d33",
  "#647c2c",
  "#516826",
  "#3f541f",
  "#304319",
];
const DARK = [
  "#676a35",
  "#5a612d",
  "#4e5928",
  "#435023",
  "#38461e",
  "#2d3a19",
  "#222e14",
  "#19230f",
];

export interface Shade {
  /** Centre of the shadow: share of the width, and share of the way down the hill. */
  x: number;
  depth: number;
  /** Half width, as a share of the hill's height. */
  size: number;
}

interface Blade {
  x: number;
  y: number;
  height: number;
  width: number;
  lean: number;
  phase: number;
}

interface Options {
  /** Canvas for everything behind the photographer, and canvas for the grass in front. */
  back: HTMLCanvasElement;
  front: HTMLCanvasElement;
  /** How far down the hill the photographer stands, 0 (crest) to 1 (bottom edge). */
  feet: { x: number; depth: number };
  shades: Shade[];
  dark: boolean;
}

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

/** Height of the crest at `u` (0–1 across), as a share of the hill's height. */
export function crest(u: number) {
  let sum = 0;
  for (let i = -3; i <= 3; i++) {
    const at = clamp(u + i * 0.012, 0, 1) * (CREST.length - 1);
    const k = Math.min(Math.floor(at), CREST.length - 2);
    sum += CREST[k] + (CREST[k + 1] - CREST[k]) * (at - k);
  }
  return sum / 700;
}

/** Same meadow on every visit. */
function randomizer() {
  let seed = 7;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function trace(
  ctx: CanvasRenderingContext2D,
  { x, y, height, width }: Blade,
  bend: number,
) {
  const tipX = x + height * bend;
  const tipY = y - height * (1 - bend * bend * 0.25);
  ctx.moveTo(x - width, y);
  ctx.quadraticCurveTo(x - width * 0.7, y - height * 0.55, tipX, tipY);
  ctx.quadraticCurveTo(x + width * 1.2, y - height * 0.45, x + width, y);
}

export function createMeadow({ back, front, feet, shades, dark }: Options) {
  const palette = dark ? DARK : LIGHT;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = back.clientWidth;
  const full = back.clientHeight;
  // The canvas reaches above the hill so the tallest blades aren't cut off
  const headroom = full * 0.12;
  const H = full - headroom;
  const ctx = back.getContext("2d")!;
  const ctxFront = front.getContext("2d")!;
  const random = randomizer();
  const scale = clamp(H / 250, 0.72, 1.2);

  const yAt = (u: number, depth: number) => {
    const top = crest(u) * H;
    return top + (H - top) * depth;
  };
  const feetY = yAt(feet.x, feet.depth);

  /** Which colour a blade gets: drifting patches, darker downhill and inside shadows. */
  const tone = (x: number, y: number, depth: number) => {
    const u = x / H;
    const patch =
      Math.sin(u * 3.1 + depth * 4) * 0.6 +
      Math.sin(u * 7.3 - depth * 9) * 0.45 +
      Math.sin(u * 17 + depth * 21) * 0.5;
    let t = 2.4 + depth * 1.3 + patch + (random() - 0.5) * 3.6;
    for (const s of shades) {
      const dx = (x - s.x * W) / (s.size * H);
      const dy = (y - yAt(s.x, s.depth)) / (s.size * H * 0.32);
      t += 3.6 * Math.exp(-(dx * dx + dy * dy));
    }
    return clamp(Math.round(t), 0, palette.length - 1);
  };

  const blade = (x: number, y: number, depth: number): Blade => ({
    x,
    y,
    height: (7.5 + depth * 5) * scale * (0.65 + random() * 0.7),
    width: (1.05 + depth * 0.7) * scale * (0.7 + random() * 0.6),
    lean: (random() - 0.5) * 0.7,
    phase: random() * Math.PI * 2,
  });

  // 1. The thick coat, painted once
  const coat = document.createElement("canvas");
  coat.width = W * dpr;
  coat.height = full * dpr;
  const paint = coat.getContext("2d")!;
  paint.setTransform(dpr, 0, 0, dpr, 0, headroom * dpr);
  paint.fillStyle = palette[4];
  paint.beginPath();
  paint.moveTo(0, H);
  for (let i = 0; i <= 120; i++) {
    paint.lineTo((i / 120) * W, crest(i / 120) * H - 1);
  }
  paint.lineTo(W, H);
  paint.fill();
  const coatRows = Math.round(H / (2.6 * scale));
  for (let r = 0; r <= coatRows; r++) {
    const depth = r / coatRows;
    for (let x = -4; x < W + 4; x += (1.9 + random() * 2.4) * scale) {
      const y = yAt(x / W, depth) + (random() - 0.4) * 4 * scale;
      const b = blade(x, y, depth);
      paint.fillStyle = palette[tone(x, y, depth)];
      paint.beginPath();
      trace(paint, b, b.lean + 0.1);
      paint.fill();
    }
  }
  // Tiny white flowers, in loose groups
  paint.fillStyle = dark ? "#b9bda6" : "#f4f3e6";
  for (let i = 0; i < W / 4; i++) {
    const x = random() * W;
    if (Math.sin(x * 0.011) + Math.sin(x * 0.029) < random() * 2 - 1.4)
      continue;
    const depth = 0.06 + random() * 0.9;
    const size = (0.6 + random() * 0.8) * scale;
    paint.globalAlpha = 0.6 + random() * 0.4;
    paint.beginPath();
    paint.ellipse(x, yAt(x / W, depth), size, size * 1.9, 0.2, 0, Math.PI * 2);
    paint.fill();
  }
  paint.globalAlpha = 1;

  // 2. The moving coat, grouped by row and colour so each frame is a handful of fills
  const rows: Blade[][][] = [];
  const rowCount = 30;
  for (let r = 0; r < rowCount; r++) {
    const depth = (r / (rowCount - 1)) ** 1.1;
    const row: Blade[][] = palette.map(() => []);
    const gap = (r === 0 ? 2.1 : 5.4) * scale;
    for (let x = -4; x < W + 4; x += gap * (0.6 + random() * 0.8)) {
      const y =
        yAt(x / W, depth) + (r === 0 ? 2 : (random() - 0.5) * 9) * scale;
      row[tone(x, y, depth)].push(blade(x, y, depth));
    }
    rows.push(row);
  }

  back.width = front.width = W * dpr;
  back.height = front.height = full * dpr;

  return function draw(time: number, feetX = feet.x) {
    const t = time / 1000;
    const standsAt = feetX === feet.x ? feetY : yAt(feetX, feet.depth);
    for (const c of [ctx, ctxFront]) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, back.width, back.height);
    }
    ctx.drawImage(coat, 0, 0);
    for (const c of [ctx, ctxFront]) {
      c.setTransform(dpr, 0, 0, dpr, 0, headroom * dpr);
    }
    for (const row of rows) {
      row.forEach((blades, colour) => {
        if (!blades.length) return;
        ctx.fillStyle = ctxFront.fillStyle = palette[colour];
        ctx.beginPath();
        ctxFront.beginPath();
        for (const b of blades) {
          const gust = Math.max(
            0,
            Math.sin(b.x * 0.006 - t * 1.4 + b.y * 0.01),
          );
          const bend =
            b.lean + 0.1 + gust * 0.38 + Math.sin(t * 2.4 + b.phase) * 0.08;
          const near = b.y > standsAt && Math.abs(b.x - feetX * W) < H * 0.3;
          trace(near ? ctxFront : ctx, b, bend);
        }
        ctx.fill();
        ctxFront.fill();
      });
    }
  };
}
