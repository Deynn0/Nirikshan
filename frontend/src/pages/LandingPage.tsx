import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { homePath, useSession } from '../auth/session';
import {
  Eye,
  Users,
  Building2,
  MapPin,
  ExternalLink,
  ArrowUpDown,
} from 'lucide-react';
import { DocumentViewerWithMagnifier } from '../components/landing/DocumentViewerWithMagnifier';
import { VoxelFloorCanvas } from '../components/landing/VoxelFloorCanvas';
import { PramanaHeroHands } from '../components/landing/PramanaHeroHands';
import { VerificationSection, type VerificationMode } from '../components/landing/VerificationSection';
import {
  CHECKS_STEP_PROGRESS,
  stageFromChecksStep,
  storyStageFromProgress,
  type ChecksStep,
} from '../components/landing/verificationProgress';

const CHECKS_COMPLETE_PROGRESS = CHECKS_STEP_PROGRESS[4];
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const session = useSession();
  // Only treat as authenticated when a valid session has been confirmed
  const isAuthenticated = session.isSuccess && !!session.data?.user?.role;
  const [wristY, setWristY] = useState<number | undefined>(undefined);
  const handleWristY = useCallback((y: number) => {
    setWristY(y);
  }, []);
  const storyRef = useRef<HTMLElement>(null);

  // 4-step controlled Checks Hold state
  const [checksStep, setChecksStep] = useState<ChecksStep>(0);
  const [stepProgress, setStepProgress] = useState(1);
  const [stepDirection, setStepDirection] = useState<'forward' | 'backward'>('forward');
  const checksStepRef = useRef<ChecksStep>(0);
  const stepProgressRef = useRef(1);
  const stepDirectionRef = useRef<'forward' | 'backward'>('forward');
  const isStepAnimatingRef = useRef(false);
  const stepAnimRafRef = useRef(0);

  // Post-Checks-Hold continuous scroll state (Needs Review -> exit below)
  const postProgressRef = useRef(CHECKS_COMPLETE_PROGRESS);
  const postTargetProgressRef = useRef(CHECKS_COMPLETE_PROGRESS);
  const [postProgress, setPostProgress] = useState(CHECKS_COMPLETE_PROGRESS);
  const [inPostZone, setInPostZone] = useState(false);
  const inPostZoneRef = useRef(false);

  // Scroll & gesture control refs
  const prevRawProgressRef = useRef(0);
  const isProgrammaticScrollRef = useRef(false);
  const programmaticTimerRef = useRef<number | null>(null);
  const wheelAccumRef = useRef(0);
  const lastWheelDirRef = useRef(0);
  const lastWheelTimeRef = useRef(0);
  const lastWheelAbsRef = useRef(0);
  const gestureLockActiveRef = useRef(false);
  const lastGestureDirRef = useRef(0);
  const cooldownUntilRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchConsumedRef = useRef(false);

  const stage = inPostZone
    ? storyStageFromProgress(postProgress)
    : stageFromChecksStep(checksStep, stepProgress, stepDirection);

  const smoothstep = (x: number) => x * x * (3 - 2 * x);
  const smoothHeroOut = smoothstep(stage.heroOut);
  const smoothPanelIn = smoothstep(stage.panelIn);
  const smoothPose = smoothstep(stage.pose);
  const smoothCertIn = smoothstep(stage.certIn);
  const verifyMode: VerificationMode = stage.reviewPose >= 0.5 ? 'review' : 'hold';

  const clearProgrammaticLock = useCallback((delayMs = 700) => {
    if (programmaticTimerRef.current !== null) {
      window.clearTimeout(programmaticTimerRef.current);
    }
    programmaticTimerRef.current = window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
      programmaticTimerRef.current = null;
    }, delayMs);
  }, []);

  const goToStep = useCallback((nextStep: ChecksStep) => {
    const prevStep = checksStepRef.current;
    if (nextStep === prevStep && !inPostZoneRef.current) return;

    if (stepAnimRafRef.current) {
      cancelAnimationFrame(stepAnimRafRef.current);
      stepAnimRafRef.current = 0;
    }

    const direction: 'forward' | 'backward' = nextStep >= prevStep ? 'forward' : 'backward';
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    inPostZoneRef.current = false;
    setInPostZone(false);

    checksStepRef.current = nextStep;
    stepDirectionRef.current = direction;
    setChecksStep(nextStep);
    setStepDirection(direction);

    const el = storyRef.current;
    const total = el ? Math.max(0, el.offsetHeight - window.innerHeight) : 0;
    const startScrollY = window.scrollY;
    const targetScrollY = total * CHECKS_STEP_PROGRESS[nextStep];

    if (prefersReducedMotion) {
      stepProgressRef.current = 1;
      isStepAnimatingRef.current = false;
      setStepProgress(1);
      if (total > 0) {
        isProgrammaticScrollRef.current = true;
        window.scrollTo({ top: targetScrollY, behavior: 'auto' });
        prevRawProgressRef.current = CHECKS_STEP_PROGRESS[nextStep];
        clearProgrammaticLock(80);
      }
      return;
    }

    const durationMs =
      direction === 'backward' ? 380 : nextStep === 1 ? 1200 : 780;

    stepProgressRef.current = 0;
    isStepAnimatingRef.current = true;
    setStepProgress(0);

    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const u = Math.min(1, elapsed / durationMs);

      stepProgressRef.current = u;
      setStepProgress(u);

      if (total > 0) {
        isProgrammaticScrollRef.current = true;
        const currentY = startScrollY + (targetScrollY - startScrollY) * easeOutCubic(u);
        window.scrollTo({ top: currentY, behavior: 'auto' });
        prevRawProgressRef.current = currentY / total;
      }

      if (u < 1) {
        stepAnimRafRef.current = requestAnimationFrame(tick);
      } else {
        stepAnimRafRef.current = 0;
        isStepAnimatingRef.current = false;
        cooldownUntilRef.current = performance.now() + 140;
        clearProgrammaticLock(60);
      }
    };

    stepAnimRafRef.current = requestAnimationFrame(tick);
  }, [clearProgrammaticLock]);

  const handleSelectMode = useCallback((nextMode: VerificationMode) => {
    const el = storyRef.current;
    if (!el) return;
    const total = el.offsetHeight - window.innerHeight;
    if (total <= 0) return;

    if (stepAnimRafRef.current) {
      cancelAnimationFrame(stepAnimRafRef.current);
      stepAnimRafRef.current = 0;
    }
    isStepAnimatingRef.current = false;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    checksStepRef.current = 4;
    stepDirectionRef.current = 'forward';
    stepProgressRef.current = 1;
    setChecksStep(4);
    setStepDirection('forward');
    setStepProgress(1);

    const targetRatio = nextMode === 'review' ? 0.78 : CHECKS_COMPLETE_PROGRESS;
    const top = window.scrollY + el.getBoundingClientRect().top + total * targetRatio;

    if (nextMode === 'review') {
      inPostZoneRef.current = true;
      setInPostZone(true);
      postTargetProgressRef.current = targetRatio;
      if (prefersReducedMotion) {
        postProgressRef.current = targetRatio;
        setPostProgress(targetRatio);
      }
    } else if (prefersReducedMotion || !inPostZoneRef.current) {
      inPostZoneRef.current = false;
      setInPostZone(false);
    } else {
      postTargetProgressRef.current = CHECKS_COMPLETE_PROGRESS;
    }

    isProgrammaticScrollRef.current = true;
    window.scrollTo({
      top,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
    clearProgrammaticLock(prefersReducedMotion ? 80 : 750);
  }, [clearProgrammaticLock]);

  const handleSelectStep = useCallback((step: 1 | 2 | 3 | 4) => {
    goToStep(step);
  }, [goToStep]);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let postRafId = 0;
    let lastTime = performance.now();

    const tickPost = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const target = postTargetProgressRef.current;
      const current = postProgressRef.current;
      const diff = target - current;
      if (Math.abs(diff) < 0.0005) {
        if (current !== target) {
          postProgressRef.current = target;
          setPostProgress(target);
        }
        if (target <= CHECKS_COMPLETE_PROGRESS + 0.002 && inPostZoneRef.current) {
          inPostZoneRef.current = false;
          setInPostZone(false);
        }
        postRafId = 0;
        return;
      }
      const factor = 1 - Math.exp(-8 * dt);
      const next = current + diff * factor;
      postProgressRef.current = next;
      setPostProgress(next);
      postRafId = requestAnimationFrame(tickPost);
    };

    const getRawProgress = () => {
      const el = storyRef.current;
      if (!el) return { raw: 0, total: 0 };
      const total = el.offsetHeight - window.innerHeight;
      if (total <= 0) return { raw: 0, total: 0 };
      const raw = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / total));
      return { raw, total };
    };

    const shouldInterceptChecksHold = (raw: number, dirY: number) => {
      if (raw > CHECKS_COMPLETE_PROGRESS + 0.008) return false;
      const step = checksStepRef.current;
      if (step === 4 && !isStepAnimatingRef.current && dirY > 0) return false;
      if (step === 0 && !isStepAnimatingRef.current && dirY < 0) return false;
      return true;
    };

    const onWheel = (e: WheelEvent) => {
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      else if (e.deltaMode === 2) dy *= window.innerHeight;

      if (Math.abs(e.deltaX) > Math.abs(dy) && Math.abs(dy) < 4) return;
      if (Math.abs(dy) < 0.5) return;

      const { raw, total } = getRawProgress();
      if (total <= 0) return;

      if (!shouldInterceptChecksHold(raw, dy)) {
        wheelAccumRef.current = 0;
        return;
      }

      e.preventDefault();

      const now = performance.now();
      const dtSinceLastWheel = now - lastWheelTimeRef.current;
      lastWheelTimeRef.current = now;

      if (isStepAnimatingRef.current || now < cooldownUntilRef.current) {
        wheelAccumRef.current = 0;
        lastWheelDirRef.current = 0;
        gestureLockActiveRef.current = true;
        lastWheelAbsRef.current = Math.abs(dy);
        return;
      }

      if (gestureLockActiveRef.current) {
        const dir = Math.sign(dy);
        const reversed = dir !== 0 && dir !== lastGestureDirRef.current;
        const paused = dtSinceLastWheel > 85;
        const newImpulse = Math.abs(dy) > lastWheelAbsRef.current * 2.2 && Math.abs(dy) >= 24;
        lastWheelAbsRef.current = Math.abs(dy);

        if (!paused && !reversed && !newImpulse) {
          return;
        }
        gestureLockActiveRef.current = false;
      }

      lastWheelAbsRef.current = Math.abs(dy);
      const dir = Math.sign(dy);
      if (dir !== lastWheelDirRef.current || dtSinceLastWheel > 240) {
        wheelAccumRef.current = 0;
      }
      lastWheelDirRef.current = dir;
      wheelAccumRef.current += dy;

      if (Math.abs(wheelAccumRef.current) >= 22) {
        const stepDir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        gestureLockActiveRef.current = true;
        lastGestureDirRef.current = stepDir;

        const nextStep = Math.min(4, Math.max(0, checksStepRef.current + stepDir)) as ChecksStep;
        if (nextStep !== checksStepRef.current) {
          goToStep(nextStep);
        }
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      touchStartYRef.current = e.touches[0].clientY;
      touchStartXRef.current = e.touches[0].clientX;
      touchConsumedRef.current = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (touchStartYRef.current === null || touchStartXRef.current === null || e.touches.length !== 1) {
        return;
      }
      const dy = touchStartYRef.current - e.touches[0].clientY;
      const dx = touchStartXRef.current - e.touches[0].clientX;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dy) < 10) return;
      if (Math.abs(dy) < 2) return;

      const { raw, total } = getRawProgress();
      if (total <= 0) return;

      if (!shouldInterceptChecksHold(raw, dy)) return;

      e.preventDefault();

      if (!touchConsumedRef.current && !isStepAnimatingRef.current && Math.abs(dy) >= 28) {
        touchConsumedRef.current = true;
        const stepDir = dy > 0 ? 1 : -1;
        const nextStep = Math.min(4, Math.max(0, checksStepRef.current + stepDir)) as ChecksStep;
        if (nextStep !== checksStepRef.current) {
          goToStep(nextStep);
        }
      }
    };

    const onTouchEnd = () => {
      touchStartYRef.current = null;
      touchStartXRef.current = null;
      touchConsumedRef.current = false;
    };

    const onScroll = () => {
      const { raw, total } = getRawProgress();
      if (total <= 0) return;

      if (isProgrammaticScrollRef.current) {
        if (inPostZoneRef.current) {
          const clampedRaw = Math.max(CHECKS_COMPLETE_PROGRESS, raw);
          postTargetProgressRef.current = clampedRaw;
          if (prefersReducedMotion) {
            postProgressRef.current = clampedRaw;
            setPostProgress(clampedRaw);
            if (clampedRaw <= CHECKS_COMPLETE_PROGRESS + 0.002) {
              inPostZoneRef.current = false;
              setInPostZone(false);
            }
          } else if (!postRafId) {
            lastTime = performance.now();
            postRafId = requestAnimationFrame(tickPost);
          }
        }
        prevRawProgressRef.current = raw;
        return;
      }

      if (raw > CHECKS_COMPLETE_PROGRESS + 0.005) {
        if (!inPostZoneRef.current) {
          inPostZoneRef.current = true;
          setInPostZone(true);
        }
        if (checksStepRef.current !== 4) {
          checksStepRef.current = 4;
          stepDirectionRef.current = 'forward';
          stepProgressRef.current = 1;
          setChecksStep(4);
          setStepDirection('forward');
          setStepProgress(1);
        }
        postTargetProgressRef.current = raw;
        if (prefersReducedMotion) {
          if (Math.abs(raw - postProgressRef.current) >= 0.0005) {
            postProgressRef.current = raw;
            setPostProgress(raw);
          }
        } else if (!postRafId) {
          lastTime = performance.now();
          postRafId = requestAnimationFrame(tickPost);
        }
      } else {
        if (inPostZoneRef.current || prevRawProgressRef.current > CHECKS_COMPLETE_PROGRESS + 0.005) {
          // Returning upward from Needs Review into Checks Hold: land cleanly at Step 4
          inPostZoneRef.current = false;
          setInPostZone(false);
          checksStepRef.current = 4;
          stepDirectionRef.current = 'forward';
          stepProgressRef.current = 1;
          setChecksStep(4);
          setStepDirection('forward');
          setStepProgress(1);
          isProgrammaticScrollRef.current = true;
          window.scrollTo({ top: total * CHECKS_COMPLETE_PROGRESS, behavior: 'auto' });
          prevRawProgressRef.current = CHECKS_COMPLETE_PROGRESS;
          clearProgrammaticLock(80);
          return;
        }

        // Sync if the user dragged the scrollbar manually inside the Checks Hold zone
        if (!isStepAnimatingRef.current) {
          const mapped = Math.min(
            4,
            Math.max(0, Math.round((raw / CHECKS_COMPLETE_PROGRESS) * 4)),
          ) as ChecksStep;
          if (mapped !== checksStepRef.current) {
            const dir: 'forward' | 'backward' = mapped >= checksStepRef.current ? 'forward' : 'backward';
            checksStepRef.current = mapped;
            stepDirectionRef.current = dir;
            stepProgressRef.current = 1;
            setChecksStep(mapped);
            setStepDirection(dir);
            setStepProgress(1);
          }
        }
      }

      prevRawProgressRef.current = raw;
    };

    const onResize = () => {
      if (!inPostZoneRef.current && !isStepAnimatingRef.current) {
        const el = storyRef.current;
        if (!el) return;
        const total = el.offsetHeight - window.innerHeight;
        if (total > 0) {
          isProgrammaticScrollRef.current = true;
          window.scrollTo({
            top: total * CHECKS_STEP_PROGRESS[checksStepRef.current],
            behavior: 'auto',
          });
          clearProgrammaticLock(80);
        }
      }
    };

    // Sync initial scroll position (e.g., hash links or browser scroll restoration)
    const initial = getRawProgress();
    if (initial.total > 0 && initial.raw > CHECKS_COMPLETE_PROGRESS + 0.005) {
      inPostZoneRef.current = true;
      setInPostZone(true);
      checksStepRef.current = 4;
      stepDirectionRef.current = 'forward';
      stepProgressRef.current = 1;
      setChecksStep(4);
      setStepDirection('forward');
      setStepProgress(1);
      postTargetProgressRef.current = initial.raw;
      postProgressRef.current = initial.raw;
      setPostProgress(initial.raw);
      prevRawProgressRef.current = initial.raw;
    }

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    return () => {
      if (postRafId) cancelAnimationFrame(postRafId);
      if (stepAnimRafRef.current) cancelAnimationFrame(stepAnimRafRef.current);
      if (programmaticTimerRef.current !== null) {
        window.clearTimeout(programmaticTimerRef.current);
      }
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [clearProgrammaticLock, goToStep]);

  const goToWorkspace = () => {
    navigate(isAuthenticated ? homePath(session.data?.user?.role) : '/login');
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      if (stepAnimRafRef.current) {
        cancelAnimationFrame(stepAnimRafRef.current);
        stepAnimRafRef.current = 0;
      }
      isStepAnimatingRef.current = false;
      checksStepRef.current = 4;
      stepProgressRef.current = 1;
      stepDirectionRef.current = 'forward';
      setChecksStep(4);
      setStepProgress(1);
      setStepDirection('forward');
      isProgrammaticScrollRef.current = true;
      el.scrollIntoView({ behavior: 'smooth' });
      clearProgrammaticLock(900);
    }
  };

  return (
    <div className="lp min-h-screen bg-[#FAF8F4] text-stone-900 flex flex-col font-sans selection:bg-purple-200 selection:text-purple-900">
      {/* 
        HERO SECTION: Fits in exactly one viewport height (100vh),
        soft atmospheric gradient (peach -> soft apricot -> pink/rose -> light lilac),
        isometric purple voxel floor landscape,
        two expressive eye-inspired hand characters on the right half.
      */}
      <section ref={storyRef} className="relative" style={{ height: '430vh' }}>
        <div
          className="sticky top-0 h-screen max-h-[100vh] min-h-[660px] lg:min-h-[700px] w-full flex flex-col justify-between overflow-hidden"
          style={{
            background:
              'linear-gradient(180deg, #FDB695 0%, #FDC7AB 18%, #FDDBCB 32%, #FEEBDF 44%, #F7E4EE 48%, #ECE3FA 52%, #E3D8FB 66%, #D9CBFB 82%, #CEBCFC 100%)',
          }}
        >
          {/* Subtle atmospheric back-lighting behind right-side characters */}
          <div
            className="absolute top-[20%] right-[3%] lg:right-[8%] w-[500px] h-[500px] rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 72% 48%, rgba(255, 255, 255, 0.40) 0%, rgba(255, 240, 246, 0.22) 42%, transparent 72%)',
              filter: 'blur(36px)',
              zIndex: 2,
            }}
          />

          {/* 1. Voxel floor — two canvas layers: back (z-0) and front (z-30) */}
          <VoxelFloorCanvas onWristY={handleWristY} />

          {/* 2. Hands — positioned gracefully on the right half (z-10) */}
          <PramanaHeroHands
            wristY={wristY}
            gesture={smoothPose}
            certIn={smoothCertIn}
            scan={verifyMode === 'review' ? 0 : stage.scan}
            status={stage.status}
            signatureVerified={verifyMode === 'hold' && stage.signatureVerified}
            checks={verifyMode === 'hold' ? stage.checks : undefined}
            reviewMode={verifyMode === 'review'}
            reviewHighlight={stage.reviewHighlight}
          />

          {/* 3. Navbar: Floating translucent white pill with subtle warm shadow */}
          <header className="relative z-50 pt-4 px-4 sm:px-6 w-full flex justify-center">
            <nav className="w-full max-w-6xl px-7 py-2.5 rounded-full bg-white/75 backdrop-blur-md shadow-[0_4px_24px_rgba(0,0,0,0.06),0_1px_3px_rgba(0,0,0,0.03)] border border-white/85 flex items-center justify-between gap-4">
              {/* Logo: Nirikshan eye/iris symbol and title */}
              <Link to="/" className="flex items-center gap-2 group">
                <svg
                  className="w-5 h-5 text-[#7B24E7] group-hover:scale-105 transition-transform"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3.2" fill="#7B24E7" stroke="none" />
                </svg>
                <span className="font-extrabold text-[17px] tracking-tight text-stone-900">
                  Nirikshan
                </span>
              </Link>

              {/* Center links */}
              <div className="hidden md:flex items-center gap-7 text-[13px] font-medium text-stone-700">
                <button
                  onClick={() => scrollToSection('how-it-works')}
                  className="hover:text-[#7B24E7] transition-colors cursor-pointer"
                >
                  How it works
                </button>
                <button
                  onClick={() => scrollToSection('edits')}
                  className="hover:text-[#7B24E7] transition-colors cursor-pointer"
                >
                  Edits
                </button>
                <button
                  onClick={() => scrollToSection('cross-check')}
                  className="hover:text-[#7B24E7] transition-colors cursor-pointer"
                >
                  Cross-check
                </button>
                <button
                  onClick={() => scrollToSection('trust-ladder')}
                  className="hover:text-[#7B24E7] transition-colors cursor-pointer"
                >
                  Trust ladder
                </button>
                <button
                  onClick={() => scrollToSection('results')}
                  className="hover:text-[#7B24E7] transition-colors cursor-pointer"
                >
                  Results
                </button>
              </div>

              {/* Right: Purple pill button */}
              <button
                onClick={goToWorkspace}
                className="px-5 py-2 rounded-full bg-[#7B24E7] hover:bg-[#6A1BD6] active:bg-[#5815B6] text-white text-xs sm:text-[13px] font-semibold shadow-[0_2px_12px_rgba(123,36,231,0.35)] hover:shadow-[0_4px_16px_rgba(123,36,231,0.45)] active:scale-[0.98] transition-all shrink-0 flex items-center gap-1.5 cursor-pointer"
              >
                <span>Open workspace</span>
                <span className="text-sm font-normal">→</span>
              </button>
            </nav>
          </header>

          {/* 4. Hero Content: Two Columns, 10-11% from left edge on desktop */}
          <div className="relative z-40 flex-1 flex items-start lg:items-center w-full px-5 sm:px-8 lg:pl-[10.5%] lg:pr-10 pt-2 pb-4 lg:py-4">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,45%)_minmax(0,55%)] gap-6 lg:gap-8 items-start lg:items-center w-full max-w-7xl mx-auto">
              {/* Left column: hero copy crossfades into the verification story. Hands stay on the right. */}
              <div className="relative z-40 min-h-[370px] sm:min-h-[410px] lg:min-h-[520px]">
                <div
                  className="absolute inset-0 flex items-start lg:items-center pt-2 lg:pt-0"
                  style={{
                    opacity: 1 - smoothHeroOut,
                    transform: `translateY(${-smoothHeroOut * 28}px)`,
                    pointerEvents: smoothHeroOut > 0.55 ? 'none' : 'auto',
                    willChange: 'opacity, transform',
                  }}
                  aria-hidden={smoothHeroOut > 0.85}
                >
                  <div className="flex flex-col items-start text-left relative max-w-[540px]">
                    {/* Soft luminous white gradient glow behind the text container */}
                    <div
                      className="absolute -top-14 -left-12 w-[540px] h-[460px] rounded-full pointer-events-none"
                      style={{
                        background:
                          'radial-gradient(ellipse 60% 50% at 25% 45%, rgba(255, 255, 255, 0.85) 0%, rgba(255, 255, 255, 0.45) 45%, transparent 80%)',
                        filter: 'blur(26px)',
                        zIndex: -1,
                      }}
                    />

                    {/* Pill badge above headline */}
                    <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/85 backdrop-blur-md border border-white/80 shadow-[0_2px_8px_rgba(0,0,0,0.04)] text-[#7C3AED] text-xs font-semibold mb-4 sm:mb-5">
                      <span className="grid grid-cols-2 gap-0.5 w-2.5 h-2.5">
                        <span className="w-1 h-1 rounded-[1px] bg-[#7C3AED]" />
                        <span className="w-1 h-1 rounded-[1px] bg-[#7C3AED]" />
                        <span className="w-1 h-1 rounded-[1px] bg-[#7C3AED]" />
                        <span className="w-1 h-1 rounded-[1px] bg-[#7C3AED]" />
                      </span>
                      <span>PS 26261 · AICTE</span>
                    </div>

                    {/* Bold Inter Tight display headline — exactly 3 balanced lines */}
                    <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] xl:text-[60px] 2xl:text-[62px] font-extrabold text-[#0F172A] tracking-[-0.035em] leading-[1.08] pb-1 overflow-visible">
                      Every approval,<br />
                      checked against<br />
                      its evidence.
                    </h1>

                    {/* Complete description visible directly below heading, clear of voxel floor */}
                    <p className="mt-4 sm:mt-5 text-xs sm:text-[13px] md:text-sm text-slate-600 leading-relaxed font-normal max-w-[480px]">
                      Signatures, records and rules, verified at the source.<br className="hidden sm:inline" />
                      Officials decide; Nirikshan shows the proof.
                    </p>

                    {/* Call to Action: Two buttons below header text matching frontend palette */}
                    <div className="mt-6 sm:mt-7 flex flex-wrap items-center gap-3.5">
                      <button
                        type="button"
                        onClick={goToWorkspace}
                        className="px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-[#7B24E7] hover:bg-[#6A1BD6] active:bg-[#5815B6] text-white text-xs sm:text-[13px] font-semibold shadow-[0_4px_18px_rgba(123,36,231,0.35)] hover:shadow-[0_6px_24px_rgba(123,36,231,0.45)] active:scale-[0.98] transition-all flex items-center gap-1.5 group cursor-pointer"
                      >
                        <span>Open the workflow</span>
                        <span className="text-sm group-hover:translate-x-0.5 transition-transform">→</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollToSection('how-it-works')}
                        className="px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-white/80 hover:bg-white active:bg-white text-[#1C1622] border border-[#DDD3E8] hover:border-[#7B24E7]/40 shadow-[0_2px_10px_rgba(123,36,231,0.08)] hover:shadow-[0_4px_14px_rgba(123,36,231,0.14)] active:scale-[0.98] text-xs sm:text-[13px] font-semibold transition-all backdrop-blur-sm cursor-pointer"
                      >
                        How it works
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  className="absolute inset-0 flex items-start lg:items-center pt-2 lg:pt-0"
                  style={{
                    opacity: smoothPanelIn,
                    transform: `translateY(${(1 - smoothPanelIn) * 24}px)`,
                    pointerEvents: smoothPanelIn > 0.45 ? 'auto' : 'none',
                    willChange: 'opacity, transform',
                  }}
                  aria-hidden={smoothPanelIn < 0.2}
                >
                  <VerificationSection
                    stage={stage}
                    mode={verifyMode}
                    onMode={handleSelectMode}
                    activeStep={checksStep}
                    onSelectStep={handleSelectStep}
                  />
                </div>
              </div>

              {/* Right column stays clear so the same hands, pinned to the floor, can frame the certificate */}
              <div className="hidden lg:block" aria-hidden="true" />
            </div>
          </div>

          {/* Blend into the original page only as the story releases */}
          <div
            className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#FAF8F4] to-transparent pointer-events-none z-30"
            style={{ opacity: stage.exitBlend }}
          />
        </div>
      </section>

      {/* 4. Stat Cards Section (Below the Hero) */}
      <section id="results" className="py-14 sm:py-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center mb-10">
          <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            Measurable Regulatory Integrity
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1">
            Field Evidence Reconciled At Scale
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Stat Card 1 */}
          <div className="surface-card bg-white border border-stone-200 rounded-xl p-6 shadow-soft hover:shadow-md transition-shadow flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-purple-50 text-[#7B24E7] flex items-center justify-center mb-4">
                <Users className="w-5 h-5" />
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">
                330 teachers
              </div>
              <p className="mt-2 text-xs text-stone-600 leading-relaxed">
                Cross-verified against EPF & state university rolls; eliminated duplicate ghost
                faculty.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-stone-100">
              <a
                href="https://aishe.gov.in"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7B24E7] hover:text-[#6A1BD6] group"
              >
                Source: aishe.gov.in/faculty-roster
                <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
            </div>
          </div>

          {/* Stat Card 2 */}
          <div className="surface-card bg-white border border-stone-200 rounded-xl p-6 shadow-soft hover:shadow-md transition-shadow flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">
                7 colleges
              </div>
              <p className="mt-2 text-xs text-stone-600 leading-relaxed">
                Flagged across concurrent NOC applications in 3 districts sharing identical
                trustees and shell addresses.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-stone-100">
              <a
                href="https://aicte-india.org"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7B24E7] hover:text-[#6A1BD6] group"
              >
                Source: aicte-india.org/eoa-directory
                <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
            </div>
          </div>

          {/* Stat Card 3 */}
          <div className="surface-card bg-white border border-stone-200 rounded-xl p-6 shadow-soft hover:shadow-md transition-shadow flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">
                9.61 acres
              </div>
              <p className="mt-2 text-xs text-stone-600 leading-relaxed">
                Digital land deed survey geometry reconciled with GIS revenue cadastre parcel
                boundaries.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-stone-100">
              <a
                href="https://maha-bhumi.gov.in"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7B24E7] hover:text-[#6A1BD6] group"
              >
                Source: maha-bhumi.gov.in/cadastre-gis
                <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Interactive Document Viewer with Magnifier Lens & Revision List */}
      <section id="edits" className="py-12 md:py-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#7B24E7]">
              Document Forensics & Revision Tracking
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1">
              Forensic Magnifier & Tamper Detection
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 max-w-xl mt-1">
              Inspect micro-alterations, overwritten glyphs, and post-signature appendages with
              real-time cryptographic verification.
            </p>
          </div>
        </div>

        <DocumentViewerWithMagnifier />
      </section>

      {/* 6. How It Works & Cross-Check Section */}
      <section id="how-it-works" className="py-16 bg-stone-100/60 border-y border-stone-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Architecture & Workflow
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1">
              Three Pillars of Autonomous Scrutiny
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 mt-2">
              Moving from manual stamp-based checking to deterministic, cryptographic verification.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="surface-card bg-white border border-stone-200 rounded-xl p-6 shadow-soft">
              <div className="w-10 h-10 rounded-lg bg-purple-50 text-[#7B24E7] flex items-center justify-center font-bold text-sm mb-4">
                01
              </div>
              <h4 className="font-bold text-stone-900 text-base">
                Glyph & PDF Stream Forensics
              </h4>
              <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                Scans byte offsets for incremental modifications post-signing, detecting font substitutions, layer overlays, and altered carpet areas.
              </p>
            </div>

            <div id="cross-check" className="surface-card bg-white border border-stone-200 rounded-xl p-6 shadow-soft">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-sm mb-4">
                02
              </div>
              <h4 className="font-bold text-stone-900 text-base">
                Cross-Institutional Deduplication
              </h4>
              <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                Hashes biometric and statutory employee records to uncover ghost faculty members shared across multiple sister institutions.
              </p>
            </div>

            <div id="trust-ladder" className="surface-card bg-white border border-stone-200 rounded-xl p-6 shadow-soft">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm mb-4">
                03
              </div>
              <h4 className="font-bold text-stone-900 text-base">
                Cryptographic Trust Ladder (E0–E5)
              </h4>
              <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                Every fact is scored from E0 (unverified claim) to E5 (cryptographically attested PKCS#7 / sovereign Digilocker seal).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mandatory Footer Disclaimer */}
      <footer className="border-t border-[#DCE6F2] bg-[#F4F7FB] py-6 px-4 text-slate-600">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-slate-700 font-medium">Nirikshan Statutory Verification Platform · WRO Pune</span>
          </div>
          <p className="text-center font-medium text-slate-700">
            Decision support only. Findings are preliminary indicators for review.
          </p>
          <div className="flex items-center gap-4 text-[11px] text-slate-600">
            <Link to={isAuthenticated ? '/workspace' : '/login'} className="text-[#7B24E7] font-semibold hover:underline">
              Enter Workspace
            </Link>
            <span>v2.4.0-audit</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
