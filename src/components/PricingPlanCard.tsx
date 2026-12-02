import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Crown,
  Film,
  Gem,
  Gift,
  HardDrive,
  Layers,
  Loader2,
  Newspaper,
  Shield,
  ShoppingBag,
  Sparkles,
  Tag,
  Video,
  Wand2
} from 'lucide-react';
import { BillingCycle, QuotaTierConfig, QuotaTierName } from '../types';
import { getGeminiQuotaLimit } from './GeminiView';
import { getGeminiImageQuotaLimit } from './GenerateAIImageView';
import {
  formatTierStorage,
  getPlanCategory,
  getTierAccessAndSupport,
  getTierPriceDetails
} from '../utils/subscriptionHelpers';

export const renderTierIcon = (name: QuotaTierName, className = 'w-5 h-5') => {
  switch (name) {
    case 'Free':
      return <Gift className={`${className} text-emerald-600 dark:text-emerald-400`} />;
    case 'Bronze':
      return <Shield className={`${className} text-amber-700 dark:text-amber-500`} />;
    case 'Silver':
      return <Layers className={`${className} text-slate-600 dark:text-slate-300`} />;
    case 'Ruby':
      return <Gem className={`${className} text-rose-600 dark:text-rose-400`} />;
    case 'Gold':
      return <Crown className={`${className} text-amber-500 dark:text-amber-400`} />;
    case 'Diamond':
      return <Sparkles className={`${className} text-cyan-600 dark:text-cyan-400`} />;
    case 'Platinum':
      return <Award className={`${className} text-indigo-600 dark:text-indigo-400`} />;
    case 'Sapphire':
      return <Gem className={`${className} text-blue-600 dark:text-blue-400`} />;
    case 'Emerald':
      return <Gem className={`${className} text-emerald-600 dark:text-emerald-400`} />;
    case 'Amethyst':
      return <Gem className={`${className} text-purple-600 dark:text-purple-400`} />;
    case 'Pearl':
      return <Award className={`${className} text-slate-700 dark:text-slate-200`} />;
    case 'Obsidian':
      return <Crown className={`${className} text-zinc-900 dark:text-zinc-100`} />;
    case 'Titanium':
      return <HardDrive className={`${className} text-slate-700 dark:text-slate-200`} />;
  }
};

export interface PricingPlanCardProps {
  tierName: QuotaTierName;
  tier: QuotaTierConfig;
  billingCycle: BillingCycle;
  isCurrent: boolean;
  isLowerTier: boolean;
  isProcessingAny: boolean;
  isThisProcessing: boolean;
  onSelectPlan: (tierName: QuotaTierName) => void;
}

