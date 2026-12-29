import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText,
  AlertTriangle,
  ShieldAlert,
  Clock,
  Search,
  ArrowRight,
  ChevronRight,
  CheckCircle2,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import { mockApplications, ApplicationItem } from '../../data/mockScrutinyData';
import { PillBadge } from '../../components/common/PillBadge';
import { useReviewQueueDossiers } from '../../api/hooks';
import type { Dossier } from '../../api/types';
import { getAnalysedApplications } from '../../data/reviewQueueStore';

/** Map a real backend Dossier to the ApplicationItem shape used by this page */
function dossierToApplicationItem(d: Dossier): ApplicationItem {
  const statusMap: Record<string, ApplicationItem['status']> = {
    PASS: 'E5 Verified',
    FAIL: 'Needs attention',
    FLAGGED_TAMPER: 'High Risk',
    MANUAL_REVIEW_REQUIRED: 'Under review',
    INCONCLUSIVE: 'Under review',
  };
  const statusTypeMap: Record<string, ApplicationItem['statusType']> = {
    PASS: 'verified',
    FAIL: 'warning',
    FLAGGED_TAMPER: 'critical',
    MANUAL_REVIEW_REQUIRED: 'neutral',
    INCONCLUSIVE: 'neutral',
  };
  const overall = d.overall_status ?? 'INCONCLUSIVE';
  return {
    id: d.dossier_id,
    name: d.institution_name,
    category: 'Engineering',
    status: statusMap[overall] ?? 'Under review',
    statusType: statusTypeMap[overall] ?? 'neutral',
    openFindings: (d.findings ?? []).filter(
      (f) => f.status === 'FAIL' || f.status === 'FLAGGED_TAMPER'
    ).length,
    riskScore: Math.round(d.risk_score ?? 0),
    location: d.location_type ?? 'Unknown',
    submittedAt: d.created_at ? new Date(d.created_at).toLocaleDateString('en-IN') : '',
    strongestProof: d.documents?.length ? `${d.documents.length} document(s)` : 'No documents',
  };
}

