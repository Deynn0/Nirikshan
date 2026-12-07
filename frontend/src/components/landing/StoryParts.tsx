import React from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Beats, Layout } from "./engine";
import { SyntheticQrCode } from "./SyntheticQrCode";

interface HeroCopyProps {
  layout: Layout;
  onOpenWorkflow: () => void;
  onHowItWorks: () => void;
}

export const HeroCopy: React.FC<HeroCopyProps> = ({
  layout,
  onOpenWorkflow,
  onHowItWorks,
}) => {
  return (
    <div
      className="flex flex-col items-start text-left"
      style={{ maxWidth: layout.wide ? `${layout.copyW}px` : "100%" }}
    >
      <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/85 backdrop-blur-md border border-white/80 shadow-[0_2px_8px_rgba(0,0,0,0.04)] text-[#7428ea] text-xs font-semibold mb-4">
        <span className="grid grid-cols-2 gap-0.5 w-2.5 h-2.5" aria-hidden="true">
          <span className="w-1 h-1 rounded-[1px] bg-[#7428ea]" />
          <span className="w-1 h-1 rounded-[1px] bg-[#7428ea]" />
          <span className="w-1 h-1 rounded-[1px] bg-[#7428ea]" />
          <span className="w-1 h-1 rounded-[1px] bg-[#7428ea]" />
        </span>
        <span>PS 26261 · AICTE</span>
      </div>

      <h1
        className="font-display font-extrabold text-[#1c1622] tracking-[-0.035em] leading-[1.05]"
        style={{ fontSize: `${layout.fs}px` }}
      >
        Every approval,
        <br />
        checked against
        <br />
        its evidence.
      </h1>

      <p className="mt-4 text-xs sm:text-sm md:text-[15px] text-[#4a4252] leading-relaxed max-w-[460px]">
        Signatures, records and rules, verified at the source.
        <br className="hidden sm:inline" />
        Officials decide; Nirikshan shows the proof.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onOpenWorkflow}
          className="px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-[#7428ea] hover:bg-[#5d1fc2] active:bg-[#47198f] text-white text-xs sm:text-[13px] font-semibold shadow-[0_4px_18px_rgba(116,40,234,0.34)] hover:shadow-[0_6px_24px_rgba(116,40,234,0.44)] active:scale-[0.98] transition-all flex items-center gap-1.5 group cursor-pointer"
        >
          <span>Open the workflow</span>
          <span className="text-sm group-hover:translate-x-0.5 transition-transform" aria-hidden="true">
            →
          </span>
        </button>
        <button
          type="button"
          onClick={onHowItWorks}
          className="px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-white/85 hover:bg-white text-[#1c1622] border border-[#dfd4d8] hover:border-[#7428ea]/40 shadow-[0_2px_10px_rgba(116,40,234,0.08)] active:scale-[0.98] text-xs sm:text-[13px] font-semibold transition-all backdrop-blur-sm cursor-pointer"
        >
          How it works
        </button>
      </div>
    </div>
  );
};

const CHECK_ITEMS = [
  { label: "Issuer signature intact, chain to CCA India root", simulated: false },
  { label: "QR value matches the printed text", simulated: false },
  { label: "Issuer registry record found", simulated: true },
] as const;

