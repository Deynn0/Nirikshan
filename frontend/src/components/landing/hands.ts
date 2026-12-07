// Hand geometry and offscreen 2D canvas textures for the WebGL hero hands and 2D fallback
import { palette } from "../../landing/palette";

export type Hue = "rose" | "violet";

export const TEX_RES = 2;

// Hand-local units: a right hand seen palm first, thumb and index forming a ring on the left
export const RING = { x: 112, y: 222 };
export const PALM_EYE = { x: 243, y: 326 };
export const PIVOT = { x: 243, y: 456 };
// Hand-local y that sits on the block tops when a hand is fully up; the wrist and cuff stay below it
export const CUT = 392;
// The cuff starts well below the cut, so lifting a hand to hold the certificate shows wrist, not sleeve
export const CUFF_TOP = 540;

// Two poses share one command layout (M, C, C) so they interpolate number by number
const INDEX = {
  ok: [178, 262, 178, 185.5, 148.5, 156, 112, 156, 75.5, 156, 46, 185.5, 46, 222],
  open: [178, 262, 177.5, 226, 177, 200, 176.5, 176, 176, 150, 175, 120, 174, 92],
};
const THUMB = {
  ok: [172, 348, 162, 318, 148.5, 288, 112, 288, 75.5, 288, 46, 258.5, 46, 222],
  open: [186, 354, 150, 346, 122, 328, 106, 302, 92, 278, 82, 254, 76, 232],
};
const NAIL = { ok: [46, 222], open: [174, 104] };

function lerpHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(lerp((pa >> 16) & 255, (pb >> 16) & 255, t));
  const g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, t));
  const bl = Math.round(lerp(pa & 255, pb & 255, t));
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

export const HUES: Record<Hue, { base: string; shade: string; tips: [string, string, string]; nail: string }> = {
  violet: { base: "#7428ea", shade: "#5d1fc2", tips: [palette.brand[200], palette.peach, "#ffffff"], nail: "#ffffff" },
  rose: { base: "#d97398", shade: "#c45b84", tips: [palette.lilac, palette.peach, "#ffffff"], nail: "#ffffff" },
};
export const CUFF = { body: "#ffffff", band: palette.brand[100], dots: palette.brand[400] };
export const EYE_INK = palette.ink;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function bezier(nums: number[]): Path2D | null {
  if (typeof Path2D === "undefined") return null;
  const n = nums.map((v) => v.toFixed(2));
  return new Path2D(
    `M ${n[0]} ${n[1]} C ${n[2]} ${n[3]} ${n[4]} ${n[5]} ${n[6]} ${n[7]} C ${n[8]} ${n[9]} ${n[10]} ${n[11]} ${n[12]} ${n[13]}`,
  );
}

