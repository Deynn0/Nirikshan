/** Scroll-linked stages for the homepage verification story. All values are 0–1. */

export function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** Linear ramp from 0 at `start` to 1 at `end`. */
export function segment(progress: number, start: number, end: number): number {
  if (end <= start) return progress >= end ? 1 : 0;
  return clamp01((progress - start) / (end - start));
}

export interface VerificationStage {
  /** Hero copy leaving */
  heroOut: number;
  /** Verification copy arriving */
  panelIn: number;
  /** 0 smile pose → 1 certificate-holding pose */
  pose: number;
  /** Certificate opacity / presence */
  certIn: number;
  /** Document scan beam, finishes before any check */
  scan: number;
  checks: [number, number, number];
  heldCount: number;
  status: string;
  /** Signature box turns green once the signature check has finished */
  signatureVerified: boolean;
  /** 0 = Checks Hold foreground visible, 1 = Checks Hold transitioned away for Needs Review */
  holdOut: number;
  /** 0 = Needs Review hidden, 1 = Needs Review foreground visible */
  reviewIn: number;
  /** 0 = Checks Hold pose/cert, 1 = Open-hand Needs Review pose & Revision 3 cert */
  reviewPose: number;
  /** Emphasis on the overwritten Valid Up To date when Needs Review activates */
  reviewHighlight: number;
  /** Soft blend into the original page below, only at the very end */
  exitBlend: number;
}

const SCAN_LABEL = 'SCANNING DOCUMENT...';

export function stageFromProgress(progress: number): VerificationStage {
  const p = clamp01(progress);
  const heroOut = segment(p, 0.04, 0.2);
  const panelIn = segment(p, 0.1, 0.24);
  const pose = segment(p, 0.05, 0.28);
  const certIn = segment(p, 0.12, 0.28);
  const scan = segment(p, 0.16, 0.42);
  const scanDone = scan >= 0.999;
  const c1 = scanDone ? segment(p, 0.48, 0.56) : 0;
  const c2 = c1 >= 0.999 ? segment(p, 0.62, 0.7) : 0;
  const c3 = c2 >= 0.999 ? segment(p, 0.78, 0.88) : 0;
  const heldCount =
    (c1 >= 0.999 ? 1 : 0) + (c2 >= 0.999 ? 1 : 0) + (c3 >= 0.999 ? 1 : 0);

  let status = SCAN_LABEL;
  if (scanDone) {
    status = `${heldCount} of 3 checks hold`;
  }

  return {
    heroOut,
    panelIn,
    pose,
    certIn,
    scan,
    checks: [c1, c2, c3],
    heldCount,
    status,
    signatureVerified: c1 >= 0.999,
    holdOut: 0,
    reviewIn: 0,
    reviewPose: 0,
    reviewHighlight: 0,
    exitBlend: segment(p, 0.93, 1),
  };
}

export type ChecksStep = 0 | 1 | 2 | 3 | 4;

/**
 * Scroll position ratios within the story section for each discrete Checks Hold step.
 * Step 4 aligns with the completion of Checks Hold right before Needs Review (0.58).
 */
export const CHECKS_STEP_PROGRESS: Record<ChecksStep, number> = {
  0: 0,
  1: 0.14,
  2: 0.28,
  3: 0.42,
  4: 0.56,
};

/**
 * Compute VerificationStage for the 4-scroll Checks Hold interactive sequence.
 * - Step 0: Hero visible, certificate tucked away
 * - Step 1: Scroll 1 — Complete Safety Certificate scanning (0 -> 1)
 * - Step 2: Scroll 2 — First green tick verification
 * - Step 3: Scroll 3 — Second green tick verification
 * - Step 4: Scroll 4 — Third green tick verification & completion
 */
