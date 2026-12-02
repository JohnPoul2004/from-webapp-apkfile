import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Play,
  Heart,
  Share2,
  Trash2,
  Pencil,
  Eye,
  Calendar,
  ShoppingCart,
  Award,
  Clock,
  MoreVertical,
  Copy,
  Check,
  CheckSquare,
  Users,
  AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SubTab, DashboardSection } from '../types';
import { HighlightText } from './HighlightText';
import { getVideoThumbnail } from '../utils/videoHelper';
import { getFormattedCreationDate } from '../utils/dateHelper';
import { getCategoryThumbnailSvg } from './TopContentBreakdownWidget';
import { getUserCollaborationRole } from '../utils/collaborationHelper';
export { ItemCardSkeleton, ItemCardSkeletonGrid } from './ItemCardSkeleton';

export interface ItemCardProps {
  item: any;
  activeTab?: SubTab;
  activeSubTab?: SubTab;
  activeSection?: DashboardSection;
  currentUser?: any;
  searchQuery?: string;
  searchTerm?: string;
  selectedTagFilter?: string | null;
  activeMenuId?: string | null;
  setActiveMenuId?: (id: string | null) => void;
  onDelete?: (item: any) => void;
  onEdit?: (item: any) => void;
  onLike?: (itemId: string, currentLikes: number) => void;
  onSelect?: (item: any) => void;
  onSelectTag?: (tag: string) => void;
  onAddToCart?: (item: any) => void;
  onNotice?: (message: string) => void;
  getDeleteLabel?: (tab: SubTab) => string;
  isSelectionMode?: boolean;
  selectable?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (item: any, e: React.MouseEvent) => void;
  viewMode?: 'card' | 'grid' | 'list';
}

