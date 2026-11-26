import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Heart,
  MessageSquare,
  Share2,
  Trash2,
  Pencil,
  Eye,
  Calendar,
  Tag,
  CheckCircle,
  BarChart3,
  Sparkles,
  ExternalLink,
  ShoppingCart,
  Award,
  Clock,
  Film,
  MoreVertical,
  Copy,
  Check,
  CheckSquare,
  Square,
  X,
  Users
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SubTab, DashboardSection } from '../types';
import { HighlightText } from './HighlightText';
import { getTagStyle } from '../utils/tagHelper';
import { getVideoThumbnail } from '../utils/videoHelper';
import { getRelativeTime, getFormattedCreationDate } from '../utils/dateHelper';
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
  activeSection,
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
  getDeleteLabel,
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
  const menuRef = useRef<HTMLDivElement>(null);

  const isMenuOpen = activeMenuId !== undefined && activeMenuId !== null
    ? activeMenuId === item?.id
    : localMenuOpen;

  const toggleMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (setActiveMenuId) {
      setActiveMenuId(isMenuOpen ? null : item?.id || null);
    } else {
      setLocalMenuOpen(!localMenuOpen);
    }
  };

  const closeMenu = () => {
    if (setActiveMenuId) {
      setActiveMenuId(null);
    }
    setLocalMenuOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        closeMenu();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMenu();
      }
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    const copyText = item?.url || item?.videoUrl || item?.mediaLink || window.location.href;
    navigator.clipboard?.writeText(copyText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const imgRef = useRef<HTMLImageElement>(null);

  // Robust thumbnail / cover photo resolution
  const resolvedThumbnail = useMemo(() => {
    // 1. Direct photo / cover photo fields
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

    // 2. Video thumbnail detection from videoUrl, url, or mediaLink
    const vidUrl = item?.videoUrl || item?.url || item?.mediaLink || item?.embedUrl;
    const detected = getVideoThumbnail(vidUrl, item?.coverPhoto);
    if (detected) return detected;

    // 3. Category Fallback SVG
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
      // Check if image is already cached
      const img = new Image();
      img.src = resolvedThumbnail;
      if (img.complete && img.naturalWidth > 0) {
        setImgLoaded(true);
      } else {
        setImgLoaded(false);
      }
    }
  }, [resolvedThumbnail]);

  // Check if image is already cached or completed via ref
  const handleImageRef = useCallback((node: HTMLImageElement | null) => {
    imgRef.current = node;
    if (node && node.complete && node.naturalWidth > 0) {
      setImgLoaded(true);
    }
  }, []);

  // Fast fail-safe timer: ensure skeleton doesn't stay stuck if image takes too long or fails silently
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

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newCount = isLiked ? likeCount - 1 : likeCount + 1;
    setIsLiked(!isLiked);
    setLikeCount(Math.max(0, newCount));
    if (onLike && item?.id) {
      onLike(item.id, item.likes || 0);
    }
  };

  // Original creation date only (Relative time + exact timestamp tooltip)
  const creationDateInfo = useMemo(() => {
    const rawCreationDate = item?.createdAt ?? item?.created_at;
    if (!rawCreationDate) return null;
    return getFormattedCreationDate(rawCreationDate);
  }, [item?.createdAt, item?.created_at]);

  const getTabBadgeColor = () => {
    switch (currentTab) {
      case 'Videos': return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
      case 'Showbiz News': return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
      case 'Photos': return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      case 'Polls': return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'Quizzes': return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
      case 'Shorts': return 'bg-pink-500/20 text-pink-300 border-pink-500/30';
      case 'Products': return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30';
      default: return 'bg-zinc-800 text-zinc-300 border-zinc-700';
    }
  };

  const renderMoreOptionsMenu = (placement: 'top' | 'bottom' = 'bottom') => (
    <AnimatePresence>
      {isMenuOpen && (
        <>
          {/* MOBILE (<640px): Full-width Bottom Sheet with Backdrop & Spring Slide-Up Transform */}
          <div className="sm:hidden fixed inset-0 z-[100] flex flex-col justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => {
                e.stopPropagation();
                closeMenu();
              }}
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
              aria-hidden="true"
            />
            <motion.div
              ref={menuRef}
              initial={{ y: '100%', opacity: 0.6 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="relative z-10 w-full max-h-[85vh] overflow-y-auto bg-zinc-900 border-t border-zinc-800 rounded-t-3xl p-4 shadow-2xl flex flex-col gap-2.5"
              role="dialog"
              aria-modal="true"
              aria-label="More options"
            >
              <div className="w-12 h-1 bg-zinc-700/80 rounded-full mx-auto shrink-0 mb-1" />

              {/* Item Header */}
              <div className="flex items-center gap-3 pb-2.5 border-b border-zinc-800/80">
                <div className="relative w-11 h-11 rounded-xl bg-zinc-950 overflow-hidden shrink-0 border border-zinc-800">
                  <img src={imgSrc} alt="" className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${getTabBadgeColor()}`}>
                      {currentTab}
                    </span>
                    {creationDateInfo && (
                      <span className="text-[10px] text-zinc-400">
                        {creationDateInfo.relativeText}
                      </span>
                    )}
                  </div>
                  <h4 className="text-xs font-bold text-white truncate">
                    {item?.title || 'Untitled Content'}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeMenu();
                  }}
                  className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                  aria-label="Close options"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Actions List */}
              <div className="flex flex-col gap-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeMenu();
                    if (onSelect) onSelect(item);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl text-left text-zinc-200 hover:text-white hover:bg-zinc-800/80 active:bg-zinc-800 flex items-center gap-3 cursor-pointer transition-colors"
                >
                  <div className="w-7 h-7 rounded-lg bg-zinc-800 flex items-center justify-center text-zinc-400 shrink-0">
                    <Eye size={15} />
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-white">View Details</div>
                    <div className="text-[10px] text-zinc-400">Open full content popup and viewer</div>
                  </div>
                </button>

                {selectable && onToggleSelect && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeMenu();
                      onToggleSelect(item, e);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl text-left text-zinc-200 hover:text-white hover:bg-zinc-800/80 active:bg-zinc-800 flex items-center gap-3 cursor-pointer transition-colors"
                  >
                    <div className="w-7 h-7 rounded-lg bg-zinc-800 flex items-center justify-center text-[#3895CF] shrink-0">
                      <CheckSquare size={15} />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-white">
                        {isSelected ? 'Deselect Item' : 'Select for Bulk Edit'}
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        {isSelected ? 'Remove from active selection' : 'Add to batch actions'}
                      </div>
                    </div>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full px-3 py-2.5 rounded-xl text-left text-zinc-200 hover:text-white hover:bg-zinc-800/80 active:bg-zinc-800 flex items-center gap-3 cursor-pointer transition-colors"
                >
                  <div className="w-7 h-7 rounded-lg bg-zinc-800 flex items-center justify-center text-zinc-400 shrink-0">
                    {copied ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
                  </div>
                  <div className="flex-1">
                    <div className={`font-bold ${copied ? 'text-emerald-400' : 'text-white'}`}>
                      {copied ? 'Link Copied to Clipboard!' : 'Copy Link'}
                    </div>
                    <div className="text-[10px] text-zinc-400">Copy direct media link</div>
                  </div>
                </button>

                {currentTab === 'Products' && onAddToCart && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeMenu();
                      onAddToCart(item);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl text-left text-indigo-300 hover:text-indigo-200 hover:bg-indigo-950/40 active:bg-indigo-950/60 flex items-center gap-3 cursor-pointer transition-colors"
                  >
                    <div className="w-7 h-7 rounded-lg bg-indigo-950/60 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                      <ShoppingCart size={15} />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-indigo-200">Add to Shopping Cart</div>
                      <div className="text-[10px] text-indigo-400/80">Include in product order</div>
                    </div>
                  </button>
                )}

                {canEdit && onEdit && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeMenu();
                      onEdit(item);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl text-left text-amber-300 hover:text-amber-200 hover:bg-amber-950/40 active:bg-amber-950/60 flex items-center gap-3 cursor-pointer transition-colors"
                  >
                    <div className="w-7 h-7 rounded-lg bg-amber-950/60 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                      <Pencil size={15} />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-amber-200">
                        Edit {currentTab === 'Products' ? 'Product' : 'Item'}
                      </div>
                      <div className="text-[10px] text-amber-400/80">Modify title, metadata, or settings</div>
                    </div>
                  </button>
                )}

                {canDelete && onDelete && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeMenu();
                      onDelete(item);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl text-left text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 active:bg-rose-950/60 flex items-center gap-3 cursor-pointer transition-colors border-t border-zinc-800/80 mt-1 pt-2.5"
                  >
                    <div className="w-7 h-7 rounded-lg bg-rose-950/60 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                      <Trash2 size={15} />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-rose-300">Move to Deleted</div>
                      <div className="text-[10px] text-rose-400/80">Soft delete item with restore option</div>
                    </div>
                  </button>
                )}
              </div>

              {/* Cancel Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeMenu();
                }}
                className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 text-zinc-300 font-bold text-xs cursor-pointer transition-colors mt-0.5"
              >
                Cancel
              </button>
            </motion.div>
          </div>

          {/* TABLET (640px-1024px) & LAPTOP (1024px+): Floating Anchored Popover with smooth scale/fade transform */}
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, scale: 0.94, y: placement === 'bottom' ? 6 : -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: placement === 'bottom' ? 6 : -6 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`hidden sm:flex absolute right-0 z-50 w-52 md:w-56 rounded-2xl bg-zinc-900/98 backdrop-blur-xl border border-zinc-800 p-1.5 shadow-2xl text-xs flex-col gap-0.5 ${
              placement === 'bottom'
                ? 'bottom-full mb-2 origin-bottom-right'
                : 'top-full mt-2 origin-top-right'
            }`}
            role="menu"
            aria-label="More options"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                closeMenu();
                if (onSelect) onSelect(item);
              }}
              className="w-full px-2.5 py-2 rounded-xl text-left text-zinc-300 hover:text-white hover:bg-zinc-800/80 flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Eye size={13} className="text-zinc-400 shrink-0" />
              <span>View Details</span>
            </button>

            {selectable && onToggleSelect && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeMenu();
                  onToggleSelect(item, e);
                }}
                className="w-full px-2.5 py-2 rounded-xl text-left text-zinc-300 hover:text-white hover:bg-zinc-800/80 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <CheckSquare size={13} className="text-[#3895CF] shrink-0" />
                <span>{isSelected ? 'Deselect Item' : 'Select for Bulk Edit'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full px-2.5 py-2 rounded-xl text-left text-zinc-300 hover:text-white hover:bg-zinc-800/80 flex items-center gap-2 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check size={13} className="text-emerald-400 shrink-0" />
                  <span className="text-emerald-400 font-semibold">Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={13} className="text-zinc-400 shrink-0" />
                  <span>Copy Link</span>
                </>
              )}
            </button>

            {currentTab === 'Products' && onAddToCart && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeMenu();
                  onAddToCart(item);
                }}
                className="w-full px-2.5 py-2 rounded-xl text-left text-indigo-300 hover:text-indigo-200 hover:bg-indigo-950/40 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <ShoppingCart size={13} className="text-indigo-400 shrink-0" />
                <span>Add to Cart</span>
              </button>
            )}

            {canEdit && onEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeMenu();
                  onEdit(item);
                }}
                className="w-full px-2.5 py-2 rounded-xl text-left text-amber-300 hover:text-amber-200 hover:bg-amber-950/40 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Pencil size={13} className="text-amber-400 shrink-0" />
                <span>Edit {currentTab === 'Products' ? 'Product' : 'Item'}</span>
              </button>
            )}

            {canDelete && onDelete && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeMenu();
                  onDelete(item);
                }}
                className="w-full px-2.5 py-2 rounded-xl text-left text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 flex items-center gap-2 transition-colors cursor-pointer border-t border-zinc-800/80 mt-0.5 pt-1.5"
              >
                <Trash2 size={13} className="text-rose-400 shrink-0" />
                <span className="truncate">
                  Move to Deleted ({currentTab === 'Showbiz News' ? 'News' : currentTab === 'Quizzes' ? 'Quiz' : currentTab})
                </span>
              </button>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  if (viewMode === 'list') {
    return (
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
        title={isSelectionMode ? (isSelected ? 'Click to deselect' : 'Click to select') : 'Click to open View Content Popup'}
        aria-label={isSelectionMode ? (isSelected ? `Selected item ${item?.title || currentTab}` : `Unselected item ${item?.title || currentTab}`) : `Click to open View Content Popup for ${item?.title || currentTab}`}
        className={`group relative bg-zinc-900/90 dark:bg-zinc-900/95 border rounded-2xl p-2.5 sm:p-3.5 shadow-md hover:shadow-xl transition-all duration-200 flex flex-row items-center justify-between gap-2.5 sm:gap-4 cursor-pointer focus:outline-hidden focus:ring-2 ${
          isSelected
            ? 'border-[#3895CF] ring-2 ring-[#3895CF] shadow-lg shadow-[#3895CF]/20 bg-zinc-900/98'
            : 'border-zinc-800/80 hover:border-amber-500/50 hover:shadow-amber-500/10 focus:ring-amber-500/60'
        }`}
      >
        {/* Left: Thumbnail with Checkbox & Play/Type Icon */}
        <div className="relative w-24 xs:w-28 sm:w-44 md:w-52 aspect-video sm:aspect-[16/10] overflow-hidden rounded-lg sm:rounded-xl bg-zinc-950 shrink-0">
          <motion.img
            src={imgSrc}
            alt={item?.title || `${currentTab} thumbnail`}
            className="w-full h-full object-cover"
            animate={{ scale: isHovered ? 1.05 : 1 }}
            transition={{ duration: 0.3 }}
            onError={() => {
              if (!imgError) {
                setImgError(true);
                setImgSrc(getCategoryThumbnailSvg(currentTab, item?.title || currentTab, item?.id || ''));
              }
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-transparent pointer-events-none" />

          {/* Bulk Checkbox Button */}
          {selectable && onToggleSelect && (
            <div className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 z-30">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSelect(item, e);
                }}
                className={`w-5 h-5 sm:w-6 sm:h-6 rounded-md flex items-center justify-center transition-all cursor-pointer shadow-md ${
                  isSelected
                    ? 'bg-[#3895CF] text-white border-2 border-white scale-105'
                    : `bg-black/65 hover:bg-black/90 text-transparent border border-white/70 ${
                        isSelectionMode ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`
                }`}
              >
                <Check size={11} className={isSelected ? 'stroke-[3] text-white' : 'opacity-0'} />
              </button>
            </div>
          )}

          {/* SubTab Icon indicator */}
          <div className="absolute bottom-1 right-1 sm:bottom-2 sm:right-2 px-1 sm:px-1.5 py-0.5 rounded-md bg-zinc-950/85 text-zinc-300 text-[9px] sm:text-[10px] font-bold flex items-center gap-1 border border-zinc-700/50">
            {currentTab === 'Videos' ? <Play size={9} className="fill-current text-rose-400" /> : <Film size={9} />}
            <span className="hidden xs:inline">{currentTab}</span>
          </div>
        </div>

        {/* Center: Metadata, Title, Description snippet & Tags */}
        <div className="flex-1 min-w-0 space-y-1 sm:space-y-1.5">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <span className={`px-1.5 sm:px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold border ${getTabBadgeColor()}`}>
              {currentTab}
            </span>
            {collabRole !== 'Owner' && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold border flex items-center gap-1 ${
                  collabRole === 'Editor'
                    ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                }`}
              >
                <Users size={9} />
                <span>Shared · {collabRole}</span>
              </span>
            )}
            {collabRole === 'Owner' && collabCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold border bg-indigo-500/15 text-indigo-300 border-indigo-500/30 flex items-center gap-1">
                <Users size={9} />
                <span>{collabCount}</span>
              </span>
            )}
            {creationDateInfo && (
              <span className="flex items-center gap-1 text-[10px] sm:text-[11px] text-zinc-400 font-medium" title={`Created: ${creationDateInfo.exactTooltip}`}>
                <Clock size={10} className="text-zinc-500 shrink-0" />
                <span>{creationDateInfo.relativeText}</span>
              </span>
            )}
            {item?.pageLocation && (
              <span className="hidden md:flex text-[11px] text-zinc-400 items-center gap-1 truncate max-w-[150px]">
                <Tag size={11} className="text-zinc-500 shrink-0" />
                <span className="truncate">{item.pageLocation}</span>
              </span>
            )}
            {currentTab === 'Products' && (item?.price || item?.pricing) && (
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 font-bold text-[10px] sm:text-xs border border-emerald-500/30">
                ₱{Number(item.price || item.pricing).toLocaleString()}
              </span>
            )}
          </div>

          <h3 className="font-bold text-xs sm:text-sm md:text-base text-white group-hover:text-amber-400 transition-colors line-clamp-1 sm:line-clamp-2 leading-snug">
            <HighlightText text={item?.title || 'Untitled Content'} query={query} />
          </h3>

          {item?.description && (
            <p className="text-[11px] sm:text-xs text-zinc-400 line-clamp-1 font-normal hidden sm:block">
              <HighlightText text={item.description} query={query} />
            </p>
          )}

          {item?.tags && Array.isArray(item.tags) && item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {item.tags.slice(0, 3).map((tag: string, idx: number) => (
                <span
                  key={idx}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onSelectTag) onSelectTag(tag);
                  }}
                  className={`px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-bold cursor-pointer transition ${
                    selectedTagFilter === tag
                      ? 'bg-amber-500 text-zinc-950'
                      : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700/60'
                  }`}
                >
                  #{tag}
                </span>
              ))}
              {item.tags.length > 3 && (
                <span className="text-[9px] sm:text-[10px] text-zinc-500 font-mono self-center">
                  +{item.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right: Stats & Action Menu */}
        <div className="flex flex-col sm:flex-row items-end sm:items-center justify-center gap-1.5 sm:gap-3 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden xs:flex items-center gap-1 text-zinc-400 font-mono text-[10px] sm:text-[11px]" title={`${(item?.views || 0).toLocaleString()} views`}>
              <Eye size={12} className="text-zinc-500" />
              <span>{(item?.views || 0).toLocaleString()}</span>
            </span>
            <button
              type="button"
              onClick={handleLikeClick}
              className={`flex items-center gap-1 text-[10px] sm:text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                isLiked ? 'text-rose-400' : 'text-zinc-400 hover:text-rose-400'
              }`}
              title={`${likeCount} likes`}
            >
              <Heart size={12} className={isLiked ? 'fill-current text-rose-500' : ''} />
              <span>{likeCount}</span>
            </button>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={toggleMenu}
              className={`p-1 sm:p-1.5 rounded-lg transition-colors cursor-pointer ${
                isMenuOpen
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-white'
              }`}
              title="More options"
              aria-label="More options"
            >
              <MoreVertical size={14} />
            </button>
            {renderMoreOptionsMenu('top')}
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, y: 12 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -6, scale: 1.012 }}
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
      title={isSelectionMode ? (isSelected ? 'Click to deselect' : 'Click to select') : 'Click to open View Content Popup'}
      aria-label={isSelectionMode ? (isSelected ? `Selected item ${item?.title || currentTab}` : `Unselected item ${item?.title || currentTab}`) : `Click to open View Content Popup for ${item?.title || currentTab}`}
      className={`group relative bg-zinc-900/90 dark:bg-zinc-900/95 border overflow-hidden shadow-lg transition-all duration-300 flex flex-col justify-between cursor-pointer focus:outline-hidden focus:ring-2 ${
        viewMode === 'grid' ? 'rounded-2xl' : 'rounded-3xl'
      } ${
        isSelected
          ? 'border-[#3895CF] ring-2 ring-[#3895CF] shadow-2xl shadow-[#3895CF]/20 bg-zinc-900/98'
          : 'border-zinc-800/80 hover:border-amber-500/50 hover:shadow-2xl hover:shadow-amber-500/10 focus:ring-amber-500/60'
      }`}
    >
      {/* Top Media / Thumbnail Container with Zoom Animation */}
      <div className="relative aspect-video w-full overflow-hidden bg-zinc-950">
        {!imgLoaded && (
          <div className="absolute inset-0 bg-zinc-900 overflow-hidden z-0 pointer-events-none">
            <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/[0.05] dark:via-white/[0.04] to-transparent z-10" />
            <div className="w-full h-full flex items-center justify-center">
              <div className="w-10 h-10 rounded-full bg-zinc-800/70 border border-zinc-700/40 flex items-center justify-center animate-skeleton-pulse">
                <div className="w-3.5 h-3.5 rounded-full bg-zinc-600/40" />
              </div>
            </div>
          </div>
        )}
        <motion.img
          ref={handleImageRef}
          src={imgSrc}
          alt={item?.title || `${currentTab} thumbnail`}
          decoding="async"
          onLoad={() => setImgLoaded(true)}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            imgLoaded ? 'opacity-100' : 'opacity-90'
          }`}
          animate={{ scale: isHovered ? 1.06 : 1 }}
          transition={{ duration: 0.4 }}
          onError={() => {
            setImgLoaded(true);
            if (!imgError) {
              setImgError(true);
              // Safe self-contained SVG thumbnail fallback
              const fallback = getCategoryThumbnailSvg(currentTab, item?.title || currentTab, item?.id || '');
              setImgSrc(fallback);
            }
          }}
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent opacity-80 group-hover:opacity-60 transition-opacity" />

        {/* Tactile Bulk Selection Checkbox Button */}
        {selectable && onToggleSelect && (
          <div className="absolute top-3 left-3 z-30">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSelect(item, e);
              }}
              title={isSelected ? 'Deselect this item' : 'Select for bulk edit'}
              aria-label={isSelected ? 'Deselect this item' : 'Select for bulk edit'}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer shadow-md ${
                isSelected
                  ? 'bg-[#3895CF] text-white border-2 border-white scale-105'
                  : `bg-black/65 hover:bg-black/90 text-transparent border border-white/70 hover:border-white ${
                      isSelectionMode ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`
              }`}
            >
              <Check size={14} className={isSelected ? 'stroke-[3] text-white' : 'opacity-0'} />
            </button>
          </div>
        )}

        {/* Category Badge & Duration / Price pill with pulse */}
        <div className={`absolute top-3 right-3 flex items-center justify-between gap-2 z-10 ${
          selectable && onToggleSelect ? 'left-12' : 'left-3'
        }`}>
          <motion.span
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border backdrop-blur-md shadow-md ${getTabBadgeColor()}`}
          >
            {currentTab}
          </motion.span>

          <div className="flex items-center gap-1.5">
            {collabRole !== 'Owner' && (
              <span
                className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border backdrop-blur-md shadow-md flex items-center gap-1 ${
                  collabRole === 'Editor'
                    ? 'bg-indigo-600/90 text-white border-indigo-400/50'
                    : 'bg-emerald-600/90 text-white border-emerald-400/50'
                }`}
              >
                <Users size={9} />
                <span>{collabRole}</span>
              </span>
            )}
            {collabRole === 'Owner' && collabCount > 0 && (
              <span
                className="px-2 py-0.5 rounded-full text-[9px] font-black bg-indigo-600/85 text-white border border-indigo-400/50 backdrop-blur-md shadow-md flex items-center gap-1"
                title={`${collabCount} Collaborator${collabCount > 1 ? 's' : ''}`}
              >
                <Users size={9} />
                <span>{collabCount}</span>
              </span>
            )}
            {currentTab === 'Products' && viewMode !== 'grid' && (item?.price || item?.pricing) && (
              <motion.span
                animate={{ scale: isHovered ? 1.08 : 1 }}
                className="px-3 py-1 rounded-full bg-emerald-500/90 text-zinc-950 font-black text-xs shadow-lg backdrop-blur-md"
              >
                ₱{Number(item.price || item.pricing).toLocaleString()}
              </motion.span>
            )}

            {(currentTab === 'Videos' || currentTab === 'Shorts') && viewMode !== 'grid' && (
              <span className="px-2 py-0.5 rounded-md bg-black/80 text-zinc-300 font-mono text-[10px] font-bold border border-zinc-800/80">
                {item?.duration || '02:45'}
              </span>
            )}
          </div>
        </div>

        {/* Play Button Overlay for Videos and Shorts */}
        {(currentTab === 'Videos' || currentTab === 'Shorts') && (
          <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
            <motion.div
              animate={{ scale: isHovered ? 1.15 : 1, opacity: isHovered ? 1 : 0.85 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="w-12 h-12 rounded-full bg-amber-500/90 text-zinc-950 flex items-center justify-center shadow-2xl backdrop-blur-xs pl-0.5"
            >
              <Play size={20} className="fill-current" />
            </motion.div>
          </div>
        )}

        {/* View Content Popup Hover & Action Overlay */}
        <AnimatePresence>
          {isHovered && !isSelectionMode && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-x-0 bottom-0 top-0 bg-zinc-950/80 backdrop-blur-xs z-20 flex flex-col items-center justify-center p-4 text-center pointer-events-none"
            >
              <div className="px-4 py-2 rounded-2xl bg-amber-500 text-zinc-950 font-black text-xs shadow-2xl flex items-center gap-1.5 transform hover:scale-105 transition-transform">
                <Eye size={15} />
                <span>View Content Popup</span>
              </div>
              <p className="text-[11px] text-zinc-200 mt-2 font-medium line-clamp-1 max-w-[85%]">
                {item?.title || 'Click anywhere to view content popup'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Card Content Body */}
      <div className={`flex-1 flex flex-col justify-between ${viewMode === 'grid' ? 'p-2.5 sm:p-3 md:p-3.5 space-y-1.5 sm:space-y-2' : 'p-3.5 sm:p-4 md:p-5 space-y-2.5 sm:space-y-4'}`}>
        <div className="space-y-1.5 sm:space-y-2">
          {/* Title */}
          <h3 className={`font-bold text-white group-hover:text-amber-400 transition-colors line-clamp-2 leading-snug ${
            viewMode === 'grid' ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
          }`}>
            <HighlightText text={item?.title || 'Untitled Content'} query={query} />
          </h3>

          {/* Description */}
          {item?.description && viewMode !== 'grid' && (
            <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed font-normal">
              <HighlightText text={item.description} query={query} />
            </p>
          )}

          {/* Poll Options Animated Preview */}
          {currentTab === 'Polls' && item?.options && Array.isArray(item.options) && (
            <div className="space-y-2 pt-2">
              {item.options.slice(0, 3).map((opt: any, idx: number) => {
                const optText = typeof opt === 'string' ? opt : opt.text || `Option ${idx + 1}`;
                const optVotes = typeof opt === 'object' ? opt.votes || 0 : 0;
                const totalVotes = item.options.reduce((sum: number, o: any) => sum + (typeof o === 'object' ? o.votes || 0 : 0), 0) || 1;
                const percentage = Math.round((optVotes / totalVotes) * 100);

                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-[11px] text-zinc-400 font-medium">
                      <span className="truncate">{optText}</span>
                      <span className="font-mono text-amber-400 font-bold">{percentage}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.8, delay: idx * 0.1 }}
                        className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quiz Question Preview */}
          {currentTab === 'Quizzes' && item?.questions && Array.isArray(item.questions) && (
            <div className="pt-2 text-xs text-zinc-400 flex items-center gap-2">
              <Award size={14} className="text-purple-400" />
              <span>{item.questions.length} Questions Quiz Challenge</span>
            </div>
          )}

          {/* Tags Pills */}
          {item?.tags && Array.isArray(item.tags) && item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 sm:gap-1.5 pt-1 sm:pt-2">
              {(viewMode === 'grid' ? item.tags.slice(0, 2) : item.tags).map((tag: string, idx: number) => {
                const isSelected = selectedTagFilter === tag;
                return (
                  <motion.button
                    key={idx}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onSelectTag) onSelectTag(tag);
                    }}
                    className={`px-1.5 sm:px-2 py-0.5 rounded-lg text-[9px] sm:text-[10px] font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500 text-zinc-950'
                        : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700/60'
                    }`}
                  >
                    #{tag}
                  </motion.button>
                );
              })}
              {viewMode === 'grid' && item.tags.length > 2 && (
                <span className="text-[9px] sm:text-[10px] text-zinc-500 font-mono self-center">
                  +{item.tags.length - 2}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Footer Meta Bar */}
        <div className={`pt-2.5 sm:pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-500 ${
          viewMode === 'grid' ? 'gap-1' : 'gap-2'
        }`}>
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap min-w-0">
            {/* Pricing in Grid View for Products */}
            {currentTab === 'Products' && viewMode === 'grid' && (item?.price || item?.pricing) && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono font-bold text-[10px] border border-emerald-500/30">
                ₱{Number(item.price || item.pricing).toLocaleString()}
              </span>
            )}

            {/* Duration in Grid View for Videos/Shorts */}
            {(currentTab === 'Videos' || currentTab === 'Shorts') && viewMode === 'grid' && (
              <span className="flex items-center gap-1 text-zinc-400 font-mono text-[10px]" title={`Duration: ${item?.duration || '02:45'}`}>
                <Clock size={11} className="text-zinc-500 shrink-0" />
                <span>{item?.duration || '02:45'}</span>
              </span>
            )}

            {/* View Count */}
            <span className="flex items-center gap-1 sm:gap-1.5 text-zinc-400 font-mono text-[10px] sm:text-[11px]" title={`${(item?.views || 0).toLocaleString()} views`}>
              <Eye size={12} className="text-zinc-500 shrink-0" />
              <span>{(item?.views || 0).toLocaleString()}</span>
            </span>

            {/* Like / Reaction Animated Button */}
            <motion.button
              whileTap={{ scale: 0.8 }}
              onClick={handleLikeClick}
              className={`flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                isLiked ? 'text-rose-400' : 'text-zinc-400 hover:text-rose-400'
              }`}
              title={`${likeCount} likes`}
            >
              <Heart size={12} className={isLiked ? 'fill-current text-rose-500' : ''} />
              <span>{likeCount}</span>
            </motion.button>

            {/* Original Creation Date & Time Text with exact timestamp tooltip */}
            {creationDateInfo && (
              <div className={`relative group/date flex items-center ${viewMode === 'grid' ? 'hidden xs:flex' : 'flex'}`}>
                <span
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 sm:gap-1.5 text-zinc-400 hover:text-zinc-200 text-[10px] sm:text-[11px] font-medium transition-colors cursor-default select-none"
                  title={`Created: ${creationDateInfo.exactTooltip}`}
                  aria-label={`Created: ${creationDateInfo.exactTooltip}`}
                >
                  <Clock size={11} className="text-zinc-500 group-hover/date:text-amber-400 transition-colors shrink-0" />
                  <span className="truncate max-w-[75px] sm:max-w-none">{creationDateInfo.relativeText}</span>
                </span>

                {/* Instant Styled Tooltip on hover */}
                <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/date:flex flex-col items-center z-50 transition-all opacity-0 group-hover/date:opacity-100 duration-150">
                  <div className="bg-zinc-900 border border-zinc-700/80 text-zinc-200 text-[10px] font-sans font-medium py-1 px-2.5 rounded-lg shadow-xl whitespace-nowrap flex items-center gap-1.5">
                    <Calendar size={11} className="text-amber-400 shrink-0" />
                    <span>{creationDateInfo.exactTooltip}</span>
                  </div>
                  <div className="w-2 h-2 -mt-1 rotate-45 bg-zinc-900 border-r border-b border-zinc-700/80" />
                </div>
              </div>
            )}
          </div>

          {/* Action buttons (Cart / Edit / Delete / More) */}
          <div className="flex items-center gap-1 relative shrink-0">
            {currentTab === 'Products' && onAddToCart && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.9 }}
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToCart(item);
                }}
                className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] sm:text-[11px] flex items-center gap-1 cursor-pointer shadow-md"
              >
                <ShoppingCart size={11} />
                <span className="hidden sm:inline">Add</span>
              </motion.button>
            )}

            {/* In Grid View, keep Edit and Delete in More dropdown to prevent overflow on mobile & dense desktop grids */}
            {viewMode !== 'grid' && canEdit && onEdit && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(item);
                }}
                className="p-1 sm:p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-amber-400 transition-colors cursor-pointer"
                title="Edit Item"
              >
                <Pencil size={13} />
              </button>
            )}

            {viewMode !== 'grid' && canDelete && onDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(item);
                }}
                className="p-1 sm:p-1.5 rounded-lg hover:bg-rose-950/50 text-zinc-400 hover:text-rose-400 transition-colors cursor-pointer"
                title="Delete Item"
              >
                <Trash2 size={13} />
              </button>
            )}

            {/* More Actions Icon Button */}
            <button
              type="button"
              onClick={toggleMenu}
              className={`p-1 sm:p-1.5 rounded-lg transition-colors cursor-pointer ${
                isMenuOpen
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
              title="More options"
              aria-label="More options"
            >
              <MoreVertical size={13} />
            </button>

            {renderMoreOptionsMenu('bottom')}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
