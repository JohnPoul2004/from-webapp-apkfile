import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  Bell,
  Play,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Calendar,
  User as UserIcon,
  X,
  RefreshCw,
  AlertCircle,
  Sparkles,
  Plus,
  ExternalLink,
  Users,
  BarChart2
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  DashboardSection,
  SubTab,
  UserProfile,
  CollaborationInvite
} from '../../types';
import {
  parseDate,
  combinePublishDateTime,
  formatViewDateTime
} from '../../utils/dateHelper';
import { getVideoThumbnail } from '../../utils/videoHelper';
import { getCategoryThumbnailSvg } from '../TopContentBreakdownWidget';

export type HomeCategoryKey =
  | 'videos'
  | 'shorts'
  | 'showbizNews'
  | 'photos'
  | 'polls'
  | 'quiz'
  | 'products'
  | 'pages'
  | 'events';

interface NormalizedHomeItem {
  uidKey: string;
  id: string;
  categoryKey: HomeCategoryKey;
  categoryLabel: string;
  title: string;
  description: string;
  author: string;
  publishedDate: Date | null;
  publishedText: string;
  thumbnailUrl: string;
  engagementScore: number;
  targetSection: DashboardSection;
  targetSubTab?: SubTab;
  isVideoAction: boolean;
  priceText?: string;
  metaExtra?: string;
  rawItem: any;
}

export interface HomeViewProps {
  allCategoriesItems: Record<string, any[]>;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  currentUser: FirebaseUser | null;
  currentUserProfile: UserProfile | null;
  pendingCollabInvites: CollaborationInvite[];
  showDetailedMetrics: boolean;
  analyticsSummary: {
    totalLikes: number;
    totalReacts: number;
    totalShares: number;
    totalComments: number;
    totalVotes: number;
    totalAnswers: number;
    totalProductClicks: number;
    totalOrders: number;
  };
  onOpenItem: (item: any, categoryKey: HomeCategoryKey) => void;
  onNavigateSection: (section: DashboardSection, subTab?: SubTab) => void;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
}

// Strip HTML tags safely to produce clean editorial snippets
const stripHtml = (input?: string): string => {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
};

const isItemPubliclyPublished = (item: any, colKey: HomeCategoryKey): boolean => {
  if (!item || typeof item !== 'object') return false;
  if (item.isDeleted === true || item.isArchived === true) return false;

  const pubStatus = String(item.publicationStatus || '').trim().toLowerCase();
  if (pubStatus === 'draft') return false;

  const vis = String(item.visibility || '').trim().toLowerCase();
  if (colKey === 'pages') {
    if (vis === 'unpublished' || vis === 'private') return false;
    return true;
  }
  if (colKey === 'events') {
    if (vis === 'private' || vis === 'unpublished') return false;
    return true;
  }

  if (vis === 'private' || vis === 'unlisted' || vis === 'unpublished') {
    return false;
  }
  return true;
};

const resolveItemDate = (item: any, colKey: HomeCategoryKey): Date | null => {
  if (colKey === 'events') {
    const startDt = combinePublishDateTime(item.startDate, item.startTime);
    if (startDt) return startDt;
  }
  const combined = combinePublishDateTime(item.publishDate, item.publishTime);
  if (combined) return combined;

  return (
    parseDate(item.publishedAt) ||
    parseDate(item.createdAt) ||
    parseDate(item.updatedAt) ||
    parseDate(item.date) ||
    null
  );
};

const resolveItemThumbnail = (item: any, label: string, title: string, id: string): string => {
  const videoThumb = getVideoThumbnail(item?.videoUrl || item?.url, item?.coverPhoto);
  if (videoThumb) return videoThumb;

  const candidates = [
    item?.thumbnailUrl,
    item?.coverPhoto,
    item?.photo,
    item?.imageUrl,
    item?.coverUrl,
    item?.photoUrl,
    item?.poll?.imageUrl
  ];

  for (const cand of candidates) {
    if (typeof cand === 'string' && cand.trim()) {
      const url = cand.trim();
      if (
        (url.startsWith('data:image/') || url.startsWith('blob:') || url.startsWith('http://') || url.startsWith('https://')) &&
        !url.includes('unsplash.com') &&
        !url.includes('youtube.com/watch') &&
        !url.includes('youtu.be/')
      ) {
        return url;
      }
    }
  }

  if (Array.isArray(item?.otherPhoto) && item.otherPhoto.length > 0) {
    const first = item.otherPhoto[0];
    const url = typeof first === 'string' ? first : first?.photo || first?.url || first?.imageUrl;
    if (typeof url === 'string' && url.trim() && !url.includes('unsplash.com')) return url.trim();
  }

  if (Array.isArray(item?.photos) && item.photos.length > 0) {
    const first = item.photos[0];
    const url = typeof first === 'string' ? first : first?.url || first?.imageUrl || first?.photo || first?.src;
    if (typeof url === 'string' && url.trim() && !url.includes('unsplash.com')) return url.trim();
  }

  if (Array.isArray(item?.pollQuestions) && item.pollQuestions[0]?.imageUrl) {
    return item.pollQuestions[0].imageUrl;
  }

  if (Array.isArray(item?.quiz?.questions) && item.quiz.questions[0]?.imageUrl) {
    return item.quiz.questions[0].imageUrl;
  }

  return getCategoryThumbnailSvg(label, title, id);
};

const computeEngagementScore = (item: any): number => {
  const likes = Number(item?.likesCount ?? item?.likes ?? 0) || 0;
  const reacts = Number(item?.reactsCount ?? item?.reacts ?? 0) || 0;
  const shares = Number(item?.sharesCount ?? item?.shares ?? 0) || 0;
  const comments = Number(item?.commentsCount ?? item?.comments ?? 0) || 0;
  const views = Number(item?.viewsCount ?? item?.views ?? 0) || 0;
  const votes = Number(item?.votesCount ?? item?.totalVotes ?? 0) || 0;
  const answers = Number(item?.answersCount ?? item?.submissionsCount ?? 0) || 0;
  return likes * 2 + reacts * 2 + shares * 3 + comments * 3 + votes * 2 + answers * 2 + views * 0.25;
};

