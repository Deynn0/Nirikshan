import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Upload,
  ShieldCheck,
  Network,
  Cpu,
  BookOpen,
  History,
  Server,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCw,
  Search,
  Sliders,
  Database,
  ArrowRight,
  ExternalLink,
  Layers,
  Inbox,
} from 'lucide-react';
import { PillBadge } from '../../components/common/PillBadge';
import { mockFindings, mockAuditTrail, ApplicationItem } from '../../data/mockScrutinyData';
import { addAnalysedDocumentToReviewQueue, getAnalysedApplications } from '../../data/reviewQueueStore';
import { RegulatoryRulesPage } from './RegulatoryRulesPage';
import { AuditLogPage } from './AuditLogPage';

// 1. Analyse a Document View
export const AnalyseDocumentView: React.FC = () => {
  const navigate = useNavigate();
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzed, setAnalyzed] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [enrolledApp, setEnrolledApp] = useState<ApplicationItem | null>(null);
  const [hasIssue, setHasIssue] = useState(false);

  useEffect(() => {
    // If there is already an analysed app in storage, restore it
    const existing = getAnalysedApplications();
    if (existing.length > 0) {
      setEnrolledApp(existing[0]);
    }
  }, []);

  const handleStartAnalysis = (filename: string) => {
    setSelectedFile(filename);
    setAnalyzing(true);
    setAnalyzed(false);
    const isTampered = filename.toLowerCase().includes('builtup') || filename.toLowerCase().includes('sample');
    setHasIssue(isTampered);
    setTimeout(() => {
      setAnalyzing(false);
      setAnalyzed(true);

      // Automatically enroll document and findings into the Review Queue
      const enrolled = addAnalysedDocumentToReviewQueue({
        filename,
        isTampered,
        sha256: '4d83e2f1839a829104ebc7612c77d9401bf5199859f14ba6',
        tamperDetail: isTampered ? 'Changes detected after the document was signed.' : undefined,
        signatureDetail: 'Signed by Architect R. K. Joshi.',
        trustLadder: isTampered ? 'Needs Manual Review' : 'Verified',
      });
      setEnrolledApp(enrolled.app);
    }, 1800);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleStartAnalysis(file.name);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleStartAnalysis(file.name);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-stone-900 dark:text-white">
          Check a Document
        </h2>
        <p className="text-sm text-stone-500 dark:text-slate-400 mt-1">
          Upload a document to check if it is original and ready for review.
        </p>
      </div>

      {/* Drag and Drop Zone */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => document.getElementById('analyse-file-input')?.click()}
        className={`surface-card bg-white dark:bg-slate-900 border-2 border-dashed rounded-2xl p-10 text-center transition-colors cursor-pointer ${
          dragActive
            ? 'border-purple-500 bg-purple-50 dark:bg-purple-950/20'
            : 'border-stone-300 dark:border-slate-700 hover:border-purple-500'
        }`}
      >
        <input
          id="analyse-file-input"
          type="file"
          className="hidden"
          accept=".pdf,.png,.jpg,.jpeg,.tiff"
          onChange={handleFileChange}
        />
        <div className="w-14 h-14 rounded-2xl bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 flex items-center justify-center mx-auto mb-4">
          <Upload className="w-7 h-7" />
        </div>
        <h3 className="font-bold text-base text-stone-900 dark:text-white">
          {dragActive ? 'Drop file to check' : 'Drop your PDF or image here'}
        </h3>
        <p className="text-xs text-stone-500 max-w-md mx-auto mt-1">
          Supports PDF, PNG, or JPG files up to 50 MB.
          <span className="block mt-1 text-purple-600 dark:text-purple-400 font-medium">
            Click to choose a file
          </span>
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => handleStartAnalysis('Architect_Builtup_Area_Certificate.pdf')}
            className="px-4 py-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 text-purple-700 dark:text-purple-300 text-xs font-semibold border border-purple-200 dark:border-purple-800 cursor-pointer"
          >
            Try Sample: Building Certificate
          </button>
          <button
            type="button"
            onClick={() => handleStartAnalysis('SubRegistrar_Lease_Deed_Pune.pdf')}
            className="px-4 py-2 rounded-xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 text-stone-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
          >
            Try Sample: Land Lease
          </button>
        </div>
      </div>

      {/* Analysis Progress */}
      {analyzing && (
        <div className="surface-card bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-800 rounded-xl p-6 text-center space-y-2">
          <RotateCw className="w-8 h-8 text-purple-600 animate-spin mx-auto" />
          <h4 className="font-bold text-sm text-stone-900 dark:text-white">
            Checking {selectedFile}...
          </h4>
          <p className="text-xs text-stone-500">
            Reading pages and verifying document details.
          </p>
        </div>
      )}

      {/* Analysis Results */}
      {analyzed && (
        <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-6 shadow-soft space-y-5 animate-in fade-in duration-200">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200 dark:border-slate-800">
            <span className="text-sm font-semibold text-stone-900 dark:text-white">
              {selectedFile}
            </span>
            <div className="flex items-center gap-2">
              <PillBadge variant="verified" size="sm">
                Added to Review Queue
              </PillBadge>
              <PillBadge variant={hasIssue ? 'critical' : 'verified'} size="sm">
                {hasIssue ? 'Needs Attention' : 'Looks Good'}
              </PillBadge>
            </div>
          </div>

          {/* Enrolled in Review Queue Action Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-purple-50/80 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#6D28D9] text-white flex items-center justify-center font-bold shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-stone-900 dark:text-white">
                    Document Added to Review Queue
                  </span>
                  {enrolledApp?.id && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 font-semibold">
                      {enrolledApp.id}
                    </span>
                  )}
                </div>
                <p className="text-xs text-stone-500 mt-0.5">
                  {hasIssue
                    ? 'Possible changes were found. Ready for an officer to review.'
                    : 'Document passed basic checks and is ready for review.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/workspace/queue')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Go to Review Queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div
              className={`p-4 rounded-xl border ${
                hasIssue
                  ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900'
                  : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900'
              }`}
            >
              <span
                className={`text-xs font-semibold block ${
                  hasIssue ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                File Check
              </span>
              <strong
                className={`text-sm ${
                  hasIssue ? 'text-rose-900 dark:text-rose-200' : 'text-emerald-900 dark:text-emerald-200'
                }`}
              >
                {hasIssue ? 'Edited After Signing' : 'Original File'}
              </strong>
              <p
                className={`text-xs mt-1 ${
                  hasIssue ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {hasIssue
                  ? 'Changes were made after the document was signed.'
                  : 'No edits found after signing.'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 block">
                Digital Signature
              </span>
              <strong className="text-emerald-900 dark:text-emerald-200 text-sm">
                Valid Signature
              </strong>
              <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-1">
                Signed by Architect R. K. Joshi.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900">
              <span className="text-xs font-semibold text-purple-700 dark:text-purple-400 block">
                Review Status
              </span>
              <strong className="text-purple-900 dark:text-purple-200 text-sm">
                {hasIssue ? 'Needs Officer Check' : 'Verified'}
              </strong>
              <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
                {hasIssue
                  ? 'An officer needs to check the edited section.'
                  : 'Document passed all basic checks.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// 2. Integrity View
export const IntegrityView: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-stone-900 dark:text-white">
          Shared Records Check
        </h2>
        <p className="text-sm text-stone-500 dark:text-slate-400 mt-1">
          Spot teachers, addresses, or trustees listed at more than one college.
        </p>
      </div>

      <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-6 shadow-soft space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200 dark:border-slate-800">
          <div>
            <h4 className="font-bold text-sm text-stone-900 dark:text-white">
              Vidya Vikas Trust
            </h4>
            <p className="text-xs text-stone-500">
              4 colleges connected · 3 shared teachers found
            </p>
          </div>
          <PillBadge variant="critical" size="sm">High Priority</PillBadge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-800/40 space-y-2 text-xs">
            <span className="font-bold text-stone-900 dark:text-white block">
              Teachers Listed at Multiple Colleges
            </span>
            <ul className="space-y-1.5 text-stone-600 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                <span>Dr. V. R. Patil — Listed at Apex Pune and Apex Solapur</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                <span>Prof. S. N. Kulkarni — Listed at two colleges in Nashik</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                <span>Dr. M. G. Joshi — Listed across 3 colleges</span>
              </li>
            </ul>
          </div>

          <div className="p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-800/40 space-y-2 text-xs">
            <span className="font-bold text-stone-900 dark:text-white block">
              Same Land Address Used Twice
            </span>
            <p className="text-stone-600 dark:text-slate-300 leading-relaxed">
              Plot 42/1A is listed by both Apex Institute of Technology and Trinity Polytechnic Institute.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// 3. Issuer Simulator View
export const IssuerSimulatorView: React.FC = () => {
  const [simState, setSimState] = useState<'IDLE' | 'SIMULATING' | 'SUCCESS'>('IDLE');

  const runSimulation = () => {
    setSimState('SIMULATING');
    setTimeout(() => {
      setSimState('SUCCESS');
    }, 1200);
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
          Tools · Statutory Registry Emulation
        </span>
        <h2 className="text-2xl font-bold text-stone-900 dark:text-white mt-0.5">
          Issuer Simulator
        </h2>
        <p className="text-xs text-stone-500 mt-1">
          Simulate statutory issuer APIs: AICTE Central Portal, State Land Cadastre, University Convocation Roll, and Digilocker PSS Notary.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-5 shadow-soft space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs text-stone-900 dark:text-white">AICTE Central Registry</h4>
            <PillBadge variant="verified" size="sm">Online</PillBadge>
          </div>
          <p className="text-[11px] text-stone-500">
            Mocks prior-year Extension of Approval (EoA) and sanctioned intake records.
          </p>
          <button
            onClick={runSimulation}
            className="w-full py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold"
          >
            Simulate Response
          </button>
        </div>

        <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-5 shadow-soft space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs text-stone-900 dark:text-white">State Land Cadastre (GIS)</h4>
            <PillBadge variant="verified" size="sm">Online</PillBadge>
          </div>
          <p className="text-[11px] text-stone-500">
            Mocks revenue 7/12 extract parcel polygon coordinates and registered encumbrances.
          </p>
          <button
            onClick={runSimulation}
            className="w-full py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold"
          >
            Simulate Response
          </button>
        </div>

        <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-5 shadow-soft space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs text-stone-900 dark:text-white">Digilocker PSS Anchor</h4>
            <PillBadge variant="verified" size="sm">Online</PillBadge>
          </div>
          <p className="text-[11px] text-stone-500">
            Mocks cryptographic timestamp attestations and e-Aadhaar biometric digests.
          </p>
          <button
            onClick={runSimulation}
            className="w-full py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold"
          >
            Trigger Emulation
          </button>
        </div>
      </div>

      {simState === 'SUCCESS' && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 text-xs text-emerald-800 dark:text-emerald-300">
          Simulation verified: 3 simulated responses returned with cryptographic mock headers.
        </div>
      )}
    </div>
  );
};

// 4. Rules View
export const RulesView: React.FC = () => {
  return <RegulatoryRulesPage />;
};

// 5. Audit Log View
export const AuditLogView: React.FC = () => {
  return <AuditLogPage />;
};

// 6. Platform View
export const PlatformView: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
          Governance · System Telemetry
        </span>
        <h2 className="text-2xl font-bold text-stone-900 dark:text-white mt-0.5">
          Platform Architecture & Health
        </h2>
        <p className="text-xs text-stone-500 mt-1">
          Cryptographic trust anchors, OCR microservice latency, and sovereign registry connector status.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-5 shadow-soft">
          <span className="text-[10px] uppercase font-bold text-stone-400 block">Trust Root</span>
          <strong className="text-base text-stone-900 dark:text-white">AICTE Notary Node #01</strong>
          <p className="text-xs text-emerald-600 font-semibold mt-1">Online · Merkle Height 1,482</p>
        </div>

        <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-5 shadow-soft">
          <span className="text-[10px] uppercase font-bold text-stone-400 block">OCR Engine</span>
          <strong className="text-base text-stone-900 dark:text-white">Tesseract + LayoutLMv3</strong>
          <p className="text-xs text-stone-500 mt-1">Avg latency: 480ms / page</p>
        </div>

        <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-5 shadow-soft">
          <span className="text-[10px] uppercase font-bold text-stone-400 block">Sovereign Connectors</span>
          <strong className="text-base text-stone-900 dark:text-white">Digilocker & AISHE</strong>
          <p className="text-xs text-emerald-600 font-semibold mt-1">100% Uptime (Last 30d)</p>
        </div>
      </div>
    </div>
  );
};