export const ReviewQueuePage: React.FC = () => {
  const navigate = useNavigate();
  const [filterTab, setFilterTab] = useState<'NEEDS_ATTENTION' | 'ALL'>('NEEDS_ATTENTION');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAppId, setSelectedAppId] = useState<string>('APP-2026-AICTE-4891');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const [analysedApps, setAnalysedApps] = useState<ApplicationItem[]>(() => getAnalysedApplications());

  useEffect(() => {
    const handleUpdate = () => {
      setAnalysedApps(getAnalysedApplications());
    };
    window.addEventListener('reviewQueueUpdated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('reviewQueueUpdated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const { data: liveDossiers = [], isLoading: dossierLoading, refetch } = useReviewQueueDossiers();

  const allApplications = useMemo(() => {
    const liveItems: ApplicationItem[] = liveDossiers.map(dossierToApplicationItem);
    const usedIds = new Set<string>();

    const customList = analysedApps.map((a) => {
      usedIds.add(a.id);
      return a;
    });

    const liveList = liveItems
      .filter((l) => !usedIds.has(l.id))
      .map((l) => {
        usedIds.add(l.id);
        return l;
      });

    const mockList = mockApplications.filter((m) => !usedIds.has(m.id));
    return [...customList, ...liveList, ...mockList];
  }, [liveDossiers, analysedApps]);

  const newlySubmitted = useMemo(() => {
    const liveNew = liveDossiers
      .filter(
        (d) =>
          (d.overall_status === 'INCONCLUSIVE' || d.overall_status === 'MANUAL_REVIEW_REQUIRED') &&
          (d.documents?.length ?? 0) > 0
      )
      .map((d) => ({
        dossier_id: d.dossier_id,
        institution_name: d.institution_name,
        documents: d.documents || [],
      }));

    const customNew = analysedApps.map((a) => ({
      dossier_id: a.id,
      institution_name: a.name,
      documents: [{ document_id: 'doc-1', title: a.name }],
    }));

    return [...customNew, ...liveNew];
  }, [liveDossiers, analysedApps]);

  const filteredApps = allApplications.filter((app) => {
    if (filterTab === 'NEEDS_ATTENTION' && app.statusType === 'verified') return false;
    if (categoryFilter !== 'ALL' && app.category !== categoryFilter) return false;
    if (
      searchQuery &&
      !app.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !app.id.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const handleSelect = (app: ApplicationItem) => {
    setSelectedAppId(app.id);
  };

  const handleOpenDetail = (appId: string) => {
    navigate(`/workspace/application/${appId}`);
  };

  const kpis = [
    {
      title: 'Applications',
      value: allApplications.length,
      sub: 'Total in queue',
      icon: FileText,
    },
    {
      title: 'Open Findings',
      value: allApplications.reduce((s, a) => s + a.openFindings, 0),
      sub: 'Items to check',
      icon: AlertTriangle,
    },
    {
      title: 'High or Critical',
      value: allApplications.filter((a) => a.statusType === 'critical').length,
      sub: 'Needs urgent review',
      icon: ShieldAlert,
    },
    {
      title: 'Awaiting Confirmation',
      value: allApplications.filter((a) => a.statusType === 'neutral').length,
      sub: 'Pending verification',
      icon: Clock,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Minimal Header */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex items-start justify-between gap-3"
      >
        <div>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-white tracking-tight">
            Review Queue
          </h2>
          <p className="text-sm text-stone-500 dark:text-slate-400 mt-1">
            Check and review incoming college applications.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={dossierLoading}
          className="shrink-0 mt-1 flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 text-xs font-medium text-stone-700 dark:text-slate-200 hover:border-brand-300 hover:text-brand-600 transition-colors shadow-xs cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${dossierLoading ? 'animate-spin text-brand-600' : ''}`} />
          Refresh
        </button>
      </motion.div>

      {/* Newly Submitted Documents Banner (Minimal Violet) */}
      <AnimatePresence>
        {newlySubmitted.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="rounded-xl border border-brand-200 dark:border-brand-800/60 bg-brand-50/50 dark:bg-brand-950/20 p-4 flex items-start gap-3"
          >
            <div className="w-8 h-8 rounded-lg bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-300 flex items-center justify-center shrink-0">
              <UploadCloud className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-stone-900 dark:text-white">
                {newlySubmitted.length} new application{newlySubmitted.length > 1 ? 's' : ''} ready for review
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {newlySubmitted.map((d) => (
                  <span
                    key={d.dossier_id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 text-stone-700 dark:text-slate-200 text-[11px] font-medium border border-stone-200 dark:border-slate-700"
                  >
                    <FileText className="w-3 h-3 text-brand-600" />
                    {d.institution_name}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4 Monochrome + Violet KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              whileHover={{ y: -2 }}
              className="surface-card bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 rounded-xl p-5 shadow-soft hover:border-brand-300/80 dark:hover:border-brand-700/60 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500 dark:text-slate-400">
                  {kpi.title}
                </span>
                <div className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-300 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 text-3xl font-bold text-stone-900 dark:text-white tabular-nums tracking-tight">
                {kpi.value}
              </div>
              <p className="text-[11px] text-stone-400 mt-1">{kpi.sub}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Table & Filters */}
        <div className="lg:col-span-8 space-y-4">
          {/* Toolbar with Animated Sliding Tab Pill */}
          <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 rounded-xl p-3.5 shadow-soft flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center p-1 bg-stone-100 dark:bg-slate-800 rounded-lg relative">
              {[
                {
                  key: 'NEEDS_ATTENTION' as const,
                  label: `Needs attention (${allApplications.filter((a) => a.statusType !== 'verified').length})`,
                },
                {
                  key: 'ALL' as const,
                  label: `All Applications (${allApplications.length})`,
                },
              ].map((tab) => {
                const active = filterTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilterTab(tab.key)}
                    className={`relative z-10 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'text-brand-700 dark:text-white'
                        : 'text-stone-500 hover:text-stone-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="reviewQueueActiveTab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-white dark:bg-slate-900 rounded-md shadow-xs -z-10"
                      />
                    )}
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 flex-1 sm:flex-initial">
              <div className="relative flex-1 sm:w-52">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search college..."
                  className="w-full bg-stone-50 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-stone-900 dark:text-slate-100 placeholder:text-stone-400 outline-none focus:border-brand-500 transition-colors"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-stone-50 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-stone-700 dark:text-slate-300 outline-none cursor-pointer"
              >
                <option value="ALL">All Types</option>
                <option value="Engineering">Engineering</option>
                <option value="Management">Management</option>
                <option value="Pharmacy">Pharmacy</option>
                <option value="Polytechnic">Polytechnic</option>
              </select>
            </div>
          </div>

          {/* Clean Table */}
          <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 rounded-xl shadow-soft overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50/70 dark:bg-slate-900/80 border-b border-stone-200 dark:border-slate-800 text-stone-400 font-semibold text-[11px]">
                  <tr>
                    <th className="px-4 py-3">College</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Issues</th>
                    <th className="px-3 py-3">Risk</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                  {filteredApps.map((app) => {
                    const isSelected = selectedAppId === app.id;
                    return (
                      <tr
                        key={app.id}
                        onClick={() => handleSelect(app)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-brand-50/50 dark:bg-brand-950/20'
                            : 'hover:bg-stone-50/80 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-stone-900 dark:text-slate-100">
                            {app.name}
                          </div>
                          <div className="text-[11px] text-stone-400 mt-0.5">
                            {app.category} · {app.location}
                          </div>
                        </td>

                        <td className="px-3 py-3.5">
                          <PillBadge
                            variant={
                              app.statusType === 'critical'
                                ? 'critical'
                                : app.statusType === 'warning'
                                ? 'warning'
                                : app.statusType === 'verified'
                                ? 'verified'
                                : 'neutral'
                            }
                            size="sm"
                          >
                            {app.status}
                          </PillBadge>
                        </td>

                        <td className="px-3 py-3.5">
                          {app.openFindings > 0 ? (
                            <span className="font-medium text-stone-700 dark:text-slate-300">
                              {app.openFindings} to check
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              None
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-14 h-1.5 bg-stone-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${app.riskScore}%` }}
                                transition={{ duration: 0.5, ease: 'easeOut' }}
                                className={`h-full rounded-full ${
                                  app.riskScore > 70
                                    ? 'bg-rose-500'
                                    : 'bg-brand-500'
                                }`}
                              />
                            </div>
                            <span className="font-medium text-stone-600 dark:text-slate-300 tabular-nums">
                              {app.riskScore}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenDetail(app.id);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-semibold transition-all shadow-xs cursor-pointer"
                          >
                            Review
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-2.5 bg-stone-50/60 dark:bg-slate-900/80 border-t border-stone-200 dark:border-slate-800 text-[11px] text-stone-400">
              Showing {filteredApps.length} applications
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4 space-y-5">
          <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 rounded-xl p-4 shadow-soft">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-slate-800 mb-3">
              <span className="text-xs font-semibold text-stone-900 dark:text-slate-100">
                Needs Attention
              </span>
              <span className="text-[11px] text-stone-400">Priority</span>
            </div>

            <div className="space-y-2.5">
              {allApplications
                .filter((a) => a.riskScore > 70)
                .slice(0, 5)
                .map((app) => (
                  <motion.div
                    key={app.id}
                    whileHover={{ x: 2 }}
                    onClick={() => handleOpenDetail(app.id)}
                    className="p-3 rounded-xl border border-stone-200/80 dark:border-slate-800 bg-stone-50/50 dark:bg-slate-800/40 hover:bg-brand-50/40 dark:hover:bg-brand-950/20 hover:border-brand-300 cursor-pointer transition-colors group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-stone-900 dark:text-slate-100 line-clamp-1 group-hover:text-brand-700">
                        {app.name}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-brand-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                    <p className="text-[11px] text-stone-500 mt-1">
                      {app.openFindings} issues · {app.location}
                    </p>
                  </motion.div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
