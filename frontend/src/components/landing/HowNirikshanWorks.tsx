import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowLeft, ArrowRight, ChevronUp } from 'lucide-react';
import {
  OFFICIAL_PDF_MANIFEST,
  STEP_TONES,
  WORKFLOW_STEPS,
  type WorkflowStepId,
} from './howItWorksData';
import { SampleRegulatoryPdf } from './SampleRegulatoryPdf';
import { StepMotionGraphic } from './StepMotionGraphic';

interface HowNirikshanWorksProps {
  activeStep?: WorkflowStepId;
  scrollNonce?: number;
  onStepChange?: (step: WorkflowStepId) => void;
}

const queueVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    y: dir >= 0 ? 52 : -52,
    scale: 0.98,
  }),
  center: {
    opacity: 1,
    y: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    y: dir >= 0 ? -52 : 52,
    scale: 0.98,
  }),
};

export const HowNirikshanWorks: React.FC<HowNirikshanWorksProps> = ({
  activeStep: controlledStep,
  scrollNonce = 0,
  onStepChange,
}) => {
  const reducedMotion = !!useReducedMotion();
  const [internalStep, setInternalStep] = useState<WorkflowStepId>(1);
  const activeStep = controlledStep ?? internalStep;
  const [direction, setDirection] = useState<number>(1);
  const prevStepRef = useRef<WorkflowStepId>(activeStep);

  const [hoveredBoxIndex, setHoveredBoxIndex] = useState<number | null>(null);
  const [pinnedBoxIndex, setPinnedBoxIndex] = useState<number | null>(null);
  const [autoBoxIndex, setAutoBoxIndex] = useState<number>(0);

  const sectionRef = useRef<HTMLElement>(null);
  const programmaticScrollUntilRef = useRef<number>(0);

  // Continuous line-type scroll progress (0..1)
  const rawProgress = useMotionValue((activeStep - 1) / (WORKFLOW_STEPS.length - 1));
  const smoothProgress = useSpring(rawProgress, { stiffness: 180, damping: 28, mass: 0.4 });
  const lineFillHeight = useTransform(smoothProgress, (v) => `${Math.min(100, Math.max(0, v * 100))}%`);

  // Track scroll direction cleanly whenever activeStep changes (controlled or internal)
  useEffect(() => {
    if (prevStepRef.current !== activeStep) {
      setDirection(activeStep >= prevStepRef.current ? 1 : -1);
      prevStepRef.current = activeStep;
    }
    if (typeof window === 'undefined' || performance.now() >= programmaticScrollUntilRef.current) {
      rawProgress.set((activeStep - 1) / (WORKFLOW_STEPS.length - 1));
    }
  }, [activeStep, rawProgress]);

  const setActive = useCallback(
    (next: WorkflowStepId) => {
      setDirection(next >= prevStepRef.current ? 1 : -1);
      prevStepRef.current = next;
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

  // Continuous scroll-linked step & line driver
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
      rawProgress.set(progress);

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
  }, [activeStep, rawProgress, reducedMotion, setActive]);

  const navigateToStep = useCallback(
    (targetStep: WorkflowStepId) => {
      setActive(targetStep);
      rawProgress.set((targetStep - 1) / (WORKFLOW_STEPS.length - 1));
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
    [rawProgress, reducedMotion, setActive],
  );

  // Scroll cleanly to requested step when triggered from LandingPage navbar
  useEffect(() => {
    if (scrollNonce > 0 && controlledStep) {
      navigateToStep(controlledStep);
    }
  }, [scrollNonce, controlledStep, navigateToStep]);

  const currentStep = WORKFLOW_STEPS[activeStep - 1] ?? WORKFLOW_STEPS[0];
  const prevStepItem = activeStep > 1 ? WORKFLOW_STEPS[activeStep - 2] : null;
  const nextStepItem = activeStep < WORKFLOW_STEPS.length ? WORKFLOW_STEPS[activeStep] : null;
  const tone = STEP_TONES[currentStep.highlightColor];
  const stepManifest = OFFICIAL_PDF_MANIFEST.stepHighlights[String(currentStep.id)];
  const highlightBoxes = stepManifest?.fields ?? [];

  // Auto-cycle focus across pulled-out left cards when idle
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
    hoveredBoxIndex ??
    pinnedBoxIndex ??
    (highlightBoxes.length > 0 ? autoBoxIndex % highlightBoxes.length : null);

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
        backgroundColor: '#fbf8f5',
      }}
    >
      {/* Anchor targets preserved for landing navbar links */}
      <span id="cross-check" className="sr-only" aria-hidden="true" />
      <span id="trust-ladder" className="sr-only" aria-hidden="true" />

      {/* Sticky Viewport Stage */}
      <div
        className={`${
          reducedMotion
            ? 'pt-20 pb-16 sm:pt-24 sm:pb-20'
            : 'sticky top-0 min-h-screen flex items-center pt-20 pb-8 sm:pt-24 sm:pb-10'
        }`}
      >
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-8 lg:px-12">
          {/* Editorial Walkthrough Section Heading */}
          <div className="mb-6 sm:mb-8 max-w-3xl">
            <span
              style={{ backgroundColor: tone.surface, color: tone.dark }}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.14em]"
            >
              How Nirikshan Works
            </span>
            <h2
              id="how-nirikshan-works-heading"
              className="mt-2.5 font-display text-3xl sm:text-[42px] lg:text-[44px] font-extrabold leading-[1.08] tracking-[-0.032em] text-[#1c1622]"
            >
              From Raw PDF to{' '}
              <span style={{ color: tone.accent }}>Verified Proof</span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#5c5468]">
              Six deterministic verification stages, extracted live from the document.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
            {/* LEFT: Localized Purple/Peach Gradient Backdrop + Dynamic Pulled-Out Highlights + Clean PDF */}
            <div className="relative lg:col-span-7 order-2 lg:order-1">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-4 -inset-y-5 sm:-inset-x-7 sm:-inset-y-7 rounded-[40px] overflow-hidden"
                style={{
                  background:
                    'linear-gradient(132deg, rgba(235, 224, 255, 0.85) 0%, rgba(245, 238, 255, 0.68) 48%, rgba(255, 225, 201, 0.72) 100%)',
                  boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.85)',
                }}
              >
                <div
                  className="absolute -top-16 -left-12 h-64 w-64 rounded-full blur-3xl opacity-60"
                  style={{ background: 'rgba(139, 61, 255, 0.22)' }}
                />
                <div
                  className="absolute -bottom-16 -right-10 h-64 w-64 rounded-full blur-3xl opacity-70"
                  style={{ background: 'rgba(255, 196, 158, 0.36)' }}
                />
                <div
                  className="absolute inset-0 opacity-[0.22]"
                  style={{
                    backgroundImage:
                      'radial-gradient(rgba(116, 40, 234, 0.30) 1px, transparent 1px)',
                    backgroundSize: '18px 18px',
                  }}
                />
              </div>

              <div className="relative z-10">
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
            </div>

            {/* RIGHT: Continuous Line-Type Scroll + Down-to-Upper Scroll Queue */}
            <div className="lg:col-span-5 order-1 lg:order-2 flex items-stretch gap-5 sm:gap-6">
              {/* Continuous Vertical Line-Type Scroll Rail (no segmented slot boxes) */}
              <div
                className="relative flex w-6 shrink-0 flex-col items-center justify-between py-3"
                role="tablist"
                aria-label="Verification walkthrough steps"
              >
                {/* Continuous Hairline Track */}
                <span
                  aria-hidden="true"
                  className="absolute top-4 bottom-4 left-1/2 -translate-x-1/2 w-[2px] rounded-full bg-[#e5dcef]"
                />
                {/* Continuous Animated Purple Fill Line */}
                <div
                  aria-hidden="true"
                  className="absolute top-4 bottom-4 left-1/2 -translate-x-1/2 w-[2px] overflow-hidden rounded-full"
                >
                  <motion.span
                    style={{
                      height: lineFillHeight,
                      backgroundColor: tone.accent,
                    }}
                    className="block w-full rounded-full"
                  />
                </div>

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
                      className="group relative z-10 flex h-5 w-5 items-center justify-center cursor-pointer focus:outline-none"
                    >
                      <span
                        style={{
                          backgroundColor:
                            isActive || isPassed ? tone.accent : '#ffffff',
                          borderColor:
                            isActive || isPassed ? tone.accent : '#cfc2df',
                          boxShadow: isActive ? `0 0 0 4px ${tone.ring}` : 'none',
                        }}
                        className={`block rounded-full border-[1.5px] transition-all duration-200 ${
                          isActive
                            ? 'h-3 w-3'
                            : 'h-2 w-2 group-hover:scale-125 group-hover:border-[#7428ea]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Vertical Down-to-Upper Scroll Queue */}
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                {/* Passed Step Peeking Above (scrolled up out of center) */}
                <div className="min-h-[28px] mb-2.5">
                  <AnimatePresence mode="wait">
                    {prevStepItem && (
                      <motion.button
                        key={`prev-q-${prevStepItem.id}`}
                        type="button"
                        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 0.58, y: 0 }}
                        exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
                        whileHover={{ opacity: 0.95 }}
                        transition={{ duration: 0.2 }}
                        onClick={() => navigateToStep(prevStepItem.id)}
                        className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold text-[#6f6679] cursor-pointer focus:outline-none"
                      >
                        <span
                          style={{ backgroundColor: tone.accent }}
                          className="h-1.5 w-1.5 rounded-full opacity-60"
                        />
                        <span>
                          {prevStepItem.code} · {prevStepItem.shortTitle}
                        </span>
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>

                {/* Active Step Viewport (rolls up smoothly from bottom to top) */}
                <div className="relative overflow-hidden py-1 min-h-[255px] sm:min-h-[275px]">
                  <AnimatePresence mode="popLayout" custom={direction} initial={false}>
                    <motion.div
                      key={currentStep.id}
                      custom={direction}
                      variants={reducedMotion ? undefined : queueVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-4"
                    >
                      <div className="flex items-center gap-2.5 text-xs font-mono font-semibold text-[#6f6679]">
                        <span
                          style={{ backgroundColor: tone.surface, color: tone.dark }}
                          className="rounded-full px-3 py-1 text-[11.5px] font-bold"
                        >
                          STEP {currentStep.code} / 06
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{currentStep.shortTitle}</span>
                      </div>

                      <h3 className="font-display text-2xl sm:text-[32px] lg:text-[34px] font-extrabold leading-[1.13] tracking-[-0.028em] text-[#1c1622]">
                        {currentStep.title}
                      </h3>

                      <p className="text-sm sm:text-[15px] leading-relaxed text-[#5c5468]">
                        {currentStep.summary}
                      </p>

                      <div className="pt-1.5">
                        <StepMotionGraphic
                          stepId={currentStep.id}
                          tone={tone}
                          reducedMotion={reducedMotion}
                        />
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Next Step Queued Below (ready to scroll up into focus) */}
                <div className="mt-4 min-h-[48px]">
                  <AnimatePresence mode="wait">
                    {nextStepItem && (
                      <motion.button
                        key={`next-q-${nextStepItem.id}`}
                        type="button"
                        initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reducedMotion ? undefined : { opacity: 0, y: -12 }}
                        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        onClick={() => navigateToStep(nextStepItem.id)}
                        className="group flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-[#dfd4ec] bg-white/65 px-4 py-2.5 text-left transition-all hover:border-[#b794f6] hover:bg-white cursor-pointer focus:outline-none"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            style={{ backgroundColor: tone.surface, color: tone.dark }}
                            className="rounded-md px-2 py-0.5 font-mono text-[10px] font-bold"
                          >
                            NEXT · {nextStepItem.code}
                          </span>
                          <span className="truncate text-[13px] font-semibold text-[#4a4252] group-hover:text-[#1c1622]">
                            {nextStepItem.shortTitle}
                          </span>
                        </div>
                        <ChevronUp
                          style={{ color: tone.accent }}
                          className="h-4 w-4 shrink-0 opacity-65 transition-transform group-hover:-translate-y-0.5 group-hover:opacity-100"
                        />
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>

                {/* Clean Step Controls */}
                <div className="mt-5 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    aria-label="Previous step"
                    disabled={activeStep === 1}
                    onClick={() => navigateToStep((activeStep - 1) as WorkflowStepId)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#e6deec] bg-white px-4 py-2 text-[13px] font-semibold text-[#4a4252] hover:border-[#cbb8f5] hover:text-[#1c1622] disabled:opacity-35 transition-all cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Next step"
                    disabled={activeStep === 6}
                    onClick={() => navigateToStep((activeStep + 1) as WorkflowStepId)}
                    style={{ backgroundColor: tone.accent }}
                    className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold text-white shadow-xs hover:opacity-90 disabled:opacity-35 transition-opacity cursor-pointer disabled:cursor-not-allowed"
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
