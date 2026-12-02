import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Loader2,
  Image as ImageIcon,
  AlertCircle,
  Maximize2,
  X
} from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { auth, db } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import {
  getLocalItems,
  handleFirestoreError,
  isPermissionDeniedError,
  isUnavailableOrOfflineError,
  OperationType
} from '../utils/firestoreHelper';
import {
  extractAlbumRecordFromDoc,
  isValidFirestorePhotoUrl
} from '../utils/photoUrlHelper';

export const SLIDESHOW_EMBED_SPLIT_REGEX =
  /(\[embed:slideshow-photos(?:\s+[^\]]*)?\]|\[embed:slideshow-photos:[^\]]+\]|\[slideshow-photos\])/gi;

export interface ParsedSlideshowEmbed {
  albumId: string | null;
  albumIds: string[];
  albumTitle: string | null;
  photoIds: string[];
  scope: 'all' | null;
  autoplay: boolean;
  transition: 'slide' | 'fade';
  durationSeconds: number;
  showArrows: boolean;
  showDots: boolean;
  showCaption: boolean;
}

export function parseSlideshowEmbedTag(tag: string): ParsedSlideshowEmbed {
  const idMatch = tag.match(/\bid="([^"]+)"/) || tag.match(/\[embed:slideshow-photos:([^\]]+)\]/);
  const albumIdsMatch = tag.match(/\balbumIds="([^"]+)"/i);
  const titleMatch = tag.match(/\btitle="([^"]+)"/);
  const idsMatch = tag.match(/\bids="([^"]+)"/);
  const scopeMatch = tag.match(/\bscope="(all)"/i);
  const autoplayMatch = tag.match(/\bautoplay="(true|false)"/i);
  const transitionMatch = tag.match(/\btransition="(slide|fade)"/i);
  const durationMatch = tag.match(/\bduration="(\d+(?:\.\d+)?)"/i);
  const arrowsMatch = tag.match(/\barrows="(true|false)"/i);
  const dotsMatch = tag.match(/\bdots="(true|false)"/i);
  const captionMatch = tag.match(/\bcaption="(true|false)"/i);

  const albumIds = albumIdsMatch
    ? albumIdsMatch[1].split(',').map((s) => s.trim()).filter(Boolean)
    : [];

  const photoIds = idsMatch
    ? idsMatch[1].split(',').map((s) => s.trim()).filter(Boolean)
    : [];

  return {
    albumId: idMatch ? idMatch[1] : null,
    albumIds,
    albumTitle: titleMatch ? titleMatch[1] : null,
    photoIds,
    scope: scopeMatch ? 'all' : null,
    autoplay: autoplayMatch ? autoplayMatch[1].toLowerCase() === 'true' : true,
    transition: transitionMatch && transitionMatch[1].toLowerCase() === 'fade' ? 'fade' : 'slide',
    durationSeconds: durationMatch ? Math.max(1, parseFloat(durationMatch[1]) || 3) : 3.5,
    showArrows: arrowsMatch ? arrowsMatch[1].toLowerCase() !== 'false' : true,
    showDots: dotsMatch ? dotsMatch[1].toLowerCase() !== 'false' : true,
    showCaption: captionMatch ? captionMatch[1].toLowerCase() !== 'false' : true
  };
}

export interface PhotoItem {
  id: string;
  photo: string;
  title?: string;
  caption?: string;
  description?: string;
  albumTitle?: string;
  publishedDateText?: string;
}

export interface OtherPhotosSlideshowPlayerProps {
  photos: PhotoItem[];
  isEmbedded?: boolean;
  albumTitle?: string;
  defaultAutoplay?: boolean;
  transition?: 'slide' | 'fade';
  durationSeconds?: number;
  showArrows?: boolean;
  showDots?: boolean;
  showCaption?: boolean;
}

