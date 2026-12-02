import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Heart,
  ThumbsUp,
  Smile,
  Share2,
  Copy,
  Check,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { doc, setDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType, saveLocalItem } from '../utils/firestoreHelper';
import { logActivity } from '../utils/activityLogger';

interface LikeReactShareBarProps {
  item?: any;
  subTab?: string;
  itemTitle?: string;
  className?: string;
  compact?: boolean;
  iconOnly?: boolean;
  extraAction?: React.ReactNode;
  menuPlacement?: 'top' | 'bottom';
}

const getCollectionNameFromTab = (subTab?: string): string => {
  if (!subTab) return 'videos';
  const lower = subTab.toLowerCase();
  if (lower.includes('page')) return 'pages';
  if (lower.includes('event')) return 'events';
  if (lower.includes('short')) return 'shorts';
  if (lower.includes('video')) return 'videos';
  if (lower.includes('news') || lower.includes('showbiz')) return 'showbizNews';
  if (lower.includes('photo')) return 'photos';
  if (lower.includes('poll')) return 'polls';
  if (lower.includes('quiz')) return 'quiz';
  if (lower.includes('product') || lower.includes('shopping')) return 'products';
  return 'videos';
};

export default function LikeReactShareBar({
  item,
  subTab,
  itemTitle,
  className = '',
  compact = false,
  iconOnly = false,
  extraAction,
  menuPlacement = 'top'
}: LikeReactShareBarProps) {
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState<number>(() => {
    if (typeof item?.likesCount === 'number') return item.likesCount;
    if (typeof item?.likes === 'number') return item.likes;
    return 0;
  });
  const [selectedReaction, setSelectedReaction] = useState<string | null>(null);
  const [reactionCounts, setReactionCounts] = useState<Record<string, number>>(() =>
    item?.reactionCounts && typeof item.reactionCounts === 'object' ? item.reactionCounts : {}
  );
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const reactionsList = [
    { emoji: '👍', label: 'Like' },
    { emoji: '❤️', label: 'Love' },
    { emoji: '😂', label: 'Haha' },
    { emoji: '😮', label: 'Wow' },
    { emoji: '😢', label: 'Sad' },
    { emoji: '🔥', label: 'Fire' },
    { emoji: '🎉', label: 'Celebrate' }
  ];

  // Sync state when item or currentUser updates
  useEffect(() => {
    if (!item) return;
    const uid = auth.currentUser?.uid;
    if (uid && item.likedUsers && typeof item.likedUsers === 'object') {
      setIsLiked(Boolean(item.likedUsers[uid]));
    } else {
      setIsLiked(false);
    }
    if (typeof item.likesCount === 'number') {
      setLikesCount(item.likesCount);
    } else if (typeof item.likes === 'number') {
      setLikesCount(item.likes);
    } else {
      setLikesCount(0);
    }
    if (uid && item.reactions && typeof item.reactions === 'object') {
      setSelectedReaction(item.reactions[uid] || null);
    } else {
      setSelectedReaction(null);
    }
    if (item.reactionCounts && typeof item.reactionCounts === 'object') {
      setReactionCounts(item.reactionCounts);
    } else if (item.reactions && typeof item.reactions === 'object') {
      const counts: Record<string, number> = {};
      Object.values(item.reactions).forEach((val: any) => {
        if (typeof val === 'string') counts[val] = (counts[val] || 0) + 1;
      });
      setReactionCounts(counts);
    } else {
      setReactionCounts({});
    }
  }, [item]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowReactionPicker(false);
        setShowShareMenu(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowReactionPicker(false);
        setShowShareMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const totalReactionsCount = useMemo(() => {
    return Object.values(reactionCounts).reduce((sum: number, c) => sum + (Number(c) || 0), 0);
  }, [reactionCounts]);

  const topReactionEmojis = useMemo(() => {
    return Object.entries(reactionCounts)
      .filter(([, count]) => Number(count) > 0)
      .sort((a, b) => Number(b[1]) - Number(a[1]))
      .slice(0, 3)
      .map(([emoji]) => emoji);
  }, [reactionCounts]);

  const getShareUrl = () => {
    if (typeof window === 'undefined') return '';
    const origin = window.location.origin;
    const pathname = window.location.pathname;
    if (item?.id) {
      const col = getCollectionNameFromTab(item.subTab || subTab);
      if (col === 'pages' || col === 'events') {
        const hashKey = col === 'pages' ? 'page' : 'event';
        const slugOrId = item.id || item.username || item.pageUsername || '';
        return `${origin}${pathname}#${hashKey}=${encodeURIComponent(slugOrId)}`;
      }
      const tabParam = encodeURIComponent(item.subTab || subTab || 'Videos');
      const itemParam = encodeURIComponent(item.id);
      return `${origin}${pathname}?tab=${tabParam}&item=${itemParam}`;
    }
    return window.location.href;
  };

  const handleToggleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextIsLiked = !isLiked;
    const nextCount = nextIsLiked ? likesCount + 1 : Math.max(0, likesCount - 1);

    setIsLiked(nextIsLiked);
    setLikesCount(nextCount);

    if (!item?.id) return;

    const uid = auth.currentUser?.uid || 'anonymous';
    const ownerUid = item._ownerUid || item.ownerUid || item.userId || item.ownerId || uid;
    const colName = getCollectionNameFromTab(item.subTab || subTab);
    const path = `users/${ownerUid}/${colName}/${item.id}`;
    const updatedLikedUsers = { ...(item.likedUsers || {}), [uid]: nextIsLiked };

    if (item.isLocalOnly) {
      saveLocalItem(ownerUid, colName, {
        ...item,
        likesCount: nextCount,
        likes: nextCount,
        likedUsers: updatedLikedUsers
      });
    }

    try {
      await setDoc(
        doc(db, 'users', ownerUid, colName, item.id),
        {
          likesCount: nextCount,
          likedUsers: updatedLikedUsers
        },
        { merge: true }
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleSelectReaction = async (e: React.MouseEvent, emoji: string) => {
    e.stopPropagation();
    const nextReaction = selectedReaction === emoji ? null : emoji;

    setSelectedReaction(nextReaction);
    setShowReactionPicker(false);

    const uid = auth.currentUser?.uid || 'anonymous';
    const updatedReactions = { ...(item?.reactions || {}) };
    if (nextReaction) {
      updatedReactions[uid] = nextReaction;
    } else {
      delete updatedReactions[uid];
    }

    const updatedCounts: Record<string, number> = {};
    Object.values(updatedReactions).forEach((eVal: any) => {
      if (typeof eVal === 'string') {
        updatedCounts[eVal] = (updatedCounts[eVal] || 0) + 1;
      }
    });
    setReactionCounts(updatedCounts);

    if (!item?.id) return;

    const ownerUid = item._ownerUid || item.ownerUid || item.userId || item.ownerId || uid;
    const colName = getCollectionNameFromTab(item.subTab || subTab);
    const path = `users/${ownerUid}/${colName}/${item.id}`;

    if (item.isLocalOnly) {
      saveLocalItem(ownerUid, colName, {
        ...item,
        reactions: updatedReactions,
        reactionCounts: updatedCounts
      });
    }

    try {
      await setDoc(
        doc(db, 'users', ownerUid, colName, item.id),
        {
          reactions: updatedReactions,
          reactionCounts: updatedCounts
        },
        { merge: true }
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleCopyLink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = getShareUrl();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = url;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2000);
    } catch {
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2000);
    }
  };

  const handleSocialShare = (e: React.MouseEvent, platform: 'facebook' | 'twitter' | 'whatsapp') => {
    e.stopPropagation();
    const rawUrl = getShareUrl();
    const url = encodeURIComponent(rawUrl);
    const text = encodeURIComponent(itemTitle || item?.title || 'Check out this post!');
    let shareUrl = '';

    if (platform === 'facebook') {
      shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
    } else if (platform === 'twitter') {
      shareUrl = `https://twitter.com/intent/tweet?url=${url}&text=${text}`;
    } else if (platform === 'whatsapp') {
      shareUrl = `https://api.whatsapp.com/send?text=${text}%20${url}`;
    }

    if (shareUrl) {
      window.open(shareUrl, '_blank', 'noopener,noreferrer');
    }

    if (item?.id) {
      const uid = auth.currentUser?.uid || 'anonymous';
      const resolvedTab = String(item.subTab || subTab || '').toLowerCase();
      const activityCategory = resolvedTab.includes('page')
        ? 'Pages'
        : resolvedTab.includes('event')
        ? 'Events'
        : resolvedTab.includes('news') || resolvedTab.includes('showbiz')
        ? 'News'
        : resolvedTab.includes('short')
        ? 'Shorts'
        : resolvedTab.includes('photo')
        ? 'Photos'
        : resolvedTab.includes('poll')
        ? 'Polls'
        : resolvedTab.includes('quiz')
        ? 'Quizzes'
        : resolvedTab.includes('product')
        ? 'Products'
        : 'Videos';
      logActivity({
        action: 'SHARE',
        category: activityCategory,
        title: `Shared "${itemTitle || item?.title || 'Item'}" on ${platform}`,
        details: `Shared via ${platform}`,
        section: item.section,
        userId: uid,
        status: 'info'
      }).catch(() => {});
    }

    setShowShareMenu(false);
  };

  const handleNativeShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = getShareUrl();
    if (navigator.share) {
      navigator
        .share({
          title: itemTitle || item?.title || 'Share',
          url
        })
        .catch(() => {});
      setShowShareMenu(false);
    } else {
      handleCopyLink(e);
    }
  };

  if (iconOnly) {
    return (
      <div
        ref={containerRef}
        className={`relative py-2.5 border-y border-[#E5E7EB] dark:border-[#1E293B] flex items-center justify-between gap-3 flex-wrap ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Four Transparent Icon-Only Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2 relative">
          {/* 1. Like (Thumbs-up Icon Only) */}
          <button
            type="button"
            onClick={handleToggleLike}
            title="Like"
            aria-label={isLiked ? `Unlike (${likesCount})` : `Like (${likesCount})`}
            aria-pressed={isLiked}
            className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
              isLiked
                ? 'bg-[#EFF6FF] dark:bg-[#2563EB]/15 text-[#2563EB] dark:text-[#60A5FA]'
                : 'bg-transparent text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            <ThumbsUp
              size={19}
              className={`transition-transform duration-150 ${
                isLiked ? 'fill-[#2563EB]/25 dark:fill-[#60A5FA]/25 scale-110' : ''
              }`}
            />
          </button>

          {/* 2. React (Smile Icon Only + Animated Picker) */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowReactionPicker((prev) => !prev);
                setShowShareMenu(false);
              }}
              title="React"
              aria-label="React"
              aria-expanded={showReactionPicker}
              aria-pressed={Boolean(selectedReaction)}
              className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                selectedReaction
                  ? 'bg-[#EFF6FF] dark:bg-[#2563EB]/15 text-[#2563EB] dark:text-[#60A5FA]'
                  : 'bg-transparent text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
              }`}
            >
              {selectedReaction ? (
                <span className="text-lg leading-none select-none">{selectedReaction}</span>
              ) : (
                <Smile size={19} />
              )}
            </button>

            <AnimatePresence>
              {showReactionPicker && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 6 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  role="menu"
                  aria-label="Choose a reaction"
                  className={`absolute left-0 ${
                    menuPlacement === 'bottom' ? 'top-full mt-2.5' : 'bottom-full mb-2.5'
                  } p-1.5 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-2xl shadow-2xl flex items-center gap-1 z-40`}
                >
                  {reactionsList.map((r) => (
                    <button
                      key={r.label}
                      type="button"
                      onClick={(e) => handleSelectReaction(e, r.emoji)}
                      className={`w-9 h-9 text-lg flex items-center justify-center rounded-xl transition-transform duration-150 hover:scale-125 hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                        selectedReaction === r.emoji
                          ? 'bg-[#EFF6FF] dark:bg-[#2563EB]/25 ring-2 ring-[#3B82F6]'
                          : ''
                      }`}
                      title={r.label}
                      aria-label={r.label}
                    >
                      {r.emoji}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 3. Share (Share Icon Only + Animated Menu) */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowShareMenu((prev) => !prev);
                setShowReactionPicker(false);
              }}
              title="Share"
              aria-label="Share"
              aria-expanded={showShareMenu}
              className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                showShareMenu
                  ? 'bg-[#EFF6FF] dark:bg-[#2563EB]/15 text-[#2563EB] dark:text-[#60A5FA]'
                  : 'bg-transparent text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
              }`}
            >
              <Share2 size={19} />
            </button>

            <AnimatePresence>
              {showShareMenu && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 6 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  role="menu"
                  aria-label="Share options"
                  className={`absolute left-0 sm:left-auto sm:right-0 ${
                    menuPlacement === 'bottom' ? 'top-full mt-2.5' : 'bottom-full mb-2.5'
                  } w-52 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-2xl shadow-2xl p-1.5 z-40 space-y-0.5`}
                >
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="w-full px-3 py-2 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] rounded-xl flex items-center gap-2.5 cursor-pointer transition-colors text-left"
                  >
                    {copiedToast ? (
                      <>
                        <Check size={14} className="text-emerald-500 shrink-0" />
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          Link Copied!
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} className="text-[#6B7280] dark:text-[#9CA3AF] shrink-0" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleSocialShare(e, 'facebook')}
                    className="w-full px-3 py-2 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] rounded-xl flex items-center gap-2.5 cursor-pointer transition-colors text-left"
                  >
                    <ExternalLink size={14} className="text-[#3B82F6] shrink-0" />
                    <span>Facebook</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleSocialShare(e, 'twitter')}
                    className="w-full px-3 py-2 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] rounded-xl flex items-center gap-2.5 cursor-pointer transition-colors text-left"
                  >
                    <ExternalLink size={14} className="text-sky-500 shrink-0" />
                    <span>Twitter / X</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleSocialShare(e, 'whatsapp')}
                    className="w-full px-3 py-2 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] rounded-xl flex items-center gap-2.5 cursor-pointer transition-colors text-left"
                  >
                    <ExternalLink size={14} className="text-emerald-500 shrink-0" />
                    <span>WhatsApp</span>
                  </button>
                  {typeof navigator !== 'undefined' && 'share' in navigator && (
                    <button
                      type="button"
                      onClick={handleNativeShare}
                      className="w-full px-3 py-2 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] rounded-xl flex items-center gap-2.5 cursor-pointer transition-colors text-left border-t border-[#E5E7EB] dark:border-[#1E293B] mt-1 pt-2"
                    >
                      <Share2 size={14} className="text-[#6B7280] dark:text-[#9CA3AF] shrink-0" />
                      <span>System Share</span>
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 4. More Options Icon Button (Passed from VideoWatchView) */}
          {extraAction}
        </div>

        {/* Quiet Numeric-Only Counters (Zero Text Labels) */}
        {(likesCount > 0 || totalReactionsCount > 0) && (
          <div className="flex items-center gap-2.5 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            {likesCount > 0 && (
              <span className="inline-flex items-center gap-1" title={`${likesCount} likes`}>
                <ThumbsUp size={12} className="opacity-80" />
                <span>{likesCount.toLocaleString()}</span>
              </span>
            )}
            {totalReactionsCount > 0 && (
              <span className="inline-flex items-center gap-1" title={`${totalReactionsCount} reactions`}>
                {topReactionEmojis.map((em) => (
                  <span key={em} aria-hidden="true">
                    {em}
                  </span>
                ))}
                <span>{totalReactionsCount.toLocaleString()}</span>
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative pt-2.5 pb-2 border-y border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2 flex-wrap ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Left Group: Like & React Buttons */}
      <div className="flex items-center gap-1.5 flex-wrap relative">
        <button
          type="button"
          onClick={handleToggleLike}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 min-h-[36px] ${
            isLiked
              ? 'bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-300 shadow-2xs'
              : 'bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 border border-zinc-200/80 dark:border-zinc-700 text-zinc-700 dark:text-white'
          }`}
          title={isLiked ? 'Unlike' : 'Like'}
        >
          <Heart
            size={compact ? 14 : 15}
            className={`transition-transform duration-200 ${
              isLiked ? 'fill-rose-500 text-rose-500 scale-110' : 'text-zinc-500 dark:text-zinc-300'
            }`}
          />
          <span>{isLiked ? 'Liked' : 'Like'}</span>
          <span
            className={`text-[10px] sm:text-[11px] px-1.5 py-0.5 rounded-full font-extrabold tabular-nums ${
              isLiked
                ? 'bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-200'
                : 'bg-zinc-200/70 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-200'
            }`}
          >
            {likesCount}
          </span>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowReactionPicker((prev) => !prev);
              setShowShareMenu(false);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 min-h-[36px] ${
              selectedReaction
                ? 'bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-200 shadow-2xs'
                : 'bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 border border-zinc-200/80 dark:border-zinc-700 text-zinc-700 dark:text-white'
            }`}
            title="React with emoji"
          >
            {selectedReaction ? (
              <span className="text-base leading-none">{selectedReaction}</span>
            ) : (
              <Smile size={compact ? 14 : 15} className="text-zinc-500 dark:text-zinc-300" />
            )}
            <span>{selectedReaction ? 'Reacted' : 'React'}</span>
          </button>

          {showReactionPicker && (
            <div className="absolute left-0 bottom-full mb-2 p-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl flex items-center gap-1 z-40 animate-in fade-in zoom-in-95 duration-100">
              {reactionsList.map((r) => (
                <button
                  key={r.label}
                  type="button"
                  onClick={(e) => handleSelectReaction(e, r.emoji)}
                  className={`p-1.5 text-lg hover:scale-125 transition-transform rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer ${
                    selectedReaction === r.emoji ? 'bg-amber-100/80 dark:bg-amber-950/60 ring-2 ring-amber-400' : ''
                  }`}
                  title={r.label}
                >
                  {r.emoji}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Group: Share Button & Menu Popover */}
      <div className="relative">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setShowShareMenu((prev) => !prev);
            setShowReactionPicker(false);
          }}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-900 transition-all cursor-pointer flex items-center gap-1.5 min-h-[36px] shadow-2xs active:scale-98"
          title="Share item"
        >
          <Share2 size={14} />
          <span>Share</span>
        </button>

        {showShareMenu && (
          <div className="absolute right-0 top-full sm:bottom-full sm:top-auto mt-1.5 sm:mb-2 w-52 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl p-1.5 z-40 animate-in fade-in zoom-in-95 duration-100 space-y-0.5">
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-white hover:text-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl flex items-center gap-2 cursor-pointer transition-colors text-left"
            >
              {copiedToast ? (
                <>
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={14} className="text-zinc-500 dark:text-zinc-400 shrink-0" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={(e) => handleSocialShare(e, 'facebook')}
              className="w-full px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-white hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl flex items-center gap-2 cursor-pointer transition-colors text-left"
            >
              <ExternalLink size={14} className="text-blue-500 shrink-0" />
              <span>Facebook</span>
            </button>
            <button
              type="button"
              onClick={(e) => handleSocialShare(e, 'twitter')}
              className="w-full px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-white hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 rounded-xl flex items-center gap-2 cursor-pointer transition-colors text-left"
            >
              <ExternalLink size={14} className="text-sky-500 shrink-0" />
              <span>Twitter / X</span>
            </button>
            <button
              type="button"
              onClick={(e) => handleSocialShare(e, 'whatsapp')}
              className="w-full px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-white hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-xl flex items-center gap-2 cursor-pointer transition-colors text-left"
            >
              <ExternalLink size={14} className="text-emerald-500 shrink-0" />
              <span>WhatsApp</span>
            </button>
            {typeof navigator !== 'undefined' && 'share' in navigator && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full px-3 py-2 text-xs font-semibold text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl flex items-center gap-2 cursor-pointer transition-colors text-left border-t border-zinc-100 dark:border-zinc-800 mt-1"
              >
                <Share2 size={14} className="text-zinc-700 dark:text-zinc-300 shrink-0" />
                <span>More Share Options</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