export const PricingPlanCard: React.FC<PricingPlanCardProps> = ({
  tierName,
  tier,
  billingCycle,
  isCurrent,
  isLowerTier,
  isProcessingAny,
  isThisProcessing,
  onSelectPlan
}) => {
  const [showAllLimits, setShowAllLimits] = useState(false);

  const category = getPlanCategory(tierName);
  const isPopular = Boolean(tier.isPopular);
  const isFree = tierName === 'Free';
  const isPremiumCategory = category === 'Premium';

  const { price, cadence, subtext } = getTierPriceDetails(tierName, billingCycle);
  const storageLabel = formatTierStorage(tier.totalStorageBytes);
  const geminiQuota = getGeminiQuotaLimit(tierName);
  const imageQuota = getGeminiImageQuotaLimit(tierName);
  const { accessLevel, supportOption, benefits } = getTierAccessAndSupport(tierName);

  const cardSurfaceClass = isCurrent
    ? 'bg-white dark:bg-[#0F172A] border-2 border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-500/15 shadow-md'
    : isPopular
    ? 'bg-gradient-to-b from-[#EFF6FF]/75 via-white to-white dark:from-[#1E3A8A]/35 dark:via-[#0F172A] dark:to-[#0F172A] border-2 border-[#2563EB] dark:border-[#3B82F6] shadow-lg shadow-blue-600/10 dark:shadow-blue-950/40'
    : 'bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] hover:border-slate-300 dark:hover:border-[#334155] shadow-2xs hover:shadow-md';

  const iconContainerClass = isPopular
    ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/60 border border-[#BFDBFE] dark:border-[#3B82F6]/40'
    : isFree
    ? 'bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60'
    : 'bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155]';

  return (
    <div
      id={`upgrade-card-${tierName.toLowerCase()}`}
      className={`rounded-2xl p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 relative theme-chrome-transition ${cardSurfaceClass}`}
    >
      {/* Top Status Badges */}
      {isPopular && (
        <div className="absolute -top-3 right-4 px-3 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#2563EB] dark:bg-[#3B82F6] text-white shadow-sm border border-[#1D4ED8]/20 dark:border-[#93C5FD]/30">
          Most Popular
        </div>
      )}

      {isCurrent && (
        <div className="absolute -top-3 left-4 px-3 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-600 text-white shadow-sm flex items-center gap-1">
          <CheckCircle2 size={11} aria-hidden="true" />
          <span>Current Plan</span>
        </div>
      )}

      <div className="space-y-4">
        {/* Header: Icon + Name + Plan Level Kicker */}
        <div className="flex items-start justify-between gap-3 pt-0.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconContainerClass}`}>
              {renderTierIcon(tierName)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                <span>{category === 'Free' ? 'Free Plan' : `${category} Tier`}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{accessLevel}</span>
              </div>
              <h3 className="text-lg font-extrabold text-[#0F172A] dark:text-[#F8FAFC] leading-tight truncate">
                {tier.name}
              </h3>
            </div>
          </div>
        </div>

        {/* Pricing */}
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-black tracking-tight tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
              {price}
            </span>
            <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">{cadence}</span>
          </div>
          {subtext && (
            <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">
              {subtext}
            </p>
          )}
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-2 leading-relaxed min-h-[36px]">
            {tier.description}
          </p>
        </div>

        {/* Key Capacity Summary: Usage Quota + Storage Limit */}
        <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-[#1E293B]/70 border border-slate-200/80 dark:border-[#334155]/70">
          <div>
            <div className="text-[10px] font-semibold text-[#64748B] dark:text-[#94A3B8] uppercase tracking-wider">
              Usage Quota
            </div>
            <div className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC] font-mono tabular-nums mt-0.5">
              {tier.totalItemsLimit.toLocaleString()} items
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold text-[#64748B] dark:text-[#94A3B8] uppercase tracking-wider">
              Storage Limit
            </div>
            <div className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC] font-mono tabular-nums mt-0.5">
              {storageLabel}
            </div>
          </div>
        </div>

        {/* Available Features & Premium Benefits */}
        <div className="space-y-2 pt-1">
          <div className="text-[11px] font-bold text-[#334155] dark:text-[#E2E8F0]">
            Included Features & Benefits
          </div>
          <ul className="space-y-1.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
            <li className="flex items-start gap-2">
              <Check size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Gemini AI Chat:{' '}
                <strong className="font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {geminiQuota.isUnlimited ? 'Unlimited' : `${geminiQuota.limit.toLocaleString()} prompts`}
                </strong>
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Check size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>
                AI Image Tokens:{' '}
                <strong className="font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {imageQuota.isUnlimited ? 'Unlimited' : `${imageQuota.limit.toLocaleString()} tokens`}
                </strong>
              </span>
            </li>
            {benefits.map((benefit, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <Check size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{benefit}</span>
              </li>
            ))}
            <li className="flex items-start gap-2">
              <Check size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>Support: {supportOption}</span>
            </li>
          </ul>
        </div>

        {/* Expandable Category Quota Breakdown */}
        <div className="pt-2 border-t border-slate-100 dark:border-[#1E293B]">
          <button
            type="button"
            onClick={() => setShowAllLimits((prev) => !prev)}
            className="w-full flex items-center justify-between text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors cursor-pointer py-1"
            aria-expanded={showAllLimits}
          >
            <span>Content Quota Breakdown</span>
            {showAllLimits ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {showAllLimits && (
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] text-[#475569] dark:text-[#CBD5E1] pt-1">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Video size={12} className="text-[#64748B] dark:text-[#94A3B8]" />
                  Videos
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {tier.limits.videos.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Clapperboard size={12} className="text-rose-500" />
                  Shorts
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {(tier.limits.shorts ?? 5).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Newspaper size={12} className="text-blue-500" />
                  News
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {tier.limits.news.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Film size={12} className="text-amber-500" />
                  Photos
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {tier.limits.photos.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <BarChart3 size={12} className="text-emerald-500" />
                  Polls
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {tier.limits.polls.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Award size={12} className="text-purple-500" />
                  Quizzes
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {tier.limits.quiz.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Layers size={12} className="text-emerald-600" />
                  Pages
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {(tier.limits.pages ?? 10).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Calendar size={12} className="text-blue-600" />
                  Events
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {(tier.limits.events ?? 10).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <ShoppingBag size={12} className="text-emerald-600" />
                  Shopping
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {(tier.limits.shopping ?? tier.limits.products).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Tag size={12} className="text-rose-500" />
                  Tags/Item
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {(tier.limits.tags ?? 20).toLocaleString()}
                </span>
              </div>
              <div className="col-span-2 flex items-center justify-between pt-1 border-t border-dashed border-slate-200 dark:border-[#334155]">
                <span className="flex items-center gap-1">
                  <Wand2 size={12} className="text-violet-500" />
                  AI Tools
                </span>
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Gemini & Image Gen
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Action Button */}
      <div className="pt-5 mt-5 border-t border-slate-100 dark:border-[#1E293B]">
        {isCurrent ? (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="w-full min-h-[42px] py-2.5 px-4 text-xs font-bold rounded-xl flex items-center justify-center gap-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 cursor-not-allowed opacity-90"
          >
            <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Current Plan</span>
          </button>
        ) : isFree ? (
          <button
            type="button"
            disabled={isProcessingAny}
            onClick={() => onSelectPlan(tierName)}
            className="w-full min-h-[42px] py-2.5 px-4 text-xs font-bold rounded-xl transition-all duration-150 flex items-center justify-center gap-2 bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] text-[#0F172A] dark:text-[#F8FAFC] border border-slate-200 dark:border-[#334155] cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            {isThisProcessing ? (
              <>
                <Loader2 size={15} className="animate-spin shrink-0" />
                <span>Processing...</span>
              </>
            ) : (
              <span>Switch to Free Plan</span>
            )}
          </button>
        ) : isLowerTier ? (
          <button
            type="button"
            id={`btn-buy-now-${tierName.toLowerCase()}`}
            disabled={isProcessingAny}
            onClick={() => onSelectPlan(tierName)}
            className="w-full min-h-[42px] py-2.5 px-4 text-xs font-bold rounded-xl transition-all duration-150 flex items-center justify-center gap-2 bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] text-[#334155] dark:text-[#E2E8F0] border border-slate-200 dark:border-[#334155] cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            {isThisProcessing ? (
              <>
                <Loader2 size={15} className="animate-spin shrink-0" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Sparkles size={14} className="text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
                <span>Switch to {tier.name}</span>
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            id={`btn-buy-now-${tierName.toLowerCase()}`}
            disabled={isProcessingAny}
            onClick={() => onSelectPlan(tierName)}
            className={`group w-full min-h-[42px] py-2.5 px-4 text-xs sm:text-[13px] font-bold rounded-xl transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-[#60A5FA] dark:focus-visible:ring-offset-[#0F172A] ${
              isPremiumCategory
                ? 'text-white bg-gradient-to-r from-[#1E293B] via-[#0F172A] to-[#1E3A8A] hover:from-[#0F172A] hover:to-[#1D4ED8] dark:from-[#3B82F6] dark:via-[#4F46E5] dark:to-[#6366F1] dark:hover:from-[#60A5FA] dark:hover:to-[#818CF8] border border-slate-800/40 dark:border-[#93C5FD]/30 shadow-sm hover:shadow-md'
                : 'text-white bg-gradient-to-r from-[#2563EB] via-[#3B5BDB] to-[#4F46E5] hover:from-[#1D4ED8] hover:via-[#364FC7] hover:to-[#4338CA] dark:from-[#3B82F6] dark:via-[#4F46E5] dark:to-[#6366F1] dark:hover:from-[#60A5FA] dark:hover:to-[#818CF8] border border-[#1D4ED8]/25 dark:border-[#93C5FD]/30 shadow-sm hover:shadow-md hover:shadow-blue-600/20'
            }`}
          >
            {isThisProcessing ? (
              <>
                <Loader2 size={15} className="animate-spin shrink-0" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                {isPremiumCategory || isPopular ? (
                  <Crown
                    size={15}
                    className="text-amber-300 dark:text-amber-200 shrink-0 transition-transform duration-150 group-hover:scale-110"
                    aria-hidden="true"
                  />
                ) : (
                  <Sparkles
                    size={15}
                    className="text-amber-300 dark:text-amber-200 shrink-0 transition-transform duration-150 group-hover:scale-110"
                    aria-hidden="true"
                  />
                )}
                <span>{isPremiumCategory ? 'Premium Upgrade' : 'Upgrade Plan'}</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default PricingPlanCard;
