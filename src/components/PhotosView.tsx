import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  MoreVertical,
  Eye,
  Pencil,
  Copy,
  Check,
  Download,
  Flag,
  Trash2,
  X,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  LayoutList,
  Film
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, doc, getDoc, getDocs, query } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { SubTab, UserProfile } from '../types';
import { parseDate, getRelativeTime, getPublishedAndEditedDateTime } from '../utils/dateHelper';
import { getLocalItems } from '../utils/firestoreHelper';
import { getUserCollaborationRole } from '../utils/collaborationHelper';
import { logActivity } from '../utils/activityLogger';
import { getCategoryThumbnailSvg } from './TopContentBreakdownWidget';
import LikeReactShareBar from './LikeReactShareBar';
import CommentsSection, { getCollectionNameFromTab } from './CommentsSection';
import ContentTagsSection from './ContentTagsSection';

interface PhotosViewProps {
  item: any;
  subTab: SubTab;
  currentUser?: any;
  currentUserProfile?: UserProfile | null;
  relatedFallbackItems?: any[];
  onSelectPhoto: (photoItem: any) => void;
  onEdit?: (photoItem: any) => void;
  onDelete?: (photoItem: any) => void;
  onSelectTag?: (tag: string) => void;
  onNavigateToTagsPage?: (tag?: string) => void;
}

const REPORT_REASONS = [
  'Broken or corrupted image asset',
  'Misleading title or description',
  'Copyright or attribution concern',
  'Inappropriate or policy-violating content',
  'Other issue'
];

