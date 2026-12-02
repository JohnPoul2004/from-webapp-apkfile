import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Bell,
  BellRing,
  Calendar,
  Clock,
  Eye,
  Flag,
  Globe,
  Layers,
  Link2,
  Loader2,
  Lock,
  MapPin,
  MoreVertical,
  Pencil,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  AlertCircle,
  X
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc
} from 'firebase/firestore';
import { db } from '../firebase';
import { CartItem, ProductItem, SubTab, UserProfile } from '../types';
import {
  getCompactDateTime
} from '../utils/dateHelper';
import { getUserCollaborationRole } from '../utils/collaborationHelper';
import { getEmbedUrl, getVideoThumbnail, isDirectVideoUrl } from '../utils/videoHelper';
import { logActivity } from '../utils/activityLogger';
import { HighlightText } from './HighlightText';
import { ItemCardSkeletonGrid } from './ItemCard';
import { getCategoryThumbnailSvg } from './TopContentBreakdownWidget';
import {
  EmbeddedFirestoreAlbumSlideshow,
  SLIDESHOW_EMBED_SPLIT_REGEX,
  parseSlideshowEmbedTag
} from './SlideshowPlayer';
import LikeReactShareBar from './LikeReactShareBar';
import VideoWatchView from './VideoWatchView';
import ShortsWatchView from './ShortsWatchView';
import ShowbizNewsView from './ShowbizNewsView';
import PhotosView from './PhotosView';
import PollViewer from './PollViewer';
import QuizViewer from './QuizViewer';
import ProductViewer from './ProductViewer';

export interface PageEventDetailViewProps {
  type: 'Pages' | 'Events' | 'Shopping' | 'Products';
  item: any;
  allItems?: any[];
  currentUser: FirebaseUser;
  currentUserProfile?: UserProfile | null;
  onClose: () => void;
  onSelectItem?: (item: any) => void;
  onEdit: () => void;
  onToggleReminder: () => void;
  onOpenVisibility: () => void;
  onActionNotice?: (msg: string) => void;
  onRefreshData?: () => void;
  onDeleteMain?: (item: any) => Promise<void> | void;
  onAddToCart?: (product: ProductItem, quantity: number) => void;
  onOpenCheckout?: (product: ProductItem, quantity: number) => void;
}

const getDeleteLabel = (tab: SubTab): string => {
  switch (tab) {
    case 'Videos':
      return 'Delete Videos';
    case 'Shorts':
      return 'Delete Shorts';
    case 'Showbiz News':
      return 'Delete News';
    case 'Photos':
      return 'Delete Photos';
    case 'Polls':
      return 'Delete Polls';
    case 'Quiz':
    case 'Quizzes':
      return 'Delete Quiz';
    case 'Products':
    case 'Shopping':
      return 'Delete Product';
    default:
      return 'Delete';
  }
};

