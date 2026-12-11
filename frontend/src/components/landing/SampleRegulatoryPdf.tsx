import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from 'motion/react';
import {
  ExternalLink,
  FileText,
  Pin,
  ScanLine,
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
  const isUserInspecting = hoveredBoxIndex !== null || pinnedBoxIndex !== null;

  // Subtle 3D paper tilt & cursor sheen (no React re-renders on pointer move)
  const sheetRef = useRef<HTMLDivElement>(null);
  const [sheetHover, setSheetHover] = useState(false);
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const rawGlareX = useMotionValue(50);
  const rawGlareY = useMotionValue(30);

  const rotateX = useSpring(rawTiltX, { stiffness: 220, damping: 24, mass: 0.5 });
  const rotateY = useSpring(rawTiltY, { stiffness: 220, damping: 24, mass: 0.5 });
  const glareX = useSpring(rawGlareX, { stiffness: 180, damping: 26 });
  const glareY = useSpring(rawGlareY, { stiffness: 180, damping: 26 });

  const glareBg = useMotionTemplate`radial-gradient(280px circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.28), transparent 70%)`;

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (reducedMotion || !sheetRef.current) return;
      const rect = sheetRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      rawTiltX.set((0.5 - ny) * 2.6);
      rawTiltY.set((nx - 0.5) * 3.0);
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

  // Subtle curved SVG tether along the right margin linking extracted boxes
  const tetherPath = useMemo(() => {
    if (boxes.length < 2) return '';
    const pts = boxes.map((b) => ({
      rx: Math.min(95, b.x + b.w + 1.5),
      cy: b.y + b.h * 0.5,
    }));
    let d = `M ${pts[0].rx.toFixed(2)} ${pts[0].cy.toFixed(2)}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const ctrlX = Math.min(96, Math.max(prev.rx, curr.rx) + 5);
      const ctrlY = (prev.cy + curr.cy) / 2;
      d += ` Q ${ctrlX.toFixed(2)} ${ctrlY.toFixed(2)} ${curr.rx.toFixed(2)} ${curr.cy.toFixed(2)}`;
    }
    return d;
  }, [boxes]);

  const lensCrop = useMemo(() => {
    if (!focusedBox) return null;
    return {
      cropX: Math.min(96, Math.max(4, focusedBox.x + focusedBox.w / 2)),
      cropY: Math.min(96, Math.max(4, focusedBox.y + focusedBox.h / 2)),
    };
  }, [focusedBox]);

  return (
    <div className="w-full max-w-[500px] mx-auto select-none">
      {/* Crisp File Meta Strip */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md"
            style={{ backgroundColor: tone.surface, color: tone.dark }}
          >
            <FileText className="h-3 w-3" />
          </span>
          <span className="truncate font-mono text-[11px] font-semibold text-[#1c1622]">
            {OFFICIAL_PDF_MANIFEST.fileName}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[10px] text-[#6f6679]">
            <ScanLine className="h-3 w-3" style={{ color: tone.accent }} />
            <span>{pinnedBoxIndex !== null ? 'Pinned' : 'Hover or click field'}</span>
          </span>
          <span className="font-mono text-[11px] font-semibold text-[#6f6679]">
            Page {activePageNum} / {OFFICIAL_PDF_MANIFEST.pageCount}
          </span>
          <a
            href={OFFICIAL_PDF_MANIFEST.pdfUrl}
            target="_blank"
            rel="noreferrer"
            style={{ color: tone.accent }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold hover:opacity-80 transition-opacity"
          >
            <span>Open PDF</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Perspective Wrapper for Tactile 3D Paper Sheet */}
      <div style={{ perspective: 1100 }}>
        <motion.div
          ref={sheetRef}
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
          className="relative rounded-2xl bg-white shadow-[0_20px_50px_rgba(28,22,34,0.09),0_2px_10px_rgba(28,22,34,0.04)] ring-1 ring-[#1c1622]/8 overflow-hidden"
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

              {/* Subtle Margin Tether Line linking extracted boxes */}
              {tetherPath && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                >
                  <motion.path
                    d={tetherPath}
                    fill="none"
                    stroke={tone.accent}
                    strokeWidth="0.28"
                    strokeDasharray="1 1.1"
                    initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
                    animate={{
                      pathLength: 1,
                      opacity: step.id === 4 ? 0.5 : isUserInspecting ? 0.35 : 0.22,
                    }}
                    transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  />
                </svg>
              )}

              {/* Delicate Optical Scan Beam during Step 1 */}
              {step.id === 1 && !reducedMotion && (
                <motion.div
                  aria-hidden="true"
                  initial={{ top: '5%' }}
                  animate={{ top: ['5%', '88%', '5%'] }}
                  transition={{ duration: 5.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute inset-x-0 z-10"
                >
                  <div
                    className="h-5 -mt-5 opacity-15"
                    style={{
                      background: `linear-gradient(to bottom, transparent, ${tone.beam})`,
                    }}
                  />
                  <div
                    className="h-[1.5px] w-full opacity-75"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${tone.accent}, transparent)`,
                    }}
                  />
                </motion.div>
              )}

              {/* Clean Highlighter-Ink Bounding Boxes (mix-blend-multiply keeps PDF text jet black) */}
              {boxes.map((box, idx) => {
                const isHovered = hoveredBoxIndex === idx;
                const isPinned = pinnedBoxIndex === idx;
                const isFocused = focusedIdx === idx;

                return (
                  <motion.button
                    key={`${step.id}-${idx}-${box.pdfCoords}`}
                    type="button"
                    initial={reducedMotion ? false : { opacity: 0 }}
                    animate={{
                      opacity: 1,
                      scale: isHovered ? 1.015 : 1,
                    }}
                    transition={{
                      duration: 0.26,
                      delay: reducedMotion ? 0 : 0.06 + idx * 0.07,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    onMouseEnter={() => onHoverBox(idx)}
                    onMouseLeave={() => onHoverBox(null)}
                    onClick={() => onTogglePinBox(idx)}
                    style={{
                      left: `${box.x}%`,
                      top: `${box.y}%`,
                      width: `${box.w}%`,
                      height: `${box.h}%`,
                      boxShadow: isFocused ? tone.glow : 'none',
                    }}
                    className="group absolute z-20 rounded-[5px] cursor-pointer focus:outline-none text-left"
                    aria-label={`${box.label}: ${box.text}`}
                    aria-pressed={isPinned}
                  >
                    {/* Crisp Highlighter Ink Wipe (multiply blend keeps underlying PDF text razor sharp) */}
                    <motion.span
                      aria-hidden="true"
                      initial={reducedMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: 0.42,
                        delay: reducedMotion ? 0 : 0.1 + idx * 0.09,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{
                        originX: 0,
                        backgroundColor: isFocused ? tone.multiplyFill : tone.multiplyIdle,
                        mixBlendMode: 'multiply',
                      }}
                      className="absolute inset-0 rounded-[5px]"
                    />

                    {/* Crisp Outer Selection Frame */}
                    <span
                      aria-hidden="true"
                      style={{
                        borderColor: isFocused ? tone.accent : `${tone.accent}55`,
                      }}
                      className={`absolute inset-0 rounded-[5px] transition-all duration-200 ${
                        isFocused ? 'border-[1.5px]' : 'border border-dashed'
                      }`}
                    />

                    {/* Subtle Shimmer Glint when Focus Activates */}
                    {isFocused && !reducedMotion && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[5px]"
                      >
                        <motion.span
                          key={`glint-${step.id}-${idx}-${isFocused}`}
                          initial={{ x: '-110%' }}
                          animate={{ x: '220%' }}
                          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                          className="absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/50 to-transparent"
                        />
                      </span>
                    )}

                    {/* Step 2 QR Verification Pulse Ring on Square QR Box */}
                    {step.id === 2 && box.h > 10 && isFocused && !reducedMotion && (
                      <motion.span
                        aria-hidden="true"
                        animate={{ scale: [0.97, 1.045, 0.97], opacity: [0.4, 0.85, 0.4] }}
                        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                        style={{ borderColor: tone.accent }}
                        className="pointer-events-none absolute -inset-1.5 rounded-xl border border-dashed"
                      />
                    )}

                    {/* Clean Margin Index Pill (1, 2, 3) — sits in the left margin, never overlaps PDF rows */}
                    <motion.span
                      animate={{ scale: isFocused ? 1.08 : 0.94 }}
                      transition={{ duration: 0.2 }}
                      style={
                        isFocused
                          ? { backgroundColor: tone.accent, color: '#ffffff', borderColor: tone.accent }
                          : { backgroundColor: '#ffffff', color: tone.dark, borderColor: `${tone.accent}66` }
                      }
                      className="absolute -left-2.5 top-1/2 -translate-y-1/2 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border font-mono text-[9px] font-bold shadow-xs"
                    >
                      {idx + 1}
                    </motion.span>

                    {/* Active Label Pill (only on active/hovered box, tucked cleanly at top-right) */}
                    {isFocused && (
                      <motion.span
                        initial={reducedMotion ? false : { opacity: 0, y: 2 }}
                        animate={{ opacity: 1, y: 0 }}
                        style={{ backgroundColor: tone.accent }}
                        className="pointer-events-none absolute -top-[18px] right-0 inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[8px] font-bold text-white shadow-xs"
                      >
                        {!reducedMotion && (
                          <span className="relative flex h-1.5 w-1.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
                          </span>
                        )}
                        <span>{box.label}</span>
                        {isPinned && <Pin className="h-2 w-2 opacity-90" />}
                      </motion.span>
                    )}
                  </motion.button>
                );
              })}

              {/* Sleek Light-Surface Bottom Inspector Bar (never blocks middle PDF fields) */}
              <AnimatePresence>
                {isUserInspecting && focusedBox && lensCrop && (
                  <motion.div
                    key={`loupe-${step.id}-${focusedIdx}`}
                    initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: 10 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="pointer-events-none absolute inset-x-3 bottom-3 z-30 flex items-center gap-3 rounded-xl border border-[#e7dff0] bg-white/95 p-2.5 shadow-[0_12px_30px_rgba(28,22,34,0.12)] backdrop-blur-md"
                  >
                    {/* Live 2.3x Magnified Strip */}
                    <div className="relative h-12 w-32 shrink-0 overflow-hidden rounded-lg border border-[#e2d9ec] bg-white">
                      <div
                        className="h-full w-full"
                        style={{
                          backgroundImage: `url(${pageEntry.imagePath})`,
                          backgroundRepeat: 'no-repeat',
                          backgroundSize: '235% auto',
                          backgroundPosition: `${lensCrop.cropX}% ${lensCrop.cropY}%`,
                        }}
                      />
                      <span
                        style={{ backgroundColor: tone.accent }}
                        className="absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-mono text-[7.5px] font-bold text-white"
                      >
                        <Sparkles className="h-2 w-2" />
                        2.3× LENS
                      </span>
                    </div>

                    {/* Crisp Validation & Coords Readout */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          style={{ color: tone.dark }}
                          className="truncate font-mono text-[10px] font-bold"
                        >
                          {focusedBox.pdfCoords}
                        </span>
                        {focusedBox.necessity && (
                          <span
                            style={{ backgroundColor: tone.surface, color: tone.dark }}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 font-mono text-[8px] font-semibold uppercase"
                          >
                            <ShieldCheck className="h-2.5 w-2.5" />
                            {focusedBox.necessity}
                          </span>
                        )}
                      </div>
                      {focusedBox.validation && (
                        <p className="mt-1 line-clamp-2 text-[10.5px] leading-snug text-[#4a4252]">
                          {focusedBox.validation}
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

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
  );
};