const formatPriceLabel = (item: any): string | undefined => {
  const rawPrice = item?.price ?? item?.pricing;
  if (rawPrice === undefined || rawPrice === null || rawPrice === '') return undefined;
  const currency = item?.currency || '₱';
  if (typeof rawPrice === 'number') {
    return `${currency}${rawPrice.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  }
  const str = String(rawPrice).trim();
  if (!str) return undefined;
  if (/^[₱$€£¥]/.test(str)) return str;
  const num = Number(str.replace(/,/g, ''));
  if (!isNaN(num) && isFinite(num)) {
    return `${currency}${num.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  }
  return str;
};

const CATEGORY_MAP: Record<
  HomeCategoryKey,
  { label: string; defaultSection: DashboardSection; subTab?: SubTab; isVideoAction: boolean }
> = {
  videos: { label: 'Videos', defaultSection: 'Entertainment', subTab: 'Videos', isVideoAction: true },
  shorts: { label: 'Shorts', defaultSection: 'Entertainment', subTab: 'Shorts', isVideoAction: true },
  showbizNews: { label: 'Showbiz News', defaultSection: 'News', subTab: 'Showbiz News', isVideoAction: false },
  photos: { label: 'Photos', defaultSection: 'Entertainment', subTab: 'Photos', isVideoAction: false },
  polls: { label: 'Polls', defaultSection: 'Entertainment', subTab: 'Polls', isVideoAction: false },
  quiz: { label: 'Quizzes', defaultSection: 'Entertainment', subTab: 'Quizzes', isVideoAction: false },
  products: { label: 'Products', defaultSection: 'Entertainment', subTab: 'Products', isVideoAction: false },
  pages: { label: 'Pages', defaultSection: 'Pages', isVideoAction: false },
  events: { label: 'Events', defaultSection: 'Events', isVideoAction: false }
};

const SECTION_DEFAULT_FALLBACK_IMAGE = (label: string, title: string, id: string) =>
  getCategoryThumbnailSvg(label, title, id);

export const HomeView: React.FC<HomeViewProps> = ({
  allCategoriesItems,
  isLoading,
  error,
  onRetry,
  currentUser,
  currentUserProfile,
  pendingCollabInvites,
  showDetailedMetrics,
  analyticsSummary,
  onOpenItem,
  onNavigateSection,
  onOpenNotifications,
  onOpenProfile
}) => {
  const [logoFailed, setLogoFailed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [showNotifPopover, setShowNotifPopover] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);

  // Per-section pagination counts
  const [visibleCounts, setVisibleCounts] = useState<Record<string, number>>({
    featuredVideos: 4,
    latestVideos: 4,
    trendingShorts: 6,
    showbizNews: 4,
    photos: 4,
    polls: 4,
    quizzes: 4,
    products: 4,
    pagesEvents: 4
  });

  const notifPopoverRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (notifPopoverRef.current && !notifPopoverRef.current.contains(e.target as Node)) {
        setShowNotifPopover(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const defaultAuthorName =
    currentUserProfile?.fullName ||
    currentUser?.displayName ||
    currentUser?.email?.split('@')[0] ||
    'DMM Network Philippines';

  // Normalize, filter published, deduplicate, and sort newest-first across all 9 collections
  const normalizedByCol = useMemo(() => {
    const result: Record<HomeCategoryKey, NormalizedHomeItem[]> = {
      videos: [],
      shorts: [],
      showbizNews: [],
      photos: [],
      polls: [],
      quiz: [],
      products: [],
      pages: [],
      events: []
    };

    const keys: HomeCategoryKey[] = [
      'videos',
      'shorts',
      'showbizNews',
      'photos',
      'polls',
      'quiz',
      'products',
      'pages',
      'events'
    ];

    keys.forEach((colKey) => {
      const rawList = Array.isArray(allCategoriesItems[colKey]) ? allCategoriesItems[colKey] : [];
      const seenIds = new Set<string>();
      const meta = CATEGORY_MAP[colKey];
      const normalizedList: NormalizedHomeItem[] = [];

      rawList.forEach((item, idx) => {
        if (!isItemPubliclyPublished(item, colKey)) return;
        const itemId = String(item.id || `${colKey}-${idx}`).trim();
        const uidKey = `${colKey}:${itemId}`;
        if (seenIds.has(uidKey)) return;
        seenIds.add(uidKey);

        const title = String(item.title || item.headline || item.name || 'Untitled').trim();
        const rawDesc =
          item.description ||
          item.document ||
          item.poll?.question ||
          item.quiz?.title ||
          '';
        const description = stripHtml(rawDesc);

        const author = String(
          item.ownerName ||
            item.authorName ||
            item.author ||
            (item.creatorUsername ? `@${item.creatorUsername.replace(/^@/, '')}` : '') ||
            (item.username ? `@${item.username.replace(/^@/, '')}` : '') ||
            defaultAuthorName
        ).trim();

        const publishedDate = resolveItemDate(item, colKey);
        const publishedText = publishedDate
          ? formatViewDateTime(publishedDate)
          : colKey === 'events' && item.startDate
            ? `${item.startDate}${item.startTime ? ` at ${item.startTime}` : ''}`
            : 'Published recently';

        const targetSection: DashboardSection =
          colKey === 'pages'
            ? 'Pages'
            : colKey === 'events'
              ? 'Events'
              : item.section && !['Home', 'Pages', 'Events', 'Archives'].includes(item.section)
                ? (item.section as DashboardSection)
                : meta.defaultSection;

        let metaExtra: string | undefined;
        if (colKey === 'polls') {
          const totalQ = Array.isArray(item.pollQuestions) && item.pollQuestions.length > 0
            ? item.pollQuestions.length
            : item.poll?.options?.length
              ? 1
              : 0;
          const totalVotes = Number(item.votesCount ?? item.totalVotes ?? 0);
          if (totalVotes > 0) metaExtra = `${totalVotes.toLocaleString()} votes`;
          else if (totalQ > 0) metaExtra = `${item.poll?.options?.length || totalQ} options`;
        } else if (colKey === 'quiz') {
          const qCount = Array.isArray(item.quiz?.questions) ? item.quiz.questions.length : 0;
          if (qCount > 0) metaExtra = `${qCount} question${qCount === 1 ? '' : 's'}`;
        } else if (colKey === 'photos') {
          const extraCount = Array.isArray(item.otherPhoto) ? item.otherPhoto.length : 0;
          if (extraCount > 0) metaExtra = `${extraCount + 1} photos`;
        } else if (colKey === 'events' && item.eventLocation) {
          metaExtra = item.eventLocation;
        } else if (colKey === 'pages' && (item.pageUsername || item.username)) {
          metaExtra = `@${String(item.pageUsername || item.username).replace(/^@/, '')}`;
        } else if (colKey === 'products' && item.stockStatus) {
          metaExtra = item.stockStatus;
        }

        normalizedList.push({
          uidKey,
          id: itemId,
          categoryKey: colKey,
          categoryLabel: meta.label,
          title,
          description,
          author,
          publishedDate,
          publishedText,
          thumbnailUrl: resolveItemThumbnail(item, meta.label, title, itemId),
          engagementScore: computeEngagementScore(item),
          targetSection,
          targetSubTab: meta.subTab,
          isVideoAction: meta.isVideoAction,
          priceText: colKey === 'products' ? formatPriceLabel(item) : undefined,
          metaExtra,
          rawItem: item
        });
      });

      // Sort newest first by publishing date/time
      normalizedList.sort((a, b) => {
        const ta = a.publishedDate ? a.publishedDate.getTime() : 0;
        const tb = b.publishedDate ? b.publishedDate.getTime() : 0;
        if (tb !== ta) return tb - ta;
        return b.engagementScore - a.engagementScore;
      });

      result[colKey] = normalizedList;
    });

    return result;
  }, [allCategoriesItems, defaultAuthorName]);

  // All deduplicated published items for Search
  const allPublishedItems = useMemo(() => {
    const keys: HomeCategoryKey[] = [
      'videos',
      'shorts',
      'showbizNews',
      'photos',
      'polls',
      'quiz',
      'products',
      'pages',
      'events'
    ];
    const combined: NormalizedHomeItem[] = [];
    const seen = new Set<string>();
    keys.forEach((k) => {
      normalizedByCol[k].forEach((item) => {
        if (!seen.has(item.uidKey)) {
          seen.add(item.uidKey);
          combined.push(item);
        }
      });
    });
    return combined.sort((a, b) => {
      const ta = a.publishedDate ? a.publishedDate.getTime() : 0;
      const tb = b.publishedDate ? b.publishedDate.getTime() : 0;
      return tb - ta;
    });
  }, [normalizedByCol]);

  // Featured Hero Candidates across the 7 supported hero categories:
  // Videos, Shorts, Showbiz News, Photos, Polls, Quizzes, Products
  const heroCandidates = useMemo(() => {
    const heroCats: HomeCategoryKey[] = [
      'videos',
      'showbizNews',
      'shorts',
      'photos',
      'polls',
      'quiz',
      'products'
    ];
    const pool: NormalizedHomeItem[] = [];
    heroCats.forEach((cat) => {
      const items = normalizedByCol[cat];
      if (items.length > 0) {
        // Pick highest engagement or newest item with a non-fallback thumbnail first
        const sorted = [...items].sort((a, b) => {
          const aHasRealThumb = !a.thumbnailUrl.startsWith('data:image/svg+xml') ? 1 : 0;
          const bHasRealThumb = !b.thumbnailUrl.startsWith('data:image/svg+xml') ? 1 : 0;
          if (bHasRealThumb !== aHasRealThumb) return bHasRealThumb - aHasRealThumb;
          if (b.engagementScore !== a.engagementScore) return b.engagementScore - a.engagementScore;
          const ta = a.publishedDate ? a.publishedDate.getTime() : 0;
          const tb = b.publishedDate ? b.publishedDate.getTime() : 0;
          return tb - ta;
        });
        pool.push(sorted[0]);
      }
    });

    // Sort spotlight pool by engagement + recency, preferring categories that have > 1 item so category grid stays populated
    return pool.sort((a, b) => {
      const aHasExtra = normalizedByCol[a.categoryKey].length > 1 ? 1 : 0;
      const bHasExtra = normalizedByCol[b.categoryKey].length > 1 ? 1 : 0;
      if (bHasExtra !== aHasExtra) return bHasExtra - aHasExtra;
      if (b.engagementScore !== a.engagementScore) return b.engagementScore - a.engagementScore;
      const ta = a.publishedDate ? a.publishedDate.getTime() : 0;
      const tb = b.publishedDate ? b.publishedDate.getTime() : 0;
      return tb - ta;
    });
  }, [normalizedByCol]);

  const safeHeroIndex = heroCandidates.length > 0 ? heroIndex % heroCandidates.length : 0;
  const activeHero = heroCandidates[safeHeroIndex] || null;

  // Partition videos into Featured Videos vs Latest Videos with ZERO duplicated content cards across Hero + all 9 sections
  const {
    featuredVideos,
    latestVideos,
    trendingShorts,
    latestNews,
    featuredPhotos,
    communityPolls,
    interactiveQuizzes,
    recommendedProducts,
    pagesAndEvents
  } = useMemo(() => {
    const usedKeys = new Set<string>();
    if (activeHero) {
      usedKeys.add(activeHero.uidKey);
    }

    // Videos available (excluding active hero to prevent duplicate cards on the page)
    const availableVideos = normalizedByCol.videos.filter((v) => !usedKeys.has(v.uidKey));

    // Featured Videos: sorted by engagement (or newest if tied)
    const featuredPool = [...availableVideos].sort((a, b) => {
      if (b.engagementScore !== a.engagementScore) return b.engagementScore - a.engagementScore;
      const ta = a.publishedDate ? a.publishedDate.getTime() : 0;
      const tb = b.publishedDate ? b.publishedDate.getTime() : 0;
      return tb - ta;
    });

    // Split between Featured Videos and Latest Videos so zero cards overlap
    const featuredSplitCount =
      featuredPool.length <= 1
        ? featuredPool.length
        : Math.min(4, Math.ceil(featuredPool.length / 2));

    const fVideos = featuredPool.slice(0, featuredSplitCount);
    fVideos.forEach((v) => usedKeys.add(v.uidKey));

    const lVideos = availableVideos.filter((v) => !usedKeys.has(v.uidKey));
    lVideos.forEach((v) => usedKeys.add(v.uidKey));

    const tShorts = [...normalizedByCol.shorts]
      .filter((s) => !usedKeys.has(s.uidKey))
      .sort((a, b) => {
        if (b.engagementScore !== a.engagementScore) return b.engagementScore - a.engagementScore;
        const ta = a.publishedDate ? a.publishedDate.getTime() : 0;
        const tb = b.publishedDate ? b.publishedDate.getTime() : 0;
        return tb - ta;
      });
    tShorts.forEach((s) => usedKeys.add(s.uidKey));

    const lNews = normalizedByCol.showbizNews.filter((n) => !usedKeys.has(n.uidKey));
    const fPhotos = normalizedByCol.photos.filter((p) => !usedKeys.has(p.uidKey));
    const cPolls = normalizedByCol.polls.filter((p) => !usedKeys.has(p.uidKey));
    const iQuizzes = normalizedByCol.quiz.filter((q) => !usedKeys.has(q.uidKey));
    const rProducts = normalizedByCol.products.filter((p) => !usedKeys.has(p.uidKey));

    const mergedPagesEvents = [...normalizedByCol.pages, ...normalizedByCol.events].sort((a, b) => {
      const ta = a.publishedDate ? a.publishedDate.getTime() : 0;
      const tb = b.publishedDate ? b.publishedDate.getTime() : 0;
      return tb - ta;
    });

    return {
      featuredVideos: fVideos,
      latestVideos: lVideos,
      trendingShorts: tShorts,
      latestNews: lNews,
      featuredPhotos: fPhotos,
      communityPolls: cPolls,
      interactiveQuizzes: iQuizzes,
      recommendedProducts: rProducts,
      pagesAndEvents: mergedPagesEvents
    };
  }, [normalizedByCol, activeHero]);

  // Search filtering
  const trimmedQuery = searchQuery.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!trimmedQuery) return [];
    return allPublishedItems.filter((item) => {
      return (
        item.title.toLowerCase().includes(trimmedQuery) ||
        item.description.toLowerCase().includes(trimmedQuery) ||
        item.author.toLowerCase().includes(trimmedQuery) ||
        item.categoryLabel.toLowerCase().includes(trimmedQuery) ||
        item.targetSection.toLowerCase().includes(trimmedQuery)
      );
    });
  }, [allPublishedItems, trimmedQuery]);

  const upcomingEvents = useMemo(() => {
    const now = Date.now();
    return normalizedByCol.events
      .filter((ev) => !ev.publishedDate || ev.publishedDate.getTime() >= now - 86400000)
      .slice(0, 3);
  }, [normalizedByCol.events]);

  const totalNotificationCount = pendingCollabInvites.length + upcomingEvents.length;

  const userInitials = useMemo(() => {
    const source = currentUserProfile?.fullName || currentUser?.displayName || currentUser?.email || 'DMM';
    const parts = source.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return source.slice(0, 2).toUpperCase();
  }, [currentUserProfile, currentUser]);

  const handleLoadMore = (sectionKey: string, step: number) => {
    setVisibleCounts((prev) => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || step) + step
    }));
  };

  const renderSectionHeader = (
    title: string,
    subtitle: string,
    targetSection: DashboardSection,
    targetSubTab?: SubTab,
    extraLink?: { label: string; section: DashboardSection }
  ) => (
    <div className="flex items-end justify-between gap-4 border-b border-zinc-200/80 dark:border-zinc-800/80 pb-3">
      <div className="min-w-0">
        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          {title}
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium mt-0.5 truncate">
          {subtitle}
        </p>
      </div>
      <div className="flex items-center gap-4 shrink-0">
        {extraLink && (
          <button
            type="button"
            onClick={() => onNavigateSection(extraLink.section)}
            className="text-xs sm:text-sm font-semibold text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{extraLink.label}</span>
            <ArrowRight size={14} />
          </button>
        )}
        <button
          type="button"
          onClick={() => onNavigateSection(targetSection, targetSubTab)}
          className="text-xs sm:text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>{extraLink ? 'View All Pages' : 'View All'}</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );

  const renderEmptySection = (label: string, targetSection: DashboardSection, targetSubTab?: SubTab) => (
    <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/50 px-6 py-8 text-center">
      <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
        No published {label.toLowerCase()} yet
      </p>
      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-md mx-auto">
        Published and publicly accessible {label.toLowerCase()} from your workspace will appear here automatically.
      </p>
      <button
        type="button"
        onClick={() => onNavigateSection(targetSection, targetSubTab)}
        className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white transition-colors cursor-pointer"
      >
        <Plus size={14} />
        <span>Go to {targetSubTab || targetSection}</span>
      </button>
    </div>
  );

  const renderMediaCard = (
    item: NormalizedHomeItem,
    aspectClass: string = 'aspect-video',
    imageFitClass: string = 'object-cover'
  ) => (
    <button
      key={item.uidKey}
      type="button"
      onClick={() => onOpenItem(item.rawItem, item.categoryKey)}
      className="group text-left bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 overflow-hidden shadow-xs hover:shadow-md hover:border-zinc-300 dark:hover:border-zinc-700 hover:-translate-y-0.5 active:scale-[0.985] transition-all duration-200 flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <div className={`relative w-full ${aspectClass} overflow-hidden bg-zinc-100 dark:bg-zinc-800/80 shrink-0`}>
        <img
          src={item.thumbnailUrl}
          alt={item.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => {
            const target = e.currentTarget;
            if (!target.dataset.fallbackApplied) {
              target.dataset.fallbackApplied = 'true';
              target.src = SECTION_DEFAULT_FALLBACK_IMAGE(item.categoryLabel, item.title, item.id);
            }
          }}
          className={`w-full h-full ${imageFitClass} group-hover:scale-[1.03] transition-transform duration-300`}
        />
        {item.isVideoAction && (
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent flex items-center justify-center opacity-90 group-hover:opacity-100 transition-opacity">
            <span className="w-11 h-11 rounded-full bg-black/70 text-white flex items-center justify-center border border-white/25 backdrop-blur-xs group-hover:scale-110 transition-transform">
              <Play size={18} fill="currentColor" className="ml-0.5" />
            </span>
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3 w-full">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            <span className="truncate">{item.categoryLabel}</span>
            {item.priceText && (
              <span className="text-emerald-600 dark:text-emerald-400 font-extrabold normal-case text-xs shrink-0">
                {item.priceText}
              </span>
            )}
          </div>

          <h3 className="text-sm sm:text-[15px] font-bold text-zinc-900 dark:text-zinc-50 leading-snug line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
            {item.title}
          </h3>

          {item.description && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
              {item.description}
            </p>
          )}
        </div>

        <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800/80 space-y-1 text-[11px] text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-zinc-700 dark:text-zinc-300 truncate">
              {item.author}
            </span>
            {item.metaExtra && (
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 truncate shrink-0">
                {item.metaExtra}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-zinc-400 dark:text-zinc-500">
            <Clock size={11} className="shrink-0" />
            <span className="truncate">{item.publishedText}</span>
          </div>
        </div>
      </div>
    </button>
  );

  const renderSkeletonGrid = (count: number, colsClass: string, aspectClass = 'aspect-video') => (
    <div className={`grid ${colsClass} gap-4 sm:gap-5`}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 overflow-hidden animate-pulse"
        >
          <div className={`w-full ${aspectClass} bg-zinc-200 dark:bg-zinc-800`} />
          <div className="p-4 space-y-2.5">
            <div className="h-3 w-20 bg-zinc-200 dark:bg-zinc-800 rounded" />
            <div className="h-4 w-full bg-zinc-200 dark:bg-zinc-800 rounded" />
            <div className="h-4 w-3/4 bg-zinc-200 dark:bg-zinc-800 rounded" />
            <div className="h-3 w-1/2 bg-zinc-200 dark:bg-zinc-800 rounded pt-2" />
          </div>
        </div>
      ))}
    </div>
  );

  const totalPublishedCount = allPublishedItems.length;

  return (
    <div className="w-full min-h-full font-['Montserrat',sans-serif] text-zinc-900 dark:text-zinc-100 pb-10">
      <div className="max-w-7xl mx-auto space-y-8 sm:space-y-10">
        {/* ==================== 1. HOME HEADER ==================== */}
        <section
          aria-label="DMM Network Philippines Home Header"
          className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl sm:rounded-3xl px-4 py-3.5 sm:px-6 sm:py-4 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
            {/* Brand Logo + Name */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 sm:h-11 flex items-center shrink-0">
                {!logoFailed ? (
                  <img
                    src="/logo-list/logo.png"
                    alt="DMM Network Philippines Logo"
                    className="h-9 sm:h-10 w-auto max-w-[140px] object-contain"
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (!img.dataset.triedFallback) {
                        img.dataset.triedFallback = 'true';
                        img.src = '/src/logo-list/logo.png';
                      } else {
                        setLogoFailed(true);
                      }
                    }}
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-black text-xs tracking-wider flex items-center justify-center">
                    DMM
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <span className="block text-sm sm:text-base font-extrabold tracking-tight text-zinc-900 dark:text-white truncate">
                  DMM Network Philippines
                </span>
                <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 truncate">
                  Digital Media, News & Community Platform
                </span>
              </div>
            </div>

            {/* Search Bar + Notification + Profile Controls */}
            <div className="flex items-center gap-2 sm:gap-2.5 flex-1 sm:flex-initial justify-end min-w-0">
              {/* Desktop & Expandable Mobile Search */}
              <div
                className={`relative flex items-center transition-all duration-200 ${
                  isSearchExpanded
                    ? 'flex-1 sm:w-72 md:w-80'
                    : 'w-auto sm:w-64 md:w-72'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsSearchExpanded(true);
                    setTimeout(() => searchInputRef.current?.focus(), 40);
                  }}
                  aria-label="Search homepage content"
                  className="sm:hidden w-10 h-10 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300 flex items-center justify-center shrink-0 cursor-pointer"
                  style={isSearchExpanded ? { display: 'none' } : undefined}
                >
                  <Search size={17} />
                </button>

                <div
                  className={`${
                    isSearchExpanded ? 'flex' : 'hidden sm:flex'
                  } items-center w-full relative`}
                >
                  <Search
                    size={16}
                    className="absolute left-3.5 text-zinc-400 dark:text-zinc-500 pointer-events-none"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search videos, news, products..."
                    aria-label="Search homepage content"
                    className="w-full h-10 pl-9 pr-9 rounded-xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:bg-white dark:focus:bg-zinc-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                  />
                  {(searchQuery || isSearchExpanded) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setIsSearchExpanded(false);
                      }}
                      aria-label="Clear search"
                      className={`absolute right-2.5 p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer ${
                        !searchQuery ? 'sm:hidden' : ''
                      }`}
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              </div>

              {/* Notifications Button & Popover */}
              <div className="relative" ref={notifPopoverRef}>
                <button
                  type="button"
                  onClick={() => setShowNotifPopover((prev) => !prev)}
                  title="Notifications"
                  aria-label={
                    totalNotificationCount > 0
                      ? `Notifications (${totalNotificationCount})`
                      : 'Notifications'
                  }
                  className="relative w-10 h-10 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/80 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Bell size={18} />
                  {totalNotificationCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center leading-none">
                      {totalNotificationCount > 9 ? '9+' : totalNotificationCount}
                    </span>
                  )}
                </button>

                {showNotifPopover && (
                  <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl p-3 z-50 space-y-3">
                    <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowNotifPopover(false);
                          onOpenNotifications();
                        }}
                        className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        Manage Invites
                      </button>
                    </div>

                    {totalNotificationCount === 0 ? (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 py-3 text-center">
                        You are all caught up. No new alerts right now.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {pendingCollabInvites.slice(0, 3).map((inv) => (
                          <button
                            key={inv.id}
                            type="button"
                            onClick={() => {
                              setShowNotifPopover(false);
                              onOpenNotifications();
                            }}
                            className="w-full text-left p-2.5 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800/70 border border-zinc-100 dark:border-zinc-800/80 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                              <Users size={13} className="text-blue-600 dark:text-blue-400 shrink-0" />
                              <span className="truncate">Collab invite: {inv.itemTitle}</span>
                            </div>
                            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                              From {inv.ownerName || inv.ownerEmail} · {inv.role}
                            </p>
                          </button>
                        ))}
                        {upcomingEvents.map((ev) => (
                          <button
                            key={ev.uidKey}
                            type="button"
                            onClick={() => {
                              setShowNotifPopover(false);
                              onOpenItem(ev.rawItem, 'events');
                            }}
                            className="w-full text-left p-2.5 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800/70 border border-zinc-100 dark:border-zinc-800/80 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                              <Calendar size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span className="truncate">{ev.title}</span>
                            </div>
                            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                              Event · {ev.publishedText}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* User Profile Button */}
              <button
                type="button"
                onClick={onOpenProfile}
                title="Open Profile"
                aria-label="Open User Profile"
                className="flex items-center gap-2 h-10 pl-1.5 pr-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/80 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
              >
                {currentUserProfile?.photoURL ? (
                  <img
                    src={currentUserProfile.photoURL}
                    alt={defaultAuthorName}
                    className="w-7 h-7 rounded-lg object-cover shrink-0"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[11px] font-bold flex items-center justify-center shrink-0">
                    {userInitials || <UserIcon size={14} />}
                  </div>
                )}
                <span className="hidden md:inline text-xs font-semibold text-zinc-800 dark:text-zinc-200 max-w-[110px] truncate">
                  {defaultAuthorName}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* ==================== ERROR BANNER ==================== */}
        {error && (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/30 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-rose-900 dark:text-rose-200">
                  Unable to sync some Firestore content
                </p>
                <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer self-start sm:self-center shrink-0"
            >
              <RefreshCw size={14} />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* ==================== SEARCH RESULTS VIEW ==================== */}
        {trimmedQuery ? (
          <section className="space-y-5">
            <div className="flex items-center justify-between gap-3 border-b border-zinc-200/80 dark:border-zinc-800/80 pb-3">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-50">
                  Search Results for "{searchQuery.trim()}"
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {searchResults.length} published {searchResults.length === 1 ? 'item' : 'items'} found
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Clear Search
              </button>
            </div>

            {searchResults.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-10 text-center space-y-2">
                <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                  No matching content found
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Try searching by title, category, or author name.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                {searchResults.map((item) =>
                  renderMediaCard(
                    item,
                    item.categoryKey === 'shorts' ? 'aspect-[3/4]' : 'aspect-video',
                    item.categoryKey === 'products' ? 'object-contain p-3' : 'object-cover'
                  )
                )}
              </div>
            )}
          </section>
        ) : (
          <>
            {/* ==================== 2. FEATURED CONTENT HERO ==================== */}
            {isLoading && totalPublishedCount === 0 ? (
              <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 overflow-hidden grid grid-cols-1 lg:grid-cols-12 animate-pulse">
                <div className="lg:col-span-7 aspect-video bg-zinc-200 dark:bg-zinc-800" />
                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-center space-y-4">
                  <div className="h-3.5 w-28 bg-zinc-200 dark:bg-zinc-800 rounded" />
                  <div className="h-8 w-full bg-zinc-200 dark:bg-zinc-800 rounded" />
                  <div className="h-8 w-3/4 bg-zinc-200 dark:bg-zinc-800 rounded" />
                  <div className="h-4 w-full bg-zinc-200 dark:bg-zinc-800 rounded" />
                  <div className="h-11 w-40 bg-zinc-200 dark:bg-zinc-800 rounded-xl mt-2" />
                </div>
              </div>
            ) : activeHero ? (
              <section
                aria-label="Featured Content"
                className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 overflow-hidden shadow-sm"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                  {/* Large Hero Media Thumbnail */}
                  <div
                    onClick={() => onOpenItem(activeHero.rawItem, activeHero.categoryKey)}
                    className="lg:col-span-7 relative aspect-video lg:aspect-auto lg:min-h-[380px] bg-zinc-950 overflow-hidden cursor-pointer group"
                  >
                    <img
                      src={activeHero.thumbnailUrl}
                      alt={activeHero.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.dataset.fallbackApplied) {
                          target.dataset.fallbackApplied = 'true';
                          target.src = SECTION_DEFAULT_FALLBACK_IMAGE(
                            activeHero.categoryLabel,
                            activeHero.title,
                            activeHero.id
                          );
                        }
                      }}
                      className={`w-full h-full ${
                        activeHero.categoryKey === 'products'
                          ? 'object-contain bg-zinc-100 dark:bg-zinc-900 p-6'
                          : 'object-cover'
                      } group-hover:scale-[1.02] transition-transform duration-500`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent pointer-events-none" />

                    {activeHero.isVideoAction && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <span className="w-16 h-16 rounded-full bg-black/70 text-white flex items-center justify-center border border-white/30 backdrop-blur-xs group-hover:scale-110 transition-transform shadow-xl">
                          <Play size={26} fill="currentColor" className="ml-1" />
                        </span>
                      </div>
                    )}

                    {/* Spotlight Switcher Overlay */}
                    {heroCandidates.length > 1 && (
                      <div
                        className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-[11px] font-bold uppercase tracking-wider text-white/90 bg-black/55 backdrop-blur-xs px-3 py-1.5 rounded-lg">
                          Spotlight {safeHeroIndex + 1} of {heroCandidates.length}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setHeroIndex((prev) =>
                                prev === 0 ? heroCandidates.length - 1 : prev - 1
                              )
                            }
                            aria-label="Previous featured item"
                            className="w-9 h-9 rounded-lg bg-black/60 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
                          >
                            <ChevronLeft size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setHeroIndex((prev) => (prev + 1) % heroCandidates.length)
                            }
                            aria-label="Next featured item"
                            className="w-9 h-9 rounded-lg bg-black/60 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Hero Editorial Information */}
                  <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                        <span>Featured Spotlight</span>
                        <span className="text-zinc-300 dark:text-zinc-700">·</span>
                        <span>{activeHero.categoryLabel}</span>
                      </div>

                      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-white leading-tight line-clamp-3">
                        {activeHero.title}
                      </h1>

                      {activeHero.description && (
                        <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed line-clamp-3">
                          {activeHero.description}
                        </p>
                      )}

                      {activeHero.priceText && (
                        <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                          {activeHero.priceText}
                        </p>
                      )}
                    </div>

                    <div className="space-y-5 pt-4 border-t border-zinc-100 dark:border-zinc-800/80">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                        <span className="font-bold text-zinc-800 dark:text-zinc-200">
                          {activeHero.author}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} />
                          {activeHero.publishedText}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onOpenItem(activeHero.rawItem, activeHero.categoryKey)}
                          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-sm font-bold shadow-sm active:scale-[0.98] transition-all cursor-pointer"
                        >
                          {activeHero.isVideoAction ? (
                            <>
                              <Play size={16} fill="currentColor" />
                              <span>Watch Now</span>
                            </>
                          ) : (
                            <>
                              <span>Read More</span>
                              <ArrowRight size={16} />
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onNavigateSection(activeHero.targetSection, activeHero.targetSubTab)
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                        >
                          <span>Explore {activeHero.categoryLabel}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            ) : (
              <section className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 p-8 sm:p-12 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                  <Sparkles size={22} />
                </div>
                <div className="space-y-1.5 max-w-lg mx-auto">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
                    Welcome to DMM Network Philippines
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                    Your published Videos, Shorts, Showbiz News, Photos, Polls, Quizzes, Products, Pages, and Events will spotlight here as soon as they are published.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigateSection('Entertainment', 'Videos')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Publish First Video</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('News', 'Showbiz News')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                  >
                    <span>Open Showbiz News</span>
                  </button>
                </div>
              </section>
            )}

            {/* ==================== 3. CONTENT CATEGORIES ==================== */}

            {/* 3.1 Featured Videos */}
            <section className="space-y-4">
              {renderSectionHeader(
                'Featured Videos',
                'Top-performing broadcasts, replays, and network highlights',
                'Entertainment',
                'Videos'
              )}
              {isLoading && normalizedByCol.videos.length === 0 ? (
                renderSkeletonGrid(4, 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4')
              ) : featuredVideos.length === 0 ? (
                renderEmptySection('Featured Videos', 'Entertainment', 'Videos')
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                    {featuredVideos
                      .slice(0, visibleCounts.featuredVideos)
                      .map((item) => renderMediaCard(item, 'aspect-video'))}
                  </div>
                  {featuredVideos.length > visibleCounts.featuredVideos && (
                    <div className="flex justify-center pt-1">
                      <button
                        type="button"
                        onClick={() => handleLoadMore('featuredVideos', 4)}
                        className="px-5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                      >
                        Load More Featured Videos
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* 3.2 Latest Videos */}
            <section className="space-y-4">
              {renderSectionHeader(
                'Latest Videos',
                'Freshly published episodes and studio uploads',
                'Entertainment',
                'Videos'
              )}
              {isLoading && normalizedByCol.videos.length === 0 ? (
                renderSkeletonGrid(4, 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4')
              ) : latestVideos.length === 0 ? (
                renderEmptySection('Latest Videos', 'Entertainment', 'Videos')
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                    {latestVideos
                      .slice(0, visibleCounts.latestVideos)
                      .map((item) => renderMediaCard(item, 'aspect-video'))}
                  </div>
                  {latestVideos.length > visibleCounts.latestVideos && (
                    <div className="flex justify-center pt-1">
                      <button
                        type="button"
                        onClick={() => handleLoadMore('latestVideos', 4)}
                        className="px-5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                      >
                        Load More Latest Videos
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* 3.3 Trending Shorts */}
            <section className="space-y-4">
              {renderSectionHeader(
                'Trending Shorts',
                'Vertical quick clips and viral DMM moments',
                'Entertainment',
                'Shorts'
              )}
              {isLoading && normalizedByCol.shorts.length === 0 ? (
                renderSkeletonGrid(
                  6,
                  'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
                  'aspect-[3/4]'
                )
              ) : trendingShorts.length === 0 ? (
                renderEmptySection('Shorts', 'Entertainment', 'Shorts')
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
                    {trendingShorts
                      .slice(0, visibleCounts.trendingShorts)
                      .map((item) => renderMediaCard(item, 'aspect-[3/4]'))}
                  </div>
                  {trendingShorts.length > visibleCounts.trendingShorts && (
                    <div className="flex justify-center pt-1">
                      <button
                        type="button"
                        onClick={() => handleLoadMore('trendingShorts', 6)}
                        className="px-5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                      >
                        Load More Shorts
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* 3.4 Latest Showbiz News */}
            <section className="space-y-4">
              {renderSectionHeader(
                'Latest Showbiz News',
                'Breaking entertainment headlines and exclusive stories',
                'News',
                'Showbiz News'
              )}
              {isLoading && normalizedByCol.showbizNews.length === 0 ? (
                renderSkeletonGrid(4, 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4')
              ) : latestNews.length === 0 ? (
                renderEmptySection('Showbiz News', 'News', 'Showbiz News')
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                    {latestNews
                      .slice(0, visibleCounts.showbizNews)
                      .map((item) => renderMediaCard(item, 'aspect-video'))}
                  </div>
                  {latestNews.length > visibleCounts.showbizNews && (
                    <div className="flex justify-center pt-1">
                      <button
                        type="button"
                        onClick={() => handleLoadMore('showbizNews', 4)}
                        className="px-5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                      >
                        Load More Showbiz News
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* 3.5 Featured Photos */}
            <section className="space-y-4">
              {renderSectionHeader(
                'Featured Photos',
                'Curated visual galleries and behind-the-scenes albums',
                'Entertainment',
                'Photos'
              )}
              {isLoading && normalizedByCol.photos.length === 0 ? (
                renderSkeletonGrid(4, 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4', 'aspect-[4/3]')
              ) : featuredPhotos.length === 0 ? (
                renderEmptySection('Photos', 'Entertainment', 'Photos')
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                    {featuredPhotos
                      .slice(0, visibleCounts.photos)
                      .map((item) => renderMediaCard(item, 'aspect-[4/3]'))}
                  </div>
                  {featuredPhotos.length > visibleCounts.photos && (
                    <div className="flex justify-center pt-1">
                      <button
                        type="button"
                        onClick={() => handleLoadMore('photos', 4)}
                        className="px-5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                      >
                        Load More Photos
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* 3.6 Community Polls & 3.7 Interactive Quizzes */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Community Polls */}
              <section className="space-y-4">
                {renderSectionHeader(
                  'Community Polls',
                  'Cast your vote on live audience topics',
                  'Entertainment',
                  'Polls'
                )}
                {isLoading && normalizedByCol.polls.length === 0 ? (
                  renderSkeletonGrid(2, 'grid-cols-1 sm:grid-cols-2', 'aspect-[4/3]')
                ) : communityPolls.length === 0 ? (
                  renderEmptySection('Polls', 'Entertainment', 'Polls')
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {communityPolls
                        .slice(0, visibleCounts.polls)
                        .map((item) => renderMediaCard(item, 'aspect-[4/3]'))}
                    </div>
                    {communityPolls.length > visibleCounts.polls && (
                      <div className="flex justify-center pt-1">
                        <button
                          type="button"
                          onClick={() => handleLoadMore('polls', 4)}
                          className="px-5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                        >
                          Load More Polls
                        </button>
                      </div>
                    )}
                  </>
                )}
              </section>

              {/* Interactive Quizzes */}
              <section className="space-y-4">
                {renderSectionHeader(
                  'Interactive Quizzes',
                  'Test your knowledge with community trivia',
                  'Entertainment',
                  'Quizzes'
                )}
                {isLoading && normalizedByCol.quiz.length === 0 ? (
                  renderSkeletonGrid(2, 'grid-cols-1 sm:grid-cols-2', 'aspect-[4/3]')
                ) : interactiveQuizzes.length === 0 ? (
                  renderEmptySection('Quizzes', 'Entertainment', 'Quizzes')
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {interactiveQuizzes
                        .slice(0, visibleCounts.quizzes)
                        .map((item) => renderMediaCard(item, 'aspect-[4/3]'))}
                    </div>
                    {interactiveQuizzes.length > visibleCounts.quizzes && (
                      <div className="flex justify-center pt-1">
                        <button
                          type="button"
                          onClick={() => handleLoadMore('quizzes', 4)}
                          className="px-5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                        >
                          Load More Quizzes
                        </button>
                      </div>
                    )}
                  </>
                )}
              </section>
            </div>

            {/* 3.8 Recommended Products */}
            <section className="space-y-4">
              {renderSectionHeader(
                'Recommended Products',
                'Official DMM merchandise and featured store picks',
                'Entertainment',
                'Products'
              )}
              {isLoading && normalizedByCol.products.length === 0 ? (
                renderSkeletonGrid(4, 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4', 'aspect-[4/3]')
              ) : recommendedProducts.length === 0 ? (
                renderEmptySection('Products', 'Entertainment', 'Products')
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                    {recommendedProducts
                      .slice(0, visibleCounts.products)
                      .map((item) => renderMediaCard(item, 'aspect-[4/3]', 'object-contain p-3'))}
                  </div>
                  {recommendedProducts.length > visibleCounts.products && (
                    <div className="flex justify-center pt-1">
                      <button
                        type="button"
                        onClick={() => handleLoadMore('products', 4)}
                        className="px-5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                      >
                        Load More Products
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* 3.9 Pages and Events */}
            <section className="space-y-4">
              {renderSectionHeader(
                'Pages and Events',
                'Creator pages, shows, and upcoming public events',
                'Pages',
                undefined,
                { label: 'View All Events', section: 'Events' }
              )}
              {isLoading &&
              normalizedByCol.pages.length === 0 &&
              normalizedByCol.events.length === 0 ? (
                renderSkeletonGrid(4, 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4')
              ) : pagesAndEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/50 px-6 py-8 text-center">
                  <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    No published pages or events yet
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-md mx-auto">
                    Published Pages and Public Events will appear here automatically.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigateSection('Pages')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white transition-colors cursor-pointer"
                    >
                      <ExternalLink size={13} />
                      <span>Open Pages</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateSection('Events')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      <Calendar size={13} />
                      <span>Open Events</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                    {pagesAndEvents
                      .slice(0, visibleCounts.pagesEvents)
                      .map((item) => renderMediaCard(item, 'aspect-video'))}
                  </div>
                  {pagesAndEvents.length > visibleCounts.pagesEvents && (
                    <div className="flex justify-center pt-1">
                      <button
                        type="button"
                        onClick={() => handleLoadMore('pagesEvents', 4)}
                        className="px-5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                      >
                        Load More Pages & Events
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* Optional Compact Channel Summary (when Detailed Metrics is toggled on in Header Options) */}
            {showDetailedMetrics && (
              <section
                aria-label="Detailed Channel Insights"
                className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
                  <div className="flex items-center gap-2">
                    <BarChart2 size={16} className="text-blue-600 dark:text-blue-400" />
                    <h2 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-50">
                      Channel Performance Summary
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    {totalPublishedCount} published items
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                  {[
                    { label: 'Likes', value: analyticsSummary.totalLikes },
                    { label: 'Reactions', value: analyticsSummary.totalReacts },
                    { label: 'Shares', value: analyticsSummary.totalShares },
                    { label: 'Comments', value: analyticsSummary.totalComments },
                    { label: 'Poll Votes', value: analyticsSummary.totalVotes },
                    { label: 'Quiz Answers', value: analyticsSummary.totalAnswers },
                    { label: 'Product Clicks', value: analyticsSummary.totalProductClicks },
                    { label: 'Orders', value: analyticsSummary.totalOrders }
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/60 dark:border-zinc-800 p-3"
                    >
                      <span className="block text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 truncate">
                        {stat.label}
                      </span>
                      <span className="block text-lg font-extrabold text-zinc-900 dark:text-white mt-0.5 tabular-nums">
                        {stat.value.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default HomeView;
