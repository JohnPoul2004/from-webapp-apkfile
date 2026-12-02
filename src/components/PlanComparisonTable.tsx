import React, { useMemo, useState } from 'react';
import { Check, Minus } from 'lucide-react';
import { BillingCycle, QuotaTierName } from '../types';
import { QUOTA_TIERS, QUOTA_TIER_NAMES } from '../data/quotaTiers';
import { getGeminiQuotaLimit } from './GeminiView';
import { getGeminiImageQuotaLimit } from './GenerateAIImageView';
import {
  formatTierStorage,
  getPlanCategory,
  getTierAccessAndSupport,
  getTierPriceDetails
} from '../utils/subscriptionHelpers';

interface PlanComparisonTableProps {
  activeTier: QuotaTierName;
  billingCycle: BillingCycle;
}

const KEY_TIER_REPRESENTATIVES: QuotaTierName[] = ['Free', 'Bronze', 'Gold', 'Obsidian'];

export const PlanComparisonTable: React.FC<PlanComparisonTableProps> = ({
  activeTier,
  billingCycle
}) => {
  const [viewMode, setViewMode] = useState<'key' | 'all'>('key');

  const tiersToCompare = useMemo(() => {
    if (viewMode === 'all') return QUOTA_TIER_NAMES;
    if (KEY_TIER_REPRESENTATIVES.includes(activeTier)) return KEY_TIER_REPRESENTATIVES;
    // Include activeTier cleanly in Key Tiers order if user is on another tier
    const merged = [...KEY_TIER_REPRESENTATIVES, activeTier];
    return QUOTA_TIER_NAMES.filter((t) => merged.includes(t));
  }, [viewMode, activeTier]);

  const rows: {
    id: string;
    category: string;
    label: string;
    renderValue: (tierName: QuotaTierName) => React.ReactNode;
  }[] = [
    {
      id: 'price',
      category: 'Pricing',
      label: 'Plan Price',
      renderValue: (tierName) => {
        const { price, cadence } = getTierPriceDetails(tierName, billingCycle);
        return (
          <div className="font-mono tabular-nums">
            <span className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">{price}</span>
            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] ml-1">{cadence}</span>
          </div>
        );
      }
    },
    {
      id: 'monthly-quota',
      category: 'Monthly Usage Quota',
      label: 'Total Monthly Quota',
      renderValue: (tierName) => (
        <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
          {QUOTA_TIERS[tierName].totalItemsLimit.toLocaleString()} items
        </span>
      )
    },
    {
      id: 'storage',
      category: 'Storage Capacity',
      label: 'Storage Capacity',
      renderValue: (tierName) => (
        <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
          {formatTierStorage(QUOTA_TIERS[tierName].totalStorageBytes)}
        </span>
      )
    },
    {
      id: 'videos-shorts',
      category: 'Available Features',
      label: 'Videos & Shorts',
      renderValue: (tierName) => {
        const l = QUOTA_TIERS[tierName].limits;
        return (
          <span className="font-mono tabular-nums">
            {l.videos.toLocaleString()} / {l.shorts.toLocaleString()}
          </span>
        );
      }
    },
    {
      id: 'news-photos',
      category: 'Available Features',
      label: 'News & Photos',
      renderValue: (tierName) => {
        const l = QUOTA_TIERS[tierName].limits;
        return (
          <span className="font-mono tabular-nums">
            {l.news.toLocaleString()} / {l.photos.toLocaleString()}
          </span>
        );
      }
    },
    {
      id: 'pages-events',
      category: 'Available Features',
      label: 'Pages & Events',
      renderValue: (tierName) => {
        const l = QUOTA_TIERS[tierName].limits;
        return (
          <span className="font-mono tabular-nums">
            {l.pages.toLocaleString()} / {l.events.toLocaleString()}
          </span>
        );
      }
    },
    {
      id: 'tags',
      category: 'Available Features',
      label: 'Tags per Item',
      renderValue: (tierName) => (
        <span className="font-mono tabular-nums">
          Up to {QUOTA_TIERS[tierName].limits.tags.toLocaleString()}
        </span>
      )
    },
    {
      id: 'gemini-ai',
      category: 'Premium Tools',
      label: 'Gemini AI Chat',
      renderValue: (tierName) => {
        const q = getGeminiQuotaLimit(tierName);
        return q.isUnlimited ? (
          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
            <Check size={14} />
            Unlimited
          </span>
        ) : (
          <span className="font-mono tabular-nums">{q.limit.toLocaleString()} / mo</span>
        );
      }
    },
    {
      id: 'image-tokens',
      category: 'Premium Tools',
      label: 'AI Image Tokens',
      renderValue: (tierName) => {
        const q = getGeminiImageQuotaLimit(tierName);
        return q.isUnlimited ? (
          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
            <Check size={14} />
            Unlimited
          </span>
        ) : (
          <span className="font-mono tabular-nums">{q.limit.toLocaleString()} / mo</span>
        );
      }
    },
    {
      id: 'cloud-caching',
      category: 'Premium Tools',
      label: 'Enhanced Cloud Caching',
      renderValue: (tierName) => {
        const { cloudCaching } = getTierAccessAndSupport(tierName);
        return cloudCaching ? (
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
            <Check size={14} />
          </span>
        ) : (
          <span className="inline-flex items-center justify-center text-slate-400 dark:text-slate-600">
            <Minus size={14} />
          </span>
        );
      }
    },
    {
      id: 'access-level',
      category: 'Access Levels',
      label: 'Access Level',
      renderValue: (tierName) => (
        <span className="text-xs font-semibold text-[#334155] dark:text-[#E2E8F0]">
          {getTierAccessAndSupport(tierName).accessLevel}
        </span>
      )
    },
    {
      id: 'priority-access',
      category: 'Access Levels',
      label: 'Priority Throughput',
      renderValue: (tierName) => {
        const { priorityAccess } = getTierAccessAndSupport(tierName);
        return priorityAccess ? (
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
            <Check size={14} />
          </span>
        ) : (
          <span className="inline-flex items-center justify-center text-slate-400 dark:text-slate-600">
            <Minus size={14} />
          </span>
        );
      }
    },
    {
      id: 'support',
      category: 'Support Options',
      label: 'Support Options',
      renderValue: (tierName) => (
        <span className="text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
          {getTierAccessAndSupport(tierName).supportOption}
        </span>
      )
    }
  ];

  return (
    <section
      id="plan-comparison-section"
      aria-labelledby="plan-comparison-heading"
      className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl overflow-hidden shadow-2xs theme-chrome-transition"
    >
      <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3
            id="plan-comparison-heading"
            className="text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight"
          >
            Compare Subscription Plans
          </h3>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Side-by-side breakdown of monthly quotas, storage capacity, AI tools, access levels, and support.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#1E293B] rounded-xl border border-slate-200/80 dark:border-[#334155] self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('key')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'key'
                ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] shadow-2xs'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            Key Tiers (Free – Premium)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'all'
                ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] shadow-2xs'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            All {QUOTA_TIER_NAMES.length} Plans
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-[#1E293B] bg-slate-50/80 dark:bg-[#09090B]/40">
              <th
                scope="col"
                className="py-3.5 px-4 sm:px-5 text-xs font-bold text-[#475569] dark:text-[#94A3B8] sticky left-0 bg-slate-50 dark:bg-[#0F172A] z-10 min-w-[180px] border-r border-slate-200/80 dark:border-[#1E293B]"
              >
                Feature / Limit
              </th>
              {tiersToCompare.map((tierName) => {
                const isActive = activeTier === tierName;
                const isPopular = Boolean(QUOTA_TIERS[tierName].isPopular);
                const category = getPlanCategory(tierName);
                return (
                  <th
                    key={tierName}
                    scope="col"
                    className={`py-3.5 px-4 text-xs font-bold min-w-[135px] ${
                      isPopular
                        ? 'bg-[#EFF6FF]/60 dark:bg-[#1E3A8A]/20 text-[#1D4ED8] dark:text-[#93C5FD]'
                        : isActive
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300'
                        : 'text-[#0F172A] dark:text-[#F8FAFC]'
                    }`}
                  >
                    <div className="text-[10px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                      {category === 'Free' ? 'Free Plan' : `${category}`}
                      {isPopular ? ' · Most Popular' : ''}
                      {isActive ? ' · Current' : ''}
                    </div>
                    <div className="text-sm font-extrabold mt-0.5">{tierName}</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B] text-xs">
            {rows.map((row) => (
              <tr
                key={row.id}
                className="hover:bg-slate-50/70 dark:hover:bg-[#1E293B]/35 transition-colors"
              >
                <th
                  scope="row"
                  className="py-3 px-4 sm:px-5 font-semibold text-[#334155] dark:text-[#E2E8F0] sticky left-0 bg-white dark:bg-[#0F172A] z-10 border-r border-slate-200/80 dark:border-[#1E293B]"
                >
                  <div className="text-[10px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                    {row.category}
                  </div>
                  <div>{row.label}</div>
                </th>
                {tiersToCompare.map((tierName) => {
                  const isPopular = Boolean(QUOTA_TIERS[tierName].isPopular);
                  const isActive = activeTier === tierName;
                  return (
                    <td
                      key={`${row.id}-${tierName}`}
                      className={`py-3 px-4 text-[#475569] dark:text-[#CBD5E1] ${
                        isPopular
                          ? 'bg-[#EFF6FF]/35 dark:bg-[#1E3A8A]/10'
                          : isActive
                          ? 'bg-emerald-50/30 dark:bg-emerald-950/10'
                          : ''
                      }`}
                    >
                      {row.renderValue(tierName)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default PlanComparisonTable;