function traceBezier(ctx: CanvasRenderingContext2D, nums: number[], color: string, width: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  const p = bezier(nums);
  if (p) {
    ctx.stroke(p);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(nums[0], nums[1]);
  ctx.bezierCurveTo(nums[2], nums[3], nums[4], nums[5], nums[6], nums[7]);
  ctx.bezierCurveTo(nums[8], nums[9], nums[10], nums[11], nums[12], nums[13]);
  ctx.stroke();
}

function mixNums(a: number[], b: number[], t: number) {
  return a.map((v, i) => lerp(v, b[i], t));
}

function strokeQuad(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  mx: number,
  my: number,
  x1: number,
  y1: number,
  color: string,
  width: number,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(mx, my, x1, y1);
  ctx.stroke();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
  ctx.fill();
}

// The free fingers (middle, ring, little); thumb and index stay closed around the eye in pose 0
export const FREE_FINGERS = [
  { b: [222, 262], t: [220, 72], w: 42, dot: 12, r: 10 },
  { b: [267, 264], t: [271, 90], w: 42, dot: 12, r: 10 },
  { b: [309, 272], t: [319, 142], w: 39, dot: 11, r: 9.5 },
] as const;

export type Folds = [number, number, number];

export function fingerTip(j: number, f: number, smile = 0): [number, number] {
  const F = FREE_FINGERS[j];
  const k = 1 - 0.46 * Math.max(-0.15, Math.min(1.1, f));
  const leanX = -6 * smile;
  const leanY = j * 3 * smile;
  return [
    F.b[0] + (F.t[0] - F.b[0]) * k + leanX,
    F.b[1] + (F.t[1] - F.b[1]) * k + leanY,
  ];
}

// Texture windows in hand units
export const UPPER_BOX = { x0: -24, y0: 18, x1: 384, y1: 524 };
export const CUFF_BOX = { x0: 150, y0: 380, x1: 336, y1: 820 };

// Fingers, thumb and palm: everything that leans about the wrist pivot
export function drawUpper(
  ctx: CanvasRenderingContext2D,
  hue: Hue,
  pose: number,
  tapDeg: number,
  folds: Folds = [0, 0, 0],
  smile = 0,
) {
  const c = HUES[hue];
  ctx.lineCap = "round";

  // 1. Index finger (blends from shaded OK ring to base palm tone when open)
  const indexCol = lerpHex(c.shade, c.base, Math.min(1, Math.max(0, pose)));
  ctx.save();
  ctx.translate(178, 244);
  ctx.rotate((tapDeg * Math.PI) / 180);
  ctx.translate(-178, -244);
  traceBezier(ctx, mixNums(INDEX.ok, INDEX.open, pose), indexCol, 42);
  ctx.restore();

  // 2. Free fingers (middle, ring, little)
  FREE_FINGERS.forEach((F, j) => {
    const f = folds[j];
    const [tx, ty] = fingerTip(j, f, smile);
    const mx = (F.b[0] + tx) / 2 - 4 * smile;
    const my = (F.b[1] + ty) / 2;
    strokeQuad(ctx, F.b[0], F.b[1], mx, my, tx, ty, c.base, F.w);
    const len = Math.hypot(tx - F.b[0], ty - F.b[1]) || 1;
    const ux = (tx - F.b[0]) / len;
    const uy = (ty - F.b[1]) / len;
    if (f > 0.02) {
      ctx.strokeStyle = c.shade;
      ctx.lineWidth = F.w * 0.94;
      ctx.globalAlpha = Math.min(1, f * 1.4);
      ctx.beginPath();
      ctx.moveTo(tx - ux * len * 0.2 * f, ty - uy * len * 0.2 * f);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    dot(ctx, tx - ux * F.dot, ty - uy * F.dot, F.r * (1 - 0.25 * Math.max(0, f)), c.tips[j]);
  });

  // 3. Thumb + smooth thumb-palm web when opening
  traceBezier(ctx, mixNums(THUMB.ok, THUMB.open, pose), c.base, 42);
  if (pose > 0.05) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, pose * 1.15);
    ctx.fillStyle = c.base;
    ctx.beginPath();
    ctx.moveTo(188, 260);
    ctx.quadraticCurveTo(152, 294, 134, 326);
    ctx.lineTo(186, 368);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 4. Palm contour + seamless circular wrist joint centered on PIVOT (243, 456)
  ctx.fillStyle = c.base;
  ctx.beginPath();
  ctx.moveTo(328, 272);
  ctx.bezierCurveTo(336, 310, 330, 362, 306, 396);
  ctx.lineTo(306, PIVOT.y);
  ctx.arc(PIVOT.x, PIVOT.y, 63, 0, Math.PI, false);
  ctx.lineTo(180, 396);
  ctx.bezierCurveTo(170, 365, 168, 340, 172, 320);
  ctx.bezierCurveTo(172, 320, 175, 290, 184, 255);
  ctx.bezierCurveTo(184, 255, 210, 252, 260, 254);
  ctx.bezierCurveTo(260, 254, 300, 260, 328, 272);
  ctx.closePath();
  ctx.fill();

  // Knuckle root blends
  dot(ctx, 184, 262, 20, indexCol);
  dot(ctx, 222, 262, 21, c.base);
  dot(ctx, 267, 264, 21, c.base);
  dot(ctx, 309, 272, 19.5, c.base);

  // In OK pose, keep a crisp circular eye cutout around RING (112, 222)
  if (pose < 0.25) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(RING.x, RING.y, 45 * (1 - pose * 4), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Fingertip accent on index tip (white nail in OK, soft tip dot in open palm)
  const nailCol = lerpHex(c.nail, c.tips[0], Math.min(1, Math.max(0, pose)));
  dot(ctx, lerp(NAIL.ok[0], NAIL.open[0], pose), lerp(NAIL.ok[1], NAIL.open[1], pose), 9.5, nailCol);
}

// Wrist and cuff: rounded top cap centered at PIVOT so tilting never exposes a seam
export function drawCuff(ctx: CanvasRenderingContext2D, hue: Hue, bottom = CUFF_BOX.y1) {
  const c = HUES[hue];
  ctx.fillStyle = c.base;
  ctx.beginPath();
  ctx.arc(PIVOT.x, PIVOT.y, 63, Math.PI, 0, false);
  ctx.lineTo(306, CUFF_TOP + 40);
  ctx.lineTo(180, CUFF_TOP + 40);
  ctx.closePath();
  ctx.fill();
  roundRect(ctx, 158, CUFF_TOP, 170, bottom - CUFF_TOP + 40, 30, CUFF.body);
  ctx.save();
  ctx.beginPath();
  ctx.rect(158, CUFF_TOP + 30, 170, bottom - CUFF_TOP + 10);
  ctx.clip();
  ctx.fillStyle = CUFF.dots;
  for (let y = CUFF_TOP + 26; y < bottom + 34; y += 34) {
    for (let x = 136; x < 340; x += 34) {
      ctx.beginPath();
      ctx.moveTo(x + 13, y + 10);
      ctx.arc(x + 8, y + 10, 5, 0, Math.PI * 2);
      ctx.moveTo(x + 30, y + 27);
      ctx.arc(x + 25, y + 27, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  roundRect(ctx, 158, CUFF_TOP, 170, 30, 15, CUFF.band);
}

// Almond eye drawn around (0,0) in hand units for the 2D fallback path
export function drawEye(ctx: CanvasRenderingContext2D, px = 0, py = 0, open = 1) {
  ctx.save();
  if (open < 0.32) {
    ctx.strokeStyle = EYE_INK;
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-36, 1);
    ctx.quadraticCurveTo(0, 15, 36, 1);
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.scale(1, Math.max(0.05, open));
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(-40, 0);
  ctx.bezierCurveTo(-24, -32, 24, -32, 40, 0);
  ctx.bezierCurveTo(24, 32, -24, 32, -40, 0);
  ctx.closePath();
  ctx.fill();
  ctx.clip();
  ctx.scale(1, 1 / Math.max(0.05, open));

  const s = 28;
  const r = 8;
  roundRect(ctx, px - s / 2, py - s / 2, s, s, r, EYE_INK);
  dot(ctx, px - 4.8, py - 5.5, 4.4, "#ffffff");
  ctx.restore();
}

export type HandPose = {
  hue: Hue;
  mirror: boolean;
  pose: number; // 0 OK sign, 1 open "wait" palm
  tapDeg?: number;
  folds?: Folds;
  smile?: number;
  tilt?: number; // degrees, screen space, about wrist pivot
  eye?: { px: number; py: number; open: number };
};

// Whole hand for 2D fallback canvas, clipped at hand-local y = clipY
export function drawWholeHand(ctx: CanvasRenderingContext2D, h: HandPose, clipY = CUT) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(-200, -200, 760, clipY + 200);
  ctx.clip();
  ctx.lineCap = "round";
  if (h.mirror) {
    ctx.translate(360, 0);
    ctx.scale(-1, 1);
  }
  drawCuff(ctx, h.hue, Math.max(clipY + 40, CUFF_TOP + 80));
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(-200, -200, 760, clipY + 200);
  ctx.clip();
  const pvx = h.mirror ? 360 - PIVOT.x : PIVOT.x;
  ctx.translate(pvx, PIVOT.y);
  ctx.rotate(((h.tilt ?? 0) * Math.PI) / 180);
  ctx.translate(-pvx, -PIVOT.y);

  ctx.save();
  if (h.mirror) {
    ctx.translate(360, 0);
    ctx.scale(-1, 1);
  }
  drawUpper(ctx, h.hue, h.pose, h.tapDeg ?? 0, h.folds, h.smile ?? 0);
  ctx.restore();

  const ex = lerp(RING.x, PALM_EYE.x, h.pose);
  const ey = lerp(RING.y, PALM_EYE.y, h.pose);
  ctx.translate(h.mirror ? 360 - ex : ex, ey);
  const sc = lerp(1, 1.08, h.pose);
  ctx.scale(sc, sc);
  drawEye(ctx, h.eye?.px ?? 0, h.eye?.py ?? 0, h.eye?.open ?? 1);
  ctx.restore();
}

// Double-tap confirmation animation (760 ms)
export function tapAngle(elapsedMs: number): number {
  const u = elapsedMs / 760;
  if (u <= 0 || u >= 1) return 0;
  const keys: [number, number][] = [
    [0, 0],
    [0.22, 11],
    [0.42, -2],
    [0.62, 8],
    [1, 0],
  ];
  for (let i = 1; i < keys.length; i++) {
    if (u <= keys[i][0]) {
      const [t0, a0] = keys[i - 1];
      const [t1, a1] = keys[i];
      const k = (u - t0) / (t1 - t0);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      return lerp(a0, a1, e);
    }
  }
  return 0;
}

export function createUpperCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = (UPPER_BOX.x1 - UPPER_BOX.x0) * TEX_RES;
  canvas.height = (UPPER_BOX.y1 - UPPER_BOX.y0) * TEX_RES;
  return canvas;
}

export function paintUpperCanvas(
  canvas: HTMLCanvasElement,
  hue: Hue,
  pose: number,
  tapDeg: number,
  folds: Folds,
  smile = 0,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(TEX_RES, TEX_RES);
  ctx.translate(-UPPER_BOX.x0, -UPPER_BOX.y0);
  drawUpper(ctx, hue, pose, tapDeg, folds, smile);
  ctx.restore();
}

export function createCuffCanvas(hue: Hue): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = (CUFF_BOX.x1 - CUFF_BOX.x0) * TEX_RES;
  canvas.height = (CUFF_BOX.y1 - CUFF_BOX.y0) * TEX_RES;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.save();
    ctx.scale(TEX_RES, TEX_RES);
    ctx.translate(-CUFF_BOX.x0, -CUFF_BOX.y0);
    drawCuff(ctx, hue, CUFF_BOX.y1);
    ctx.restore();
  }
  return canvas;
}
