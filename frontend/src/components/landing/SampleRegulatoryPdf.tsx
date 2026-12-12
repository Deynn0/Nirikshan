import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from 'motion/react';
import {
  Pin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  OFFICIAL_PDF_MANIFEST,
  STEP_TONES,
  type PdfHighlightBox,
  type WorkflowStepContent,
} from './howItWorksData';

interface SampleRegulatoryPdfProps {
  step: WorkflowStepContent;
  activeBoxIndex: number | null;
  pinnedBoxIndex: number | null;
  hoveredBoxIndex: number | null;
  onHoverBox: (index: number | null) => void;
  onTogglePinBox: (index: number) => void;
  reducedMotion: boolean;
}

interface ConnectorCoord {
  cardY: number; // 0-100 percentage within bridge SVG
  pdfY: number;  // 0-100 percentage within bridge SVG
}

export const SampleRegulatoryPdf: React.FC<SampleRegulatoryPdfProps> = ({
  step,
  activeBoxIndex,
  pinnedBoxIndex,
  hoveredBoxIndex,
  onHoverBox,
  onTogglePinBox,
  reducedMotion,
}) => {
  const stepData = OFFICIAL_PDF_MANIFEST.stepHighlights[String(step.id)];
  const activePageNum = stepData?.page ?? 1;
  const pageEntry =
    OFFICIAL_PDF_MANIFEST.pages.find((p) => p.page === activePageNum) ??
    OFFICIAL_PDF_MANIFEST.pages[0];
  const boxes: PdfHighlightBox[] = stepData?.fields ?? [];
  const tone = STEP_TONES[step.highlightColor];

  const focusedIdx = activeBoxIndex !== null && boxes[activeBoxIndex] ? activeBoxIndex : 0;
  const focusedBox = boxes[focusedIdx] ?? null;

  // Refs for measuring exact connector geometry between left pulled-out cards & PDF rows
  const stageRef = useRef<HTMLDivElement>(null);
  const pdfBoxRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [connectors, setConnectors] = useState<ConnectorCoord[]>([]);

  const measureConnectors = useCallback(() => {
    const stageEl = stageRef.current;
    const pdfEl = pdfBoxRef.current;
    if (!stageEl || !pdfEl || boxes.length === 0) return;

    const stageRect = stageEl.getBoundingClientRect();
    const pdfRect = pdfEl.getBoundingClientRect();
    if (!stageRect.height || !pdfRect.height) {
      // Fallback before layout (e.g. jsdom / SSR)
      setConnectors(
        boxes.map((b, idx) => ({
          cardY: ((idx + 0.5) / boxes.length) * 100,
          pdfY: b.y + b.h * 0.5,
        })),
      );
      return;
    }

    const next = boxes.map((box, idx) => {
      const cardEl = cardRefs.current[idx];
      const pdfTargetPx =
        pdfRect.top - stageRect.top + ((box.y + box.h * 0.5) / 100) * pdfRect.height;
      const pdfY = Math.min(96, Math.max(4, (pdfTargetPx / stageRect.height) * 100));

      let cardY = ((idx + 0.5) / boxes.length) * 100;
      if (cardEl) {
        const cardRect = cardEl.getBoundingClientRect();
        if (cardRect.height > 0) {
          const cardCenterPx = cardRect.top - stageRect.top + cardRect.height / 2;
          cardY = Math.min(96, Math.max(4, (cardCenterPx / stageRect.height) * 100));
        }
      }
      return { cardY, pdfY };
    });

    setConnectors(next);
  }, [boxes]);

  useLayoutEffect(() => {
    measureConnectors();
  }, [measureConnectors, activePageNum, focusedIdx, hoveredBoxIndex, pinnedBoxIndex]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => measureConnectors();
    window.addEventListener('resize', onResize);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && stageRef.current) {
      ro = new ResizeObserver(() => measureConnectors());
      ro.observe(stageRef.current);
    }
    return () => {
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [measureConnectors]);

  // Subtle 3D paper tilt & cursor sheen on the clean PDF sheet
  const [sheetHover, setSheetHover] = useState(false);
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const rawGlareX = useMotionValue(50);
  const rawGlareY = useMotionValue(30);

  const rotateX = useSpring(rawTiltX, { stiffness: 220, damping: 24, mass: 0.5 });
  const rotateY = useSpring(rawTiltY, { stiffness: 220, damping: 24, mass: 0.5 });
  const glareX = useSpring(rawGlareX, { stiffness: 180, damping: 26 });
  const glareY = useSpring(rawGlareY, { stiffness: 180, damping: 26 });
  const glareBg = useMotionTemplate`radial-gradient(280px circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.32), transparent 70%)`;

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (reducedMotion || !pdfBoxRef.current) return;
      const rect = pdfBoxRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      rawTiltX.set((0.5 - ny) * 2.8);
      rawTiltY.set((nx - 0.5) * 3.2);
      rawGlareX.set(nx * 100);
      rawGlareY.set(ny * 100);
    },
    [rawGlareX, rawGlareY, rawTiltX, rawTiltY, reducedMotion],
  );

  const handlePointerLeave = useCallback(() => {
    setSheetHover(false);
    rawTiltX.set(0);
    rawTiltY.set(0);
  }, [rawTiltX, rawTiltY]);

  const fallbackConnectors = useMemo<ConnectorCoord[]>(
    () =>
      boxes.map((b, idx) => ({
        cardY: ((idx + 0.5) / Math.max(1, boxes.length)) * 100,
        pdfY: b.y + b.h * 0.5,
      })),
    [boxes],
  );

  const activeConnectors = connectors.length === boxes.length ? connectors : fallbackConnectors;

  return (
    <div className="w-full mx-auto select-none">
      {/* Stage: [Left Pulled-Out Highlights] + [Curved SVG Tether Bridge] + [Clean Unobstructed PDF] */}
      <div
        ref={stageRef}
        className="relative flex flex-col-reverse sm:flex-row sm:items-center gap-3 sm:gap-0"
      >
        {/* LEFT RAIL: Highlighted Parts Dynamically Pulled Out From the PDF */}
        <div className="relative z-20 flex w-full sm:w-[240px] md:w-[265px] lg:w-[285px] shrink-0 flex-col justify-center gap-3.5">
          <AnimatePresence mode="wait">
            <motion.div
              key={`rail-${step.id}`}
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-3.5"
            >
              {boxes.map((box, idx) => {
                const isHovered = hoveredBoxIndex === idx;
                const isPinned = pinnedBoxIndex === idx;
                const isFocused = focusedIdx === idx;
                const showZoom = isHovered || isPinned;
                const isQrField = box.w > 12 && box.h > 12 && /qr/i.test(box.label);
                const cropX = Math.min(96, Math.max(4, box.x + box.w / 2));
                const cropY = Math.min(96, Math.max(4, box.y + box.h / 2));
                const qrPad = 1.1;
                const qrCropX = Math.max(0, box.x - qrPad);
                const qrCropY = Math.max(0, box.y - qrPad);
                const qrCropW = box.w + qrPad * 2;
                const qrCropH = box.h + qrPad * 2;
                const decodedEndpoint = box.text.match(/\(([^)]+)\)/)?.[1] ?? box.text;

                return (
                  <motion.button
                    key={`${step.id}-${idx}-${box.pdfCoords}`}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    type="button"
                    initial={reducedMotion ? false : { opacity: 0, x: 34, scale: 0.92 }}
                    animate={{
                      opacity: isFocused ? 1 : 0.88,
                      x: isFocused ? -4 : 0,
                      scale: isFocused ? 1.015 : 1,
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 290,
                      damping: 24,
                      delay: reducedMotion ? 0 : 0.08 + idx * 0.09,
                    }}
                    onMouseEnter={() => onHoverBox(idx)}
                    onMouseLeave={() => onHoverBox(null)}
                    onClick={() => onTogglePinBox(idx)}
                    style={{
                      borderColor: isFocused ? tone.accent : '#e2e8f0',
                      boxShadow: isFocused
                        ? `0 0 0 2px ${tone.ring}, 0 14px 32px rgba(28, 22, 34, 0.09)`
                        : '0 6px 18px rgba(28, 22, 34, 0.04)',
                    }}
                    className="group relative w-full rounded-2xl border bg-white/95 backdrop-blur-sm p-3.5 text-left cursor-pointer focus:outline-none transition-[border-color,box-shadow] duration-200"
                    aria-label={`${box.label}: ${box.text}`}
                    aria-pressed={isPinned}
                  >
                    {/* Header Row: Index Pill + Label + Pin */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <span
                          style={
                            isFocused
                              ? { backgroundColor: tone.accent, color: '#ffffff' }
                              : { backgroundColor: tone.surface, color: tone.dark }
                          }
                          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold transition-colors"
                        >
                          {idx + 1}
                        </span>
                        <span
                          style={{ color: isFocused ? tone.dark : '#475569' }}
                          className="truncate font-mono text-[11px] font-bold uppercase tracking-wider"
                        >
                          {box.label}
                        </span>
                      </span>

                      {isPinned ? (
                        <span
                          style={{ backgroundColor: tone.surface, color: tone.dark }}
                          className="inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[8px] font-bold"
                        >
                          <Pin className="h-2 w-2" />
                          PINNED
                        </span>
                      ) : (
                        isFocused &&
                        !reducedMotion && (
                          <span className="relative flex h-1.5 w-1.5 shrink-0">
                            <span
                              style={{ backgroundColor: tone.accent }}
                              className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
                            />
                            <span
                              style={{ backgroundColor: tone.accent }}
                              className="relative inline-flex h-1.5 w-1.5 rounded-full"
                            />
                          </span>
                        )
                      )}
                    </div>

                    {/* Extracted Content: Actual Cropped QR Visual for QR fields, Text for text fields */}
                    {isQrField ? (
                      <div className="mt-2.5 flex items-center gap-3">
                        <div
                          style={{ borderColor: `${tone.accent}44` }}
                          className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border bg-white shadow-xs"
                        >
                          <img
                            src={pageEntry.imagePath}
                            alt="Extracted Verification QR Code"
                            style={{
                              width: `${(100 / qrCropW) * 100}%`,
                              maxWidth: 'none',
                              position: 'absolute',
                              left: `${-(qrCropX / qrCropW) * 100}%`,
                              top: `${-(qrCropY / qrCropH) * 100}%`,
                            }}
                          />
                          {!reducedMotion && (
                            <motion.span
                              aria-hidden="true"
                              animate={{ top: ['8%', '88%', '8%'] }}
                              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                              style={{ backgroundColor: tone.accent }}
                              className="pointer-events-none absolute inset-x-0 h-[1.5px] opacity-80"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <span
                            style={{ backgroundColor: tone.surface, color: tone.dark }}
                            className="inline-block rounded px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wide"
                          >
                            Extracted QR
                          </span>
                          <p className="truncate font-mono text-[10.5px] font-medium text-[#334155]">
                            {decodedEndpoint}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-[12.5px] font-semibold leading-snug text-[#1c1622] line-clamp-2">
                        {box.text}
                      </p>
                    )}

                    {/* Expandable Live 2.3x Cropped PDF Slice + Check on Hover/Pin */}
                    <AnimatePresence initial={false}>
                      {showZoom && (
                        <motion.div
                          initial={reducedMotion ? false : { opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
                          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="mt-2.5 pt-2.5 border-t border-[#efe9f5] space-y-2">
                            {!isQrField && (
                              <div className="relative h-12 w-full overflow-hidden rounded-lg border border-[#e3daec] bg-white">
                                <div
                                  className="h-full w-full"
                                  style={{
                                    backgroundImage: `url(${pageEntry.imagePath})`,
                                    backgroundRepeat: 'no-repeat',
                                    backgroundSize: '235% auto',
                                    backgroundPosition: `${cropX}% ${cropY}%`,
                                  }}
                                />
                                <span
                                  style={{ backgroundColor: tone.accent }}
                                  className="absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[8px] font-bold text-white"
                                >
                                  <Sparkles className="h-2.5 w-2.5" />
                                  2.3× LENS
                                </span>
                              </div>
                            )}

                            {box.validation && (
                              <p className="text-[11px] leading-snug text-[#475569]">
                                <span
                                  style={{ color: tone.dark }}
                                  className="inline-flex items-center gap-1 font-semibold mr-1"
                                >
                                  <ShieldCheck className="h-3 w-3" />
                                  Check:
                                </span>
                                {box.validation}
                              </p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Right-edge connection terminal dot */}
                    <span
                      aria-hidden="true"
                      style={{
                        backgroundColor: isFocused ? tone.accent : '#ffffff',
                        borderColor: tone.accent,
                      }}
                      className="hidden sm:block absolute -right-[5px] top-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full border-[1.5px] transition-colors"
                    />
                  </motion.button>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* CURVED SVG TETHER BRIDGE: Connects each pulled-out card cleanly to its exact PDF row */}
        <div
          aria-hidden="true"
          className="hidden sm:block relative z-10 w-10 md:w-12 self-stretch shrink-0 pointer-events-none"
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
          >
            {activeConnectors.map((c, idx) => {
              const isFocused = focusedIdx === idx;
              const d = `M 0 ${c.cardY.toFixed(2)} C 52 ${c.cardY.toFixed(2)}, 48 ${c.pdfY.toFixed(2)}, 100 ${c.pdfY.toFixed(2)}`;
              return (
                <g key={`tether-${step.id}-${idx}`}>
                  <motion.path
                    d={d}
                    fill="none"
                    stroke={tone.accent}
                    strokeWidth={isFocused ? 2 : 1.1}
                    vectorEffect="non-scaling-stroke"
                    strokeDasharray={isFocused ? undefined : '3 3'}
                    initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
                    animate={{
                      pathLength: 1,
                      opacity: isFocused ? 0.9 : 0.28,
                    }}
                    transition={{
                      pathLength: { duration: 0.45, delay: reducedMotion ? 0 : 0.1 + idx * 0.08 },
                      opacity: { duration: 0.2 },
                    }}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* CLEAN PDF DOCUMENT STAGE: Zero highlight boxes over the PDF text */}
        <div className="relative flex-1 min-w-0" style={{ perspective: 1100 }}>
          {/* Subtle Multi-Page Dossier Paper Stack Behind Main Sheet */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 translate-x-1.5 translate-y-1.5 rotate-[1.1deg] rounded-2xl bg-[#f3ecfa] ring-1 ring-[#1c1622]/5"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-1 translate-y-1 -rotate-[0.8deg] rounded-2xl bg-[#f9f5fd] ring-1 ring-[#1c1622]/5"
          />

          <motion.div
            ref={pdfBoxRef}
            onPointerEnter={() => setSheetHover(true)}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            style={
              reducedMotion
                ? { aspectRatio: `${pageEntry.widthPx} / ${pageEntry.heightPx}` }
                : {
                    aspectRatio: `${pageEntry.widthPx} / ${pageEntry.heightPx}`,
                    rotateX,
                    rotateY,
                    transformStyle: 'preserve-3d',
                  }
            }
            className="relative z-10 rounded-2xl bg-white shadow-[0_22px_55px_rgba(28,22,34,0.11),0_2px_10px_rgba(28,22,34,0.05)] ring-1 ring-[#1c1622]/10 overflow-hidden"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activePageNum}
                initial={reducedMotion ? false : { opacity: 0, y: 14, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: -12, scale: 0.99 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="relative h-full w-full"
              >
                <img
                  src={pageEntry.imagePath}
                  alt={`Official AICTE Regulatory Dossier Page ${activePageNum}`}
                  className="h-full w-full object-contain bg-white"
                  loading="eager"
                />

                {/* Cleanly mask the printed page-number & standard footer strip at the bottom of the PDF */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[9%] bg-white"
                />

                {/* Subtle Optical Scan Sweep on Step 1 */}
                {step.id === 1 && !reducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ top: '4%' }}
                    animate={{ top: ['4%', '90%', '4%'] }}
                    transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute inset-x-0 z-10"
                  >
                    <div
                      className="h-6 -mt-6 opacity-15"
                      style={{
                        background: `linear-gradient(to bottom, transparent, ${tone.beam})`,
                      }}
                    />
                    <div
                      className="h-[1.5px] w-full opacity-70"
                      style={{
                        background: `linear-gradient(90deg, transparent, ${tone.accent}, transparent)`,
                      }}
                    />
                  </motion.div>
                )}

                {/* Left-Edge Origin Dots Only (sits right on the margin border, never over PDF text) */}
                {boxes.map((box, idx) => {
                  const isFocused = focusedIdx === idx;
                  const cy = box.y + box.h * 0.5;
                  return (
                    <motion.span
                      key={`origin-${step.id}-${idx}`}
                      aria-hidden="true"
                      animate={{
                        scale: isFocused ? 1.25 : 0.85,
                        opacity: isFocused ? 1 : 0.45,
                      }}
                      transition={{ duration: 0.2 }}
                      style={{
                        top: `${cy}%`,
                        backgroundColor: isFocused ? tone.accent : '#ffffff',
                        borderColor: tone.accent,
                        boxShadow: isFocused ? `0 0 0 4px ${tone.ring}` : 'none',
                      }}
                      className="pointer-events-none absolute left-1 z-20 -translate-y-1/2 h-2.5 w-2.5 rounded-full border-[1.5px]"
                    />
                  );
                })}

                {/* Gliding Left-Margin Accent Laser Tick matching Active Row */}
                {focusedBox && (
                  <motion.span
                    aria-hidden="true"
                    initial={false}
                    animate={{
                      top: `${focusedBox.y}%`,
                      height: `${Math.max(3.5, focusedBox.h)}%`,
                    }}
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 280, damping: 28 }
                    }
                    style={{ backgroundColor: tone.accent }}
                    className="pointer-events-none absolute left-0 z-20 w-[3px] rounded-r-full opacity-90"
                  />
                )}

                {/* Subtle Specular Cursor Glare */}
                {!reducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-300"
                    style={{
                      background: glareBg,
                      opacity: sheetHover ? 1 : 0,
                    }}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </div>
  );
};
