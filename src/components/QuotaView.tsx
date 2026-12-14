import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clapperboard,
  Clock,
  Crown,
  Eye,
  Film,
  HardDrive,
  Layers,
  Loader2,
  Newspaper,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Timer,
  Video,
  Wand2,
  X
} from 'lucide-react';
import { auth } from '../firebase';
import { QuotaTierConfig, QuotaTierName } from '../types';
import {
  QUOTA_TIERS,
  QUOTA_CYCLE_ID_KEY,
  CachedAuthoritativeQuotaState,
  getQuotaResetDate,
  resetQuotaThisMonth,
  checkAndAutoResetQuota,
  getLastQuotaResetDate,
  getEffectiveQuotaCounts,
  getEffectiveQuotaSizes,
  getCycleAiImagesUsed,
  getCycleAiPromptsUsed
} from '../data/quotaTiers';
import {
  QUOTA_BILLING_TIMEZONE,
  QUOTA_RESET_SCHEDULE_LABEL
} from '../utils/quotaBillingCycle';
import {
  fetchAuthoritativeQuotaStatus,
  retryQuotaResetWithBackend
} from '../utils/quotaSyncClient';
import { getGeminiQuotaLimit } from './GeminiView';
import { getGeminiImageQuotaLimit } from './GenerateAIImageView';
import UpgradePlanButton from './UpgradePlanButton';
import { renderTierIcon } from './PricingPlanCard';
import QuotaProgressBar, { getQuotaStatusInfo } from './QuotaProgressBar';
import QuotaUsageCard, { QuotaCategoryCardItem } from './QuotaUsageCard';
import QuotaHistorySection from './QuotaHistorySection';
import { formatTierStorage } from '../utils/subscriptionHelpers';
import {
  fetchQuotaHistory,
  QuotaHistoryEntry,
  syncQuotaSnapshotAndHistory
} from '../utils/quotaHistoryHelper';

interface QuotaViewProps {
  quotaCounts: {
    videos: number;
    shorts?: number;
    news: number;
    photos: number;
    polls: number;
    quiz: number;
    pages: number;
    events: number;
    shopping?: number;
  };
  quotaSizes: {
    videos: number;
    shorts?: number;
    news: number;
    photos: number;
    polls: number;
    quiz: number;
    pages: number;
    events: number;
    shopping?: number;
  };
  activeTier: QuotaTierName;
  snapshotsReady?: boolean;
  authoritativeStatus?: CachedAuthoritativeQuotaState | null;
  onSelectTier?: (tier: QuotaTierName) => void;
  onNavigateToUpgrade?: () => void;
  onResetQuota?: () => void;
}