const formatCompactDate = (rawDate: any): string => {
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

const isSafeMediaUrl = (url: string): boolean => {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (/^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const isSafeExternalLink = (url: string): boolean => {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const resolvePrimaryPhoto = (photoRecord: any): string => {
  if (!photoRecord) return '';
  const candidates = [
    photoRecord.coverPhoto,
    photoRecord.photo,
    photoRecord.photoUrl,
    photoRecord.imageUrl,
    photoRecord.image,
    photoRecord.mediaUrl,
    photoRecord.thumbnail,
    photoRecord.thumbnailUrl,
    Array.isArray(photoRecord.photos) ? photoRecord.photos[0] : '',
    Array.isArray(photoRecord.otherPhoto)
      ? typeof photoRecord.otherPhoto[0] === 'object'
        ? photoRecord.otherPhoto[0]?.photo
        : photoRecord.otherPhoto[0]
      : ''
  ];
  for (const cand of candidates) {
    if (typeof cand === 'string' && cand.trim()) {
      return cand.trim();
    }
  }
  return '';
};

const stripMarkupForDescription = (raw: string): string => {
  if (!raw) return '';
  return raw
    .replace(/\[embed:slideshow-photos[^\]]*\]/gi, '')
    .replace(/\[slideshow-photos\]/gi, '')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<p[^>]*>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .trim();
};

export default function PhotosView({
  item,
  subTab,
  currentUser,
  currentUserProfile,
  relatedFallbackItems = [],
  onSelectPhoto,
  onEdit,
  onDelete,
  onSelectTag,
  onNavigateToTagsPage
}: PhotosViewProps) {
  const containerTopRef = useRef<HTMLDivElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  const mainPhotoUrl = useMemo(() => resolvePrimaryPhoto(item), [item]);
  const [imageStatus, setImageStatus] = useState<'loading' | 'loaded' | 'error'>(
    mainPhotoUrl ? 'loading' : 'error'
  );

  // Gallery items (Scroll vs Slideshow)
  const [galleryMode, setGalleryMode] = useState<'scroll' | 'slideshow'>('scroll');
  const [slideshowIndex, setSlideshowIndex] = useState(0);

  // Description, More dropdown & Modals
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [copiedLinkToast, setCopiedLinkToast] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showAuthorProfileModal, setShowAuthorProfileModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);

  // Report state
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportNotes, setReportNotes] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);

  // Author & Related Photos
  const [authorName, setAuthorName] = useState<string>(
    item?._ownerName || item?.ownerName || 'Photographer'
  );
  const [authorProfile, setAuthorProfile] = useState<Partial<UserProfile> | null>(null);
  const [relatedPhotos, setRelatedPhotos] = useState<any[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(true);

  const activeUid = currentUser?.uid || auth.currentUser?.uid;
  const activeEmail = currentUser?.email || auth.currentUser?.email;
  const collabRole = getUserCollaborationRole(item, activeEmail, activeUid) || 'Owner';
  const canEdit = collabRole === 'Owner' || collabRole === 'Editor';
  const canDelete = collabRole === 'Owner';

  // Build gallery items list strictly from otherPhoto (with main photo fallback)
  const galleryItems = useMemo(() => {
    const list: Array<{ id: string; src: string; title?: string; description?: string }> = [];
    if (Array.isArray(item?.otherPhoto) && item.otherPhoto.length > 0) {
      item.otherPhoto.forEach((p: any, idx: number) => {
        const isObj = typeof p === 'object' && p !== null;
        const src = isObj ? String(p.photo || p.url || '').trim() : String(p || '').trim();
        if (src && isSafeMediaUrl(src)) {
          list.push({
            id: isObj && p.id ? p.id : `other-${idx}`,
            src,
            title: isObj && p.title ? p.title : `${item?.title || 'Photo'} (${idx + 1})`,
            description: isObj && p.description ? p.description : ''
          });
        }
      });
    }
    if (list.length === 0 && mainPhotoUrl && isSafeMediaUrl(mainPhotoUrl)) {
      list.push({
        id: 'main-photo',
        src: mainPhotoUrl,
        title: item?.title || '',
        description: ''
      });
    }
    return list;
  }, [item, mainPhotoUrl]);

  // Reset transient UI states when switching photos
  useEffect(() => {
    setImageStatus(mainPhotoUrl ? 'loading' : 'error');
    setSlideshowIndex(0);
    setShowMoreMenu(false);
    setCopiedLinkToast(false);
    setActionFeedback(null);
    setShowDetailsModal(false);
    setShowAuthorProfileModal(false);
    setShowReportModal(false);
    setShowDeleteConfirmModal(false);
  }, [item?.id, mainPhotoUrl]);

  // Resolve Author Name & Profile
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
      'Photographer';

    setAuthorName(fallbackName);
    if (ownerUid === activeUid && currentUserProfile) {
      setAuthorProfile(currentUserProfile);
    } else {
      setAuthorProfile({ fullName: fallbackName });
    }

    if (!ownerUid) return;

    const loadAuthor = async () => {
      try {
        const snap = await getDoc(doc(db, 'users', ownerUid));
        if (snap.exists() && mounted) {
          const data = snap.data() as Partial<UserProfile>;
          setAuthorProfile(data);
          if (data.fullName) {
            setAuthorName(data.fullName);
          }
        }
      } catch {
        // Keep fallback profile
      }
    };

    loadAuthor();
    return () => {
      mounted = false;
    };
  }, [item, activeUid, currentUser, currentUserProfile]);

  // Fetch Related Photos
  useEffect(() => {
    let mounted = true;
    const loadRelated = async () => {
      setLoadingRelated(true);
      const ownerUid =
        item?._ownerUid || item?.ownerUid || item?.userId || item?.ownerId || activeUid;
      const colName = getCollectionNameFromTab(subTab || 'Photos');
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
          // Local & fallback items remain available
        }
      }

      const list = Array.from(mergedMap.values())
        .sort((a, b) => {
          const aMs = parseDate(a?.publishedAt || a?.createdAt)?.getTime() ?? 0;
          const bMs = parseDate(b?.publishedAt || b?.createdAt)?.getTime() ?? 0;
          return bMs - aMs;
        })
        .slice(0, 8);

      if (mounted) {
        setRelatedPhotos(list);
        setLoadingRelated(false);
      }
    };

    loadRelated();
    return () => {
      mounted = false;
    };
  }, [
    item?.id,
    item?._ownerUid,
    item?.ownerUid,
    item?.userId,
    activeUid,
    subTab,
    relatedFallbackItems
  ]);

  // Close More Options dropdown on outside click / Escape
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

  // Published & Edited strings
  const { publishedText, editedText } = useMemo(
    () => getPublishedAndEditedDateTime(item),
    [item]
  );

  // Description processing
  const rawDescription = useMemo(() => {
    return stripMarkupForDescription(item?.description || item?.document || '');
  }, [item?.description, item?.document]);

  const renderDescriptionTokens = (text: string) => {
    if (!text) return null;
    const lines = text.split('\n');
    const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s)]+|#[a-zA-Z0-9_]+)/g;

    return lines.map((line, lineIdx) => {
      if (!line.trim()) {
        return <div key={`br-${lineIdx}`} className="h-2.5" />;
      }

      const parts = line.split(tokenRegex);
      return (
        <p key={`ln-${lineIdx}`} className="leading-relaxed">
          {parts.map((part, pIdx) => {
            if (!part) return null;
            const key = `p-${lineIdx}-${pIdx}`;

            if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
              return (
                <strong key={key} className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {part.slice(2, -2)}
                </strong>
              );
            }

            if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
              return (
                <em key={key} className="italic">
                  {part.slice(1, -1)}
                </em>
              );
            }

            const mdLink = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
            if (mdLink) {
              const label = mdLink[1];
              const href = mdLink[2].trim();
              if (isSafeExternalLink(href)) {
                return (
                  <a
                    key={key}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#2563EB] dark:text-[#60A5FA] hover:underline font-medium"
                  >
                    {label}
                  </a>
                );
              }
              return <React.Fragment key={key}>{label}</React.Fragment>;
            }

            if (/^https?:\/\//i.test(part) && isSafeExternalLink(part)) {
              return (
                <a
                  key={key}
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
                  key={key}
                  type="button"
                  onClick={() => onSelectTag?.(cleanTag)}
                  className="text-[#2563EB] dark:text-[#60A5FA] hover:underline font-medium cursor-pointer"
                >
                  {part}
                </button>
              );
            }

            return <React.Fragment key={key}>{part}</React.Fragment>;
          })}
        </p>
      );
    });
  };

  const handleSelectRelated = (relItem: any) => {
    onSelectPhoto(relItem);
    if (containerTopRef.current) {
      containerTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyPhotoLink = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    const targetUrl = item?.id
      ? `${origin}${pathname}?tab=${encodeURIComponent(subTab || 'Photos')}&item=${encodeURIComponent(item.id)}`
      : typeof window !== 'undefined'
      ? window.location.href
      : '';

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
      setActionFeedback('Photo link copied to clipboard.');
      setTimeout(() => {
        setCopiedLinkToast(false);
        setShowMoreMenu(false);
      }, 900);
      setTimeout(() => setActionFeedback(null), 2800);
    } catch {
      setShowMoreMenu(false);
    }
  };

  const handleDownloadPhoto = async () => {
    setShowMoreMenu(false);
    if (!mainPhotoUrl || !isSafeMediaUrl(mainPhotoUrl)) return;

    const safeFileName = `${(item?.title || 'photo')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'photo'}.jpg`;

    try {
      if (mainPhotoUrl.startsWith('data:image/')) {
        const a = document.createElement('a');
        a.href = mainPhotoUrl;
        a.download = safeFileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setActionFeedback('Photo download started.');
        setTimeout(() => setActionFeedback(null), 2500);
        return;
      }

      const response = await fetch(mainPhotoUrl, { mode: 'cors' });
      if (!response.ok) throw new Error('Fetch failed');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = safeFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      setActionFeedback('Photo download started.');
      setTimeout(() => setActionFeedback(null), 2500);
    } catch {
      const a = document.createElement('a');
      a.href = mainPhotoUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.download = safeFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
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
        category: 'Photos',
        title: `Reported Photo "${item?.title || 'Untitled Photo'}"`,
        details: `${reportReason}${reportNotes.trim() ? ` — ${reportNotes.trim()}` : ''}`,
        section: item?.section,
        status: 'info'
      }).catch(() => {});

      setShowReportModal(false);
      setReportNotes('');
      setActionFeedback('Photo report submitted. Thank you for helping keep content safe.');
      setTimeout(() => setActionFeedback(null), 4000);
    } finally {
      setReportSubmitting(false);
    }
  };

  // More Options Dropdown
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
            aria-label="Photo more options"
            className="absolute left-0 sm:left-auto sm:right-0 bottom-full mb-2.5 w-52 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1E293B] rounded-2xl shadow-2xl p-1.5 z-40 text-xs space-y-0.5"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setShowMoreMenu(false);
                setShowDetailsModal(true);
              }}
              className="w-full px-3 py-2 rounded-xl text-left font-medium text-[#111827] dark:text-[#F8FAFC] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <Eye size={14} className="text-[#64748B] dark:text-[#94A3B8] shrink-0" />
              <span>View Photo Details</span>
            </button>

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
                <span>Edit Photo</span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={handleCopyPhotoLink}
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
                  <span>Copy Photo Link</span>
                </>
              )}
            </button>

            {mainPhotoUrl && isSafeMediaUrl(mainPhotoUrl) && (
              <button
                type="button"
                role="menuitem"
                onClick={handleDownloadPhoto}
                className="w-full px-3 py-2 rounded-xl text-left font-medium text-[#111827] dark:text-[#F8FAFC] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Download size={14} className="text-[#64748B] dark:text-[#94A3B8] shrink-0" />
                <span>Download Photo</span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setShowMoreMenu(false);
                setShowReportModal(true);
              }}
              className="w-full px-3 py-2 rounded-xl text-left font-medium text-[#111827] dark:text-[#F8FAFC] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <Flag size={14} className="text-amber-500 shrink-0" />
              <span>Report Photo</span>
            </button>

            {canDelete && onDelete && (
              <>
                <div className="my-1 border-t border-[#E5E7EB] dark:border-[#1E293B]" role="separator" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setShowDeleteConfirmModal(true);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-left font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Trash2 size={14} className="shrink-0" />
                  <span>Delete Photo</span>
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const placeholderSvg = useMemo(() => {
    return getCategoryThumbnailSvg(
      subTab || 'Photos',
      item?.title || 'Photo',
      item?.id || ''
    );
  }, [subTab, item?.title, item?.id]);

  return (
    <section
      ref={containerTopRef}
      aria-label="Photos View Section"
      className="w-full max-w-7xl mx-auto pb-12"
    >
      {/* Subtle Feedback Banner */}
      <AnimatePresence>
        {actionFeedback && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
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

      {/* Main Responsive Two-Column Layout */}
      <motion.div
        key={item?.id || 'photos-view'}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start"
      >
        {/* SLOT 1: Left Primary Column following Exact Component Order */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          
          {/* 1. Photo Title & Main Image Thumbnail */}
          <div className="space-y-4">
            <header>
              <h1 className="text-xl sm:text-2xl lg:text-[28px] font-bold text-[#111827] dark:text-[#F8FAFC] leading-snug tracking-tight break-words [text-wrap:balance]">
                {item?.title || 'Untitled Photo'}
              </h1>
            </header>

            <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#E5E7EB] dark:border-[#1E293B] bg-[#0B1120] shadow-xs">
              {mainPhotoUrl && imageStatus !== 'error' && isSafeMediaUrl(mainPhotoUrl) ? (
                <>
                  {imageStatus === 'loading' && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-[#E5E7EB] dark:bg-[#111827] animate-pulse"
                    />
                  )}
                  <img
                    src={mainPhotoUrl}
                    alt={item?.title || 'Photo preview'}
                    referrerPolicy="no-referrer"
                    onLoad={() => setImageStatus('loaded')}
                    onError={() => setImageStatus('error')}
                    className={`w-full h-full object-contain transition-opacity duration-300 ${
                      imageStatus === 'loaded' ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </>
              ) : (
                <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#F1F5F9] dark:bg-[#0B1324] text-center p-6">
                  <img
                    src={placeholderSvg}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover opacity-30"
                  />
                  <div className="relative z-10 flex flex-col items-center gap-2.5">
                    <div className="w-12 h-12 rounded-xl bg-white/80 dark:bg-[#111827]/90 border border-[#E5E7EB] dark:border-[#1E293B] flex items-center justify-center text-[#475569] dark:text-[#94A3B8]">
                      <ImageIcon size={22} />
                    </div>
                    <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                      Photo unavailable
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 2. Like, React, Share and More Options Toolbar (Placed After Thumbnail and BEFORE Author) */}
          <div className="py-1">
            <LikeReactShareBar
              item={item}
              subTab={subTab}
              itemTitle={item?.title}
              iconOnly={true}
              extraAction={moreOptionsAction}
            />
          </div>

          {/* 3. Author Information (Text-Only, No Avatars/Icons) */}
          <div className="text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]">
            <span>By </span>
            <button
              type="button"
              onClick={() => setShowAuthorProfileModal(true)}
              className="font-semibold text-[#111827] dark:text-[#F8FAFC] hover:text-[#2563EB] dark:hover:text-[#60A5FA] hover:underline transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded"
            >
              {authorName}
            </button>
          </div>

          {/* 4. Scroll/Slideshow Toggle Buttons (Published & Edited timestamps removed) */}
          <div className="flex items-center justify-end gap-3 pb-2 border-b border-[#E5E7EB] dark:border-[#1E293B]">

            {/* Scroll / Slideshow Toggle Buttons (Right-aligned) */}
            <div className="flex items-center gap-1.5 self-end sm:self-auto p-1 bg-[#F1F5F9] dark:bg-[#111827] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] shadow-2xs">
              <button
                type="button"
                onClick={() => setGalleryMode('scroll')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer min-h-[32px] ${
                  galleryMode === 'scroll'
                    ? 'bg-white dark:bg-[#1F2937] text-[#111827] dark:text-[#F8FAFC] shadow-xs border border-[#E5E7EB] dark:border-[#374151]'
                    : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-white'
                }`}
              >
                <LayoutList size={14} />
                <span>Scroll</span>
              </button>
              <button
                type="button"
                onClick={() => setGalleryMode('slideshow')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer min-h-[32px] ${
                  galleryMode === 'slideshow'
                    ? 'bg-white dark:bg-[#1F2937] text-[#111827] dark:text-[#F8FAFC] shadow-xs border border-[#E5E7EB] dark:border-[#374151]'
                    : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-white'
                }`}
              >
                <Film size={14} />
                <span>Slideshow</span>
              </button>
            </div>
          </div>

          {/* 5. Description Section */}
          {rawDescription && (
            <div className="space-y-2 pt-1 text-sm text-[#334155] dark:text-[#CBD5E1] break-words">
              {renderDescriptionTokens(rawDescription)}
            </div>
          )}

          {/* 6. Other Photo Field (Photo Gallery Display Area in Scroll or Slideshow Mode - Placed After Description and BEFORE Tag) */}
          <div className="pt-3 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                Photo Gallery
              </h2>
              {galleryItems.length > 0 && (
                <span className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  {galleryMode === 'slideshow'
                    ? `${slideshowIndex + 1} of ${galleryItems.length}`
                    : `Stacked View · ${galleryItems.length} ${galleryItems.length === 1 ? 'Photo' : 'Photos'}`}
                </span>
              )}
            </div>

            {galleryMode === 'scroll' ? (
              /* Scroll Photo Gallery Mode: Vertically stacked gallery */
              <div className="space-y-6">
                {galleryItems.map((photo, idx) => {
                  return (
                    <div
                      key={photo.id || idx}
                      className="bg-white dark:bg-[#111827] rounded-2xl border border-[#E5E7EB] dark:border-[#1E293B] p-4 sm:p-5 space-y-3 shadow-xs"
                    >
                      {/* 1. Number Badge */}
                      <div className="flex items-center">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E5E7EB] dark:border-[#334155] text-xs font-bold text-[#475569] dark:text-[#CBD5E1] tabular-nums">
                          {idx + 1} of {galleryItems.length}
                        </span>
                      </div>

                      {/* 2. Photo (Strict 16:9 Aspect Ratio) */}
                      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#0B1120] border border-[#E5E7EB] dark:border-[#1E293B]">
                        <img
                          src={photo.src}
                          alt={photo.title || `Photo ${idx + 1} of ${galleryItems.length}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain mx-auto block"
                        />
                      </div>

                      {/* 3. Title */}
                      {photo.title && (
                        <h3 className="text-sm sm:text-base font-bold text-[#111827] dark:text-[#F8FAFC] tracking-tight break-words">
                          {photo.title}
                        </h3>
                      )}

                      {/* 4. Description */}
                      {photo.description && (
                        <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed whitespace-pre-wrap break-words">
                          {photo.description}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Slideshow Photo Gallery Mode: Single-photo carousel */
              <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#E5E7EB] dark:border-[#1E293B] p-4 sm:p-6 space-y-4 shadow-xs">
                {/* 1. Number Badge */}
                {galleryItems.length > 0 && (
                  <div className="flex items-center">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E5E7EB] dark:border-[#334155] text-xs font-bold text-[#475569] dark:text-[#CBD5E1] tabular-nums">
                      {slideshowIndex + 1} of {galleryItems.length}
                    </span>
                  </div>
                )}

                {/* 2. Photo (Strict 16:9 Aspect Ratio) with Previous and Next arrow buttons */}
                <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#0B1120] border border-[#E5E7EB] dark:border-[#1E293B] group flex items-center justify-center">
                  <img
                    src={galleryItems[slideshowIndex]?.src}
                    alt={galleryItems[slideshowIndex]?.title || 'Slideshow photo'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain mx-auto block"
                  />

                  {/* Previous Button (Hidden/Disabled on first photo) */}
                  {slideshowIndex > 0 && (
                    <button
                      type="button"
                      onClick={() => setSlideshowIndex((prev) => Math.max(0, prev - 1))}
                      aria-label="Previous photo"
                      className="absolute left-3 z-10 p-2.5 rounded-full bg-slate-950/70 hover:bg-slate-900 text-white border border-white/20 transition-all cursor-pointer shadow-xl"
                    >
                      <ChevronLeft size={18} />
                    </button>
                  )}

                  {/* Next Button (Hidden/Disabled on last photo) */}
                  {slideshowIndex < galleryItems.length - 1 && (
                    <button
                      type="button"
                      onClick={() => setSlideshowIndex((prev) => Math.min(galleryItems.length - 1, prev + 1))}
                      aria-label="Next photo"
                      className="absolute right-3 z-10 p-2.5 rounded-full bg-slate-950/70 hover:bg-slate-900 text-white border border-white/20 transition-all cursor-pointer shadow-xl"
                    >
                      <ChevronRight size={18} />
                    </button>
                  )}
                </div>

                {/* 3. Title */}
                {galleryItems[slideshowIndex]?.title && (
                  <h3 className="text-sm sm:text-base font-bold text-[#111827] dark:text-[#F8FAFC] tracking-tight break-words">
                    {galleryItems[slideshowIndex].title}
                  </h3>
                )}

                {/* 4. Description */}
                {galleryItems[slideshowIndex]?.description && (
                  <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed whitespace-pre-wrap break-words">
                    {galleryItems[slideshowIndex].description}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 7. View Contents Tags Section */}
          <ContentTagsSection
            tags={item?.tags}
            currentItemId={item?.id}
            userId={currentUser?.uid}
            fallbackItems={relatedFallbackItems}
            onSelectTag={onSelectTag}
            onNavigateToTagsPage={onNavigateToTagsPage}
            onSelectRelatedItem={(rel) => {
              if (rel.colName === getCollectionNameFromTab(subTab)) {
                onSelectPhoto(rel.rawItem);
              } else {
                onNavigateToTagsPage?.();
              }
            }}
          />
        </div>

        {/* SLOT 2: Right Sidebar on Desktop — Related Photos (Moves below gallery & above comments on mobile/tablet) */}
        <aside
          aria-label="Related Photos"
          className="lg:col-span-4 lg:row-span-2 lg:col-start-9 lg:row-start-1 min-w-0 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E7EB] dark:border-[#1E293B]">
            <h2 className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
              Related Photos
            </h2>
            {!loadingRelated && relatedPhotos.length > 0 && (
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                {relatedPhotos.length}
              </span>
            )}
          </div>

          {loadingRelated ? (
            <div className="py-8 flex items-center justify-center text-xs text-[#64748B] dark:text-[#94A3B8] gap-2">
              <Loader2 size={15} className="animate-spin text-[#3B82F6]" />
              <span>Loading related photos...</span>
            </div>
          ) : relatedPhotos.length === 0 ? (
            <div className="p-5 rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#1E293B] text-center space-y-1.5">
              <ImageIcon size={20} className="mx-auto text-[#9CA3AF] dark:text-[#64748B]" />
              <p className="text-xs font-semibold text-[#374151] dark:text-[#CBD5E1]">
                No related photos yet
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                More uploaded photos will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {relatedPhotos.map((rel) => {
                const relImg = resolvePrimaryPhoto(rel);
                const relFallback = getCategoryThumbnailSvg(
                  subTab || 'Photos',
                  rel.title || 'Photo',
                  rel.id || ''
                );
                const relDate = formatCompactDate(rel.publishedAt || rel.createdAt || rel.date);

                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => handleSelectRelated(rel)}
                    className="w-full text-left flex items-start gap-3 p-2 -mx-2 rounded-xl hover:bg-[#F3F4F6] dark:hover:bg-[#111827] transition-colors duration-200 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  >
                    <div className="relative w-32 sm:w-36 aspect-video rounded-lg overflow-hidden bg-[#E5E7EB] dark:bg-[#0B1324] border border-[#E5E7EB] dark:border-[#1E293B] shrink-0">
                      <img
                        src={relImg && isSafeMediaUrl(relImg) ? relImg : relFallback}
                        alt={rel.title || 'Related photo thumbnail'}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          if (e.currentTarget.src !== relFallback) {
                            e.currentTarget.src = relFallback;
                          }
                        }}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1 py-0.5">
                      <h3 className="text-xs sm:text-[13px] font-semibold text-[#111827] dark:text-[#F8FAFC] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors line-clamp-2 leading-snug">
                        {rel.title || 'Untitled Photo'}
                      </h3>
                      {relDate && (
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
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

        {/* SLOT 3: Left Column Bottom (Desktop) / Below Related Photos (Tablet & Mobile) — Text-Only Author Comments */}
        <div className="lg:col-span-8 lg:col-start-1 min-w-0">
          <CommentsSection
            item={item}
            subTab={subTab}
            currentUser={currentUser}
            currentUserProfile={currentUserProfile}
            hideAvatars={true}
            className="mt-0 pt-4 border-t-0"
          />
        </div>
      </motion.div>

      {/* Author Profile Dialog */}
      <AnimatePresence>
        {showAuthorProfileModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowAuthorProfileModal(false);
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
              className="w-full max-w-sm bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] rounded-2xl shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
                    {authorProfile?.fullName || authorName}
                  </h4>
                  {authorProfile?.username && (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      @{authorProfile.username}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowAuthorProfileModal(false)}
                  aria-label="Close author profile dialog"
                  className="p-1.5 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#111827] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <dl className="divide-y divide-[#E5E7EB] dark:divide-[#374151] text-xs">
                {authorProfile?.email && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Email</dt>
                    <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] truncate">
                      {authorProfile.email}
                    </dd>
                  </div>
                )}
                {(authorProfile as any)?.location && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Location</dt>
                    <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right">
                      {(authorProfile as any).location}
                    </dd>
                  </div>
                )}
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Role</dt>
                  <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right">
                    Content Creator
                  </dd>
                </div>
              </dl>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setShowAuthorProfileModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* View Photo Details Dialog */}
      <AnimatePresence>
        {showDetailsModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowDetailsModal(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Photo Details"
            className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-md bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] rounded-2xl shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
                    Photo Details
                  </h4>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 line-clamp-1">
                    {item?.title || 'Untitled Photo'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDetailsModal(false)}
                  aria-label="Close photo details dialog"
                  className="p-1.5 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#111827] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <dl className="divide-y divide-[#E5E7EB] dark:divide-[#374151] text-xs">
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Author</dt>
                  <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right">
                    {authorName}
                  </dd>
                </div>
                {publishedText && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Published</dt>
                    <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right tabular-nums">
                      {publishedText}
                    </dd>
                  </div>
                )}
                {editedText && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Last Edited</dt>
                    <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right tabular-nums">
                      {editedText}
                    </dd>
                  </div>
                )}
                {item?.section && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Section</dt>
                    <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right">
                      {item.section}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setShowDetailsModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report Photo Dialog */}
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
            aria-label="Report Photo"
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
                      Report Photo
                    </h4>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate max-w-[240px]">
                      {item?.title || 'Untitled Photo'}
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
                      name="photo-report-reason"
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
                  <span>Logged for moderation review</span>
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

      {/* Delete Photo Confirmation Dialog */}
      <AnimatePresence>
        {showDeleteConfirmModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowDeleteConfirmModal(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Delete Photo Confirmation"
            className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-sm bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] rounded-2xl shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Trash2 size={18} />
                </div>
                <div className="space-y-1 min-w-0">
                  <h4 className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
                    Delete Photo?
                  </h4>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    Are you sure you want to move &ldquo;{item?.title || 'this photo'}&rdquo; to Deleted Content?
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirmModal(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-[#111827] dark:text-[#F8FAFC] bg-[#F3F4F6] dark:bg-[#111827] hover:bg-[#E5E7EB] dark:hover:bg-[#273449] border border-[#E5E7EB] dark:border-[#374151] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirmModal(false);
                    onDelete?.(item);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                >
                  Delete Photo Gallery
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
