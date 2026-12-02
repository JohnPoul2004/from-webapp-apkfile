import React from 'react';
import { motion } from 'motion/react';

export type QuotaStatusLabel = 'Available' | 'Almost Reached' | 'Limit Reached' | 'Exceeded';
export type QuotaStatusTone = 'green' | 'amber' | 'red';

export interface QuotaStatusInfo {
  label: QuotaStatusLabel;
  tone: QuotaStatusTone;
  rawPercent: number;
  barPercent: number;
  remaining: number;
}

export const getQuotaStatusInfo = (
  used: number,
  limit: number,
  isUnlimited = false
): QuotaStatusInfo => {
  if (isUnlimited) {
    return {
      label: 'Available',
      tone: 'green',
      rawPercent: 0,
      barPercent: 0,
      remaining: Infinity
    };
  }

  const safeLimit = Math.max(0, limit);
  const safeUsed = Math.max(0, used);
  const remaining = Math.max(0, safeLimit - safeUsed);
  const rawPercent =
    safeLimit > 0 ? Math.round((safeUsed / safeLimit) * 100) : safeUsed > 0 ? 100 : 0;
  const barPercent = Math.min(100, Math.max(0, rawPercent));

  if (safeUsed > safeLimit) {
    return {
      label: 'Exceeded',
      tone: 'red',
      rawPercent,
      barPercent: 100,
      remaining: 0
    };
  }

  if (safeLimit > 0 && safeUsed === safeLimit) {
    return {
      label: 'Limit Reached',
      tone: 'red',
      rawPercent: 100,
      barPercent: 100,
      remaining: 0
    };
  }

  if (rawPercent >= 75) {
    return {
      label: 'Almost Reached',
      tone: 'amber',
      rawPercent,
      barPercent,
      remaining
    };
  }

  return {
    label: 'Available',
    tone: 'green',
    rawPercent,
    barPercent,
    remaining
  };
};

interface QuotaProgressBarProps {
  used: number;
  limit: number;
  isUnlimited?: boolean;
  unitLabel?: string;
  heightClass?: string;
  showHeaderStats?: boolean;
  ariaLabel?: string;
}

export const QuotaProgressBar: React.FC<QuotaProgressBarProps> = ({
  used,
  limit,
  isUnlimited = false,
  unitLabel = '',
  heightClass = 'h-2.5',
  showHeaderStats = true,
  ariaLabel = 'Quota usage progress'
}) => {
  const status = getQuotaStatusInfo(used, limit, isUnlimited);

  const barFillClass =
    status.tone === 'red'
      ? 'bg-rose-600 dark:bg-rose-500'
      : status.tone === 'amber'
      ? 'bg-amber-500 dark:bg-amber-400'
      : 'bg-emerald-600 dark:bg-emerald-500';

  const percentTextClass =
    status.tone === 'red'
      ? 'text-rose-700 dark:text-rose-400'
      : status.tone === 'amber'
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-emerald-700 dark:text-emerald-400';

  const suffix = unitLabel ? ` ${unitLabel}` : '';

  return (
    <div className="space-y-1.5">
      {showHeaderStats && (
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] font-mono tabular-nums">
            {used.toLocaleString()}
            <span className="font-normal text-[#64748B] dark:text-[#94A3B8]">
              {' '}
              / {isUnlimited ? 'Unlimited' : `${limit.toLocaleString()}${suffix}`}
            </span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
              {isUnlimited ? 'Unlimited left' : `${status.remaining.toLocaleString()} left`}
            </span>
            {!isUnlimited && (
              <span className={`text-[11px] font-extrabold font-mono tabular-nums ${percentTextClass}`}>
                {status.rawPercent}%
              </span>
            )}
          </div>
        </div>
      )}

      <div
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuemin={0}
        aria-valuemax={isUnlimited ? undefined : limit}
        aria-valuenow={isUnlimited ? undefined : used}
        className={`w-full ${heightClass} bg-slate-200/80 dark:bg-[#1E293B] rounded-full overflow-hidden`}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${isUnlimited ? 12 : status.barPercent}%` }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className={`h-full rounded-full ${barFillClass}`}
        />
      </div>
    </div>
  );
};

export default QuotaProgressBar;
