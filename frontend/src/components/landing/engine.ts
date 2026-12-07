import {
  CUT,
  FREE_FINGERS,
  PALM_EYE,
  PIVOT,
  RING,
  fingerTip,
  tapAngle,
  type Folds,
  type Hue,
} from "./hands";

export const FOV = 50;
export const CAM_H = 1.2;
export const G0 = 0.13;
export const NEAR = 1.8;
export const FAR = 31;
export const BOTTOM = -0.7;
export const FLOW_SPEED = 0.15;
export const MAX_U = 4.24;

export const T = {
  copyOut: [0.04, 0.24] as const,
  move: [0.08, 0.52] as const,
  card1Up: [0.20, 0.56] as const,
  captionIn: [0.28, 0.46] as const,
  scan1: [0.60, 0.80] as const,
  read1: [0.80, 1.70] as const,
  confirm: 1.74,
  card1Down: [2.00, 2.18] as const,
  step2: 2.16,
  card2Up: [2.16, 2.40] as const,
  scan2: [2.44, 2.64] as const,
  flag: 2.80,
  palm: 3.02,
  card2Down: [3.40, 3.60] as const,
  captionOut: [3.44, 3.62] as const,
  handsDown: [3.56, 4.02] as const,
  fade: [3.90, 4.24] as const,
};

export type Beats = {
  step: 1 | 2;
  checked: 0 | 1 | 2 | 3;
  confirmed: boolean;
  flagged: boolean;
  palm: boolean;
};

export type Spring = { x: number; v: number };