const formatBytes = (bytes: number): string => {
  if (!bytes || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

export const QuotaView: React.FC<QuotaViewProps> = ({
  quotaCounts,
  quotaSizes,
  activeTier,
  snapshotsReady = true,
  authoritativeStatus,
  onNavigateToUpgrade,
  onResetQuota
}) => {
  const currentConfig: QuotaTierConfig = QUOTA_TIERS[activeTier] || QUOTA_TIERS.Free;
  const uid = auth.currentUser?.uid || 'guest';

  const [resetDate, setResetDate] = useState<Date>(() =>
    authoritativeStatus?.nextResetAt
      ? new Date(authoritativeStatus.nextResetAt)
      : getQuotaResetDate()
  );
  const [lastResetDate, setLastResetDate] = useState<Date | null>(() =>
    authoritativeStatus?.lastResetAt
      ? new Date(authoritativeStatus.lastResetAt)
      : getLastQuotaResetDate()
  );
  const [now, setNow] = useState<Date>(() => new Date());
  const [quotaRev, setQuotaRev] = useState<number>(0);

  // AI Quota States (synced live via cycle events & backend)
  const [monthlyImagesUsed, setMonthlyImagesUsed] = useState<number>(() =>
    authoritativeStatus?.aiImagesUsed ?? getCycleAiImagesUsed()
  );
  const [monthlyGeminiUsed, setMonthlyGeminiUsed] = useState<number>(() =>
    authoritativeStatus?.aiPromptsUsed ?? getCycleAiPromptsUsed()
  );

  // Refresh, Reset Notifications, History & Details Modal State
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isRetryingReset, setIsRetryingReset] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [resetErrorNotice, setResetErrorNotice] = useState<string | null>(null);
  const [resetSuccessNotice, setResetSuccessNotice] = useState<{
    cycleId: string;
    lastResetAt: string;
    nextResetAt: string;
  } | null>(null);
  const [historyEntries, setHistoryEntries] = useState<QuotaHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState<boolean>(false);
  const [focusedDetailCategoryId, setFocusedDetailCategoryId] = useState<string | null>(null);
  const [categoryStatusFilter, setCategoryStatusFilter] = useState<
    'all' | 'Available' | 'Almost Reached' | 'Attention'
  >('all');

  const mountedRef = useRef(true);
  const rolloverInFlightRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const showResetSuccessIfNew = useCallback(
    (cycleId: string, lastResetIso: string, nextResetIso: string, forceShow = false) => {
      try {
        const ackKey = `dmm_quota_ack_reset_${uid}`;
        const ackedCycle = localStorage.getItem(ackKey);
        if (!forceShow && ackedCycle === cycleId) return;
      } catch {}
      setResetErrorNotice(null);
      setResetSuccessNotice({
        cycleId,
        lastResetAt: lastResetIso,
        nextResetAt: nextResetIso
      });
    },
    [uid]
  );

  const dismissResetSuccess = useCallback(() => {
    if (resetSuccessNotice?.cycleId) {
      try {
        localStorage.setItem(`dmm_quota_ack_reset_${uid}`, resetSuccessNotice.cycleId);
      } catch {}
    }
    setResetSuccessNotice(null);
  }, [resetSuccessNotice, uid]);

  // Sync local view whenever authoritativeStatus prop changes
  useEffect(() => {
    if (!authoritativeStatus) return;
    if (authoritativeStatus.nextResetAt) {
      const nextD = new Date(authoritativeStatus.nextResetAt);
      if (!isNaN(nextD.getTime())) setResetDate(nextD);
    }
    setLastResetDate(
      authoritativeStatus.lastResetAt ? new Date(authoritativeStatus.lastResetAt) : null
    );
    setMonthlyImagesUsed(authoritativeStatus.aiImagesUsed ?? getCycleAiImagesUsed());
    setMonthlyGeminiUsed(authoritativeStatus.aiPromptsUsed ?? getCycleAiPromptsUsed());
    setQuotaRev((r) => r + 1);

    if (
      authoritativeStatus.resetStatus === 'error' ||
      authoritativeStatus.resetStatus === 'pending_retry'
    ) {
      setResetErrorNotice(
        authoritativeStatus.lastError ||
          'Automatic monthly quota reset could not complete. Retry is scheduled.'
      );
    } else {
      setResetErrorNotice(null);
      if (authoritativeStatus.lastResetAt && authoritativeStatus.lastResetCycleId) {
        const resetAgeMs = Date.now() - new Date(authoritativeStatus.lastResetAt).getTime();
        if (resetAgeMs >= 0 && resetAgeMs <= 24 * 60 * 60 * 1000) {
          showResetSuccessIfNew(
            authoritativeStatus.lastResetCycleId,
            authoritativeStatus.lastResetAt,
            authoritativeStatus.nextResetAt,
            false
          );
        }
      }
    }
  }, [authoritativeStatus, showResetSuccessIfNew]);

  // Automatically check and reset only AFTER initial Firestore snapshots are loaded
  useEffect(() => {
    if (!snapshotsReady) return;
    const didAutoReset = checkAndAutoResetQuota(quotaCounts as any, quotaSizes as any);
    if (didAutoReset) {
      const nextReset = getQuotaResetDate();
      setResetDate(nextReset);
      setLastResetDate(getLastQuotaResetDate());
      setMonthlyImagesUsed(0);
      setMonthlyGeminiUsed(0);
      setQuotaRev((r) => r + 1);
      if (onResetQuota) {
        onResetQuota();
      }
    }
  }, [snapshotsReady, quotaCounts, quotaSizes, onResetQuota]);

  // Countdown tick & automatic expiration rollover via backend (or local fallback)
  useEffect(() => {
    const interval = setInterval(() => {
      const current = new Date();
      setNow(current);
      if (resetDate.getTime() <= current.getTime() && !rolloverInFlightRef.current) {
        rolloverInFlightRef.current = true;
        const triggerRollover = async () => {
          try {
            if (auth.currentUser) {
              const status = await fetchAuthoritativeQuotaStatus();
              if (status && mountedRef.current) {
                setResetDate(new Date(status.nextResetAt));
                setLastResetDate(status.lastResetAt ? new Date(status.lastResetAt) : null);
                setMonthlyImagesUsed(status.aiImagesUsed);
                setMonthlyGeminiUsed(status.aiPromptsUsed);
                setQuotaRev((r) => r + 1);
                if (onResetQuota) onResetQuota();
                return;
              }
            }
          } catch {
            // Fallback to local cycle rollover if offline
          }
          if (snapshotsReady) {
            const nextDate = resetQuotaThisMonth(quotaCounts as any, quotaSizes as any);
            if (mountedRef.current) {
              setResetDate(nextDate);
              setLastResetDate(getLastQuotaResetDate() || new Date());
              setMonthlyImagesUsed(0);
              setMonthlyGeminiUsed(0);
              setQuotaRev((r) => r + 1);
              if (onResetQuota) onResetQuota();
            }
          }
        };
        void triggerRollover().finally(() => {
          rolloverInFlightRef.current = false;
        });
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [resetDate, quotaCounts, quotaSizes, snapshotsReady, onResetQuota]);

  // Listen to quota reset, authoritative state sync & AI usage updates
  useEffect(() => {
    const handleStateUpdated = (e: any) => {
      const st = e?.detail?.state as CachedAuthoritativeQuotaState | undefined;
      if (st) {
        setResetDate(new Date(st.nextResetAt));
        setLastResetDate(st.lastResetAt ? new Date(st.lastResetAt) : null);
        setMonthlyImagesUsed(st.aiImagesUsed ?? getCycleAiImagesUsed());
        setMonthlyGeminiUsed(st.aiPromptsUsed ?? getCycleAiPromptsUsed());
      } else {
        setResetDate(getQuotaResetDate());
        setLastResetDate(getLastQuotaResetDate());
      }
      setQuotaRev((r) => r + 1);
    };

    const handleResetEvent = async (e: any) => {
      const nextIso = e?.detail?.nextResetDate
        ? new Date(e.detail.nextResetDate).toISOString()
        : getQuotaResetDate().toISOString();
      const lastIso = e?.detail?.lastResetDate
        ? new Date(e.detail.lastResetDate).toISOString()
        : (getLastQuotaResetDate() || new Date()).toISOString();
      const cycleId =
        e?.detail?.cycleId ||
        (() => {
          try {
            return localStorage.getItem(QUOTA_CYCLE_ID_KEY) || `cycle_${Date.now()}`;
          } catch {
            return `cycle_${Date.now()}`;
          }
        })();

      setResetDate(new Date(nextIso));
      setLastResetDate(new Date(lastIso));
      setMonthlyImagesUsed(0);
      setMonthlyGeminiUsed(0);
      setQuotaRev((r) => r + 1);
      showResetSuccessIfNew(cycleId, lastIso, nextIso, true);

      const updated = await fetchQuotaHistory(uid);
      if (mountedRef.current) setHistoryEntries(updated);
    };

    const handleImagesUpdated = () => {
      setMonthlyImagesUsed(getCycleAiImagesUsed());
    };

    const handleGeminiUpdated = () => {
      setMonthlyGeminiUsed(getCycleAiPromptsUsed());
    };

    window.addEventListener('dmm-quota-state-updated', handleStateUpdated);
    window.addEventListener('dmm-quota-reset', handleResetEvent);
    window.addEventListener('dmm-image-quota-updated', handleImagesUpdated);
    window.addEventListener('dmm-gemini-quota-updated', handleGeminiUpdated);

    return () => {
      window.removeEventListener('dmm-quota-state-updated', handleStateUpdated);
      window.removeEventListener('dmm-quota-reset', handleResetEvent);
      window.removeEventListener('dmm-image-quota-updated', handleImagesUpdated);
      window.removeEventListener('dmm-gemini-quota-updated', handleGeminiUpdated);
    };
  }, [uid]);

  // Accurate Effective Counts, Storage Sizes & Limits
  const effectiveCounts = useMemo(
    () => getEffectiveQuotaCounts(quotaCounts),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [quotaCounts, quotaRev]
  );
  const effectiveSizes = useMemo(
    () => getEffectiveQuotaSizes(quotaSizes),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [quotaSizes, quotaRev]
  );

  const shoppingUsed =
    effectiveCounts.shopping !== undefined
      ? effectiveCounts.shopping
      : (effectiveCounts as any).products || 0;

  const totalItemsUsed =
    effectiveCounts.videos +
    (effectiveCounts.shorts || 0) +
    effectiveCounts.news +
    effectiveCounts.photos +
    effectiveCounts.polls +
    effectiveCounts.quiz +
    effectiveCounts.pages +
    effectiveCounts.events +
    shoppingUsed;

  const totalStorageBytesUsed =
    effectiveSizes.videos +
    (effectiveSizes.shorts || 0) +
    effectiveSizes.news +
    effectiveSizes.photos +
    effectiveSizes.polls +
    effectiveSizes.quiz +
    effectiveSizes.pages +
    effectiveSizes.events +
    (effectiveSizes.shopping !== undefined
      ? effectiveSizes.shopping
      : (effectiveSizes as any).products || 0);

  const geminiTierLimit = getGeminiQuotaLimit(currentConfig.name);
  const imageTierLimit = getGeminiImageQuotaLimit(currentConfig.name);
  const isImageQuotaReached =
    !imageTierLimit.isUnlimited && monthlyImagesUsed >= imageTierLimit.limit;

  const overallStatus = getQuotaStatusInfo(totalItemsUsed, currentConfig.totalItemsLimit, false);
  const storagePercent =
    currentConfig.totalStorageBytes > 0
      ? Math.min(100, Math.round((totalStorageBytesUsed / currentConfig.totalStorageBytes) * 100))
      : 0;

  const categories: QuotaCategoryCardItem[] = useMemo(
    () => [
      {
        id: 'videos',
        label: 'Videos',
        sublabel: 'Embedded & Hosted Video Feeds',
        used: effectiveCounts.videos,
        limit: currentConfig.limits.videos,
        bytes: effectiveSizes.videos,
        icon: Video,
        iconBoxClass:
          'bg-slate-100 dark:bg-[#1E293B] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#334155]'
      },
      {
        id: 'shorts',
        label: 'Shorts',
        sublabel: 'Vertical Short-form Videos',
        used: effectiveCounts.shorts || 0,
        limit: currentConfig.limits.shorts ?? currentConfig.limits.videos,
        bytes: effectiveSizes.shorts || 0,
        icon: Clapperboard,
        iconBoxClass:
          'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/60'
      },
      {
        id: 'news',
        label: 'Showbiz News',
        sublabel: 'Articles, Headlines & Documentaries',
        used: effectiveCounts.news,
        limit: currentConfig.limits.news,
        bytes: effectiveSizes.news,
        icon: Newspaper,
        iconBoxClass:
          'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800/60'
      },
      {
        id: 'photos',
        label: 'Photos & Albums',
        sublabel: 'Embedded Galleries & Covers',
        used: effectiveCounts.photos,
        limit: currentConfig.limits.photos,
        bytes: effectiveSizes.photos,
        icon: Film,
        iconBoxClass:
          'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/60'
      },
      {
        id: 'polls',
        label: 'Polls & Surveys',
        sublabel: 'Audience Voting Modules',
        used: effectiveCounts.polls,
        limit: currentConfig.limits.polls,
        bytes: effectiveSizes.polls,
        icon: BarChart3,
        iconBoxClass:
          'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60'
      },
      {
        id: 'quiz',
        label: 'Interactive Quizzes',
        sublabel: 'Trivia & Leaderboard Assessments',
        used: effectiveCounts.quiz,
        limit: currentConfig.limits.quiz,
        bytes: effectiveSizes.quiz,
        icon: Award,
        iconBoxClass:
          'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800/60'
      },
      {
        id: 'pages',
        label: 'Pages & Hubs',
        sublabel: 'Location Pages & Media Aggregations',
        used: effectiveCounts.pages,
        limit: currentConfig.limits.pages ?? 10,
        bytes: effectiveSizes.pages,
        icon: Layers,
        iconBoxClass:
          'bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 border-teal-200 dark:border-teal-800/60'
      },
      {
        id: 'events',
        label: 'Events & Coverage',
        sublabel: 'Scheduled Dates & Live Timelines',
        used: effectiveCounts.events,
        limit: currentConfig.limits.events ?? 10,
        bytes: effectiveSizes.events,
        icon: Calendar,
        iconBoxClass:
          'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800/60'
      },
      {
        id: 'shopping',
        label: 'Shopping & Merch',
        sublabel: 'E-commerce Products & Store Items',
        used: shoppingUsed,
        limit: currentConfig.limits.shopping ?? currentConfig.limits.products ?? 10,
        bytes:
          effectiveSizes.shopping !== undefined
            ? effectiveSizes.shopping
            : (effectiveSizes as any).products || 0,
        icon: ShoppingBag,
        iconBoxClass:
          'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60'
      },
      {
        id: 'gemini',
        label: 'Gemini AI Prompts',
        sublabel: 'Monthly AI Chat Prompts',
        used: monthlyGeminiUsed,
        limit: geminiTierLimit.limit,
        isUnlimited: geminiTierLimit.isUnlimited,
        bytes: 0,
        unitLabel: 'prompts',
        icon: Sparkles,
        iconBoxClass:
          'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/60'
      },
      {
        id: 'gemini-images',
        label: 'Image Tokens',
        sublabel: 'Monthly AI Visual Generation Tokens',
        used: monthlyImagesUsed,
        limit: imageTierLimit.limit,
        isUnlimited: imageTierLimit.isUnlimited,
        bytes: 0,
        unitLabel: 'tokens',
        icon: Wand2,
        iconBoxClass:
          'bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 border-violet-200 dark:border-violet-800/60'
      }
    ],
    [
      effectiveCounts,
      effectiveSizes,
      shoppingUsed,
      currentConfig.limits,
      monthlyGeminiUsed,
      monthlyImagesUsed,
      geminiTierLimit,
      imageTierLimit
    ]
  );

  const loadQuotaHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const snapshotMap: Record<string, { label: string; used: number }> = {};
      categories.forEach((cat) => {
        snapshotMap[cat.id] = { label: cat.label, used: cat.used };
      });
      await syncQuotaSnapshotAndHistory(uid, snapshotMap, authoritativeStatus?.cycleId);
      const list = await fetchQuotaHistory(uid);
      if (mountedRef.current) {
        setHistoryEntries(list);
      }
    } catch {
      if (mountedRef.current) {
        setHistoryError('Could not load quota history from storage. Please try refreshing.');
      }
    } finally {
      if (mountedRef.current) {
        setHistoryLoading(false);
      }
    }
  }, [uid, categories, authoritativeStatus?.cycleId]);

  useEffect(() => {
    loadQuotaHistory();
  }, [loadQuotaHistory]);

  const handleRetryReset = async () => {
    if (isRetryingReset) return;
    setIsRetryingReset(true);
    setResetErrorNotice(null);
    try {
      if (auth.currentUser) {
        const res = await retryQuotaResetWithBackend();
        if (res.status && mountedRef.current) {
          setResetDate(new Date(res.status.nextResetAt));
          setLastResetDate(res.status.lastResetAt ? new Date(res.status.lastResetAt) : null);
          setMonthlyImagesUsed(res.status.aiImagesUsed);
          setMonthlyGeminiUsed(res.status.aiPromptsUsed);
          setQuotaRev((r) => r + 1);
          if (res.didReset && res.status.lastResetAt) {
            showResetSuccessIfNew(
              res.status.cycleId,
              res.status.lastResetAt,
              res.status.nextResetAt,
              true
            );
          }
        }
      } else {
        const didReset = checkAndAutoResetQuota(quotaCounts as any, quotaSizes as any);
        if (didReset && mountedRef.current) {
          const nextD = getQuotaResetDate();
          const lastD = getLastQuotaResetDate() || new Date();
          setResetDate(nextD);
          setLastResetDate(lastD);
          setMonthlyImagesUsed(0);
          setMonthlyGeminiUsed(0);
          setQuotaRev((r) => r + 1);
          showResetSuccessIfNew(
            localStorage.getItem(QUOTA_CYCLE_ID_KEY) || `cycle_${Date.now()}`,
            lastD.toISOString(),
            nextD.toISOString(),
            true
          );
        }
      }
      await loadQuotaHistory();
    } catch (err: any) {
      if (mountedRef.current) {
        setResetErrorNotice(
          err?.message || 'Automatic monthly quota reset retry failed. Please try again.'
        );
      }
    } finally {
      if (mountedRef.current) {
        setIsRetryingReset(false);
      }
    }
  };

  const handleRefreshQuota = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setRefreshError(null);

    try {
      window.dispatchEvent(new Event('local_items_updated'));

      if (auth.currentUser) {
        const status = await fetchAuthoritativeQuotaStatus();
        if (status && mountedRef.current) {
          setResetDate(new Date(status.nextResetAt));
          setLastResetDate(status.lastResetAt ? new Date(status.lastResetAt) : null);
          setMonthlyImagesUsed(status.aiImagesUsed);
          setMonthlyGeminiUsed(status.aiPromptsUsed);
          setQuotaRev((r) => r + 1);
        }
      } else {
        setMonthlyImagesUsed(getCycleAiImagesUsed());
        setMonthlyGeminiUsed(getCycleAiPromptsUsed());
        setResetDate(getQuotaResetDate());
        setLastResetDate(getLastQuotaResetDate());
      }

      await loadQuotaHistory();
    } catch {
      if (mountedRef.current) {
        setRefreshError('Failed to refresh quota metrics. Please try again.');
      }
    } finally {
      setTimeout(() => {
        if (mountedRef.current) setIsRefreshing(false);
      }, 280);
    }
  };

  const filteredCategories = useMemo(() => {
    if (categoryStatusFilter === 'all') return categories;
    return categories.filter((cat) => {
      const status = getQuotaStatusInfo(cat.used, cat.limit, cat.isUnlimited);
      if (categoryStatusFilter === 'Attention') {
        return status.label === 'Limit Reached' || status.label === 'Exceeded';
      }
      return status.label === categoryStatusFilter;
    });
  }, [categories, categoryStatusFilter]);

  const timeDiff = Math.max(0, resetDate.getTime() - now.getTime());
  const daysLeft = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
  const hoursLeft = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutesLeft = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
  const secondsLeft = Math.floor((timeDiff % (1000 * 60)) / 1000);

  const formattedDate = resetDate.toLocaleDateString('en-US', {
    timeZone: QUOTA_BILLING_TIMEZONE,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  const formattedTime = `${resetDate.toLocaleTimeString('en-US', {
    timeZone: QUOTA_BILLING_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  })} (${QUOTA_BILLING_TIMEZONE})`;

  const formattedLastReset = lastResetDate
    ? `${lastResetDate.toLocaleString('en-US', {
        timeZone: QUOTA_BILLING_TIMEZONE,
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })} PHT`
    : null;

  const resetLifecycleBadge = (() => {
    const rs = authoritativeStatus?.resetStatus || 'idle';
    if (rs === 'error') {
      return {
        label: 'Reset Failed',
        cls: 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
      };
    }
    if (rs === 'pending_retry') {
      return {
        label: 'Retry Scheduled',
        cls: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
      };
    }
    if (resetSuccessNotice) {
      return {
        label: 'Reset Completed',
        cls: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
      };
    }
    return {
      label: 'Scheduled & Active',
      cls: 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-[#2563EB] dark:text-[#60A5FA] border-[#BFDBFE] dark:border-[#3B82F6]/35'
    };
  })();

  const overallBadgeClass =
    overallStatus.tone === 'red'
      ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
      : overallStatus.tone === 'amber'
      ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
      : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60';

  return (
    <div
      id="quota-dashboard-container"
      className="max-w-7xl mx-auto px-2 sm:px-4 py-4 sm:py-6 space-y-6 theme-chrome-transition"
    >
      {/* 1. Quota Overview Header & Actions */}
      <section className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl p-5 sm:p-6 shadow-2xs space-y-5 theme-chrome-transition">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-[#1E293B] pb-5">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border border-[#BFDBFE] dark:border-[#3B82F6]/35 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <BarChart3 size={21} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                  Quota Overview
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${overallBadgeClass}`}
                >
                  <span>{overallStatus.label}</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                <span className="inline-flex items-center gap-1 font-semibold text-[#334155] dark:text-[#E2E8F0]">
                  {renderTierIcon(currentConfig.name, 'w-3.5 h-3.5')}
                  <span>{currentConfig.name} Plan</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentConfig.tagline}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatTierStorage(currentConfig.totalStorageBytes)} storage capacity
                </span>
              </div>
            </div>
          </div>

          {/* Quota Actions: Refresh Quota (icon-only), View Details (icon-only), Upgrade Now (primary) */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
            {/* Refresh Quota - Icon-only button */}
            <div className="relative group/refresh shrink-0">
              <button
                type="button"
                id="btn-refresh-quota"
                onClick={handleRefreshQuota}
                disabled={isRefreshing}
                aria-label="Refresh Quota"
                title="Refresh Quota"
                className="h-10 w-10 min-w-[40px] rounded-xl border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] hover:bg-slate-100 dark:hover:bg-[#334155] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] flex items-center justify-center transition-all cursor-pointer active:scale-95 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
              </button>
              <span
                role="tooltip"
                className="pointer-events-none opacity-0 translate-y-1 group-hover/refresh:opacity-100 group-hover/refresh:translate-y-0 group-focus-within/refresh:opacity-100 group-focus-within/refresh:translate-y-0 transition-all duration-150 absolute right-0 top-full mt-2 z-40 px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border border-slate-200 dark:border-[#334155] shadow-md"
              >
                Refresh Quota
              </span>
            </div>

            {/* View Details - Icon-only button */}
            <div className="relative group/details shrink-0">
              <button
                type="button"
                id="btn-view-quota-details"
                onClick={() => {
                  setFocusedDetailCategoryId(null);
                  setDetailsModalOpen(true);
                }}
                aria-label="View Details"
                title="View Details"
                className="h-10 w-10 min-w-[40px] rounded-xl border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] hover:bg-slate-100 dark:hover:bg-[#334155] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] flex items-center justify-center transition-all cursor-pointer active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                <Eye size={16} />
              </button>
              <span
                role="tooltip"
                className="pointer-events-none opacity-0 translate-y-1 group-hover/details:opacity-100 group-hover/details:translate-y-0 group-focus-within/details:opacity-100 group-focus-within/details:translate-y-0 transition-all duration-150 absolute right-0 top-full mt-2 z-40 px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border border-slate-200 dark:border-[#334155] shadow-md"
              >
                View Details
              </span>
            </div>

            {/* Upgrade Now - Primary Button */}
            {onNavigateToUpgrade && (
              <button
                type="button"
                id="btn-quota-upgrade-link"
                onClick={onNavigateToUpgrade}
                className="h-10 px-4 rounded-xl text-xs sm:text-[13px] font-bold text-white bg-gradient-to-r from-[#2563EB] via-[#3B5BDB] to-[#4F46E5] hover:from-[#1D4ED8] hover:via-[#364FC7] hover:to-[#4338CA] dark:from-[#3B82F6] dark:via-[#4F46E5] dark:to-[#6366F1] dark:hover:from-[#60A5FA] dark:hover:to-[#818CF8] border border-[#1D4ED8]/25 dark:border-[#93C5FD]/30 shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-[#60A5FA] dark:focus-visible:ring-offset-[#0F172A]"
              >
                <Crown size={15} className="text-amber-300 dark:text-amber-200 shrink-0" aria-hidden="true" />
                <span>Upgrade Now</span>
              </button>
            )}
          </div>
        </div>

        {/* Automatic Monthly Reset Completed Success Notification */}
        {resetSuccessNotice && (
          <div
            role="status"
            aria-live="polite"
            className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200 flex items-start sm:items-center justify-between gap-3"
          >
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <CheckCircle2 size={19} />
              </div>
              <div className="space-y-0.5">
                <div className="text-xs sm:text-sm font-extrabold">
                  Monthly Quota Reset Completed
                </div>
                <p className="text-[11px] sm:text-xs text-emerald-800 dark:text-emerald-300">
                  All category counters were reset to 0 and full monthly limits restored for your {currentConfig.name} Plan. Next reset scheduled on {formattedDate} at {formattedTime}.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissResetSuccess}
              aria-label="Dismiss reset notification"
              className="p-1.5 rounded-lg text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 cursor-pointer shrink-0"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Refresh / Reset Error Banner if any */}
        {(refreshError || resetErrorNotice) && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{resetErrorNotice || refreshError}</span>
            </div>
            <button
              type="button"
              onClick={resetErrorNotice ? handleRetryReset : handleRefreshQuota}
              disabled={isRetryingReset || isRefreshing}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer disabled:opacity-60 shrink-0"
            >
              {isRetryingReset ? 'Retrying...' : 'Retry'}
            </button>
          </div>
        )}

        {/* Quota Limit Exceeded Alert Banner */}
        {totalItemsUsed >= currentConfig.totalItemsLimit && (
          <div className="p-4 sm:p-5 bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/60 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                <AlertCircle size={22} />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-rose-900 dark:text-rose-200">
                  Quota Limit Exceeded
                </h4>
                <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">
                  You have reached your tier total item capacity ({currentConfig.totalItemsLimit.toLocaleString()} items). Upgrade your plan to increase limits or wait for automatic monthly reset on {formattedDate}.
                </p>
              </div>
            </div>
            {onNavigateToUpgrade && (
              <UpgradePlanButton
                id="btn-quota-exceeded-upgrade"
                onClick={onNavigateToUpgrade}
              />
            )}
          </div>
        )}

        {/* Image Tokens Reached Alert Banner */}
        {isImageQuotaReached && (
          <div className="p-4 sm:p-5 bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/60 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                <Wand2 size={20} />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-rose-900 dark:text-rose-200">
                  Image tokens quota reached.
                </h4>
                <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">
                  You have used all {imageTierLimit.limit.toLocaleString()} monthly image tokens for the {currentConfig.name} Plan.
                </p>
              </div>
            </div>
            {onNavigateToUpgrade && (
              <UpgradePlanButton
                id="btn-image-quota-exceeded-upgrade"
                onClick={onNavigateToUpgrade}
              />
            )}
          </div>
        )}

        {/* Primary Overview KPIs: Total Limit, Used, Remaining, Usage %, Current Plan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1E293B]/60 border border-slate-200/80 dark:border-[#334155]/70 space-y-1">
            <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
              Total Quota Limit
            </div>
            <div className="text-xl font-black text-[#0F172A] dark:text-[#F8FAFC] font-mono tabular-nums">
              {currentConfig.totalItemsLimit.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
              {formatTierStorage(currentConfig.totalStorageBytes)} max storage
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1E293B]/60 border border-slate-200/80 dark:border-[#334155]/70 space-y-1">
            <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
              Used Quota
            </div>
            <div className="text-xl font-black text-[#0F172A] dark:text-[#F8FAFC] font-mono tabular-nums">
              {totalItemsUsed.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
              {formatBytes(totalStorageBytesUsed)} used ({storagePercent}%)
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1E293B]/60 border border-slate-200/80 dark:border-[#334155]/70 space-y-1">
            <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
              Remaining Quota
            </div>
            <div
              className={`text-xl font-black font-mono tabular-nums ${
                overallStatus.tone === 'red'
                  ? 'text-rose-600 dark:text-rose-400'
                  : overallStatus.tone === 'amber'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {overallStatus.remaining.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              Items available this cycle
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1E293B]/60 border border-slate-200/80 dark:border-[#334155]/70 space-y-1">
            <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
              Usage Percentage
            </div>
            <div
              className={`text-xl font-black font-mono tabular-nums ${
                overallStatus.tone === 'red'
                  ? 'text-rose-600 dark:text-rose-400'
                  : overallStatus.tone === 'amber'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-[#0F172A] dark:text-[#F8FAFC]'
              }`}
            >
              {overallStatus.rawPercent}%
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              Status: <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{overallStatus.label}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1E293B]/60 border border-slate-200/80 dark:border-[#334155]/70 space-y-1 sm:col-span-2 lg:col-span-1">
            <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
              Current Plan
            </div>
            <div className="text-xl font-black text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
              {renderTierIcon(currentConfig.name, 'w-5 h-5')}
              <span>{currentConfig.name}</span>
            </div>
            <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 size={12} />
              <span>Active Subscription</span>
            </div>
          </div>
        </div>

        {/* Overall Utilization Progress Bar */}
        <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-[#09090B]/40 border border-slate-200/80 dark:border-[#1E293B] space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#334155] dark:text-[#E2E8F0]">
            <span>Overall Workspace Quota Utilization</span>
            <span className="font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
              {totalItemsUsed.toLocaleString()} / {currentConfig.totalItemsLimit.toLocaleString()} items
            </span>
          </div>
          <QuotaProgressBar
            used={totalItemsUsed}
            limit={currentConfig.totalItemsLimit}
            heightClass="h-3"
            showHeaderStats={false}
            ariaLabel="Overall workspace quota usage"
          />
        </div>

        {/* Reset Information Schedule */}
        <div className="pt-2 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border border-[#BFDBFE] dark:border-[#3B82F6]/35 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <Calendar size={15} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Reset Information
                  </h3>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-lg border text-[10px] font-bold ${resetLifecycleBadge.cls}`}
                  >
                    {resetLifecycleBadge.label}
                  </span>
                </div>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  Automated monthly billing cycle tracking ({QUOTA_BILLING_TIMEZONE})
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] self-start sm:self-auto">
              <Clock size={13} />
              <span>{authoritativeStatus?.resetScheduleLabel || QUOTA_RESET_SCHEDULE_LABEL}</span>
            </div>
          </div>

          {(authoritativeStatus?.resetStatus === 'pending_retry' ||
            authoritativeStatus?.resetStatus === 'error') && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-200 text-xs font-medium flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>
                  {authoritativeStatus.resetStatus === 'error'
                    ? 'Automatic quota reset failed'
                    : 'Automatic quota reset retry scheduled'}
                  {authoritativeStatus.lastError ? `: ${authoritativeStatus.lastError}` : '.'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleRetryReset}
                disabled={isRetryingReset}
                className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] cursor-pointer shrink-0 disabled:opacity-60"
              >
                {isRetryingReset ? 'Retrying...' : 'Retry Now'}
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1E293B]/60 border border-slate-200/80 dark:border-[#334155]/70 space-y-1">
              <div className="flex items-center justify-between text-[#64748B] dark:text-[#94A3B8]">
                <span className="text-[11px] font-semibold">Last Reset</span>
                <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                {formattedLastReset || 'Initial Cycle Active'}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                {formattedLastReset
                  ? 'Completed automatically'
                  : 'First automatic reset scheduled'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1E293B]/60 border border-slate-200/80 dark:border-[#334155]/70 space-y-1">
              <div className="flex items-center justify-between text-[#64748B] dark:text-[#94A3B8]">
                <span className="text-[11px] font-semibold">Next Automatic Reset</span>
                <Calendar size={14} className="text-[#2563EB] dark:text-[#60A5FA]" />
              </div>
              <p className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                {formattedDate}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
                {formattedTime}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1E293B]/60 border border-slate-200/80 dark:border-[#334155]/70 space-y-1">
              <div className="flex items-center justify-between text-[#64748B] dark:text-[#94A3B8]">
                <span className="text-[11px] font-semibold">Reset Schedule</span>
                <Timer size={14} className="text-amber-600 dark:text-amber-400" />
              </div>
              <p className="text-sm font-mono font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {daysLeft}d {hoursLeft}h {minutesLeft}m {secondsLeft}s
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                {authoritativeStatus?.resetScheduleLabel || QUOTA_RESET_SCHEDULE_LABEL}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Quota Usage Cards Section */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              Quota Usage by Category
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Live usage, remaining limits, and availability status across all {categories.length} workspace categories
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-xl self-start sm:self-auto">
            {(
              [
                { id: 'all', label: 'All Categories' },
                { id: 'Available', label: 'Available' },
                { id: 'Almost Reached', label: 'Almost Reached' },
                { id: 'Attention', label: 'Limit Reached / Exceeded' }
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryStatusFilter(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  categoryStatusFilter === tab.id
                    ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/50 text-[#2563EB] dark:text-[#60A5FA] font-bold'
                    : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {isRefreshing && categories.length === 0 ? (
          <div className="p-12 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl flex flex-col items-center justify-center gap-2.5">
            <Loader2 size={24} className="animate-spin text-[#2563EB] dark:text-[#60A5FA]" />
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Refreshing quota metrics...</p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="p-10 bg-white dark:bg-[#0F172A] border border-dashed border-slate-300 dark:border-[#334155] rounded-2xl text-center space-y-2">
            <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              No categories match &ldquo;{categoryStatusFilter}&rdquo;
            </p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Switch back to All Categories to view all workspace quota cards.
            </p>
            <button
              type="button"
              onClick={() => setCategoryStatusFilter('all')}
              className="mt-1 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
            >
              Show All Categories
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredCategories.map((cat) => (
              <QuotaUsageCard
                key={cat.id}
                category={cat}
                onViewDetails={(selected) => {
                  setFocusedDetailCategoryId(selected.id);
                  setDetailsModalOpen(true);
                }}
              />
            ))}
          </div>
        )}
      </section>

      {/* 3. Quota History Section */}
      <QuotaHistorySection
        entries={historyEntries}
        loading={historyLoading}
        error={historyError}
        onRetry={loadQuotaHistory}
      />

      {/* 4. View Details Modal */}
      {detailsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3.5 sm:p-4 animate-in fade-in duration-150"
          onClick={() => setDetailsModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-200 dark:border-[#1E293B] flex items-center justify-between gap-3 bg-slate-50 dark:bg-[#1E293B]/40 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border border-[#BFDBFE] dark:border-[#3B82F6]/35 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                  <HardDrive size={18} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                    Detailed Quota & Storage Breakdown
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {currentConfig.name} Tier · Reset scheduled for {formattedDate} at {formattedTime}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailsModalOpen(false)}
                aria-label="Close quota details"
                className="p-2 rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:bg-slate-200/70 dark:hover:bg-[#334155] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* Storage Bar / 50 Quota Limits */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1E293B]/60 border border-slate-200 dark:border-[#334155] space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  <span>50 Quota Limits (Total Items Utilization)</span>
                  <span className="font-mono tabular-nums">
                    {totalItemsUsed.toLocaleString()} / {Math.max(50, currentConfig.totalItemsLimit).toLocaleString()} items ({Math.min(100, Math.round((totalItemsUsed / Math.max(1, Math.max(50, currentConfig.totalItemsLimit))) * 100))}%)
                  </span>
                </div>
                <QuotaProgressBar
                  used={totalItemsUsed}
                  limit={Math.max(50, currentConfig.totalItemsLimit)}
                  heightClass="h-2.5"
                  showHeaderStats={false}
                  ariaLabel="50 quota limits utilization"
                />
              </div>

              {/* Per-Category Table */}
              <div className="overflow-x-auto border border-slate-200 dark:border-[#1E293B] rounded-xl">
                <table className="w-full text-left border-collapse text-xs min-w-[520px]">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-[#09090B]/40 border-b border-slate-200 dark:border-[#1E293B] text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                      <th className="py-2.5 px-3.5">Category</th>
                      <th className="py-2.5 px-3 text-right">Used</th>
                      <th className="py-2.5 px-3 text-right">Limit</th>
                      <th className="py-2.5 px-3 text-right">Remaining</th>
                      <th className="py-2.5 px-3 text-right">Storage</th>
                      <th className="py-2.5 px-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                    {categories.map((cat) => {
                      const st = getQuotaStatusInfo(cat.used, cat.limit, cat.isUnlimited);
                      const isFocused = focusedDetailCategoryId === cat.id;
                      return (
                        <tr
                          key={cat.id}
                          className={
                            isFocused
                              ? 'bg-[#EFF6FF]/60 dark:bg-[#1E3A8A]/25'
                              : 'hover:bg-slate-50/70 dark:hover:bg-[#1E293B]/35'
                          }
                        >
                          <td className="py-2.5 px-3.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            {cat.label}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                            {cat.used.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                            {cat.isUnlimited ? 'Unlimited' : cat.limit.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                            {cat.isUnlimited ? '∞' : st.remaining.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                            {cat.bytes > 0 ? formatBytes(cat.bytes) : '—'}
                          </td>
                          <td className="py-2.5 px-3.5">
                            <span
                              className={`font-bold ${
                                st.tone === 'red'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : st.tone === 'amber'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {st.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-[#1E293B] bg-slate-50/70 dark:bg-[#09090B]/30 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setDetailsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] text-[#334155] dark:text-[#E2E8F0] cursor-pointer"
              >
                Close
              </button>
              {onNavigateToUpgrade && (
                <button
                  type="button"
                  onClick={() => {
                    setDetailsModalOpen(false);
                    onNavigateToUpgrade();
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] flex items-center gap-1.5 cursor-pointer"
                >
                  <Crown size={14} className="text-amber-300" />
                  <span>Upgrade Now</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuotaView;
