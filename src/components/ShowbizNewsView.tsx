import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  MoreVertical,
  Copy,
  Check,
  Flag,
  Pencil,
  Trash2,
  Eye,
  X,
  Newspaper,
  Loader2,
  AlertCircle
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
import {
  EmbeddedFirestoreAlbumSlideshow,
  SLIDESHOW_EMBED_SPLIT_REGEX,
  parseSlideshowEmbedTag
} from './SlideshowPlayer';
import LikeReactShareBar from './LikeReactShareBar';
import CommentsSection, { getCollectionNameFromTab } from './CommentsSection';
import ContentTagsSection from './ContentTagsSection';

interface ShowbizNewsViewProps {
  item: any;
  subTab: SubTab;
  currentUser?: any;
  currentUserProfile?: UserProfile | null;
  relatedFallbackItems?: any[];
  onSelectArticle: (articleItem: any) => void;
  onEdit?: (articleItem: any) => void;
  onDelete?: (articleItem: any) => void;
  onSelectTag?: (tag: string) => void;
  onNavigateToTagsPage?: (tag?: string) => void;
}

const REPORT_REASONS = [
  'Inaccurate or misleading information',
  'Duplicate or outdated news story',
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

const resolveArticleImage = (article: any): string => {
  if (!article) return '';
  const candidates = [
    article.coverPhoto,
    article.photo,
    article.photoUrl,
    article.thumbnail,
    article.thumbnailUrl,
    article.mediaUrl,
    article.image,
    article.imageUrl,
    Array.isArray(article.photos) ? article.photos[0] : ''
  ];
  for (const cand of candidates) {
    if (typeof cand === 'string' && cand.trim()) {
      return cand.trim();
    }
  }
  return '';
};

function InlineImageFigure({ src, alt }: { src: string; alt: string }) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  useEffect(() => {
    setStatus('loading');
  }, [src]);

  if (!isSafeMediaUrl(src) || status === 'error') {
    return null;
  }

  return (
    <figure className="my-5 space-y-2">
      <div className="relative rounded-xl overflow-hidden border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F3F4F6] dark:bg-[#0B1120]">
        {status === 'loading' && (
          <div className="w-full h-56 animate-pulse bg-[#E5E7EB] dark:bg-[#1E293B]" />
        )}
        <img
          src={src}
          alt={alt || 'Article visual'}
          referrerPolicy="no-referrer"
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          className={`w-full h-auto max-h-[520px] object-contain mx-auto block transition-opacity duration-300 ${
            status === 'loaded' ? 'opacity-100' : 'opacity-0 absolute inset-0'
          }`}
        />
      </div>
      {alt && alt.trim() && (
        <figcaption className="text-xs text-[#64748B] dark:text-[#94A3B8] text-center">
          {alt}
        </figcaption>
      )}
    </figure>
  );
}

