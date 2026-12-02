import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ExternalLink,
  Video as VideoIcon,
  MoreVertical,
  Pencil,
  Trash2,
  Copy,
  Check,
  Flag,
  Film,
  Loader2,
  AlertCircle,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, doc, getDoc, getDocs, query } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { SubTab, UserProfile } from '../types';
import {
  getEmbedUrl,
  getVideoThumbnail,
  isDirectVideoUrl,
  getVideoDomain
} from '../utils/videoHelper';
import { parseDate, getRelativeTime, getPublishedAndEditedDateTime } from '../utils/dateHelper';
import { getLocalItems } from '../utils/firestoreHelper';
import { getUserCollaborationRole } from '../utils/collaborationHelper';
import { logActivity } from '../utils/activityLogger';
import { getCategoryThumbnailSvg } from './TopContentBreakdownWidget';
import LikeReactShareBar from './LikeReactShareBar';
import CommentsSection, { getCollectionNameFromTab } from './CommentsSection';
import ContentTagsSection from './ContentTagsSection';

interface ShortsWatchViewProps {
  item: any;
  subTab: SubTab;
  currentUser?: any;
  currentUserProfile?: UserProfile | null;
  relatedFallbackItems?: any[];
  onSelectShort: (shortItem: any) => void;
  onEdit?: (shortItem: any) => void;
  onDelete?: (shortItem: any) => void;
  onSelectTag?: (tag: string) => void;
  onNavigateToTagsPage?: (tag?: string) => void;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

const REPORT_REASONS = [
  'Broken or unplayable Short video',
  'Misleading title or metadata',
  'Copyright or ownership concern',
  'Inappropriate or policy-violating content',
  'Other issue'
];

const formatPlayerTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
};

const formatShortDate = (rawDate: any): string => {
  const parsed = parseDate(rawDate);
  if (!parsed) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(parsed);
  } catch {
    return getRelativeTime(parsed);
  }
};

const stripMarkupForPlainDesc = (raw: string): string => {
  if (!raw) return '';
  return raw
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<p[^>]*>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/gi, '$2')
    .replace(/<[^>]*>/g, '')
    .trim();
};

const resolveRawShortUrl = (item: any): string => {
  const raw = String(
    item?.videoUrl || item?.url || item?.mediaLink || item?.embedUrl || ''
  ).trim();
  if (!raw) return '';
  if (raw.toLowerCase().includes('<iframe')) {
    const srcMatch = raw.match(/src=["']([^"']+)["']/i);
    if (srcMatch && srcMatch[1]) {
      return srcMatch[1].trim();
    }
  }
  return raw;
};

const isSafeExternalHttpUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const getAuthorInitials = (name: string): string => {
  const parts = String(name || 'C').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'C';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

export default function ShortsWatchView({
  item,
  subTab,
  currentUser,
  currentUserProfile,
  relatedFallbackItems = [],
  onSelectShort,
  onEdit,
  onDelete,
  onSelectTag,
  onNavigateToTagsPage
}: ShortsWatchViewProps) {
  const containerTopRef = useRef<HTMLDivElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  // Direct HTML5 player state (never autoplays with sound)
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [videoLoadError, setVideoLoadError] = useState(false);

  // More dropdown, Report & Author Profile modal
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [copiedLinkToast, setCopiedLinkToast] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportNotes, setReportNotes] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [showAuthorModal, setShowAuthorModal] = useState(false);

  // Author & Related Shorts
  const [authorName, setAuthorName] = useState<string>(
    item?._ownerName || item?.ownerName || 'Creator'
  );
  const [authorPhoto, setAuthorPhoto] = useState<string>(
    item?._ownerPhoto || item?.ownerPhoto || ''
  );
  const [authorProfile, setAuthorProfile] = useState<Partial<UserProfile> | null>(null);
  const [relatedShorts, setRelatedShorts] = useState<any[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(true);

  const activeUid = currentUser?.uid || auth.currentUser?.uid;
  const activeEmail = currentUser?.email || auth.currentUser?.email;
  const collabRole = getUserCollaborationRole(item, activeEmail, activeUid) || 'Owner';
  const canEdit = collabRole === 'Owner' || collabRole === 'Editor';
  const canDelete = collabRole === 'Owner';
  const ownerUid =
    item?._ownerUid || item?.ownerUid || item?.userId || item?.ownerId || activeUid || '';

  const videoUrl = useMemo(() => resolveRawShortUrl(item), [item]);
  const isDirectStream = useMemo(() => isDirectVideoUrl(videoUrl), [videoUrl]);
  const embedUrl = useMemo(() => {
    const knownEmbed = getEmbedUrl(videoUrl);
    if (knownEmbed) return knownEmbed;
    // Allow direct embed URLs when explicitly saved as embed endpoints
    if (
      videoUrl &&
      isSafeExternalHttpUrl(videoUrl) &&
      /\/embed\/|player\./i.test(videoUrl)
    ) {
      return videoUrl;
    }
    return null;
  }, [videoUrl]);

  const posterThumbnail = useMemo(() => {
    return (
      getVideoThumbnail(videoUrl, item?.coverPhoto) ||
      item?.coverPhoto ||
      item?.thumbnail ||
      item?.thumbnailUrl ||
      getCategoryThumbnailSvg(subTab || 'Shorts', item?.title || 'Short', item?.id || '')
    );
  }, [videoUrl, item, subTab]);

  // Reset transient UI state when switching Shorts
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setPlaybackRate(1);
    setVideoLoadError(false);
    setShowSpeedMenu(false);
    setShowMoreMenu(false);
    setCopiedLinkToast(false);
    setActionFeedback(null);
    setShowAuthorModal(false);
  }, [item?.id]);

  // Outside click / Escape for More dropdown
  useEffect(() => {
    if (!showMoreMenu) return;
    const onDown = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowMoreMenu(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [showMoreMenu]);

  // Resolve Author Name, Avatar & Profile
  useEffect(() => {
    let mounted = true;
    const fallbackName =
      item?._ownerName ||
      item?.ownerName ||
      (ownerUid === activeUid
        ? currentUserProfile?.fullName ||
          currentUser?.displayName ||
          currentUser?.email?.split('@')[0]
        : '') ||
      'Creator';

    const fallbackPhoto =
      item?._ownerPhoto ||
      item?.ownerPhoto ||
      (ownerUid === activeUid
        ? currentUserProfile?.photoURL || currentUser?.photoURL || ''
        : '') ||
      '';

    setAuthorName(fallbackName);
    setAuthorPhoto(fallbackPhoto);
    if (ownerUid === activeUid && currentUserProfile) {
      setAuthorProfile(currentUserProfile);
    } else {
      setAuthorProfile({ fullName: fallbackName, photoURL: fallbackPhoto });
    }

    if (!ownerUid) return;

    const loadAuthor = async () => {
      try {
        const snap = await getDoc(doc(db, 'users', ownerUid));
        if (snap.exists() && mounted) {
          const data = snap.data() as Partial<UserProfile>;
          setAuthorProfile(data);
          if (data.fullName) setAuthorName(data.fullName);
          if (data.photoURL) setAuthorPhoto(data.photoURL);
        }
      } catch {
        // Keep fallback silently
      }
    };

    loadAuthor();
    return () => {
      mounted = false;
    };
  }, [item, ownerUid, activeUid, currentUser, currentUserProfile]);

  // Fetch Related Shorts dynamically (Firestore + localStorage + tabItems fallback)
  useEffect(() => {
    let mounted = true;
    const loadRelated = async () => {
      setLoadingRelated(true);
      const colName = getCollectionNameFromTab(subTab || 'Shorts');
      const mergedMap = new Map<string, any>();

      if (Array.isArray(relatedFallbackItems)) {
        relatedFallbackItems.forEach((entry) => {
          if (entry?.id && entry.id !== item?.id) {
            mergedMap.set(entry.id, entry);
          }
        });
      }

      if (ownerUid) {
        const local = getLocalItems(ownerUid, colName);
        local.forEach((entry) => {
          if (entry?.id && entry.id !== item?.id) {
            mergedMap.set(entry.id, entry);
          }
        });

        try {
          const q = query(collection(db, 'users', ownerUid, colName));
          const snap = await getDocs(q);
          snap.docs.forEach((d) => {
            if (d.id !== item?.id) {
              mergedMap.set(d.id, { id: d.id, ...d.data() });
            }
          });
        } catch {
          // Local and fallback items remain available
        }
      }

      const list = Array.from(mergedMap.values())
        .sort((a, b) => {
          const aMs = parseDate(a?.publishedAt || a?.createdAt)?.getTime() ?? 0;
          const bMs = parseDate(b?.publishedAt || b?.createdAt)?.getTime() ?? 0;
          return bMs - aMs;
        })
        .slice(0, 10);

      if (mounted) {
        setRelatedShorts(list);
        setLoadingRelated(false);
      }
    };

    loadRelated();
    return () => {
      mounted = false;
    };
  }, [item?.id, ownerUid, subTab, relatedFallbackItems]);

  // Sync fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Close Author modal on Escape
  useEffect(() => {
    if (!showAuthorModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAuthorModal(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showAuthorModal]);

  const togglePlayPause = useCallback(() => {
    const video = videoElRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoElRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && video.volume === 0) {
      video.volume = 0.7;
      setVolume(0.7);
    }
  }, []);

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVol = parseFloat(e.target.value);
    const video = videoElRef.current;
    if (video) {
      video.volume = nextVol;
      video.muted = nextVol === 0;
    }
    setVolume(nextVol);
    setIsMuted(nextVol === 0);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = parseFloat(e.target.value);
    const video = videoElRef.current;
    if (video) {
      video.currentTime = nextTime;
    }
    setCurrentTime(nextTime);
  };

  const handleSpeedChange = (speed: number) => {
    const video = videoElRef.current;
    if (video) {
      video.playbackRate = speed;
    }
    setPlaybackRate(speed);
    setShowSpeedMenu(false);
  };

  const toggleFullscreen = async () => {
    const container = playerContainerRef.current;
    if (!container) return;
    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  // Published & Edited strings (show Edited ONLY when genuinely edited)
  const { publishedText, editedText } = useMemo(
    () => getPublishedAndEditedDateTime(item),
    [item]
  );

  // Description formatting
  const rawDescription = useMemo(() => {
    return stripMarkupForPlainDesc(item?.description || item?.document || '');
  }, [item?.description, item?.document]);

  const renderTitleWithHashtags = (titleText: string) => {
    const value = titleText || 'Untitled Short';
    const parts = value.split(/(#[a-zA-Z0-9_]+)/g);
    return parts.map((part, idx) => {
      if (/^#[a-zA-Z0-9_]+$/.test(part)) {
        const cleanTag = part.slice(1);
        return (
          <button
            key={`title-tag-${idx}`}
            type="button"
            onClick={() => onSelectTag?.(cleanTag)}
            className="text-[#2563EB] dark:text-[#60A5FA] hover:underline font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded"
          >
            {part}
          </button>
        );
      }
      return <React.Fragment key={`title-txt-${idx}`}>{part}</React.Fragment>;
    });
  };

  const renderDescriptionTokens = (text: string) => {
    if (!text) return null;
    const lines = text.split('\n');
    const tokenRegex = /(https?:\/\/[^\s]+|#[a-zA-Z0-9_]+)/g;

    return lines.map((line, lineIdx) => {
      if (!line.trim()) {
        return <div key={`br-${lineIdx}`} className="h-2.5" />;
      }

      const parts = line.split(tokenRegex);
      return (
        <p key={`ln-${lineIdx}`} className="leading-relaxed">
          {parts.map((part, pIdx) => {
            if (!part) return null;
            if (/^https?:\/\//i.test(part) && isSafeExternalHttpUrl(part)) {
              return (
                <a
                  key={`url-${lineIdx}-${pIdx}`}
                  href={part}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#2563EB] dark:text-[#60A5FA] hover:underline break-all font-medium"
                >
                  {part}
                </a>
              );
            }
            if (/^#[a-zA-Z0-9_]+$/.test(part)) {
              const cleanTag = part.slice(1);
              return (
                <button
                  key={`tag-${lineIdx}-${pIdx}`}
                  type="button"
                  onClick={() => onSelectTag?.(cleanTag)}
                  className="text-[#2563EB] dark:text-[#60A5FA] hover:underline font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded"
                >
                  {part}
                </button>
              );
            }
            return <React.Fragment key={`txt-${lineIdx}-${pIdx}`}>{part}</React.Fragment>;
          })}
        </p>
      );
    });
  };

  const handleSelectRelated = (relItem: any) => {
    onSelectShort(relItem);
    if (containerTopRef.current) {
      containerTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyShortLink = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    const targetUrl = item?.id
      ? `${origin}${pathname}?tab=${encodeURIComponent(subTab || 'Shorts')}&item=${encodeURIComponent(item.id)}`
      : videoUrl || (typeof window !== 'undefined' ? window.location.href : '');

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(targetUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = targetUrl;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedLinkToast(true);
      setActionFeedback('Short link copied to clipboard.');
      setTimeout(() => {
        setCopiedLinkToast(false);
        setShowMoreMenu(false);
      }, 900);
      setTimeout(() => setActionFeedback(null), 2800);
    } catch {
      setShowMoreMenu(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reportSubmitting) return;
    setReportSubmitting(true);
    try {
      await logActivity({
        userId: activeUid || 'anonymous',
        action: 'UPDATE',
        category: 'Shorts',
        title: `Reported Short "${item?.title || 'Untitled'}"`,
        details: `${reportReason}${reportNotes.trim() ? ` — ${reportNotes.trim()}` : ''}`,
        section: item?.section,
        status: 'info'
      }).catch(() => {});

      setShowReportModal(false);
      setReportNotes('');
      setActionFeedback('Short report submitted. Thank you for helping keep content safe.');
      setTimeout(() => setActionFeedback(null), 4000);
    } finally {
      setReportSubmitting(false);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  // 4th Action Button: More Options (⋮) Icon Only + Dark Dropdown Menu
  const moreOptionsAction = (
    <div ref={moreMenuRef} className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setShowMoreMenu((prev) => !prev);
        }}
        title="More Options"
        aria-label="More Options"
        aria-haspopup="menu"
        aria-expanded={showMoreMenu}
        className={`w-9 h-9 rounded-lg bg-transparent flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
          showMoreMenu
            ? 'text-[#2563EB] dark:text-[#60A5FA]'
            : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
        }`}
      >
        <MoreVertical size={19} />
      </button>

      <AnimatePresence>
        {showMoreMenu && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            role="menu"
            aria-label="Short more options"
            className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2.5 w-52 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-2xl shadow-2xl p-1.5 z-40 text-xs space-y-0.5"
          >
            <button
              type="button"
              role="menuitem"
              onClick={handleCopyShortLink}
              className="w-full px-3 py-2 rounded-xl text-left font-medium text-[#111827] dark:text-[#F8FAFC] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              {copiedLinkToast ? (
                <>
                  <Check size={14} className="text-emerald-500 shrink-0" />
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    Link Copied!
                  </span>
                </>
              ) : (
                <>
                  <Copy size={14} className="text-[#64748B] dark:text-[#94A3B8] shrink-0" />
                  <span>Copy Short Link</span>
                </>
              )}
            </button>

            {videoUrl && isSafeExternalHttpUrl(videoUrl) && (
              <a
                href={videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                onClick={() => setShowMoreMenu(false)}
                className="w-full px-3 py-2 rounded-xl text-left font-medium text-[#111827] dark:text-[#F8FAFC] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <ExternalLink size={14} className="text-[#64748B] dark:text-[#94A3B8] shrink-0" />
                <span>Open Original Link</span>
              </a>
            )}

            {canEdit && onEdit && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowMoreMenu(false);
                  onEdit(item);
                }}
                className="w-full px-3 py-2 rounded-xl text-left font-medium text-[#111827] dark:text-[#F8FAFC] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Pencil size={14} className="text-[#3B82F6] shrink-0" />
                <span>Edit Short</span>
              </button>
            )}

            {canDelete && onDelete && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowMoreMenu(false);
                  onDelete(item);
                }}
                className="w-full px-3 py-2 rounded-xl text-left font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Trash2 size={14} className="shrink-0" />
                <span>Delete Short</span>
              </button>
            )}

            <div className="my-1 border-t border-[#E5E7EB] dark:border-[#1E293B]" role="separator" />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setShowMoreMenu(false);
                setShowReportModal(true);
              }}
              className="w-full px-3 py-2 rounded-xl text-left font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-amber-600 dark:hover:text-amber-400 hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <Flag size={14} className="shrink-0" />
              <span>Report Short</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <section
      ref={containerTopRef}
      aria-label="Shorts View Section"
      className="w-full max-w-7xl mx-auto pb-10"
    >
      {/* Subtle Feedback Banner */}
      <AnimatePresence>
        {actionFeedback && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-2"
          >
            <span>{actionFeedback}</span>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              className="p-0.5 hover:opacity-75 cursor-pointer"
              aria-label="Dismiss notice"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Responsive Two-Column Desktop / Single-Column Mobile & Tablet Grid */}
      <motion.div
        key={item?.id || 'shorts-watch'}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start"
      >
        {/* SLOT 1: Main Column Top — 9:16 Centered Player, Title, Author & Date/Time, 3 Icon-Only Buttons, Description */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {/* Vertical 9:16 Shorts Embed / Video Player — Centered & Proportionally Sized */}
          <div className="w-full flex justify-center">
            <div
              ref={playerContainerRef}
              className="relative w-full max-w-[300px] sm:max-w-[340px] lg:max-w-[360px] aspect-[9/16] rounded-2xl overflow-hidden border border-[#E5E7EB] dark:border-[#1E293B] bg-[#020617] shadow-lg group"
            >
              {isDirectStream && !videoLoadError ? (
                <>
                  <video
                    ref={videoElRef}
                    src={videoUrl}
                    poster={posterThumbnail}
                    autoPlay={false}
                    playsInline
                    preload="metadata"
                    onClick={togglePlayPause}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                    onTimeUpdate={() => {
                      if (videoElRef.current) setCurrentTime(videoElRef.current.currentTime);
                    }}
                    onLoadedMetadata={() => {
                      if (videoElRef.current) setDuration(videoElRef.current.duration || 0);
                    }}
                    onError={() => setVideoLoadError(true)}
                    className="w-full h-full object-contain bg-black cursor-pointer"
                  />

                  {!isPlaying && (
                    <button
                      type="button"
                      onClick={togglePlayPause}
                      aria-label="Play Short"
                      className="absolute inset-0 flex items-center justify-center bg-slate-950/30 hover:bg-slate-950/20 transition-colors cursor-pointer"
                    >
                      <span className="w-14 h-14 rounded-full bg-[#2563EB]/95 hover:bg-[#3B82F6] text-white flex items-center justify-center shadow-2xl transition-transform duration-200 hover:scale-105">
                        <Play size={24} className="fill-white ml-0.5" />
                      </span>
                    </button>
                  )}

                  {/* Standard Player Controls Overlay */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/75 to-transparent px-3 pt-8 pb-2.5 flex flex-col gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100 transition-opacity duration-200">
                    <div className="relative flex items-center">
                      <input
                        type="range"
                        min={0}
                        max={duration || 0}
                        step={0.1}
                        value={currentTime}
                        onChange={handleSeek}
                        aria-label="Short playback timeline"
                        className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-[#3B82F6]"
                        style={{
                          background: `linear-gradient(to right, #3B82F6 ${progressPct}%, rgba(148, 163, 184, 0.35) ${progressPct}%)`
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-1.5 text-white">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <button
                          type="button"
                          onClick={togglePlayPause}
                          title={isPlaying ? 'Pause' : 'Play'}
                          aria-label={isPlaying ? 'Pause' : 'Play'}
                          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                        >
                          {isPlaying ? <Pause size={16} /> : <Play size={16} className="fill-white" />}
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={toggleMute}
                            title={isMuted ? 'Unmute' : 'Mute'}
                            aria-label={isMuted ? 'Unmute' : 'Mute'}
                            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                          >
                            {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
                          </button>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={isMuted ? 0 : volume}
                            onChange={handleVolumeChange}
                            aria-label="Volume"
                            className="hidden sm:block w-14 h-1 rounded-full appearance-none cursor-pointer accent-[#3B82F6] bg-white/30"
                          />
                        </div>

                        <span className="text-[11px] font-medium text-slate-200 tabular-nums whitespace-nowrap">
                          {formatPlayerTime(currentTime)} / {formatPlayerTime(duration)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 relative">
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setShowSpeedMenu((prev) => !prev)}
                            title="Playback speed"
                            aria-label={`Playback speed ${playbackRate}x`}
                            className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                          >
                            {playbackRate}x
                          </button>
                          {showSpeedMenu && (
                            <div className="absolute right-0 bottom-full mb-2 w-24 rounded-xl bg-[#111827] border border-[#374151] p-1 shadow-xl z-30 flex flex-col">
                              {SPEED_OPTIONS.map((spd) => (
                                <button
                                  key={spd}
                                  type="button"
                                  onClick={() => handleSpeedChange(spd)}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs text-left font-medium tabular-nums cursor-pointer transition-colors ${
                                    playbackRate === spd
                                      ? 'bg-[#2563EB] text-white'
                                      : 'text-slate-200 hover:bg-[#1F2937]'
                                  }`}
                                >
                                  {spd}x
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={toggleFullscreen}
                          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                          aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                        >
                          {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              ) : embedUrl && !videoLoadError ? (
                <iframe
                  src={embedUrl}
                  title={item?.title || 'Embedded Short player'}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  onError={() => setVideoLoadError(true)}
                />
              ) : (
                <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
                  <img
                    src={posterThumbnail}
                    alt={item?.title || 'Short thumbnail'}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const fallback = getCategoryThumbnailSvg(
                        subTab || 'Shorts',
                        item?.title || 'Short',
                        item?.id || ''
                      );
                      if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
                    }}
                    className="w-full h-full object-cover opacity-50"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/30 flex flex-col items-center justify-center p-5 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs flex items-center justify-center text-white">
                      <VideoIcon size={22} />
                    </div>
                    <div className="space-y-1 max-w-xs">
                      <p className="text-sm font-semibold text-white">
                        {videoLoadError
                          ? 'Unable to load Short video'
                          : videoUrl
                          ? `External Short (${getVideoDomain(videoUrl)})`
                          : 'No Short video available'}
                      </p>
                      <p className="text-xs text-slate-300">
                        {videoUrl
                          ? 'Open the source stream directly in a new tab.'
                          : 'No playable video URL is attached to this Short.'}
                      </p>
                    </div>
                    {videoUrl && isSafeExternalHttpUrl(videoUrl) && (
                      <a
                        href={videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors"
                      >
                        <span>Open Short Stream</span>
                        <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Shorts Title with natural wrapping & interactive #hashtags */}
          <div className="pt-1">
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-[#111827] dark:text-[#F8FAFC] leading-snug break-words">
              {renderTitleWithHashtags(item?.title || 'Untitled Short')}
            </h2>
          </div>

          {/* Text-Only Author, Published & Edited Info (NO Avatar, NO Image, NO Icon) */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setShowAuthorModal(true)}
              aria-label={`View ${authorName} profile`}
              className="text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer text-left rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              By {authorName}
            </button>
            {(publishedText || editedText) && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                {publishedText && <span>Published: {publishedText}</span>}
                {publishedText && editedText && <span aria-hidden="true">&middot;</span>}
                {editedText && <span>Edited: {editedText}</span>}
              </div>
            )}
          </div>

          {/* Four Transparent Icon-Only Action Buttons: Like, React, Share, More */}
          <LikeReactShareBar
            item={item}
            subTab={subTab}
            itemTitle={item?.title}
            iconOnly={true}
            menuPlacement="bottom"
            extraAction={moreOptionsAction}
          />

          {/* Shorts Description with Clickable URLs & Hashtags */}
          {rawDescription && (
            <div className="py-3 space-y-3 border-b border-[#E5E7EB] dark:border-[#1E293B]">
              <div className="text-xs sm:text-sm text-[#374151] dark:text-[#CBD5E1] space-y-1.5 break-words">
                {renderDescriptionTokens(rawDescription)}
              </div>
            </div>
          )}

          {/* View Contents Tags Section */}
          <ContentTagsSection
            tags={item?.tags}
            currentItemId={item?.id}
            userId={currentUser?.uid}
            fallbackItems={relatedFallbackItems}
            onSelectTag={onSelectTag}
            onNavigateToTagsPage={onNavigateToTagsPage}
            onSelectRelatedItem={(rel) => {
              if (rel.colName === getCollectionNameFromTab(subTab)) {
                onSelectShort(rel.rawItem);
              } else {
                onNavigateToTagsPage?.();
              }
            }}
          />
        </div>

        {/* SLOT 2: Right Sidebar on Desktop, Below Description & Above Comments on Mobile/Tablet */}
        <aside
          aria-label="Related Shorts"
          className="lg:col-span-4 lg:row-span-2 lg:col-start-9 lg:row-start-1 min-w-0 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E7EB] dark:border-[#1E293B]">
            <h3 className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
              Related Shorts
            </h3>
            {!loadingRelated && relatedShorts.length > 0 && (
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                {relatedShorts.length}
              </span>
            )}
          </div>

          {loadingRelated ? (
            <div className="py-8 flex items-center justify-center text-xs text-[#64748B] dark:text-[#94A3B8] gap-2">
              <Loader2 size={15} className="animate-spin text-[#3B82F6]" />
              <span>Loading related shorts...</span>
            </div>
          ) : relatedShorts.length === 0 ? (
            <div className="p-5 rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#1E293B] text-center space-y-1.5">
              <Film size={20} className="mx-auto text-[#9CA3AF] dark:text-[#64748B]" />
              <p className="text-xs font-semibold text-[#374151] dark:text-[#CBD5E1]">
                No related shorts yet
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                More uploaded shorts will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {relatedShorts.map((rel) => {
                const relUrl = resolveRawShortUrl(rel);
                const relThumb =
                  getVideoThumbnail(
                    relUrl,
                    rel.coverPhoto || rel.thumbnail || rel.thumbnailUrl
                  ) ||
                  getCategoryThumbnailSvg(
                    subTab || 'Shorts',
                    rel.title || 'Short',
                    rel.id || ''
                  );
                const relAuthor =
                  rel._ownerName || rel.ownerName || authorName || 'Creator';
                const relDate = formatShortDate(rel.publishedAt || rel.createdAt || rel.date);

                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => handleSelectRelated(rel)}
                    className="w-full text-left flex items-start gap-3 p-2 -mx-2 rounded-xl hover:bg-[#F3F4F6] dark:hover:bg-[#111827] transition-colors duration-200 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  >
                    {/* Vertical 9:16 Thumbnail */}
                    <div className="relative w-16 sm:w-[72px] aspect-[9/16] rounded-lg overflow-hidden bg-slate-900 border border-[#E5E7EB] dark:border-[#1E293B] shrink-0">
                      <img
                        src={relThumb}
                        alt={rel.title || 'Related short thumbnail'}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const fb = getCategoryThumbnailSvg(
                            subTab || 'Shorts',
                            rel.title || 'Short',
                            rel.id || ''
                          );
                          if (e.currentTarget.src !== fb) e.currentTarget.src = fb;
                        }}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                      {rel.duration && (
                        <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-slate-950/85 text-white text-[10px] font-semibold tabular-nums">
                          {rel.duration}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1 py-0.5">
                      <h4 className="text-xs sm:text-[13px] font-semibold text-[#111827] dark:text-[#F8FAFC] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors line-clamp-2 leading-snug">
                        {rel.title || 'Untitled Short'}
                      </h4>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                        {relAuthor}
                      </p>
                      {relDate && (
                        <p className="text-[11px] text-[#64748B] dark:text-[#64748B] tabular-nums">
                          {relDate}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* SLOT 3: Left Column Bottom (Desktop) / Below Related Shorts (Mobile & Tablet) — Comments */}
        <div className="lg:col-span-8 lg:col-start-1 min-w-0">
          <CommentsSection
            item={item}
            subTab={subTab}
            currentUser={currentUser}
            currentUserProfile={currentUserProfile}
            hideAvatars={false}
            className="mt-0 pt-2 border-t-0"
          />
        </div>
      </motion.div>

      {/* Author Profile Modal */}
      <AnimatePresence>
        {showAuthorModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowAuthorModal(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Author Profile"
            className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.18 }}
              className="relative bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl text-center"
            >
              <button
                type="button"
                onClick={() => setShowAuthorModal(false)}
                aria-label="Close author profile"
                className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>

              {authorPhoto ? (
                <img
                  src={authorPhoto}
                  alt={authorName}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-full object-cover mx-auto border border-[#E5E7EB] dark:border-[#334155]"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#1E293B] text-[#F8FAFC] flex items-center justify-center mx-auto text-lg font-bold border border-[#334155]">
                  {getAuthorInitials(authorName)}
                </div>
              )}

              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
                  {authorName}
                </h3>
                {authorProfile?.username && (
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    @{authorProfile.username}
                  </p>
                )}
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] pt-1">
                  {(authorProfile as any)?.headline ||
                    (authorProfile as any)?.bio ||
                    'Shorts Creator & Contributor'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowAuthorModal(false)}
                className="w-full py-2 bg-[#F3F4F6] dark:bg-[#1F2937] hover:bg-[#E5E7EB] dark:hover:bg-[#374151] text-[#111827] dark:text-[#F8FAFC] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report Short Dialog */}
      <AnimatePresence>
        {showReportModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget && !reportSubmitting) {
                setShowReportModal(false);
              }
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Report Short"
            className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.form
              onSubmit={handleSubmitReport}
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-md bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] rounded-2xl shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Flag size={18} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
                      Report Short
                    </h4>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate max-w-[240px]">
                      {item?.title || 'Untitled Short'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  disabled={reportSubmitting}
                  aria-label="Close report dialog"
                  className="p-1.5 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#111827] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-2">
                {REPORT_REASONS.map((reason) => (
                  <label
                    key={reason}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                      reportReason === reason
                        ? 'border-[#3B82F6] bg-[#EFF6FF] dark:bg-[#2563EB]/15 text-[#111827] dark:text-[#F8FAFC] font-semibold'
                        : 'border-[#E5E7EB] dark:border-[#374151] bg-[#F9FAFB] dark:bg-[#111827] text-[#374151] dark:text-[#CBD5E1]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="short-report-reason"
                      value={reason}
                      checked={reportReason === reason}
                      onChange={() => setReportReason(reason)}
                      className="accent-[#2563EB]"
                    />
                    <span>{reason}</span>
                  </label>
                ))}
              </div>

              <textarea
                value={reportNotes}
                onChange={(e) => setReportNotes(e.target.value)}
                rows={2}
                placeholder="Additional details (optional)..."
                className="w-full px-3 py-2 text-xs bg-[#F9FAFB] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] rounded-xl text-[#111827] dark:text-[#F8FAFC] placeholder:text-[#9CA3AF] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#3B82F6] resize-none"
              />

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1">
                  <AlertCircle size={12} />
                  <span>Logged to activity review</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    disabled={reportSubmitting}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-[#111827] dark:text-[#F8FAFC] bg-[#F3F4F6] dark:bg-[#111827] hover:bg-[#E5E7EB] dark:hover:bg-[#273449] border border-[#E5E7EB] dark:border-[#374151] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reportSubmitting}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer flex items-center gap-1.5"
                  >
                    {reportSubmitting && <Loader2 size={13} className="animate-spin" />}
                    <span>Submit Report</span>
                  </button>
                </div>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
