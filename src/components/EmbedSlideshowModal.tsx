import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Film,
  Search,
  Check,
  Images,
  AlertCircle,
  RefreshCw,
  Loader2
} from 'lucide-react';

export interface FirestorePhotoAlbum {
  id: string;
  title?: string;
  description?: string;
  coverPhoto?: string;
  otherPhoto?: any[];
  section?: string;
  createdAt?: any;
}

export interface SelectedSlideshowAlbum {
  id: string | null;
  title: string;
}

interface EmbedSlideshowModalProps {
  isOpen: boolean;
  onClose: () => void;
  albums: FirestorePhotoAlbum[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  currentOtherPhotos?: any[];
  onInsert: (selectedAlbums: SelectedSlideshowAlbum[]) => Promise<void> | void;
}

function getPhotoUrl(item: any): string {
  if (!item) return '';
  if (typeof item === 'string') return item;
  if (typeof item === 'object' && typeof item.photo === 'string') return item.photo;
  return '';
}

export default function EmbedSlideshowModal({
  isOpen,
  onClose,
  albums,
  loading,
  error,
  onRetry,
  currentOtherPhotos = [],
  onInsert
}: EmbedSlideshowModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [isInserting, setIsInserting] = useState(false);

  // Build valid current document photos list
  const validCurrentPhotos = useMemo(() => {
    if (!Array.isArray(currentOtherPhotos)) return [];
    return currentOtherPhotos.filter((p) => !!getPhotoUrl(p));
  }, [currentOtherPhotos]);

  // Combine optional current document album with Firestore albums
  const allAlbums = useMemo(() => {
    const list: Array<FirestorePhotoAlbum & { isCurrentDocument?: boolean }> = [];
    if (validCurrentPhotos.length > 0) {
      list.push({
        id: '__current_document__',
        title: 'Current Document Photos',
        description: 'Photos attached to the Other Photos field in this document',
        coverPhoto: getPhotoUrl(validCurrentPhotos[0]),
        otherPhoto: validCurrentPhotos,
        section: 'Current Doc',
        isCurrentDocument: true
      });
    }
    albums.forEach((a) => list.push(a));
    return list;
  }, [albums, validCurrentPhotos]);

  // Reset search & inserting state when opening
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setIsInserting(false);
    }
  }, [isOpen]);

  // Lock background page scroll while modal is open
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isInserting) {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isInserting, onClose]);

  // Live filter by album title (and description / category)
  const filteredAlbums = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allAlbums;
    return allAlbums.filter(
      (a) =>
        (a.title && a.title.toLowerCase().includes(q)) ||
        (a.description && a.description.toLowerCase().includes(q)) ||
        (a.section && a.section.toLowerCase().includes(q))
    );
  }, [allAlbums, searchQuery]);

  // Selected album object preserved regardless of current search filter or scroll
  const selectedAlbum = useMemo(() => {
    if (!selectedId) return null;
    return allAlbums.find((a) => a.id === selectedId) || null;
  }, [selectedId, allAlbums]);

  const toggleAlbumSelection = (id: string) => {
    if (isInserting) return;
    setSelectedId((prev) => (prev === id ? null : id));
  };

  const handleInsertClick = async () => {
    if (!selectedAlbum || isInserting) return;
    setIsInserting(true);
    try {
      await Promise.resolve(
        onInsert([
          {
            id: selectedAlbum.isCurrentDocument ? null : selectedAlbum.id,
            title: selectedAlbum.title || 'Photos Album'
          }
        ])
      );
      setSelectedId(null);
      onClose();
    } catch (err) {
      console.error('Failed to insert slideshow embed:', err);
    } finally {
      setIsInserting(false);
    }
  };

  const selectedSummaryText = useMemo(() => {
    if (!selectedAlbum) {
      return 'Select a photo album to embed';
    }
    return `Selected: "${selectedAlbum.title || 'Untitled Photo Album'}"`;
  }, [selectedAlbum]);

  if (!isOpen || typeof document === 'undefined') return null;

  const isDisabled = !selectedAlbum || isInserting;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] bg-zinc-950/55 backdrop-blur-xs flex items-center justify-center box-border overflow-hidden"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))'
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="embed-slideshow-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isInserting) {
          onClose();
        }
      }}
    >
      {/* Modal Container: 4 strictly separated flex sections (Header, Search, Scrollable List, Footer) */}
      <div className="w-full max-w-[640px] max-h-[95dvh] sm:max-h-[90dvh] bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-[22px] sm:rounded-[24px] shadow-2xl flex flex-col overflow-hidden box-border">
        {/* 1. FIXED HEADER */}
        <header className="shrink-0 px-4 py-4 sm:px-6 sm:py-5 border-b border-zinc-100 dark:border-zinc-800 flex items-start justify-between gap-3 bg-white dark:bg-zinc-900">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800/60 text-amber-500 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Film size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <h3
                id="embed-slideshow-modal-title"
                className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-50 tracking-tight leading-snug"
              >
                Embed Slideshow Photos
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                Select a photo album from Firestore or current document.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => !isInserting && onClose()}
            disabled={isInserting}
            aria-label="Close modal"
            title="Close"
            className="min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] sm:w-9 sm:h-9 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 flex items-center justify-center transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <X size={18} />
          </button>
        </header>

        {/* 2. FIXED SEARCH BAR */}
        <div className="shrink-0 px-4 py-3 sm:px-6 sm:py-3.5 border-b border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <div className="relative w-full">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search photo albums from Firestore..."
              aria-label="Search photo albums from Firestore"
              className="w-full pl-10 pr-9 py-2.5 min-h-[42px] sm:min-h-[40px] text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-800/80 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:bg-white dark:focus:bg-zinc-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all box-border"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear album search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* 3. INDEPENDENTLY SCROLLABLE ALBUM LIST */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain px-4 pt-3.5 pb-6 sm:px-6 sm:pt-4 sm:pb-6 space-y-3 bg-zinc-50/40 dark:bg-zinc-950/20">
          {loading ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading photo albums">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-[20px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-14 h-14 rounded-xl bg-zinc-200 dark:bg-zinc-700 shrink-0" />
                      <div className="flex-1 space-y-2 min-w-0">
                        <div className="h-3.5 w-48 max-w-full bg-zinc-200 dark:bg-zinc-700 rounded" />
                        <div className="h-3 w-64 max-w-full bg-zinc-200/80 dark:bg-zinc-700/70 rounded" />
                      </div>
                    </div>
                    <div className="w-20 h-6 rounded-lg bg-zinc-200 dark:bg-zinc-700 shrink-0" />
                  </div>
                  <div className="flex items-center gap-2">
                    {[0, 1, 2, 3].map((t) => (
                      <div key={t} className="w-12 h-9 rounded-lg bg-zinc-200 dark:bg-zinc-700" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : error && allAlbums.length === 0 ? (
            <div className="p-6 rounded-[20px] bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-center space-y-3">
              <div className="w-11 h-11 rounded-xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                <AlertCircle size={22} />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Unable to load Firestore photo albums
                </h4>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-sm mx-auto">
                  {error}
                </p>
              </div>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
              >
                <RefreshCw size={14} />
                <span>Retry</span>
              </button>
            </div>
          ) : filteredAlbums.length === 0 ? (
            <div className="p-6 rounded-[20px] bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-center space-y-2.5">
              <div className="w-11 h-11 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400 flex items-center justify-center mx-auto">
                <Images size={22} />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {allAlbums.length === 0
                    ? 'No Photo Albums Found in Firestore'
                    : 'No matching photo albums'}
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
                  {allAlbums.length === 0
                    ? 'Create a Photo item in the Photos tab to embed photo albums into your document.'
                    : `No photo albums match "${searchQuery}". Try another keyword.`}
                </p>
              </div>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                >
                  Clear Search
                </button>
              )}
            </div>
          ) : (
            filteredAlbums.map((album) => {
              const isSelected = selectedId === album.id;
              const otherList = Array.isArray(album.otherPhoto) ? album.otherPhoto : [];
              const validOtherList = otherList.filter((p) => !!getPhotoUrl(p));
              const photoCount = validOtherList.length;
              const coverKey = `cover-${album.id}`;
              const coverSrc = !brokenImages[coverKey] ? album.coverPhoto : '';

              return (
                <div
                  key={album.id}
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={0}
                  onClick={() => toggleAlbumSelection(album.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleAlbumSelection(album.id);
                    }
                  }}
                  className={`p-4 rounded-[20px] transition-all cursor-pointer select-none flex flex-col gap-3 box-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    isSelected
                      ? 'bg-white dark:bg-zinc-900 border-2 border-zinc-900 dark:border-blue-500 ring-2 ring-zinc-900/10 dark:ring-blue-500/20 shadow-xs'
                      : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  {/* Card Top Row: Cover + Title/Description on Left, Photo Count + Circular Control on Right */}
                  <div className="flex items-start justify-between gap-3 min-w-0">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {/* Cover Thumbnail */}
                      <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 overflow-hidden shrink-0 flex items-center justify-center">
                        {coverSrc ? (
                          <img
                            src={coverSrc}
                            alt={album.title || 'Album cover'}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenImages((prev) => ({ ...prev, [coverKey]: true }))
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Images size={20} className="text-zinc-400" />
                        )}
                      </div>

                      {/* Title + Category + Description */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <h5 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate min-w-0">
                            {album.title || 'Untitled Photo Album'}
                          </h5>
                          {album.section && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200/70 dark:border-zinc-700 shrink-0 whitespace-nowrap">
                              {album.section}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-1">
                          {album.description?.trim() || 'No description provided'}
                        </p>
                      </div>
                    </div>

                    {/* Upper-Right: Photo Count Badge + Circular Selection Control */}
                    <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 whitespace-nowrap">
                        {photoCount} {photoCount === 1 ? 'Photo' : 'Photos'}
                      </span>
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-label={
                          isSelected
                            ? `Deselect ${album.title || 'album'}`
                            : `Select ${album.title || 'album'}`
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleAlbumSelection(album.id);
                        }}
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                          isSelected
                            ? 'bg-zinc-900 dark:bg-blue-600 border-zinc-900 dark:border-blue-600 text-white'
                            : 'bg-white dark:bg-zinc-800 border-zinc-300 dark:border-zinc-600'
                        }`}
                      >
                        {isSelected && <Check size={13} strokeWidth={3} />}
                      </button>
                    </div>
                  </div>

                  {/* Separate Preview Thumbnail Strip (isolated from card click to avoid accidental deselection) */}
                  {photoCount > 0 && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-2 pt-0.5 overflow-x-hidden cursor-default"
                    >
                      {validOtherList.slice(0, 4).map((p: any, idx: number) => {
                        const src = getPhotoUrl(p);
                        const thumbKey = `thumb-${album.id}-${idx}`;
                        return (
                          <div
                            key={idx}
                            className="w-12 h-9 rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 shrink-0 flex items-center justify-center"
                          >
                            {!brokenImages[thumbKey] && src ? (
                              <img
                                src={src}
                                alt={`Album preview ${idx + 1}`}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setBrokenImages((prev) => ({ ...prev, [thumbKey]: true }))
                                }
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Images size={13} className="text-zinc-400" />
                            )}
                          </div>
                        );
                      })}
                      {photoCount > 4 && (
                        <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 tabular-nums pl-1 whitespace-nowrap">
                          +{photoCount - 4} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* 4. FIXED BOTTOM FOOTER */}
        <footer className="shrink-0 px-4 py-3.5 sm:px-6 sm:py-4 border-t border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium truncate min-w-0">
            {selectedSummaryText}
          </p>
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => !isInserting && onClose()}
              disabled={isInserting}
              className="px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-[38px] text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100/80 dark:bg-zinc-800/80 sm:bg-transparent hover:bg-zinc-200/70 dark:hover:bg-zinc-800 disabled:opacity-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleInsertClick}
              disabled={isDisabled}
              className={`px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-[38px] text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                !selectedAlbum && !isInserting
                  ? 'bg-amber-100 dark:bg-amber-950/40 text-zinc-400 dark:text-zinc-500 border border-amber-200/70 dark:border-amber-900/40 cursor-not-allowed'
                  : 'bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-zinc-950 border border-amber-400 shadow-xs cursor-pointer disabled:opacity-80'
              }`}
            >
              {isInserting ? (
                <>
                  <Loader2 size={14} className="animate-spin text-zinc-900" />
                  <span>Inserting...</span>
                </>
              ) : (
                <>
                  <Check size={14} strokeWidth={2.5} />
                  <span>Insert Slideshow Embed</span>
                </>
              )}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}
