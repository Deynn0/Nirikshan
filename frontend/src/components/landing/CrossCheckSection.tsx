import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileWarning,
  Fingerprint,
  GitCompareArrows,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';

type SignalCategory = 'all' | 'faculty' | 'certificate' | 'land' | 'clean';
type SignalSeverity = 'alert' | 'review' | 'clean';

interface GraphNode {
  id: string;
  label: string;
  sublabel: string;
  kind: 'institution' | 'entity' | 'registry';
  x: number;
  y: number;
}

interface GraphEdge {
  from: string;
  to: string;
  label: string;
  flagged?: boolean;
}

interface CrossCheckCluster {
  id: string;
  category: Exclude<SignalCategory, 'all'>;
  title: string;
  code: string;
  severity: SignalSeverity;
  severityLabel: string;
  saltedHash: string;
  clause: string;
  summary: string;
  registries: string[];
  filings: [
    {
      institution: string;
      appId: string;
      district: string;
      claim: string;
      sourceDoc: string;
    },
    {
      institution: string;
      appId: string;
      district: string;
      claim: string;
      sourceDoc: string;
    },
  ];
  nodes: GraphNode[];
  edges: GraphEdge[];
}

const CROSS_CHECK_CLUSTERS: CrossCheckCluster[] = [
  {
    id: 'cluster-faculty',
    category: 'faculty',
    code: 'CC-FAC-01',
    title: 'Concurrent Full-Time Faculty Overlap',
    severity: 'alert',
    severityLabel: 'Overlap Indicator',
    saltedHash: 'sha256:9a8f41c0...7e2b',
    clause: 'AICTE APH 2024–2027 · Cl. 7.1 (Faculty Cadre)',
    summary:
      'Three senior faculty identifiers match active full-time EPF & AISHE payroll records at two separate applicant campuses 142 km apart.',
    registries: ['AISHE Roster', 'EPF UAN Hash', 'EOA Directory'],
    filings: [
      {
        institution: 'Apex Institute of Technology & Management',
        appId: 'APP-2026-AICTE-4891',
        district: 'Pune (WRO)',
        claim: 'Dr. R. Sharma · Full-Time Professor (CSE)',
        sourceDoc: 'FACULTY_MASTER_LIST · p.2',
      },
      {
        institution: 'Vardhaman Institute of Technology',
        appId: 'APP-2026-AICTE-4897',
        district: 'Solapur (WRO)',
        claim: 'Dr. R. Sharma · Full-Time HOD (CSE)',
        sourceDoc: 'FACULTY_MASTER_LIST · p.4',
      },
    ],
    nodes: [
      { id: 'n1', label: 'Apex Institute', sublabel: 'Pune · APP-4891', kind: 'institution', x: 18, y: 24 },
      { id: 'n2', label: 'Vardhaman Tech', sublabel: 'Solapur · APP-4897', kind: 'institution', x: 18, y: 76 },
      { id: 'e1', label: 'Dr. R. Sharma', sublabel: 'Hash 9a8f..7e2b', kind: 'entity', x: 54, y: 50 },
      { id: 'r1', label: 'EPF + AISHE', sublabel: 'Active Dual Roll', kind: 'registry', x: 84, y: 50 },
    ],
    edges: [
      { from: 'n1', to: 'e1', label: 'Declared FT', flagged: true },
      { from: 'n2', to: 'e1', label: 'Duplicate Claim', flagged: true },
      { from: 'e1', to: 'r1', label: 'UAN Match', flagged: true },
    ],
  },
  {
    id: 'cluster-noc',
    category: 'certificate',
    code: 'CC-NOC-02',
    title: 'Shared Fire Safety NOC Serial Number',
    severity: 'alert',
    severityLabel: 'Serial Collision',
    saltedHash: 'sha256:4b12e90a...19c4',
    clause: 'AICTE APH 2024–2027 · Cl. 6.1 (Fire Safety)',
    summary:
      'Identical State Fire Services certificate serial #FS-8812 appears in two distinct applications submitted within 48 hours.',
    registries: ['State Fire Portal', 'QR Keyring', 'EOA Directory'],
    filings: [
      {
        institution: 'Trinity Polytechnic Institute',
        appId: 'APP-2026-AICTE-4892',
        district: 'Nashik (WRO)',
        claim: 'Fire NOC #FS-8812 · Valid thru 2027',
        sourceDoc: 'FIRE_SAFETY_NOC · p.1',
      },
      {
        institution: 'Deccan College of Engineering',
        appId: 'APP-2026-AICTE-4895',
        district: 'Kolhapur (WRO)',
        claim: 'Fire NOC #FS-8812 · Valid thru 2027',
        sourceDoc: 'FIRE_SAFETY_NOC · p.1',
      },
    ],
    nodes: [
      { id: 'n1', label: 'Trinity Poly', sublabel: 'Nashik · APP-4892', kind: 'institution', x: 18, y: 24 },
      { id: 'n2', label: 'Deccan Engg', sublabel: 'Kolhapur · APP-4895', kind: 'institution', x: 18, y: 76 },
      { id: 'e1', label: 'NOC #FS-8812', sublabel: 'Hash 4b12..19c4', kind: 'entity', x: 54, y: 50 },
      { id: 'r1', label: 'Fire Registry', sublabel: 'Issued to Nashik', kind: 'registry', x: 84, y: 50 },
    ],
    edges: [
      { from: 'n1', to: 'e1', label: 'Original Holder' },
      { from: 'n2', to: 'e1', label: 'Serial Collision', flagged: true },
      { from: 'e1', to: 'r1', label: 'Issuer Verified' },
    ],
  },
  {
    id: 'cluster-land',
    category: 'land',
    code: 'CC-LND-03',
    title: 'Overlapping Revenue Survey Parcel',
    severity: 'review',
    severityLabel: 'Needs Review',
    saltedHash: 'sha256:7d31c88e...55a1',
    clause: 'AICTE APH 2024–2027 · Cl. 4.1 (Contiguous Land)',
    summary:
      'GIS cadastre parcel Survey No. 12-B is cited toward the 2.5-acre contiguous threshold by two sister institutions under the same trust.',
    registries: ['MahaBhulekh GIS', 'Sub-Registrar', 'Trust Registry'],
    filings: [
      {
        institution: 'Saraswati School of Management',
        appId: 'APP-2026-AICTE-4894',
        district: 'Aurangabad (WRO)',
        claim: 'Survey Plot 12-B · 3.10 Acres',
        sourceDoc: 'LAND_SALE_DEED · p.3',
      },
      {
        institution: 'Saraswati Polytechnic Wing',
        appId: 'APP-2026-AICTE-4903',
        district: 'Aurangabad (WRO)',
        claim: 'Survey Plot 12-B · 2.50 Acres',
        sourceDoc: 'LAND_LEASE_DEED · p.2',
      },
    ],
    nodes: [
      { id: 'n1', label: 'Saraswati Mgmt', sublabel: 'APP-4894', kind: 'institution', x: 18, y: 24 },
      { id: 'n2', label: 'Saraswati Poly', sublabel: 'APP-4903', kind: 'institution', x: 18, y: 76 },
      { id: 'e1', label: 'Survey Plot 12-B', sublabel: 'Hash 7d31..55a1', kind: 'entity', x: 54, y: 50 },
      { id: 'r1', label: 'Cadastre GIS', sublabel: '3.10 Ac Total', kind: 'registry', x: 84, y: 50 },
    ],
    edges: [
      { from: 'n1', to: 'e1', label: 'Same Trust' },
      { from: 'n2', to: 'e1', label: 'Shared Parcel', flagged: true },
      { from: 'e1', to: 'r1', label: 'Area Check', flagged: true },
    ],
  },
  {
    id: 'cluster-clean',
    category: 'clean',
    code: 'CC-VER-04',
    title: 'Zero Overlap · Cryptographically Isolated',
    severity: 'clean',
    severityLabel: 'Verified Unique',
    saltedHash: 'sha256:1f09a44d...88e0',
    clause: 'AICTE APH 2024–2027 · Full Statutory Check',
    summary:
      'All 48 faculty hashes, PKCS#7 land deeds, and Fire NOCs resolve uniquely to this campus across state and national directories.',
    registries: ['AISHE Roster', 'CCA India PKCS#7', 'MahaBhulekh GIS'],
    filings: [
      {
        institution: 'Pioneer College of Pharmacy',
        appId: 'APP-2026-AICTE-4893',
        district: 'Nagpur (WRO)',
        claim: '48 Unique Faculty · 9.61 Contiguous Acres',
        sourceDoc: 'SIGNED_DOSSIER · E5',
      },
      {
        institution: 'National & State Registries',
        appId: '0 COLLISIONS',
        district: 'All WRO Districts',
        claim: 'No overlapping claims found across 2024–2027',
        sourceDoc: 'CROSS_CHECK_INDEX',
      },
    ],
    nodes: [
      { id: 'n1', label: 'Pioneer Pharmacy', sublabel: 'Nagpur · APP-4893', kind: 'institution', x: 20, y: 50 },
      { id: 'e1', label: '48 Faculty + Deed', sublabel: 'Hash 1f09..88e0', kind: 'entity', x: 54, y: 50 },
      { id: 'r1', label: 'All Registries', sublabel: 'Zero Conflicts', kind: 'registry', x: 85, y: 50 },
    ],
    edges: [
      { from: 'n1', to: 'e1', label: 'E5 Signed' },
      { from: 'e1', to: 'r1', label: 'Unique Match' },
    ],
  },
];

