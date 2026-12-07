import React, { useEffect, useRef, useCallback } from 'react';
import {
  drawWholeHand,
  tapAngle,
  type HandPose,
  type Folds,
  CUT,
} from './hand';
import { FireSafetyCertificate } from './FireSafetyCertificate';

interface PramanaHeroHandsProps {
  /**
   * The Y pixel (within the hero section) where the hand wrists touch the floor.
   * Passed from VoxelFloorCanvas so the hands are pinned precisely to the floor horizon.
   */
  wristY?: number;
  /** 0 = smile pose, 1 = certificate-holding pose. Same hands, interpolated. */
  gesture?: number;
  certIn?: number;
  scan?: number;
  status?: string;
  signatureVerified?: boolean;
  checks?: [number, number, number];
  reviewMode?: boolean;
  /** 0..1 emphasis on the changed Valid Up To field when Needs Review is active. */
  reviewHighlight?: number;
}

export const PramanaHeroHands: React.FC<PramanaHeroHandsProps> = ({
  wristY,
  gesture = 0,
  certIn = 0,
  scan = 0,
  status = '',
  signatureVerified = false,
  checks,
  reviewMode = false,
  reviewHighlight = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef(gesture);
  gestureRef.current = gesture;

  // Interaction states (ref-backed so hover never restarts the animation loop)
  const hoveredHandRef = useRef<'left' | 'right' | null>(null);

  // Animation and state refs (kept out of React state for silky 60fps loop)
  const animFrameRef = useRef<number>(0);
  const pointerPos = useRef({ x: 0, y: 0, has: false });

  // Gaze tracking for Rose (left) and Violet (right)
  const gazeLeft = useRef({ px: 0, py: 0 });
  const gazeRight = useRef({ px: 0, py: 0 });

  // Blinking states
  const blinkLeft = useRef({ start: 0, duration: 160, isBlinking: false });
  const blinkRight = useRef({ start: 0, duration: 160, isBlinking: false });
  const nextBlinkLeft = useRef(performance.now() + 2500);
  const nextBlinkRight = useRef(performance.now() + 3200);

  // Tapping states (triggering tapAngle)
  const tapLeftStart = useRef<number>(-9999);
  const tapRightStart = useRef<number>(-9999);
  const nextTapSchedule = useRef(performance.now() + 3500);
  const tapTurn = useRef<'left' | 'right'>('left');

  // Finger fold animation targets (for hover)
  const foldLeft = useRef<[number, number, number]>([0, 0, 0]);
  const foldRight = useRef<[number, number, number]>([0, 0, 0]);

  // Trigger manual blink
  const triggerBlink = useCallback(() => {
    const now = performance.now();
    blinkLeft.current = { start: now, duration: 160, isBlinking: true };
    blinkRight.current = { start: now, duration: 160, isBlinking: true };
  }, []);

  // Trigger manual tap
  const triggerTap = useCallback((side: 'left' | 'right') => {
    const now = performance.now();
    if (side === 'left') {
      tapLeftStart.current = now;
    } else {
      tapRightStart.current = now;
    }
  }, []);

  // Click handler on hands container
  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    triggerBlink();
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      const clickX = e.clientX - rect.left;
      if (clickX < rect.width * 0.5) {
        triggerTap('left');
      } else {
        triggerTap('right');
      }
    }
  }, [triggerBlink, triggerTap]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Window mouse move listener to track gaze across the entire hero / page
    const handleWindowPointerMove = (e: PointerEvent) => {
      pointerPos.current = {
        x: e.clientX,
        y: e.clientY,
        has: true,
      };
    };

    const handleWindowPointerLeave = () => {
      pointerPos.current.has = false;
    };

    window.addEventListener('pointermove', handleWindowPointerMove, { passive: true });
    document.addEventListener('pointerleave', handleWindowPointerLeave);

    // Canvas coordinate dimensions (virtual resolution)
    const V_WIDTH = 640;
    const V_HEIGHT = 440;

    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const t = now * 0.001;

      // Handle DPI and canvas resizing
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const displayW = Math.round(rect.width * dpr);
      const displayH = Math.round(rect.height * dpr);

      if (canvas.width !== displayW || canvas.height !== displayH) {
        canvas.width = displayW;
        canvas.height = displayH;
      }

      ctx.save();
      ctx.scale(displayW / V_WIDTH, displayH / V_HEIGHT);
      ctx.clearRect(0, 0, V_WIDTH, V_HEIGHT);

      const g = gestureRef.current;
      const smileAmt = prefersReducedMotion ? 1 - g : (1 - g) * (0.92 + 0.08 * Math.sin(t * 0.7));
      const grip = g;

      if (containerRef.current) {
        containerRef.current.style.transform =
          'perspective(1000px) translateX(-50%) translateY(-86%) translateZ(55px)';
        containerRef.current.style.opacity = '1';
      }

      if (prefersReducedMotion) {
        const stillLeft: HandPose = {
          hue: 'rose',
          mirror: true,
          pose: 0,
          tapDeg: 0,
          folds: [0.48 * grip, 0.28 * grip, 0.55 * grip],
          smile: 1 - g,
          tilt: -6 * g,
          eye: { px: 2 * g, py: 0, open: 1 },
        };
        const stillRight: HandPose = {
          hue: 'violet',
          mirror: false,
          pose: 0,
          tapDeg: 0,
          folds: [0.48 * grip, 0.28 * grip, 0.55 * grip],
          smile: 1 - g,
          tilt: -9 * g,
          eye: { px: -2 * g, py: 0, open: 1 },
        };

        ctx.save();
        ctx.translate(30 - (1 - g) * 16 + g * 2, 42);
        ctx.scale(0.84, 0.84);
        drawWholeHand(ctx, stillLeft, CUT + 45);
        ctx.restore();

        ctx.save();
        ctx.translate(345 + (1 - g) * 16 - g * 4, 68);
        ctx.scale(0.77, 0.77);
        drawWholeHand(ctx, stillRight, CUT + 45);
        ctx.restore();

        ctx.restore();
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }

      // ── 1. Automatic periodic tapping ──
      if (now > nextTapSchedule.current) {
        if (tapTurn.current === 'left') {
          tapLeftStart.current = now;
          tapTurn.current = 'right';
          nextTapSchedule.current = now + 4200;
        } else {
          tapRightStart.current = now;
          tapTurn.current = 'left';
          nextTapSchedule.current = now + 4800;
        }
      }

      const tapDegLeft = tapAngle(now - tapLeftStart.current);
      const tapDegRight = tapAngle(now - tapRightStart.current);

      // ── 2. Automatic natural blinking ──
      if (now > nextBlinkLeft.current && !blinkLeft.current.isBlinking) {
        blinkLeft.current = { start: now, duration: 150, isBlinking: true };
        nextBlinkLeft.current = now + 3200 + Math.random() * 3000;
      }
      if (now > nextBlinkRight.current && !blinkRight.current.isBlinking) {
        blinkRight.current = { start: now, duration: 150, isBlinking: true };
        nextBlinkRight.current = now + 3400 + Math.random() * 2800;
      }

      const computeBlinkOpen = (blink: { start: number; duration: number; isBlinking: boolean }) => {
        if (!blink.isBlinking) return 1;
        const u = (now - blink.start) / blink.duration;
        if (u >= 1) {
          blink.isBlinking = false;
          return 1;
        }
        if (u < 0.4) {
          return 1 - (u / 0.4) * 0.95;
        } else {
          return 0.05 + ((u - 0.4) / 0.6) * 0.95;
        }
      };

      const eyeOpenLeft = computeBlinkOpen(blinkLeft.current);
      const eyeOpenRight = computeBlinkOpen(blinkRight.current);

      // ── 3. Smooth Gaze Tracking ──
      let targetLeftPx = 0;
      let targetLeftPy = 0;
      let targetRightPx = 0;
      let targetRightPy = 0;

      if (pointerPos.current.has) {
        // Left eye center in screen coordinates
        const scaleX = rect.width / V_WIDTH;
        const scaleY = rect.height / V_HEIGHT;

        // Rose hand eye screen coord: (30 + (360 - 112) * 0.84, 42 + 222 * 0.84)
        const eyeLeftScreenX = rect.left + (30 + 248 * 0.84) * scaleX;
        const eyeLeftScreenY = rect.top + (42 + 222 * 0.84) * scaleY;

        // Violet hand eye screen coord: (345 + 112 * 0.77, 68 + 222 * 0.77)
        const eyeRightScreenX = rect.left + (345 + 112 * 0.77) * scaleX;
        const eyeRightScreenY = rect.top + (68 + 222 * 0.77) * scaleY;

        const dLx = pointerPos.current.x - eyeLeftScreenX;
        const dLy = pointerPos.current.y - eyeLeftScreenY;
        const distL = Math.hypot(dLx, dLy) + 120;
        targetLeftPx = Math.max(-12, Math.min(12, (dLx / distL) * 16));
        targetLeftPy = Math.max(-8, Math.min(8, (dLy / distL) * 12));

        const dRx = pointerPos.current.x - eyeRightScreenX;
        const dRy = pointerPos.current.y - eyeRightScreenY;
        const distR = Math.hypot(dRx, dRy) + 120;
        targetRightPx = Math.max(-12, Math.min(12, (dRx / distR) * 16));
        targetRightPy = Math.max(-8, Math.min(8, (dRy / distR) * 12));
      }

      // Exponential smoothing for natural gaze
      const gazeLerp = 1 - Math.exp(-12 * dt);
      gazeLeft.current.px += (targetLeftPx - gazeLeft.current.px) * gazeLerp;
      gazeLeft.current.py += (targetLeftPy - gazeLeft.current.py) * gazeLerp;
      gazeRight.current.px += (targetRightPx - gazeRight.current.px) * gazeLerp;
      gazeRight.current.py += (targetRightPy - gazeRight.current.py) * gazeLerp;

      // ── 4. Interactive Finger Folds (Hover Curl) plus scroll grip ──
      const gripFold: [number, number, number] = [0.48 * grip, 0.28 * grip, 0.55 * grip];
      const hovered = hoveredHandRef.current;
      const targetFoldLeft: [number, number, number] =
        hovered === 'left' ? [0.45, 0.65, 0.5] : gripFold;
      const targetFoldRight: [number, number, number] =
        hovered === 'right' ? [0.45, 0.65, 0.5] : gripFold;

      const foldLerp = 1 - Math.exp(-8 * dt);
      for (let k = 0; k < 3; k++) {
        foldLeft.current[k] += (targetFoldLeft[k] - foldLeft.current[k]) * foldLerp;
        foldRight.current[k] += (targetFoldRight[k] - foldRight.current[k]) * foldLerp;
      }

      // ── 5. Idle Bobbing & Tilting (steadies as hands hold the certificate still) ──
      const holdStill = 1 - g * 0.65;
      const bobLeft = Math.sin(t * 1.05) * 3.2 * holdStill;
      const bobRight = Math.sin(t * 1.05 + 1.2) * 2.8 * holdStill;
      const tiltLeft = Math.sin(t * 0.85) * 1.6 * holdStill + gazeLeft.current.px * 0.15 - g * 6;
      const tiltRight = Math.sin(t * 0.85 + 0.9) * -1.8 * holdStill + gazeRight.current.px * 0.15 - g * 9;

      // ── 6. Assemble Hand Poses ──
      const poseLeft: HandPose = {
        hue: 'rose',
        mirror: true, // OK ring faces toward the purple hand
        pose: 0,
        tapDeg: tapDegLeft * (1 - g),
        folds: foldLeft.current as Folds,
        smile: smileAmt,
        tilt: tiltLeft,
        eye: {
          px: gazeLeft.current.px + g * 3,
          py: gazeLeft.current.py,
          open: eyeOpenLeft,
        },
      };

      const poseRight: HandPose = {
        hue: 'violet',
        mirror: false, // OK ring faces toward the pink hand
        pose: 0,
        tapDeg: tapDegRight * (1 - g),
        folds: foldRight.current as Folds,
        smile: smileAmt,
        tilt: tiltRight,
        eye: {
          px: gazeRight.current.px - g * 3,
          py: gazeRight.current.py,
          open: eyeOpenRight,
        },
      };

      // ── 7. Draw Hands onto Canvas ──
      // Smile sits slightly wider; the hold pose frames the certificate edges so both eyes remain visible.
      const leftX = 30 - (1 - g) * 16 + g * 2;
      const rightX = 345 + (1 - g) * 16 - g * 4;

      ctx.save();
      ctx.translate(leftX, 42 + bobLeft + g * 8);
      ctx.scale(0.84, 0.84);
      drawWholeHand(ctx, poseLeft, CUT + 45);
      ctx.restore();

      ctx.save();
      ctx.translate(rightX, 68 + bobRight + g * 4);
      ctx.scale(0.77, 0.77);
      drawWholeHand(ctx, poseRight, CUT + 45);
      ctx.restore();

      ctx.restore();
      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener('pointermove', handleWindowPointerMove);
      document.removeEventListener('pointerleave', handleWindowPointerLeave);
    };
  }, []);

  // Handle pointer hover on hands
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    hoveredHandRef.current = x < rect.width * 0.48 ? 'left' : 'right';
  };

  const handlePointerLeave = () => {
    hoveredHandRef.current = null;
  };

  return (
    <div className="absolute inset-0 pointer-events-none select-none z-10 overflow-visible">
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        className="pointer-events-auto cursor-pointer absolute left-1/2 lg:left-[73%] xl:left-[72.5%] top-[88%] lg:top-[var(--wrist-y)] -translate-x-1/2 w-[min(90vw,400px)] sm:w-[min(78vw,500px)] lg:w-[min(51vw,710px)] h-auto overflow-visible select-none"
        style={{
          '--wrist-y': wristY !== undefined ? `${wristY}px` : '70%',
          transform: 'perspective(1000px) translateX(-50%) translateY(-86%) translateZ(55px)',
          transformStyle: 'preserve-3d',
          opacity: 1,
          filter: 'drop-shadow(0 24px 42px rgba(45, 10, 80, 0.16))',
          willChange: 'transform, opacity',
        } as React.CSSProperties}
        title="Interactive Pramana hand verifiers: click or hover to interact"
      >
        {/* Subtle land emergence slot / ground shadow where certificate rises from & returns to the land */}
        <div
          className="pointer-events-none absolute left-1/2 top-[91%] lg:top-[86%] z-[1] h-3 w-[min(46%,265px)] -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity duration-200"
          style={{
            opacity: certIn > 0.02 ? 0.35 + Math.sin(certIn * Math.PI) * 0.55 : 0,
            transform: `translate(-50%, -50%) scaleX(${0.62 + certIn * 0.38})`,
            background: reviewMode
              ? 'radial-gradient(ellipse at center, rgba(180, 35, 42, 0.28) 0%, rgba(116, 40, 234, 0.14) 55%, transparent 80%)'
              : 'radial-gradient(ellipse at center, rgba(71, 25, 143, 0.28) 0%, rgba(116, 40, 234, 0.14) 55%, transparent 80%)',
            filter: 'blur(3px)',
          }}
          aria-hidden="true"
        />

        {/* Land-clipped portal so both certificates rise from the voxel land and sink back into the land */}
        <div
          className="pointer-events-none absolute inset-0 z-[1] [--land-bottom:7%] lg:[--land-bottom:13.5%]"
          style={{
            clipPath: 'inset(-35% -20% var(--land-bottom) -20%)',
          }}
        >
          <div
            data-testid="certificate-land-wrapper"
            className="pointer-events-none absolute left-1/2 top-[49%] sm:top-[51%] lg:top-[54%] w-[min(48%,280px)]"
            style={{
              opacity: certIn <= 0.01 ? 0 : Math.min(1, certIn * 3.5),
              transform: `translate(-50%, calc(-42% + ${(1 - certIn) * 128}%)) scale(${0.94 + certIn * 0.06})`,
              transition: 'opacity 140ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            aria-hidden={certIn < 0.08}
          >
            <FireSafetyCertificate
              scan={scan}
              status={status}
              showStatus={certIn > 0.35}
              signatureVerified={signatureVerified}
              checks={checks}
              reviewMode={reviewMode}
              reviewHighlight={reviewHighlight}
            />
          </div>
        </div>
        <canvas
          ref={canvasRef}
          className="w-full h-auto block overflow-visible"
          style={{
            aspectRatio: '640 / 440',
          }}
          aria-label="Two hands, one rose and one violet, making OK signs around watching eyes that track your cursor and confirm approvals"
        />
      </div>
    </div>
  );
};
