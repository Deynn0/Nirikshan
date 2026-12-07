import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { homePath, useSession } from '../auth/session';
import {
  Users,
  Building2,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import { DocumentViewerWithMagnifier } from '../components/landing/DocumentViewerWithMagnifier';
import { HeroStory } from '../components/landing/HeroStory';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const session = useSession();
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

  const navbar = (
    <header className="pt-4 px-4 sm:px-6 w-full flex justify-center">
      <nav className="w-full max-w-6xl px-7 py-2.5 rounded-full bg-white/75 backdrop-blur-md shadow-[0_4px_24px_rgba(0,0,0,0.06),0_1px_3px_rgba(0,0,0,0.03)] border border-white/85 flex items-center justify-between gap-4">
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
      <HeroStory
        header={navbar}
        onOpenWorkflow={goToWorkspace}
        onHowItWorks={() => scrollToSection('how-it-works')}
      />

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
