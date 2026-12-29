import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileCheck2,
  FileText,
  HelpCircle,
  SearchCheck,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';

type RoleView = 'college' | 'officer';

interface RoleFeature {
  title: string;
  detail: string;
  Icon: React.ElementType;
}

interface RoleConfig {
  id: RoleView;
  tabLabel: string;
  badge: string;
  headline: string;
  summary: string;
  checkNote: string;
  ctaLabel: string;
  features: RoleFeature[];
}

const ROLE_CONFIGS: Record<RoleView, RoleConfig> = {
  college: {
    id: 'college',
    tabLabel: 'For Colleges',
    badge: 'INSTITUTION PORTAL',
    headline: 'Check your documents before you submit',
    summary:
      'Upload your application PDF once to spot missing certificates, expired dates, or rule gaps early — before an officer ever sees it.',
    checkNote: 'Fix issues upfront to avoid months of back-and-forth delays.',
    ctaLabel: 'Open College Portal',
    features: [
      {
        title: 'Upload PDFs Once',
        detail: 'Reads faculty lists, Fire NOCs, and land deeds automatically.',
        Icon: UploadCloud,
      },
      {
        title: 'Pre-Submit Self-Check',
        detail: 'Flags missing pages or expired certificates before final submission.',
        Icon: CheckCircle2,
      },
      {
        title: 'Track & Reply Fast',
        detail: 'Watch live check progress and respond to officer queries in one place.',
        Icon: FileCheck2,
      },
    ],
  },
  officer: {
    id: 'officer',
    tabLabel: 'For Review Officers',
    badge: 'SCRUTINY WORKSPACE',
    headline: 'Verify every claim with page-linked proof',
    summary:
      'Inspect flagged overlaps, jump straight to the exact PDF page behind any check, and draft clear deficiency letters in minutes.',
    checkNote: 'Every flag is advisory — officers always make the final call.',
    ctaLabel: 'Open Officer Workspace',
    features: [
      {
        title: 'Page-Linked Evidence',
        detail: 'Click any finding to view the exact highlighted area in the PDF.',
        Icon: SearchCheck,
      },
      {
        title: 'Ask Why Panel',
        detail: 'See plain-English reasons and rule clauses behind every check.',
        Icon: HelpCircle,
      },
      {
        title: '1-Click Deficiency Letter',
        detail: 'Generate structured, rule-backed notices ready for final sign-off.',
        Icon: FileText,
      },
    ],
  },
};

interface WorkspacesOverviewSectionProps {
  onOpenWorkspace: () => void;
}