export function stageFromChecksStep(
  step: ChecksStep,
  stepProgress: number,
  direction: 'forward' | 'backward' = 'forward',
): VerificationStage {
  const t = clamp01(stepProgress);

  if (step === 0) {
    const u = direction === 'backward' ? 1 - t : 0;
    return {
      heroOut: u,
      panelIn: u,
      pose: u,
      certIn: u,
      scan: u,
      checks: [0, 0, 0],
      heldCount: 0,
      status: u > 0 ? SCAN_LABEL : SCAN_LABEL,
      signatureVerified: false,
      holdOut: 0,
      reviewIn: 0,
      reviewPose: 0,
      reviewHighlight: 0,
      exitBlend: 0,
    };
  }

  if (step === 1) {
    if (direction === 'backward') {
      const c1 = 1 - t;
      return {
        heroOut: 1,
        panelIn: 1,
        pose: 1,
        certIn: 1,
        scan: 1,
        checks: [c1, 0, 0],
        heldCount: c1 >= 0.999 ? 1 : 0,
        status: c1 >= 0.999 ? '1 of 3 checks hold' : '0 of 3 checks hold',
        signatureVerified: c1 >= 0.999,
        holdOut: 0,
        reviewIn: 0,
        reviewPose: 0,
        reviewHighlight: 0,
        exitBlend: 0,
      };
    }

    const heroOut = segment(t, 0, 0.34);
    const panelIn = segment(t, 0.08, 0.4);
    const pose = segment(t, 0.04, 0.42);
    const certIn = segment(t, 0.12, 0.44);
    const scan = segment(t, 0.22, 1);
    const scanDone = scan >= 0.999;

    return {
      heroOut,
      panelIn,
      pose,
      certIn,
      scan,
      checks: [0, 0, 0],
      heldCount: 0,
      status: scanDone ? '0 of 3 checks hold' : SCAN_LABEL,
      signatureVerified: false,
      holdOut: 0,
      reviewIn: 0,
      reviewPose: 0,
      reviewHighlight: 0,
      exitBlend: 0,
    };
  }

  if (step === 2) {
    const c1 = direction === 'forward' ? t : 1;
    const c2 = direction === 'backward' ? 1 - t : 0;
    const heldCount = (c1 >= 0.999 ? 1 : 0) + (c2 >= 0.999 ? 1 : 0);
    return {
      heroOut: 1,
      panelIn: 1,
      pose: 1,
      certIn: 1,
      scan: 1,
      checks: [c1, c2, 0],
      heldCount,
      status: `${heldCount} of 3 checks hold`,
      signatureVerified: c1 >= 0.999,
      holdOut: 0,
      reviewIn: 0,
      reviewPose: 0,
      reviewHighlight: 0,
      exitBlend: 0,
    };
  }

  if (step === 3) {
    const c2 = direction === 'forward' ? t : 1;
    const c3 = direction === 'backward' ? 1 - t : 0;
    const heldCount = 1 + (c2 >= 0.999 ? 1 : 0) + (c3 >= 0.999 ? 1 : 0);
    return {
      heroOut: 1,
      panelIn: 1,
      pose: 1,
      certIn: 1,
      scan: 1,
      checks: [1, c2, c3],
      heldCount,
      status: `${heldCount} of 3 checks hold`,
      signatureVerified: true,
      holdOut: 0,
      reviewIn: 0,
      reviewPose: 0,
      reviewHighlight: 0,
      exitBlend: 0,
    };
  }

  // Step 4: Third green tick verification & completion state
  const c3 = direction === 'forward' ? t : 1;
  const heldCount = 2 + (c3 >= 0.999 ? 1 : 0);
  return {
    heroOut: 1,
    panelIn: 1,
    pose: 1,
    certIn: 1,
    scan: 1,
    checks: [1, 1, c3],
    heldCount,
    status: `${heldCount} of 3 checks hold`,
    signatureVerified: true,
    holdOut: 0,
    reviewIn: 0,
    reviewPose: 0,
    reviewHighlight: 0,
    exitBlend: 0,
  };
}

/**
 * Full homepage scroll story (0–1):
 * - 0.00–0.58: Hero → Checks Hold (completes all 3 checks at ~0.536 and holds "3 of 3 checks hold")
 * - 0.58–0.94: Transitions into Needs Review after Checks Hold finishes
 * - 0.94–1.00: Soft exit blend into the page below
 */
export function storyStageFromProgress(progress: number): VerificationStage {
  const p = clamp01(progress);
  const checksProgress = clamp01(p / 0.56) * 0.92;
  const base = stageFromProgress(checksProgress);
  const checksComplete = base.heldCount === 3;

  const holdOut = checksComplete ? segment(p, 0.58, 0.645) : 0;
  const reviewIn = checksComplete ? segment(p, 0.655, 0.72) : 0;
  const reviewPose = checksComplete ? segment(p, 0.59, 0.71) : 0;
  const reviewHighlight = checksComplete ? segment(p, 0.72, 0.8) : 0;
  const exitCertOut = checksComplete ? segment(p, 0.89, 0.97) : 0;

  // Both certificates enter from the land and return into the land between stages and on exit.
  const certIn = checksComplete
    ? reviewPose < 0.5
      ? 1 - holdOut
      : reviewIn * (1 - exitCertOut)
    : base.certIn;

  return {
    ...base,
    certIn,
    holdOut,
    reviewIn,
    reviewPose,
    reviewHighlight,
    exitBlend: segment(p, 0.94, 1),
  };
}
