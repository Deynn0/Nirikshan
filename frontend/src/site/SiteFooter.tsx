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
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/"
            className="rounded-full border border-[#d6c2ff] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#551cb8] hover:bg-[#7428ea] hover:text-white hover:border-[#7428ea] shadow-xs transition-all"
          >
            Overview
          </Link>
          <a
            href="https://www.aicte-india.org"
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-[#7428ea] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#5d1fc2] shadow-xs transition-all"
          >
            AICTE India →
          </a>
          <span className="text-slate-600 ml-1">&copy; {new Date().getFullYear()} Regulatory Scrutiny Cell</span>
        </div>
      </div>
    </footer>
  );
}
