/**
 * A strip of flowers in the wind. Each one is a rendered head on a stem that bends like a spring:
 * the breeze crosses the field in waves, and the pointer (or the scroll) pushes them aside.
 * Pictures and their order: design/footer/scripts/{flowers,flowers_atlas}.py
 */

/** Cell of the atlas, side it leans to (degrees) and how big it is next to the others. */
const SPRITES = {
  whiteA: [0, -14, 1],
  whiteB: [1, 20, 1],
  whiteC: [2, 8, 0.94],
  whiteD: [3, -16, 1],
  pinkA: [4, 12, 1.04],
  pinkB: [5, -18, 1.06],
  roseA: [6, 18, 1],
  roseB: [7, 12, 1],
  coral: [8, -10, 0.92],
  bud: [9, 8, 0.86],
  blueA: [10, 10, 0.72],
  blueB: [11, -14, 0.72],
  yellow: [12, 10, 0.66],
  leaf: [13, 0, 1.25],
} as const;
type Kind = keyof typeof SPRITES;

// Drawn from this bag, so it also says how common each one is
const BAG: Kind[] = [
  "whiteA",
  "pinkA",
  "whiteB",
  "roseA",
  "whiteC",
  "bud",
  "pinkB",
  "whiteA",
  "coral",
  "whiteD",
  "roseB",
  "blueA",
  "whiteB",
  "yellow",
  "pinkA",
  "whiteC",
  "blueB",
  "roseA",
];

interface Plant {
  kind: Kind;
  /** 0 behind, 1 in focus, 2 right in front of the lens. */
  layer: 0 | 1 | 2;
  x: number;
  height: number;
  size: number;
  flip: 1 | -1;
  /** Resting lean, current push and its speed (radians). */
  rest: number;
  push: number;
  speed: number;
  /** The head follows the stem a moment later. */
  nod: number;
  nodSpeed: number;
  loose: number;
  /** Two blades of grass at its foot. */
  blades: [number, number, number][];
}

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The outline of the field: taller at some places, so it isn't a hedge. */
const outline = (u: number) =>
  0.74 + 0.15 * Math.sin(u * 7.3 + 0.7) + 0.11 * Math.sin(u * 15.1 + 2.4);

function plant(W: number, H: number): Plant[] {
  const rnd = random(11);
  const unit = Math.min(Math.max(W * 0.088, 92), 138);
  const list: Plant[] = [];
  const row = (
    layer: 0 | 1 | 2,
    step: number,
    low: number,
    high: number,
    scale: number,
  ) => {
    const n = Math.ceil(W / (unit * step)) + 2;
    let last = -1;
    for (let i = 0; i < n; i++) {
      const x = (i - 0.5 + (rnd() - 0.5) * 0.8) * unit * step;
      let pick = Math.floor(rnd() * BAG.length);
      if (BAG[pick] === BAG[last]) pick = (pick + 5) % BAG.length;
      last = pick;
      // White, out of focus, looks like fog: in front there are only leaves and colour
      const front: Kind[] = ["leaf", "pinkA", "leaf", "coral", "leaf", "roseA"];
      const kind = layer === 2 ? front[i % front.length] : BAG[pick];
      const reach = low + (high - low) * rnd();
      list.push({
        kind,
        layer,
        x,
        height: H * reach * (layer === 2 ? 1 : outline(x / 1440)),
        size: unit * scale * (0.82 + rnd() * 0.36) * SPRITES[kind][2],
        flip: rnd() < 0.5 ? 1 : -1,
        rest: (rnd() - 0.5) * 0.3,
        push: 0,
        speed: 0,
        nod: 0,
        nodSpeed: 0,
        loose: 0.75 + rnd() * 0.5,
        blades: [0, 1, 2].map(() => [
          (rnd() - 0.5) * unit * step * 1.5,
          H * (0.24 + rnd() * 0.32),
          (rnd() - 0.5) * 0.7,
        ]),
      });
    }
  };
  row(0, 0.36, 0.5, 0.98, 0.56);
  row(1, 0.5, 0.3, 0.98, 1);
  row(2, 0.7, 0, 0.13, 1.5);
  // Tall ones first, so that the short ones are in front of their stems
  return list.sort((a, b) => a.layer - b.layer || b.height - a.height);
}