export const WorkspacesOverviewSection: React.FC<WorkspacesOverviewSectionProps> = ({
  onOpenWorkspace,
}) => {
  const reducedMotion = !!useReducedMotion();
  const [activeRole, setActiveRole] = useState<RoleView>('college');
  const [activeFeatureIdx, setActiveFeatureIdx] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const current = ROLE_CONFIGS[activeRole];

  useEffect(() => {
    setActiveFeatureIdx(0);
  }, [activeRole]);

  useEffect(() => {
    if (reducedMotion || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveFeatureIdx((prev) => (prev + 1) % current.features.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [reducedMotion, isPaused, current.features.length]);

  return (
    <section
      id="workspaces"
      aria-labelledby="workspaces-heading"
      className="relative w-full scroll-mt-28 bg-[#fbf8f5] py-16 sm:py-24"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3ecff] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#551cb8]">
              <Building2 className="h-3.5 w-3.5 text-[#7428ea]" />
              Workspaces
            </span>
            <h2
              id="workspaces-heading"
              className="mt-3 font-display text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight text-[#1c1622]"
            >
              One platform for{' '}
              <span className="text-[#7428ea]">colleges &amp; review officers.</span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#5c5468]">
              Colleges catch mistakes before submitting. Officers verify claims with clear proof.
            </p>
          </div>

          {/* Role Toggle Pills */}
          <div
            className="inline-flex rounded-full border border-[#e6deec] bg-white p-1 shadow-xs shrink-0 self-start md:self-auto"
            role="tablist"
            aria-label="Choose workspace role"
          >
            {(['college', 'officer'] as RoleView[]).map((role) => {
              const isSelected = activeRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveRole(role)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#7428ea] text-white shadow-[0_4px_14px_rgba(116,40,234,0.28)]'
                      : 'text-[#4a4252] hover:text-[#1c1622]'
                  }`}
                >
                  {ROLE_CONFIGS[role].tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Signature Lavender-to-Peach Gradient Stage */}
        <div className="relative rounded-3xl p-6 sm:p-8 border border-white/80 shadow-[0_16px_40px_rgba(28,22,34,0.06)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-3xl"
            style={{
              background:
                'linear-gradient(132deg, rgba(235, 224, 255, 0.85) 0%, rgba(245, 238, 255, 0.72) 50%, rgba(255, 225, 201, 0.74) 100%)',
            }}
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={reducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
            >
              {/* Left: Highlighted Role Summary Card */}
              <div className="lg:col-span-6 rounded-2xl border border-[#7428ea] bg-white p-6 shadow-[0_10px_28px_rgba(116,40,234,0.10)]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#7428ea] text-white">
                      {activeRole === 'college' ? (
                        <Building2 className="h-3.5 w-3.5" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#551cb8]">
                      {current.badge}
                    </span>
                  </div>
                  <span className="h-2 w-2 rounded-full bg-[#7428ea]" />
                </div>

                <h3 className="mt-3 font-display text-xl sm:text-2xl font-extrabold text-[#1c1622]">
                  {current.headline}
                </h3>

                <div className="my-4 border-t border-[#ece4e5]" />

                <p className="text-sm leading-relaxed text-[#4a4252]">{current.summary}</p>

                <div className="mt-4 flex items-start gap-2 text-xs text-[#4a4252]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7428ea]" />
                  <span>
                    <strong className="text-[#7428ea]">Benefit:</strong> {current.checkNote}
                  </span>
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={onOpenWorkspace}
                    className="inline-flex items-center gap-2 rounded-full bg-[#7428ea] hover:bg-[#5d1fc2] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(116,40,234,0.30)] transition-all cursor-pointer"
                  >
                    <span>{current.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Right: 3 Clean Feature Cards — One by One Spotlight */}
              <div
                className="lg:col-span-6 space-y-3"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
              >
                {current.features.map((feat, idx) => {
                  const Icon = feat.Icon;
                  const isSpotlit = activeFeatureIdx === idx;
                  return (
                    <motion.button
                      key={feat.title}
                      type="button"
                      onClick={() => setActiveFeatureIdx(idx)}
                      onMouseEnter={() => setActiveFeatureIdx(idx)}
                      initial={reducedMotion ? false : { opacity: 0, x: -24 }}
                      animate={{ opacity: isSpotlit ? 1 : 0.72, x: 0 }}
                      transition={{
                        duration: 0.38,
                        ease: 'easeOut',
                        delay: reducedMotion ? 0 : idx * 0.22,
                      }}
                      className={`w-full text-left flex items-start gap-3.5 rounded-2xl border p-4 transition-all cursor-pointer ${
                        isSpotlit
                          ? 'border-[#7428ea] bg-white shadow-[0_12px_28px_rgba(116,40,234,0.14)] scale-[1.015]'
                          : 'border-white/90 bg-white/85 hover:bg-white shadow-[0_6px_18px_rgba(28,22,34,0.04)]'
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                          isSpotlit
                            ? 'bg-[#7428ea] text-white'
                            : 'bg-[#f3ecff] text-[#7428ea]'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-extrabold text-[#1c1622]">{feat.title}</h4>
                          <span
                            className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors ${
                              isSpotlit
                                ? 'bg-[#f3ecff] text-[#551cb8]'
                                : 'text-[#8b8299]'
                            }`}
                          >
                            0{idx + 1}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs sm:text-sm text-[#5c5468]">{feat.detail}</p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
