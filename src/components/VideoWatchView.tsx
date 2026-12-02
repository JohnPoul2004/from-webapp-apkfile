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
  X,
  Film,
  Loader2,
  AlertCircle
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

interface VideoWatchViewProps {
  item: any;
  subTab: SubTab;
  currentUser?: any;
  currentUserProfile?: UserProfile | null;
  relatedFallbackItems?: any[];
  onSelectVideo: (videoItem: any) => void;
  onEdit?: (videoItem: any) => void;
  onDelete?: (videoItem: any) => void;
  onSelectTag?: (tag: string) => void;
  onNavigateToTagsPage?: (tag?: string) => void;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

const REPORT_REASONS = [
  'Broken or unplayable video stream',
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

const stripMarkupForPlainDesc = (raw: string): string => {
  if (!raw) return '';
  return raw
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/gi, '$2')
    .replace(/<[^>]*>/g, '')
    .trim();
};

export default function VideoWatchView({
  item,
  subTab,
  currentUser,
  currentUserProfile,
  relatedFallbackItems = [],
  onSelectVideo,
  onEdit,
  onDelete,
  onSelectTag,
  onNavigateToTagsPage
}: VideoWatchViewProps) {
  const containerTopRef = useRef<HTMLDivElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  // Player states (direct HTML5 video)
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [videoLoadError, setVideoLoadError] = useState(false);

  // More dropdown & Report modal
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [copiedLinkToast, setCopiedLinkToast] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportNotes, setReportNotes] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Author & Related videos
  const [authorName, setAuthorName] = useState<string>(
    item?._ownerName || item?.ownerName || 'Creator'
  );
  const [relatedVideos, setRelatedVideos] = useState<any[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(true);

  const activeUid = currentUser?.uid || auth.currentUser?.uid;
  const activeEmail = currentUser?.email || auth.currentUser?.email;
  const collabRole = getUserCollaborationRole(item, activeEmail, activeUid) || 'Owner';
  const canEdit = collabRole === 'Owner' || collabRole === 'Editor';
  const canDelete = collabRole === 'Owner';

  const videoUrl = String(
    item?.videoUrl || item?.url || item?.mediaLink || item?.embedUrl || ''
  ).trim();
  const isDirectStream = useMemo(() => isDirectVideoUrl(videoUrl), [videoUrl]);
  const embedUrl = useMemo(() => getEmbedUrl(videoUrl), [videoUrl]);

  const posterThumbnail = useMemo(() => {
    return (
      getVideoThumbnail(videoUrl, item?.coverPhoto) ||
      item?.coverPhoto ||
      item?.thumbnail ||
      item?.thumbnailUrl ||
      getCategoryThumbnailSvg(subTab || 'Videos', item?.title || 'Video', item?.id || '')
    );
  }, [videoUrl, item, subTab]);

  // Reset transient UI states when switching videos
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
  }, [item?.id]);

  // Resolve Author Name
  useEffect(() => {
    let mounted = true;
    const ownerUid =
      item?._ownerUid || item?.ownerUid || item?.userId || item?.ownerId || activeUid || '';

    const fallbackName =
      item?._ownerName ||
      item?.ownerName ||
      (ownerUid === activeUid
        ? currentUserProfile?.fullName ||
          currentUser?.displayName ||
          currentUser?.email?.split('@')[0]
        : '') ||
      'Creator';

    setAuthorName(fallbackName);

    if (!ownerUid) return;

    const loadAuthor = async () => {
      try {
        const snap = await getDoc(doc(db, 'users', ownerUid));
        if (snap.exists() && mounted) {
          const data = snap.data() as Partial<UserProfile>;
          if (data.fullName) {
            setAuthorName(data.fullName);
          }
        }
      } catch {
        // Keep fallback name silently
      }
    };

    loadAuthor();
    return () => {
      mounted = false;
    };
  }, [item, activeUid, currentUser, currentUserProfile]);

  // Fetch Related Videos (Firestore + local storage + fallback tabItems)
  useEffect(() => {
    let mounted = true;
    const loadRelated = async () => {
      setLoadingRelated(true);
      const ownerUid =
        item?._ownerUid || item?.ownerUid || item?.userId || item?.ownerId || activeUid;
      const colName = getCollectionNameFromTab(subTab || 'Videos');
      const mergedMap = new Map<string, any>();

      if (Array.isArray(relatedFallbackItems)) {
        relatedFallbackItems.forEach((v) => {
          if (v?.id && v.id !== item?.id) {
            mergedMap.set(v.id, v);
          }
        });
      }

      if (ownerUid) {
        const local = getLocalItems(ownerUid, colName);
        local.forEach((v) => {
          if (v?.id && v.id !== item?.id) {
            mergedMap.set(v.id, v);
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
          // Local & fallback items remain available
        }
      }

      const list = Array.from(mergedMap.values())
        .sort((a, b) => {
          const aMs = parseDate(a?.createdAt || a?.publishedAt)?.getTime() ?? 0;
          const bMs = parseDate(b?.createdAt || b?.publishedAt)?.getTime() ?? 0;
          return bMs - aMs;
        })
        .slice(0, 8);

      if (mounted) {
        setRelatedVideos(list);
        setLoadingRelated(false);
      }
    };

    loadRelated();
    return () => {
      mounted = false;
    };
  }, [item?.id, item?._ownerUid, item?.ownerUid, item?.userId, activeUid, subTab, relatedFallbackItems]);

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

  // Fullscreen sync
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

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

  // Description processing
  const rawDescription = useMemo(() => {
    return stripMarkupForPlainDesc(item?.description || item?.document || '');
  }, [item?.description, item?.document]);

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
            if (/^https?:\/\//i.test(part)) {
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
                  className="text-[#2563EB] dark:text-[#60A5FA] hover:underline font-medium cursor-pointer"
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
    onSelectVideo(relItem);
    if (containerTopRef.current) {
      containerTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyVideoLink = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    const targetUrl = item?.id
      ? `${origin}${pathname}?tab=${encodeURIComponent(subTab || 'Videos')}&item=${encodeURIComponent(item.id)}`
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
      setActionFeedback('Video link copied to clipboard.');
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
        category: 'Videos',
        title: `Reported Video "${item?.title || 'Untitled'}"`,
        details: `${reportReason}${reportNotes.trim() ? ` — ${reportNotes.trim()}` : ''}`,
        section: item?.section,
        status: 'info'
      }).catch(() => {});

      setShowReportModal(false);
      setReportNotes('');
      setActionFeedback('Video report submitted. Thank you for helping keep content safe.');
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
            aria-label="Video more options"
            className="absolute left-0 sm:left-auto sm:right-0 bottom-full mb-2.5 w-52 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-2xl shadow-2xl p-1.5 z-40 text-xs space-y-0.5"
          >
            <button
              type="button"
              role="menuitem"
              onClick={handleCopyVideoLink}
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
                  <span>Copy Video Link</span>
                </>
              )}
            </button>

            {videoUrl && (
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
                <span>Edit Video</span>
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
                <span>Delete Video</span>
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
              <span>Report Video</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <section
      ref={containerTopRef}
      aria-label="Video View Section"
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

      {/* Main Responsive Two-Column Cinema Layout */}
      <motion.div
        key={item?.id || 'video-watch'}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start"
      >
        {/* SLOT 1: Left Primary Column Top — Video Embed, Title, Author & Dates, 4 Icon Buttons, Description */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {/* 16:9 Responsive Video Embed / Player */}
          <div
            ref={playerContainerRef}
            className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#E5E7EB] dark:border-[#1E293B] bg-[#020617] shadow-md group"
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
                    aria-label="Play video"
                    className="absolute inset-0 flex items-center justify-center bg-slate-950/30 hover:bg-slate-950/20 transition-colors cursor-pointer"
                  >
                    <span className="w-16 h-16 rounded-full bg-[#2563EB]/95 hover:bg-[#3B82F6] text-white flex items-center justify-center shadow-2xl transition-transform duration-200 hover:scale-105">
                      <Play size={26} className="fill-white ml-1" />
                    </span>
                  </button>
                )}

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/75 to-transparent px-3 sm:px-4 pt-8 pb-2.5 flex flex-col gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100 transition-opacity duration-200">
                  <div className="relative flex items-center">
                    <input
                      type="range"
                      min={0}
                      max={duration || 0}
                      step={0.1}
                      value={currentTime}
                      onChange={handleSeek}
                      aria-label="Video playback timeline"
                      className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-[#3B82F6]"
                      style={{
                        background: `linear-gradient(to right, #3B82F6 ${progressPct}%, rgba(148, 163, 184, 0.35) ${progressPct}%)`
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-white">
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={togglePlayPause}
                        title={isPlaying ? 'Pause' : 'Play'}
                        aria-label={isPlaying ? 'Pause' : 'Play'}
                        className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        {isPlaying ? <Pause size={17} /> : <Play size={17} className="fill-white" />}
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={toggleMute}
                          title={isMuted ? 'Unmute' : 'Mute'}
                          aria-label={isMuted ? 'Unmute' : 'Mute'}
                          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          {isMuted || volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
                        </button>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={isMuted ? 0 : volume}
                          onChange={handleVolumeChange}
                          aria-label="Volume"
                          className="hidden sm:block w-16 md:w-20 h-1 rounded-full appearance-none cursor-pointer accent-[#3B82F6] bg-white/30"
                        />
                      </div>

                      <span className="text-[11px] sm:text-xs font-medium text-slate-200 tabular-nums whitespace-nowrap">
                        {formatPlayerTime(currentTime)} / {formatPlayerTime(duration)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 relative">
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowSpeedMenu((prev) => !prev)}
                          title="Playback speed"
                          aria-label={`Playback speed ${playbackRate}x`}
                          className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer tabular-nums"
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
                        className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        {isFullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : embedUrl && !videoLoadError ? (
              <iframe
                src={embedUrl}
                title={item?.title || 'Embedded video player'}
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
                  alt={item?.title || 'Video thumbnail'}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const fallback = getCategoryThumbnailSvg(
                      subTab || 'Videos',
                      item?.title || 'Video',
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
                  <div className="space-y-1 max-w-md">
                    <p className="text-sm font-semibold text-white">
                      {videoLoadError
                        ? 'Unable to load inline video player'
                        : videoUrl
                        ? `External video source (${getVideoDomain(videoUrl)})`
                        : 'No video stream available'}
                    </p>
                    <p className="text-xs text-slate-300">
                      {videoUrl
                        ? 'Open the source stream directly in a new tab.'
                        : 'No playable video URL is attached to this item.'}
                    </p>
                  </div>
                  {videoUrl && (
                    <a
                      href={videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors"
                    >
                      <span>Open Video Stream</span>
                      <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Video Title */}
          <div className="pt-1">
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-[#111827] dark:text-[#F8FAFC] leading-snug break-words">
              {item?.title || 'Untitled Video'}
            </h2>
          </div>

          {/* Text-Only Author, Published & Edited Info (NO Avatar, NO Image, NO Icon) */}
          <div className="space-y-1">
            <p className="text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]">
              By {authorName}
            </p>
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
            extraAction={moreOptionsAction}
          />

          {/* Description Section */}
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
                onSelectVideo(rel.rawItem);
              } else {
                onNavigateToTagsPage?.();
              }
            }}
          />
        </div>

        {/* SLOT 2: Right Sidebar on Desktop, Below Description & Above Comments on Mobile/Tablet */}
        <aside
          aria-label="Related Videos"
          className="lg:col-span-4 lg:row-span-2 lg:col-start-9 lg:row-start-1 min-w-0 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E7EB] dark:border-[#1E293B]">
            <h3 className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
              Related Videos
            </h3>
            {!loadingRelated && relatedVideos.length > 0 && (
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                {relatedVideos.length}
              </span>
            )}
          </div>

          {loadingRelated ? (
            <div className="py-8 flex items-center justify-center text-xs text-[#64748B] dark:text-[#94A3B8] gap-2">
              <Loader2 size={15} className="animate-spin text-[#3B82F6]" />
              <span>Loading related videos...</span>
            </div>
          ) : relatedVideos.length === 0 ? (
            <div className="p-5 rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#1E293B] text-center space-y-1.5">
              <Film size={20} className="mx-auto text-[#9CA3AF] dark:text-[#64748B]" />
              <p className="text-xs font-semibold text-[#374151] dark:text-[#CBD5E1]">
                No related videos yet
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                More uploaded videos will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {relatedVideos.map((rel) => {
                const relThumb =
                  getVideoThumbnail(
                    rel.videoUrl || rel.url || rel.mediaLink,
                    rel.coverPhoto || rel.thumbnail || rel.thumbnailUrl
                  ) ||
                  getCategoryThumbnailSvg(
                    subTab || 'Videos',
                    rel.title || 'Video',
                    rel.id || ''
                  );
                const relAuthor =
                  rel._ownerName || rel.ownerName || authorName || 'Creator';
                const relDate = getRelativeTime(rel.publishedAt || rel.createdAt || rel.date);

                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => handleSelectRelated(rel)}
                    className="w-full text-left flex items-start gap-3 p-2 -mx-2 rounded-xl hover:bg-[#F3F4F6] dark:hover:bg-[#111827] transition-colors duration-200 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  >
                    <div className="relative w-32 sm:w-36 aspect-video rounded-lg overflow-hidden bg-slate-900 border border-[#E5E7EB] dark:border-[#1E293B] shrink-0">
                      <img
                        src={relThumb}
                        alt={rel.title || 'Related video thumbnail'}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const fb = getCategoryThumbnailSvg(
                            subTab || 'Videos',
                            rel.title || 'Video',
                            rel.id || ''
                          );
                          if (e.currentTarget.src !== fb) e.currentTarget.src = fb;
                        }}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                      {rel.duration && (
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-950/85 text-white text-[10px] font-semibold tabular-nums">
                          {rel.duration}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1 py-0.5">
                      <h4 className="text-xs sm:text-[13px] font-semibold text-[#111827] dark:text-[#F8FAFC] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors line-clamp-2 leading-snug">
                        {rel.title || 'Untitled Video'}
                      </h4>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                        {relAuthor}
                      </p>
                      {(rel.views !== undefined || relDate) && (
                        <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] dark:text-[#64748B] tabular-nums flex-wrap">
                          {rel.views !== undefined && (
                            <span>{Number(rel.views || 0).toLocaleString()} views</span>
                          )}
                          {rel.views !== undefined && relDate && (
                            <span aria-hidden="true">&middot;</span>
                          )}
                          {relDate && <span>{relDate}</span>}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* SLOT 3: Left Column Bottom (Desktop) / Below Related Videos (Mobile & Tablet) — Comments */}
        <div className="lg:col-span-8 lg:col-start-1 min-w-0">
          <CommentsSection
            item={item}
            subTab={subTab}
            currentUser={currentUser}
            currentUserProfile={currentUserProfile}
            className="mt-0 pt-2 border-t-0"
          />
        </div>
      </motion.div>

      {/* Report Video Dialog */}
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
            aria-label="Report Video"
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
                      Report Video
                    </h4>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate max-w-[240px]">
                      {item?.title || 'Untitled Video'}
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
                      name="report-reason"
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
