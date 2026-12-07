import React, { useEffect, useRef } from 'react';

const U = 0.25;
const ZN = 2;
const HAZE: [number, number, number] = [236, 227, 250];
const TOP_PURPLE: [number, number, number] = [206, 186, 250];
const TOP_PURPLE_BRIGHT: [number, number, number] = [222, 206, 255];
const TOP_PURPLE_MUTED: [number, number, number] = [194, 172, 244];
const TOP_PEACH_RIM: [number, number, number] = [255, 217, 191];
const FRONT_PURPLE: [number, number, number] = [130, 96, 218];
const SIDE_PURPLE: [number, number, number] = [150, 118, 228];

function hash(a: number, b: number): number {
  let h = Math.imul(a, 374761393) + Math.imul(b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function mix(c: [number, number, number], t: number): string {
  return `rgb(${c.map((v, i) => (v + (HAZE[i] - v) * t) | 0).join(',')})`;
}

function blendColor(
  a: [number, number, number],
  b: [number, number, number],
  k: number,
): [number, number, number] {
  return [
    (a[0] + (b[0] - a[0]) * k) | 0,
    (a[1] + (b[1] - a[1]) * k) | 0,
    (a[2] + (b[2] - a[2]) * k) | 0,
  ];
}

/**
 * Draws the refined isometric voxel floor:
 * - Purple isometric grid extending toward horizon with consistent perspective and depth.
 * - Subtle, clean grid lines with lavender and light-purple top faces.
 * - Slightly darker purple side faces to create realistic depth.
 * - Naturally grouped architectural block clusters (no random noisy cubes).
 * - Smooth atmospheric transition between horizon and foreground.
 */
export function drawFloor(
  hero: HTMLElement,
  back: HTMLCanvasElement,
  front: HTMLCanvasElement,
  progress = 0,
  camX = 0,
  camY = 0,
  wristYRatio = 5.2,
  animTime = 0,
  hoverWorld: { x: number; z: number } | null = null,
): number {
  const W = hero.clientWidth;
  const H = hero.clientHeight;
  // Cap DPR at 1.75 as per technical requirements
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

  const hor = H * 0.52;                 // Horizon Y (~52% of hero height)
  const F = (H - hor) * ZN;             // Focal depth scale
  const wristY = hor + F / wristYRatio; // Y where character hands touch floor

  const A = back.getContext('2d')!;
  const B = front.getContext('2d')!;

  const targetW = Math.round(W * dpr);
  const targetH = Math.round(H * dpr);
  if (back.width !== targetW || back.height !== targetH) {
    back.width = targetW;
    back.height = targetH;
    A.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  if (front.width !== targetW || front.height !== targetH) {
    front.width = targetW;
    front.height = targetH;
    B.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  A.clearRect(0, 0, W, H);
  B.clearRect(0, 0, W, H);

  // Project world (x, z, h) → canvas (px, py)
  const P = (x: number, z: number, h = 0): [number, number] => [
    W / 2 + ((x - camX) * F) / z,
    hor + camY * 16 + (F / z) * (1 - h),
  ];

  const poly = (
    ctx: CanvasRenderingContext2D,
    pts: [number, number][],
    col: string,
  ) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) {
      ctx.lineTo(pts[k][0], pts[k][1]);
    }
    ctx.fill();
  };

  // Subtle and clean grid seams (3.2% gap fraction)
  const g = 0.032;
  const rows = 72;

  const offsetFloor = Math.floor(progress);
  const offsetFrac = progress - offsetFloor;

  // Soft atmospheric horizon bridge
  const znTop = ZN + (rows + 1 - offsetFrac) * U;
  const farY = Math.max(hor, hor + F / znTop);
  poly(A, [[0, hor], [W, hor], [W, farY + 1], [0, farY + 1]], mix(HAZE, 0.98));

  for (let r = rows + 1; r >= -1; r--) {
    const zn = ZN + (r + g - offsetFrac) * U;
    const zf = ZN + (r + 1 - g - offsetFrac) * U;

    if (zn <= 0.25) continue;

    const ctx = hor + F / zn >= wristY - 14 ? B : A;
    const t = Math.min(1, Math.max(0, (zn - 2.8) / 15)); // distance haze
    const hFade = Math.max(0, Math.min(1, (26 - zn) / 10));

    const iMax = Math.min(Math.ceil(W / 2 / ((U * F) / zn)) + 1, 38);
    const worldR = r + offsetFloor;

    for (let i = -iMax; i <= iMax; i++) {
      const a = hash(worldR, i);
      const b = hash(i + 433, worldR + 199);

      // Natural architectural clustering for raised blocks:
      // Instead of scattered noise, cluster stepped terraces naturally
      const clusterNoise = Math.sin(i * 0.45) * Math.cos(worldR * 0.35);
      const isRaisedCluster = clusterNoise > 0.42 && a > 0.70 && r < 24;
      const isSteppedTerrace = clusterNoise > 0.65 && a > 0.82 && r < 20;

      let rawH = 0;
      if (isSteppedTerrace) {
        rawH = 1.6 + b * 0.4;
      } else if (isRaisedCluster) {
        rawH = 0.9 + b * 0.3;
      }

      const xl = (i + g) * U;
      const xr = (i + 1 - g) * U;
      const xc = (xl + xr) * 0.5;
      const zc = (zn + zf) * 0.5;

      // Subtle living 3D motion: breathing terraces + gentle traveling diagonal ripple
      if (animTime > 0 && r < 28) {
        if (rawH > 0) {
          const breathe =
            Math.sin(animTime * 1.45 + worldR * 0.42 - i * 0.35) * 0.26 +
            Math.cos(animTime * 0.85 + b * 6.283) * 0.12;
          rawH = Math.max(0.18, rawH + breathe);
        }
        const wave = Math.sin(animTime * 1.15 - worldR * 0.28 + i * 0.24);
        if (wave > 0.52) {
          rawH += ((wave - 0.52) / 0.48) * 0.26;
        }
      }

      // Pointer proximity lift & highlight on the 3D floor tiles
      let hoverLift = 0;
      if (hoverWorld && r < 28) {
        const dHover = Math.hypot(xc - hoverWorld.x, zc - hoverWorld.z);
        if (dHover < 0.78) {
          const falloff = 1 - dHover / 0.78;
          hoverLift = falloff * falloff;
          rawH += hoverLift * 0.55;
        }
      }

      // Keep area right beneath hand figures smooth and grounded
      const distToHandsX = Math.abs(xc - 1.15);
      const distToHandsZ = Math.abs(zn - 5.2);
      if (distToHandsX < 1.1 && distToHandsZ < 0.8) {
        rawH = Math.max(0, rawH * 0.25 - 0.35);
        hoverLift *= 0.35;
      }

      // Base tile elevation provides crisp side bevel into groove
      const hBase = 0.024;
      const hBlock = rawH > 0 ? U * 0.14 * rawH * hFade : 0;
      const totalH = hBase + hBlock;

      // Clean lavender tile tone variation + subtle warm peach rim gleam on lifted faces
      const isBright = a > 0.55;
      const isMuted = a < 0.22;
      const baseTop = isBright ? TOP_PURPLE_BRIGHT : isMuted ? TOP_PURPLE_MUTED : TOP_PURPLE;
      const v = 0.96 + b * 0.06;
      const litTop: [number, number, number] = baseTop.map(x => (x * v) | 0) as [number, number, number];
      const rimStrength = Math.min(0.24, Math.max(0, (rawH - 1.05) * 0.09) + hoverLift * 0.18);
      const topCol = rimStrength > 0.01 ? blendColor(litTop, TOP_PEACH_RIM, rimStrength) : litTop;
      const sideCol = mix(SIDE_PURPLE, t);
      const frontCol = mix(FRONT_PURPLE, t);

      // Render 3D side faces for depth
      if (r < 24 || rawH > 0.15) {
        if (xr <= camX) {
          poly(ctx, [P(xr, zn, totalH), P(xr, zf, totalH), P(xr, zf, 0), P(xr, zn, 0)], sideCol);
        } else if (xl >= camX) {
          poly(ctx, [P(xl, zn, totalH), P(xl, zf, totalH), P(xl, zf, 0), P(xl, zn, 0)], sideCol);
        }
        poly(ctx, [P(xl, zn, totalH), P(xr, zn, totalH), P(xr, zn, 0), P(xl, zn, 0)], frontCol);
      }

      // Top face in soft lavender
      poly(ctx, [P(xl, zn, totalH), P(xr, zn, totalH), P(xr, zf, totalH), P(xl, zf, totalH)], mix(topCol, t));
    }
  }

  return wristY;
}

interface VoxelFloorCanvasProps {
  onWristY?: (y: number) => void;
}

export const VoxelFloorCanvas: React.FC<VoxelFloorCanvasProps> = ({ onWristY }) => {
  const heroRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);

  const progressRef = useRef(0);
  const animTimeRef = useRef(0);
  const lastTimeRef = useRef<number | null>(null);
  const lastHRef = useRef<number>(-1);
  const isVisibleRef = useRef<boolean>(true);
  const pointerTargetRef = useRef<{ x: number; y: number; clientX: number; clientY: number; has: boolean }>({
    x: 0,
    y: 0,
    clientX: 0,
    clientY: 0,
    has: false,
  });
  const camParallaxRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Pause rendering when scrolled out of view to save CPU/GPU
  useEffect(() => {
    if (!heroRef.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    observer.observe(heroRef.current);
    return () => observer.disconnect();
  }, []);

  // Stable animation loop with respect for prefers-reduced-motion
  useEffect(() => {
    let animId: number;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const handlePointerMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      pointerTargetRef.current = {
        x: (e.clientX / w - 0.5) * 2,
        y: (e.clientY / h - 0.5) * 2,
        clientX: e.clientX,
        clientY: e.clientY,
        has: true,
      };
    };

    const handlePointerLeave = () => {
      pointerTargetRef.current.has = false;
      pointerTargetRef.current.x = 0;
      pointerTargetRef.current.y = 0;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);

    const tick = (now: number) => {
      if (!isVisibleRef.current) {
        lastTimeRef.current = null;
        animId = requestAnimationFrame(tick);
        return;
      }

      if (lastTimeRef.current === null) lastTimeRef.current = now;
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = now;

      // Subtle, visually stable drift & 3D wave clock (paused if user prefers reduced motion)
      if (!prefersReducedMotion) {
        progressRef.current += dt * 0.45;
        animTimeRef.current += dt;
      }

      const camLerp = 1 - Math.exp(-5 * dt);
      const targetCamX = prefersReducedMotion
        ? 0
        : pointerTargetRef.current.x * 0.095 + Math.sin(animTimeRef.current * 0.35) * 0.018;
      const targetCamY = prefersReducedMotion ? 0 : pointerTargetRef.current.y * 0.015;
      camParallaxRef.current.x += (targetCamX - camParallaxRef.current.x) * camLerp;
      camParallaxRef.current.y += (targetCamY - camParallaxRef.current.y) * camLerp;

      if (heroRef.current && backRef.current && frontRef.current) {
        const heroH = heroRef.current.clientHeight;
        let hoverWorld: { x: number; z: number } | null = null;
        if (!prefersReducedMotion && pointerTargetRef.current.has) {
          const rect = heroRef.current.getBoundingClientRect();
          const mx = pointerTargetRef.current.clientX - rect.left;
          const my = pointerTargetRef.current.clientY - rect.top;
          const hor = rect.height * 0.52;
          if (mx >= 0 && mx <= rect.width && my > hor + 10 && my <= rect.height) {
            const F = (rect.height - hor) * ZN;
            const z = F / (my - hor);
            const x = camParallaxRef.current.x + ((mx - rect.width / 2) * z) / F;
            hoverWorld = { x, z };
          }
        }

        const wristY = drawFloor(
          heroRef.current,
          backRef.current,
          frontRef.current,
          progressRef.current,
          camParallaxRef.current.x,
          camParallaxRef.current.y,
          5.2,
          prefersReducedMotion ? 0 : animTimeRef.current,
          hoverWorld,
        );

        if (Math.abs(heroH - lastHRef.current) > 1.0) {
          lastHRef.current = heroH;
          onWristY?.(wristY);
        }
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [onWristY]);

  return (
    <div ref={heroRef} className="absolute inset-0 pointer-events-none select-none">
      {/* BACK canvas — behind character bodies (z-0) */}
      <canvas
        ref={backRef}
        className="absolute inset-0 w-full h-full"
        style={{ zIndex: 0 }}
      />
      {/* FRONT canvas — in front of character wrist bases (z-30) */}
      <canvas
        ref={frontRef}
        className="absolute inset-0 w-full h-full"
        style={{ zIndex: 30 }}
      />
    </div>
  );
};