export const StoryCaption: React.FC<{
  beats: Beats;
  compact?: boolean;
}> = ({ beats, compact = false }) => {
  return (
    <div className="w-full">
      <AnimatePresence mode="wait">
        {beats.step === 1 ? (
          <motion.div
            key="step-1"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1c1622] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <span className="grid h-4 w-4 place-items-center rounded-full bg-white text-[10px] font-bold text-[#1c1622]">
                  1
                </span>
                Checks hold
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6f6679]">
                Look, then confirm
              </span>
            </div>

            <h2
              className={`mt-2.5 font-display font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1c1622] ${
                compact ? "text-xl sm:text-2xl" : "text-3xl lg:text-[2.5rem]"
              }`}
            >
              Every field, checked at its source.
            </h2>

            {!compact && (
              <p className="mt-2.5 max-w-[450px] text-sm leading-relaxed text-[#4a4252]">
                The hands hold the certificate still while Nirikshan checks the signature, the QR code and the issuer&apos;s own record.
              </p>
            )}

            <ul className={compact ? "mt-2.5 space-y-1.5" : "mt-4 space-y-2.5"}>
              {CHECK_ITEMS.map((item, idx) => {
                const done = beats.checked >= idx + 1;
                return (
                  <motion.li
                    key={item.label}
                    animate={{
                      borderColor: done ? "#b7e4c7" : "rgba(236, 228, 229, 0.9)",
                      backgroundColor: done ? "rgba(244, 251, 246, 0.96)" : "rgba(255, 255, 255, 0.92)",
                    }}
                    transition={{ duration: 0.25 }}
                    className={`flex items-start gap-2.5 rounded-xl border shadow-[0_8px_22px_rgba(28,22,34,0.06)] ${
                      compact ? "px-3 py-2" : "px-3.5 py-2.5"
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[11px] font-bold transition-colors ${
                        done
                          ? "border-[#1fa055] bg-[#1fa055] text-white"
                          : "border-[#cde4d5] bg-[#eaf5ee] text-transparent"
                      }`}
                      aria-hidden="true"
                    >
                      ✓
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[12px] sm:text-[13px] font-semibold text-[#1c1622]">
                          {item.label}
                        </span>
                        {item.simulated && (
                          <span className="rounded-full bg-[#fdf4d6] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#8a5a00]">
                            Simulated
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </ul>

            <AnimatePresence>
              {beats.confirmed && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.92, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 360, damping: 24 }}
                  className="mt-2.5 inline-flex items-center gap-2 rounded-full border border-[#b7e4c7] bg-[#e7f6ec] px-3 py-1 text-[11px] font-semibold text-[#12723a]"
                >
                  <span className="h-2 w-2 rounded-full bg-[#1fa055]" />
                  <span>3 of 3 checks hold</span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div
            key="step-2"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1c1622] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <span className="grid h-4 w-4 place-items-center rounded-full bg-white text-[10px] font-bold text-[#1c1622]">
                  2
                </span>
                Needs review
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6f6679]">
                Look again
              </span>
            </div>

            <h2
              className={`mt-2.5 font-display font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1c1622] ${
                compact ? "text-xl sm:text-2xl" : "text-3xl lg:text-[2.5rem]"
              }`}
            >
              Something changed after signing.
            </h2>

            {!compact && (
              <p className="mt-2.5 max-w-[450px] text-sm leading-relaxed text-[#4a4252]">
                The open hand means wait. An official compares the revisions and decides; Nirikshan only shows what changed.
              </p>
            )}

            <motion.div
              animate={{
                borderColor: beats.flagged ? "#e5484d" : "#f2d6d8",
                boxShadow: beats.flagged
                  ? "0 14px 34px rgba(180,35,42,0.12)"
                  : "0 10px 28px rgba(28,22,34,0.06)",
              }}
              transition={{ duration: 0.3 }}
              className={`mt-3 rounded-2xl border bg-white/95 ${compact ? "p-3" : "p-4 sm:p-5"}`}
            >
              <div className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#e5484d]" aria-hidden="true" />
                <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#b4232a]">
                  Needs human review
                </span>
              </div>

              <p className="mt-2 text-[13px] sm:text-[14px] font-semibold leading-snug text-[#1c1622]">
                Valid Up To was overwritten after signing:
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-lg border border-[#e5484d] bg-[#fdebec] px-2.5 py-1 font-mono text-[13px] font-bold text-[#b4232a]">
                  30-06-2027
                </span>
                <del className="font-mono text-[13px] text-[#6f6679] decoration-[#aaa1b0] decoration-[1.5px]">
                  30-06-2025
                </del>
              </div>

              {!compact && (
                <p className="mt-2.5 text-[12px] leading-relaxed text-[#4a4252]">
                  Revision 3 was saved after the fire officer signed Revision 1. The signature still verifies for Revision 1.
                </p>
              )}

              <AnimatePresence>
                {beats.palm && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.28 }}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#f5f0ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#5d1fc2]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#7428ea]" />
                    <span>Open palm · Wait for official review</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface CertificateCardProps {
  variant: 1 | 2;
  beats: Beats;
  scanRef?: React.RefObject<HTMLDivElement | null>;
}

export const CertificateCard: React.FC<CertificateCardProps> = ({
  variant,
  beats,
  scanRef,
}) => {
  const isReview = variant === 2;
  const sigDone = !isReview && beats.checked >= 1;
  const qrDone = !isReview && beats.checked >= 2;
  const numDone = !isReview && beats.checked >= 3;
  const confirmed = !isReview && beats.confirmed;
  const flagged = isReview && beats.flagged;

  return (
    <div className="relative">
      <AnimatePresence>
        {confirmed && (
          <motion.div
            key="badge-confirmed"
            initial={{ opacity: 0, y: 8, scale: 0.88 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className="absolute -top-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#167c41] px-3 py-1 text-[10px] font-semibold tracking-wide text-white shadow-[0_8px_22px_rgba(22,124,65,0.36),0_0_0_3px_rgba(31,160,85,0.16)]"
            role="status"
          >
            3 of 3 checks hold
          </motion.div>
        )}
        {flagged && (
          <motion.div
            key="badge-flagged"
            initial={{ opacity: 0, y: 8, scale: 0.88 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className="absolute -top-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#b4232a] px-3 py-1 text-[10px] font-semibold tracking-wide text-white shadow-[0_8px_20px_rgba(180,35,42,0.3)]"
            role="status"
          >
            Needs human review
          </motion.div>
        )}
      </AnimatePresence>

      <article
        className="relative overflow-hidden rounded-2xl border bg-white transition-[border-color,box-shadow] duration-300"
        style={{
          borderColor: confirmed ? "#b7e4c7" : flagged ? "#f2a6aa" : "#ece4e5",
          boxShadow: confirmed
            ? "0 22px 48px rgba(48,16,80,0.14), 0 0 0 1px rgba(31,160,85,0.28)"
            : "0 22px 48px rgba(48,16,80,0.16)",
        }}
      >
        {/* Purple scan line sweep */}
        {scanRef && (
          <div
            ref={scanRef}
            className="pointer-events-none absolute inset-x-0 z-10 -translate-y-full"
            style={{ top: "0%", opacity: 0 }}
            aria-hidden="true"
          >
            <div className="h-10 w-full bg-gradient-to-t from-[#7428ea]/22 via-[#ba99ff]/10 to-transparent" />
            <div
              className="h-[2.5px] w-full bg-gradient-to-r from-[#7428ea]/40 via-[#7428ea] to-[#9e6dff]"
              style={{ boxShadow: "0 0 14px rgba(116,40,234,0.65)" }}
            />
          </div>
        )}

        <div className="px-4 pb-3 pt-4">
          <header className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-[13px] font-bold leading-tight tracking-[-0.02em] text-[#1c1622]">
                Fire Safety Certificate
              </h3>
              <p className="mt-0.5 text-[9.5px] leading-snug text-[#6f6679]">
                Office of the Fire Officer, Kolhapur
              </p>
            </div>
            <span
              className="shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold"
              style={
                isReview
                  ? { background: "#fdebec", color: "#b4232a", border: "1px solid #f5c2c5" }
                  : { background: "#e2d3ff", color: "#47198f" }
              }
            >
              {isReview ? "Revision 3" : "Revision 1"}
            </span>
          </header>

          <div className="mt-2.5 grid grid-cols-[1fr_auto] gap-2.5">
            <div className="min-w-0 space-y-2">
              <div>
                <p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-[#6f6679]">
                  Institution
                </p>
                <p className="mt-0.5 text-[10px] font-medium leading-snug text-[#1c1622]">
                  {isReview
                    ? "Krishna Valley College, Karad"
                    : "Panchganga Institute of Technology, Kolhapur"}
                </p>
              </div>

              <div>
                <p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-[#6f6679]">
                  Certificate no.
                </p>
                <p
                  data-field={!isReview ? "number" : undefined}
                  className="mt-0.5 inline-block rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-medium transition-colors duration-200"
                  style={
                    numDone
                      ? { borderColor: "#1fa055", backgroundColor: "#e7f6ec", color: "#12723a" }
                      : { borderColor: "#dfd4d8", backgroundColor: "#faf8f5", color: "#1c1622" }
                  }
                >
                  {isReview ? "FSC/KRD/2024/0419" : "FSC/KLP/2026/0233"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-[#6f6679]">
                    Issued on
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-[#1c1622]">
                    {isReview ? "01-07-2024" : "02-04-2026"}
                  </p>
                </div>
                <div>
                  <p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-[#6f6679]">
                    Valid up to
                  </p>
                  {isReview ? (
                    <div
                      data-field="validity"
                      className="mt-0.5 inline-flex flex-wrap items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[9.5px] transition-all duration-300"
                      style={{
                        borderColor: flagged ? "#e5484d" : "#f2a6aa",
                        backgroundColor: "#fdebec",
                        boxShadow: flagged ? "0 0 0 2px rgba(229,72,77,0.22)" : undefined,
                      }}
                    >
                      <span className="font-bold text-[#b4232a]">30-06-2027</span>
                      <del className="text-[8.5px] text-[#6f6679]">30-06-2025</del>
                    </div>
                  ) : (
                    <p className="mt-0.5 font-mono text-[10px] text-[#1c1622]">31-03-2027</p>
                  )}
                </div>
              </div>
            </div>

            <div
              data-field={!isReview ? "qr" : undefined}
              className="relative h-[74px] w-[74px] rounded-md border p-1 transition-all duration-200"
              style={{
                backgroundColor: qrDone ? "#f4fbf6" : "#ffffff",
                borderColor: qrDone ? "#1fa055" : "#ece4e5",
                boxShadow: qrDone ? "0 0 0 1.5px rgba(31,160,85,0.2)" : undefined,
              }}
            >
              {qrDone && (
                <span
                  aria-hidden="true"
                  className="absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-[#1fa055] text-[9px] font-bold text-white shadow-sm"
                >
                  ✓
                </span>
              )}
              <SyntheticQrCode
                className="h-full w-full"
                certNo={isReview ? "FSC/KRD/2024/0419" : "FSC/KLP/2026/0233"}
                seed={isReview ? 0xf5c0419 : 0xf5c0233}
              />
            </div>
          </div>

          <div
            data-field={!isReview ? "signature" : undefined}
            className="mt-2.5 flex items-start gap-2 rounded-lg px-2 py-1.5 transition-colors duration-200"
            style={{
              background: sigDone ? "#e7f6ec" : isReview ? "#fdebec" : "#f6f1ee",
              border: sigDone
                ? "1px solid #1fa055"
                : isReview
                  ? "1px solid #f2a6aa"
                  : "1px solid #e6dfd8",
            }}
          >
            <span
              className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: sigDone ? "#1fa055" : isReview ? "#e5484d" : "#b3b0ba" }}
            />
            <div>
              <p className="text-[10px] font-semibold leading-tight text-[#1c1622]">
                {isReview
                  ? "Digitally signed by Fire Officer (Karad)"
                  : "Digitally signed by Fire Officer (Kolhapur)"}
              </p>
              <p className="mt-0.5 text-[9px] leading-snug text-[#6f6679]">
                {sigDone
                  ? "02-04-2026, 10:14 IST, signature intact"
                  : isReview
                    ? "01-07-2024, 11:42 IST, page changed after signing"
                    : "02-04-2026, 10:14 IST"}
              </p>
            </div>
          </div>

          <p className="mt-2 text-center text-[8px] font-semibold uppercase tracking-[0.18em] text-[#aaa1b0]">
            SYNTHETIC TEST DOCUMENT
          </p>
        </div>
      </article>
    </div>
  );
};

export const StaticReducedStory: React.FC = () => {
  const step1Beats: Beats = { step: 1, checked: 3, confirmed: true, flagged: false, palm: false };
  const step2Beats: Beats = { step: 2, checked: 3, confirmed: true, flagged: true, palm: true };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      <div className="rounded-2xl border border-[#ece4e5] bg-white/80 p-6 space-y-5">
        <StoryCaption beats={step1Beats} />
        <div className="max-w-[360px]">
          <CertificateCard variant={1} beats={step1Beats} />
        </div>
      </div>

      <div className="rounded-2xl border border-[#ece4e5] bg-white/80 p-6 space-y-5">
        <StoryCaption beats={step2Beats} />
        <div className="max-w-[360px]">
          <CertificateCard variant={2} beats={step2Beats} />
        </div>
      </div>
    </div>
  );
};
