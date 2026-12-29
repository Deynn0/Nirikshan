import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { homePath, useSession } from '../auth/session';
import {
  Users,
  Building2,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import { HeroStory } from '../components/landing/HeroStory';
import { HowNirikshanWorks } from '../components/landing/HowNirikshanWorks';
import { CrossCheckSection } from '../components/landing/CrossCheckSection';
import type { WorkflowStepId } from '../components/landing/howItWorksData';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const session = useSession();
  const [workflowStep, setWorkflowStep] = useState<WorkflowStepId>(1);
  const [scrollNonce, setScrollNonce] = useState(0);
  // Only treat as authenticated when a valid session has been confirmed
  const isAuthenticated = session.isSuccess && !!session.data?.user?.role;

  const goToWorkspace = () => {
    navigate(isAuthenticated ? homePath(session.data?.user?.role) : '/login');
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const targetId = location.hash.replace(/^#/, '');
    if (!targetId) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  const jumpToWorkflowStep = (step: WorkflowStepId) => {
    setWorkflowStep(step);
    setScrollNonce((n) => n + 1);
  };

  const navbar = (
    <header className="fixed top-0 inset-x-0 z-50 pt-4 px-4 sm:px-6 w-full flex justify-center pointer-events-none">
      <nav className="pointer-events-auto w-full max-w-6xl px-7 py-2.5 rounded-full bg-white/80 backdrop-blur-md shadow-[0_4px_24px_rgba(0,0,0,0.06),0_1px_3px_rgba(0,0,0,0.03)] border border-white/85 flex items-center justify-between gap-4">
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

        <div className="hidden md:flex items-center gap-7 text-[13px] font-medium text-stone-700">
          <button
            onClick={() => jumpToWorkflowStep(1)}
            className="hover:text-[#7B24E7] transition-colors cursor-pointer"
          >
            How it works
          </button>
          <button
            onClick={() => scrollToSection('cross-check')}
            className="hover:text-[#7B24E7] transition-colors cursor-pointer"
          >
            Cross-check
          </button>
          <button
            onClick={() => jumpToWorkflowStep(5)}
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

        <button
          onClick={goToWorkspace}
          className="px-5 py-2 rounded-full bg-[#7B24E7] hover:bg-[#6A1BD6] active:bg-[#5815B6] text-white text-xs sm:text-[13px] font-semibold shadow-[0_2px_12px_rgba(123,36,231,0.35)] hover:shadow-[0_4px_16px_rgba(123,36,231,0.45)] active:scale-[0.98] transition-all shrink-0 flex items-center gap-1.5 cursor-pointer"
        >
          <span>Open workspace</span>
          <span className="text-sm font-normal">→</span>
        </button>
      </nav>
    </header>
  );

  return (
    <div className="lp min-h-screen bg-[#fbf8f5] text-stone-900 flex flex-col font-sans selection:bg-purple-200 selection:text-purple-900">
      {/* Persistent Floating Header across all page scroll */}
      {navbar}

      <HeroStory
        header={navbar}
        onOpenWorkflow={goToWorkspace}
        onHowItWorks={() => scrollToSection('how-it-works')}
      />

      {/* 4. Stat Cards Section (Below the Hero) */}
      <section id="results" className="scroll-mt-20 py-14 sm:py-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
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

      {/* 5. Interactive 6-Step "How Nirikshan Works" Workflow */}
      <HowNirikshanWorks
        activeStep={workflowStep}
        scrollNonce={scrollNonce}
        onStepChange={setWorkflowStep}
      />

      {/* 6. Scrollable Cross-Check Entity Deduplication Section */}
      <CrossCheckSection onInspectWorkspace={goToWorkspace} />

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
