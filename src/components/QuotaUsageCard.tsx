import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Eye, LucideIcon } from 'lucide-react';
import QuotaProgressBar, { getQuotaStatusInfo } from './QuotaProgressBar';

export interface QuotaCategoryCardItem {
  id: string;
  label: string;
  sublabel: string;
  used: number;
  limit: number;
  bytes: number;
  isUnlimited?: boolean;
  unitLabel?: string;
  icon: LucideIcon;
  iconBoxClass: string;
}

interface QuotaUsageCardProps {
  category: QuotaCategoryCardItem;
  onViewDetails?: (category: QuotaCategoryCardItem) => void;
}

export const QuotaUsageCard: React.FC<QuotaUsageCardProps> = ({ category, onViewDetails }) => {
  const Icon = category.icon;
  const status = getQuotaStatusInfo(category.used, category.limit, category.isUnlimited);

  const cardBorderClass =
    status.tone === 'red'
      ? 'border-rose-300 dark:border-rose-800/70 bg-rose-50/35 dark:bg-rose-950/15'
      : status.tone === 'amber'
      ? 'border-amber-300 dark:border-amber-700/60 bg-amber-50/25 dark:bg-amber-950/10'
      : 'border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F172A] hover:border-slate-300 dark:hover:border-[#334155]';

  const statusBadgeClass =
    status.tone === 'red'
      ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
      : status.tone === 'amber'
      ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
      : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60';

  const StatusIcon =
    status.tone === 'red'
      ? AlertCircle
      : status.tone === 'amber'
      ? AlertTriangle
      : CheckCircle2;

  return (
    <div
      id={`quota-card-${category.id}`}
      className={`rounded-2xl border p-4 sm:p-4.5 shadow-2xs flex flex-col justify-between gap-3.5 transition-all duration-150 theme-chrome-transition ${cardBorderClass}`}
    >
      {/* Top Row: Category Name + Small Icon + Action */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${category.iconBoxClass}`}>
            <Icon size={17} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-[13px] font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug truncate">
              {category.label}
            </h4>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-tight truncate">
              {category.sublabel}
            </p>
          </div>
        </div>

        {onViewDetails && (
          <div className="relative group/detail shrink-0">
            <button
              type="button"
              onClick={() => onViewDetails(category)}
              aria-label={`View Details for ${category.label}`}
              title="View Details"
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] hover:bg-slate-100 dark:hover:bg-[#334155] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] flex items-center justify-center transition-all cursor-pointer active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <Eye size={14} />
            </button>
            <span
              role="tooltip"
              className="pointer-events-none opacity-0 translate-y-1 group-hover/detail:opacity-100 group-hover/detail:translate-y-0 group-focus-within/detail:opacity-100 group-focus-within/detail:translate-y-0 transition-all duration-150 absolute right-0 top-full mt-1.5 z-30 px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border border-slate-200 dark:border-[#334155] shadow-md"
            >
              View Details
            </span>
          </div>
        )}
      </div>

      {/* Total / Used / Remaining Metrics */}
      <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50/90 dark:bg-[#1E293B]/60 border border-slate-200/70 dark:border-[#334155]/60 text-center">
        <div>
          <div className="text-[10px] font-medium text-[#64748B] dark:text-[#94A3B8]">Total</div>
          <div className="text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC] font-mono tabular-nums mt-0.5">
            {category.isUnlimited ? '∞' : category.limit.toLocaleString()}
          </div>
        </div>
        <div className="border-x border-slate-200/80 dark:border-[#334155]/70">
          <div className="text-[10px] font-medium text-[#64748B] dark:text-[#94A3B8]">Used</div>
          <div className="text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC] font-mono tabular-nums mt-0.5">
            {category.used.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-medium text-[#64748B] dark:text-[#94A3B8]">Remaining</div>
          <div
            className={`text-xs font-extrabold font-mono tabular-nums mt-0.5 ${
              status.tone === 'red'
                ? 'text-rose-600 dark:text-rose-400'
                : status.tone === 'amber'
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {category.isUnlimited ? '∞' : status.remaining.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Horizontal Animated Progress Bar */}
      <QuotaProgressBar
        used={category.used}
        limit={category.limit}
        isUnlimited={category.isUnlimited}
        unitLabel={category.unitLabel}
        heightClass="h-2"
        ariaLabel={`${category.label} usage`}
      />

      {/* Footer: Quota Status Label */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-[#1E293B] text-[11px]">
        <span className="text-[#64748B] dark:text-[#94A3B8] font-medium">Status</span>
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${statusBadgeClass}`}
        >
          <StatusIcon size={12} className="shrink-0" aria-hidden="true" />
          <span>{status.label}</span>
        </span>
      </div>
    </div>
  );
};

export default QuotaUsageCard;