const isSafeUrl = (url: string): boolean => {
  const trimmed = String(url || '').trim();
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
    const parsed = new URL(String(url || '').trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const isImageUrl = (url: string): boolean => {
  const trimmed = String(url || '').trim();
  if (!isSafeUrl(trimmed)) return false;
  if (/^data:image\//i.test(trimmed)) return true;
  return /\.(png|jpe?g|gif|webp|svg)(\?.*)?$/i.test(trimmed);
};

const renderInlineFormattedText = (text: string): React.ReactNode[] => {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s<>()]+)/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];

    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      nodes.push(
        <strong key={`b-${keyCounter++}`} className="font-semibold text-slate-900 dark:text-slate-100">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      nodes.push(
        <em key={`i-${keyCounter++}`} className="italic text-slate-700 dark:text-slate-300">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeExternalLink(linkMatch[2])) {
        nodes.push(
          <a
            key={`l-${keyCounter++}`}
            href={linkMatch[2].trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:text-blue-700 dark:hover:text-blue-300 font-medium break-words"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else if (/^https?:\/\//i.test(token) && isSafeExternalLink(token)) {
      nodes.push(
        <a
          key={`u-${keyCounter++}`}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:text-blue-700 dark:hover:text-blue-300 font-medium break-all"
        >
          {token}
        </a>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
};

interface FormattedRichTextProps {
  content: string;
  ownerUid?: string | null;
  fallbackPhotos?: Array<{ id: string; photo: string; title?: string; description?: string }>;
}

function FormattedRichText({ content, ownerUid = null, fallbackPhotos = [] }: FormattedRichTextProps) {
  const normalized = useMemo(() => {
    if (!content) return '';
    return content
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<p[^>]*>/gi, '')
      .replace(/<\/?(?:div|span)[^>]*>/gi, '')
      .trim();
  }, [content]);

  if (!normalized) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">
        No description provided.
      </p>
    );
  }

  const embedParts = normalized.split(SLIDESHOW_EMBED_SPLIT_REGEX);

  return (
    <div className="space-y-3.5 text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
      {embedParts.map((segment, segIdx) => {
        const isSlideshow =
          segment.startsWith('[embed:slideshow-photos') || segment.startsWith('[slideshow-photos]');

        if (isSlideshow) {
          const parsed = parseSlideshowEmbedTag(segment);
          return (
            <EmbeddedFirestoreAlbumSlideshow
              key={`embed-${segIdx}`}
              albumId={parsed.albumId}
              albumIds={parsed.albumIds}
              albumTitle={parsed.albumTitle}
              photoIds={parsed.photoIds}
              scope={parsed.scope}
              ownerUid={ownerUid}
              autoplay={parsed.autoplay}
              transition={parsed.transition}
              durationSeconds={parsed.durationSeconds}
              showArrows={parsed.showArrows}
              showDots={parsed.showDots}
              showCaption={parsed.showCaption}
              fallbackPhotos={fallbackPhotos}
            />
          );
        }

        const lines = segment.split(/\r?\n/);
        const blocks: React.ReactNode[] = [];
        let listBuffer: string[] = [];

        const flushList = (keySuffix: number) => {
          if (listBuffer.length === 0) return;
          blocks.push(
            <ul
              key={`ul-${segIdx}-${keySuffix}`}
              className="list-disc pl-5 space-y-1.5 text-slate-700 dark:text-slate-300"
            >
              {listBuffer.map((itemText, liIdx) => (
                <li key={`li-${liIdx}`}>{renderInlineFormattedText(itemText)}</li>
              ))}
            </ul>
          );
          listBuffer = [];
        };

        lines.forEach((rawLine, lineIdx) => {
          const line = rawLine.trim();
          if (!line) {
            flushList(lineIdx);
            return;
          }

          const listMatch = line.match(/^[-*•]\s+(.*)$/);
          if (listMatch) {
            listBuffer.push(listMatch[1]);
            return;
          }

          flushList(lineIdx);

          const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
          if (imgMatch && isSafeUrl(imgMatch[2])) {
            blocks.push(
              <figure key={`img-${segIdx}-${lineIdx}`} className="my-3 space-y-1.5">
                <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                  <img
                    src={imgMatch[2].trim()}
                    alt={imgMatch[1] || 'Attached media'}
                    referrerPolicy="no-referrer"
                    className="w-full h-auto max-h-[480px] object-contain mx-auto block"
                  />
                </div>
                {imgMatch[1] && (
                  <figcaption className="text-xs text-slate-500 dark:text-slate-400 text-center">
                    {imgMatch[1]}
                  </figcaption>
                )}
              </figure>
            );
            return;
          }

          if (isImageUrl(line)) {
            blocks.push(
              <div
                key={`rawimg-${segIdx}-${lineIdx}`}
                className="my-3 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900"
              >
                <img
                  src={line}
                  alt="Embedded visual"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto max-h-[480px] object-contain mx-auto block"
                />
              </div>
            );
            return;
          }

          const embedUrl = getEmbedUrl(line);
          if (embedUrl && /^https?:\/\//i.test(line)) {
            blocks.push(
              <div
                key={`vid-${segIdx}-${lineIdx}`}
                className="my-3 aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950"
              >
                <iframe
                  src={embedUrl}
                  title="Embedded video"
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            );
            return;
          }

          if (isDirectVideoUrl(line) && isSafeExternalLink(line)) {
            blocks.push(
              <div
                key={`dvid-${segIdx}-${lineIdx}`}
                className="my-3 aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950"
              >
                <video src={line} controls className="w-full h-full object-contain" />
              </div>
            );
            return;
          }

          if (line.startsWith('### ')) {
            blocks.push(
              <h4
                key={`h3-${segIdx}-${lineIdx}`}
                className="text-base font-bold text-slate-900 dark:text-slate-100 pt-2"
              >
                {renderInlineFormattedText(line.slice(4))}
              </h4>
            );
            return;
          }
          if (line.startsWith('## ')) {
            blocks.push(
              <h3
                key={`h2-${segIdx}-${lineIdx}`}
                className="text-lg font-bold text-slate-900 dark:text-slate-100 pt-2"
              >
                {renderInlineFormattedText(line.slice(3))}
              </h3>
            );
            return;
          }
          if (line.startsWith('# ')) {
            blocks.push(
              <h2
                key={`h1-${segIdx}-${lineIdx}`}
                className="text-xl font-bold text-slate-900 dark:text-slate-100 pt-2"
              >
                {renderInlineFormattedText(line.slice(2))}
              </h2>
            );
            return;
          }
          if (line.startsWith('> ')) {
            blocks.push(
              <blockquote
                key={`bq-${segIdx}-${lineIdx}`}
                className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 italic text-slate-600 dark:text-slate-300"
              >
                {renderInlineFormattedText(line.slice(2))}
              </blockquote>
            );
            return;
          }

          blocks.push(
            <p key={`p-${segIdx}-${lineIdx}`} className="break-words">
              {renderInlineFormattedText(line)}
            </p>
          );
        });

        flushList(lines.length);
        return <React.Fragment key={`seg-${segIdx}`}>{blocks}</React.Fragment>;
      })}
    </div>
  );
}

export default function PageEventDetailView({
  type,
  item,
  allItems = [],
  currentUser,
  currentUserProfile,
  onClose,
  onSelectItem,
  onEdit,
  onToggleReminder,
  onOpenVisibility,
  onActionNotice,
  onRefreshData,
  onDeleteMain,
  onAddToCart,
  onOpenCheckout
}: PageEventDetailViewProps) {
  const isPages = type === 'Pages';
  const activeColName = isPages ? 'pages' : 'events';
  const singularLabel = isPages ? 'Page' : 'Event';
  const pluralLabel = isPages ? 'Pages' : 'Events';

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [liveItem, setLiveItem] = useState<any>(item);

  useEffect(() => {
    setLiveItem(item);
  }, [item]);

  const ownerUid =
    liveItem?._ownerUid ||
    liveItem?.ownerUid ||
    liveItem?.userId ||
    liveItem?.ownerId ||
    currentUser?.uid ||
    '';
  const locationKey = isPages ? 'pageLocation' : 'eventLocation';
  const itemLocationValue = liveItem?.[locationKey] || liveItem?.title || '';

  const userRole =
    getUserCollaborationRole(liveItem, currentUser?.email, currentUser?.uid) || 'Owner';
  const isOwnerOrAdmin =
    userRole === 'Owner' ||
    userRole === 'Editor' ||
    !liveItem?.ownerUid ||
    liveItem.ownerUid === currentUser?.uid ||
    liveItem.userId === currentUser?.uid;
  const canEdit = isOwnerOrAdmin;
  const canDelete =
    userRole === 'Owner' ||
    !liveItem?.ownerUid ||
    liveItem.ownerUid === currentUser?.uid ||
    liveItem.userId === currentUser?.uid;

  // Navigation tab state
  const [activeTab, setActiveTab] = useState<SubTab>('Videos');
  const [tabItems, setTabItems] = useState<any[]>([]);
  const [tabLoading, setTabLoading] = useState(false);
  const [tabError, setTabError] = useState<string | null>(null);
  const [tabRetryKey, setTabRetryKey] = useState(0);

  // Inline selected linked item preview (zero extra Back button)
  const [selectedMediaDetail, setSelectedMediaDetail] = useState<any | null>(null);

  // Related Pages / Events
  const [relatedItems, setRelatedItems] = useState<any[]>([]);
  const [relatedLoading, setRelatedLoading] = useState(true);
  const [relatedError, setRelatedError] = useState<string | null>(null);
  const [relatedRetryKey, setRelatedRetryKey] = useState(0);

  // Search, menus, modals
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMediaMenuId, setActiveMediaMenuId] = useState<string | null>(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<any | null>(null);
  const [isDeletingMedia, setIsDeletingMedia] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Inappropriate content');
  const [reportDetails, setReportDetails] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [coverImgError, setCoverImgError] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  // Reset transient state when switching Page / Event
  useEffect(() => {
    setSelectedMediaDetail(null);
    setSearchQuery('');
    setShowMoreMenu(false);
    setActiveMediaMenuId(null);
    setCoverImgError(false);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [item?.id]);

  // Live Firestore document sync for engagement & updates
  useEffect(() => {
    if (!item?.id || !ownerUid || item?.isLocalOnly) return;
    const unsub = onSnapshot(
      doc(db, 'users', ownerUid, activeColName, item.id),
      (snap) => {
        if (snap.exists()) {
          setLiveItem({ id: snap.id, ...snap.data() });
        }
      },
      () => {}
    );
    return () => unsub();
  }, [item?.id, ownerUid, activeColName, item?.isLocalOnly]);

  // Event countdown clock
  useEffect(() => {
    if (isPages) return;
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isPages]);

  const countdownInfo = useMemo(() => {
    if (isPages || !liveItem?.startDate) return null;

    let startMs = 0;
    const startParts = String(liveItem.startDate || '').split('-');
    const startTimeParts = String(liveItem.startTime || '00:00').split(':');
    if (startParts.length === 3) {
      startMs = new Date(
        parseInt(startParts[0], 10),
        parseInt(startParts[1], 10) - 1,
        parseInt(startParts[2], 10),
        parseInt(startTimeParts[0] || '0', 10),
        parseInt(startTimeParts[1] || '0', 10),
        0
      ).getTime();
    } else {
      startMs = new Date(`${liveItem.startDate}T${liveItem.startTime || '00:00'}`).getTime();
    }

    let endMs = 0;
    if (liveItem.endDate) {
      const endParts = String(liveItem.endDate).split('-');
      const endTimeParts = String(liveItem.endTime || '23:59').split(':');
      if (endParts.length === 3) {
        endMs = new Date(
          parseInt(endParts[0], 10),
          parseInt(endParts[1], 10) - 1,
          parseInt(endParts[2], 10),
          parseInt(endTimeParts[0] || '23', 10),
          parseInt(endTimeParts[1] || '59', 10),
          59
        ).getTime();
      } else {
        endMs = new Date(`${liveItem.endDate}T${liveItem.endTime || '23:59'}`).getTime();
      }
    }

    if (isNaN(startMs)) return null;
    const now = currentTime;

    if (now < startMs) {
      const diff = Math.max(0, startMs - now);
      return {
        status: 'upcoming' as const,
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000)
      };
    }
    if (endMs && now < endMs) {
      const diff = Math.max(0, endMs - now);
      return {
        status: 'live' as const,
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000)
      };
    }
    return {
      status: 'ended' as const,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0
    };
  }, [isPages, liveItem?.startDate, liveItem?.startTime, liveItem?.endDate, liveItem?.endTime, currentTime]);

  // Outside click / Escape dismissal for menus
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.card-more-menu-container')) {
        setActiveMediaMenuId(null);
      }
      if (!(e.target as HTMLElement).closest('.header-more-menu-container')) {
        setShowMoreMenu(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowMoreMenu(false);
        setActiveMediaMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Fetch linked media content for the selected navigation tab
  const fetchLinkedContent = useCallback(async () => {
    if (!currentUser && !ownerUid) return;
    setTabLoading(true);
    setTabError(null);

    let col = 'videos';
    if (activeTab === 'Shorts') col = 'shorts';
    if (activeTab === 'Showbiz News') col = 'showbizNews';
    if (activeTab === 'Photos') col = 'photos';
    if (activeTab === 'Polls') col = 'polls';
    if (activeTab === 'Quiz' || activeTab === 'Quizzes') col = 'quiz';
    if (activeTab === 'Products' || activeTab === 'Shopping') col = 'products';

    const targetUid = ownerUid || currentUser?.uid;
    try {
      const colRef = collection(db, 'users', targetUid, col);
      const snap = await getDocs(colRef);
      const allFetched = snap.docs.map((d) => ({ id: d.id, _ownerUid: targetUid, ...d.data() }));

      const matched = allFetched.filter((i: any) => {
        if (i.isDeleted) return false;
        if (activeTab === 'Products' || activeTab === 'Shopping') {
          if (isPages) {
            return (
              i.pageLocation === itemLocationValue ||
              i.pageLocation === liveItem?.title ||
              i.pageLocation === liveItem?.id ||
              (Array.isArray(i.tags) && i.tags.includes(liveItem?.title))
            );
          }
          return (
            i.eventLocation === itemLocationValue ||
            i.eventLocation === liveItem?.title ||
            i.eventLocation === liveItem?.id ||
            (Array.isArray(i.tags) && i.tags.includes(liveItem?.title))
          );
        }
        if (isPages) {
          return (
            i.pageLocation === itemLocationValue ||
            i.pageLocation === liveItem?.title ||
            i.pageLocation === liveItem?.id
          );
        }
        return (
          i.eventLocation === itemLocationValue ||
          i.eventLocation === liveItem?.title ||
          i.eventLocation === liveItem?.id
        );
      });

      setTabItems(matched);
    } catch (err) {
      console.warn('Failed to load linked media:', err);
      setTabError(`Could not load linked ${activeTab === 'Quiz' ? 'quizzes' : activeTab.toLowerCase()}.`);
      setTabItems([]);
    } finally {
      setTabLoading(false);
    }
  }, [activeTab, itemLocationValue, liveItem?.title, liveItem?.id, currentUser?.uid, ownerUid, isPages]);

  useEffect(() => {
    fetchLinkedContent();
  }, [fetchLinkedContent, tabRetryKey]);

  // Fetch Related Pages / Events
  const fetchRelated = useCallback(async () => {
    setRelatedLoading(true);
    setRelatedError(null);

    const targetUid = ownerUid || currentUser?.uid;
    try {
      let pool: any[] = Array.isArray(allItems) ? [...allItems] : [];

      if (targetUid) {
        const snap = await getDocs(collection(db, 'users', targetUid, activeColName));
        const cloud = snap.docs.map((d) => ({ id: d.id, _ownerUid: targetUid, ...d.data() }));
        const seen = new Set(cloud.map((c) => c.id));
        pool = [...cloud, ...pool.filter((p) => !seen.has(p.id))];
      }

      const filtered = pool
        .filter((it) => it && it.id !== liveItem?.id && !it.isDeleted)
        .slice(0, 6);
      setRelatedItems(filtered);
    } catch (err) {
      console.warn('Failed to load related items:', err);
      const fallback = (allItems || []).filter((it) => it && it.id !== liveItem?.id && !it.isDeleted).slice(0, 6);
      if (fallback.length > 0) {
        setRelatedItems(fallback);
      } else {
        setRelatedError(`Unable to load related ${pluralLabel.toLowerCase()}.`);
      }
    } finally {
      setRelatedLoading(false);
    }
  }, [ownerUid, currentUser?.uid, activeColName, allItems, liveItem?.id, pluralLabel]);

  useEffect(() => {
    fetchRelated();
  }, [fetchRelated, relatedRetryKey]);

  const filteredTabItems = useMemo(() => {
    if (!searchQuery.trim()) return tabItems;
    const q = searchQuery.toLowerCase().trim();
    return tabItems.filter((mediaItem) => {
      const title = String(mediaItem.title || '').toLowerCase();
      const desc = String(mediaItem.description || mediaItem.document || '').toLowerCase();
      return title.includes(q) || desc.includes(q);
    });
  }, [tabItems, searchQuery]);

  // Attached photos/videos directly stored on this Page/Event item
  const attachedPhotos = useMemo(() => {
    const list: Array<{ id: string; photo: string; title?: string; description?: string }> = [];
    if (Array.isArray(liveItem?.otherPhoto)) {
      liveItem.otherPhoto.forEach((p: any, idx: number) => {
        const isObj = typeof p === 'object' && p !== null;
        const url = isObj ? p.photo : p;
        if (typeof url === 'string' && isSafeUrl(url)) {
          list.push({
            id: isObj && p.id ? p.id : `attached-${idx}`,
            photo: url.trim(),
            title: isObj ? p.title : undefined,
            description: isObj ? p.description : undefined
          });
        }
      });
    }
    if (Array.isArray(liveItem?.photos)) {
      liveItem.photos.forEach((p: any, idx: number) => {
        const url = typeof p === 'string' ? p : p?.photo;
        if (typeof url === 'string' && isSafeUrl(url) && !list.some((x) => x.photo === url.trim())) {
          list.push({ id: `photo-${idx}`, photo: url.trim() });
        }
      });
    }
    return list;
  }, [liveItem?.otherPhoto, liveItem?.photos]);

  const slideshowFallbackPhotos = useMemo(() => {
    const merged: Array<{ id: string; photo: string; title?: string; description?: string }> = [];
    const seen = new Set<string>();
    if (Array.isArray(liveItem?.selectedOtherPhotos)) {
      liveItem.selectedOtherPhotos.forEach((p: any, idx: number) => {
        const url = typeof p?.url === 'string' ? p.url.trim() : '';
        if (!url || !isSafeUrl(url) || seen.has(url)) return;
        seen.add(url);
        merged.push({
          id: p.id || `selected-${idx}`,
          photo: url,
          title: p.title || `Photo ${idx + 1}`,
          description: p.description || ''
        });
      });
    }
    attachedPhotos.forEach((p) => {
      if (!p.photo || seen.has(p.photo)) return;
      seen.add(p.photo);
      merged.push(p);
    });
    return merged;
  }, [liveItem?.selectedOtherPhotos, attachedPhotos]);

  const attachedVideoUrl = useMemo(() => {
    const raw = String(liveItem?.videoUrl || '').trim();
    return raw && isSafeExternalLink(raw) ? raw : '';
  }, [liveItem?.videoUrl]);

  const handleDefaultAddToCart = (product: ProductItem, quantity: number) => {
    if (onAddToCart) {
      onAddToCart(product, quantity);
      return;
    }
    try {
      const pid = product.id || String(Date.now());
      const raw = localStorage.getItem('dmm_user_cart');
      const currentCart: CartItem[] = raw ? JSON.parse(raw) : [];
      const existingIdx = currentCart.findIndex((c) => c.productId === pid);
      if (existingIdx > -1) {
        currentCart[existingIdx].quantity += quantity;
      } else {
        currentCart.push({
          id: pid,
          productId: pid,
          title: product.title,
          photo: product.photo || '',
          pricing: product.pricing,
          quantity
        });
      }
      localStorage.setItem('dmm_user_cart', JSON.stringify(currentCart));
      window.dispatchEvent(new Event('dmm-cart-updated'));
      onActionNotice?.(`Added "${product.title}" (${quantity}x) to your cart.`);
    } catch {
      onActionNotice?.('Unable to update cart.');
    }
  };

  const handleDeleteLinkedMedia = async (media: any) => {
    if (!currentUser || !media) return;
    setIsDeletingMedia(true);
    let col = 'videos';
    if (activeTab === 'Shorts') col = 'shorts';
    if (activeTab === 'Showbiz News') col = 'showbizNews';
    if (activeTab === 'Photos') col = 'photos';
    if (activeTab === 'Polls') col = 'polls';
    if (activeTab === 'Quiz' || activeTab === 'Quizzes') col = 'quiz';
    if (activeTab === 'Products' || activeTab === 'Shopping') col = 'products';
    const delCol =
      activeTab === 'Products' || activeTab === 'Shopping' ? 'deleted_product' : `${col}_deleted`;
    const targetUid = media._ownerUid || ownerUid || currentUser.uid;
    const itemToTrash = {
      ...media,
      deletedAt: new Date().toISOString(),
      scheduledDays: 100,
      isDeleted: true
    };

    try {
      await setDoc(
        doc(db, 'users', targetUid, delCol, media.id),
        { ...itemToTrash, deletedAt: serverTimestamp() },
        { merge: true }
      );
      await deleteDoc(doc(db, 'users', targetUid, col, media.id));
    } catch (err) {
      console.warn('Failed to delete media item:', err);
    }

    setTabItems((prev) => prev.filter((it) => it.id !== media.id));
    if (selectedMediaDetail?.id === media.id) {
      setSelectedMediaDetail(null);
    }

    try {
      const cached = localStorage.getItem(`dmm_local_${col}_${targetUid}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        localStorage.setItem(
          `dmm_local_${col}_${targetUid}`,
          JSON.stringify(parsed.filter((it: any) => it.id !== media.id))
        );
      }
    } catch {}

    onActionNotice?.(
      `Deleted ${
        activeTab === 'Quizzes' || activeTab === 'Quiz'
          ? 'Quiz'
          : activeTab === 'Showbiz News'
          ? 'News'
          : activeTab
      } "${media.title || 'Item'}" from ${singularLabel}.`
    );
    onRefreshData?.();
    setItemToDelete(null);
    setIsDeletingMedia(false);
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingReport(true);
    try {
      if (currentUser?.uid) {
        await addDoc(collection(db, 'users', currentUser.uid, 'policyReports'), {
          targetType: singularLabel,
          targetId: liveItem?.id || '',
          targetTitle: liveItem?.title || '',
          reason: reportReason,
          details: reportDetails.trim(),
          status: 'submitted',
          createdAt: serverTimestamp()
        });
      }
      logActivity({
        action: 'STATUS_CHANGE',
        category: pluralLabel,
        title: `Reported ${singularLabel} "${liveItem?.title || 'Item'}"`,
        details: `Reason: ${reportReason}${reportDetails ? ` | ${reportDetails}` : ''}`,
        section: pluralLabel,
        userId: currentUser?.uid || 'guest',
        userEmail: currentUser?.email || undefined,
        status: 'warning'
      }).catch(() => {});
      onActionNotice?.('Report submitted successfully. Thank you for keeping the community safe.');
      setShowReportModal(false);
      setReportDetails('');
    } catch {
      onActionNotice?.('Failed to submit report. Please try again.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const coverUrl =
    !coverImgError && liveItem?.coverPhoto && isSafeUrl(liveItem.coverPhoto)
      ? liveItem.coverPhoto
      : getCategoryThumbnailSvg(
          pluralLabel,
          liveItem?.title || singularLabel,
          liveItem?.id || 'default'
        );

  const isPublished =
    liveItem?.visibility === 'Published' ||
    liveItem?.visibility === 'Public' ||
    !liveItem?.visibility;

  const renderInlineMediaViewer = () => {
    if (!selectedMediaDetail) return null;
    const normalizedSubTab: SubTab =
      activeTab === 'Quiz'
        ? 'Quizzes'
        : activeTab === 'Shopping'
        ? 'Products'
        : activeTab;

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B]">
          <div className="flex items-center gap-2 min-w-0 text-xs text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100 shrink-0">
              {activeTab === 'Quizzes' || activeTab === 'Quiz' ? 'Quiz' : activeTab}
            </span>
            <span aria-hidden="true">&middot;</span>
            <span className="truncate font-medium">{selectedMediaDetail.title || 'Untitled'}</span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedMediaDetail(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
            aria-label={`Close ${activeTab} preview`}
          >
            <X size={13} />
            <span>All {activeTab}</span>
          </button>
        </div>

        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl p-4 sm:p-6">
          {normalizedSubTab === 'Videos' ? (
            <VideoWatchView
              item={selectedMediaDetail}
              subTab="Videos"
              currentUser={currentUser}
              currentUserProfile={currentUserProfile}
              relatedFallbackItems={tabItems}
              onSelectVideo={(rel) => setSelectedMediaDetail(rel)}
              onDelete={(it) => setItemToDelete(it)}
            />
          ) : normalizedSubTab === 'Shorts' ? (
            <ShortsWatchView
              item={selectedMediaDetail}
              subTab="Shorts"
              currentUser={currentUser}
              currentUserProfile={currentUserProfile}
              relatedFallbackItems={tabItems}
              onSelectShort={(rel) => setSelectedMediaDetail(rel)}
              onDelete={(it) => setItemToDelete(it)}
            />
          ) : normalizedSubTab === 'Showbiz News' ? (
            <ShowbizNewsView
              item={selectedMediaDetail}
              subTab="Showbiz News"
              currentUser={currentUser}
              currentUserProfile={currentUserProfile}
              relatedFallbackItems={tabItems}
              onSelectArticle={(rel) => setSelectedMediaDetail(rel)}
              onDelete={(it) => setItemToDelete(it)}
            />
          ) : normalizedSubTab === 'Photos' ? (
            <PhotosView
              item={selectedMediaDetail}
              subTab="Photos"
              currentUser={currentUser}
              currentUserProfile={currentUserProfile}
              relatedFallbackItems={tabItems}
              onSelectPhoto={(rel) => setSelectedMediaDetail(rel)}
              onDelete={(it) => setItemToDelete(it)}
            />
          ) : normalizedSubTab === 'Polls' ? (
            <PollViewer
              item={selectedMediaDetail}
              subTab="Polls"
              currentUser={currentUser}
              currentUserProfile={currentUserProfile}
              relatedFallbackItems={tabItems}
              onSelectPoll={(rel) => setSelectedMediaDetail(rel)}
              onDelete={(it) => setItemToDelete(it)}
            />
          ) : normalizedSubTab === 'Quizzes' ? (
            <QuizViewer
              item={selectedMediaDetail}
              subTab="Quizzes"
              currentUser={currentUser}
              currentUserProfile={currentUserProfile}
              relatedFallbackItems={tabItems}
              onSelectQuiz={(rel) => setSelectedMediaDetail(rel)}
              onDelete={(it) => setItemToDelete(it)}
            />
          ) : (
            <ProductViewer
              item={selectedMediaDetail}
              subTab="Products"
              currentUser={currentUser}
              currentUserProfile={currentUserProfile}
              relatedFallbackItems={tabItems}
              onSelectProduct={(rel) => setSelectedMediaDetail(rel)}
              onAddToCart={handleDefaultAddToCart}
              onCheckout={onOpenCheckout}
              onDelete={(it) => setItemToDelete(it)}
            />
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      ref={scrollContainerRef}
      className="flex-1 flex flex-col h-full min-h-0 bg-slate-50 dark:bg-[#09090B] overflow-y-auto font-['Montserrat',sans-serif] text-slate-900 dark:text-slate-100 animate-in fade-in duration-150"
    >
      {/* 1. Content Cover Image Header */}
      <div className="relative w-full aspect-video sm:aspect-[21/9] max-h-[360px] bg-slate-900 overflow-hidden shrink-0">
        <img
          src={coverUrl}
          alt={liveItem?.title || `${singularLabel} Cover`}
          referrerPolicy="no-referrer"
          onError={() => setCoverImgError(true)}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/45 pointer-events-none" />

        {/* Existing Top-Left Exit + Centered Search Bar */}
        <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-2xl bg-black/60 hover:bg-black/80 text-white backdrop-blur-md transition-all cursor-pointer shadow-lg active:scale-95 flex items-center justify-center min-w-[40px] min-h-[40px] shrink-0 border border-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            title={`Close ${singularLabel}`}
            aria-label={`Close ${singularLabel}`}
          >
            <ArrowLeft size={18} />
          </button>

          <div className="relative flex-1 max-w-md mx-auto">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search in ${singularLabel.toLowerCase()}...`}
              aria-label={`Search in ${singularLabel.toLowerCase()}`}
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-black/55 hover:bg-black/70 focus:bg-black/85 text-white placeholder-white/65 border border-white/20 focus:border-white/50 rounded-2xl backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-white/30 shadow-lg transition-all"
            />
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-white/75 pointer-events-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/75 hover:text-white p-1 rounded-full hover:bg-white/15 transition-colors cursor-pointer"
                title="Clear search"
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="w-10 shrink-0 hidden sm:block" aria-hidden="true" />
        </div>
      </div>

      {/* 2. Content Header & Information */}
      <div className="w-full bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-[#1E293B] shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
          {/* Title + Right-Aligned Three-Dot More Options Menu */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-blue-600 dark:text-blue-400">
                  {singularLabel}
                </span>
                {liveItem?.category && (
                  <>
                    <span aria-hidden="true">&middot;</span>
                    <span>{liveItem.category}</span>
                  </>
                )}
                <span aria-hidden="true">&middot;</span>
                {isOwnerOrAdmin ? (
                  <button
                    type="button"
                    onClick={onOpenVisibility}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
                    title="Change visibility"
                  >
                    {isPublished ? (
                      <Globe size={12} className="text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Lock size={12} className="text-slate-500" />
                    )}
                    <span>{liveItem?.visibility || (isPages ? 'Published' : 'Public')}</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    {isPublished ? <Globe size={12} /> : <Lock size={12} />}
                    <span>{liveItem?.visibility || (isPages ? 'Published' : 'Public')}</span>
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 tracking-tight leading-snug break-words [text-wrap:balance]">
                {liveItem?.title || `Untitled ${singularLabel}`}
              </h1>
            </div>

            {/* Event Reminder + More Options Three-Dot Menu (Aligned Right) */}
            <div className="flex items-center gap-2 shrink-0">
              {!isPages && (
                <button
                  type="button"
                  onClick={onToggleReminder}
                  className={`inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                    liveItem?.isReminded
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                      : 'bg-slate-50 dark:bg-[#1E293B] border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#334155]'
                  }`}
                >
                  {liveItem?.isReminded ? <BellRing size={14} /> : <Bell size={14} />}
                  <span className="hidden sm:inline">{liveItem?.isReminded ? 'Reminder Set' : 'Remind Me'}</span>
                </button>
              )}

              <div className="relative header-more-menu-container shrink-0">
                <button
                  type="button"
                  onClick={() => setShowMoreMenu((prev) => !prev)}
                  className="w-10 h-10 rounded-xl border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] hover:bg-slate-100 dark:hover:bg-[#334155] text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  title="More Options"
                  aria-label="More Options"
                  aria-expanded={showMoreMenu}
                >
                  <MoreVertical size={18} />
                </button>

              {showMoreMenu && (
                <div
                  role="menu"
                  aria-orientation="vertical"
                  className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-[#0F172A] rounded-2xl shadow-xl border border-slate-200 dark:border-[#334155] p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150"
                >
                  {canEdit && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowMoreMenu(false);
                        onEdit();
                      }}
                      className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E293B] rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                    >
                      <Pencil size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>Edit {singularLabel}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={async () => {
                      setShowMoreMenu(false);
                      try {
                        await navigator.clipboard.writeText(window.location.href);
                        onActionNotice?.('Link copied to clipboard.');
                      } catch {
                        onActionNotice?.('Unable to copy link.');
                      }
                    }}
                    className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E293B] rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                  >
                    <Link2 size={14} className="text-slate-500 dark:text-slate-400 shrink-0" />
                    <span>Copy Link</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowMoreMenu(false);
                      setShowReportModal(true);
                    }}
                    className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E293B] rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                  >
                    <Flag size={14} className="text-amber-500 shrink-0" />
                    <span>Report</span>
                  </button>
                  {canDelete && (
                    <>
                      <div className="my-1 border-t border-slate-100 dark:border-[#1E293B]" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setShowMoreMenu(false);
                          setItemToDelete({ ...liveItem, isPageOrEventMain: true });
                        }}
                        className="w-full px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                      >
                        <Trash2 size={14} className="shrink-0" />
                        <span>Delete {singularLabel}</span>
                      </button>
                    </>
                  )}
                </div>
              )}
              </div>
            </div>
          </div>

          {/* 3. Content Information: Description, Event Schedule, Tags & Attached Media */}
          <div className="pt-2 space-y-4">
            <FormattedRichText
              content={liveItem?.document || liveItem?.description || ''}
              ownerUid={liveItem?._ownerUid || liveItem?.ownerUid || liveItem?.userId || null}
              fallbackPhotos={slideshowFallbackPhotos}
            />

            {/* Attached Video directly on Page/Event if present */}
            {attachedVideoUrl && (
              <div className="aspect-video w-full max-w-3xl rounded-2xl overflow-hidden border border-slate-200 dark:border-[#1E293B] bg-slate-950">
                {isDirectVideoUrl(attachedVideoUrl) ? (
                  <video src={attachedVideoUrl} controls className="w-full h-full object-contain" />
                ) : getEmbedUrl(attachedVideoUrl) ? (
                  <iframe
                    src={getEmbedUrl(attachedVideoUrl) || undefined}
                    title={liveItem?.title || 'Attached video'}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : null}
              </div>
            )}

            {/* Attached Photos directly on Page/Event if present */}
            {attachedPhotos.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
                {attachedPhotos.map((p, idx) => (
                  <figure
                    key={p.id || idx}
                    className="rounded-2xl overflow-hidden border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-slate-900"
                  >
                    <div className="aspect-video overflow-hidden">
                      <img
                        src={p.photo}
                        alt={p.title || `${singularLabel} photo ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {(p.title || p.description) && (
                      <figcaption className="p-3 text-xs space-y-0.5">
                        {p.title && (
                          <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {p.title}
                          </div>
                        )}
                        {p.description && (
                          <div className="text-slate-500 dark:text-slate-400 line-clamp-2">
                            {p.description}
                          </div>
                        )}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            )}

            {/* Event Schedule & Countdown Details */}
            {!isPages && (liveItem?.startDate || liveItem?.endDate || liveItem?.eventLocation) && (
              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                  {liveItem.startDate && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] tabular-nums">
                      <Calendar size={14} className="text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>
                        Starts: {liveItem.startDate}
                        {liveItem.startTime ? ` (${liveItem.startTime})` : ''}
                      </span>
                    </div>
                  )}
                  {liveItem.endDate && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] tabular-nums">
                      <Clock size={14} className="text-rose-600 dark:text-rose-400 shrink-0" />
                      <span>
                        Ends: {liveItem.endDate}
                        {liveItem.endTime ? ` (${liveItem.endTime})` : ''}
                      </span>
                    </div>
                  )}
                  {liveItem.eventLocation && liveItem.eventLocation !== liveItem.title && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155]">
                      <MapPin size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>{liveItem.eventLocation}</span>
                    </div>
                  )}
                </div>

                {countdownInfo && (
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-[#1E293B]/70 border border-slate-200 dark:border-[#334155] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center shrink-0">
                        <Clock size={16} />
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 block">
                          {countdownInfo.status === 'upcoming'
                            ? 'Event Starts In'
                            : countdownInfo.status === 'live'
                            ? 'Event Live Now'
                            : 'Event Concluded'}
                        </span>
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {countdownInfo.days}d {String(countdownInfo.hours).padStart(2, '0')}h{' '}
                          {String(countdownInfo.minutes).padStart(2, '0')}m{' '}
                          {String(countdownInfo.seconds).padStart(2, '0')}s
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 tabular-nums shrink-0">
                      {[
                        { label: 'Days', value: String(countdownInfo.days) },
                        { label: 'Hours', value: String(countdownInfo.hours).padStart(2, '0') },
                        { label: 'Mins', value: String(countdownInfo.minutes).padStart(2, '0') },
                        { label: 'Secs', value: String(countdownInfo.seconds).padStart(2, '0') }
                      ].map((unit) => (
                        <div
                          key={unit.label}
                          className="px-2.5 py-1 bg-white dark:bg-[#0F172A] rounded-xl border border-slate-200 dark:border-[#334155] text-center min-w-[46px]"
                        >
                          <span className="block text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                            {unit.value}
                          </span>
                          <span className="block text-[9px] font-medium text-slate-500 dark:text-slate-400">
                            {unit.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 4. Engagement Section (Icon-Only Like, Reaction, Share + Counts) */}
            <LikeReactShareBar
              item={liveItem}
              subTab={type}
              itemTitle={liveItem?.title}
              iconOnly={true}
              menuPlacement="bottom"
              className="mt-2"
            />
          </div>
        </div>
      </div>

      {/* 5. Existing Navigation Tabs Bar (Unchanged) */}
      <div className="px-4 sm:px-6 py-2 border-b border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F172A] flex items-center justify-between gap-3 shrink-0 overflow-x-auto no-scrollbar">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 sm:gap-2 no-scrollbar py-0.5 touch-pan-x scroll-smooth">
            {(['Videos', 'Shorts', 'Showbiz News', 'Photos', 'Polls', 'Quiz', 'Products'] as string[]).map(
              (tabLabel) => {
                const isActive = activeTab === tabLabel;
                return (
                  <button
                    key={tabLabel}
                    type="button"
                    onClick={() => {
                      setActiveTab(tabLabel as SubTab);
                      setSelectedMediaDetail(null);
                    }}
                    className={`px-3 sm:px-4 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap flex items-center min-h-[38px] ${
                      isActive
                        ? 'border-[#2563EB] dark:border-[#60A5FA] text-[#2563EB] dark:text-[#60A5FA] font-extrabold'
                        : 'border-transparent text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span>{tabLabel}</span>
                  </button>
                );
              }
            )}
          </div>

          {searchQuery && (
            <div className="flex items-center gap-2 shrink-0 py-1 px-2.5 bg-blue-50 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-900/40 rounded-xl text-xs">
              <span className="text-[#2563EB] dark:text-[#60A5FA] font-medium text-[11px] truncate max-w-[120px] sm:max-w-[200px]">
                &ldquo;{searchQuery}&rdquo; ({filteredTabItems.length})
              </span>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[#64748B] hover:text-rose-600 dark:hover:text-rose-400 p-0.5 cursor-pointer"
                title="Clear search filter"
                aria-label="Clear search filter"
              >
                <X size={12} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 6. View Content Section Immediately Below Navigation Bar */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10">
        {/* A. Selected Tab Content */}
        <section aria-label={`${activeTab} content`} className="space-y-4">
          {!selectedMediaDetail && (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers size={16} className="text-blue-600 dark:text-blue-400" />
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50">
                  {activeTab === 'Quiz' ? 'Quizzes' : activeTab}
                </h2>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  ({filteredTabItems.length})
                </span>
              </div>
            </div>
          )}

          {selectedMediaDetail ? (
            renderInlineMediaViewer()
          ) : tabLoading ? (
            <ItemCardSkeletonGrid activeSubTab={activeTab} count={3} />
          ) : tabError ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#0F172A] border border-rose-200 dark:border-rose-900/50 text-center space-y-3">
              <AlertCircle size={24} className="mx-auto text-rose-500" />
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{tabError}</p>
              <button
                type="button"
                onClick={() => setTabRetryKey((k) => k + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
              >
                <RefreshCw size={13} />
                <span>Retry</span>
              </button>
            </div>
          ) : tabItems.length === 0 ? (
            <div className="py-10 px-6 flex flex-col items-center justify-center text-center bg-white dark:bg-[#0F172A] rounded-2xl border border-dashed border-slate-200 dark:border-[#334155]">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isPages
                  ? `No ${activeTab} linked to this page yet`
                  : `No ${activeTab} matched with "${itemLocationValue}"`}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-md leading-relaxed">
                {isPages
                  ? `When creating new ${activeTab}, select "${liveItem?.title}" in the Page dropdown to display them here.`
                  : `When creating new ${activeTab}, select "${itemLocationValue}" in the Event Location dropdown to display them here.`}
              </p>
            </div>
          ) : filteredTabItems.length === 0 ? (
            <div className="py-10 px-6 flex flex-col items-center justify-center text-center bg-white dark:bg-[#0F172A] rounded-2xl border border-dashed border-slate-200 dark:border-[#334155]">
              <Search size={22} className="text-slate-400 mb-2" />
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                No {activeTab === 'Quiz' ? 'quizzes' : activeTab.toLowerCase()} matched &ldquo;{searchQuery}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-3 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Clear search filter
              </button>
            </div>
          ) : (
            <motion.div
              key={`${activeTab}-${searchQuery}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
            >
              {filteredTabItems.map((media) => {
                const isMediaPublished =
                  media.visibility === 'Published' || media.visibility === 'Public' || !media.visibility;

                let coverImgUrl = media.coverPhoto || '';
                if (activeTab === 'Shopping' || activeTab === 'Products') {
                  coverImgUrl = media.photo || media.coverPhoto || '';
                } else if (activeTab === 'Videos' || activeTab === 'Shorts') {
                  coverImgUrl = getVideoThumbnail(media.videoUrl, media.coverPhoto) || media.coverPhoto || '';
                } else if (activeTab === 'Photos') {
                  coverImgUrl =
                    media.coverPhoto ||
                    media.photoUrl ||
                    (Array.isArray(media.photos) && media.photos[0]) ||
                    '';
                }

                const resolvedThumb =
                  coverImgUrl && isSafeUrl(coverImgUrl)
                    ? coverImgUrl
                    : getCategoryThumbnailSvg(
                        activeTab === 'Quiz' ? 'Quizzes' : activeTab,
                        media.title || activeTab,
                        media.id || ''
                      );

                const itemSingularLabel =
                  activeTab === 'Quizzes' || activeTab === 'Quiz'
                    ? 'Quiz'
                    : activeTab === 'Showbiz News'
                    ? 'News'
                    : activeTab === 'Shopping' || activeTab === 'Products'
                    ? 'Product'
                    : activeTab === 'Shorts'
                    ? 'Short'
                    : activeTab.slice(0, -1);

                const mediaDescription =
                  media.description ||
                  media.summary ||
                  media.question ||
                  (typeof media.document === 'string'
                    ? media.document.replace(/<[^>]*>/g, '').replace(/\[embed:[^\]]+\]/gi, '').trim()
                    : '') ||
                  'No description provided.';

                const mediaDate = getCompactDateTime(media.updatedAt || media.createdAt);

                return (
                  <div
                    key={media.id}
                    onClick={() => {
                      setSelectedMediaDetail(media);
                      scrollContainerRef.current?.scrollTo({ top: 320, behavior: 'smooth' });
                    }}
                    className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl overflow-hidden flex flex-col justify-between hover:border-slate-300 dark:hover:border-[#334155] hover:shadow-md transition-all duration-200 group cursor-pointer"
                  >
                    <div
                      className={`relative ${
                        activeTab === 'Shopping' || activeTab === 'Products'
                          ? 'aspect-square'
                          : activeTab === 'Shorts'
                          ? 'aspect-[3/4] max-h-72'
                          : 'aspect-video'
                      } bg-slate-100 dark:bg-[#1E293B] overflow-hidden shrink-0`}
                    >
                      <img
                        src={resolvedThumb}
                        alt={media.title || 'Media cover'}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = getCategoryThumbnailSvg(
                            activeTab === 'Quiz' ? 'Quizzes' : activeTab,
                            media.title || activeTab,
                            media.id || 'fallback'
                          );
                        }}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />

                      {/* More Options 3-dot Menu */}
                      <div
                        className="absolute top-3 right-3 card-more-menu-container"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setActiveMediaMenuId(activeMediaMenuId === media.id ? null : media.id)
                          }
                          className="p-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md transition-colors cursor-pointer"
                          title="More options"
                          aria-label="More options"
                        >
                          <MoreVertical size={15} />
                        </button>

                        {activeMediaMenuId === media.id && (
                          <div className="absolute right-0 top-9 w-44 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl shadow-xl py-1.5 z-30">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMediaMenuId(null);
                                setSelectedMediaDetail(media);
                              }}
                              className="w-full px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E293B] flex items-center gap-2.5 cursor-pointer text-left"
                            >
                              <Eye size={14} className="text-slate-500" />
                              <span>View {itemSingularLabel}</span>
                            </button>
                            {canDelete && (
                              <>
                                <div className="my-1 border-t border-slate-100 dark:border-[#1E293B]" />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMediaMenuId(null);
                                    setItemToDelete(media);
                                  }}
                                  className="w-full px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2.5 cursor-pointer text-left"
                                >
                                  <Trash2 size={14} />
                                  <span>Delete {itemSingularLabel}</span>
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          <span>{isMediaPublished ? (media.visibility || 'Public') : media.visibility}</span>
                          {mediaDate && (
                            <>
                              <span aria-hidden="true">&middot;</span>
                              <span className="truncate">{mediaDate}</span>
                            </>
                          )}
                          {(activeTab === 'Shopping' || activeTab === 'Products') && media.pricing && (
                            <>
                              <span aria-hidden="true">&middot;</span>
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {String(media.pricing).match(/^[₱$€£]/)
                                  ? media.pricing
                                  : `₱${parseFloat(media.pricing).toLocaleString('en-US', {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2
                                    })}`}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 leading-snug line-clamp-2">
                          <HighlightText text={media.title || 'Untitled'} query={searchQuery} />
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {mediaDescription}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-[#1E293B] flex items-center justify-between text-xs font-semibold text-blue-600 dark:text-blue-400">
                        <span className="inline-flex items-center gap-1.5">
                          <Eye size={13} />
                          <span>Open {itemSingularLabel}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}
        </section>

        {/* B. Related Pages or Related Events Section */}
        <section
          aria-label={`Related ${pluralLabel}`}
          className="pt-8 border-t border-slate-200 dark:border-[#1E293B] space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-amber-500 shrink-0" />
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50">
                Related {pluralLabel}
              </h2>
              {!relatedLoading && relatedItems.length > 0 && (
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  ({relatedItems.length})
                </span>
              )}
            </div>
          </div>

          {relatedLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl overflow-hidden animate-pulse"
                >
                  <div className="aspect-video bg-slate-200 dark:bg-slate-800" />
                  <div className="p-4 space-y-2">
                    <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-3 w-full bg-slate-200 dark:bg-slate-800 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : relatedError ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-rose-200 dark:border-rose-900/50 text-center space-y-2.5">
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{relatedError}</p>
              <button
                type="button"
                onClick={() => setRelatedRetryKey((k) => k + 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 cursor-pointer"
              >
                <RefreshCw size={12} />
                <span>Retry</span>
              </button>
            </div>
          ) : relatedItems.length === 0 ? (
            <div className="py-8 px-4 rounded-2xl border border-dashed border-slate-200 dark:border-[#334155] bg-white dark:bg-[#0F172A] text-center">
              <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
                No other related {pluralLabel.toLowerCase()} available yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {relatedItems.map((rel) => {
                const relCover =
                  rel.coverPhoto && isSafeUrl(rel.coverPhoto)
                    ? rel.coverPhoto
                    : getCategoryThumbnailSvg(
                        pluralLabel,
                        rel.title || singularLabel,
                        rel.id || 'rel'
                      );
                const relDate = !isPages && rel.startDate ? rel.startDate : '';

                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => {
                      if (onSelectItem) {
                        onSelectItem(rel);
                      } else {
                        setLiveItem(rel);
                      }
                    }}
                    className="text-left bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl overflow-hidden hover:border-slate-300 dark:hover:border-[#334155] hover:shadow-md transition-all duration-200 group cursor-pointer flex flex-col"
                  >
                    <div className="aspect-video w-full bg-slate-100 dark:bg-[#1E293B] overflow-hidden shrink-0">
                      <img
                        src={relCover}
                        alt={rel.title || singularLabel}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = getCategoryThumbnailSvg(
                            pluralLabel,
                            rel.title || singularLabel,
                            rel.id || 'rel-fallback'
                          );
                        }}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          <span>{singularLabel}</span>
                          {relDate && (
                            <>
                              <span aria-hidden="true">&middot;</span>
                              <span>{relDate}</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 line-clamp-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          {rel.title || `Untitled ${singularLabel}`}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {rel.description || 'No description provided.'}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-70 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-3xl shadow-2xl p-6 relative flex flex-col gap-4 my-auto">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-[#1E293B] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                  <Flag size={18} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
                    Report {singularLabel}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Why are you reporting this content?
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isSubmittingReport && setShowReportModal(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-xl transition-colors cursor-pointer"
                aria-label="Close report dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitReport} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-900 dark:text-slate-50">
                  Reason
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded-xl text-slate-900 dark:text-slate-50 focus:outline-none"
                >
                  <option value="Inappropriate content">Inappropriate content</option>
                  <option value="Spam or misleading">Spam or misleading</option>
                  <option value="Copyright infringement">Copyright infringement</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-900 dark:text-slate-50">
                  Additional Details (Optional)
                </label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide any additional context or details..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded-xl text-slate-900 dark:text-slate-50 placeholder:text-slate-400 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isSubmittingReport}
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReport}
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {isSubmittingReport ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Flag size={14} />
                      <span>Submit Report</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#0F172A] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-[#334155] space-y-4 my-auto">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 size={20} />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-50 leading-tight">
                  {itemToDelete.isPageOrEventMain
                    ? `Delete ${singularLabel}?`
                    : `${getDeleteLabel(activeTab)} from ${singularLabel}?`}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {itemToDelete.isPageOrEventMain
                    ? `Are you sure you want to delete this ${singularLabel}? It will be moved to trash.`
                    : `Are you sure you want to delete "${itemToDelete.title || 'this item'}"? It will be moved to trash and scheduled for deletion in 100 days.`}
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isDeletingMedia}
                onClick={() => setItemToDelete(null)}
                className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingMedia}
                onClick={async () => {
                  if (itemToDelete.isPageOrEventMain) {
                    setIsDeletingMedia(true);
                    try {
                      if (onDeleteMain) {
                        await onDeleteMain(itemToDelete);
                      }
                      setItemToDelete(null);
                      onClose();
                    } catch {
                      onActionNotice?.(`Failed to delete ${singularLabel.toLowerCase()}.`);
                    } finally {
                      setIsDeletingMedia(false);
                    }
                  } else {
                    handleDeleteLinkedMedia(itemToDelete);
                  }
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                {isDeletingMedia ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={13} />
                    <span>
                      {itemToDelete.isPageOrEventMain ? 'Delete' : getDeleteLabel(activeTab)}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
