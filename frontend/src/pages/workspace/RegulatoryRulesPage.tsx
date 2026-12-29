import React, { useMemo, useState } from 'react';
import {
  Search,
  FileText,
  CheckCircle2,
  ChevronRight,
  Scale,
  Building2,
  Flame,
  Users,
  Landmark,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PillBadge, PillVariant } from '../../components/common/PillBadge';
import { useRules } from '../../api/hooks';

export interface RegulatoryRuleItem {
  id: string;
  name: string;
  category: string;
  priority: 'MUST_HAVE' | 'IMPORTANT' | 'RECOMMENDED' | 'OPTIONAL';
  shortSummary: string;
  quickChecks: string[];
  documentsNeeded: string[];
  thresholds?: Record<string, number | string>;
  unit?: string;
}

const PRIORITY_META: Record<
  RegulatoryRuleItem['priority'],
  {
    label: string;
    variant: PillVariant;
    note: string;
  }
> = {
  MUST_HAVE: {
    label: 'Must Have',
    variant: 'critical',
    note: 'Required before approval',
  },
  IMPORTANT: {
    label: 'Important',
    variant: 'warning',
    note: 'Needed for review',
  },
  RECOMMENDED: {
    label: 'Recommended',
    variant: 'blue',
    note: 'Standard requirement',
  },
  OPTIONAL: {
    label: 'Upcoming',
    variant: 'neutral',
    note: 'For future planning',
  },
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Land: <Scale className="w-3.5 h-3.5" />,
  Buildings: <Building2 className="w-3.5 h-3.5" />,
  Safety: <Flame className="w-3.5 h-3.5" />,
  Teachers: <Users className="w-3.5 h-3.5" />,
  Finance: <Landmark className="w-3.5 h-3.5" />,
  Documents: <ShieldCheck className="w-3.5 h-3.5" />,
};

const DOC_TYPE_LABELS: Record<string, string> = {
  LAND_SALE_DEED: 'Land Sale Deed',
  LAND_LEASE_DEED: '30-Year Government Lease Deed',
  LAND_USE_CONVERSION_CERT: 'Educational Land Use Certificate',
  BUILDING_PLAN_APPROVED: 'Approved Building Plan',
  BUILDING_COMPLETION_CERT: 'Building Completion Certificate',
  FIRE_SAFETY_NOC: 'Fire Safety NOC',
  BARRIER_FREE_CERT: 'Accessibility Certificate',
  FACULTY_MASTER_LIST: 'Teacher List & Details',
  FDR_RECEIPT: 'Joint Fixed Deposit Receipt',
};

