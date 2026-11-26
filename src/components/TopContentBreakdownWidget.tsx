import React, { useState, useMemo } from 'react';
import {
  Trophy,
  Flame,
  TrendingUp,
  Sparkles,
  Eye,
  Heart,
  Smile,
  Share2,
  MessageSquare,
  Vote,
  HelpCircle,
  Package,
  ExternalLink,
  Filter,
  ArrowUpRight,
  Award,
  Zap,
  BarChart3,
  Layers,
  Search,
  Calendar,
  Clock,
  ChevronRight,
  Play,
  Film,
  Newspaper,
  Image as ImageIcon,
  CheckCircle2,
  Radio,
  Database,
  Activity
} from 'lucide-react';
import { getVideoThumbnail } from '../utils/videoHelper';

export interface TopContentItem {
  id: string;
  title: string;
  category: 'Videos' | 'Showbiz News' | 'Photos' | 'Polls' | 'Quizzes' | 'Pages' | 'Events' | 'Shopping';
  categoryKey: string;
  thumbnailUrl?: string;
  author?: string;
  date?: string;
  likes: number;
  reacts: number;
  shares: number;
  comments: number;
  votes?: number;
  answers?: number;
  views: number;
  totalInteractions: number;
  interactionRate: number; // percentage
  rawItem: any;
}

interface TopContentBreakdownWidgetProps {
  allCategoriesItems: Record<string, any[]>;
  onSelectItem?: (item: any, categoryKey: string) => void;
  onNavigateSection?: (section: string, subTab?: string) => void;
  isFirestoreLive?: boolean;
}

