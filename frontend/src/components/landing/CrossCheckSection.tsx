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
  detail: string;
  kind: 'institution' | 'entity' | 'registry';
}

interface CrossCheckCluster {
  id: string;
  category: Exclude<SignalCategory, 'all'>;
  shortLabel: string;
  title: string;
  bridgeLabel: string;
  hubBadge: string;
  severity: SignalSeverity;
  severityLabel: string;
  clause: string;
  registries: string[];
  institutions: GraphNode[];
  entity: GraphNode;
  registry: GraphNode;
  flagged: boolean;
}

const CROSS_CHECK_CLUSTERS: CrossCheckCluster[] = [
  {
    id: 'cluster-faculty',
    category: 'faculty',
    shortLabel: 'Faculty',
    title: 'Same Faculty at 2 Campuses',
    bridgeLabel: '142 km apart',
    hubBadge: '2× Full-Time',
    severity: 'alert',
    severityLabel: 'Overlap Detected',
    clause: 'Faculty Rule · 7.1',
    registries: ['National Faculty List', 'Payroll Records'],
    institutions: [
      {
        id: 'n1',
        label: 'Apex Institute',
        sublabel: 'Pune · Full-Time Prof',
        detail: 'Listed Dr. R. Sharma as Full-Time Professor.',
        kind: 'institution',
      },
      {
        id: 'n2',
        label: 'Vardhaman Tech',
        sublabel: 'Solapur · Full-Time HOD',
        detail: 'Also listed Dr. R. Sharma as Full-Time HOD.',
        kind: 'institution',
      },
    ],
    entity: {
      id: 'e1',
      label: 'Dr. R. Sharma',
      sublabel: '1 Person · 2 Campuses',
      detail: 'Same faculty profile claimed full-time at both campuses.',
      kind: 'entity',
    },
    registry: {
      id: 'r1',
      label: 'Govt. Faculty List',
      sublabel: '2 Active Jobs Found',
      detail: 'Confirmed against National Faculty List & Payroll Records.',
      kind: 'registry',
    },
    flagged: true,
  },
  {
    id: 'cluster-noc',
    category: 'certificate',
    shortLabel: 'Fire NOC',
    title: 'Same Fire NOC Used Twice',
    bridgeLabel: '290 km apart',
    hubBadge: '2× Same Serial',
    severity: 'alert',
    severityLabel: 'Duplicate Serial',
    clause: 'Fire Safety · 6.1',
    registries: ['State Fire Dept.', 'College Directory'],
    institutions: [
      {
        id: 'n1',
        label: 'Trinity Poly',
        sublabel: 'Nashik · Original',
        detail: 'Submitted Fire NOC #FS-8812.',
        kind: 'institution',
      },
      {
        id: 'n2',
        label: 'Deccan Engg',
        sublabel: 'Kolhapur · Duplicate',
        detail: 'Uploaded the exact same Fire NOC #FS-8812.',
        kind: 'institution',
      },
    ],
    entity: {
      id: 'e1',
      label: 'NOC #FS-8812',
      sublabel: '1 Certificate · 2 Colleges',
      detail: 'Same Fire Safety certificate serial used by both colleges.',
      kind: 'entity',
    },
    registry: {
      id: 'r1',
      label: 'State Fire Dept.',
      sublabel: 'Issued to Nashik Only',
      detail: 'State Fire Dept. issued #FS-8812 only to Nashik.',
      kind: 'registry',
    },
    flagged: true,
  },
  {
    id: 'cluster-land',
    category: 'land',
    shortLabel: 'Land Plot',
    title: 'Same Land Plot Claimed Twice',
    bridgeLabel: 'Same Plot',
    hubBadge: '2× Claimed',
    severity: 'review',
    severityLabel: 'Shared Parcel',
    clause: 'Land Rule · 4.1',
    registries: ['State Land Records', 'Property Registrar'],
    institutions: [
      {
        id: 'n1',
        label: 'Saraswati Mgmt',
        sublabel: 'Claims 3.10 Acres',
        detail: 'Counts Survey Plot 12-B (3.10 Acres).',
        kind: 'institution',
      },
      {
        id: 'n2',
        label: 'Saraswati Poly',
        sublabel: 'Claims 2.50 Acres',
        detail: 'Also counts Survey Plot 12-B (2.50 Acres).',
        kind: 'institution',
      },
    ],
    entity: {
      id: 'e1',
      label: 'Survey Plot 12-B',
      sublabel: '1 Plot · 2 Colleges',
      detail: 'Both colleges count the same land parcel toward minimum area.',
      kind: 'entity',
    },
    registry: {
      id: 'r1',
      label: 'State Land Records',
      sublabel: '3.10 Acres Total',
      detail: 'Plot 12-B is 3.10 acres total — not 5.60 acres.',
      kind: 'registry',
    },
    flagged: true,
  },
  {
    id: 'cluster-clean',
    category: 'clean',
    shortLabel: 'Verified',
    title: 'No Overlaps Found',
    bridgeLabel: '',
    hubBadge: 'Unique ✓',
    severity: 'clean',
    severityLabel: 'Verified Clean',
    clause: 'Full Check',
    registries: ['National Faculty List', 'State Land Records'],
    institutions: [
      {
        id: 'n1',
        label: 'Pioneer Pharmacy',
        sublabel: 'Nagpur · 48 Faculty',
        detail: 'Submitted 48 faculty, land deeds, and Fire NOCs.',
        kind: 'institution',
      },
    ],
    entity: {
      id: 'e1',
      label: 'All Records Unique',
      sublabel: '0 Duplicates Found',
      detail: 'No staff, certificates, or land appear in any other filing.',
      kind: 'entity',
    },
    registry: {
      id: 'r1',
      label: 'Official Records',
      sublabel: 'Verified Clean',
      detail: 'Cleared across National Faculty List & State Land Records.',
      kind: 'registry',
    },
    flagged: false,
  },
];

