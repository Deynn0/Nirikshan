import React, {
  Suspense,
  lazy,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useReducedMotion } from "motion/react";
import { landingVars } from "../../landing/palette";
import { FallbackGround, FallbackHands, GlBoundary, drawFallbackHands } from "./Fallback";
import {
  CertificateCard,
  HeroCopy,
  StaticReducedStory,
  StoryCaption,
} from "./StoryParts";
import { Engine, type Beats, type Layout } from "./engine";

const GroundScene = lazy(() => import("./GroundScene"));

function hasWebGLSupport(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

interface HeroStoryProps {
  header?: React.ReactNode;
  onOpenWorkflow: () => void;
  onHowItWorks: () => void;
}

function usePrefersReducedMotion(): boolean {
  const fmReduced = !!useReducedMotion();
  const [mediaReduced, setMediaReduced] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setMediaReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setMediaReduced(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  return fmReduced || mediaReduced;
}

export const HeroStory: React.FC<HeroStoryProps> = ({
  header,
  onOpenWorkflow,
  onHowItWorks,
}) => {
  const reduced = usePrefersReducedMotion();

  const [beats, setBeats] = useState<Beats>({
    step: 1,
    checked: 0,
    confirmed: false,
    flagged: false,
    palm: false,
  });

  const engineRef = useRef<Engine | null>(null);
  if (!engineRef.current) {
    const w = typeof window !== "undefined" ? window.innerWidth : 1440;
    const h = typeof window !== "undefined" ? window.innerHeight : 900;
    engineRef.current = new Engine(w, h);
  }
  const engine = engineRef.current;

  const [layout, setLayout] = useState<Layout>(() => engine.layout);
  const [webglReady, setWebglReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(() => !hasWebGLSupport());

  const advanceRef = useRef<((t: number) => void) | null>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const cardClipRef = useRef<HTMLDivElement>(null);
  const card1Ref = useRef<HTMLDivElement>(null);
  const card2Ref = useRef<HTMLDivElement>(null);
  const scan1Ref = useRef<HTMLDivElement>(null);
  const scan2Ref = useRef<HTMLDivElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    engine.setOnBeatsChange(setBeats);
    return () => engine.setOnBeatsChange(undefined);
  }, [engine]);

  useEffect(() => {
    engine.setReduced(reduced);
  }, [engine, reduced]);

  // Attach DOM refs for zero-rerender 60fps updates
  useLayoutEffect(() => {
    engine.refs = {
      section: sectionRef.current,
      copy: copyRef.current,
      caption: captionRef.current,
      cardClip: cardClipRef.current,
      card1: card1Ref.current,
      card2: card2Ref.current,
      scan1: scan1Ref.current,
      scan2: scan2Ref.current,
      fade: fadeRef.current,
    };
  });

  // Measure viewport & card aspect ratio
  useLayoutEffect(() => {
    const measure = () => {
      const w = window.innerWidth || 1440;
      const h = stageRef.current?.clientHeight || window.innerHeight || 900;
      let ratio = engine.cardRatio;
      const r1 = card1Ref.current?.getBoundingClientRect();
      const r2 = card2Ref.current?.getBoundingClientRect();
      if (r1 && r1.width > 80 && r1.height > 80) {
        ratio = r1.height / r1.width;
      }
      if (r2 && r2.width > 80 && r2.height > 80) {
        ratio = Math.max(ratio, r2.height / r2.width);
      }
      engine.resize(w, h, ratio);
      setLayout(engine.layout);
      if (reduced) {
        engine.step(1 / 60, performance.now());
        if (advanceRef.current && webglReady && !webglFailed) {
          advanceRef.current(performance.now());
        } else if (fallbackCanvasRef.current) {
          drawFallbackHands(fallbackCanvasRef.current, engine);
        }
      }
    };

    measure();
    window.addEventListener("resize", measure);
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure);
      if (card1Ref.current) ro.observe(card1Ref.current);
      if (card2Ref.current) ro.observe(card2Ref.current);
    }
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [engine, reduced, webglReady, webglFailed]);

  // 6000ms WebGL initialization timeout
  useEffect(() => {
    if (webglReady || webglFailed) return;
    const id = window.setTimeout(() => {
      setWebglFailed(true);
    }, 6000);
    return () => window.clearTimeout(id);
  }, [webglReady, webglFailed]);

  // Pointer, touch tap, and keyboard focus gaze tracking
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch") {
        engine.setPointer(e.clientX, e.clientY, false);
      }
    };
    const onPointerLeave = () => engine.clearPointer();
    const onPointerDown = (e: PointerEvent) => {
      engine.handleTap(e.clientX, e.clientY);
    };
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && typeof target.getBoundingClientRect === "function") {
        engine.setFocusTarget(target.getBoundingClientRect());
      }
    };
    const onFocusOut = () => engine.setFocusTarget(null);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("focusin", onFocusIn);
    window.addEventListener("focusout", onFocusOut);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("focusout", onFocusOut);
    };
  }, [engine]);

  // Single rAF loop paused when off-screen or tab hidden; single still frame on reduced motion
  useEffect(() => {
    let rafId = 0;
    let inView = true;
    let tabVisible = typeof document === "undefined" || document.visibilityState === "visible";
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      engine.step(dt, now);

      if (webglReady && !webglFailed && advanceRef.current) {
        advanceRef.current(now);
      } else if (fallbackCanvasRef.current) {
        drawFallbackHands(fallbackCanvasRef.current, engine);
      }
    };

    if (reduced) {
      renderFrame(performance.now());
      return;
    }

    const loop = (now: number) => {
      if (!inView || !tabVisible) {
        rafId = 0;
        return;
      }
      renderFrame(now);
      rafId = requestAnimationFrame(loop);
    };

    const start = () => {
      if (!rafId && inView && tabVisible) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    };

    const stop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibility = () => {
      tabVisible = document.visibilityState === "visible";
      if (tabVisible) start();
      else stop();
    };

    let io: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== "undefined" && sectionRef.current) {
      io = new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
          if (inView) start();
          else stop();
        },
        { threshold: 0.01 },
      );
      io.observe(sectionRef.current);
    }

    document.addEventListener("visibilitychange", onVisibility);
    start();

    return () => {
      stop();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [engine, reduced, webglReady, webglFailed]);

  const showFallback = webglFailed || !webglReady;

  return (
    <div style={landingVars}>
      <section
        ref={sectionRef}
        className="relative w-full"
        style={{ height: reduced ? "100svh" : `${layout.sectionHeight}px` }}
      >
        <div
          ref={stageRef}
          className="sticky top-0 h-svh w-full overflow-hidden select-none"
        >
          {/* Fallback sky + CSS perspective grid (visible while loading or when WebGL fails/unavailable) */}
          {showFallback && <FallbackGround layout={layout} />}
          {webglFailed && <FallbackHands engine={engine} canvasRef={fallbackCanvasRef} />}

          {/* WebGL 3D Voxel Land + Hands + Analytical Eyes */}
          {!webglFailed && (
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-500"
              style={{ opacity: webglReady ? 1 : 0 }}
            >
              <GlBoundary
                fallback={<FallbackGround layout={layout} />}
                onFail={() => setWebglFailed(true)}
              >
                <Suspense fallback={null}>
                  <GroundScene
                    engine={engine}
                    onAdvanceReady={(adv) => {
                      advanceRef.current = adv;
                      if (reduced) {
                        engine.step(1 / 60, performance.now());
                        adv(performance.now());
                      }
                    }}
                    onReady={() => setWebglReady(true)}
                    onFail={() => setWebglFailed(true)}
                  />
                </Suspense>
              </GlBoundary>
            </div>
          )}

          {/* Navbar slot */}
          {header && <div className="relative z-50">{header}</div>}

          {/* Hero Copy (fades out at u = 0.04..0.24) */}
          <div
            ref={copyRef}
            className="absolute z-30"
            style={
              layout.wide
                ? {
                    left: `${layout.left}px`,
                    top: "50%",
                    marginTop: `-${Math.round(layout.h * 0.17)}px`,
                    width: `${layout.copyW}px`,
                  }
                : {
                    left: `${layout.left}px`,
                    right: `${layout.left}px`,
                    top: "82px",
                  }
            }
          >
            <HeroCopy
              layout={layout}
              onOpenWorkflow={onOpenWorkflow}
              onHowItWorks={onHowItWorks}
            />
          </div>

          {/* Story Caption (fades in at u = 0.28..0.46, out at 3.44..3.62) */}
          {!reduced && (
            <div
              ref={captionRef}
              className="pointer-events-none absolute z-30 opacity-0"
              style={
                layout.wide
                  ? {
                      left: `${layout.left}px`,
                      top: "50%",
                      marginTop: `-${Math.round(layout.h * 0.2)}px`,
                      width: `${Math.min(500, layout.copyW)}px`,
                    }
                  : {
                      left: `${layout.left}px`,
                      right: `${layout.left}px`,
                      top: "74px",
                    }
              }
            >
              <StoryCaption beats={beats} compact={!layout.wide} />
            </div>
          )}

          {/* Certificate Slot Portal (clipped cleanly at Hole 2 clipY) */}
          {!reduced && (
            <div
              ref={cardClipRef}
              className="pointer-events-none absolute inset-0 z-20"
              style={{
                clipPath: `inset(0px 0px ${Math.max(0, layout.h - layout.clipY).toFixed(1)}px 0px)`,
              }}
            >
              <div
                ref={card1Ref}
                data-testid="certificate-1-wrapper"
                className="absolute top-0 left-0 opacity-0"
                style={{ width: `${layout.card.w}px` }}
              >
                <CertificateCard variant={1} beats={beats} scanRef={scan1Ref} />
              </div>

              <div
                ref={card2Ref}
                data-testid="certificate-2-wrapper"
                className="absolute top-0 left-0 opacity-0"
                style={{ width: `${layout.card.w}px` }}
              >
                <CertificateCard variant={2} beats={beats} scanRef={scan2Ref} />
              </div>
            </div>
          )}

          {/* Bottom gradient fade into page canvas (u = 3.90..4.24) */}
          <div
            ref={fadeRef}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-40 h-56 opacity-0"
            style={{
              background: "linear-gradient(180deg, transparent 30%, var(--lp-canvas) 90%)",
            }}
            aria-hidden="true"
          />
        </div>
      </section>

      {/* Static side-by-side story when prefers-reduced-motion is active */}
      {reduced && <StaticReducedStory />}
    </div>
  );
};