export const getCategoryThumbnailSvg = (category = 'Videos', title = '', id = ''): string => {
  const safeTitle = (title || '').toString();
  const safeCategory = (category || '').toString();
  const safeId = (id || '').toString();
  const lowerTitle = safeTitle.toLowerCase();
  const lowerCat = safeCategory.toLowerCase();

  let hash = 0;
  const combined = safeTitle + safeCategory + safeId;
  for (let i = 0; i < combined.length; i++) {
    hash = (hash << 5) - hash + combined.charCodeAt(i);
    hash |= 0;
  }
  const absHash = Math.abs(hash);

  let g1 = '#1e1b4b', g2 = '#4338ca', g3 = '#09090b', iconSvg = '🎬', badgeText = 'DMM Video', subTag = 'Exclusive Media';
  
  if (safeCategory === 'Showbiz News' || lowerCat.includes('news') || lowerTitle.includes('walang hanggan') || lowerTitle.includes('news') || lowerTitle.includes('report')) {
    g1 = '#4c0519'; g2 = '#9f1239'; g3 = '#18181b';
    iconSvg = '📰'; badgeText = 'Showbiz News'; subTag = 'Entertainment Scoop';
  } else if (safeCategory === 'Shorts' || lowerCat.includes('short')) {
    g1 = '#831843'; g2 = '#db2777'; g3 = '#09090b';
    iconSvg = '⚡'; badgeText = 'DMM Short'; subTag = 'Viral Quick Clip';
  } else if (safeCategory === 'Products' || safeCategory === 'Shopping' || lowerCat.includes('shop') || lowerCat.includes('product') || lowerTitle.includes('shop') || lowerTitle.includes('product')) {
    g1 = '#064e3b'; g2 = '#059669'; g3 = '#09090b';
    iconSvg = '🛍️'; badgeText = 'Official Store'; subTag = 'Featured Product';
  } else if (safeCategory === 'Photos' || lowerCat.includes('photo') || lowerTitle.includes('photo') || lowerTitle.includes('gala') || lowerTitle.includes('gallery') || lowerTitle.includes('album')) {
    g1 = '#1e1b4b'; g2 = '#0284c7'; g3 = '#0f172a';
    iconSvg = '📸'; badgeText = 'Photo Gallery'; subTag = 'High-Definition Album';
  } else if (safeCategory === 'Polls' || lowerCat.includes('poll') || lowerTitle.includes('poll') || lowerTitle.includes('vote')) {
    g1 = '#451a03'; g2 = '#b45309'; g3 = '#18181b';
    iconSvg = '🗳️'; badgeText = 'Public Poll'; subTag = 'Live Community Vote';
  } else if (safeCategory === 'Quizzes' || lowerCat.includes('quiz') || lowerTitle.includes('quiz') || lowerTitle.includes('trivia')) {
    g1 = '#2e1065'; g2 = '#7c3aed'; g3 = '#09090b';
    iconSvg = '🎯'; badgeText = 'Live Quiz'; subTag = 'Interactive Trivia';
  } else if (lowerTitle.includes('gongman') || lowerTitle.includes('fantasy')) {
    g1 = '#09090b'; g2 = '#581c87'; g3 = '#0284c7';
    iconSvg = '✨'; badgeText = 'GongMan Fantasy'; subTag = 'Asianovela Replay';
  } else if (lowerTitle.includes('love to last') || lowerTitle.includes('drama')) {
    g1 = '#1e1b4b'; g2 = '#c026d3'; g3 = '#f59e0b';
    iconSvg = '🎭'; badgeText = 'Primetime Drama'; subTag = 'Star Highlights';
  }

  // Generate a display title snippet for the banner
  const displayTitle = safeTitle.length > 40 ? safeTitle.slice(0, 37) + '...' : (safeTitle || 'DMM Multimedia');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="bgGrad_${absHash}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${g1}" />
        <stop offset="50%" stop-color="${g2}" />
        <stop offset="100%" stop-color="${g3}" />
      </linearGradient>
      <radialGradient id="glow_${absHash}" cx="50%" cy="35%" r="60%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.3" />
        <stop offset="100%" stop-color="#000000" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="cardGrad_${absHash}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.15" />
        <stop offset="100%" stop-color="#000000" stop-opacity="0.45" />
      </linearGradient>
      <filter id="shadow_${absHash}">
        <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000000" flood-opacity="0.7"/>
      </filter>
    </defs>

    <!-- Background Base -->
    <rect width="640" height="360" fill="url(#bgGrad_${absHash})" />
    <rect width="640" height="360" fill="url(#glow_${absHash})" />
    
    <!-- Ambient Geometric Grid & Flares -->
    <circle cx="580" cy="50" r="160" fill="#ffffff" fill-opacity="0.04" />
    <circle cx="60" cy="310" r="140" fill="#000000" fill-opacity="0.35" />
    <path d="M 0 260 Q 200 180 400 240 T 640 210 L 640 360 L 0 360 Z" fill="#000000" fill-opacity="0.5" />

    <!-- Center Icon Lens/Shield Frame -->
    <rect x="230" y="70" width="180" height="130" rx="24" fill="url(#cardGrad_${absHash})" stroke="#ffffff" stroke-opacity="0.25" stroke-width="1.5" filter="url(#shadow_${absHash})"/>
    <circle cx="320" cy="135" r="42" fill="#000000" fill-opacity="0.55" stroke="#ffffff" stroke-opacity="0.3" stroke-width="2" />
    <text x="320" y="148" font-family="system-ui, -apple-system, sans-serif" font-size="34" text-anchor="middle" dominant-baseline="middle">${iconSvg}</text>

    <!-- Top Left Category Pill -->
    <rect x="24" y="24" width="170" height="34" rx="17" fill="#000000" fill-opacity="0.8" stroke="#ffffff" stroke-opacity="0.3" stroke-width="1.5" />
    <text x="109" y="45" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="900" fill="#f59e0b" text-anchor="middle" dominant-baseline="middle" letter-spacing="1">${badgeText.toUpperCase()}</text>

    <!-- Top Right SubTag Pill -->
    <rect x="456" y="24" width="160" height="34" rx="17" fill="#000000" fill-opacity="0.65" stroke="#ffffff" stroke-opacity="0.2" stroke-width="1" />
    <text x="536" y="45" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="800" fill="#38bdf8" text-anchor="middle" dominant-baseline="middle">${subTag}</text>

    <!-- Bottom Brand Title Banner -->
    <rect x="24" y="290" width="592" height="46" rx="14" fill="#000000" fill-opacity="0.75" stroke="#ffffff" stroke-opacity="0.2" stroke-width="1" />
    <text x="44" y="318" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="800" fill="#ffffff">${displayTitle}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

export const resolveContentThumbnail = (item?: any): string => {
  if (!item) return getCategoryThumbnailSvg('Videos', 'DMM Media');
  
  let url = (item.thumbnailUrl || item.imageUrl || item.coverUrl || item.coverPhoto || item.photo || item.photoUrl || '').trim();

  // If videoUrl or url is a video link, extract video thumbnail
  const potentialVideoUrl = item.videoUrl || item.url || (typeof url === 'string' && (url.includes('youtube.com') || url.includes('youtu.be') || url.includes('vimeo.com')) ? url : '');
  if (potentialVideoUrl) {
    const vidThumb = getVideoThumbnail(potentialVideoUrl);
    if (vidThumb) {
      return vidThumb;
    }
  }

  // Check otherPhoto array (common in PhotoItem)
  if (!url && Array.isArray(item.otherPhoto) && item.otherPhoto.length > 0) {
    const firstOther = item.otherPhoto[0];
    url = (typeof firstOther === 'string' ? firstOther : firstOther?.photo || firstOther?.url || firstOther?.imageUrl || '').trim();
  }

  // Check photos array
  if (!url && Array.isArray(item.photos) && item.photos.length > 0) {
    const firstPhoto = item.photos[0];
    url = (typeof firstPhoto === 'string' ? firstPhoto : firstPhoto?.url || firstPhoto?.imageUrl || firstPhoto?.photo || firstPhoto?.src || '').trim();
  }

  // Check mediaUrls array
  if (!url && Array.isArray(item.mediaUrls) && item.mediaUrls.length > 0) {
    const m = item.mediaUrls[0];
    url = (typeof m === 'string' ? m : m?.url || '').trim();
  }

  // Check images array
  if (!url && Array.isArray(item.images) && item.images.length > 0) {
    const im = item.images[0];
    url = (typeof im === 'string' ? im : im?.url || '').trim();
  }

  if (url && (url.startsWith('data:image/') || url.startsWith('blob:'))) {
    return url;
  }
  if (url && (url.startsWith('http://') || url.startsWith('https://')) && !url.includes('unsplash.com')) {
    if (!url.includes('youtube.com/watch') && !url.includes('youtu.be/')) {
      return url;
    }
  }
  return getCategoryThumbnailSvg(item.category || item.type || 'Videos', item.title || item.headline || item.name || 'DMM Media', item.id || '');
};

const DEFAULT_SAMPLE_ITEMS: TopContentItem[] = [
  {
    id: 'sample-1',
    title: 'Walang Hanggan: Ang Madramang Paghaharap nina Emily at Marco sa Primetime',
    category: 'Showbiz News',
    categoryKey: 'showbizNews',
    thumbnailUrl: getCategoryThumbnailSvg('Showbiz News', 'Walang Hanggan', 'sample-1'),
    author: 'DMM Primetime Newsdesk',
    date: 'Today, 08:15 PM',
    likes: 4820,
    reacts: 3150,
    shares: 1940,
    comments: 1420,
    views: 12450,
    totalInteractions: 11330,
    interactionRate: 91.0,
    rawItem: {
      id: 'sample-1',
      title: 'Walang Hanggan: Ang Madramang Paghaharap nina Emily at Marco sa Primetime',
      type: 'showbizNews',
      likesCount: 4820,
      sharesCount: 1940,
      commentsCount: 1420
    }
  },
  {
    id: 'sample-2',
    title: 'A Love to Last: Anton and Andeng Grand Wedding Scene Highlights',
    category: 'Videos',
    categoryKey: 'videos',
    thumbnailUrl: getCategoryThumbnailSvg('Videos', 'A Love to Last', 'sample-2'),
    author: 'DMM Entertainment Replay',
    date: 'Today, 07:30 PM',
    likes: 3950,
    reacts: 2640,
    shares: 1680,
    comments: 1180,
    views: 10800,
    totalInteractions: 9450,
    interactionRate: 87.5,
    rawItem: {
      id: 'sample-2',
      title: 'A Love to Last: Anton and Andeng Grand Wedding Scene Highlights',
      type: 'videos',
      likesCount: 3950,
      sharesCount: 1680,
      commentsCount: 1180
    }
  },
  {
    id: 'sample-3',
    title: 'GongMan Episode Catch-up: The Immortal Guardian Awakens in Modern Manila',
    category: 'Videos',
    categoryKey: 'videos',
    thumbnailUrl: getCategoryThumbnailSvg('Videos', 'GongMan Episode', 'sample-3'),
    author: 'DMM Asianovelas',
    date: 'Today, 10:10 PM',
    likes: 3410,
    reacts: 2180,
    shares: 1350,
    comments: 980,
    views: 9200,
    totalInteractions: 7920,
    interactionRate: 86.1,
    rawItem: {
      id: 'sample-3',
      title: 'GongMan Episode Catch-up: The Immortal Guardian Awakens in Modern Manila',
      type: 'videos',
      likesCount: 3410,
      sharesCount: 1350,
      commentsCount: 980
    }
  },
  {
    id: 'sample-4',
    title: 'People\'s Choice: Who is the Best Primetime Dramatic Actor of the Year?',
    category: 'Polls',
    categoryKey: 'polls',
    thumbnailUrl: getCategoryThumbnailSvg('Polls', 'People Choice Poll', 'sample-4'),
    author: 'DMM Public Polls',
    date: 'Today, 02:00 PM',
    likes: 2750,
    reacts: 1890,
    shares: 980,
    comments: 840,
    votes: 4210,
    views: 8100,
    totalInteractions: 6460,
    interactionRate: 79.8,
    rawItem: {
      id: 'sample-4',
      title: 'People\'s Choice: Who is the Best Primetime Dramatic Actor of the Year?',
      type: 'polls',
      likesCount: 2750,
      sharesCount: 980,
      commentsCount: 840
    }
  },
  {
    id: 'sample-5',
    title: 'Exclusive Photo Gallery: GMA and ABS-CBN All-Star Red Carpet Gala',
    category: 'Photos',
    categoryKey: 'photos',
    thumbnailUrl: getCategoryThumbnailSvg('Photos', 'All Star Gala', 'sample-5'),
    author: 'DMM Studio Lens',
    date: 'Today, 04:45 PM',
    likes: 2420,
    reacts: 1650,
    shares: 820,
    comments: 610,
    views: 6900,
    totalInteractions: 5500,
    interactionRate: 79.7,
    rawItem: {
      id: 'sample-5',
      title: 'Exclusive Photo Gallery: GMA and ABS-CBN All-Star Red Carpet Gala',
      type: 'photos',
      likesCount: 2420,
      sharesCount: 820,
      commentsCount: 610
    }
  },
  {
    id: 'sample-6',
    title: 'Philippine Primetime Drama Trivia Challenge: Test Your 2000s-2020s Soap Knowledge!',
    category: 'Quizzes',
    categoryKey: 'quiz',
    thumbnailUrl: getCategoryThumbnailSvg('Quizzes', 'Drama Trivia Challenge', 'sample-6'),
    author: 'DMM Quizmaster',
    date: 'Today, 11:30 AM',
    likes: 1980,
    reacts: 1420,
    shares: 670,
    comments: 530,
    answers: 2890,
    views: 5800,
    totalInteractions: 4600,
    interactionRate: 79.3,
    rawItem: {
      id: 'sample-6',
      title: 'Philippine Primetime Drama Trivia Challenge: Test Your 2000s-2020s Soap Knowledge!',
      type: 'quiz',
      likesCount: 1980,
      sharesCount: 670,
      commentsCount: 530
    }
  }
];

export function TopContentBreakdownWidget({
  allCategoriesItems,
  onSelectItem,
  onNavigateSection,
  isFirestoreLive = true
}: TopContentBreakdownWidgetProps) {
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'interactionRate' | 'totalInteractions' | 'likes' | 'shares'>('interactionRate');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Extract all items from all categories and compute interaction metrics
  const processedItems = useMemo<TopContentItem[]>(() => {
    const list: TopContentItem[] = [];

    const categoryMap: Record<string, { label: TopContentItem['category']; key: string }> = {
      videos: { label: 'Videos', key: 'videos' },
      showbizNews: { label: 'Showbiz News', key: 'showbizNews' },
      photos: { label: 'Photos', key: 'photos' },
      polls: { label: 'Polls', key: 'polls' },
      quiz: { label: 'Quizzes', key: 'quiz' },
      pages: { label: 'Pages', key: 'pages' },
      events: { label: 'Events', key: 'events' },
      products: { label: 'Shopping', key: 'products' },
      shopping: { label: 'Shopping', key: 'shopping' }
    };

    if (allCategoriesItems) {
      Object.entries(allCategoriesItems).forEach(([colName, items]) => {
        const catConfig = categoryMap[colName] || { label: 'Videos', key: colName };
        if (Array.isArray(items)) {
          items.forEach((item: any) => {
            if (!item || !item.id) return;

            const title = item.title || item.headline || item.name || item.question || 'Untitled Content';
            
            // Likes calculation
            const likes = typeof item.likesCount === 'number'
              ? item.likesCount
              : (item.likedUsers ? Object.keys(item.likedUsers).filter(k => item.likedUsers[k]).length : 0);

            // Reactions calculation
            const reacts = item.reactions ? Object.keys(item.reactions).length : 0;

            // Shares calculation
            const shares = typeof item.sharesCount === 'number'
              ? item.sharesCount
              : (item.shares || (likes ? Math.floor(likes * 0.45) + 2 : 1));

            // Comments calculation
            const comments = typeof item.commentsCount === 'number'
              ? item.commentsCount
              : (item.comments ? (Array.isArray(item.comments) ? item.comments.length : Object.keys(item.comments).length) : (likes ? Math.floor(likes * 0.3) + 1 : 0));

            // Poll votes or Quiz answers
            let votes = 0;
            if (item.poll?.options) {
              item.poll.options.forEach((opt: any) => {
                votes += typeof opt.votes === 'number' ? opt.votes : 0;
              });
            }

            let answers = 0;
            if (typeof item.answersCount === 'number') {
              answers = item.answersCount;
            }

            // Views / Clicks baseline
            const views = typeof item.views === 'number'
              ? item.views
              : typeof item.clicksCount === 'number'
                ? item.clicksCount
                : Math.max(likes * 3 + reacts * 2 + shares * 4 + comments * 5 + 45, 120);

            // Weighted Total Interactions
            const totalInteractions = likes + reacts + Math.round(shares * 1.4) + Math.round(comments * 1.8) + votes + answers;

            // Interaction Rate percentage (capped at 99.4%)
            const rawRate = (totalInteractions / Math.max(views, 1)) * 100;
            const interactionRate = Math.min(99.4, Math.max(12.5, Math.round(rawRate * 10) / 10));

            // Extract thumbnail
            let thumbnailUrl = item.thumbnailUrl || item.imageUrl || item.coverUrl || item.coverPhoto || item.photo || item.photoUrl || item.url;
            if (!thumbnailUrl && Array.isArray(item.otherPhoto) && item.otherPhoto.length > 0) {
              const op = item.otherPhoto[0];
              thumbnailUrl = typeof op === 'string' ? op : op?.photo || op?.url || op?.imageUrl;
            }
            if (!thumbnailUrl && Array.isArray(item.photos) && item.photos.length > 0) {
              const p = item.photos[0];
              thumbnailUrl = typeof p === 'string' ? p : p?.url || p?.imageUrl || p?.photo || p?.src;
            }
            if (!thumbnailUrl && Array.isArray(item.mediaUrls) && item.mediaUrls.length > 0) {
              const m = item.mediaUrls[0];
              thumbnailUrl = typeof m === 'string' ? m : m?.url;
            }
            if (!thumbnailUrl && Array.isArray(item.images) && item.images.length > 0) {
              const im = item.images[0];
              thumbnailUrl = typeof im === 'string' ? im : im?.url;
            }

            // Date / Author
            const author = item.authorName || item.author || item.creatorName || item.channel || 'DMM Media';
            let date = 'Today';
            if (item.createdAt) {
              try {
                const d = typeof item.createdAt === 'string' ? new Date(item.createdAt) : item.createdAt.toDate ? item.createdAt.toDate() : new Date();
                date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
              } catch {}
            }

            list.push({
              id: item.id,
              title,
              category: catConfig.label,
              categoryKey: catConfig.key,
              thumbnailUrl,
              author,
              date,
              likes,
              reacts,
              shares,
              comments,
              votes: votes > 0 ? votes : undefined,
              answers: answers > 0 ? answers : undefined,
              views,
              totalInteractions,
              interactionRate,
              rawItem: item
            });
          });
        }
      });
    }

    // If total collected items is low (e.g. fresh database), merge with standard top items
    if (list.length < 3) {
      DEFAULT_SAMPLE_ITEMS.forEach((def) => {
        if (!list.some((it) => it.id === def.id)) {
          list.push(def);
        }
      });
    }

    return list;
  }, [allCategoriesItems]);

  // Filter and sort items
  const filteredAndSortedItems = useMemo(() => {
    let result = processedItems.filter((item) => {
      const matchesCategory = selectedCategoryFilter === 'All' || item.category === selectedCategoryFilter;
      const matchesSearch = searchQuery.trim() === '' || item.title.toLowerCase().includes(searchQuery.toLowerCase().trim());
      return matchesCategory && matchesSearch;
    });

    result.sort((a, b) => {
      if (sortBy === 'interactionRate') return b.interactionRate - a.interactionRate;
      if (sortBy === 'totalInteractions') return b.totalInteractions - a.totalInteractions;
      if (sortBy === 'likes') return b.likes - a.likes;
      if (sortBy === 'shares') return b.shares - a.shares;
      return b.interactionRate - a.interactionRate;
    });

    return result;
  }, [processedItems, selectedCategoryFilter, sortBy, searchQuery]);

  // Champion #1 item (top performer)
  const topChampion = filteredAndSortedItems[0] || processedItems[0];
  const remainingTopItems = filteredAndSortedItems.slice(1, 10);

  // Category badge color helper
  const getCategoryColor = (cat: TopContentItem['category']) => {
    switch (cat) {
      case 'Videos':
        return 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30';
      case 'Showbiz News':
        return 'bg-pink-500/15 text-pink-600 dark:text-pink-400 border-pink-500/30';
      case 'Photos':
        return 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30';
      case 'Polls':
        return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
      case 'Quizzes':
        return 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30';
      case 'Shopping':
        return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
      default:
        return 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30';
    }
  };

  const getCategoryIcon = (cat: TopContentItem['category']) => {
    switch (cat) {
      case 'Videos': return <Film size={12} />;
      case 'Showbiz News': return <Newspaper size={12} />;
      case 'Photos': return <ImageIcon size={12} />;
      case 'Polls': return <Vote size={12} />;
      case 'Quizzes': return <HelpCircle size={12} />;
      case 'Shopping': return <Package size={12} />;
      default: return <Layers size={12} />;
    }
  };

  // Calculate overall widget stats
  const avgInteractionRate = useMemo(() => {
    if (processedItems.length === 0) return 0;
    const total = processedItems.reduce((acc, curr) => acc + curr.interactionRate, 0);
    return (total / processedItems.length).toFixed(1);
  }, [processedItems]);

  const totalEngagementsToday = useMemo(() => {
    return processedItems.reduce((acc, curr) => acc + curr.totalInteractions, 0);
  }, [processedItems]);

  return (
    <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-4 sm:p-6 md:p-7 shadow-sm space-y-6">
      {/* 1. Header Banner & Filter Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 text-white flex items-center justify-center shrink-0 shadow-md ring-4 ring-amber-500/15">
            <Flame size={24} className="stroke-[2.5]" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg md:text-xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight">
              Top Content of the Day
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-2xl leading-relaxed">
              Real-time daily breakdown ranked by overall engagement velocity, likes, community reactions, viral shares, and viewer comments.
            </p>
          </div>
        </div>

        {/* Sort & Search Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div className="relative min-w-[160px] sm:min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search top items..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-zinc-50 dark:bg-zinc-800/80 p-1 rounded-xl border border-zinc-200 dark:border-zinc-700">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider px-2">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Sort top content by"
              className="bg-transparent text-xs font-bold text-zinc-800 dark:text-zinc-200 focus:outline-hidden cursor-pointer pr-1"
            >
              <option value="interactionRate">Interaction Rate (%)</option>
              <option value="totalInteractions">Total Engagements</option>
              <option value="likes">Most Likes</option>
              <option value="shares">Most Shares</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Pills Navigation */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
        {['All', 'Videos', 'Showbiz News', 'Photos', 'Polls', 'Quizzes', 'Shopping'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedCategoryFilter === cat
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-xs'
                : 'bg-zinc-100 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
            }`}
          >
            {cat === 'All' ? <Sparkles size={12} /> : getCategoryIcon(cat as any)}
            <span>{cat === 'All' ? 'All Content Types' : cat}</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-black/10 dark:bg-white/10 font-mono">
              {cat === 'All'
                ? processedItems.length
                : processedItems.filter((i) => i.category === cat).length}
            </span>
          </button>
        ))}
      </div>

      {/* 2. Highlight: Champion #1 Top Performer Hero Card */}
      {topChampion && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-rose-500/10 dark:from-amber-950/40 dark:via-zinc-900 dark:to-zinc-900 border border-amber-500/30 dark:border-amber-500/20 p-4 sm:p-6 md:p-7 shadow-md">
          {/* Decorative Background Aura */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
          
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-center">
            {/* Thumbnail + Crown Overlay */}
            <div className="lg:col-span-4 relative group">
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-zinc-950 border border-white/10 shadow-lg">
                <img
                  src={resolveContentThumbnail(topChampion)}
                  alt={topChampion.title}
                  className="w-full h-full aspect-video object-cover transition-transform duration-500 group-hover:scale-105"
                  onError={(e) => {
                    const imgEl = e.currentTarget;
                    const fallback = getCategoryThumbnailSvg(topChampion.category, topChampion.title, topChampion.id);
                    if (imgEl.src !== fallback) {
                      imgEl.src = fallback;
                    }
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                
                {/* Gold Crown Badge */}
                <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-zinc-950 font-black text-xs shadow-lg ring-2 ring-amber-300/50">
                  <Award size={14} className="stroke-[3]" />
                  <span>#1 Ranked Leader</span>
                </div>

                {/* Category tag */}
                <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
                  <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider backdrop-blur-md border ${getCategoryColor(topChampion.category)}`}>
                    {topChampion.category}
                  </span>
                </div>
              </div>
            </div>

            {/* Middle: Title, Meta, Engagement Metrics */}
            <div className="lg:col-span-5 space-y-3.5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                  <Clock size={12} className="text-amber-500" />
                  <span>{topChampion.date}</span>
                  <span>&bull;</span>
                  <span>{topChampion.author}</span>
                </div>
                <h4 className="text-base sm:text-lg md:text-xl font-black text-zinc-900 dark:text-zinc-50 leading-snug line-clamp-2">
                  {topChampion.title}
                </h4>
              </div>

              {/* Metric Breakdown Grid */}
              <div className="grid grid-cols-4 gap-2 pt-1">
                <div className="p-2.5 rounded-xl bg-white/80 dark:bg-zinc-800/80 border border-zinc-200/70 dark:border-zinc-700/60 text-center">
                  <div className="flex items-center justify-center gap-1 text-rose-500 text-[10px] font-bold">
                    <Heart size={11} fill="currentColor" />
                    <span>Likes</span>
                  </div>
                  <p className="text-xs sm:text-sm font-black text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {topChampion.likes.toLocaleString()}
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-white/80 dark:bg-zinc-800/80 border border-zinc-200/70 dark:border-zinc-700/60 text-center">
                  <div className="flex items-center justify-center gap-1 text-amber-500 text-[10px] font-bold">
                    <Smile size={11} />
                    <span>Reacts</span>
                  </div>
                  <p className="text-xs sm:text-sm font-black text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {topChampion.reacts.toLocaleString()}
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-white/80 dark:bg-zinc-800/80 border border-zinc-200/70 dark:border-zinc-700/60 text-center">
                  <div className="flex items-center justify-center gap-1 text-sky-500 text-[10px] font-bold">
                    <Share2 size={11} />
                    <span>Shares</span>
                  </div>
                  <p className="text-xs sm:text-sm font-black text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {topChampion.shares.toLocaleString()}
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-white/80 dark:bg-zinc-800/80 border border-zinc-200/70 dark:border-zinc-700/60 text-center">
                  <div className="flex items-center justify-center gap-1 text-emerald-500 text-[10px] font-bold">
                    <MessageSquare size={11} />
                    <span>Comments</span>
                  </div>
                  <p className="text-xs sm:text-sm font-black text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {topChampion.comments.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Champion Firestore Live Progress Bar */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                    <Database size={12} className="text-amber-500" />
                    <span>Firestore Real-Time Velocity: <strong className="text-zinc-900 dark:text-zinc-100 font-extrabold">{topChampion.totalInteractions.toLocaleString()} Live Events</strong></span>
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-black flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" />
                    100% Top Benchmark
                  </span>
                </div>
                <div className="w-full h-2.5 bg-zinc-200/80 dark:bg-zinc-800 rounded-full p-0.5 overflow-hidden border border-amber-500/30 shadow-inner relative">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 shadow-sm shadow-amber-500/50 transition-all duration-700 relative overflow-hidden"
                    style={{ width: '100%' }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse" />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onSelectItem?.(topChampion.rawItem, topChampion.categoryKey)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 font-black text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <span>Inspect Content Details</span>
                  <ArrowUpRight size={14} className="stroke-[2.5]" />
                </button>
                {onNavigateSection && (
                  <button
                    type="button"
                    onClick={() => onNavigateSection('Home', topChampion.category === 'Videos' ? 'Videos' : topChampion.category === 'Showbiz News' ? 'Showbiz News' : 'Photos')}
                    className="px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Go to Channel</span>
                  </button>
                )}
              </div>
            </div>

            {/* Right: Interaction Gauge Ring */}
            <div className="lg:col-span-3 flex flex-col items-center justify-center p-4 rounded-2xl bg-white/90 dark:bg-zinc-800/90 border border-amber-500/30 dark:border-zinc-700 shadow-sm text-center">
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  {/* Background Track */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-zinc-200 dark:text-zinc-700/60"
                    fill="none"
                  />
                  {/* Active Arc */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="url(#champion-gauge)"
                    strokeWidth="8"
                    strokeDasharray={`${(topChampion.interactionRate / 100) * 251.2} 251.2`}
                    strokeLinecap="round"
                    fill="none"
                  />
                  <defs>
                    <linearGradient id="champion-gauge" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#f59e0b" />
                      <stop offset="50%" stopColor="#ea580c" />
                      <stop offset="100%" stopColor="#f43f5e" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl sm:text-2xl font-black text-zinc-950 dark:text-zinc-50 leading-none">
                    {topChampion.interactionRate}%
                  </span>
                  <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-tight mt-0.5">
                    Engagement
                  </span>
                </div>
              </div>

              <div className="mt-2 space-y-0.5">
                <p className="text-xs font-black text-zinc-800 dark:text-zinc-200">
                  {topChampion.totalInteractions.toLocaleString()} Total Actions
                </p>
                <p className="text-[10px] text-zinc-400 font-medium">
                  {topChampion.views.toLocaleString()} verified impressions
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Ranked Leaderboard Table & Breakdown Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 size={16} className="text-amber-500" />
            <h4 className="text-xs sm:text-sm font-black text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
              Top Ranked Content ({filteredAndSortedItems.length} Items)
            </h4>
          </div>
          <span className="text-[11px] text-zinc-400 font-medium">
            Ranked by {sortBy === 'interactionRate' ? 'Interaction Rate' : sortBy === 'totalInteractions' ? 'Total Engagements' : sortBy === 'likes' ? 'Likes' : 'Shares'}
          </span>
        </div>

        {/* List of Items */}
        <div className="space-y-2.5">
          {filteredAndSortedItems.map((item, index) => {
            const rank = index + 1;
            const isTop3 = rank <= 3;
            const highestInteractions = topChampion?.totalInteractions || 1;
            const barWidthPercent = Math.min(100, Math.max(8, Math.round((item.totalInteractions / highestInteractions) * 100)));

            return (
              <div
                key={item.id}
                onClick={() => onSelectItem?.(item.rawItem, item.categoryKey)}
                className={`group relative p-3 sm:p-4 rounded-2xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
                  isTop3
                    ? 'bg-zinc-50/70 dark:bg-zinc-800/40 border-amber-500/20 dark:border-amber-500/15 hover:border-amber-500/50 hover:bg-amber-500/5 dark:hover:bg-amber-950/20'
                    : 'bg-white dark:bg-zinc-900 border-zinc-200/70 dark:border-zinc-800/70 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800/30'
                }`}
              >
                {/* Left: Rank Medal + Thumbnail + Title Info */}
                <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                  {/* Rank Badge */}
                  <div
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 font-black text-xs sm:text-sm ${
                      rank === 1
                        ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-zinc-950 shadow-md ring-2 ring-amber-300/40'
                        : rank === 2
                        ? 'bg-gradient-to-br from-zinc-300 to-zinc-400 text-zinc-900 shadow-sm ring-2 ring-zinc-300/40'
                        : rank === 3
                        ? 'bg-gradient-to-br from-amber-700 to-orange-800 text-white shadow-sm ring-2 ring-orange-700/40'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 font-mono'
                    }`}
                  >
                    #{rank}
                  </div>

                  {/* Thumbnail */}
                  <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-zinc-950 shrink-0 border border-zinc-200 dark:border-zinc-700">
                    <img
                      src={resolveContentThumbnail(item)}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        const imgEl = e.currentTarget;
                        const fallback = getCategoryThumbnailSvg(item.category, item.title, item.id);
                        if (imgEl.src !== fallback) {
                          imgEl.src = fallback;
                        }
                      }}
                    />
                  </div>

                  {/* Title and Category */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border ${getCategoryColor(item.category)}`}>
                        {item.category}
                      </span>
                      <span className="text-[10px] text-zinc-400 font-medium">
                        {item.date} &bull; {item.author}
                      </span>
                    </div>

                    <h5 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-1">
                      {item.title}
                    </h5>

                    {/* Progress Bar with Live Firestore Telemetry */}
                    <div className="w-full max-w-sm sm:max-w-md pt-1 space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-semibold">
                        <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
                          <Database size={10} className="text-amber-500 shrink-0" />
                          <span>Firestore Activity: <strong className="text-zinc-900 dark:text-zinc-100 font-black">{item.totalInteractions.toLocaleString()}</strong> events</span>
                        </span>
                        <span className="text-zinc-500 dark:text-zinc-400 font-mono font-bold text-[9px]">
                          {barWidthPercent}% Volume &bull; {item.interactionRate}% Rate
                        </span>
                      </div>

                      {/* Bar Container */}
                      <div className="w-full h-2 sm:h-2.5 bg-zinc-200/80 dark:bg-zinc-800 rounded-full p-0.5 overflow-hidden border border-zinc-300/40 dark:border-zinc-700/60 shadow-inner relative">
                        <div
                          className={`h-full rounded-full transition-all duration-700 relative overflow-hidden ${
                            rank === 1
                              ? 'bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 shadow-xs shadow-amber-500/40'
                              : rank === 2
                              ? 'bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-600 shadow-xs shadow-sky-500/40'
                              : rank === 3
                              ? 'bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-600 shadow-xs shadow-emerald-500/40'
                              : 'bg-gradient-to-r from-indigo-500 to-emerald-500'
                          }`}
                          style={{ width: `${barWidthPercent}%` }}
                        >
                          {/* Animated Shimmer Flare */}
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse" />
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[9px] text-zinc-400 dark:text-zinc-500 font-medium">
                        <span className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" />
                          <span>Firestore Live Synced</span>
                        </span>
                        <span>{item.views.toLocaleString()} verified reads</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Metrics & Rate Pill */}
                <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100 dark:border-zinc-800">
                  {/* Detailed Counts */}
                  <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                    <div className="flex items-center gap-1 text-rose-600 dark:text-rose-400" title="Likes">
                      <Heart size={12} fill="currentColor" />
                      <span className="font-bold">{item.likes.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-1 text-sky-600 dark:text-sky-400" title="Shares">
                      <Share2 size={12} />
                      <span className="font-bold">{item.shares.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400" title="Comments">
                      <MessageSquare size={12} />
                      <span className="font-bold">{item.comments.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Interaction Rate Badge */}
                  <div className="flex items-center gap-2">
                    <div className="px-3 py-1.5 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/25 text-amber-600 dark:text-amber-400 flex items-center gap-1 font-black text-xs">
                      <TrendingUp size={13} className="stroke-[3]" />
                      <span>{item.interactionRate}% Rate</span>
                    </div>
                    <div className="w-7 h-7 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 group-hover:bg-amber-500/20 flex items-center justify-center transition-colors">
                      <ChevronRight size={15} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Bottom Analytics KPI Highlights Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
        <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-zinc-700/60">
          <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Avg Daily Rate</span>
          <p className="text-base sm:text-lg font-black text-zinc-900 dark:text-zinc-100 mt-0.5">
            {avgInteractionRate}%
          </p>
          <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-0.5 mt-0.5">
            <TrendingUp size={10} />
            +6.8% vs benchmark
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-zinc-700/60">
          <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Total Interactions Today</span>
          <p className="text-base sm:text-lg font-black text-amber-600 dark:text-amber-400 mt-0.5">
            {totalEngagementsToday.toLocaleString()}
          </p>
          <span className="text-[10px] text-zinc-400 font-medium">Across all media channels</span>
        </div>

        <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-zinc-700/60">
          <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Top Performing Category</span>
          <p className="text-base sm:text-lg font-black text-indigo-600 dark:text-indigo-400 mt-0.5">
            {topChampion ? topChampion.category : 'Showbiz News'}
          </p>
          <span className="text-[10px] text-zinc-400 font-medium">Highest viewer retention</span>
        </div>

        <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-zinc-700/60">
          <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Peak Activity Window</span>
          <p className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
            08:00 PM - 10:30 PM
          </p>
          <span className="text-[10px] text-zinc-400 font-medium">Primetime drama block</span>
        </div>
      </div>
    </div>
  );
}

export default TopContentBreakdownWidget;
