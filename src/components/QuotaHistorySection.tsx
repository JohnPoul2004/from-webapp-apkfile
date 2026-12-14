import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  History,
  Loader2,
  RefreshCw,
  RotateCcw
} from 'lucide-react';
import { QuotaHistoryEntry } from '../utils/quotaHistoryHelper';

interface QuotaHistorySectionProps {
  entries: QuotaHistoryEntry[];
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
}

const ITEMS_PER_PAGE = 6;

export const QuotaHistorySection: React.FC<QuotaHistorySectionProps> = ({
  entries,
  loading,
  error,
  onRetry
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'resets'>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredEntries = useMemo(() => {
    if (filterMode === 'resets') {
      return entries.filter((e) => e.isReset);
    }
    return entries;
  }, [entries, filterMode]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedEntries = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredEntries.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredEntries, safePage]);

  const handleFilterChange = (mode: 'all' | 'resets') => {
    setFilterMode(mode);
    setCurrentPage(1);
  };

  const formatTimestamp = (iso: string) => {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return `${d.toLocaleString('en-US', {
      timeZone: 'Asia/Manila',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })} PHT`;
  };

  return (
    <section
      id="quota-history-section"
      aria-labelledby="quota-history-heading"
      className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl overflow-hidden shadow-2xs theme-chrome-transition"
    >
      {/* Header & Filter */}
      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1] flex items-center justify-center shrink-0">
            <History size={17} aria-hidden="true" />
          </div>
          <div>
            <h3
              id="quota-history-heading"
              className="text-sm sm:text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight"
            >
              Quota History
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Tracked usage changes and monthly quota reset records
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#1E293B] border border-slate-200/80 dark:border-[#334155] rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleFilterChange('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              filterMode === 'all'
                ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] shadow-2xs'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            All Activity ({entries.length})
          </button>
          <button
            type="button"
            onClick={() => handleFilterChange('resets')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              filterMode === 'resets'
                ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] shadow-2xs'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            <RotateCcw size={12} />
            <span>Reset History ({entries.filter((e) => e.isReset).length})</span>
          </button>
        </div>
      </div>

      {/* Loading / Error / Empty / Table */}
      {loading ? (
        <div className="py-12 px-4 flex flex-col items-center justify-center gap-2.5">
          <Loader2 size={24} className="animate-spin text-[#2563EB] dark:text-[#60A5FA]" />
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Loading quota history...
          </p>
        </div>
      ) : error ? (
        <div className="py-10 px-4 flex flex-col items-center justify-center text-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 flex items-center justify-center">
            <AlertCircle size={20} />
          </div>
          <div className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Unable to load quota history
          </div>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-sm">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors cursor-pointer"
            >
              <RefreshCw size={13} />
              <span>Retry</span>
            </button>
          )}
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="py-12 px-4 flex flex-col items-center justify-center text-center gap-2">
          <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] text-[#64748B] dark:text-[#94A3B8] flex items-center justify-center">
            <Clock size={20} />
          </div>
          <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {filterMode === 'resets' ? 'No Reset History Yet' : 'No Quota History Recorded Yet'}
          </h4>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-md">
            {filterMode === 'resets'
              ? 'Automatic monthly resets and reset events will appear here after your first reset cycle.'
              : 'Usage updates will appear automatically as you create, remove, or reset items across your workspace.'}
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#09090B]/40 text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                  <th scope="col" className="py-3 px-4 sm:px-5">
                    Date and Time
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Quota Category
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Previous Usage
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Current Usage
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Usage Changes
                  </th>
                  <th scope="col" className="py-3 px-4 sm:px-5">
                    Reset History
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B] text-xs">
                {paginatedEntries.map((entry) => {
                  const changeTone = entry.isReset
                    ? 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/60'
                    : entry.change > 0
                    ? 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60'
                    : 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60';

                  return (
                    <tr
                      key={entry.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-[#1E293B]/35 transition-colors"
                    >
                      <td className="py-3 px-4 sm:px-5 font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1] whitespace-nowrap">
                        {formatTimestamp(entry.timestamp)}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {entry.category}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                        {entry.previousUsage.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                        {entry.currentUsage.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-mono font-bold tabular-nums ${changeTone}`}
                        >
                          {entry.changeLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4 sm:px-5">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                            entry.isReset
                              ? 'text-[#2563EB] dark:text-[#60A5FA]'
                              : 'text-[#64748B] dark:text-[#94A3B8]'
                          }`}
                        >
                          {entry.isReset && <RotateCcw size={12} aria-hidden="true" />}
                          <span>{entry.resetType}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="px-4 sm:px-5 py-3 border-t border-slate-200 dark:border-[#1E293B] bg-slate-50/60 dark:bg-[#09090B]/30 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs">
              <span className="text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
                Showing {(safePage - 1) * ITEMS_PER_PAGE + 1}–
                {Math.min(safePage * ITEMS_PER_PAGE, filteredEntries.length)} of{' '}
                {filteredEntries.length} records
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#334155] dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-[#334155] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <ChevronLeft size={14} />
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-bold font-mono tabular-nums transition-colors cursor-pointer ${
                      page === safePage
                        ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white'
                        : 'border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#334155]'
                    }`}
                  >
                    {page}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next page"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#334155] dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-[#334155] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default QuotaHistorySection;