export function createFlowers(
  canvas: HTMLCanvasElement,
  atlas: CanvasImageSource,
) {
  const ctx = canvas.getContext("2d")!;
  let field: Plant[] = [];
  let W = 0;
  let H = 0;
  let dpr = 1;
  let before = 0;
  const pointer = { x: -1e4, y: 0, vx: 0, vy: 0 };
  let gust = 0;

  const fit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const d = Math.min(window.devicePixelRatio || 1, 2, 3200 / w);
    if (w === W && h === H && d === dpr) return;
    [W, H, dpr] = [w, h, d];
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
    // The room above the field is for the tallest heads
    field = plant(w, h * 0.8);
  };

  const wind = (x: number, t: number) =>
    0.075 * Math.sin(t * 1.05 - x * 0.0042) +
    0.045 * Math.sin(t * 1.9 - x * 0.009 + 1.3) +
    0.05 * Math.sin(t * 0.37 - x * 0.0016) * Math.sin(t * 0.83 + x * 0.003);

  const step = (p: Plant, t: number, dt: number) => {
    const lean = p.rest + p.push;
    const hx = p.x + Math.sin(lean) * p.height;
    const hy = H - Math.cos(lean) * p.height;
    let force = wind(p.x + p.layer * 90, t) * 26 * p.loose + gust * p.loose;
    // The pointer moves what it touches, the way it's going, and keeps it a little apart
    const dx = hx - pointer.x;
    const dy = (hy - pointer.y) * 0.75;
    const near = Math.exp(-(dx * dx + dy * dy) / (2 * 95 * 95));
    if (near > 0.01) {
      force += near * Math.max(-26, Math.min(26, pointer.vx * 0.022));
      force += near * 7 * Math.tanh(dx / 40);
    }
    p.speed += (force - p.push * 26 - p.speed * 4.2) * dt;
    p.push = Math.max(-0.75, Math.min(0.75, p.push + p.speed * dt));
    p.nodSpeed += ((p.push - p.nod) * 60 - p.nodSpeed * 6) * dt;
    p.nod += p.nodSpeed * dt;
  };

  const blade = (x: number, h: number, lean: number, wide: number) => {
    const tx = x + Math.sin(lean) * h;
    const ty = H + 6 - Math.cos(lean) * h;
    ctx.beginPath();
    ctx.moveTo(x - wide, H + 6);
    ctx.quadraticCurveTo(x - wide * 0.6, H - h * 0.55, tx, ty);
    ctx.quadraticCurveTo(x + wide * 1.1, H - h * 0.5, x + wide, H + 6);
    ctx.fill();
  };

  const paint = (p: Plant, t: number) => {
    const [cell, side] = SPRITES[p.kind];
    const lean = p.rest + p.push;
    const x = p.x + Math.sin(lean) * p.height;
    const y = H + 6 - Math.cos(lean) * p.height;
    const natural = ((side * p.flip) / 180) * Math.PI;
    const turn = p.rest * 0.4 + p.push * 0.55 + p.nod * 0.65;
    if (p.layer < 2) {
      ctx.fillStyle = p.layer ? "#4f8a34" : "#7fb07a";
      if (p.layer)
        p.blades.forEach(([bx, h, l], i) => {
          ctx.fillStyle = i ? "#5c9a3c" : "#3f7a30";
          blade(p.x + bx, h, l + p.push * 0.8 + wind(p.x + bx, t) * 0.6, 3);
        });
      // The stem reaches the flower from behind, along its axis
      const along = natural + turn;
      const cx = x - Math.sin(along) * p.height * 0.42;
      const cy = y + Math.cos(along) * p.height * 0.42;
      const wide = p.size * (p.layer ? 0.034 : 0.04);
      ctx.lineCap = "round";
      ctx.lineWidth = wide;
      ctx.strokeStyle = p.layer ? "#3d7429" : "#7fae78";
      ctx.beginPath();
      ctx.moveTo(p.x, H + 6);
      ctx.quadraticCurveTo(cx, cy, x, y);
      ctx.stroke();
      if (p.layer) {
        ctx.lineWidth = wide * 0.4;
        ctx.strokeStyle = "#8cc25a";
        ctx.beginPath();
        ctx.moveTo(p.x - wide * 0.22, H + 6);
        ctx.quadraticCurveTo(cx - wide * 0.22, cy, x - wide * 0.22, y);
        ctx.stroke();
      }
    }
    const big = p.layer === 1;
    const c = big ? 300 : 150;
    const ox = big ? 0 : p.layer === 0 ? 0 : 1050;
    const oy = big ? 0 : 600;
    // A cell is 2.9 petals wide, and the very soft ones have more air around
    const s = p.size * 1.3 * (p.layer === 2 ? 1.4 : 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(p.flip, 1);
    if (p.layer === 0) ctx.globalAlpha = 0.92;
    ctx.drawImage(
      atlas,
      ox + (cell % 7) * c,
      oy + Math.floor(cell / 7) * c,
      c,
      c,
      -s / 2,
      -s / 2,
      s,
      s,
    );
    ctx.restore();
  };

  return {
    draw(ms: number) {
      fit();
      const t = ms / 1000;
      // Short, even steps: the springs stay calm after a pause
      const dt = Math.min(Math.max(t - before, 0), 0.05) / 2;
      before = t;
      for (let k = 0; k < 2; k++) field.forEach((p) => step(p, t, dt));
      pointer.vx *= 0.86;
      gust *= 0.94;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      field.forEach((p) => paint(p, t));
    },
    /** Pointer position over the page, and its speed in px per second. */
    touch(clientX: number, clientY: number, vx: number) {
      const box = canvas.getBoundingClientRect();
      pointer.x = clientX - box.left;
      pointer.y = clientY - box.top;
      pointer.vx = pointer.vx * 0.5 + vx * 0.5;
    },
    leave() {
      pointer.x = -1e4;
    },
    /** A puff of air, as when the page moves. */
    blow(strength: number) {
      gust = Math.max(-5, Math.min(5, gust + strength));
    },
  };
}