export function OtherPhotosSlideshowPlayer({
  photos,
  isEmbedded = false,
  albumTitle,
  defaultAutoplay = true,
  transition = 'slide',
  durationSeconds = 3.5,
  showArrows = true,
  showDots = true,
  showCaption = true
}: OtherPhotosSlideshowPlayerProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [autoplay, setAutoplay] = useState(defaultAutoplay);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Set<string>>(new Set());
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setAutoplay(defaultAutoplay);
  }, [defaultAutoplay]);

  // Normalize, validate, and deduplicate photos list while preserving Firestore document order
  const normalizedPhotos = useMemo(() => {
    if (!Array.isArray(photos)) return [];
    const seenUrls = new Set<string>();
    const result: PhotoItem[] = [];

    photos.forEach((p, idx) => {
      const isObj = typeof p === 'object' && p !== null;
      const rawUrl = isObj ? p.photo || (p as any).url || '' : String(p || '');
      if (!isValidFirestorePhotoUrl(rawUrl)) return;
      const cleanUrl = rawUrl.trim();
      if (seenUrls.has(cleanUrl)) return;
      seenUrls.add(cleanUrl);

      result.push({
        id: isObj && p.id ? String(p.id) : `photo-${idx}`,
        photo: cleanUrl,
        title: isObj && p.title ? String(p.title) : '',
        caption: isObj && p.caption ? String(p.caption) : undefined,
        description: isObj && p.description ? String(p.description) : '',
        albumTitle: isObj && p.albumTitle ? String(p.albumTitle) : undefined,
        publishedDateText:
          isObj && p.publishedDateText ? String(p.publishedDateText) : undefined
      });
    });

    return result;
  }, [photos]);

  // Reset broken tracking when URLs change
  const photoUrlsSignature = useMemo(
    () => normalizedPhotos.map((p) => p.photo).join('|'),
    [normalizedPhotos]
  );

  useEffect(() => {
    setBrokenPhotoIds(new Set());
  }, [photoUrlsSignature]);

  // Keep index in bounds if photos length changes
  useEffect(() => {
    if (normalizedPhotos.length === 0) {
      setSlideIndex(0);
      setIsLightboxOpen(false);
    } else if (slideIndex >= normalizedPhotos.length) {
      setSlideIndex(0);
    }
  }, [normalizedPhotos.length, slideIndex]);

  // User interaction pauses automatic playback as requested
  const goToPrev = useCallback(() => {
    setAutoplay(false);
    if (normalizedPhotos.length <= 1) return;
    setDirection(-1);
    setSlideIndex((prev) => (prev - 1 + normalizedPhotos.length) % normalizedPhotos.length);
  }, [normalizedPhotos.length]);

  const goToNext = useCallback(() => {
    setAutoplay(false);
    if (normalizedPhotos.length <= 1) return;
    setDirection(1);
    setSlideIndex((prev) => (prev + 1) % normalizedPhotos.length);
  }, [normalizedPhotos.length]);

  const goToIndex = useCallback(
    (idx: number) => {
      setAutoplay(false);
      if (idx === slideIndex || idx < 0 || idx >= normalizedPhotos.length) return;
      setDirection(idx > slideIndex ? 1 : -1);
      setSlideIndex(idx);
    },
    [slideIndex, normalizedPhotos.length]
  );

  const handleOpenLightbox = useCallback(() => {
    setAutoplay(false);
    setIsLightboxOpen(true);
  }, []);

  // Autoplay timer (paused while lightbox is open or after user interaction)
  useEffect(() => {
    if (!autoplay || isLightboxOpen || normalizedPhotos.length <= 1) return;
    const interval = window.setInterval(() => {
      setDirection(1);
      setSlideIndex((prev) => (prev + 1) % normalizedPhotos.length);
    }, Math.max(1200, durationSeconds * 1000));
    return () => window.clearInterval(interval);
  }, [autoplay, isLightboxOpen, normalizedPhotos.length, durationSeconds]);

  // Keyboard navigation inside Lightbox
  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsLightboxOpen(false);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLightboxOpen, goToPrev, goToNext]);

  if (normalizedPhotos.length === 0) {
    return (
      <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 text-center space-y-1.5 font-['Montserrat',sans-serif]">
        <ImageIcon size={24} className="mx-auto text-zinc-400" />
        <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
          No additional photos available
        </p>
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
          Add photos to the Additional Photos field to view them in this slideshow.
        </p>
      </div>
    );
  }

  const safeIndex = slideIndex < normalizedPhotos.length ? slideIndex : 0;
  const currentPhoto = normalizedPhotos[safeIndex] || normalizedPhotos[0];
  const isCurrentBroken = brokenPhotoIds.has(currentPhoto.id);

  const slideVariants = {
    enter: (dir: number) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : transition === 'fade'
        ? { opacity: 0 }
        : { opacity: 0, x: dir > 0 ? 32 : -32 },
    center: { opacity: 1, x: 0 },
    exit: (dir: number) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : transition === 'fade'
        ? { opacity: 0 }
        : { opacity: 0, x: dir > 0 ? -32 : 32 }
  };

  return (
    <div
      className={`space-y-3 font-['Montserrat',sans-serif] ${isEmbedded ? 'my-2' : ''}`}
      tabIndex={0}
      onKeyDown={(e) => {
        if (isLightboxOpen) return;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goToPrev();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          goToNext();
        }
      }}
      aria-roledescription="carousel"
      aria-label="Additional photos slideshow"
    >
      {/* Clean Modern Gallery Card */}
      <div className="rounded-2xl overflow-hidden bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
        {/* Top Section: Outside Photo Number, Slideshow Progress Indicators, and Play Button */}
        <div className="px-4 py-2.5 bg-zinc-50 dark:bg-zinc-900/90 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
          <span className="text-xs font-bold text-zinc-700 dark:text-zinc-200 tabular-nums shrink-0">
            {safeIndex + 1} of {normalizedPhotos.length}
          </span>

          {showDots && normalizedPhotos.length > 1 ? (
            <div
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 px-1 flex-1"
              role="group"
              aria-label="Slideshow pagination indicators"
            >
              {normalizedPhotos.map((p, idx) => (
                <button
                  key={p.id || idx}
                  type="button"
                  aria-current={idx === safeIndex ? 'true' : undefined}
                  onClick={() => goToIndex(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer shrink-0 ${
                    idx === safeIndex
                      ? 'w-6 bg-zinc-900 dark:bg-indigo-400'
                      : 'w-2 bg-zinc-300 dark:bg-zinc-700 hover:bg-zinc-500 dark:hover:bg-zinc-500'
                  }`}
                />
              ))}
            </div>
          ) : (
            <div className="flex-1" />
          )}

          <button
            type="button"
            disabled={normalizedPhotos.length <= 1}
            onClick={() => setAutoplay((prev) => !prev)}
            aria-label={autoplay ? 'Pause automatic playback' : 'Resume automatic playback'}
            className={`px-3 py-1.5 min-h-[34px] rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed ${
              autoplay && normalizedPhotos.length > 1
                ? 'bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 text-white cursor-pointer'
                : 'bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 cursor-pointer'
            }`}
          >
            {autoplay && normalizedPhotos.length > 1 ? (
              <Pause size={13} />
            ) : (
              <Play size={13} className="fill-current" />
            )}
            <span>{autoplay && normalizedPhotos.length > 1 ? 'Pause' : 'Play'}</span>
          </button>
        </div>

        {/* Main Section: Additional Photos Slideshow Stage (16:9 Aspect Ratio, No Photo Number Indicators) */}
        <div className="aspect-video w-full flex items-center justify-center bg-zinc-950 relative overflow-hidden group">

          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={`${currentPhoto.id}-${safeIndex}`}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full h-full flex items-center justify-center"
            >
              {isCurrentBroken ? (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-zinc-400 bg-zinc-900">
                  <ImageIcon size={30} className="opacity-60" />
                  <span className="text-xs font-semibold text-zinc-300">
                    Image unavailable
                  </span>
                  {currentPhoto.title && (
                    <span className="text-[11px] text-zinc-500 max-w-xs truncate">
                      {currentPhoto.title}
                    </span>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenLightbox}
                  className="w-full h-full flex items-center justify-center cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                  aria-label={`Open ${currentPhoto.title || `photo ${safeIndex + 1}`} in fullscreen view`}
                >
                  <img
                    src={currentPhoto.photo}
                    alt={currentPhoto.title || `Photo ${safeIndex + 1} of ${normalizedPhotos.length}`}
                    referrerPolicy="no-referrer"
                    onError={() => {
                      setBrokenPhotoIds((prev) => new Set(prev).add(currentPhoto.id));
                    }}
                    className="w-full h-full object-contain select-none transition-transform duration-200 group-hover:scale-[1.01]"
                  />
                </button>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Subtle Expand / Lightbox trigger */}
          {!isCurrentBroken && (
            <button
              type="button"
              onClick={handleOpenLightbox}
              aria-label="Open photo lightbox"
              className="absolute top-3 right-3 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-xs transition-all cursor-pointer opacity-85 hover:opacity-100 z-10 border border-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Maximize2 size={16} />
            </button>
          )}

          {/* Previous Navigation Arrow */}
          {showArrows && normalizedPhotos.length > 1 && (
            <button
              type="button"
              onClick={goToPrev}
              className="absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-xs transition-all cursor-pointer opacity-90 hover:opacity-100 z-10 shadow-md border border-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Previous photo"
            >
              <ChevronLeft size={20} />
            </button>
          )}

          {/* Next Navigation Arrow */}
          {showArrows && normalizedPhotos.length > 1 && (
            <button
              type="button"
              onClick={goToNext}
              className="absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-xs transition-all cursor-pointer opacity-90 hover:opacity-100 z-10 shadow-md border border-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Next photo"
            >
              <ChevronRight size={20} />
            </button>
          )}
        </div>

        {/* Below Slideshow: Photo Title and Full Description (No Published/Edited Dates, No Truncation) */}
        {showCaption && (currentPhoto.title || currentPhoto.caption || currentPhoto.description) && (
          <div className="px-4 sm:px-5 py-3.5 bg-white dark:bg-zinc-900 border-t border-zinc-100 dark:border-zinc-800 space-y-1.5">
            {currentPhoto.title && (
              <h5 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                {currentPhoto.title}
              </h5>
            )}

            {currentPhoto.caption && currentPhoto.caption !== currentPhoto.title && (
              <p className="text-xs font-medium italic text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {currentPhoto.caption}
              </p>
            )}

            {currentPhoto.description && (
              <p className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                {currentPhoto.description}
              </p>
            )}
          </div>
        )}
      </div>

      {/* High-Resolution Lightbox Viewer */}
      {isLightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={currentPhoto.title || 'Photo viewer'}
          onClick={() => setIsLightboxOpen(false)}
          className="fixed inset-0 z-[80] bg-zinc-950/92 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-6 animate-in fade-in duration-150"
        >
          {/* Lightbox Top Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between gap-4 text-white max-w-6xl w-full mx-auto"
          >
            <div className="min-w-0 flex items-center gap-3">
              <span className="text-xs font-bold text-zinc-300 tabular-nums shrink-0">
                {safeIndex + 1} of {normalizedPhotos.length}
              </span>
              {currentPhoto.title && (
                <h4 className="text-sm sm:text-base font-bold text-white truncate">
                  {currentPhoto.title}
                </h4>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              aria-label="Close lightbox"
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X size={20} />
            </button>
          </div>

          {/* Lightbox Main Image */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex-1 flex items-center justify-center my-3 max-w-6xl w-full mx-auto min-h-0"
          >
            {isCurrentBroken ? (
              <div className="flex flex-col items-center justify-center gap-2 text-zinc-400">
                <ImageIcon size={38} className="opacity-60" />
                <span className="text-sm font-semibold text-zinc-300">Image unavailable</span>
              </div>
            ) : (
              <img
                src={currentPhoto.photo}
                alt={currentPhoto.title || `Photo ${safeIndex + 1}`}
                referrerPolicy="no-referrer"
                onError={() => setBrokenPhotoIds((prev) => new Set(prev).add(currentPhoto.id))}
                className="max-h-[72vh] max-w-full w-auto h-auto object-contain rounded-xl shadow-2xl select-none"
              />
            )}

            {normalizedPhotos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goToPrev}
                  aria-label="Previous photo"
                  className="absolute left-1 sm:left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/65 hover:bg-black/90 text-white flex items-center justify-center border border-white/15 cursor-pointer transition-colors"
                >
                  <ChevronLeft size={22} />
                </button>
                <button
                  type="button"
                  onClick={goToNext}
                  aria-label="Next photo"
                  className="absolute right-1 sm:right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/65 hover:bg-black/90 text-white flex items-center justify-center border border-white/15 cursor-pointer transition-colors"
                >
                  <ChevronRight size={22} />
                </button>
              </>
            )}
          </div>

          {/* Lightbox Footer Caption / Description */}
          {(currentPhoto.caption || currentPhoto.description) && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-3xl w-full mx-auto text-center space-y-1 text-zinc-200"
            >
              {currentPhoto.caption && currentPhoto.caption !== currentPhoto.title && (
                <p className="text-xs italic text-zinc-300">{currentPhoto.caption}</p>
              )}
              {currentPhoto.description && (
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
                  {currentPhoto.description}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export interface EmbeddedFirestoreAlbumSlideshowProps {
  albumId?: string | null;
  albumIds?: string[];
  albumTitle?: string | null;
  photoIds?: string[];
  scope?: 'all' | null;
  ownerUid?: string | null;
  fallbackPhotos?: PhotoItem[] | any[];
  isEmbedded?: boolean;
  autoplay?: boolean;
  transition?: 'slide' | 'fade';
  durationSeconds?: number;
  showArrows?: boolean;
  showDots?: boolean;
  showCaption?: boolean;
}

export function EmbeddedFirestoreAlbumSlideshow({
  albumId,
  albumIds = [],
  albumTitle,
  photoIds = [],
  scope = null,
  ownerUid,
  fallbackPhotos = [],
  isEmbedded = true,
  autoplay = true,
  transition = 'slide',
  durationSeconds = 3.5,
  showArrows = true,
  showDots = true,
  showCaption = true
}: EmbeddedFirestoreAlbumSlideshowProps) {
  const [authUid, setAuthUid] = useState<string | null>(() => auth.currentUser?.uid || null);
  const [albumPhotos, setAlbumPhotos] = useState<PhotoItem[]>([]);
  const [resolvedTitle, setResolvedTitle] = useState<string>(albumTitle || '');
  const [loading, setLoading] = useState<boolean>(
    Boolean(albumId || albumIds.length > 0 || photoIds.length > 0 || scope === 'all')
  );
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setAuthUid(user?.uid || null);
    });
    return () => unsubAuth();
  }, []);

  const photoIdsKey = useMemo(() => photoIds.join(','), [photoIds]);
  const albumIdsKey = useMemo(() => albumIds.join(','), [albumIds]);

  // Normalize fallbackPhotos
  const normalizedFallback: PhotoItem[] = useMemo(() => {
    if (!Array.isArray(fallbackPhotos)) return [];
    const seen = new Set<string>();
    const list: PhotoItem[] = [];
    fallbackPhotos.forEach((p, idx) => {
      const isObj = typeof p === 'object' && p !== null;
      const rawUrl = isObj ? String(p.photo || p.url || '').trim() : String(p || '').trim();
      if (!isValidFirestorePhotoUrl(rawUrl) || seen.has(rawUrl)) return;
      seen.add(rawUrl);
      list.push({
        id: isObj && p.id ? String(p.id) : `fallback-${idx}`,
        photo: rawUrl,
        title: isObj ? p.title : `Photo ${idx + 1}`,
        caption: isObj ? p.caption : undefined,
        description: isObj ? p.description : ''
      });
    });
    return list;
  }, [fallbackPhotos]);

  useEffect(() => {
    const requestedPhotoIds = photoIdsKey ? photoIdsKey.split(',').filter(Boolean) : [];
    const requestedAlbumIds = albumIdsKey ? albumIdsKey.split(',').filter(Boolean) : [];
    const hasPhotoIds = requestedPhotoIds.length > 0;
    const hasAlbumIds = requestedAlbumIds.length > 0;
    const loadAllAlbums =
      scope === 'all' || (!albumId && !hasAlbumIds && !hasPhotoIds && normalizedFallback.length === 0);

    if (!albumId && !hasAlbumIds && !hasPhotoIds && !loadAllAlbums) {
      setAlbumPhotos(normalizedFallback);
      setLoading(false);
      setErrorMsg('');
      return;
    }

    const targetUid = ownerUid || authUid;
    if (!targetUid) {
      setAlbumPhotos(normalizedFallback);
      setLoading(false);
      setErrorMsg(
        normalizedFallback.length === 0 ? 'Sign in to view My Photos Album from Firestore.' : ''
      );
      return;
    }

    setLoading(true);
    setErrorMsg('');

    // Mode 1: Specific photo IDs, multiple albumIds, or All Albums across users/{uid}/photos (+ ai_images / embedHubPhotos if referenced)
    if (hasPhotoIds || hasAlbumIds || loadAllAlbums) {
      const needAiImages = hasPhotoIds && requestedPhotoIds.some((id) => id.startsWith('ai_'));
      const needEmbedHub = hasPhotoIds && requestedPhotoIds.some((id) => id.startsWith('saved_'));

      const photosMap = new Map<string, PhotoItem>();
      const aiMap = new Map<string, PhotoItem>();
      const embedMap = new Map<string, PhotoItem>();
      const albumDocsList: NonNullable<ReturnType<typeof extractAlbumRecordFromDoc>>[] = [];

      let photosLoaded = false;
      let aiLoaded = !needAiImages;
      let embedLoaded = !needEmbedHub;
      let firstCriticalError: unknown = null;

      const rebuildFromMaps = () => {
        if (hasPhotoIds) {
          const seenUrls = new Set<string>();
          const resolved: PhotoItem[] = [];

          requestedPhotoIds.forEach((reqId) => {
            const match =
              photosMap.get(reqId) ||
              aiMap.get(reqId) ||
              embedMap.get(reqId) ||
              normalizedFallback.find((fb) => fb.id === reqId);
            if (!match || !isValidFirestorePhotoUrl(match.photo)) return;
            const cleanUrl = match.photo.trim();
            if (seenUrls.has(cleanUrl)) return;
            seenUrls.add(cleanUrl);
            resolved.push({ ...match, photo: cleanUrl });
          });

          // If all fetched collections returned nothing but normalizedFallback has entries, use normalizedFallback
          if (resolved.length === 0 && photosLoaded && aiLoaded && embedLoaded && normalizedFallback.length > 0) {
            setAlbumPhotos(normalizedFallback);
          } else {
            setAlbumPhotos(resolved);
          }
        } else {
          const seenUrls = new Set<string>();
          const orderedDocs = hasAlbumIds
            ? requestedAlbumIds
                .map((id) => albumDocsList.find((a) => a.id === id))
                .filter((a): a is NonNullable<typeof a> => Boolean(a))
            : albumDocsList;

          const resolved: PhotoItem[] = [];
          orderedDocs.forEach((album) => {
            album.photos.forEach((photo) => {
              if (seenUrls.has(photo.url)) return;
              seenUrls.add(photo.url);
              resolved.push({
                id: photo.id,
                photo: photo.url,
                title: photo.title,
                caption: photo.caption,
                description: photo.description || '',
                albumTitle: album.title,
                publishedDateText: photo.publishedDateText
              });
            });
          });
          setAlbumPhotos(resolved);
        }

        if (photosLoaded && aiLoaded && embedLoaded) {
          if (firstCriticalError && normalizedFallback.length === 0 && photosMap.size === 0 && albumDocsList.length === 0) {
            if (isPermissionDeniedError(firstCriticalError)) {
              setErrorMsg('Permission denied while reading photo albums from Firestore.');
            } else if (isUnavailableOrOfflineError(firstCriticalError)) {
              setErrorMsg('Unable to reach Firestore right now.');
            } else {
              setErrorMsg('Unable to load slideshow photos from Firestore.');
            }
          } else {
            setErrorMsg('');
          }
          setLoading(false);
        }
      };

      const colPath = `users/${targetUid}/photos`;
      const unsubPhotos = onSnapshot(
        collection(db, 'users', targetUid, 'photos'),
        (snap) => {
          photosLoaded = true;
          photosMap.clear();
          albumDocsList.length = 0;

          const albumIdSet = new Set(requestedAlbumIds);

          snap.docs.forEach((docSnap) => {
            const docId = docSnap.id;
            const data = docSnap.data();
            if (hasAlbumIds && !albumIdSet.has(docId)) return;

            const parsedAlbum = extractAlbumRecordFromDoc(docId, data);
            if (!parsedAlbum) return;
            albumDocsList.push(parsedAlbum);

            // Index raw Additional Photos (otherPhoto / otherPhotos / photos) only — never cover/primary photo
            const arraySources = [data?.otherPhoto, data?.otherPhotos, data?.photos];
            arraySources.forEach((arr) => {
              if (!Array.isArray(arr)) return;
              arr.forEach((op: any, index: number) => {
                const isObj = typeof op === 'object' && op !== null;
                const opUrl = isObj ? op.photo || op.url || op.imageUrl || op.src : op;
                if (!isValidFirestorePhotoUrl(opUrl)) return;
                const cleanOpUrl = opUrl.trim();
                const opTitle =
                  (isObj && typeof op.title === 'string' && op.title.trim()) ||
                  `${parsedAlbum.title} (${index + 1})`;
                const item: PhotoItem = {
                  id: `${docId}_other_${(isObj && op.id) || index}`,
                  photo: cleanOpUrl,
                  title: opTitle,
                  caption: isObj && typeof op.caption === 'string' ? op.caption.trim() : undefined,
                  description: isObj && typeof op.description === 'string' ? op.description : '',
                  albumTitle: parsedAlbum.title,
                  publishedDateText: parsedAlbum.publishedDateText
                };
                if (isObj && op.id !== undefined && op.id !== null) {
                  photosMap.set(`${docId}_other_${op.id}`, item);
                  photosMap.set(`${docId}::${op.id}`, item);
                  photosMap.set(String(op.id), item);
                }
                photosMap.set(`${docId}_other_${index}`, item);
                photosMap.set(`${docId}::idx-${index}`, item);
              });
            });

            // Also index normalized composite IDs from extractAlbumRecordFromDoc
            parsedAlbum.photos.forEach((p) => {
              const item: PhotoItem = {
                id: p.id,
                photo: p.url,
                title: p.title,
                caption: p.caption,
                description: p.description || '',
                albumTitle: parsedAlbum.title,
                publishedDateText: p.publishedDateText
              };
              if (!photosMap.has(p.id)) photosMap.set(p.id, item);
              const rawEntryId = p.id.includes('::') ? p.id.split('::')[1] : p.id;
              if (!photosMap.has(rawEntryId)) photosMap.set(rawEntryId, item);
            });
          });

          rebuildFromMaps();
        },
        (err) => {
          photosLoaded = true;
          firstCriticalError = err;
          handleFirestoreError(err, OperationType.LIST, colPath);
          rebuildFromMaps();
        }
      );

      let unsubAi: (() => void) | null = null;
      if (needAiImages) {
        const aiPath = `users/${targetUid}/ai_images`;
        unsubAi = onSnapshot(
          collection(db, 'users', targetUid, 'ai_images'),
          (snap) => {
            aiLoaded = true;
            aiMap.clear();
            snap.docs.forEach((docSnap) => {
              const data = docSnap.data();
              if (!data || data?.isDeleted === true) return;
              const rawUrl = data.url || data.imageUrl;
              if (!isValidFirestorePhotoUrl(rawUrl)) return;
              const cleanUrl = rawUrl.trim();
              const item: PhotoItem = {
                id: `ai_${docSnap.id}`,
                photo: cleanUrl,
                title: (typeof data.prompt === 'string' && data.prompt.trim()) || 'AI Generated Image',
                description: typeof data.prompt === 'string' ? data.prompt : ''
              };
              aiMap.set(`ai_${docSnap.id}`, item);
            });
            rebuildFromMaps();
          },
          (err) => {
            aiLoaded = true;
            handleFirestoreError(err, OperationType.LIST, aiPath);
            rebuildFromMaps();
          }
        );
      }

      let unsubEmbed: (() => void) | null = null;
      if (needEmbedHub) {
        const embedPath = `users/${targetUid}/embedHubPhotos`;
        unsubEmbed = onSnapshot(
          collection(db, 'users', targetUid, 'embedHubPhotos'),
          (snap) => {
            embedLoaded = true;
            embedMap.clear();
            snap.docs.forEach((docSnap) => {
              const data = docSnap.data();
              if (!data || data?.isDeleted === true) return;
              const rawUrl = data.otherPhotoUrl || data.url || data.photo;
              if (!isValidFirestorePhotoUrl(rawUrl)) return;
              const cleanUrl = rawUrl.trim();
              const item: PhotoItem = {
                id: `saved_${docSnap.id}`,
                photo: cleanUrl,
                title:
                  (typeof data.caption === 'string' && data.caption.trim()) ||
                  (typeof data.title === 'string' && data.title.trim()) ||
                  'Saved Firestore Photo',
                description: typeof data.caption === 'string' ? data.caption : ''
              };
              embedMap.set(`saved_${docSnap.id}`, item);
            });
            rebuildFromMaps();
          },
          (err) => {
            embedLoaded = true;
            handleFirestoreError(err, OperationType.LIST, embedPath);
            rebuildFromMaps();
          }
        );
      }

      return () => {
        unsubPhotos();
        unsubAi?.();
        unsubEmbed?.();
      };
    }

    // Mode 2: Single Firestore albumId
    const localPhotos = getLocalItems(targetUid, 'photos');
    const matched = localPhotos.find((p: any) => p.id === albumId);
    if (matched) {
      const localAlbum = extractAlbumRecordFromDoc(matched.id, matched);
      if (localAlbum && localAlbum.photos.length > 0) {
        setAlbumPhotos(
          localAlbum.photos.map((p) => ({
            id: p.id,
            photo: p.url,
            title: p.title,
            caption: p.caption,
            description: p.description || '',
            albumTitle: localAlbum.title,
            publishedDateText: p.publishedDateText
          }))
        );
        if (localAlbum.title) setResolvedTitle(localAlbum.title);
      }
    }

    const docPath = `users/${targetUid}/photos/${albumId}`;
    const docRef = doc(db, 'users', targetUid, 'photos', albumId!);
    const unsub = onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          const album = extractAlbumRecordFromDoc(snap.id, snap.data());
          if (album) {
            setAlbumPhotos(
              album.photos.map((p) => ({
                id: p.id,
                photo: p.url,
                title: p.title,
                caption: p.caption,
                description: p.description || '',
                albumTitle: album.title,
                publishedDateText: p.publishedDateText
              }))
            );
            setResolvedTitle(album.title);
          } else {
            setAlbumPhotos([]);
          }
        } else {
          setAlbumPhotos([]);
        }
        setLoading(false);
        setErrorMsg('');
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, docPath);
        if (isPermissionDeniedError(err)) {
          setErrorMsg('Permission denied while reading album photos from Firestore.');
        } else {
          setErrorMsg('Unable to load slideshow photos from Firestore.');
        }
        setLoading(false);
      }
    );

    return () => unsub();
  }, [albumId, albumIdsKey, photoIdsKey, scope, ownerUid, authUid, normalizedFallback]);

  if (loading) {
    return (
      <div className="p-6 bg-zinc-900 text-white rounded-2xl flex items-center justify-center gap-2.5 my-3 border border-zinc-800">
        <Loader2 size={18} className="animate-spin text-indigo-400" />
        <span className="text-xs font-semibold">Loading My Photos Album from Firestore...</span>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="p-4 bg-rose-50 dark:bg-rose-950/30 rounded-2xl text-xs text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50 flex items-center justify-center gap-2 my-3">
        <AlertCircle size={15} className="shrink-0" />
        <span>{errorMsg}</span>
      </div>
    );
  }

  const useFirestoreResult = Boolean(
    albumId || albumIds.length > 0 || photoIds.length > 0 || scope === 'all' || normalizedFallback.length === 0
  );
  const effectivePhotos = useFirestoreResult ? albumPhotos : normalizedFallback;

  return (
    <div className={`my-3 ${isEmbedded ? '' : ''}`}>
      <OtherPhotosSlideshowPlayer
        photos={effectivePhotos}
        isEmbedded
        albumTitle={resolvedTitle}
        defaultAutoplay={autoplay}
        transition={transition}
        durationSeconds={durationSeconds}
        showArrows={showArrows}
        showDots={showDots}
        showCaption={showCaption}
      />
    </div>
  );
}