export function springTo(s: Spring, target: number, dt: number, k: number, c: number) {
  const a = -k * (s.x - target) - c * s.v;
  s.v += a * dt;
  s.x += s.v * dt;
}

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const clamp01 = (v: number) => clamp(v, 0, 1);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0 || 1));
  return t * t * (3 - 2 * t);
};
export const seg = (u: number, [a, b]: readonly [number, number]) => clamp01((u - a) / (b - a || 1));
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number, c1 = 1.25) => {
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export type HandAnchor = { x: number; tilt: number; yOff: number };

export type Layout = {
  w: number;
  h: number;
  wide: boolean;
  shift: number;
  horizonY: number;
  groundY: number;
  clipY: number;
  cardBottom: number;
  left: number;
  fs: number;
  copyW: number;
  s: number;
  cx: number;
  pair: number;
  cw: number;
  ch: number;
  inset: number;
  ringY: number;
  card: { x: number; y: number; w: number; h: number };
  hero: [HandAnchor, HandAnchor];
  hold: [HandAnchor, HandAnchor];
  sectionHeight: number;
};

function computeHoldAnchor(
  mirror: boolean,
  targetRingX: number,
  ringY: number,
  tiltDeg: number,
  groundY: number,
  s: number,
): HandAnchor {
  const dx = (mirror ? -1 : 1) * (RING.x - PIVOT.x);
  const dy = RING.y - PIVOT.y;
  const rad = (tiltDeg * Math.PI) / 180;
  const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
  const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
  const x = targetRingX - rx * s;
  const restRingY = groundY + (PIVOT.y - CUT + ry) * s;
  const yOff = (restRingY - ringY) / Math.max(s, 1e-4);
  return { x, tilt: tiltDeg, yOff };
}

export function computeLayout(w: number, h: number, cardRatio = 1.12): Layout {
  const safeW = Math.max(320, w);
  const safeH = Math.max(480, h);
  const wide = safeW >= 900;

  if (wide) {
    const shift = 0.2;
    const horizonY = 0.6 * safeH;
    const groundY = 0.78 * safeH;
    const clipY = groundY + 0.115 * safeH;
    const cardBottom = groundY + 0.095 * safeH;
    const left = Math.max(28, (safeW - 1152) / 2 + 24);
    const fs = clamp(Math.min(0.046 * safeW, 0.082 * safeH), 40, 92);
    const copyW = Math.max(470, fs * 7.3);
    const s = clamp(
      Math.min((groundY - 0.33 * safeH) / 341, (safeW - 32 - (left + copyW) - 24) / 740),
      0.5,
      1.3,
    );
    const minCx = left + copyW + 24 + 370 * s;
    const cw = clamp(0.23 * safeW, 330, 460);
    const inset = 30;
    const maxCx = safeW - 28 - Math.max(370 * s, cw / 2 - inset + 265 * s);
    const cx = minCx <= maxCx ? clamp(0.71 * safeW, minCx, maxCx) : (minCx + maxCx) * 0.5;
    const pair = 214 * s;
    const ch = cw * cardRatio;
    const card = { x: cx - cw / 2, y: cardBottom - ch, w: cw, h: ch };
    const ringY = card.y - 36 * s;

    return {
      w: safeW,
      h: safeH,
      wide,
      shift,
      horizonY,
      groundY,
      clipY,
      cardBottom,
      left,
      fs,
      copyW,
      s,
      cx,
      pair,
      cw,
      ch,
      inset,
      ringY,
      card,
      hero: [
        { x: cx - pair, tilt: -5, yOff: 0 },
        { x: cx + pair, tilt: 6, yOff: 0 },
      ],
      hold: [
        computeHoldAnchor(true, card.x + inset, ringY, 6, groundY, s),
        computeHoldAnchor(false, card.x + cw - inset, ringY, -6, groundY, s),
      ],
      sectionHeight: Math.round((MAX_U + 1) * safeH),
    };
  }

  const shift = 0.26;
  const horizonY = 0.63 * safeH;
  const groundY = 0.86 * safeH;
  const clipY = groundY + 0.115 * safeH;
  const cardBottom = groundY + 0.095 * safeH;
  const left = 20;
  const fs = clamp(Math.min(0.088 * safeW, 0.056 * safeH), 30, 46);
  const copyW = safeW - 40;
  const s = clamp(safeW / 390, 0.82, 1.5) * 0.5;
  const cx = safeW / 2;
  const pair = 226 * s;
  const cw = Math.min(safeW - 120, 300);
  const ch = cw * cardRatio;
  const inset = 46;
  const card = { x: cx - cw / 2, y: cardBottom - ch, w: cw, h: ch };
  const ringY = card.y - 28 * s;

  return {
    w: safeW,
    h: safeH,
    wide,
    shift,
    horizonY,
    groundY,
    clipY,
    cardBottom,
    left,
    fs,
    copyW,
    s,
    cx,
    pair,
    cw,
    ch,
    inset,
    ringY,
    card,
    hero: [
      { x: cx - pair, tilt: -5, yOff: 0 },
      { x: cx + pair, tilt: 6, yOff: 0 },
    ],
    hold: [
      computeHoldAnchor(true, card.x + inset, ringY, 7, groundY, s),
      computeHoldAnchor(false, card.x + cw - inset, ringY, -7, groundY, s),
    ],
    sectionHeight: Math.round((MAX_U + 1) * safeH),
  };
}

export function projection(layout: Layout) {
  const { w, h, shift } = layout;
  const p5 = 1 / Math.tan(((FOV / 2) * Math.PI) / 180);
  const p0 = p5 / (w / Math.max(1, h));
  const project = (sx: number, sy: number, planeY = G0) => {
    const ny = 1 - (2 * sy) / Math.max(1, h);
    const den = -ny - shift;
    if (den <= 1e-4) return null;
    const d = (p5 * (CAM_H - planeY)) / den;
    const nx = (2 * sx) / Math.max(1, w) - 1;
    return { x: (nx * d) / p0, z: -d, d };
  };
  const pxPerWorld = (d: number) => (p5 * (h / 2)) / Math.max(d, 1e-4);
  return Object.assign(project, { p5, p0, pxPerWorld });
}

export type HandRuntime = {
  hue: Hue;
  mirror: boolean;
  wristX: number;
  yOff: number;
  tilt: number;
  pose: number;
  tapDeg: number;
  folds: Folds;
  smile: number;
  vis: number;
  eye: { px: number; py: number; open: number; sx: number; sy: number };
  // Internal springs & timers
  foldSprings: [Spring, Spring, Spring];
  touchUntil: [number, number, number];
  leanSpring: Spring;
  pxSpring: Spring;
  pySpring: Spring;
  openSpring: Spring;
  blinkStart: number;
  nextBlink: number;
  tapStart: number;
  liftSpring: Spring;
  palmTiltSpring: Spring;
  poseTarget: number;
  poseFrom: number;
  poseStart: number;
};

export type HoleRuntime = {
  x: number;
  z: number;
  rx: number;
  rz: number;
  dSpring: Spring;
  vis: number;
  glow: number;
  open: number;
  prevSx: number;
  prevSy: number;
  hasPrev: boolean;
};

export type StoryRefs = {
  section: HTMLElement | null;
  copy: HTMLElement | null;
  caption: HTMLElement | null;
  card1: HTMLElement | null;
  card2: HTMLElement | null;
  scan1: HTMLElement | null;
  scan2: HTMLElement | null;
  fade: HTMLElement | null;
  cardClip: HTMLElement | null;
};

function createHandRuntime(hue: Hue, mirror: boolean, nowMs: number): HandRuntime {
  return {
    hue,
    mirror,
    wristX: 0,
    yOff: -560,
    tilt: 0,
    pose: 0,
    tapDeg: 0,
    folds: [0, 0, 0],
    smile: 1,
    vis: 0,
    eye: { px: 0, py: 0, open: 1, sx: 0, sy: 0 },
    foldSprings: [
      { x: 0, v: 0 },
      { x: 0, v: 0 },
      { x: 0, v: 0 },
    ],
    touchUntil: [-1, -1, -1],
    leanSpring: { x: 0, v: 0 },
    pxSpring: { x: 0, v: 0 },
    pySpring: { x: 0, v: 0 },
    openSpring: { x: 1, v: 0 },
    blinkStart: -1,
    nextBlink: nowMs + 3000 + Math.random() * 5000,
    tapStart: -1,
    liftSpring: { x: 0, v: 0 },
    palmTiltSpring: { x: 0, v: 0 },
    poseTarget: 0,
    poseFrom: 0,
    poseStart: -10000,
  };
}

function createHoleRuntime(open: number): HoleRuntime {
  return {
    x: 0,
    z: -4,
    rx: 0.3,
    rz: 0.16,
    dSpring: { x: 0, v: 0 },
    vis: 0,
    glow: 0,
    open,
    prevSx: 0,
    prevSy: 0,
    hasPrev: false,
  };
}

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = wx * vx + wy * vy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const b = c1 / c2;
  return Math.hypot(px - (ax + b * vx), py - (ay + b * vy));
}

