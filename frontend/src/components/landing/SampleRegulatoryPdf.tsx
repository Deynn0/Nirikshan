import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ExternalLink, FileText } from 'lucide-react';
import {
  OFFICIAL_PDF_MANIFEST,
  type PdfHighlightBox,
  type WorkflowStepContent,
} from './howItWorksData';

interface SampleRegulatoryPdfProps {
  step: WorkflowStepContent;
  hoveredBoxIndex: number | null;
  onHoverBox: (index: number | null) => void;
  reducedMotion: boolean;
}

const TONE_MAP: Record<
  WorkflowStepContent['highlightColor'],
  { border: string; bg: string; glow: string; tagBg: string }
> = {
  violet: {
    border: '#7428ea',
    bg: 'rgba(116, 40, 234, 0.14)',
    glow: '0 0 0 3px rgba(116, 40, 234, 0.22), 0 8px 20px rgba(116, 40, 234, 0.18)',
    tagBg: '#7428ea',
  },
  emerald: {
    border: '#12723a',
    bg: 'rgba(31, 160, 85, 0.14)',
    glow: '0 0 0 3px rgba(31, 160, 85, 0.22), 0 8px 20px rgba(31, 160, 85, 0.18)',
    tagBg: '#12723a',
  },
  rose: {
    border: '#e5484d',
    bg: 'rgba(229, 72, 77, 0.14)',
    glow: '0 0 0 3px rgba(229, 72, 77, 0.22), 0 8px 20px rgba(229, 72, 77, 0.18)',
    tagBg: '#b4232a',
  },
  indigo: {
    border: '#4f46e5',
    bg: 'rgba(79, 70, 229, 0.14)',
    glow: '0 0 0 3px rgba(79, 70, 229, 0.22), 0 8px 20px rgba(79, 70, 229, 0.18)',
    tagBg: '#4338ca',
  },
  blue: {
    border: '#2b4fc2',
    bg: 'rgba(43, 79, 194, 0.14)',
    glow: '0 0 0 3px rgba(43, 79, 194, 0.22), 0 8px 20px rgba(43, 79, 194, 0.18)',
    tagBg: '#2b4fc2',
  },
  amber: {
    border: '#d9a106',
    bg: 'rgba(217, 161, 6, 0.16)',
    glow: '0 0 0 3px rgba(217, 161, 6, 0.22), 0 8px 20px rgba(217, 161, 6, 0.18)',
    tagBg: '#8a5a00',
  },
};

export const SampleRegulatoryPdf: React.FC<SampleRegulatoryPdfProps> = ({
  step,
  hoveredBoxIndex,
  onHoverBox,
  reducedMotion,
}) => {
  const stepData = OFFICIAL_PDF_MANIFEST.stepHighlights[String(step.id)];
  const activePageNum = stepData?.page ?? 1;
  const pageEntry =
    OFFICIAL_PDF_MANIFEST.pages.find((p) => p.page === activePageNum) ??
    OFFICIAL_PDF_MANIFEST.pages[0];
  const boxes: PdfHighlightBox[] = stepData?.fields ?? [];
  const tone = TONE_MAP[step.highlightColor];

  return (
    <div className="w-full max-w-[500px] mx-auto select-none">
      {/* Subtle File Meta Strip (borderless, crisp typography) */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="h-3.5 w-3.5 shrink-0 text-[#5d1fc2]" />
          <span className="truncate font-mono text-[11px] font-semibold text-[#1c1622]">
            {OFFICIAL_PDF_MANIFEST.fileName}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] font-semibold text-[#6f6679]">
            Page {activePageNum} / {OFFICIAL_PDF_MANIFEST.pageCount}
          </span>
          <a
            href={OFFICIAL_PDF_MANIFEST.pdfUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7428ea] hover:text-[#5d1fc2] transition-colors"
          >
            <span>Open PDF</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Actual Rendered PDF Page + Synchronized Bounding Box Highlights */}
      <div className="relative rounded-xl bg-white shadow-[0_22px_55px_rgba(28,22,34,0.14),0_4px_14px_rgba(28,22,34,0.06)] ring-1 ring-[#1c1622]/8 overflow-hidden aspect-[1489/2105]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activePageNum}
            initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -16, scale: 0.985 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="relative h-full w-full"
          >
            <img
              src={pageEntry.imagePath}
              alt={`Official AICTE Regulatory Dossier Page ${activePageNum}`}
              className="h-full w-full object-contain bg-white"
              loading="eager"
            />

            {/* Animated Sweep Line during Step 1 Ingestion */}
            {step.id === 1 && !reducedMotion && (
              <motion.div
                aria-hidden="true"
                initial={{ top: '6%' }}
                animate={{ top: ['6%', '92%', '6%'] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-gradient-to-r from-transparent via-[#7428ea] to-transparent shadow-[0_0_12px_rgba(116,40,234,0.6)]"
              />
            )}

            {/* Real Extracted Bounding Boxes from pdfplumber */}
            {boxes.map((box, idx) => {
              const isHovered = hoveredBoxIndex === idx;
              return (
                <motion.div
                  key={`${step.id}-${idx}-${box.pdfCoords}`}
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.94 }}
                  animate={{
                    opacity: 1,
                    scale: isHovered ? 1.02 : 1,
                  }}
                  transition={{
                    duration: 0.35,
                    delay: reducedMotion ? 0 : 0.12 + idx * 0.09,
                    ease: 'easeOut',
                  }}
                  onMouseEnter={() => onHoverBox(idx)}
                  onMouseLeave={() => onHoverBox(null)}
                  style={{
                    left: `${box.x}%`,
                    top: `${box.y}%`,
                    width: `${box.w}%`,
                    height: `${box.h}%`,
                    borderColor: tone.border,
                    backgroundColor: tone.bg,
                    boxShadow: isHovered ? tone.glow : `0 0 0 1px ${tone.border}40`,
                  }}
                  className="absolute z-20 rounded-[4px] border-2 transition-shadow duration-200 cursor-pointer"
                  aria-label={`${box.label}: ${box.text}`}
                >
                  <span
                    style={{ backgroundColor: tone.tagBg }}
                    className={`absolute -top-4 left-0 whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[8px] font-bold text-white shadow-xs transition-opacity duration-200 ${
                      isHovered || idx === 0 ? 'opacity-100' : 'opacity-85'
                    }`}
                  >
                    {box.label}
                  </span>
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