const CATEGORY_TABS: { id: SignalCategory; label: string }[] = [
  { id: 'all', label: 'All Signals' },
  { id: 'faculty', label: 'Faculty Overlap' },
  { id: 'certificate', label: 'Shared NOC' },
  { id: 'land', label: 'Land Parcel' },
  { id: 'clean', label: 'Verified Clean' },
];

const SEVERITY_STYLE: Record<
  SignalSeverity,
  { fg: string; bg: string; dot: string; border: string }
> = {
  alert: {
    fg: '#b4232a',
    bg: '#fdebec',
    dot: '#e5484d',
    border: 'rgba(229, 72, 77, 0.28)',
  },
  review: {
    fg: '#8a5a00',
    bg: '#fdf4d6',
    dot: '#d9a106',
    border: 'rgba(217, 161, 6, 0.28)',
  },
  clean: {
    fg: '#12723a',
    bg: '#e7f6ec',
    dot: '#1fa055',
    border: 'rgba(31, 160, 85, 0.28)',
  },
};

interface CrossCheckSectionProps {
  onInspectWorkspace?: () => void;
}

export const CrossCheckSection: React.FC<CrossCheckSectionProps> = ({
  onInspectWorkspace,
}) => {
  const reducedMotion = !!useReducedMotion();
  const [category, setCategory] = useState<SignalCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClusterId, setSelectedClusterId] = useState<string>(CROSS_CHECK_CLUSTERS[0].id);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [recheckRunning, setRecheckRunning] = useState(false);
  const [recheckDoneId, setRecheckDoneId] = useState<string | null>(null);

  const filteredClusters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CROSS_CHECK_CLUSTERS.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.saltedHash.toLowerCase().includes(q) ||
        c.filings.some(
          (f) =>
            f.institution.toLowerCase().includes(q) ||
            f.claim.toLowerCase().includes(q) ||
            f.appId.toLowerCase().includes(q),
        )
      );
    });
  }, [category, searchQuery]);

  const activeCluster = useMemo(
    () =>
      filteredClusters.find((c) => c.id === selectedClusterId) ??
      filteredClusters[0] ??
      CROSS_CHECK_CLUSTERS[0],
    [filteredClusters, selectedClusterId],
  );

  const sev = SEVERITY_STYLE[activeCluster.severity];

  const handleSelectCluster = (id: string) => {
    setSelectedClusterId(id);
    setActiveNodeId(null);
    setRecheckDoneId(null);
  };

  const handleRunLiveCheck = () => {
    if (recheckRunning) return;
    setRecheckRunning(true);
    setRecheckDoneId(null);
    window.setTimeout(() => {
      setRecheckRunning(false);
      setRecheckDoneId(activeCluster.id);
    }, 600);
  };

  return (
    <section
      id="cross-check"
      aria-labelledby="cross-check-heading"
      className="relative w-full scroll-mt-20 bg-[#fbf8f5] py-16 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-8 lg:px-12">
        {/* Section Hero Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3ecff] px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#551cb8]">
              <Fingerprint className="h-3.5 w-3.5 text-[#7428ea]" />
              Cross-Application Deduplication
            </span>
            <h2
              id="cross-check-heading"
              className="mt-3 font-display text-3xl sm:text-[42px] lg:text-[44px] font-extrabold leading-[1.08] tracking-[-0.032em] text-[#1c1622]"
            >
              Every shared faculty, NOC & parcel{' '}
              <span className="text-[#7428ea]">cross-checked</span> across filings.
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#5c5468] max-w-2xl">
              Identifiers are salted and hashed into a bipartite integrity graph. Overlaps surface
              as explainable review indicators—never automatic rejections.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            {[
              { value: '330', label: 'Faculty Hashes' },
              { value: '7', label: 'Flagged Links' },
              { value: 'SHA-256', label: 'Salted Index' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#ece4e5] bg-white px-4 py-3 shadow-[0_6px_18px_rgba(28,22,34,0.03)]"
              >
                <div className="font-display text-lg sm:text-xl font-extrabold text-[#1c1622]">
                  {stat.value}
                </div>
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6f6679]">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Filter Bar + Search */}
        <div className="mb-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Cross-check signal categories"
          >
            {CATEGORY_TABS.map((tab) => {
              const isSelected = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setCategory(tab.id)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#7428ea] text-white shadow-[0_4px_14px_rgba(116,40,234,0.28)]'
                      : 'bg-white text-[#4a4252] border border-[#e6deec] hover:border-[#ba99ff] hover:text-[#1c1622]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7c7288]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter institution, NOC, or hash..."
              aria-label="Filter cross-check signals"
              className="w-full rounded-full border border-[#e6deec] bg-white pl-10 pr-4 py-2 text-xs font-medium text-[#1c1622] placeholder:text-[#8b8299] focus:border-[#7428ea] focus:outline-none focus:ring-2 focus:ring-[#7428ea]/15"
            />
          </div>
        </div>

        {/* Main 2-Column Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT STAGE (7 cols): Localized Gradient Backdrop + Live SVG Entity Graph + Cluster Strip */}
          <div className="lg:col-span-7 space-y-5">
            <div className="relative rounded-[32px] p-5 sm:p-7 overflow-hidden border border-white/80 shadow-[0_20px_50px_rgba(28,22,34,0.06)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(132deg, rgba(235, 224, 255, 0.85) 0%, rgba(245, 238, 255, 0.72) 50%, rgba(255, 225, 201, 0.74) 100%)',
                }}
              >
                <div
                  className="absolute -top-16 -left-12 h-64 w-64 rounded-full blur-3xl opacity-55"
                  style={{ background: 'rgba(139, 61, 255, 0.20)' }}
                />
                <div
                  className="absolute -bottom-16 -right-10 h-64 w-64 rounded-full blur-3xl opacity-65"
                  style={{ background: 'rgba(255, 196, 158, 0.36)' }}
                />
                <div
                  className="absolute inset-0 opacity-[0.22]"
                  style={{
                    backgroundImage:
                      'radial-gradient(rgba(116, 40, 234, 0.32) 1px, transparent 1px)',
                    backgroundSize: '18px 18px',
                  }}
                />
              </div>

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#7428ea] shadow-xs">
                    <GitCompareArrows className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#551cb8]">
                      {activeCluster.code} · Bipartite Graph
                    </p>
                    <h3 className="font-display text-base sm:text-lg font-extrabold text-[#1c1622]">
                      {activeCluster.title}
                    </h3>
                  </div>
                </div>

                <span
                  style={{ backgroundColor: sev.bg, color: sev.fg, borderColor: sev.border }}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10.5px] font-bold"
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: sev.dot }} />
                  {activeCluster.severityLabel}
                </span>
              </div>

              {/* Interactive SVG Entity Relationship Canvas */}
              <div className="relative z-10 h-[310px] sm:h-[340px] w-full rounded-2xl border border-white/90 bg-white/92 backdrop-blur-sm shadow-[0_12px_32px_rgba(28,22,34,0.06)] overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeCluster.id}
                    initial={reducedMotion ? false : { opacity: 0, scale: 0.985 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reducedMotion ? undefined : { opacity: 0, scale: 0.985 }}
                    transition={{ duration: 0.25 }}
                    className="relative h-full w-full"
                  >
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      {activeCluster.edges.map((edge, idx) => {
                        const s = activeCluster.nodes.find((n) => n.id === edge.from);
                        const t = activeCluster.nodes.find((n) => n.id === edge.to);
                        if (!s || !t) return null;
                        const mx = (s.x + t.x) / 2;
                        const d = `M ${s.x} ${s.y} C ${mx} ${s.y}, ${mx} ${t.y}, ${t.x} ${t.y}`;
                        const stroke = edge.flagged ? '#e5484d' : '#7428ea';

                        return (
                          <g key={`${activeCluster.id}-edge-${idx}`}>
                            <motion.path
                              d={d}
                              fill="none"
                              stroke={stroke}
                              strokeWidth={edge.flagged ? 2 : 1.5}
                              vectorEffect="non-scaling-stroke"
                              strokeDasharray={edge.flagged ? '5 4' : undefined}
                              initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
                              animate={{ pathLength: 1, opacity: edge.flagged ? 0.85 : 0.45 }}
                              transition={{ duration: 0.55, delay: idx * 0.08 }}
                            />
                          </g>
                        );
                      })}
                    </svg>

                    {activeCluster.edges.map((edge, idx) => {
                      const s = activeCluster.nodes.find((n) => n.id === edge.from);
                      const t = activeCluster.nodes.find((n) => n.id === edge.to);
                      if (!s || !t) return null;
                      const lx = (s.x + t.x) / 2;
                      const ly = (s.y + t.y) / 2;
                      return (
                        <span
                          key={`elabel-${activeCluster.id}-${idx}`}
                          style={{ left: `${lx}%`, top: `${ly}%` }}
                          className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2 py-0.5 font-mono text-[9px] font-bold shadow-xs border ${
                            edge.flagged
                              ? 'bg-[#fdebec] text-[#b4232a] border-[#f9c9cc]'
                              : 'bg-[#f3ecff] text-[#551cb8] border-[#e2d3ff]'
                          }`}
                        >
                          {edge.label}
                        </span>
                      );
                    })}

                    {activeCluster.nodes.map((node, idx) => {
                      const isNodeSelected = activeNodeId === node.id;
                      const Icon =
                        node.kind === 'institution'
                          ? Building2
                          : node.kind === 'registry'
                            ? ShieldCheck
                            : activeCluster.category === 'faculty'
                              ? Users
                              : activeCluster.category === 'land'
                                ? MapPin
                                : FileWarning;

                      return (
                        <motion.button
                          key={node.id}
                          type="button"
                          onClick={() => setActiveNodeId(isNodeSelected ? null : node.id)}
                          initial={reducedMotion ? false : { opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: isNodeSelected ? 1.05 : 1 }}
                          transition={{ duration: 0.25, delay: idx * 0.06 }}
                          style={{ left: `${node.x}%`, top: `${node.y}%` }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 rounded-2xl border bg-white px-3 py-2 text-left shadow-[0_8px_22px_rgba(28,22,34,0.08)] transition-all cursor-pointer focus:outline-none ${
                            isNodeSelected
                              ? 'border-[#7428ea] ring-2 ring-[#7428ea]/20'
                              : 'border-[#e6deec] hover:border-[#ba99ff]'
                          }`}
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                              node.kind === 'entity'
                                ? activeCluster.severity === 'clean'
                                  ? 'bg-[#e7f6ec] text-[#12723a]'
                                  : 'bg-[#fdebec] text-[#b4232a]'
                                : 'bg-[#f3ecff] text-[#7428ea]'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <span className="min-w-0">
                            <span className="block whitespace-nowrap text-[11px] font-bold text-[#1c1622]">
                              {node.label}
                            </span>
                            <span className="block whitespace-nowrap font-mono text-[9px] text-[#6f6679]">
                              {node.sublabel}
                            </span>
                          </span>
                        </motion.button>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Cluster Switcher Pills */}
              <div className="relative z-10 mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredClusters.length === 0 ? (
                  <div className="sm:col-span-2 rounded-xl bg-white/90 p-4 text-center text-xs text-[#5c5468]">
                    No cross-check signals match "{searchQuery}".
                  </div>
                ) : (
                  filteredClusters.map((c) => {
                    const isSelected = c.id === activeCluster.id;
                    const cSev = SEVERITY_STYLE[c.severity];
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectCluster(c.id)}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#7428ea] bg-white shadow-[0_8px_22px_rgba(116,40,234,0.12)]'
                            : 'border-white/80 bg-white/75 hover:bg-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: cSev.dot }}
                            />
                            <span className="font-mono text-[10px] font-bold text-[#6f6679]">
                              {c.code}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs font-bold text-[#1c1622]">
                            {c.title}
                          </p>
                        </div>
                        <ArrowRight
                          className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                            isSelected ? 'text-[#7428ea] translate-x-0.5' : 'text-[#8b8299]'
                          }`}
                        />
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* RIGHT STAGE (5 cols): Case Comparison & Live Cross-Registry Check */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-3xl border border-[#ece4e5] bg-white p-6 shadow-[0_14px_38px_rgba(28,22,34,0.05)] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-[#f3ecff] px-3 py-1 font-mono text-[10.5px] font-bold text-[#551cb8]">
                  {activeCluster.clause}
                </span>
                <span className="font-mono text-[10.5px] text-[#6f6679]">
                  {activeCluster.saltedHash}
                </span>
              </div>

              <div>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#1c1622]">
                  {activeCluster.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5c5468]">
                  {activeCluster.summary}
                </p>
              </div>

              <div className="space-y-2.5">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#6f6679]">
                  Matched Submission Records
                </p>
                {activeCluster.filings.map((f, idx) => (
                  <div
                    key={`${activeCluster.id}-filing-${idx}`}
                    className="rounded-2xl border border-[#ece4e5] bg-[#fbf8f5]/80 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1c1622]">{f.institution}</span>
                      <span className="font-mono text-[10px] font-semibold text-[#7428ea]">
                        {f.appId}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#4a4252]">{f.claim}</p>
                    <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#6f6679]">
                      <span>{f.district}</span>
                      <span>{f.sourceDoc}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#ece4e5] space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeCluster.registries.map((reg) => (
                    <span
                      key={reg}
                      className="inline-flex items-center gap-1 rounded-full border border-[#e6deec] bg-[#faf7fc] px-2.5 py-1 font-mono text-[10px] font-semibold text-[#4a4252]"
                    >
                      <CheckCircle2 className="h-3 w-3 text-[#7428ea]" />
                      {reg}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleRunLiveCheck}
                    disabled={recheckRunning}
                    className="inline-flex items-center gap-2 rounded-full bg-[#7428ea] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#5d1fc2] disabled:opacity-60 transition-all cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${recheckRunning ? 'animate-spin' : ''}`}
                    />
                    <span>{recheckRunning ? 'Reconciling hashes…' : 'Run Live Hash Check'}</span>
                  </button>

                  {onInspectWorkspace && (
                    <button
                      type="button"
                      onClick={onInspectWorkspace}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#7428ea] hover:text-[#5d1fc2] cursor-pointer"
                    >
                      <span>Inspect in workspace</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {recheckDoneId === activeCluster.id && (
                  <motion.div
                    initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2 rounded-xl border border-[#e2d3ff] bg-[#f3ecff] px-3 py-2 text-xs font-medium text-[#47198f]"
                  >
                    {activeCluster.severity === 'clean' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#12723a]" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0 text-[#7428ea]" />
                    )}
                    <span>
                      Reconciled against {activeCluster.registries.join(', ')} — indicator confirmed
                      for officer review.
                    </span>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