export class Engine {
  layout: Layout;
  proj: ReturnType<typeof projection>;
  reduced = false;
  flow = 0;
  u = 0;
  uTarget = 0;
  cardRatio = 1.12;
  introStartMs: number;
  nowMs = 0;

  pointer = { x: 0, y: 0, has: false, isTouch: false };
  focusTarget: { x: number; y: number } | null = null;
  cursorWorld = { x: 0, z: -4, strength: 0 };
  hoveredFinger: { hand: 0 | 1; finger: 0 | 1 | 2; tipX: number; tipY: number } | null = null;

  hands: [HandRuntime, HandRuntime];
  holes: [HoleRuntime, HoleRuntime, HoleRuntime];

  beats: Beats = {
    step: 1,
    checked: 0,
    confirmed: false,
    flagged: false,
    palm: false,
  };
  private prevU = 0;
  private confirmedTriggered = false;
  private onBeatsChange?: (b: Beats) => void;

  refs: StoryRefs = {
    section: null,
    copy: null,
    caption: null,
    card1: null,
    card2: null,
    scan1: null,
    scan2: null,
    fade: null,
    cardClip: null,
  };

  constructor(w: number, h: number, onBeatsChange?: (b: Beats) => void) {
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    this.nowMs = now;
    this.introStartMs = now;
    this.onBeatsChange = onBeatsChange;
    this.layout = computeLayout(w, h, this.cardRatio);
    this.proj = projection(this.layout);
    this.hands = [
      createHandRuntime("rose", true, now),
      createHandRuntime("violet", false, now),
    ];
    this.holes = [
      createHoleRuntime(1),
      createHoleRuntime(1),
      createHoleRuntime(0),
    ];
  }

