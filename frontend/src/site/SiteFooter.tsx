import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

export function SiteFooter({ className = "" }: { className?: string }) {
  return (
    <footer className={`mt-auto pt-6 text-[0.75rem] text-slate-600 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DCE6F2] bg-[#F4F7FB] px-4 py-3.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-brand-600" aria-hidden />
          <span className="font-medium text-slate-700">Nirikshan Regulatory Verification Platform</span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-slate-600">
          <Link to="/" className="hover:text-slate-900 transition-colors">
            Overview
          </Link>
          <a
            href="https://www.aicte-india.org"
            target="_blank"
            rel="noreferrer"
            className="hover:text-slate-900 transition-colors"
          >
            AICTE India
          </a>
          <span>&copy; {new Date().getFullYear()} Regulatory Scrutiny Cell</span>
        </div>
      </div>
    </footer>
  );
}
