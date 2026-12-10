import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  OFFICIAL_PDF_MANIFEST,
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

  const sectionRef = useRef<HTMLElement>(null);
  const programmaticScrollUntilRef = useRef<number>(0);

  const setActive = useCallback(
    (next: WorkflowStepId) => {
      setHoveredBoxIndex(null);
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
  const stepManifest = OFFICIAL_PDF_MANIFEST.stepHighlights[String(currentStep.id)];
  const highlightBoxes = stepManifest?.fields ?? [];

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      aria-labelledby="how-nirikshan-works-heading"
      className="relative w-full border-y border-[#ece4e5]"
      style={{
        height: reducedMotion ? 'auto' : '380vh',
        background:
          'radial-gradient(60% 50% at 15% 20%, rgba(226, 211, 255, 0.34) 0%, transparent 65%), radial-gradient(50% 45% at 85% 25%, rgba(255, 225, 201, 0.36) 0%, transparent 65%), #fbf8f5',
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
                hoveredBoxIndex={hoveredBoxIndex}
                onHoverBox={setHoveredBoxIndex}
                reducedMotion={reducedMotion}
              />
            </div>

            {/* RIGHT: Clean, Boxless, Single-Step Narrative + Extracted PDF Content */}
            <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col justify-center">
              {/* Section Eyebrow */}
              <div className="mb-6">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7428ea]">
                  How Nirikshan Works
                </p>
                <h2
                  id="how-nirikshan-works-heading"
                  className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-[#1c1622]"
                >
                  Guided Verification Walkthrough
                </h2>
              </div>

              {/* Minimal Hairline Progress Indicator (No cards or boxes) */}
              <div
                className="mb-8 flex items-center gap-2"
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
                        className={`h-1 w-full rounded-full transition-all duration-300 ${
                          isActive
                            ? 'bg-[#7428ea]'
                            : isPassed
                              ? 'bg-[#1fa055]/75'
                              : 'bg-[#dfd4d8] group-hover:bg-[#ba99ff]'
                        }`}
                      />
                      <span
                        className={`font-mono text-[10px] font-bold transition-colors ${
                          isActive
                            ? 'text-[#7428ea]'
                            : isPassed
                              ? 'text-[#12723a]'
                              : 'text-[#6f6679] group-hover:text-[#1c1622]'
                        }`}
                      >
                        {s.code}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Exactly ONE Active Step Visible at a Time (No outer boxes/borders) */}
              <div className="min-h-[290px] sm:min-h-[310px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentStep.id}
                    initial={reducedMotion ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: -14 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-5"
                  >
                    <div className="flex items-center gap-3 text-xs font-mono font-semibold text-[#6f6679]">
                      <span className="text-[#7428ea]">STEP {currentStep.code} / 06</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentStep.shortTitle}</span>
                    </div>

                    <h3 className="font-display text-2xl sm:text-[28px] font-extrabold leading-[1.15] tracking-[-0.025em] text-[#1c1622]">
                      {currentStep.title}
                    </h3>

                    <p className="text-sm sm:text-[15px] leading-relaxed text-[#4a4252]">
                      {currentStep.summary}
                    </p>

                    {/* Highlighted Excerpts Pulled Directly From the Real PDF */}
                    <div className="pt-2 space-y-2.5 border-l-2 border-[#7428ea]/50 pl-4">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6f6679]">
                        Highlighted From PDF · Page {stepManifest?.page ?? 1}
                      </p>
                      <ul className="space-y-1.5">
                        {highlightBoxes.map((box, idx) => {
                          const isHovered = hoveredBoxIndex === idx;
                          return (
                            <li
                              key={`${currentStep.id}-${box.pdfCoords}-${idx}`}
                              onMouseEnter={() => setHoveredBoxIndex(idx)}
                              onMouseLeave={() => setHoveredBoxIndex(null)}
                              className={`flex flex-wrap items-baseline justify-between gap-2 text-xs transition-colors duration-150 cursor-pointer ${
                                isHovered ? 'text-[#7428ea]' : 'text-[#1c1622]'
                              }`}
                            >
                              <span className="font-medium leading-snug">
                                <span className="font-semibold text-[#5d1fc2] mr-1.5">
                                  {box.fieldName ?? box.label}:
                                </span>
                                {box.text}
                                {box.requirement && (
                                  <span className="block text-[11px] text-[#4a4252] mt-0.5">
                                    {box.requirement}
                                  </span>
                                )}
                              </span>
                              <span className="font-mono text-[10px] text-[#6f6679]">
                                {box.pdfCoords}
                              </span>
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
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#7428ea] hover:text-[#5d1fc2] disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed"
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