  setOnBeatsChange(cb?: (b: Beats) => void) {
    this.onBeatsChange = cb;
  }

  resize(w: number, h: number, cardRatio?: number) {
    if (cardRatio && cardRatio > 0.5 && cardRatio < 2.2) {
      this.cardRatio = cardRatio;
    }
    this.layout = computeLayout(w, h, this.cardRatio);
    this.proj = projection(this.layout);
  }

  setReduced(reduced: boolean) {
    this.reduced = reduced;
  }

  setPointer(x: number, y: number, isTouch = false) {
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.has = true;
    this.pointer.isTouch = isTouch;
  }

  clearPointer() {
    this.pointer.has = false;
    this.hoveredFinger = null;
  }

  setFocusTarget(rect: DOMRect | null) {
    if (!rect) {
      this.focusTarget = null;
      return;
    }
    this.focusTarget = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  }

  handleTap(x: number, y: number) {
    this.setPointer(x, y, true);
    const hit = this.hitTestFingers(x, y);
    if (hit) {
      this.hands[hit.hand].touchUntil[hit.finger] = this.nowMs + 650;
      this.hoveredFinger = hit;
    }
  }

  private handPointToScreen(handIdx: 0 | 1, hx: number, hy: number): { sx: number; sy: number } {
    const h = this.hands[handIdx];
    const L = this.layout;
    const lx = (h.mirror ? -1 : 1) * (hx - PIVOT.x);
    const ly = hy - PIVOT.y;
    const rad = (h.tilt * Math.PI) / 180;
    const rx = lx * Math.cos(rad) - ly * Math.sin(rad);
    const ry = lx * Math.sin(rad) + ly * Math.cos(rad);
    return {
      sx: h.wristX + rx * L.s,
      sy: L.groundY + (PIVOT.y - CUT - h.yOff) * L.s + ry * L.s,
    };
  }

  private hitTestFingers(
    px: number,
    py: number,
  ): { hand: 0 | 1; finger: 0 | 1 | 2; tipX: number; tipY: number } | null {
    const L = this.layout;
    let best: { hand: 0 | 1; finger: 0 | 1 | 2; tipX: number; tipY: number; dist: number } | null = null;
    for (const handIdx of [0, 1] as const) {
      const h = this.hands[handIdx];
      if (h.vis < 0.35) continue;
      for (const j of [0, 1, 2] as const) {
        const F = FREE_FINGERS[j];
        const [tx, ty] = fingerTip(j, h.folds[j], h.smile);
        const a = this.handPointToScreen(handIdx, F.b[0], F.b[1]);
        const b = this.handPointToScreen(handIdx, tx, ty);
        const d = distToSegment(px, py, a.sx, a.sy, b.sx, b.sy);
        const threshold = F.w * 0.7 * L.s;
        if (d <= threshold && (!best || d < best.dist)) {
          best = { hand: handIdx, finger: j, tipX: b.sx, tipY: b.sy, dist: d };
        }
      }
    }
    return best ? { hand: best.hand, finger: best.finger, tipX: best.tipX, tipY: best.tipY } : null;
  }

