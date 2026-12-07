import React, { Component, type ReactNode, useEffect } from "react";
import type { Engine, Layout } from "./engine";
import { CUT, PIVOT, drawWholeHand } from "./hands";

export class GlBoundary extends Component<
  { children: ReactNode; fallback: ReactNode; onFail?: () => void },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    this.props.onFail?.();
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export const FallbackGround: React.FC<{ layout: Layout }> = ({ layout }) => {
  const { w, h, horizonY, wide, left, copyW } = layout;
  const hz = (horizonY / Math.max(1, h)) * 100;
  const skyGradient = `linear-gradient(180deg, #ffe1c9 0%, #ffcfa8 ${(hz * 0.32).toFixed(2)}%, #f8cde0 ${(hz * 0.66).toFixed(2)}%, #e2d3ff ${hz.toFixed(2)}%, #c8b6f5 ${(hz + 2).toFixed(2)}%, #b8a2ec 100%)`;

  const spotX = wide ? `${(((left + copyW * 0.45) / Math.max(1, w)) * 100).toFixed(1)}%` : "50%";
  const spotY = wide ? "46%" : "32%";

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      style={{ background: skyGradient }}
      aria-hidden="true"
    >
      {/* Soft radial spotlight behind the hero copy */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(52% 44% at ${spotX} ${spotY}, rgba(255, 250, 246, 0.72) 0%, rgba(255, 244, 236, 0) 72%)`,
        }}
      />

      {/* CSS perspective grid */}
      <div
        className="absolute overflow-hidden"
        style={{
          top: `${horizonY}px`,
          height: "320%",
          left: "-60%",
          right: "-60%",
          transformOrigin: "50% 0",
          transform: "perspective(380px) rotateX(66deg)",
          backgroundColor: "#c8b6f5",
          backgroundImage:
            "linear-gradient(to right, #8f6fd8 3px, transparent 3px), linear-gradient(to bottom, #8f6fd8 3px, transparent 3px)",
          backgroundSize: "56px 56px",
        }}
      >
        <div
          className="absolute inset-x-0 top-0 h-1/2"
          style={{
            background: "linear-gradient(180deg, #ebe1ff 0%, rgba(235, 225, 255, 0) 100%)",
          }}
        />
      </div>
    </div>
  );
};

export function drawFallbackHands(canvas: HTMLCanvasElement, engine: Engine) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const L = engine.layout;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  const targetW = Math.round(L.w * dpr);
  const targetH = Math.round(L.h * dpr);

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, L.w, L.h);

  for (const h of engine.hands) {
    if (h.yOff < -490) continue;
    const pvx = h.mirror ? 360 - PIVOT.x : PIVOT.x;
    const clipY = CUT + h.yOff;
    ctx.save();
    ctx.translate(h.wristX - pvx * L.s, L.groundY - clipY * L.s);
    ctx.scale(L.s, L.s);
    drawWholeHand(
      ctx,
      {
        hue: h.hue,
        mirror: h.mirror,
        pose: h.pose,
        tapDeg: h.tapDeg,
        folds: h.folds,
        smile: h.smile,
        tilt: h.tilt,
        eye: { px: h.eye.px, py: h.eye.py, open: h.eye.open },
      },
      clipY,
    );
    ctx.restore();
  }

  ctx.restore();
}

export const FallbackHands: React.FC<{
  engine: Engine;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}> = ({ engine, canvasRef }) => {
  useEffect(() => {
    if (canvasRef.current) {
      drawFallbackHands(canvasRef.current, engine);
    }
  }, [canvasRef, engine]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      aria-label="Two illustrated hands, one rose and one violet, holding and checking certificates"
    />
  );
};