export default function ItemCard({
  item,
  activeTab,
  activeSubTab,
  currentUser,
  searchQuery = '',
  searchTerm = '',
  selectedTagFilter = null,
  activeMenuId,
  setActiveMenuId,
  onDelete,
  onEdit,
  onLike,
  onSelect,
  onSelectTag,
  onAddToCart,
  onNotice,
  isSelectionMode = false,
  selectable = false,
  isSelected = false,
  onToggleSelect,
  viewMode = 'card'
}: ItemCardProps) {
  const currentTab = activeSubTab || activeTab || 'Videos';
  const query = searchQuery || searchTerm;
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(item?.likes || 0);
  const [isHovered, setIsHovered] = useState(false);
  const [localMenuOpen, setLocalMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sharedFeedback, setSharedFeedback] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const moreBtnRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; openUp: boolean } | null>(null);

  const isMenuOpen =
    activeMenuId !== undefined && activeMenuId !== null
      ? activeMenuId === item?.id
      : localMenuOpen;

  const updateMenuPosition = useCallback(() => {
    if (!moreBtnRef.current || typeof window === 'undefined') return;
    const rect = moreBtnRef.current.getBoundingClientRect();
    const menuWidth = 208;
    const estimatedHeight = 250;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;

    const openUp = rect.bottom + estimatedHeight > viewportH - 12 && rect.top > estimatedHeight;
    const top = openUp ? Math.max(12, rect.top - 8) : Math.min(viewportH - 12, rect.bottom + 8);
    const idealLeft = rect.right - menuWidth;
    const left = Math.max(12, Math.min(idealLeft, viewportW - menuWidth - 12));

    setMenuPos({ top, left, openUp });
  }, []);

  const toggleMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isMenuOpen) {
      updateMenuPosition();
    }
    if (setActiveMenuId) {
      setActiveMenuId(isMenuOpen ? null : item?.id || null);
    } else {
      setLocalMenuOpen((prev) => !prev);
    }
  };

  const closeMenu = useCallback(() => {
    if (setActiveMenuId) {
      setActiveMenuId(null);
    }
    setLocalMenuOpen(false);
  }, [setActiveMenuId]);

  useEffect(() => {
    if (!isMenuOpen) return;
    updateMenuPosition();

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const inMenu = menuRef.current?.contains(target);
      const inBtn = moreBtnRef.current?.contains(target);
      if (!inMenu && !inBtn) {
        closeMenu();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMenu();
        moreBtnRef.current?.focus();
      }
    };

    const handleViewportChange = () => {
      updateMenuPosition();
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [isMenuOpen, closeMenu, updateMenuPosition]);

  useEffect(() => {
    if (!showDeleteConfirm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowDeleteConfirm(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showDeleteConfirm]);

  const getShareUrl = () => {
    const directUrl = item?.url || item?.videoUrl || item?.mediaLink;
    if (directUrl && typeof directUrl === 'string' && directUrl.trim().length > 0) {
      return directUrl.trim();
    }
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (item?.id) url.searchParams.set('item', String(item.id));
      return url.toString();
    }
    return '';
  };

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    const copyText = getShareUrl();
    navigator.clipboard?.writeText(copyText).then(() => {
      setCopied(true);
      onNotice?.('Link copied to clipboard.');
      setTimeout(() => {
        setCopied(false);
        closeMenu();
      }, 650);
    });
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareUrl = getShareUrl();
    const shareTitle = item?.title || 'Shared Content';
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: item?.description || shareTitle,
          url: shareUrl
        });
        closeMenu();
        return;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        closeMenu();
        return;
      }
    }

    try {
      await navigator.clipboard?.writeText(`${shareTitle} — ${shareUrl}`);
      setSharedFeedback(true);
      onNotice?.(`Share link for "${shareTitle}" copied to clipboard.`);
      setTimeout(() => {
        setSharedFeedback(false);
        closeMenu();
      }, 750);
    } catch {
      closeMenu();
    }
  };

  const imgRef = useRef<HTMLImageElement | null>(null);

  const resolvedThumbnail = useMemo(() => {
    if (item?.coverPhoto && typeof item.coverPhoto === 'string' && item.coverPhoto.trim().length > 0) {
      return item.coverPhoto.trim();
    }
    if (item?.photo && typeof item.photo === 'string' && item.photo.trim().length > 0) {
      return item.photo.trim();
    }
    if (item?.photoUrl && typeof item.photoUrl === 'string' && item.photoUrl.trim().length > 0) {
      return item.photoUrl.trim();
    }
    if (item?.thumbnail && typeof item.thumbnail === 'string' && item.thumbnail.trim().length > 0) {
      return item.thumbnail.trim();
    }
    if (item?.thumbnailUrl && typeof item.thumbnailUrl === 'string' && item.thumbnailUrl.trim().length > 0) {
      return item.thumbnailUrl.trim();
    }
    if (item?.mediaUrl && typeof item.mediaUrl === 'string' && item.mediaUrl.trim().length > 0) {
      return item.mediaUrl.trim();
    }
    if (item?.image && typeof item.image === 'string' && item.image.trim().length > 0) {
      return item.image.trim();
    }
    if (item?.imageUrl && typeof item.imageUrl === 'string' && item.imageUrl.trim().length > 0) {
      return item.imageUrl.trim();
    }
    if (Array.isArray(item?.photos) && item.photos.length > 0 && typeof item.photos[0] === 'string' && item.photos[0].trim().length > 0) {
      return item.photos[0].trim();
    }
    if (Array.isArray(item?.otherPhoto) && item.otherPhoto.length > 0) {
      const p0 = item.otherPhoto[0];
      const u = typeof p0 === 'string' ? p0 : p0?.photo || p0?.url || p0?.imageUrl;
      if (u && typeof u === 'string' && u.trim().length > 0) return u.trim();
    }
    if (Array.isArray(item?.mediaUrls) && item.mediaUrls.length > 0 && typeof item.mediaUrls[0] === 'string') {
      return item.mediaUrls[0].trim();
    }
    if (Array.isArray(item?.images) && item.images.length > 0 && typeof item.images[0] === 'string') {
      return item.images[0].trim();
    }
    if (item?.poll?.coverPhoto && typeof item.poll.coverPhoto === 'string' && item.poll.coverPhoto.trim().length > 0) {
      return item.poll.coverPhoto.trim();
    }
    if (item?.quiz?.coverPhoto && typeof item.quiz.coverPhoto === 'string' && item.quiz.coverPhoto.trim().length > 0) {
      return item.quiz.coverPhoto.trim();
    }

    const vidUrl = item?.videoUrl || item?.url || item?.mediaLink || item?.embedUrl;
    const detected = getVideoThumbnail(vidUrl, item?.coverPhoto);
    if (detected) return detected;

    return getCategoryThumbnailSvg(currentTab, item?.title || currentTab, item?.id || '');
  }, [item, currentTab]);

  const [imgSrc, setImgSrc] = useState<string>(resolvedThumbnail);
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (resolvedThumbnail.startsWith('data:image/') || resolvedThumbnail.startsWith('blob:')) return true;
    return false;
  });

  useEffect(() => {
    setImgSrc(resolvedThumbnail);
    setImgError(false);
    if (resolvedThumbnail.startsWith('data:image/') || resolvedThumbnail.startsWith('blob:')) {
      setImgLoaded(true);
    } else {
      const img = new Image();
      img.src = resolvedThumbnail;
      if (img.complete && img.naturalWidth > 0) {
        setImgLoaded(true);
      } else {
        setImgLoaded(false);
      }
    }
  }, [resolvedThumbnail]);

  const handleImageRef = useCallback((node: HTMLImageElement | null) => {
    imgRef.current = node;
    if (node && node.complete && node.naturalWidth > 0) {
      setImgLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (imgLoaded) return;
    const timer = setTimeout(() => {
      setImgLoaded(true);
    }, 600);
    return () => clearTimeout(timer);
  }, [imgLoaded, imgSrc]);

  const collabRole = getUserCollaborationRole(item, currentUser?.email, currentUser?.uid) || 'Owner';
  const canEdit = !currentUser || collabRole === 'Owner' || collabRole === 'Editor';
  const canDelete = !currentUser || collabRole === 'Owner';
  const collabCount = Array.isArray(item?.collaborators) ? item.collaborators.length : 0;

  const isVideoContent =
    currentTab === 'Videos' ||
    currentTab === 'Shorts' ||
    Boolean(item?.videoUrl && typeof item.videoUrl === 'string' && item.videoUrl.trim().length > 0);

  const videoDuration =
    typeof item?.duration === 'string' && item.duration.trim().length > 0
      ? item.duration.trim()
      : null;

  const contentTypeLabel =
    currentTab === 'Quizzes'
      ? 'Quiz'
      : currentTab === 'Videos'
      ? 'Video'
      : currentTab === 'Shorts'
      ? 'Short'
      : currentTab === 'Photos'
      ? 'Photo'
      : currentTab === 'Polls'
      ? 'Poll'
      : currentTab === 'Products'
      ? 'Product'
      : currentTab;

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newCount = isLiked ? likeCount - 1 : likeCount + 1;
    setIsLiked(!isLiked);
    setLikeCount(Math.max(0, newCount));
    if (onLike && item?.id) {
      onLike(item.id, item.likes || 0);
    }
  };

  const creationDateInfo = useMemo(() => {
    const rawCreationDate =
      item?.publishedAt ?? item?.createdAt ?? item?.created_at ?? item?.updatedAt;
    if (!rawCreationDate) return null;
    return getFormattedCreationDate(rawCreationDate);
  }, [item?.publishedAt, item?.createdAt, item?.created_at, item?.updatedAt]);

  const getTabBadgeColor = () => {
    switch (currentTab) {
      case 'Videos':
        return 'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30';
      case 'Showbiz News':
        return 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
      case 'Photos':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
      case 'Polls':
        return 'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30';
      case 'Quizzes':
        return 'bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30';
      case 'Shorts':
        return 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';
      case 'Products':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-[#111827] dark:text-[#F9FAFB] dark:border-[#374151]';
    }
  };

  const renderMoreOptionsMenu = () => {
    if (!isMenuOpen || !menuPos || typeof document === 'undefined') return null;

    return createPortal(
      <AnimatePresence>
        <motion.div
          ref={menuRef}
          initial={{ opacity: 0, scale: 0.95, y: menuPos.openUp ? 4 : -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: menuPos.openUp ? 4 : -4 }}
          transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
          style={{
            position: 'fixed',
            top: menuPos.top,
            left: menuPos.left,
            transform: menuPos.openUp ? 'translateY(-100%)' : undefined,
            zIndex: 90
          }}
          onClick={(e) => e.stopPropagation()}
          className="w-52 rounded-xl bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] p-1.5 shadow-2xl text-xs flex flex-col gap-0.5"
          role="menu"
          aria-label="More options"
        >
          <button
            type="button"
            role="menuitem"
            onClick={(e) => {
              e.stopPropagation();
              closeMenu();
              onSelect?.(item);
            }}
            className="w-full px-2.5 py-2 rounded-lg text-left text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#273449] flex items-center gap-2.5 font-medium transition-colors cursor-pointer"
          >
            <Eye size={14} className="text-[#6B7280] dark:text-[#9CA3AF] shrink-0" />
            <span>View Details</span>
          </button>

          {canEdit && onEdit && (
            <button
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                closeMenu();
                onEdit(item);
              }}
              className="w-full px-2.5 py-2 rounded-lg text-left text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#273449] flex items-center gap-2.5 font-medium transition-colors cursor-pointer"
            >
              <Pencil size={14} className="text-[#3B82F6] shrink-0" />
              <span>Edit</span>
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={handleCopyLink}
            className="w-full px-2.5 py-2 rounded-lg text-left text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#273449] flex items-center gap-2.5 font-medium transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check size={14} className="text-emerald-500 shrink-0" />
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Link Copied!</span>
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
            role="menuitem"
            onClick={handleShare}
            className="w-full px-2.5 py-2 rounded-lg text-left text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#273449] flex items-center gap-2.5 font-medium transition-colors cursor-pointer"
          >
            {sharedFeedback ? (
              <>
                <Check size={14} className="text-emerald-500 shrink-0" />
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Ready to Share!</span>
              </>
            ) : (
              <>
                <Share2 size={14} className="text-[#6B7280] dark:text-[#9CA3AF] shrink-0" />
                <span>Share</span>
              </>
            )}
          </button>

          {selectable && onToggleSelect && (
            <button
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                closeMenu();
                onToggleSelect(item, e);
              }}
              className="w-full px-2.5 py-2 rounded-lg text-left text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#273449] flex items-center gap-2.5 font-medium transition-colors cursor-pointer"
            >
              <CheckSquare size={14} className="text-[#3B82F6] shrink-0" />
              <span>{isSelected ? 'Deselect Item' : 'Select for Bulk Edit'}</span>
            </button>
          )}

          {currentTab === 'Products' && onAddToCart && (
            <button
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                closeMenu();
                onAddToCart(item);
              }}
              className="w-full px-2.5 py-2 rounded-lg text-left text-indigo-600 dark:text-indigo-300 hover:bg-[#F3F4F6] dark:hover:bg-[#273449] flex items-center gap-2.5 font-medium transition-colors cursor-pointer"
            >
              <ShoppingCart size={14} className="shrink-0" />
              <span>Add to Cart</span>
            </button>
          )}

          {canDelete && onDelete && (
            <>
              <div className="my-1 border-t border-[#E5E7EB] dark:border-[#374151]" role="separator" />
              <button
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  closeMenu();
                  setShowDeleteConfirm(true);
                }}
                className="w-full px-2.5 py-2 rounded-lg text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center gap-2.5 font-medium transition-colors cursor-pointer"
              >
                <Trash2 size={14} className="shrink-0" />
                <span>Delete</span>
              </button>
            </>
          )}
        </motion.div>
      </AnimatePresence>,
      document.body
    );
  };

  const renderDeleteConfirmDialog = () => {
    if (!showDeleteConfirm || typeof document === 'undefined') return null;

    return createPortal(
      <div
        className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        onClick={(e) => {
          e.stopPropagation();
          setShowDeleteConfirm(false);
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`delete-dialog-title-${item?.id}`}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] p-5 shadow-2xl space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <AlertTriangle size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <h4
                id={`delete-dialog-title-${item?.id}`}
                className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]"
              >
                Delete {contentTypeLabel}?
              </h4>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1 leading-relaxed">
                Are you sure you want to delete{' '}
                <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                  &ldquo;{item?.title || 'Untitled Content'}&rdquo;
                </span>
                ? It will be moved to Trash where it can be restored within 100 days.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowDeleteConfirm(false);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#F3F4F6] hover:bg-[#E5E7EB] dark:bg-[#111827] dark:hover:bg-[#273449] text-[#111827] dark:text-[#F9FAFB] border border-[#E5E7EB] dark:border-[#374151] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowDeleteConfirm(false);
                onDelete?.(item);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors cursor-pointer"
            >
              Delete
            </button>
          </div>
        </motion.div>
      </div>,
      document.body
    );
  };

  // List View Mode (preserved cleanly with light/dark theme support & portal menu)
  if (viewMode === 'list') {
    return (
      <>
        <motion.div
          layout
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.25 }}
          whileHover={{ y: -2 }}
          onHoverStart={() => setIsHovered(true)}
          onHoverEnd={() => setIsHovered(false)}
          onClick={(e) => {
            if (isSelectionMode && onToggleSelect) {
              onToggleSelect(item, e);
            } else if (onSelect) {
              onSelect(item);
            }
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (isSelectionMode && onToggleSelect) {
                onToggleSelect(item, e as any);
              } else if (onSelect) {
                onSelect(item);
              }
            }
          }}
          aria-label={
            isSelectionMode
              ? isSelected
                ? `Selected item ${item?.title || contentTypeLabel}`
                : `Unselected item ${item?.title || contentTypeLabel}`
              : `Open ${item?.title || contentTypeLabel}`
          }
          className={`group relative bg-white dark:bg-[#1F2937] border rounded-2xl p-2.5 sm:p-3.5 shadow-sm hover:shadow-lg transition-all duration-200 flex flex-row items-center justify-between gap-2.5 sm:gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
            isSelected
              ? 'border-[#2563EB] ring-2 ring-[#3B82F6] shadow-lg'
              : 'border-[#E5E7EB] dark:border-[#374151] hover:border-[#3B82F6]/50'
          }`}
        >
          {/* Left: Thumbnail */}
          <div className="relative w-28 sm:w-44 md:w-52 aspect-video overflow-hidden rounded-xl bg-[#0F172A] shrink-0">
            <img
              src={imgSrc}
              alt={item?.title || `${contentTypeLabel} thumbnail`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
              onError={() => {
                if (!imgError) {
                  setImgError(true);
                  setImgSrc(getCategoryThumbnailSvg(currentTab, item?.title || currentTab, item?.id || ''));
                }
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/70 via-transparent to-transparent pointer-events-none" />

            {selectable && onToggleSelect && (
              <div className="absolute top-1.5 left-1.5 z-20">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSelect(item, e);
                  }}
                  className={`w-7 h-7 sm:w-6 sm:h-6 rounded-md flex items-center justify-center transition-all cursor-pointer shadow-md ${
                    isSelected
                      ? 'bg-[#2563EB] text-white border-2 border-white'
                      : `bg-black/65 hover:bg-black/90 text-transparent border border-white/70 ${
                          isSelectionMode ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`
                  }`}
                  aria-label={isSelected ? 'Deselect item' : 'Select item'}
                >
                  <Check size={12} className={isSelected ? 'stroke-[3] text-white' : 'opacity-0'} />
                </button>
              </div>
            )}

            {isVideoContent && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-8 h-8 rounded-full bg-[#111827]/75 border border-white/25 text-white flex items-center justify-center backdrop-blur-xs pl-0.5">
                  <Play size={14} className="fill-current" />
                </div>
              </div>
            )}

            {isVideoContent && videoDuration && (
              <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-[#111827]/85 text-white text-[10px] font-semibold tabular-nums">
                {videoDuration}
              </span>
            )}
          </div>

          {/* Center: Metadata, Title, Date/Time */}
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${getTabBadgeColor()}`}>
                {contentTypeLabel}
              </span>
              {collabRole !== 'Owner' && (
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold border bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30 flex items-center gap-1">
                  <Users size={10} />
                  <span>{collabRole}</span>
                </span>
              )}
              {currentTab === 'Products' && (item?.price || item?.pricing) && (
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold text-[11px] border border-emerald-500/30">
                  ₱{Number(item.price || item.pricing).toLocaleString()}
                </span>
              )}
            </div>

            <h3 className="font-semibold text-sm sm:text-[15px] text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors line-clamp-2 leading-snug">
              <HighlightText text={item?.title || 'Untitled Content'} query={query} />
            </h3>

            {creationDateInfo && (
              <div
                className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF] font-medium"
                title={creationDateInfo.exactTooltip}
              >
                <Calendar size={12} className="shrink-0" />
                <span className="truncate">{creationDateInfo.dateTimeText}</span>
              </div>
            )}
          </div>

          {/* Right: Stats & More Options */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span
              className="hidden sm:flex items-center gap-1 text-[#6B7280] dark:text-[#9CA3AF] text-xs tabular-nums"
              title={`${(item?.views || 0).toLocaleString()} views`}
            >
              <Eye size={13} />
              <span>{(item?.views || 0).toLocaleString()}</span>
            </span>
            <button
              type="button"
              onClick={handleLikeClick}
              className={`hidden sm:flex items-center gap-1 text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                isLiked ? 'text-rose-500' : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-rose-500'
              }`}
              title={`${likeCount} likes`}
            >
              <Heart size={13} className={isLiked ? 'fill-current text-rose-500' : ''} />
              <span>{likeCount}</span>
            </button>

            <button
              ref={moreBtnRef}
              type="button"
              onClick={toggleMenu}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                isMenuOpen
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F3F4F6] dark:hover:bg-[#273449] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
              }`}
              title="More options"
              aria-label="More options"
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
            >
              <MoreVertical size={16} />
            </button>
          </div>
        </motion.div>

        {renderMoreOptionsMenu()}
        {renderDeleteConfirmDialog()}
      </>
    );
  }

  // Modern Card View & Grid View
  const isCompactGrid = viewMode === 'grid';

  return (
    <>
      <motion.article
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onHoverStart={() => setIsHovered(true)}
        onHoverEnd={() => setIsHovered(false)}
        className={`group relative h-full min-w-0 w-full overflow-hidden bg-white dark:bg-[#1F2937] border rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-200 flex flex-col ${
          isMenuOpen ? 'z-30' : 'z-0'
        } ${
          isSelected
            ? 'border-[#2563EB] ring-2 ring-[#3B82F6] shadow-lg'
            : 'border-[#E5E7EB] dark:border-[#374151] hover:border-[#3B82F6]/60 dark:hover:border-[#3B82F6]/60'
        }`}
      >
        {/* Upper-Right Corner More Options Button (⋮) — Independently clickable */}
        <div className="absolute top-2.5 right-2.5 z-20">
          <button
            ref={moreBtnRef}
            type="button"
            onClick={toggleMenu}
            className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-sm border transition-all cursor-pointer shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
              isMenuOpen
                ? 'bg-[#2563EB] text-white border-[#3B82F6]'
                : 'bg-[#111827]/75 hover:bg-[#111827]/95 text-[#F9FAFB] border-white/15'
            }`}
            title="More options"
            aria-label={`More options for ${item?.title || contentTypeLabel}`}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
          >
            <MoreVertical size={15} />
          </button>
        </div>

        {/* Clickable 16:9 Thumbnail Area */}
        <div
          role="button"
          tabIndex={0}
          onClick={(e) => {
            if (isSelectionMode && onToggleSelect) {
              onToggleSelect(item, e);
            } else {
              onSelect?.(item);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (isSelectionMode && onToggleSelect) {
                onToggleSelect(item, e as any);
              } else {
                onSelect?.(item);
              }
            }
          }}
          aria-label={`Open ${item?.title || contentTypeLabel}`}
          className="relative aspect-video w-full shrink-0 overflow-hidden rounded-t-2xl bg-[#0F172A] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        >
          {!imgLoaded && (
            <div className="absolute inset-0 bg-[#111827] overflow-hidden z-0 pointer-events-none">
              <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/[0.06] to-transparent z-10" />
            </div>
          )}

          <img
            ref={handleImageRef}
            src={imgSrc}
            alt={item?.title || `${contentTypeLabel} thumbnail`}
            referrerPolicy="no-referrer"
            decoding="async"
            onLoad={() => setImgLoaded(true)}
            className={`w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105 ${
              imgLoaded ? 'opacity-100' : 'opacity-85'
            }`}
            onError={() => {
              setImgLoaded(true);
              if (!imgError) {
                setImgError(true);
                setImgSrc(getCategoryThumbnailSvg(currentTab, item?.title || currentTab, item?.id || ''));
              }
            }}
          />

          {/* Subtle top/bottom gradient for badge contrast */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/75 via-transparent to-[#0F172A]/35 pointer-events-none" />

          {/* Top-Left: Bulk Selection Checkbox */}
          {selectable && onToggleSelect && (
            <div className="absolute top-2.5 left-2.5 z-10 flex items-center pointer-events-none">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSelect(item, e);
                }}
                title={isSelected ? 'Deselect this item' : 'Select for bulk edit'}
                aria-label={isSelected ? 'Deselect this item' : 'Select for bulk edit'}
                className={`pointer-events-auto shrink-0 w-7 h-7 sm:w-6 sm:h-6 rounded-md flex items-center justify-center transition-all cursor-pointer shadow-md ${
                  isSelected
                    ? 'bg-[#2563EB] text-white border-2 border-white'
                    : `bg-black/65 hover:bg-black/90 text-transparent border border-white/75 ${
                        isSelectionMode ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`
                }`}
              >
                <Check size={12} className={isSelected ? 'stroke-[3] text-white' : 'opacity-0'} />
              </button>
            </div>
          )}

          {/* Center Play Button Overlay for Video Content */}
          {isVideoContent && (
            <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
              <div
                className={`w-11 h-11 rounded-full flex items-center justify-center shadow-xl backdrop-blur-sm border border-white/25 pl-0.5 transition-all duration-200 ${
                  isHovered
                    ? 'bg-[#2563EB] text-white scale-110'
                    : 'bg-[#111827]/75 text-white scale-100'
                }`}
              >
                <Play size={18} className="fill-current" />
              </div>
            </div>
          )}

          {/* Bottom-Left Price Pill (Products) */}
          {currentTab === 'Products' && (item?.price || item?.pricing) && (
            <span className="absolute bottom-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-md bg-emerald-600/95 text-white font-bold text-xs shadow-md backdrop-blur-xs tabular-nums">
              ₱{Number(item.price || item.pricing).toLocaleString()}
            </span>
          )}

          {/* Bottom-Right Duration Badge (only when duration is available) */}
          {isVideoContent && videoDuration && (
            <span className="absolute bottom-2.5 right-2.5 z-10 px-2 py-0.5 rounded-md bg-[#111827]/85 text-[#F9FAFB] text-[11px] font-semibold tabular-nums border border-white/10 backdrop-blur-xs">
              {videoDuration}
            </span>
          )}
        </div>

        {/* Card Content Body */}
        <div
          onClick={(e) => {
            if (isSelectionMode && onToggleSelect) {
              onToggleSelect(item, e);
            } else {
              onSelect?.(item);
            }
          }}
          className={`flex-1 min-w-0 flex flex-col justify-between cursor-pointer ${
            isCompactGrid ? 'p-3.5 gap-2.5' : 'p-4 gap-3'
          }`}
        >
          <div className="space-y-2 min-w-0">
            {/* Content Type Label & Collaborators (Outside Thumbnail, directly before Title) */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider border ${getTabBadgeColor()}`}
              >
                {contentTypeLabel}
              </span>

              {collabRole !== 'Owner' && (
                <span className="shrink-0 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30 flex items-center gap-1 truncate">
                  <Users size={10} className="shrink-0" />
                  <span className="truncate">{collabRole}</span>
                </span>
              )}

              {collabRole === 'Owner' && collabCount > 0 && (
                <span
                  className="shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-[#111827] dark:text-[#F9FAFB] dark:border-[#374151] flex items-center gap-1"
                  title={`${collabCount} Collaborator${collabCount > 1 ? 's' : ''}`}
                >
                  <Users size={10} />
                  <span>{collabCount}</span>
                </span>
              )}
            </div>

            {/* Title (2-line max with ellipsis & consistent height alignment) */}
            <h3
              title={item?.title || 'Untitled Content'}
              className={`font-semibold text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors line-clamp-2 leading-snug ${
                isCompactGrid ? 'text-xs sm:text-sm min-h-[2.4rem]' : 'text-[15px] min-h-[2.65rem]'
              }`}
            >
              <HighlightText text={item?.title || 'Untitled Content'} query={query} />
            </h3>

            {/* Published / Uploaded Date and Time directly below title */}
            <div
              className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF] font-medium"
              title={creationDateInfo ? `Published: ${creationDateInfo.exactTooltip}` : undefined}
            >
              <Calendar size={12} className="shrink-0 text-[#6B7280] dark:text-[#9CA3AF]" />
              <span className="truncate tabular-nums">
                {creationDateInfo
                  ? creationDateInfo.dateTimeText
                  : item?.date || 'Recently uploaded'}
              </span>
            </div>

            {/* Poll Options Preview */}
            {!isCompactGrid && currentTab === 'Polls' && item?.options && Array.isArray(item.options) && (
              <div className="space-y-1.5 pt-1">
                {item.options.slice(0, 2).map((opt: any, idx: number) => {
                  const optText = typeof opt === 'string' ? opt : opt.text || `Option ${idx + 1}`;
                  const optVotes = typeof opt === 'object' ? opt.votes || 0 : 0;
                  const totalVotes =
                    item.options.reduce(
                      (sum: number, o: any) => sum + (typeof o === 'object' ? o.votes || 0 : 0),
                      0
                    ) || 1;
                  const percentage = Math.round((optVotes / totalVotes) * 100);

                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-[11px] text-[#6B7280] dark:text-[#9CA3AF] font-medium">
                        <span className="truncate">{optText}</span>
                        <span className="font-semibold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                          {percentage}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[#E5E7EB] dark:bg-[#111827] rounded-full overflow-hidden">
                        <div
                          style={{ width: `${percentage}%` }}
                          className="h-full bg-[#3B82F6] rounded-full transition-all duration-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quiz Question Preview */}
            {!isCompactGrid &&
              currentTab === 'Quizzes' &&
              (() => {
                const quizQuestions = Array.isArray(item?.quiz?.questions)
                  ? item.quiz.questions
                  : Array.isArray(item?.questions)
                  ? item.questions
                  : null;
                if (!quizQuestions || quizQuestions.length === 0) return null;
                return (
                  <div className="pt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF] flex items-center gap-1.5">
                    <Award size={13} className="text-[#3B82F6] shrink-0" />
                    <span>
                      {quizQuestions.length} {quizQuestions.length === 1 ? 'Question' : 'Questions'} Quiz
                    </span>
                  </div>
                );
              })()}

            {/* Optional Tags (Card View only for crisp Grid alignment) */}
            {!isCompactGrid && item?.tags && Array.isArray(item.tags) && item.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {item.tags.slice(0, 3).map(
                  (tag: string, idx: number) => {
                    const selectedTag = selectedTagFilter === tag;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTag?.(tag);
                        }}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors cursor-pointer ${
                          selectedTag
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-[#F3F4F6] hover:bg-[#E5E7EB] dark:bg-[#111827] dark:hover:bg-[#273449] text-[#6B7280] dark:text-[#9CA3AF] border border-[#E5E7EB] dark:border-[#374151]'
                        }`}
                      >
                        #{tag}
                      </button>
                    );
                  }
                )}
              </div>
            )}
          </div>

          {/* Subtle Footer Metadata */}
          <div className="pt-2.5 border-t border-[#E5E7EB]/80 dark:border-[#374151]/80 flex items-center justify-between gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="flex items-center gap-1 tabular-nums"
                title={`${(item?.views || 0).toLocaleString()} views`}
              >
                <Eye size={13} className="shrink-0" />
                <span>{(item?.views || 0).toLocaleString()}</span>
              </span>

              <button
                type="button"
                onClick={handleLikeClick}
                className={`flex items-center gap-1 font-medium tabular-nums transition-colors cursor-pointer ${
                  isLiked ? 'text-rose-500' : 'hover:text-rose-500'
                }`}
                title={`${likeCount} likes`}
              >
                <Heart size={13} className={isLiked ? 'fill-current text-rose-500' : ''} />
                <span>{likeCount}</span>
              </button>

              {creationDateInfo && (
                <span
                  className="hidden sm:flex items-center gap-1 text-[11px] truncate"
                  title={creationDateInfo.exactTooltip}
                >
                  <Clock size={11} className="shrink-0" />
                  <span className="truncate">{creationDateInfo.relativeText}</span>
                </span>
              )}
            </div>

            {currentTab === 'Products' && onAddToCart && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToCart(item);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-[11px] flex items-center gap-1 cursor-pointer shadow-xs shrink-0 transition-colors"
              >
                <ShoppingCart size={11} />
                <span>Add</span>
              </button>
            )}
          </div>
        </div>
      </motion.article>

      {renderMoreOptionsMenu()}
      {renderDeleteConfirmDialog()}
    </>
  );
}
