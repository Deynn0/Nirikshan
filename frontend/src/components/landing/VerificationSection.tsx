import React from 'react';
import { segment, type ChecksStep, type VerificationStage } from './verificationProgress';

export type VerificationMode = 'hold' | 'review';

interface VerificationSectionProps {
  stage: VerificationStage;
  mode: VerificationMode;
  onMode: (mode: VerificationMode) => void;
  activeStep?: ChecksStep;
  onSelectStep?: (step: 1 | 2 | 3 | 4) => void;
}

const CHECKS = [
  {
    title: 'Issuer signature intact, chain to CCA India root',
  },
  {
    title: 'QR value matches the printed text',
  },
  {
    title: 'Issuer registry record found',
    simulated: true,
  },
] as const;

const STEP_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'Scan certificate',
  2: 'Signature check',
  3: 'QR check',
  4: 'Registry check',
};

const smoothstep = (x: number) => x * x * (3 - 2 * x);

const CheckMark: React.FC<{ progress: number; reviewMode: boolean }> = ({ progress, reviewMode }) => {
  const p = reviewMode ? 0 : Math.min(1, Math.max(0, progress));
  const fillAmt = smoothstep(segment(p, 0.24, 0.72));
  const tickDraw = smoothstep(segment(p, 0.4, 0.9));
  const verifyingAmt = p > 0.01 && p < 0.72 ? Math.sin(segment(p, 0, 0.72) * Math.PI) : 0;
  const pulseAmt = p > 0.62 && p < 0.999 ? Math.sin(segment(p, 0.62, 1) * Math.PI) : 0;
  const isVerified = p >= 0.999;

  return (
    <span className="relative mt-0.5 h-6 w-6 shrink-0" aria-hidden="true">
      {/* Light, faded inactive background & border */}
      <span
        className="absolute inset-0 rounded-full border transition-opacity duration-200 ease-out"
        style={{
          background: '#eaf5ee',
          borderColor: verifyingAmt > 0.05 ? '#8bd3a8' : '#cde4d5',
          opacity: 1 - fillAmt,
        }}
      />

      {/* Subtle verification progress ring while check is authenticating */}
      {verifyingAmt > 0.02 && (
        <svg viewBox="0 0 24 24" className="absolute -inset-0.5 h-7 w-7" style={{ opacity: verifyingAmt }}>
          <circle
            cx="12"
            cy="12"
            r="10.5"
            fill="none"
            stroke="#1fa055"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="20 46"
            transform={`rotate(${p * 320} 12 12)`}
          />
        </svg>
      )}

      {/* Small light pulse when checkbox becomes verified */}
      {pulseAmt > 0.02 && (
        <span
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#1fa055]"
          style={{
            opacity: pulseAmt * 0.48,
            transform: `scale(${1 + pulseAmt * 0.44})`,
          }}
        />
      )}

      {/* Existing active green fill (#1fa055) with subtle green glow */}
      <span
        className="absolute inset-0 rounded-full transition-[transform,box-shadow] duration-200 ease-out"
        style={{
          background: '#1fa055',
          opacity: fillAmt,
          transform: `scale(${0.86 + fillAmt * 0.14})`,
          boxShadow:
            pulseAmt > 0.02
              ? `0 0 ${12 * pulseAmt}px rgba(31, 160, 85, ${0.42 * pulseAmt})`
              : isVerified
                ? '0 2px 8px rgba(31, 160, 85, 0.24)'
                : undefined,
        }}
      />

      {/* Smooth SVG stroke tick animation */}
      <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full">
        <path
          d="M6.5 12.2 L10.2 16 L17.5 8.2"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="16"
          strokeDashoffset={16 * (1 - tickDraw)}
        />
      </svg>
    </span>
  );
};

