import React, { useMemo, useState } from 'react';
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  FileSearch,
  Clock,
  X,
} from 'lucide-react';
import { PillBadge, PillVariant } from '../../components/common/PillBadge';

export interface ActivityEntry {
  id: string;
  time: string;
  who: string;
  category: 'Checks' | 'Alerts' | 'Officer Notes';
  summary: string;
  statusLabel: string;
  statusVariant: PillVariant;
}

const ACTIVITY_ENTRIES: ActivityEntry[] = [
  {
    id: 'act-1',
    time: '24 Mar 2026 · 4:42 PM',
    who: 'Document Check',
    category: 'Checks',
    summary: 'Read and checked all uploaded application documents.',
    statusLabel: 'Done',
    statusVariant: 'verified',
  },
  {
    id: 'act-2',
    time: '24 Mar 2026 · 4:42 PM',
    who: 'Document Check',
    category: 'Alerts',
    summary: 'Found possible edits on Architect Certificate (Page 12).',
    statusLabel: 'Needs Review',
    statusVariant: 'critical',
  },
  {
    id: 'act-3',
    time: '24 Mar 2026 · 4:42 PM',
    who: 'Teacher Check',
    category: 'Alerts',
    summary: 'Checked 64 teachers against other college lists.',
    statusLabel: 'Alert',
    statusVariant: 'warning',
  },
  {
    id: 'act-4',
    time: '24 Mar 2026 · 5:15 PM',
    who: 'Dr. Sunita Sharma (Review Officer)',
    category: 'Officer Notes',
    summary: 'Added a review note on the Land Lease Deed.',
    statusLabel: 'Recorded',
    statusVariant: 'violet',
  },
];

const CATEGORIES: Array<'All' | ActivityEntry['category']> = [
  'All',
  'Checks',
  'Alerts',
  'Officer Notes',
];

function getCategoryIcon(category: ActivityEntry['category'], variant: PillVariant) {
  if (category === 'Officer Notes') {
    return <UserCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
  }
  if (variant === 'critical' || variant === 'warning') {
    return <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
  }
  if (category === 'Checks') {
    return <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
  }
  return <FileSearch className="w-4 h-4 text-stone-500" />;
}

export const AuditLogPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ActivityEntry['category']>('All');

  const filteredEntries = useMemo(() => {
    return ACTIVITY_ENTRIES.filter((entry) => {
      if (selectedCategory !== 'All' && entry.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          entry.who.toLowerCase().includes(q) ||
          entry.summary.toLowerCase().includes(q) ||
          entry.statusLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="space-y-6">
      {/* Simple Header */}
      <div>
        <h2 className="text-2xl font-bold text-stone-900 dark:text-white">
          Activity History
        </h2>
        <p className="text-sm text-stone-500 dark:text-slate-400 mt-1">
          See a clear record of all checks and review actions.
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
            placeholder="Search activity (e.g. Teacher, Land Lease, Officer)..."
            aria-label="Search activity"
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
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={active}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-300 hover:bg-stone-200/80 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Clean Activity List */}
      {filteredEntries.length === 0 ? (
        <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-10 text-center shadow-soft">
          <p className="text-sm font-semibold text-stone-900 dark:text-white">
            No matching activity found
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
            }}
            className="mt-3 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Show all
          </button>
        </div>
      ) : (
        <div className="surface-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl shadow-soft divide-y divide-stone-100 dark:divide-slate-800 overflow-hidden">
          {filteredEntries.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-stone-50/70 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                  {getCategoryIcon(entry.category, entry.statusVariant)}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-semibold text-stone-900 dark:text-white">
                    {entry.summary}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500 dark:text-slate-400">
                    <span>{entry.who}</span>
                    <span className="inline-flex items-center gap-1 text-stone-400">
                      <Clock className="w-3 h-3" />
                      {entry.time}
                    </span>
                  </div>
                </div>
              </div>

              <div className="shrink-0 sm:pl-4">
                <PillBadge variant={entry.statusVariant} size="sm">
                  {entry.statusLabel}
                </PillBadge>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