const BUILTIN_RULES: RegulatoryRuleItem[] = [
  {
    id: 'AICTE-2024-LAND-001',
    name: 'Campus Land Size',
    category: 'Land',
    priority: 'MUST_HAVE',
    shortSummary: 'Your campus must be on one connected piece of land.',
    quickChecks: [
      'All campus land must be together in one plot (not split across roads)',
      'Land size must meet the minimum for your city or town',
    ],
    documentsNeeded: ['Land Sale Deed', '30-Year Government Lease Deed'],
    thresholds: {
      'Mega City': 1.5,
      'Metro City': 2.0,
      Urban: 2.5,
      Rural: 7.5,
    },
    unit: 'Acres',
  },
  {
    id: 'AICTE-2024-LAND-002',
    name: 'Land Ownership or 30-Year Lease',
    category: 'Land',
    priority: 'MUST_HAVE',
    shortSummary: 'You must own the land or hold a government lease for 30+ years.',
    quickChecks: [
      'Registered sale deed in your trust or society name, or',
      'Government lease with at least 30 years remaining',
    ],
    documentsNeeded: ['Land Sale Deed', '30-Year Government Lease Deed'],
  },
  {
    id: 'AICTE-2024-LAND-003',
    name: 'Educational Land Approval',
    category: 'Land',
    priority: 'MUST_HAVE',
    shortSummary: 'The land must be officially approved for school or college use.',
    quickChecks: [
      'Approval certificate from your local Revenue Authority',
      'Land cannot be listed only for farming or housing',
    ],
    documentsNeeded: ['Educational Land Use Certificate'],
  },
  {
    id: 'AICTE-2024-BLD-001',
    name: 'Approved Building Plan',
    category: 'Buildings',
    priority: 'IMPORTANT',
    shortSummary: 'Your campus buildings must be approved by the local municipal body.',
    quickChecks: [
      'Master plan and floor plans stamped by Town Planning or Municipal office',
    ],
    documentsNeeded: ['Approved Building Plan'],
  },
  {
    id: 'AICTE-2024-BLD-002',
    name: 'Building Completion Certificate',
    category: 'Buildings',
    priority: 'IMPORTANT',
    shortSummary: 'Buildings must be finished and declared safe to use.',
    quickChecks: [
      'Official occupancy or completion certificate for all teaching blocks',
    ],
    documentsNeeded: ['Building Completion Certificate'],
  },
  {
    id: 'AICTE-2024-SAFE-001',
    name: 'Valid Fire Safety NOC',
    category: 'Safety',
    priority: 'MUST_HAVE',
    shortSummary: 'An active, unexpired fire safety certificate is required.',
    quickChecks: [
      'Issued by the State Fire Department',
      'Must be valid today and match your campus address',
    ],
    documentsNeeded: ['Fire Safety NOC'],
  },
  {
    id: 'AICTE-2024-SAFE-002',
    name: 'Wheelchair & Ramp Access',
    category: 'Safety',
    priority: 'RECOMMENDED',
    shortSummary: 'Campus must be easy to access for students with disabilities.',
    quickChecks: [
      'Gentle ramps, lifts, and accessible washrooms on campus',
    ],
    documentsNeeded: ['Accessibility Certificate'],
  },
  {
    id: 'AICTE-2024-FAC-001',
    name: 'Enough Teachers (1 per 15 Students)',
    category: 'Teachers',
    priority: 'IMPORTANT',
    shortSummary: 'At least 1 full-time teacher for every 15 students.',
    quickChecks: [
      'Teacher count matches your total student seats (e.g., 300 seats = 20+ teachers)',
    ],
    documentsNeeded: ['Teacher List & Details'],
  },
  {
    id: 'AICTE-2024-FAC-002',
    name: 'Senior & Junior Teacher Mix',
    category: 'Teachers',
    priority: 'RECOMMENDED',
    shortSummary: 'A balanced team of senior professors and assistant professors.',
    quickChecks: [
      'Include Professors, Associate Professors, and Assistant Professors (1 : 2 : 6)',
    ],
    documentsNeeded: ['Teacher List & Details'],
  },
  {
    id: 'AICTE-2024-FAC-DEDUP',
    name: 'Full-Time Teachers at One College Only',
    category: 'Teachers',
    priority: 'MUST_HAVE',
    shortSummary: 'Teachers on your list cannot be listed as full-time at another college.',
    quickChecks: [
      'Each full-time teacher must work exclusively at your institution',
    ],
    documentsNeeded: ['Teacher List & Details'],
  },
  {
    id: 'AICTE-2024-SEC-04',
    name: 'Original, Unedited Documents',
    category: 'Documents',
    priority: 'MUST_HAVE',
    shortSummary: 'Upload original signed PDFs without later edits or changes.',
    quickChecks: [
      'Do not edit, merge, or alter PDFs after they are officially signed',
    ],
    documentsNeeded: ['All Uploaded PDFs'],
  },
  {
    id: 'AICTE-2024-FIN-001',
    name: 'Security Deposit (Joint FD)',
    category: 'Finance',
    priority: 'IMPORTANT',
    shortSummary: 'A joint Fixed Deposit held with the regional AICTE office.',
    quickChecks: [
      'Active bank FD in the joint name of your trust and the Regional Officer',
    ],
    documentsNeeded: ['Joint Fixed Deposit Receipt'],
  },
];

