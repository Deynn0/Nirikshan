import React from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  FileCheck2,
  GitFork,
  Layers,
  QrCode,
  ScanText,
  ShieldCheck,
} from 'lucide-react';
import type { StepTone, WorkflowStepId } from './howItWorksData';

interface StepMotionGraphicProps {
  stepId: WorkflowStepId;
  tone: StepTone;
  reducedMotion: boolean;
}

export const StepMotionGraphic: React.FC<StepMotionGraphicProps> = ({
  stepId,
  tone,
  reducedMotion,
}) => {
  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        borderColor: '#ebe4f0',
      }}
      className="relative overflow-hidden rounded-2xl border p-5 shadow-[0_10px_28px_rgba(28,22,34,0.04)]"
    >
      {/* Subtle Top Accent Shimmer */}
      <motion.div
        aria-hidden="true"
        initial={reducedMotion ? false : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        style={{ originX: 0, backgroundColor: tone.accent }}
        className="absolute inset-x-0 top-0 h-[2.5px] opacity-85"
      />

      {stepId === 1 && (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              style={{ backgroundColor: tone.surface, color: tone.dark }}
              className="flex h-12 w-12 items-center justify-center rounded-xl"
            >
              <ScanText className="h-5 w-5" />
            </div>
            <div className="space-y-2">
              {[76, 56, 88].map((w, i) => (
                <div key={w} className="h-2 w-32 sm:w-40 overflow-hidden rounded-full bg-[#f1ecf7]">
                  <motion.div
                    initial={reducedMotion ? { width: `${w}%` } : { width: '0%' }}
                    animate={{ width: `${w}%` }}
                    transition={{
                      duration: 0.7,
                      delay: reducedMotion ? 0 : 0.1 + i * 0.12,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{ backgroundColor: tone.accent }}
                    className="h-full rounded-full"
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 font-mono text-[10px]">
            <span
              style={{ backgroundColor: tone.surface, color: tone.dark }}
              className="rounded-full px-2 py-0.5 font-bold"
            >
              NATIVE + 150 DPI
            </span>
            <span className="text-[#857b91]">x · y · bbox locked</span>
          </div>
        </div>
      )}

      {stepId === 2 && (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="relative flex h-12 w-12 items-center justify-center">
              {!reducedMotion && (
                <motion.span
                  animate={{ scale: [1, 1.32, 1], opacity: [0.45, 0, 0.45] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                  style={{ borderColor: tone.accent }}
                  className="absolute inset-0 rounded-full border-2"
                />
              )}
              <div
                style={{ backgroundColor: tone.surface, color: tone.dark }}
                className="flex h-11 w-11 items-center justify-center rounded-full"
              >
                <ShieldCheck className="h-5 w-5" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[#6f6679]" />
              <span className="font-mono text-xs font-semibold text-[#1c1622]">
                PKCS#7 · QR Payload
              </span>
            </div>
          </div>
          <span
            style={{ backgroundColor: tone.surface, color: tone.dark }}
            className="inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[10.5px] font-bold"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            ISSUER CHAIN
          </span>
        </div>
      )}

      {stepId === 3 && (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              style={{ backgroundColor: tone.surface, color: tone.dark }}
              className="flex h-12 w-12 items-center justify-center rounded-xl"
            >
              <Layers className="h-5 w-5" />
            </div>
            <div className="flex items-end gap-2 h-10">
              {[0.55, 0.9, 0.42, 0.78, 0.65].map((h, i) => (
                <motion.span
                  key={i}
                  animate={
                    reducedMotion
                      ? { scaleY: h }
                      : { scaleY: [h * 0.6, h, h * 0.75, h] }
                  }
                  transition={{
                    duration: 1.8,
                    repeat: Infinity,
                    delay: i * 0.14,
                    ease: 'easeInOut',
                  }}
                  style={{ originY: 1, backgroundColor: tone.accent }}
                  className="h-10 w-2 rounded-full opacity-80"
                />
              ))}
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-1.5 font-mono text-[10px] font-semibold">
            {['Revisions', 'Fonts', 'Seal Edges'].map((tag) => (
              <span
                key={tag}
                style={{ backgroundColor: tone.surface, color: tone.dark }}
                className="rounded-full px-2.5 py-0.5"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {stepId === 4 && (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              style={{ backgroundColor: tone.surface, color: tone.dark }}
              className="flex h-12 w-12 items-center justify-center rounded-xl"
            >
              <GitFork className="h-5 w-5" />
            </div>
            <svg viewBox="0 0 110 34" className="h-10 w-36 overflow-visible">
              <motion.line
                x1="14"
                y1="17"
                x2="55"
                y2="8"
                stroke={tone.accent}
                strokeWidth="1.6"
                strokeDasharray="3 2"
                initial={reducedMotion ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.6 }}
              />
              <motion.line
                x1="55"
                y1="8"
                x2="96"
                y2="24"
                stroke={tone.accent}
                strokeWidth="1.6"
                strokeDasharray="3 2"
                initial={reducedMotion ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.6, delay: 0.15 }}
              />
              <circle cx="14" cy="17" r="4.5" fill={tone.surface} stroke={tone.accent} strokeWidth="1.6" />
              <circle cx="55" cy="8" r="5.5" fill={tone.accent} />
              <circle cx="96" cy="24" r="4.5" fill={tone.surface} stroke={tone.accent} strokeWidth="1.6" />
            </svg>
          </div>
          <span
            style={{ backgroundColor: tone.surface, color: tone.dark }}
            className="rounded-full px-2.5 py-1 font-mono text-[10px] font-bold"
          >
            GRAPH REVIEW
          </span>
        </div>
      )}

      {stepId === 5 && (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-end gap-2.5">
            {[
              { label: 'Claim', h: 16, active: false },
              { label: 'Record', h: 24, active: true },
              { label: 'Issuer', h: 33, active: true },
              { label: 'Crypto', h: 42, active: true },
            ].map((tier, i) => (
              <div key={tier.label} className="flex flex-col items-center gap-1">
                <motion.div
                  initial={reducedMotion ? { height: tier.h } : { height: 4 }}
                  animate={{ height: tier.h }}
                  transition={{
                    duration: 0.45,
                    delay: reducedMotion ? 0 : 0.08 * i,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{
                    backgroundColor: tier.active ? tone.accent : '#e4dce9',
                  }}
                  className="w-6 rounded-t-md"
                />
                <span className="font-mono text-[9px] font-semibold text-[#6f6679]">
                  {tier.label}
                </span>
              </div>
            ))}
          </div>
          <span
            style={{ backgroundColor: tone.surface, color: tone.dark }}
            className="rounded-full px-3 py-1 font-mono text-[10.5px] font-bold"
          >
            TIER GATED
          </span>
        </div>
      )}

      {stepId === 6 && (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              style={{ backgroundColor: tone.surface, color: tone.dark }}
              className="flex h-12 w-12 items-center justify-center rounded-xl"
            >
              <FileCheck2 className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <div className="font-mono text-xs font-bold text-[#1c1622]">
                AICTE APH 2024–2027
              </div>
              <div className="font-mono text-[10.5px] text-[#6f6679]">
                Clause + Coordinates Linked
              </div>
            </div>
          </div>
          <span
            style={{ backgroundColor: tone.accent }}
            className="rounded-full px-3 py-1 font-mono text-[10.5px] font-bold text-white"
          >
            OFFICER READY
          </span>
        </div>
      )}
    </div>
  );
};