export const VerificationSection: React.FC<VerificationSectionProps> = ({
  stage,
  mode,
  onMode,
  activeStep,
  onSelectStep,
}) => {
  const reviewMode = mode === 'review';
  const isManualReview = reviewMode && stage.holdOut === 0 && stage.reviewIn === 0;
  const smoothHoldOut = smoothstep(isManualReview ? 1 : stage.holdOut);
  const smoothReviewIn = smoothstep(isManualReview ? 1 : stage.reviewIn);
  const highlightAmt = isManualReview ? 1 : stage.reviewHighlight;

  const derivedStep: ChecksStep =
    stage.heldCount >= 3 || stage.checks[2] > 0.01
      ? 4
      : stage.heldCount >= 2 || stage.checks[1] > 0.01
        ? 3
        : stage.heldCount >= 1 || stage.checks[0] > 0.01
          ? 2
          : stage.scan > 0.01 || stage.panelIn > 0.01
            ? 1
            : 0;
  const currentStep = activeStep ?? derivedStep;
  const displayStep: 1 | 2 | 3 | 4 = currentStep >= 1 ? (currentStep as 1 | 2 | 3 | 4) : 1;
  const scanDone = stage.scan >= 0.999;
  const allComplete = scanDone && stage.heldCount === 3 && stage.checks[2] >= 0.999;

  return (
    <div className="w-full max-w-[520px]">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Verification state">
        <button
          type="button"
          aria-pressed={mode === 'hold'}
          onClick={() => onMode('hold')}
          className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer"
          style={{
            background: mode === 'hold' ? '#1c1622' : '#f6f1ee',
            color: mode === 'hold' ? '#ffffff' : '#6f6679',
          }}
        >
          <span
            className="grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold"
            style={{
              background: mode === 'hold' ? '#ffffff' : '#e7e0dc',
              color: '#1c1622',
            }}
          >
            1
          </span>
          Checks hold
        </button>
        <button
          type="button"
          aria-pressed={mode === 'review'}
          onClick={() => onMode('review')}
          className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer"
          style={{
            background: mode === 'review' ? '#1c1622' : '#f6f1ee',
            color: mode === 'review' ? '#ffffff' : '#6f6679',
          }}
        >
          <span
            className="grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold"
            style={{
              background: mode === 'review' ? '#ffffff' : '#e7e0dc',
              color: '#1c1622',
            }}
          >
            2
          </span>
          Needs review
        </button>
      </div>

      <div className="grid">
        {/* Stage 1: Checks Hold foreground */}
        <div
          className="col-start-1 row-start-1"
          style={{
            opacity: 1 - smoothHoldOut,
            transform: `translateY(${-smoothHoldOut * 14}px)`,
            pointerEvents: smoothHoldOut > 0.55 ? 'none' : 'auto',
            willChange: 'opacity, transform',
          }}
          aria-hidden={smoothHoldOut > 0.75}
        >
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6f6679]">
              Look, then confirm
            </p>

            {/* Subtle 4-stage progress indicator */}
            <div
              className="inline-flex items-center gap-2 rounded-full bg-white/80 px-2.5 py-1 shadow-[0_2px_10px_rgba(28,22,34,0.05)] border border-[#ece4e5]"
              aria-label={`Verification stage ${displayStep} of 4`}
            >
              <div className="flex items-center gap-1">
                {([1, 2, 3, 4] as const).map((stepNum) => {
                  const isDone =
                    stepNum === 1
                      ? scanDone
                      : stage.checks[stepNum - 2] >= 0.999;
                  const isActive = displayStep === stepNum && !isDone;
                  const barColor = isDone
                    ? '#1fa055'
                    : isActive
                      ? stepNum === 1
                        ? '#7428ea'
                        : '#1fa055'
                      : '#dfd4d8';

                  return onSelectStep ? (
                    <button
                      key={stepNum}
                      type="button"
                      onClick={() => onSelectStep(stepNum)}
                      title={STEP_LABELS[stepNum]}
                      aria-label={`Step ${stepNum} of 4: ${STEP_LABELS[stepNum]}`}
                      aria-current={displayStep === stepNum ? 'step' : undefined}
                      className="h-1.5 rounded-full transition-all duration-300 cursor-pointer"
                      style={{
                        width: displayStep === stepNum ? '18px' : '8px',
                        background: barColor,
                        opacity: isActive ? 0.85 : 1,
                      }}
                    />
                  ) : (
                    <span
                      key={stepNum}
                      className="h-1.5 rounded-full transition-all duration-300"
                      style={{
                        width: displayStep === stepNum ? '18px' : '8px',
                        background: barColor,
                        opacity: isActive ? 0.85 : 1,
                      }}
                    />
                  );
                })}
              </div>
              <span className="text-[10px] font-semibold tabular-nums text-[#4a4252]">
                {allComplete ? '4 / 4 · Verified' : `${displayStep} / 4`}
              </span>
            </div>
          </div>

          <h2 className="mt-2 font-display text-[1.7rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1c1622] sm:text-4xl lg:text-[2.55rem]">
            Every field, checked at its source.
          </h2>
          <p className="mt-3 max-w-[460px] text-sm leading-relaxed text-[#4a4252] sm:text-[15px]">
            The hands hold the certificate still while Nirikshan checks the signature, the QR code and the issuer&apos;s own record.
          </p>

          <ul className="mt-5 space-y-2.5">
            {CHECKS.map((item, index) => {
              const progress = stage.checks[index];
              const isVerifying = progress > 0.01 && progress < 0.999;
              const isVerified = progress >= 0.999;
              const isNextReady =
                !isVerified &&
                !isVerifying &&
                scanDone &&
                ((index === 0 && displayStep === 1) ||
                  (index > 0 && stage.checks[index - 1] >= 0.999));

              return (
                <li
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl border px-3.5 py-3 transition-[border-color,box-shadow,background-color] duration-300 ease-out"
                  style={{
                    backgroundColor: isVerifying
                      ? 'rgba(231, 246, 236, 0.78)'
                      : isVerified
                        ? 'rgba(244, 251, 246, 0.96)'
                        : 'rgba(255, 255, 255, 0.95)',
                    borderColor: isVerifying
                      ? '#9fdcb7'
                      : isVerified
                        ? allComplete
                          ? '#b7e4c7'
                          : '#d5ece0'
                        : isNextReady
                          ? '#e2d8eb'
                          : 'rgba(236, 228, 229, 0.75)',
                    boxShadow: isVerifying
                      ? '0 12px 30px rgba(31, 160, 85, 0.11)'
                      : allComplete
                        ? '0 10px 28px rgba(31, 160, 85, 0.09)'
                        : '0 10px 28px rgba(28, 22, 34, 0.06)',
                  }}
                >
                  <CheckMark progress={progress} reviewMode={false} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-semibold leading-snug text-[#1c1622]">{item.title}</p>
                      {'simulated' in item && item.simulated && (
                        <span className="rounded-full bg-[#fdf4d6] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#8a5a00]">
                          Simulated
                        </span>
                      )}
                    </div>
                    {index === 2 && (
                      <p className="mt-1 text-[11px] leading-snug text-[#6f6679]">
                        Registry lookups are simulated in this prototype.
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Restrained completion indicator — fixed min-height prevents layout shift */}
          <div
            className="mt-2.5 flex min-h-[20px] items-center gap-2 transition-opacity duration-300 ease-out"
            style={{ opacity: allComplete ? 1 : 0 }}
            aria-hidden={!allComplete}
          >
            <span className="h-2 w-2 rounded-full bg-[#1fa055]" />
            <span className="text-[11px] font-semibold text-[#12723a]">
              All 3 checks hold · Scroll to continue
            </span>
          </div>
        </div>

        {/* Stage 2: Needs Review foreground */}
        <div
          className="col-start-1 row-start-1"
          style={{
            opacity: smoothReviewIn,
            transform: `translateY(${(1 - smoothReviewIn) * 16}px)`,
            pointerEvents: smoothReviewIn > 0.45 ? 'auto' : 'none',
            willChange: 'opacity, transform',
          }}
          aria-hidden={smoothReviewIn < 0.2}
        >
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6f6679]">
            LOOK AGAIN
          </p>
          <h2 className="mt-2 font-display text-[1.7rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1c1622] sm:text-4xl lg:text-[2.55rem]">
            Something changed after signing.
          </h2>
          <p className="mt-3 max-w-[460px] text-sm leading-relaxed text-[#4a4252] sm:text-[15px]">
            The open hand means wait. An official compares the revisions and decides; Nirikshan only shows what changed.
          </p>

          <div className="mt-5 rounded-2xl border border-[#f2d6d8] bg-white/95 p-4 sm:p-5 shadow-[0_14px_34px_rgba(28,22,34,0.08)]">
            <div className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#e5484d]" aria-hidden="true" />
              <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#b4232a]">
                NEEDS HUMAN REVIEW
              </span>
            </div>

            <p className="mt-2.5 text-[14px] font-semibold leading-snug text-[#1c1622]">
              Valid Up To was overwritten after signing:
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
              <span
                className="inline-flex items-center rounded-lg border px-2.5 py-1 font-mono text-[13px] font-bold transition-shadow duration-300"
                style={{
                  background: '#fdebec',
                  color: '#b4232a',
                  borderColor: highlightAmt > 0.2 ? '#e5484d' : '#f5c2c5',
                  boxShadow:
                    highlightAmt > 0.2
                      ? `0 0 0 ${2 + Math.sin(highlightAmt * Math.PI) * 2}px rgba(229,72,77,${0.16 * highlightAmt})`
                      : undefined,
                }}
              >
                30-06-2027
              </span>
              <del className="font-mono text-[13px] text-[#6f6679] decoration-[#aaa1b0] decoration-[1.5px]">
                30-06-2025
              </del>
            </div>

            <p className="mt-3 text-[12px] leading-relaxed text-[#4a4252]">
              Revision 3 was saved after the fire officer signed Revision 1. The signature still verifies for Revision 1.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
