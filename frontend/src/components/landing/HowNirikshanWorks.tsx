import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  OFFICIAL_PDF_MANIFEST,
  STEP_TONES,
  WORKFLOW_STEPS,
  type WorkflowStepId,
} from './howItWorksData';
import { SampleRegulatoryPdf } from './SampleRegulatoryPdf';

interface HowNirikshanWorksProps {
  activeStep?: WorkflowStepId;
  scrollNonce?: number;
  onStepChange?: (step: WorkflowStepId) => void;
}

export const HowNirikshanWorks: React.FC<HowNirikshanWorksProps> = ({
  activeStep: controlledStep,
  scrollNonce = 0,
  onStepChange,
}) => {
  const reducedMotion = !!useReducedMotion();
  const [internalStep, setInternalStep] = useState<WorkflowStepId>(1);
  const activeStep = controlledStep ?? internalStep;
  const [hoveredBoxIndex, setHoveredBoxIndex] = useState<number | null>(null);
  const [pinnedBoxIndex, setPinnedBoxIndex] = useState<number | null>(null);
  const [autoBoxIndex, setAutoBoxIndex] = useState<number>(0);

  const sectionRef = useRef<HTMLElement>(null);
  const programmaticScrollUntilRef = useRef<number>(0);

  const setActive = useCallback(
    (next: WorkflowStepId) => {
      setHoveredBoxIndex(null);
      setPinnedBoxIndex(null);
      setAutoBoxIndex(0);
      if (onStepChange) {
        onStepChange(next);
      } else {
        setInternalStep(next);
      }
    },
    [onStepChange],
  );

  // One-step-at-a-time scroll progress driver
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;

    let rafId = 0;
    const updateFromScroll = () => {
      rafId = 0;
      if (performance.now() < programmaticScrollUntilRef.current) return;
      const el = sectionRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const scrollable = el.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;

      const progress = Math.min(1, Math.max(0, -rect.top / scrollable));
      const idx = Math.min(5, Math.floor(progress * WORKFLOW_STEPS.length));
      const nextStep = (idx + 1) as WorkflowStepId;
      if (nextStep !== activeStep) {
        setActive(nextStep);
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateFromScroll);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activeStep, reducedMotion, setActive]);

  const navigateToStep = useCallback(
    (targetStep: WorkflowStepId) => {
      setActive(targetStep);
      if (reducedMotion || typeof window === 'undefined') return;

      const el = sectionRef.current;
      if (!el) return;
      const scrollable = el.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;

      const sectionTop = window.scrollY + el.getBoundingClientRect().top;
      const segmentFraction = (targetStep - 0.5) / WORKFLOW_STEPS.length;
      const targetY = sectionTop + scrollable * segmentFraction;

      programmaticScrollUntilRef.current = performance.now() + 800;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    },
    [reducedMotion, setActive],
  );

  // Scroll cleanly to requested step when triggered from LandingPage navbar
  useEffect(() => {
    if (scrollNonce > 0 && controlledStep) {
      navigateToStep(controlledStep);
    }
  }, [scrollNonce, controlledStep, navigateToStep]);

  const currentStep = WORKFLOW_STEPS[activeStep - 1] ?? WORKFLOW_STEPS[0];
  const tone = STEP_TONES[currentStep.highlightColor];
  const stepManifest = OFFICIAL_PDF_MANIFEST.stepHighlights[String(currentStep.id)];
  const highlightBoxes = stepManifest?.fields ?? [];

  // Auto-cycle spotlight across extracted fields when idle so the PDF feels alive
  useEffect(() => {
    if (
      reducedMotion ||
      hoveredBoxIndex !== null ||
      pinnedBoxIndex !== null ||
      highlightBoxes.length <= 1
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setAutoBoxIndex((prev) => (prev + 1) % highlightBoxes.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [activeStep, highlightBoxes.length, hoveredBoxIndex, pinnedBoxIndex, reducedMotion]);

  const activeBoxIndex =
    hoveredBoxIndex ?? pinnedBoxIndex ?? (highlightBoxes.length > 0 ? autoBoxIndex % highlightBoxes.length : null);

  const togglePinBox = useCallback((idx: number) => {
    setPinnedBoxIndex((prev) => (prev === idx ? null : idx));
  }, []);

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      aria-labelledby="how-nirikshan-works-heading"
      className="relative w-full border-y border-[#ece4e5]"
      style={{
        height: reducedMotion ? 'auto' : '380vh',
        background:
          'radial-gradient(55% 45% at 18% 18%, rgba(116, 40, 234, 0.045) 0%, transparent 70%), radial-gradient(45% 40% at 86% 80%, rgba(255, 225, 201, 0.24) 0%, transparent 70%), #fbf8f5',
      }}
    >
      {/* Anchor targets preserved for landing navbar links */}
      <span id="cross-check" className="sr-only" aria-hidden="true" />
      <span id="trust-ladder" className="sr-only" aria-hidden="true" />

      {/* Sticky Viewport Stage: displays exactly ONE active step alongside the real PDF */}
      <div
        className={`${
          reducedMotion ? 'py-16 sm:py-20' : 'sticky top-0 min-h-screen flex items-center py-10 sm:py-14'
        }`}
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* LEFT: Actual Rendered PDF Viewer & Real Bounding Highlights */}
            <div className="lg:col-span-6 order-2 lg:order-1">
              <SampleRegulatoryPdf
                step={currentStep}
                activeBoxIndex={activeBoxIndex}
                pinnedBoxIndex={pinnedBoxIndex}
                hoveredBoxIndex={hoveredBoxIndex}
                onHoverBox={setHoveredBoxIndex}
                onTogglePinBox={togglePinBox}
                reducedMotion={reducedMotion}
              />
            </div>

            {/* RIGHT: Clean, Boxless, Single-Step Narrative + Extracted PDF Content */}
            <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col justify-center">
              {/* Section Eyebrow */}
              <div className="mb-4">
                <p
                  style={{ color: tone.accent }}
                  className="text-[11px] font-bold uppercase tracking-[0.16em] transition-colors duration-300"
                >
                  How Nirikshan Works
                </p>
                <h2
                  id="how-nirikshan-works-heading"
                  className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-[#1c1622]"
                >
                  Guided Verification Walkthrough
                </h2>
              </div>

              {/* Minimal Hairline Progress Indicator (No cards or boxes) */}
              <div
                className="mb-6 flex items-center gap-2"
                role="tablist"
                aria-label="Verification walkthrough steps"
              >
                {WORKFLOW_STEPS.map((s) => {
                  const isActive = s.id === activeStep;
                  const isPassed = s.id < activeStep;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Step ${s.code}: ${s.shortTitle}`}
                      onClick={() => navigateToStep(s.id)}
                      className="group flex flex-1 flex-col gap-1.5 py-1 text-left cursor-pointer focus:outline-none"
                    >
                      <span
                        style={
                          isActive
                            ? { backgroundColor: tone.accent }
                            : isPassed
                              ? { backgroundColor: 'rgba(15, 138, 75, 0.65)' }
                              : undefined
                        }
                        className={`h-1 w-full rounded-full transition-all duration-300 ${
                          isActive || isPassed ? '' : 'bg-[#e3dce8] group-hover:bg-[#cbb8f5]'
                        }`}
                      />
                      <span
                        style={
                          isActive
                            ? { color: tone.accent }
                            : isPassed
                              ? { color: '#0f8a4b' }
                              : undefined
                        }
                        className={`font-mono text-[10px] font-bold transition-colors ${
                          isActive || isPassed ? '' : 'text-[#7c7387] group-hover:text-[#1c1622]'
                        }`}
                      >
                        {s.code}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Exactly ONE Active Step Visible at a Time */}
              <div className="min-h-[220px] sm:min-h-[240px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentStep.id}
                    initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: -12 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-3.5"
                  >
                    <div className="flex items-center gap-2.5 text-xs font-mono font-semibold text-[#6f6679]">
                      <span
                        style={{ backgroundColor: tone.surface, color: tone.dark }}
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      >
                        STEP {currentStep.code} / 06
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{currentStep.shortTitle}</span>
                    </div>

                    <h3 className="font-display text-2xl sm:text-[27px] font-extrabold leading-[1.15] tracking-[-0.025em] text-[#1c1622]">
                      {currentStep.title}
                    </h3>

                    <p className="text-[13.5px] leading-snug text-[#5c5468]">
                      {currentStep.summary}
                    </p>

                    {/* Clean Card for Extracted PDF Highlights */}
                    <div className="mt-1 rounded-2xl border border-[#ebe4f0] bg-white/95 shadow-[0_8px_28px_rgba(28,22,34,0.04)] overflow-hidden">
                      <div className="flex items-center justify-between border-b border-[#f2ecf6] px-4 py-2 bg-[#fcfbfe]">
                        <span className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6f6679]">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: tone.accent }}
                          />
                          Highlighted From PDF · Page {stepManifest?.page ?? 1}
                        </span>
                        <span className="font-mono text-[10px] text-[#8a8096]">
                          {pinnedBoxIndex !== null ? 'Pinned' : 'Hover or click'}
                        </span>
                      </div>

                      <ul className="divide-y divide-[#f3eef7]">
                        {highlightBoxes.map((box, idx) => {
                          const isHovered = hoveredBoxIndex === idx;
                          const isPinned = pinnedBoxIndex === idx;
                          const isFocused = activeBoxIndex === idx;
                          const showDetail = isHovered || isPinned;
                          return (
                            <li
                              key={`${currentStep.id}-${box.pdfCoords}-${idx}`}
                              onMouseEnter={() => setHoveredBoxIndex(idx)}
                              onMouseLeave={() => setHoveredBoxIndex(null)}
                              onClick={() => togglePinBox(idx)}
                              style={isFocused ? { backgroundColor: `${tone.surface}99` } : undefined}
                              className="relative px-4 py-2.5 transition-colors duration-200 cursor-pointer hover:bg-[#faf8fc]"
                            >
                              {isFocused && (
                                <motion.span
                                  layoutId={`active-field-pill-${currentStep.id}`}
                                  aria-hidden="true"
                                  style={{ backgroundColor: tone.accent }}
                                  className="absolute left-0 top-0 bottom-0 w-[3px]"
                                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                                />
                              )}
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    style={
                                      isFocused
                                        ? {
                                            backgroundColor: tone.accent,
                                            color: '#ffffff',
                                            borderColor: tone.accent,
                                          }
                                        : {
                                            backgroundColor: tone.surface,
                                            color: tone.dark,
                                            borderColor: `${tone.accent}33`,
                                          }
                                    }
                                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] font-bold transition-colors"
                                  >
                                    {idx + 1}
                                  </span>
                                  <div className="min-w-0 text-xs leading-snug">
                                    <span className="font-semibold text-[#1c1622] mr-1.5">
                                      {box.fieldName ?? box.label}:
                                    </span>
                                    <span className="text-[#4a4252]">{box.text}</span>
                                  </div>
                                </div>

                                <span
                                  style={isFocused ? { color: tone.dark } : undefined}
                                  className="hidden sm:inline-block shrink-0 font-mono text-[10px] text-[#8d8399]"
                                >
                                  {isPinned ? 'PINNED · ' : ''}
                                  {box.pdfCoords}
                                </span>
                              </div>

                              <AnimatePresence initial={false}>
                                {showDetail && (box.requirement || box.validation || box.supportingDocument) && (
                                  <motion.div
                                    initial={reducedMotion ? false : { opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="overflow-hidden"
                                  >
                                    <div className="mt-2 ml-7.5 pl-3 border-l border-[#e6deee] space-y-1 text-[11px] text-[#4a4252]">
                                      {box.requirement && (
                                        <p className="leading-snug text-[#4a4252]">
                                          {box.requirement}
                                        </p>
                                      )}
                                      {(box.validation || box.supportingDocument) && (
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                                          {box.validation && (
                                            <span>
                                              <strong style={{ color: tone.dark }} className="font-semibold">
                                                Check:
                                              </strong>{' '}
                                              {box.validation}
                                            </span>
                                          )}
                                          {box.supportingDocument && (
                                            <span className="font-mono text-[9.5px] text-[#7c7288]">
                                              {box.supportingDocument}
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Minimal Navigation Footer (No heavy boxes) */}
              <div className="mt-6 pt-4 border-t border-[#ece4e5] flex items-center justify-between gap-4">
                <span className="text-xs text-[#6f6679]">
                  {reducedMotion ? 'Select a step to inspect' : 'Scroll to continue walkthrough'}
                </span>

                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    aria-label="Previous step"
                    disabled={activeStep === 1}
                    onClick={() => navigateToStep((activeStep - 1) as WorkflowStepId)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#4a4252] hover:text-[#7428ea] disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Next step"
                    disabled={activeStep === 6}
                    onClick={() => navigateToStep((activeStep + 1) as WorkflowStepId)}
                    style={{ color: tone.accent }}
                    className="inline-flex items-center gap-1 text-xs font-semibold hover:opacity-80 disabled:opacity-30 transition-opacity cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