  private fieldCenter(fieldName: string, cardEl: HTMLElement | null): { x: number; y: number } | null {
    if (!cardEl) return null;
    const el = cardEl.querySelector(`[data-field="${fieldName}"]`) as HTMLElement | null;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return null;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  private updateScrollTarget() {
    const sec = this.refs.section;
    if (!sec) return;
    const rect = sec.getBoundingClientRect();
    this.uTarget = clamp(-rect.top / Math.max(1, this.layout.h), 0, MAX_U);
  }

  step(rawDt: number, nowMs: number) {
    const dt = Math.min(Math.max(rawDt, 0.001), 1 / 30);
    this.nowMs = nowMs;
    const L = this.layout;

    // 1. Scroll progress
    this.updateScrollTarget();
    if (this.reduced) {
      this.u = 0;
    } else {
      const damp = 1 - Math.exp(-dt * 9);
      this.u += (this.uTarget - this.u) * damp;
      if (Math.abs(this.uTarget - this.u) < 1e-4) this.u = this.uTarget;
    }
    const u = this.u;

    // 2. Flow treadmill
    if (!this.reduced) {
      this.flow += dt * FLOW_SPEED;
    }

    // 3. Discrete beats
    const nextBeats: Beats = {
      step: u >= T.step2 ? 2 : 1,
      checked: u >= T.read1[0] + 0.88 ? 3 : u >= T.read1[0] + 0.58 ? 2 : u >= T.read1[0] + 0.28 ? 1 : 0,
      confirmed: u >= T.confirm,
      flagged: u >= T.flag,
      palm: u >= T.palm,
    };

    if (
      nextBeats.step !== this.beats.step ||
      nextBeats.checked !== this.beats.checked ||
      nextBeats.confirmed !== this.beats.confirmed ||
      nextBeats.flagged !== this.beats.flagged ||
      nextBeats.palm !== this.beats.palm
    ) {
      this.beats = nextBeats;
      this.onBeatsChange?.(nextBeats);
    }

    // Double-tap confirmation trigger when crossing T.confirm forward
    if (u >= T.confirm && this.prevU < T.confirm && !this.confirmedTriggered) {
      this.confirmedTriggered = true;
      this.hands[0].tapStart = nowMs;
      this.hands[1].tapStart = nowMs + 60;
    } else if (u < T.confirm - 0.04) {
      this.confirmedTriggered = false;
    }
    this.prevU = u;

    // 4. Story segments
    const copyOut = seg(u, T.copyOut);
    const moveT = easeInOutCubic(seg(u, T.move));
    const card1UpT = easeOutCubic(seg(u, T.card1Up));
    const card1DownT = easeInOutCubic(seg(u, T.card1Down));
    const card1Vis = card1UpT * (1 - card1DownT);

    const card2UpT = easeOutCubic(seg(u, T.card2Up));
    const card2DownT = easeInOutCubic(seg(u, T.card2Down));
    const card2Vis = card2UpT * (1 - card2DownT);

    const capIn = easeOutCubic(seg(u, T.captionIn));
    const capOut = easeInOutCubic(seg(u, T.captionOut));
    const capVis = capIn * (1 - capOut);

    const scan1T = seg(u, T.scan1);
    const scan2T = seg(u, T.scan2);
    const handsDownT = easeInOutCubic(seg(u, T.handsDown));
    const fadeT = seg(u, T.fade);

    // 5. Violet hand pose morph (0 -> 1 over 550 ms cubic ease-out)
    const desiredPose = u >= T.palm ? 1 : 0;
    const violet = this.hands[1];
    if (desiredPose !== violet.poseTarget) {
      violet.poseFrom = violet.pose;
      violet.poseTarget = desiredPose;
      violet.poseStart = nowMs;
    }
    if (this.reduced) {
      violet.pose = 0;
    } else {
      const pe = clamp01((nowMs - violet.poseStart) / 550);
      violet.pose = lerp(violet.poseFrom, violet.poseTarget, easeOutCubic(pe));
    }

    // 6. Cursor projection onto y = 0 ground plane
    if (this.pointer.has && this.pointer.y > L.horizonY + 8) {
      const pGround = this.proj(this.pointer.x, this.pointer.y, 0);
      if (pGround && pGround.d >= NEAR && pGround.d <= FAR) {
        const k = 1 - Math.exp(-dt * 12);
        this.cursorWorld.x += (pGround.x - this.cursorWorld.x) * k;
        this.cursorWorld.z += (pGround.z - this.cursorWorld.z) * k;
        this.cursorWorld.strength += (1 - this.cursorWorld.strength) * k;
      } else {
        this.cursorWorld.strength += (0 - this.cursorWorld.strength) * (1 - Math.exp(-dt * 8));
      }
    } else {
      this.cursorWorld.strength += (0 - this.cursorWorld.strength) * (1 - Math.exp(-dt * 8));
    }

    // 7. Finger hover hit-test
    if (!this.reduced && this.pointer.has && !this.pointer.isTouch) {
      this.hoveredFinger = this.hitTestFingers(this.pointer.x, this.pointer.y);
    } else if (!this.pointer.has) {
      this.hoveredFinger = null;
    }

    // 8. Hands kinematics, intro rise, lean, palm lift, blink, gaze
    const narrowTarget = u >= T.flag && u < T.card2Down[0] ? 0.42 : 1.0;

    for (const i of [0, 1] as const) {
      const h = this.hands[i];
      const hero = L.hero[i];
      const hold = L.hold[i];

      // Intro rise: 250ms delay + 200*i ms stagger, 1500ms cubic overshoot c1=1.25
      let introYOff = 0;
      if (!this.reduced) {
        const introElapsed = nowMs - this.introStartMs - (250 + 200 * i);
        if (introElapsed <= 0) {
          introYOff = -560;
        } else if (introElapsed < 1500) {
          introYOff = -560 * (1 - easeOutBack(introElapsed / 1500, 1.25));
        }
      }

      // Hero cursor lean (k=60, c=11, clamped ±7°, active while u < 0.14)
      let targetLean = 0;
      if (!this.reduced && u < 0.14 && this.pointer.has) {
        const nx = (this.pointer.x - L.w * 0.5) / Math.max(1, L.w * 0.5);
        targetLean = clamp(nx * 7, -7, 7);
      }
      springTo(h.leanSpring, targetLean, dt, 60, 11);

      // Palm wait lift (target = 34) & tilt (target = +9°) on right (violet) hand
      const palmLiftTarget = i === 1 && u >= T.palm ? 34 : 0;
      const palmTiltTarget = i === 1 && u >= T.palm ? 9 - hold.tilt : 0;
      springTo(h.liftSpring, palmLiftTarget, dt, 170, 18);
      springTo(h.palmTiltSpring, palmTiltTarget, dt, 170, 18);

      // Combine intro overshoot + hero -> hold -> handsDown (yOff -> -560)
      h.wristX = lerp(hero.x, hold.x, moveT);
      const activeYOff = lerp(hero.yOff, hold.yOff, moveT) + h.liftSpring.x;
      const storyYOff = lerp(activeYOff, -560, handsDownT);
      h.yOff = introYOff + storyYOff;

      h.tilt = lerp(hero.tilt, hold.tilt, moveT) + h.leanSpring.x * (1 - moveT) + h.palmTiltSpring.x;
      h.smile = 1 - moveT;
      // Keep the ground hole open until the fingertips sink below G0, then close cleanly
      h.vis = smoothstep(-480, -320, h.yOff);

      // Double-tap angle
      h.tapDeg = h.tapStart >= 0 ? tapAngle(nowMs - h.tapStart) : 0;

      // Finger fold springs (k=260, c=19); release grip folds when opening into wait palm or sinking
      const gripActive = (1 - h.pose) * (1 - handsDownT);
      for (const j of [0, 1, 2] as const) {
        const isHovered = this.hoveredFinger?.hand === i && this.hoveredFinger.finger === j;
        const isTouchActive = nowMs < h.touchUntil[j];
        const gripFold = moveT * gripActive * (j === 0 ? 0.36 : j === 1 ? 0.22 : 0.42);
        const targetFold = isHovered || isTouchActive ? 0.92 : gripFold;
        springTo(h.foldSprings[j], targetFold, dt, 260, 19);
        h.folds[j] = h.foldSprings[j].x;
      }

      // Eye screen center
      const ex = lerp(RING.x, PALM_EYE.x, h.pose);
      const ey = lerp(RING.y, PALM_EYE.y, h.pose);
      const eyeScreen = this.handPointToScreen(i, ex, ey);
      h.eye.sx = eyeScreen.sx;
      h.eye.sy = eyeScreen.sy;

      // Eye open / narrow spring (k=120, c=20) + Blink (8000 + rand*7000 ms, 190ms)
      springTo(h.openSpring, narrowTarget, dt, 120, 20);
      let blinkFactor = 1;
      if (!this.reduced) {
        if (h.blinkStart < 0 && nowMs >= h.nextBlink) {
          h.blinkStart = nowMs;
        }
        if (h.blinkStart >= 0) {
          const be = (nowMs - h.blinkStart) / 190;
          if (be >= 1) {
            h.blinkStart = -1;
            h.nextBlink = nowMs + 8000 + Math.random() * 7000;
          } else {
            blinkFactor = Math.max(0.05, 1 - Math.sin(Math.PI * be) * 0.94);
          }
        }
      }
      h.eye.open = Math.max(0.05, h.openSpring.x * blinkFactor);

      // 2D Gaze Target selection
      let gazeTarget: { x: number; y: number } | null = null;
      if (u >= T.scan1[0] && u < T.scan1[1]) {
        gazeTarget = { x: L.cx, y: L.card.y + L.card.h * scan1T };
      } else if (u >= T.read1[0] && u < T.read1[1]) {
        const field =
          u < T.read1[0] + 0.28
            ? "signature"
            : u < T.read1[0] + 0.58
              ? "qr"
              : "number";
        gazeTarget = this.fieldCenter(field, this.refs.card1) ?? { x: L.cx, y: L.card.y + L.card.h * 0.5 };
      } else if (u >= T.scan2[0] && u < T.scan2[1]) {
        gazeTarget = { x: L.cx, y: L.card.y + L.card.h * scan2T };
      } else if (u >= T.flag && u < T.card2Down[0]) {
        gazeTarget = this.fieldCenter("validity", this.refs.card2) ?? { x: L.cx, y: L.card.y + L.card.h * 0.52 };
      } else if (this.hoveredFinger) {
        gazeTarget = { x: this.hoveredFinger.tipX, y: this.hoveredFinger.tipY };
      } else if (this.focusTarget) {
        gazeTarget = this.focusTarget;
      } else if (this.pointer.has) {
        gazeTarget = { x: this.pointer.x, y: this.pointer.y };
      } else if (u < 0.14 && L.wide) {
        gazeTarget = { x: L.left + L.copyW * 0.65, y: L.h * 0.48 };
      }

      let targetPx = 0;
      let targetPy = 0;
      if (gazeTarget) {
        const dx = gazeTarget.x - h.eye.sx;
        const dy = gazeTarget.y - h.eye.sy;
        const dist = Math.hypot(dx, dy);
        if (dist > 1e-3) {
          const scale = Math.min(1, dist / 240);
          targetPx = (dx / dist) * 21 * scale;
          targetPy = (dy / dist) * 10 * scale;
        }
      }
      springTo(h.pxSpring, targetPx, dt, 170, 22);
      springTo(h.pySpring, targetPy, dt, 170, 22);
      h.eye.px = h.pxSpring.x;
      h.eye.py = h.pySpring.x;
    }

    // 9. Update 3 ground holes
    for (const i of [0, 1] as const) {
      const h = this.hands[i];
      const hole = this.holes[i];
      const sx = h.wristX;
      const sy = L.groundY;
      const p = this.proj(sx, sy, G0);
      if (p) {
        const pxPerW = this.proj.pxPerWorld(p.d);
        const halfPx = 96 * L.s;
        hole.x = p.x;
        hole.z = p.z;
        hole.rx = halfPx / pxPerW;
        hole.rz = Math.max(0.14, hole.rx * 0.42);
      }
      const speed = hole.hasPrev ? Math.hypot((sx - hole.prevSx) / dt, (sy - hole.prevSy) / dt) : 0;
      hole.prevSx = sx;
      hole.prevSy = sy;
      hole.hasPrev = true;

      const rest = 0.34 * h.vis;
      const want = Math.min(1, speed / 1100) + rest;
      springTo(hole.dSpring, want, dt, 70, 7);
      const disturb = Math.max(0, hole.dSpring.x - rest);

      hole.vis = h.vis;
      hole.glow = 0.55 * h.vis + disturb * 0.5;
      hole.open = 1;
    }

    // Hole 2: Certificate slot
    {
      const hole = this.holes[2];
      const sx = L.card.x + L.card.w / 2;
      const sy = L.clipY;
      const p = this.proj(sx, sy, G0);
      if (p) {
        const pxPerW = this.proj.pxPerWorld(p.d);
        const halfPx = L.card.w / 2;
        hole.x = p.x;
        hole.z = p.z;
        hole.rx = halfPx / pxPerW;
        hole.rz = Math.max(0.16, hole.rx * 0.16);
      }
      const cardSlotVis = clamp01(Math.max(card1Vis, card2Vis) * 1.4);
      const speed = hole.hasPrev ? Math.hypot((sx - hole.prevSx) / dt, (sy - hole.prevSy) / dt) : 0;
      hole.prevSx = sx;
      hole.prevSy = sy;
      hole.hasPrev = true;

      const rest = 0.12 * cardSlotVis;
      const want = Math.min(1, speed / 1100) + rest;
      springTo(hole.dSpring, want, dt, 70, 7);
      const disturb = Math.max(0, hole.dSpring.x - rest);

      hole.vis = cardSlotVis;
      hole.glow = 0.3 * cardSlotVis + disturb * 0.5;
      hole.open = 0;
    }

    // 10. Direct DOM transforms (0 React re-renders per frame)
    if (this.refs.copy) {
      const op = 1 - copyOut;
      this.refs.copy.style.opacity = op.toFixed(4);
      this.refs.copy.style.transform = `translate3d(0, ${(-copyOut * 28).toFixed(2)}px, 0)`;
      this.refs.copy.style.pointerEvents = op > 0.35 ? "auto" : "none";
    }

    if (this.refs.caption) {
      const yShift = (1 - capIn) * 18 - capOut * 12;
      this.refs.caption.style.opacity = capVis.toFixed(4);
      this.refs.caption.style.transform = `translate3d(0, ${yShift.toFixed(2)}px, 0)`;
      this.refs.caption.style.pointerEvents = capVis > 0.35 ? "auto" : "none";
    }

    if (this.refs.cardClip) {
      const bottomInset = Math.max(0, L.h - L.clipY);
      this.refs.cardClip.style.clipPath = `inset(0px 0px ${bottomInset.toFixed(1)}px 0px)`;
    }

    const startCardY = L.clipY + 24;
    if (this.refs.card1) {
      const y1 = lerp(startCardY, L.card.y, card1Vis);
      this.refs.card1.style.opacity = card1Vis > 0.01 ? "1" : "0";
      this.refs.card1.style.transform = `translate3d(${L.card.x.toFixed(1)}px, ${y1.toFixed(1)}px, 0)`;
      this.refs.card1.style.width = `${L.card.w.toFixed(1)}px`;
    }

    if (this.refs.card2) {
      const y2 = lerp(startCardY, L.card.y, card2Vis);
      this.refs.card2.style.opacity = card2Vis > 0.01 ? "1" : "0";
      this.refs.card2.style.transform = `translate3d(${L.card.x.toFixed(1)}px, ${y2.toFixed(1)}px, 0)`;
      this.refs.card2.style.width = `${L.card.w.toFixed(1)}px`;
    }

    if (this.refs.scan1) {
      const active = scan1T > 0.01 && scan1T < 0.99;
      const op = active ? Math.min(1, scan1T / 0.1) * Math.min(1, (1 - scan1T) / 0.1) : 0;
      this.refs.scan1.style.opacity = op.toFixed(3);
      this.refs.scan1.style.top = `${(scan1T * 100).toFixed(2)}%`;
    }

    if (this.refs.scan2) {
      const active = scan2T > 0.01 && scan2T < 0.99;
      const op = active ? Math.min(1, scan2T / 0.1) * Math.min(1, (1 - scan2T) / 0.1) : 0;
      this.refs.scan2.style.opacity = op.toFixed(3);
      this.refs.scan2.style.top = `${(scan2T * 100).toFixed(2)}%`;
    }

    if (this.refs.fade) {
      this.refs.fade.style.opacity = fadeT.toFixed(4);
    }
  }
}