function mapSeverityToPriority(severity?: string): RegulatoryRuleItem['priority'] {
  switch (severity) {
    case 'CRITICAL':
      return 'MUST_HAVE';
    case 'HIGH':
      return 'IMPORTANT';
    case 'LOW':
      return 'OPTIONAL';
    default:
      return 'RECOMMENDED';
  }
}

export const RegulatoryRulesPage: React.FC = () => {
  const { data: liveRules } = useRules();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedRuleId, setSelectedRuleId] = useState<string>(BUILTIN_RULES[0].id);

  const rules: RegulatoryRuleItem[] = useMemo(() => {
    if (!liveRules || !Array.isArray(liveRules) || liveRules.length === 0) {
      return BUILTIN_RULES;
    }

    const builtinById = new Map(BUILTIN_RULES.map((r) => [r.id, r]));
    const merged: RegulatoryRuleItem[] = liveRules
      .filter((apiRule: Record<string, any>) => !apiRule.citation?.needs_verification)
      .map((apiRule: Record<string, any>) => {
        const existing = builtinById.get(apiRule.id);
        if (existing) {
          return {
            ...existing,
            thresholds: apiRule.thresholds || existing.thresholds,
            unit: apiRule.unit || existing.unit,
          };
        }
        const docs = Array.isArray(apiRule.required_document_types)
          ? apiRule.required_document_types.map((d: string) => DOC_TYPE_LABELS[d] || d)
          : [];
        return {
          id: String(apiRule.id || 'RULE'),
          name: String(apiRule.name || 'Requirement'),
          category: String(apiRule.category || 'Documents'),
          priority: mapSeverityToPriority(apiRule.severity),
          shortSummary: String(apiRule.description || ''),
          quickChecks: [String(apiRule.description || 'Meets standard requirement')],
          documentsNeeded: docs,
          thresholds: apiRule.thresholds,
          unit: apiRule.unit,
        };
      });

    const mergedIds = new Set(merged.map((r) => r.id));
    for (const b of BUILTIN_RULES) {
      if (!mergedIds.has(b.id)) {
        merged.push(b);
      }
    }
    return merged;
  }, [liveRules]);

  const categories = useMemo(() => {
    const set = new Set(rules.map((r) => r.category));
    return ['ALL', ...Array.from(set)];
  }, [rules]);

  const filteredRules = useMemo(() => {
    return rules.filter((rule) => {
      if (selectedCategory !== 'ALL' && rule.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          rule.name.toLowerCase().includes(q) ||
          rule.shortSummary.toLowerCase().includes(q) ||
          rule.category.toLowerCase().includes(q) ||
          rule.documentsNeeded.some((d) => d.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [rules, selectedCategory, searchQuery]);

  const selectedRule = useMemo(() => {
    return filteredRules.find((r) => r.id === selectedRuleId) || filteredRules[0] || rules[0];
  }, [filteredRules, selectedRuleId, rules]);

  return (
    <div className="space-y-6">
      {/* Simple Header */}
      <div>
        <h2 className="text-2xl font-bold text-stone-900 dark:text-white">
          Before You Apply
        </h2>
        <p className="text-sm text-stone-500 dark:text-slate-400 mt-1">
          Check the important requirements for your institution.
        </p>
      </div>

      {/* Search & Category Pills */}
      <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-4 shadow-soft space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search requirements (e.g. Land, Fire NOC, Teachers)..."
            aria-label="Search requirements"
            className="w-full h-10 pl-10 pr-9 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50/60 dark:bg-slate-800/60 text-sm text-stone-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/15 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-300 hover:bg-stone-200/80 dark:hover:bg-slate-700'
                }`}
              >
                {cat !== 'ALL' && CATEGORY_ICONS[cat]}
                <span>{cat === 'ALL' ? 'All' : cat}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Checklist + Simple Details */}
      {filteredRules.length === 0 ? (
        <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-10 text-center shadow-soft">
          <p className="text-sm font-semibold text-stone-900 dark:text-white">
            No matching requirements found
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('ALL');
            }}
            className="mt-3 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Show all
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Clean Requirement Cards */}
          <div className="lg:col-span-7 space-y-2.5">
            {filteredRules.map((rule) => {
              const isSelected = selectedRule?.id === rule.id;
              const prio = PRIORITY_META[rule.priority];

              return (
                <button
                  key={rule.id}
                  type="button"
                  onClick={() => setSelectedRuleId(rule.id)}
                  className={`w-full text-left surface-card rounded-xl p-4 transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-white dark:bg-slate-900 border-purple-500 ring-2 ring-purple-500/15 shadow-card'
                      : 'bg-white dark:bg-slate-900 border-stone-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-700 shadow-soft'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-medium text-stone-500 dark:text-slate-400">
                        {CATEGORY_ICONS[rule.category]}
                        <span>{rule.category}</span>
                      </div>

                      <h3 className="text-sm font-semibold text-stone-900 dark:text-white">
                        {rule.name}
                      </h3>

                      <p className="text-xs text-stone-500 dark:text-slate-400">
                        {rule.shortSummary}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <PillBadge variant={prio.variant} size="sm">
                        {prio.label}
                      </PillBadge>
                      <ChevronRight
                        className={`w-4 h-4 transition-transform ${
                          isSelected
                            ? 'text-purple-600 translate-x-0.5'
                            : 'text-stone-300 dark:text-slate-600'
                        }`}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Simple Requirement Summary */}
          {selectedRule && (
            <div className="lg:col-span-5 lg:sticky lg:top-6 surface-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-5 shadow-card space-y-4">
              <div className="space-y-1.5 pb-3 border-b border-stone-100 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 dark:text-slate-400">
                    {CATEGORY_ICONS[selectedRule.category]}
                    {selectedRule.category}
                  </span>
                  <PillBadge variant={PRIORITY_META[selectedRule.priority].variant} size="sm">
                    {PRIORITY_META[selectedRule.priority].label}
                  </PillBadge>
                </div>
                <h3 className="text-lg font-bold text-stone-900 dark:text-white">
                  {selectedRule.name}
                </h3>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  {selectedRule.shortSummary}
                </p>
              </div>

              {/* What to check */}
              <div>
                <h4 className="text-xs font-semibold text-stone-800 dark:text-slate-200 mb-2">
                  What to make sure of
                </h4>
                <ul className="space-y-2">
                  {selectedRule.quickChecks.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs text-stone-600 dark:text-slate-300"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Land size table if applicable */}
              {selectedRule.thresholds && (
                <div>
                  <h4 className="text-xs font-semibold text-stone-800 dark:text-slate-200 mb-2">
                    Minimum land required
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(selectedRule.thresholds).map(([tier, val]) => (
                      <div
                        key={tier}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-stone-50 dark:bg-slate-800 border border-stone-200/70 dark:border-slate-700 text-xs"
                      >
                        <span className="text-stone-600 dark:text-slate-300">{tier}</span>
                        <span className="font-semibold text-stone-900 dark:text-white">
                          {val} {selectedRule.unit || ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Documents needed */}
              <div className="pt-2 border-t border-stone-100 dark:border-slate-800">
                <h4 className="text-xs font-semibold text-stone-800 dark:text-slate-200 mb-2">
                  Documents to upload
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedRule.documentsNeeded.map((doc) => (
                    <span
                      key={doc}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-slate-800 border border-stone-200/70 dark:border-slate-700 text-xs font-medium text-stone-700 dark:text-slate-200"
                    >
                      <FileText className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                      {doc}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