const CATEGORY_TABS: { id: SignalCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'faculty', label: 'Faculty' },
  { id: 'certificate', label: 'Shared NOC' },
  { id: 'land', label: 'Land' },
  { id: 'clean', label: 'Verified Clean' },
];

const SEVERITY_STYLE: Record<
  SignalSeverity,
  { fg: string; bg: string; dot: string; border: string }
> = {
  alert: {
    fg: '#551cb8',
    bg: '#f3ecff',
    dot: '#7428ea',
    border: 'rgba(116, 40, 234, 0.28)',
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
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [recheckRunning, setRecheckRunning] = useState(false);
  const [recheckDoneId, setRecheckDoneId] = useState<string | null>(null);

  const filteredClusters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CROSS_CHECK_CLUSTERS.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.shortLabel.toLowerCase().includes(q) ||
        c.institutions.some(
          (inst) =>
            inst.label.toLowerCase().includes(q) || inst.sublabel.toLowerCase().includes(q),
        ) ||
        c.entity.label.toLowerCase().includes(q)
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
    setHoveredNodeId(null);
    setRecheckDoneId(null);
  };

  const handleRunLiveCheck = () => {
    if (recheckRunning) return;
    setRecheckRunning(true);
    setRecheckDoneId(null);
    window.setTimeout(() => {
      setRecheckRunning(false);
      setRecheckDoneId(activeCluster.id);
    }, 500);
  };

  const EntityIcon =
    activeCluster.category === 'faculty'
      ? Users
      : activeCluster.category === 'land'
        ? MapPin
        : FileWarning;

  const hasTwoInstitutions = activeCluster.institutions.length === 2;
  const strokeColor = activeCluster.flagged ? '#7428ea' : '#1fa055';

  const isPathHighlighted = (nodeId: string) => {
    if (!hoveredNodeId) return true;
    if (hoveredNodeId === 'e1' || hoveredNodeId === 'r1') return true;
    return hoveredNodeId === nodeId;
  };

  const renderNodeCard = (node: GraphNode, Icon: React.ElementType) => {
    const isNodeHovered = hoveredNodeId === node.id;
    const isEntityHub = node.kind === 'entity';
    const isConnectedToHover =
      !hoveredNodeId ||
      hoveredNodeId === node.id ||
      hoveredNodeId === 'e1' ||
      node.kind === 'entity' ||
      node.kind === 'registry';

    const kindLabel =
      node.kind === 'institution'
        ? 'COLLEGE FILING'
        : node.kind === 'entity'
          ? 'SHARED ITEM'
          : 'OFFICIAL CHECK';

    return (
      <div
        key={node.id}
        className="relative"
        onMouseEnter={() => setHoveredNodeId(node.id)}
        onMouseLeave={() => setHoveredNodeId((prev) => (prev === node.id ? null : prev))}
      >
        <AnimatePresence>
          {isNodeHovered && (
            <motion.div
              role="tooltip"
              initial={reducedMotion ? false : { opacity: 0, y: 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 6, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-3 z-30 w-64 sm:w-72 rounded-2xl border border-[#7428ea] bg-white p-4 text-left shadow-[0_14px_34px_rgba(116,40,234,0.16)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#7428ea] text-white">
                    <Icon className="h-3 w-3" />
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#551cb8]">
                    {kindLabel}
                  </span>
                </div>
                <span className="h-2 w-2 rounded-full bg-[#7428ea]" />
              </div>

              <p className="mt-2 text-sm font-extrabold text-[#1c1622]">{node.label}</p>

              <div className="my-2.5 border-t border-[#ece4e5]" />

              <p className="text-xs leading-relaxed text-[#4a4252]">{node.detail}</p>

              <div className="mt-2.5 flex items-start gap-1.5 text-[11px] text-[#4a4252]">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7428ea]" />
                <span>
                  <strong className="text-[#7428ea]">Check:</strong> {node.sublabel}
                </span>
              </div>

              <span
                aria-hidden="true"
                className="absolute top-full left-1/2 -translate-x-1/2 -mt-[1px] h-3 w-3 rotate-45 border-r border-b border-[#7428ea] bg-white"
              />
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onFocus={() => setHoveredNodeId(node.id)}
          onBlur={() => setHoveredNodeId((prev) => (prev === node.id ? null : prev))}
          className={`relative z-10 w-full flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition-all cursor-default focus:outline-none ${
            !isConnectedToHover ? 'opacity-45' : 'opacity-100'
          } ${
            isEntityHub && activeCluster.flagged
              ? 'border-2 border-[#7428ea] bg-[#faf7ff] shadow-[0_10px_28px_rgba(116,40,234,0.16)]'
              : isNodeHovered
                ? 'border-[#7428ea] bg-white ring-2 ring-[#7428ea]/20 shadow-[0_10px_26px_rgba(116,40,234,0.14)] scale-[1.02]'
                : activeCluster.flagged && node.kind === 'institution'
                  ? 'border-[#d6c2ff] bg-white shadow-[0_6px_20px_rgba(116,40,234,0.08)] hover:border-[#7428ea]'
                  : 'border-[#e6deec] bg-white shadow-[0_6px_18px_rgba(28,22,34,0.06)] hover:border-[#ba99ff]'
          }`}
        >
          <span
            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              isEntityHub
                ? activeCluster.severity === 'clean'
                  ? 'bg-[#e7f6ec] text-[#12723a]'
                  : 'bg-[#7428ea] text-white'
                : 'bg-[#f3ecff] text-[#7428ea]'
            }`}
          >
            <Icon className="h-4 w-4" />
            {isEntityHub && activeCluster.flagged && !reducedMotion && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 flex h-3 w-3"
              >
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#7428ea] opacity-60" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-[#7428ea] border-2 border-white" />
              </span>
            )}
          </span>

          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-extrabold text-[#1c1622] leading-snug">
                {node.label}
              </span>
              {isEntityHub && (
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    activeCluster.flagged
                      ? 'bg-[#7428ea] text-white'
                      : 'bg-[#e7f6ec] text-[#12723a]'
                  }`}
                >
                  {activeCluster.hubBadge}
                </span>
              )}
            </span>
            <span className="block text-[11px] text-[#6f6679] leading-snug mt-0.5">
              {node.sublabel}
            </span>
          </span>
        </button>
      </div>
    );
  };

  return (
    <section
      id="cross-check"
      aria-labelledby="cross-check-heading"
      className="relative w-full scroll-mt-28 bg-[#fbf8f5] pt-24 pb-16 sm:pt-28 sm:pb-24"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3ecff] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#551cb8]">
              <Fingerprint className="h-3.5 w-3.5 text-[#7428ea]" />
              Cross-Check
            </span>
            <h2
              id="cross-check-heading"
              className="mt-3 font-display text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight text-[#1c1622]"
            >
              Every shared faculty, NOC & parcel{' '}
              <span className="text-[#7428ea]">cross-checked</span> across filings.
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#5c5468]">
              Spots duplicate staff, certificates, or land across applications for human review.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            {[
              { value: '330', label: 'Faculty Checked' },
              { value: '7', label: 'Flagged Links' },
              { value: '0', label: 'Auto-Rejects' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#ece4e5] bg-white px-4 py-3 shadow-[0_4px_14px_rgba(28,22,34,0.03)]"
              >
                <div className="font-display text-lg sm:text-xl font-extrabold text-[#1c1622]">
                  {stat.value}
                </div>
                <div className="text-[11px] font-medium text-[#6f6679]">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Filter Bar + Search */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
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
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${isSelected
                    ? 'bg-[#7428ea] text-white shadow-[0_4px_14px_rgba(116,40,234,0.28)]'
                    : 'bg-white text-[#4a4252] border border-[#e6deec] hover:border-[#ba99ff] hover:text-[#1c1622]'
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7c7288]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search college or city..."
              aria-label="Filter cross-check signals"
              className="w-full rounded-full border border-[#e6deec] bg-white pl-10 pr-4 py-2 text-xs font-medium text-[#1c1622] placeholder:text-[#8b8299] focus:border-[#7428ea] focus:outline-none focus:ring-2 focus:ring-[#7428ea]/15"
            />
          </div>
        </div>

        {/* Full-Width Dynamic Visual Stage */}
        <div className="relative rounded-3xl p-6 sm:p-8 border border-white/80 shadow-[0_16px_40px_rgba(28,22,34,0.06)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-3xl"
            style={{
              background:
                'linear-gradient(132deg, rgba(235, 224, 255, 0.85) 0%, rgba(245, 238, 255, 0.72) 50%, rgba(255, 225, 201, 0.74) 100%)',
            }}
          />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#7428ea] shadow-xs">
                <GitCompareArrows className="h-4.5 w-4.5" />
              </span>
              <div>
                <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#1c1622]">
                  {activeCluster.title}
                </h3>
                <p className="text-xs text-[#5c5468]">{activeCluster.clause}</p>
              </div>
            </div>

            <span
              style={{ backgroundColor: sev.bg, color: sev.fg, borderColor: sev.border }}
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold"
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: sev.dot }} />
              {activeCluster.severityLabel}
            </span>
          </div>

          {/* Visual-First Interactive Graph Card */}
          <div className="relative z-20 rounded-2xl border border-white/90 bg-white/95 backdrop-blur-sm shadow-[0_10px_28px_rgba(28,22,34,0.05)] p-5 sm:p-8 space-y-5">
            {/* Column Labels */}
            <div className="hidden sm:grid grid-cols-3 gap-10 px-1 text-[11px] font-bold uppercase tracking-wider text-[#8b8299]">
              <span>Colleges</span>
              <span className="text-center">Shared Item</span>
              <span className="text-right">Official Check</span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeCluster.id}
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="relative min-h-[220px] sm:min-h-[240px] flex items-center"
              >
                {/* Animated Desktop Connector Lines + Traveling Signal Pulses */}
                <svg
                  viewBox="0 0 600 200"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none hidden sm:block absolute inset-0 h-full w-full"
                >
                  {hasTwoInstitutions ? (
                    <>
                      <motion.path
                        d="M 176 44 C 208 44, 200 100, 224 100"
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={hoveredNodeId === 'n1' ? 3 : 2.2}
                        strokeDasharray="6 4"
                        initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
                        animate={{
                          pathLength: 1,
                          opacity: isPathHighlighted('n1') ? 0.88 : 0.25,
                        }}
                        transition={{ duration: 0.45 }}
                      />
                      <motion.path
                        d="M 176 156 C 208 156, 200 100, 224 100"
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={hoveredNodeId === 'n2' ? 3 : 2.2}
                        strokeDasharray="6 4"
                        initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
                        animate={{
                          pathLength: 1,
                          opacity: isPathHighlighted('n2') ? 0.88 : 0.25,
                        }}
                        transition={{ duration: 0.45, delay: 0.1 }}
                      />
                      {!reducedMotion && (
                        <>
                          <circle r="3.5" fill={strokeColor}>
                            <animateMotion
                              dur="2s"
                              repeatCount="indefinite"
                              path="M 176 44 C 208 44, 200 100, 224 100"
                            />
                          </circle>
                          <circle r="3.5" fill={strokeColor}>
                            <animateMotion
                              dur="2s"
                              begin="0.5s"
                              repeatCount="indefinite"
                              path="M 176 156 C 208 156, 200 100, 224 100"
                            />
                          </circle>
                        </>
                      )}
                    </>
                  ) : (
                    <motion.path
                      d="M 176 100 L 224 100"
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth="2.4"
                      initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 0.75 }}
                      transition={{ duration: 0.4 }}
                    />
                  )}
                  <motion.path
                    d="M 376 100 L 424 100"
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="2.4"
                    strokeDasharray={activeCluster.flagged ? '6 4' : undefined}
                    initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
                    animate={{
                      pathLength: 1,
                      opacity: activeCluster.flagged ? 0.88 : 0.75,
                    }}
                    transition={{ duration: 0.45, delay: 0.18 }}
                  />
                  {!reducedMotion && (
                    <circle r="3.5" fill={strokeColor}>
                      <animateMotion
                        dur="1.8s"
                        repeatCount="indefinite"
                        path="M 376 100 L 424 100"
                      />
                    </circle>
                  )}
                </svg>

                <div className="relative z-10 w-full grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-10 items-center">
                  {/* Column 1: Campuses + Visual Distance/Collision Bridge */}
                  <div className="flex flex-col gap-3">
                    {renderNodeCard(activeCluster.institutions[0], Building2)}

                    {hasTwoInstitutions && (
                      <div className="flex items-center justify-center">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2d3ff] bg-[#f8f4ff] px-3 py-0.5 text-[10px] font-bold text-[#551cb8]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#7428ea]" />
                          {activeCluster.bridgeLabel}
                        </span>
                      </div>
                    )}

                    {hasTwoInstitutions &&
                      renderNodeCard(activeCluster.institutions[1], Building2)}
                  </div>

                  {/* Column 2: Shared Item Convergence Hub */}
                  <div>
                    {renderNodeCard(activeCluster.entity, EntityIcon)}
                  </div>

                  {/* Column 3: Official Check */}
                  <div>
                    {renderNodeCard(activeCluster.registry, ShieldCheck)}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Cluster Switcher */}
          <div className="relative z-10 mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {filteredClusters.length === 0 ? (
              <div className="sm:col-span-2 lg:col-span-4 rounded-xl bg-white/90 p-4 text-center text-xs text-[#5c5468]">
                No matches found for &ldquo;{searchQuery}&rdquo;.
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
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${isSelected
                      ? 'border-[#7428ea] bg-white shadow-[0_6px_18px_rgba(116,40,234,0.12)]'
                      : 'border-white/80 bg-white/80 hover:bg-white'
                      }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: cSev.dot }}
                      />
                      <p className="text-xs font-bold text-[#1c1622] leading-snug">
                        {c.title}
                      </p>
                    </div>
                    <ArrowRight
                      className={`h-3.5 w-3.5 shrink-0 transition-transform ${isSelected ? 'text-[#7428ea] translate-x-0.5' : 'text-[#8b8299]'
                        }`}
                    />
                  </button>
                );
              })
            )}
          </div>

          {/* Action Bar */}
          <div className="relative z-10 mt-5 pt-4 border-t border-white/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleRunLiveCheck}
                disabled={recheckRunning}
                className="inline-flex items-center gap-2 rounded-full bg-[#7428ea] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#5d1fc2] disabled:opacity-60 transition-all cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${recheckRunning ? 'animate-spin' : ''}`}
                />
                <span>{recheckRunning ? 'Checking…' : 'Run Live Hash Check'}</span>
              </button>

              {recheckDoneId === activeCluster.id && (
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="inline-flex items-center gap-2 rounded-full border border-[#e2d3ff] bg-white px-3.5 py-1.5 text-xs font-medium text-[#47198f]"
                >
                  {activeCluster.severity === 'clean' ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#12723a]" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#7428ea]" />
                  )}
                  <span>
                    Reconciled against {activeCluster.registries.join(', ')} — indicator confirmed
                    for officer review.
                  </span>
                </motion.div>
              )}
            </div>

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
        </div>
      </div>
    </section>
  );
};
