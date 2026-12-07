import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  Engine,
  G0,
  MAX_U,
  computeLayout,
  projection,
  type Beats,
} from "../landing/engine";
import { HeroStory } from "../landing/HeroStory";
import { tapAngle } from "../landing/hands";

describe("3D Hero Engine & Projection", () => {
  it("computes desktop and mobile responsive layouts with exact breakpoints", () => {
    const desktop = computeLayout(1440, 900, 1.12);
    expect(desktop.wide).toBe(true);
    expect(desktop.shift).toBe(0.2);
    expect(desktop.horizonY).toBeCloseTo(540);
    expect(desktop.groundY).toBeCloseTo(702);
    expect(desktop.inset).toBe(30);
    expect(desktop.sectionHeight).toBe(Math.round((MAX_U + 1) * 900));

    const mobile = computeLayout(390, 844, 1.12);
    expect(mobile.wide).toBe(false);
    expect(mobile.shift).toBe(0.26);
    expect(mobile.horizonY).toBeCloseTo(0.63 * 844);
    expect(mobile.groundY).toBeCloseTo(0.86 * 844);
    expect(mobile.inset).toBe(46);
    expect(mobile.cw).toBe(270);
  });

  it("projects screen coordinates onto y = G0 and y = 0 planes and rejects points above horizon", () => {
    const layout = computeLayout(1440, 900);
    const proj = projection(layout);

    expect(proj(720, layout.horizonY - 10, G0)).toBeNull();

    const groundCenter = proj(layout.cx, layout.groundY, G0);
    expect(groundCenter).not.toBeNull();
    expect(groundCenter!.d).toBeGreaterThan(1.8);
    expect(groundCenter!.z).toBeCloseTo(-groundCenter!.d);
    expect(proj.pxPerWorld(groundCenter!.d)).toBeGreaterThan(0);

    const cursorPt = proj(720, layout.groundY + 40, 0);
    expect(cursorPt).not.toBeNull();
    expect(cursorPt!.d).toBeGreaterThan(0);
  });

  it("advances scroll choreography beats, violet palm pose, eye narrowing, and holes", () => {
    const beatsHistory: Beats[] = [];
    const engine = new Engine(1440, 900, (b) => beatsHistory.push(b));
    let rectTop = 0;
    const mockSection = {
      getBoundingClientRect: () => ({ top: rectTop } as DOMRect),
    } as HTMLElement;
    engine.refs.section = mockSection;

    // Advance past intro rise (1.8s)
    let now = 2000;
    engine.introStartMs = 0;
    engine.step(1 / 60, now);
    expect(engine.hands[0].vis).toBeGreaterThan(0.9);
    expect(engine.holes[0].open).toBe(1);
    expect(engine.holes[2].open).toBe(0);

    // Drive scroll through confirm (u = 1.75)
    rectTop = -1.75 * 900;
    for (let k = 0; k < 120; k++) {
      now += 16;
      engine.step(1 / 60, now);
    }
    expect(engine.beats.step).toBe(1);
    expect(engine.beats.checked).toBe(3);
    expect(engine.beats.confirmed).toBe(true);
    expect(engine.beats.flagged).toBe(false);

    // Drive scroll through flag + palm wait (u = 3.1)
    rectTop = -3.1 * 900;
    for (let k = 0; k < 140; k++) {
      now += 16;
      engine.step(1 / 60, now);
    }
    expect(engine.beats.step).toBe(2);
    expect(engine.beats.flagged).toBe(true);
    expect(engine.beats.palm).toBe(true);
    expect(engine.hands[1].pose).toBeGreaterThan(0.95);
    expect(engine.hands[1].folds[0]).toBeLessThan(0.05);
    expect(engine.hands[1].tilt).toBeCloseTo(9, 0);
    expect(engine.hands[0].eye.open).toBeLessThan(0.5);

    // Drive scroll to handsDown + fade (u = 4.24)
    rectTop = -4.24 * 900;
    for (let k = 0; k < 140; k++) {
      now += 16;
      engine.step(1 / 60, now);
    }
    expect(engine.hands[0].yOff).toBeLessThan(-400);
    expect(engine.hands[0].vis).toBe(0);
    expect(beatsHistory.length).toBeGreaterThanOrEqual(4);
  });

  it("computes double-tap confirmation keyframes over 760ms", () => {
    expect(tapAngle(0)).toBe(0);
    expect(tapAngle(0.22 * 760)).toBeCloseTo(11, 1);
    expect(tapAngle(0.42 * 760)).toBeCloseTo(-2, 1);
    expect(tapAngle(0.62 * 760)).toBeCloseTo(8, 1);
    expect(tapAngle(760)).toBe(0);
  });
});

describe("HeroStory Fallback", () => {
  it("renders FallbackGround and FallbackHands when WebGL is unavailable", () => {
    render(<HeroStory onOpenWorkflow={() => {}} onHowItWorks={() => {}} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Every approval/i);
    expect(
      screen.getByLabelText(/Two illustrated hands, one rose and one violet/i),
    ).toBeInTheDocument();
  });
});