export default function ShowbizNewsView({
  item,
  subTab,
  currentUser,
  currentUserProfile,
  relatedFallbackItems = [],
  onSelectArticle,
  onEdit,
  onDelete,
  onSelectTag,
  onNavigateToTagsPage
}: ShowbizNewsViewProps) {
  const containerTopRef = useRef<HTMLDivElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  // Featured image state
  const featuredImageUrl = useMemo(() => resolveArticleImage(item), [item]);
  const [heroImageStatus, setHeroImageStatus] = useState<'loading' | 'loaded' | 'error'>(
    featuredImageUrl ? 'loading' : 'error'
  );

  // Menus & dialogs
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [copiedLinkToast, setCopiedLinkToast] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);

  // Report state
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportNotes, setReportNotes] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);

  // Author & Related Showbiz News
  const [authorName, setAuthorName] = useState<string>(
    item?._ownerName || item?.ownerName || 'Editorial Staff'
  );
  const [relatedArticles, setRelatedArticles] = useState<any[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(true);

  const activeUid = currentUser?.uid || auth.currentUser?.uid;
  const activeEmail = currentUser?.email || auth.currentUser?.email;
  const collabRole = getUserCollaborationRole(item, activeEmail, activeUid) || 'Owner';
  const canEdit = collabRole === 'Owner' || collabRole === 'Editor';
  const canDelete = collabRole === 'Owner';

  // Reset transient state when switching articles
  useEffect(() => {
    setHeroImageStatus(featuredImageUrl ? 'loading' : 'error');
    setShowMoreMenu(false);
    setCopiedLinkToast(false);
    setActionFeedback(null);
    setShowDetailsModal(false);
    setShowReportModal(false);
    setShowDeleteConfirmModal(false);
  }, [item?.id, featuredImageUrl]);

  // Resolve Author Name (text only)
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
      'Editorial Staff';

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
        // Keep fallback name
      }
    };

    loadAuthor();
    return () => {
      mounted = false;
    };
  }, [item, activeUid, currentUser, currentUserProfile]);

  // Fetch Related Showbiz News
  useEffect(() => {
    let mounted = true;
    const loadRelated = async () => {
      setLoadingRelated(true);
      const ownerUid =
        item?._ownerUid || item?.ownerUid || item?.userId || item?.ownerId || activeUid;
      const colName = getCollectionNameFromTab(subTab || 'Showbiz News');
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
        setRelatedArticles(list);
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

  // Close open modals on Escape
  useEffect(() => {
    if (!showDetailsModal && !showReportModal && !showDeleteConfirmModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !reportSubmitting) {
        setShowDetailsModal(false);
        setShowReportModal(false);
        setShowDeleteConfirmModal(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showDetailsModal, showReportModal, showDeleteConfirmModal, reportSubmitting]);

  // Published & Edited dates (show Edited only when genuinely edited)
  const { publishedText, editedText } = useMemo(
    () => getPublishedAndEditedDateTime(item),
    [item]
  );

  // Other photos list fallback for embedded slideshow tokens if any
  const otherPhotosList = useMemo(() => {
    const list: Array<{ id: string; photo: string; title?: string; description?: string }> = [];
    if (Array.isArray(item?.otherPhoto)) {
      item.otherPhoto.forEach((p: any, idx: number) => {
        const isObj = typeof p === 'object' && p !== null;
        list.push({
          id: isObj && p.id ? p.id : `other-${idx}`,
          photo: isObj ? p.photo : p,
          title: isObj ? p.title : `Photo ${idx + 1}`,
          description: isObj ? p.description : ''
        });
      });
    }
    return list;
  }, [item?.otherPhoto]);

  const slideshowFallbackPhotos = useMemo(() => {
    const merged: Array<{ id: string; photo: string; title?: string; description?: string }> = [];
    const seen = new Set<string>();
    if (Array.isArray(item?.selectedOtherPhotos)) {
      item.selectedOtherPhotos.forEach((p: any, idx: number) => {
        const url = typeof p?.url === 'string' ? p.url.trim() : '';
        if (!url || seen.has(url)) return;
        seen.add(url);
        merged.push({
          id: p.id || `selected-${idx}`,
          photo: url,
          title: p.title || `Photo ${idx + 1}`,
          description: p.description || ''
        });
      });
    }
    otherPhotosList.forEach((p) => {
      const url = typeof p.photo === 'string' ? p.photo.trim() : '';
      if (!url || seen.has(url)) return;
      seen.add(url);
      merged.push(p);
    });
    return merged;
  }, [item?.selectedOtherPhotos, otherPhotosList]);

  const rawBodyText = useMemo(() => {
    return String(item?.document || item?.description || '').trim();
  }, [item?.document, item?.description]);

  const wordCountStats = useMemo(() => {
    const plain = rawBodyText.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const words = plain ? plain.split(' ').length : 0;
    const mins = Math.max(1, Math.ceil(words / 200));
    return { words, mins };
  }, [rawBodyText]);

  const renderInlineTokens = (text: string, keyPrefix: string): React.ReactNode[] => {
    const clean = text.replace(/<\/?u>/gi, '');
    const tokenRegex =
      /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s)]+|#[a-zA-Z0-9_]+)/g;
    const segments = clean.split(tokenRegex);

    return segments.map((seg, idx) => {
      if (!seg) return null;
      const key = `${keyPrefix}-${idx}`;

      if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
        return (
          <strong key={key} className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
            {seg.slice(2, -2)}
          </strong>
        );
      }

      if (seg.startsWith('*') && seg.endsWith('*') && seg.length > 2) {
        return (
          <em key={key} className="italic text-[#1E293B] dark:text-[#E2E8F0]">
            {seg.slice(1, -1)}
          </em>
        );
      }

      const mdLink = seg.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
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

      if (/^https?:\/\//i.test(seg) && isSafeExternalLink(seg)) {
        return (
          <a
            key={key}
            href={seg}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#2563EB] dark:text-[#60A5FA] hover:underline break-all font-medium"
          >
            {seg}
          </a>
        );
      }

      if (/^#[a-zA-Z0-9_]+$/.test(seg)) {
        const cleanTag = seg.slice(1);
        return (
          <button
            key={key}
            type="button"
            onClick={() => onSelectTag?.(cleanTag)}
            className="text-[#2563EB] dark:text-[#60A5FA] hover:underline font-medium cursor-pointer"
          >
            {seg}
          </button>
        );
      }

      return <React.Fragment key={key}>{seg}</React.Fragment>;
    });
  };

  const renderEditorialBody = (content: string) => {
    if (!content) return null;

    const chunks = content.split(SLIDESHOW_EMBED_SPLIT_REGEX);
    const articleOwnerUid =
      item?._ownerUid || item?.ownerUid || item?.userId || item?.ownerId || currentUser?.uid || null;

    return chunks.map((chunk, chunkIdx) => {
      const isSlideshow =
        chunk.startsWith('[embed:slideshow-photos') || chunk.startsWith('[slideshow-photos]');

      if (isSlideshow) {
        const parsed = parseSlideshowEmbedTag(chunk);
        return (
          <div key={`slide-${chunkIdx}`} className="my-5">
            <EmbeddedFirestoreAlbumSlideshow
              albumId={parsed.albumId}
              albumIds={parsed.albumIds}
              albumTitle={parsed.albumTitle}
              photoIds={parsed.photoIds}
              scope={parsed.scope}
              ownerUid={articleOwnerUid}
              autoplay={parsed.autoplay}
              transition={parsed.transition}
              durationSeconds={parsed.durationSeconds}
              showArrows={parsed.showArrows}
              showDots={parsed.showDots}
              showCaption={parsed.showCaption}
              fallbackPhotos={slideshowFallbackPhotos}
            />
          </div>
        );
      }

      // Strip simple safe HTML tags into line-oriented markdown equivalents if stored from rich text
      const normalized = chunk
        .replace(/<\/p>/gi, '\n\n')
        .replace(/<p[^>]*>/gi, '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '');

      const lines = normalized.split('\n');
      const nodes: React.ReactNode[] = [];
      let quoteBuffer: string[] = [];

      const flushQuote = (flushKey: string) => {
        if (quoteBuffer.length === 0) return;
        const quoteText = quoteBuffer.join(' ').trim();
        quoteBuffer = [];
        nodes.push(
          <blockquote
            key={flushKey}
            className="my-5 py-3.5 px-2 border-y border-[#E5E7EB] dark:border-[#1E293B] text-base sm:text-lg italic text-[#1E293B] dark:text-[#E2E8F0] leading-relaxed"
          >
            {renderInlineTokens(quoteText, flushKey)}
          </blockquote>
        );
      };

      lines.forEach((rawLine, lineIdx) => {
        const line = rawLine.trim();
        const lineKey = `c-${chunkIdx}-l-${lineIdx}`;

        if (!line) {
          flushQuote(`q-end-${lineKey}`);
          return;
        }

        if (line.startsWith('> ')) {
          quoteBuffer.push(line.slice(2).trim());
          return;
        } else {
          flushQuote(`q-before-${lineKey}`);
        }

        // Standalone markdown image ![alt](url)
        const imgOnly = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
        if (imgOnly) {
          nodes.push(
            <InlineImageFigure key={lineKey} alt={imgOnly[1]} src={imgOnly[2].trim()} />
          );
          return;
        }

        if (line.startsWith('### ')) {
          nodes.push(
            <h3
              key={lineKey}
              className="text-base sm:text-lg font-bold text-[#111827] dark:text-[#F8FAFC] pt-3 pb-1 leading-snug"
            >
              {renderInlineTokens(line.slice(4), lineKey)}
            </h3>
          );
          return;
        }

        if (line.startsWith('## ')) {
          nodes.push(
            <h2
              key={lineKey}
              className="text-lg sm:text-xl font-bold text-[#111827] dark:text-[#F8FAFC] pt-4 pb-1 leading-snug"
            >
              {renderInlineTokens(line.slice(3), lineKey)}
            </h2>
          );
          return;
        }

        if (line.startsWith('# ')) {
          nodes.push(
            <h2
              key={lineKey}
              className="text-xl sm:text-2xl font-bold text-[#111827] dark:text-[#F8FAFC] pt-4 pb-1 leading-snug"
            >
              {renderInlineTokens(line.slice(2), lineKey)}
            </h2>
          );
          return;
        }

        nodes.push(
          <p
            key={lineKey}
            className="text-[15px] sm:text-base leading-[1.8] text-[#334155] dark:text-[#CBD5E1] break-words"
          >
            {renderInlineTokens(line, lineKey)}
          </p>
        );
      });

      flushQuote(`q-tail-${chunkIdx}`);

      return (
        <div key={`chunk-${chunkIdx}`} className="space-y-4">
          {nodes}
        </div>
      );
    });
  };

  const handleSelectRelated = (relItem: any) => {
    onSelectArticle(relItem);
    if (containerTopRef.current) {
      containerTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const getArticlePermalink = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    return item?.id
      ? `${origin}${pathname}?tab=${encodeURIComponent(subTab || 'Showbiz News')}&item=${encodeURIComponent(item.id)}`
      : typeof window !== 'undefined'
      ? window.location.href
      : '';
  };

  const handleCopyArticleLink = async () => {
    const targetUrl = getArticlePermalink();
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
      setActionFeedback('Article link copied to clipboard.');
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
        category: 'News',
        title: `Reported Showbiz News "${item?.title || 'Untitled Article'}"`,
        details: `${reportReason}${reportNotes.trim() ? ` — ${reportNotes.trim()}` : ''}`,
        section: item?.section,
        status: 'info'
      }).catch(() => {});

      setShowReportModal(false);
      setReportNotes('');
      setActionFeedback('Article report submitted. Thank you for helping keep news accurate.');
      setTimeout(() => setActionFeedback(null), 4000);
    } finally {
      setReportSubmitting(false);
    }
  };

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
            aria-label="Article more options"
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
              <span>View Details</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={handleCopyArticleLink}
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
                  <span>Copy Article Link</span>
                </>
              )}
            </button>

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
              <span>Report Article</span>
            </button>

            {((canEdit && onEdit) || (canDelete && onDelete)) && (
              <div className="my-1 border-t border-[#E5E7EB] dark:border-[#1E293B]" role="separator" />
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
                <span>Edit Article</span>
              </button>
            )}

            {canDelete && onDelete && (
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
                <span>Delete Article</span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const heroPlaceholderSvg = useMemo(() => {
    return getCategoryThumbnailSvg(
      subTab || 'Showbiz News',
      item?.title || 'Showbiz News',
      item?.id || ''
    );
  }, [subTab, item?.title, item?.id]);

  return (
    <section
      ref={containerTopRef}
      aria-label="Showbiz News View Section"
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

      {/* Editorial Responsive Two-Column Grid */}
      <motion.div
        key={item?.id || 'showbiz-news-view'}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start"
      >
        {/* SLOT 1: Left Primary Editorial Column — Featured Image, Title, Text-Only Byline/Dates, 4 Icon Buttons, Full Article */}
        <article className="lg:col-span-8 space-y-5 min-w-0">
          {/* 16:9 Featured Image Thumbnail */}
          <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F3F4F6] dark:bg-[#0B1120] shadow-xs">
            {featuredImageUrl && heroImageStatus !== 'error' && isSafeMediaUrl(featuredImageUrl) ? (
              <>
                {heroImageStatus === 'loading' && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[#E5E7EB] dark:bg-[#111827] animate-pulse"
                  />
                )}
                <img
                  src={featuredImageUrl}
                  alt={item?.title || 'Showbiz News featured image'}
                  referrerPolicy="no-referrer"
                  onLoad={() => setHeroImageStatus('loaded')}
                  onError={() => setHeroImageStatus('error')}
                  className={`w-full h-full object-cover transition-opacity duration-300 ${
                    heroImageStatus === 'loaded' ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </>
            ) : (
              <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#F1F5F9] dark:bg-[#0B1324] text-center p-6">
                <img
                  src={heroPlaceholderSvg}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover opacity-30"
                />
                <div className="relative z-10 flex flex-col items-center gap-2.5 max-w-sm">
                  <div className="w-12 h-12 rounded-xl bg-white/80 dark:bg-[#111827]/90 border border-[#E5E7EB] dark:border-[#1E293B] flex items-center justify-center text-[#475569] dark:text-[#94A3B8]">
                    <Newspaper size={22} />
                  </div>
                  <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                    Featured image unavailable
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Editorial Headline & Text-Only Metadata */}
          <header className="space-y-3 pt-0.5">
            <h1 className="text-xl sm:text-2xl lg:text-[28px] font-bold text-[#111827] dark:text-[#F8FAFC] leading-snug tracking-tight break-words [text-wrap:balance]">
              {item?.title || 'Untitled Showbiz News'}
            </h1>

            {/* Text-Only Author, Published & Edited Info (NO Avatar, NO Profile Image, NO Author Icon) */}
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
          </header>

          {/* Four Transparent Icon-Only Action Buttons: Like, React, Share, More */}
          <LikeReactShareBar
            item={item}
            subTab={subTab}
            itemTitle={item?.title}
            iconOnly={true}
            extraAction={moreOptionsAction}
          />

          {/* Full Editorial Article Content / Description */}
          <div className="pt-2 pb-4 max-w-prose">
            {rawBodyText ? (
              renderEditorialBody(rawBodyText)
            ) : (
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                No article description provided.
              </p>
            )}
          </div>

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
                onSelectArticle(rel.rawItem);
              } else {
                onNavigateToTagsPage?.();
              }
            }}
          />
        </article>

        {/* SLOT 2: Right Sidebar on Desktop — Related Showbiz News (Stacks below Description & above Comments on Tablet/Mobile) */}
        <aside
          aria-label="Related Showbiz News"
          className="lg:col-span-4 lg:row-span-2 lg:col-start-9 lg:row-start-1 min-w-0 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E7EB] dark:border-[#1E293B]">
            <h2 className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
              Related Showbiz News
            </h2>
            {!loadingRelated && relatedArticles.length > 0 && (
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                {relatedArticles.length}
              </span>
            )}
          </div>

          {loadingRelated ? (
            <div className="py-8 flex items-center justify-center text-xs text-[#64748B] dark:text-[#94A3B8] gap-2">
              <Loader2 size={15} className="animate-spin text-[#3B82F6]" />
              <span>Loading related news...</span>
            </div>
          ) : relatedArticles.length === 0 ? (
            <div className="p-5 rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#1E293B] text-center space-y-1.5">
              <Newspaper size={20} className="mx-auto text-[#9CA3AF] dark:text-[#64748B]" />
              <p className="text-xs font-semibold text-[#374151] dark:text-[#CBD5E1]">
                No related stories yet
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                More Showbiz News articles will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {relatedArticles.map((rel) => {
                const relImg = resolveArticleImage(rel);
                const relFallback = getCategoryThumbnailSvg(
                  subTab || 'Showbiz News',
                  rel.title || 'Showbiz News',
                  rel.id || ''
                );
                const relAuthor =
                  rel._ownerName || rel.ownerName || authorName || 'Editorial Staff';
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
                        alt={rel.title || 'Related news thumbnail'}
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
                        {rel.title || 'Untitled Showbiz News'}
                      </h3>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                        By {relAuthor}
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

        {/* SLOT 3: Left Column Bottom (Desktop) / Below Related Showbiz News (Tablet & Mobile) — Comments */}
        <div className="lg:col-span-8 lg:col-start-1 min-w-0">
          <CommentsSection
            item={item}
            subTab={subTab}
            currentUser={currentUser}
            currentUserProfile={currentUserProfile}
            className="mt-0 pt-5"
          />
        </div>
      </motion.div>

      {/* View Details Dialog */}
      <AnimatePresence>
        {showDetailsModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowDetailsModal(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Article Details"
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
                    Article Details
                  </h4>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 line-clamp-1">
                    {item?.title || 'Untitled Showbiz News'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDetailsModal(false)}
                  aria-label="Close details dialog"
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
                {item?.pageLocation && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Page</dt>
                    <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right">
                      {item.pageLocation}
                    </dd>
                  </div>
                )}
                {item?.eventLocation && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Event</dt>
                    <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right">
                      {item.eventLocation}
                    </dd>
                  </div>
                )}
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Length</dt>
                  <dd className="font-medium text-[#111827] dark:text-[#F8FAFC] text-right tabular-nums">
                    {wordCountStats.words.toLocaleString()} words &middot; {wordCountStats.mins} min read
                  </dd>
                </div>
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

      {/* Report Article Dialog */}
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
            aria-label="Report Article"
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
                      Report Article
                    </h4>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate max-w-[240px]">
                      {item?.title || 'Untitled Showbiz News'}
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
                      name="article-report-reason"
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
                  <span>Logged for editorial review</span>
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

      {/* Delete Article Confirmation Dialog */}
      <AnimatePresence>
        {showDeleteConfirmModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowDeleteConfirmModal(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Delete Article Confirmation"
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
                    Delete Article?
                  </h4>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    Are you sure you want to move &ldquo;{item?.title || 'this article'}&rdquo; to Deleted Content?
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
                  Delete Article
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
