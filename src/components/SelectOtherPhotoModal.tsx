import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Check,
  Search,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  FolderOpen,
  RefreshCw
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../firebase';
import {
  handleFirestoreError,
  isUnavailableOrOfflineError,
  isPermissionDeniedError,
  OperationType
} from '../utils/firestoreHelper';
import { parseDate, getCompactDateTime } from '../utils/dateHelper';
import { isValidFirestorePhotoUrl } from '../utils/photoUrlHelper';

export interface FirestoreSelectedPhoto {
  id: string; // unique item id
  docId: string; // original Firestore document ID
  collectionName?: 'photos' | 'ai_images' | 'embedHubPhotos' | string;
  url: string; // existing image URL or image data field from Firestore
  title: string;
  description?: string;
  source?: 'Photo Album' | 'AI Images' | 'Saved Photos' | string;
  createdAt?: string;
}

export interface SelectOtherPhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (selectedPhotos: FirestoreSelectedPhoto[]) => void;
  initialSelectedIds?: string[];
  allowMultiple?: boolean;
}

function getFilenameFromUrl(url: string): string {
  try {
    const clean = url.split('?')[0].split('#')[0];
    const segment = clean.split('/').filter(Boolean).pop();
    if (segment && segment.length <= 60 && !segment.startsWith('data:')) {
      return decodeURIComponent(segment);
    }
  } catch {
    // ignore malformed URLs
  }
  return '';
}

export function SelectOtherPhotoModal({
  isOpen,
  onClose,
  onSelect,
  initialSelectedIds = [],
  allowMultiple = true
}: SelectOtherPhotoModalProps) {
  const [authUid, setAuthUid] = useState<string | null>(() => auth.currentUser?.uid || null);
  const [photos, setPhotos] = useState<FirestoreSelectedPhoto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [retryCount, setRetryCount] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPhotoMap, setSelectedPhotoMap] = useState<Map<string, FirestoreSelectedPhoto>>(new Map());
  const [brokenImageIds, setBrokenImageIds] = useState<Set<string>>(new Set());
  const hasRestoredSelectionRef = useRef<boolean>(false);
  const initialSelectedIdsRef = useRef<string[]>(initialSelectedIds);
  initialSelectedIdsRef.current = initialSelectedIds;

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setAuthUid(user?.uid || null);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!isOpen) {
      hasRestoredSelectionRef.current = false;
    }
  }, [isOpen]);

  // Real-time Firestore listeners for existing photo collections
  useEffect(() => {
    if (!isOpen) return;

    if (!authUid) {
      setPhotos([]);
      setLoading(false);
      setError('Please sign in to view your saved Cloud Firestore photos.');
      return;
    }

    setLoading(true);
    setError('');
    setBrokenImageIds(new Set());

    const albumRecordsRef: { current: FirestoreSelectedPhoto[] } = { current: [] };
    const aiRecordsRef: { current: FirestoreSelectedPhoto[] } = { current: [] };
    const embedRecordsRef: { current: FirestoreSelectedPhoto[] } = { current: [] };

    let photosReady = false;
    let aiReady = false;
    let embedReady = false;
    let firstError: unknown = null;
    let anySuccess = false;

    const rebuildCombinedPhotos = () => {
      const combined: FirestoreSelectedPhoto[] = [];
      const seenUrls = new Set<string>();

      const pushUnique = (item: FirestoreSelectedPhoto) => {
        if (!isValidFirestorePhotoUrl(item.url)) return;
        const cleanUrl = item.url.trim();
        if (seenUrls.has(cleanUrl)) return;
        seenUrls.add(cleanUrl);
        combined.push({ ...item, url: cleanUrl });
      };

      albumRecordsRef.current.forEach(pushUnique);
      aiRecordsRef.current.forEach(pushUnique);
      embedRecordsRef.current.forEach(pushUnique);

      combined.sort((a, b) => {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bTime - aTime;
      });

      setPhotos(combined);

      if (!hasRestoredSelectionRef.current) {
        hasRestoredSelectionRef.current = true;
        const initialMap = new Map<string, FirestoreSelectedPhoto>();
        initialSelectedIdsRef.current.forEach((selId) => {
          const match = combined.find((p) => p.id === selId || p.docId === selId || p.url === selId);
          if (match) {
            initialMap.set(match.id, match);
          }
        });
        setSelectedPhotoMap(initialMap);
      } else {
        // Keep current selection synced with fresh Firestore URLs/titles
        setSelectedPhotoMap((prev) => {
          const next = new Map<string, FirestoreSelectedPhoto>();
          prev.forEach((oldItem, id) => {
            const refreshed = combined.find((p) => p.id === id);
            next.set(id, refreshed || oldItem);
          });
          return next;
        });
      }

      if (photosReady && aiReady && embedReady) {
        if (!anySuccess && firstError) {
          if (isPermissionDeniedError(firstError)) {
            setError('Permission denied while reading your Cloud Firestore photos.');
          } else if (isUnavailableOrOfflineError(firstError)) {
            setError('Network connection unavailable. Unable to reach Cloud Firestore right now.');
          } else {
            setError(
              firstError instanceof Error
                ? firstError.message
                : 'Failed to retrieve saved photos from Cloud Firestore.'
            );
          }
        } else {
          setError('');
        }
        setLoading(false);
      }
    };

    const photosPath = `users/${authUid}/photos`;
    const unsubPhotos = onSnapshot(
      collection(db, 'users', authUid, 'photos'),
      (snap) => {
        anySuccess = true;
        photosReady = true;
        const nextList: FirestoreSelectedPhoto[] = [];

        snap.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (!data || data?.isDeleted === true) return;
          if (typeof data?.publicationStatus === 'string' && data.publicationStatus.toLowerCase() === 'draft') {
            return;
          }

          const docId = docSnap.id;
          const albumTitle = typeof data.title === 'string' && data.title.trim() ? data.title.trim() : '';
          const parsedCreated = parseDate(data.publishedAt || data.createdAt);
          const createdIso = parsedCreated ? parsedCreated.toISOString() : undefined;

          // Load Additional Photos from My Photos Album arrays first (no Primary/Cover Photo selection)
          let docAddedCount = 0;
          const arraySources = [data.otherPhoto, data.otherPhotos, data.photos];
          arraySources.forEach((arr) => {
            if (!Array.isArray(arr)) return;
            arr.forEach((op: any, index: number) => {
              const isObj = typeof op === 'object' && op !== null;
              const opUrl = isObj ? op.photo || op.url || op.imageUrl || op.src : op;
              if (!isValidFirestorePhotoUrl(opUrl)) return;
              const cleanOpUrl = opUrl.trim();
              const opTitle = isObj && typeof op.title === 'string' && op.title.trim() ? op.title.trim() : '';

              nextList.push({
                id: `${docId}_other_${(isObj && op.id) || index}`,
                docId,
                collectionName: 'photos',
                url: cleanOpUrl,
                title:
                  opTitle ||
                  (albumTitle ? `${albumTitle} (${index + 1})` : '') ||
                  getFilenameFromUrl(cleanOpUrl) ||
                  `Photo ${index + 1}`,
                description: isObj && typeof op.description === 'string' ? op.description : undefined,
                source: albumTitle || 'My Photos Album',
                createdAt: createdIso
              });
              docAddedCount += 1;
            });
          });

          // Fallback only if the Firestore album document has no array entries at all
          if (docAddedCount === 0) {
            const singleUrl = data.photoUrl || data.imageUrl || data.photo || data.coverPhoto;
            if (isValidFirestorePhotoUrl(singleUrl)) {
              const cleanSingle = singleUrl.trim();
              nextList.push({
                id: `${docId}_cover`,
                docId,
                collectionName: 'photos',
                url: cleanSingle,
                title: albumTitle || getFilenameFromUrl(cleanSingle) || 'Album Photo',
                description:
                  typeof data.description === 'string'
                    ? data.description
                    : typeof data.document === 'string'
                    ? data.document
                    : undefined,
                source: albumTitle || 'My Photos Album',
                createdAt: createdIso
              });
            }
          }
        });

        albumRecordsRef.current = nextList;
        rebuildCombinedPhotos();
      },
      (err) => {
        photosReady = true;
        if (!firstError) firstError = err;
        handleFirestoreError(err, OperationType.LIST, photosPath);
        rebuildCombinedPhotos();
      }
    );

    const aiPath = `users/${authUid}/ai_images`;
    const unsubAi = onSnapshot(
      collection(db, 'users', authUid, 'ai_images'),
      (snap) => {
        anySuccess = true;
        aiReady = true;
        const nextList: FirestoreSelectedPhoto[] = [];

        snap.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (!data || data?.isDeleted === true) return;
          const docId = docSnap.id;
          const photoUrl = data.url || data.imageUrl;
          if (!isValidFirestorePhotoUrl(photoUrl)) return;
          const cleanUrl = photoUrl.trim();
          const parsedCreated = parseDate(data.createdAt);

          nextList.push({
            id: `ai_${docId}`,
            docId,
            collectionName: 'ai_images',
            url: cleanUrl,
            title:
              (typeof data.prompt === 'string' && data.prompt.trim()) ||
              getFilenameFromUrl(cleanUrl) ||
              'AI Generated Image',
            description: typeof data.prompt === 'string' ? data.prompt : undefined,
            source: 'AI Images',
            createdAt: parsedCreated ? parsedCreated.toISOString() : undefined
          });
        });

        aiRecordsRef.current = nextList;
        rebuildCombinedPhotos();
      },
      (err) => {
        aiReady = true;
        if (!firstError) firstError = err;
        handleFirestoreError(err, OperationType.LIST, aiPath);
        rebuildCombinedPhotos();
      }
    );

    const embedPath = `users/${authUid}/embedHubPhotos`;
    const unsubEmbed = onSnapshot(
      collection(db, 'users', authUid, 'embedHubPhotos'),
      (snap) => {
        anySuccess = true;
        embedReady = true;
        const nextList: FirestoreSelectedPhoto[] = [];

        snap.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (!data || data?.isDeleted === true) return;
          const docId = docSnap.id;
          const photoUrl = data.otherPhotoUrl || data.url || data.photo;
          if (!isValidFirestorePhotoUrl(photoUrl)) return;
          const cleanUrl = photoUrl.trim();
          const parsedCreated = parseDate(data.createdAt);

          nextList.push({
            id: `saved_${docId}`,
            docId,
            collectionName: 'embedHubPhotos',
            url: cleanUrl,
            title:
              (typeof data.caption === 'string' && data.caption.trim()) ||
              (typeof data.title === 'string' && data.title.trim()) ||
              getFilenameFromUrl(cleanUrl) ||
              'Saved Firestore Photo',
            description: typeof data.caption === 'string' ? data.caption : undefined,
            source: 'Saved Photos',
            createdAt: parsedCreated ? parsedCreated.toISOString() : undefined
          });
        });

        embedRecordsRef.current = nextList;
        rebuildCombinedPhotos();
      },
      (err) => {
        embedReady = true;
        if (!firstError) firstError = err;
        handleFirestoreError(err, OperationType.LIST, embedPath);
        rebuildCombinedPhotos();
      }
    );

    return () => {
      unsubPhotos();
      unsubAi();
      unsubEmbed();
    };
  }, [isOpen, authUid, retryCount]);

  const filteredPhotos = useMemo(() => {
    if (!searchQuery.trim()) return photos;
    const q = searchQuery.toLowerCase().trim();
    return photos.filter((p) => {
      return (
        p.title.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q)) ||
        p.docId.toLowerCase().includes(q)
      );
    });
  }, [photos, searchQuery]);

  const selectedIdsOrder = useMemo(() => Array.from(selectedPhotoMap.keys()), [selectedPhotoMap]);

  const toggleSelectPhoto = (photo: FirestoreSelectedPhoto) => {
    setSelectedPhotoMap((prev) => {
      const next = new Map(prev);
      if (next.has(photo.id)) {
        next.delete(photo.id);
      } else {
        if (!allowMultiple) {
          next.clear();
        }
        next.set(photo.id, photo);
      }
      return next;
    });
  };

  const handleConfirmSelect = () => {
    onSelect(Array.from(selectedPhotoMap.values()));
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="select-other-photo-modal-title"
      className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-5 bg-zinc-950/70 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto"
    >
      <div className="w-full max-w-4xl bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden my-auto flex flex-col max-h-[90vh] font-['Montserrat',sans-serif]">

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-center shrink-0">
              <ImageIcon size={20} />
            </div>
            <div className="min-w-0">
              <h3
                id="select-other-photo-modal-title"
                className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight truncate"
              >
                My Photos Album Picker &mdash; Additional Photos
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                Select multiple existing photos from My Photos Album in Cloud Firestore
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo selection dialog"
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        {/* Search Bar (No tabs or tab navigation) */}
        <div className="px-5 sm:px-6 py-3.5 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 shrink-0">
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Firestore photos by title, filename, or document ID..."
              aria-label="Search Firestore photos"
              className="w-full pl-9 pr-9 py-2.5 text-xs bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-zinc-900 dark:focus:border-indigo-500 font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 flex-1 overflow-y-auto min-h-[320px]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-3 text-center">
              <Loader2 size={36} className="animate-spin text-zinc-600 dark:text-indigo-400" />
              <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                Loading photos from Cloud Firestore...
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 max-w-sm">
                Syncing your existing Firestore photo records in real time
              </p>
            </div>
          ) : error ? (
            <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-center space-y-3">
              <AlertCircle size={32} className="mx-auto text-rose-600 dark:text-rose-400" />
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                  Unable to Load Firestore Photos
                </h4>
                <p className="text-xs text-rose-700 dark:text-rose-300 max-w-md mx-auto leading-relaxed">
                  {error}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer transition-colors min-h-[40px]"
              >
                <RefreshCw size={14} />
                <span>Retry</span>
              </button>
            </div>
          ) : filteredPhotos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-400 mb-2">
                <FolderOpen size={30} />
              </div>
              <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">
                {photos.length === 0 ? 'No Existing Photos Found in Firestore' : 'No Photos Match Your Search'}
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md leading-relaxed">
                {photos.length === 0
                  ? 'No existing photo documents with valid image URLs were found in your Firestore database.'
                  : 'Try adjusting your search keywords to find another photo.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-500 dark:text-zinc-400 pb-1 tabular-nums">
                <span>
                  {filteredPhotos.length} {filteredPhotos.length === 1 ? 'photo' : 'photos'} available
                </span>
                <span>
                  {selectedPhotoMap.size} selected
                </span>
              </div>

              {/* Responsive 1:1 Image Gallery Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                {filteredPhotos.map((photo) => {
                  const isSelected = selectedPhotoMap.has(photo.id);
                  const orderIndex = isSelected ? selectedIdsOrder.indexOf(photo.id) + 1 : 0;
                  const isBroken = brokenImageIds.has(photo.id);
                  const formattedDate = photo.createdAt ? getCompactDateTime(photo.createdAt) : '';

                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => toggleSelectPhoto(photo)}
                      aria-pressed={isSelected}
                      className={`group rounded-2xl border-2 text-left transition-all cursor-pointer overflow-hidden flex flex-col bg-white dark:bg-zinc-800/80 relative ${
                        isSelected
                          ? 'border-zinc-900 dark:border-indigo-500 ring-2 ring-zinc-900/15 dark:ring-indigo-500/30 shadow-md'
                          : 'border-zinc-200 dark:border-zinc-700/80 hover:border-zinc-400 dark:hover:border-zinc-500 hover:shadow-xs'
                      }`}
                    >
                      {/* 1:1 Thumbnail Preview */}
                      <div className="aspect-square w-full bg-zinc-100 dark:bg-zinc-900 relative overflow-hidden">
                        {isBroken ? (
                          <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center text-zinc-400">
                            <ImageIcon size={24} className="mb-1 opacity-70" />
                            <span className="text-[10px] font-semibold">Image unavailable</span>
                          </div>
                        ) : (
                          <img
                            src={photo.url}
                            alt={photo.title}
                            referrerPolicy="no-referrer"
                            onError={() => {
                              setBrokenImageIds((prev) => new Set(prev).add(photo.id));
                            }}
                            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                            loading="lazy"
                          />
                        )}

                        {/* Selection Order & Checkmark Indicator */}
                        <div
                          className={`absolute top-2.5 right-2.5 min-w-[26px] h-[26px] px-1.5 rounded-full flex items-center justify-center transition-all text-[11px] font-bold tabular-nums ${
                            isSelected
                              ? 'bg-zinc-900 dark:bg-indigo-600 text-white shadow-sm ring-2 ring-white dark:ring-zinc-900'
                              : 'bg-zinc-900/45 text-white/85 group-hover:bg-zinc-900/75 border border-white/40'
                          }`}
                        >
                          {isSelected ? (
                            <span className="inline-flex items-center gap-0.5">
                              <Check size={12} strokeWidth={3} />
                              {allowMultiple && orderIndex > 0 && <span>{orderIndex}</span>}
                            </span>
                          ) : (
                            <span className="opacity-0 group-hover:opacity-100">+</span>
                          )}
                        </div>
                      </div>

                      {/* Photo Metadata Footer (Unboxed clean typography) */}
                      <div className="p-2.5 space-y-0.5 border-t border-zinc-100 dark:border-zinc-800 w-full">
                        <h5 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate" title={photo.title}>
                          {photo.title}
                        </h5>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate tabular-nums">
                          {photo.source || 'Firestore'}
                          {formattedDate ? ` · ${formattedDate}` : ''}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 shrink-0">
          <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 tabular-nums">
            {selectedPhotoMap.size === 0
              ? 'No photos selected'
              : `${selectedPhotoMap.size} photo${selectedPhotoMap.size === 1 ? '' : 's'} selected`}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-xl cursor-pointer transition-colors min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmSelect}
              disabled={loading || (selectedPhotoMap.size === 0 && initialSelectedIds.length === 0)}
              className="px-5 py-2.5 text-xs font-bold text-white bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 disabled:opacity-40 rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer transition-all min-h-[44px] whitespace-nowrap shrink-0"
            >
              <Check size={16} strokeWidth={2.5} />
              <span>Select{selectedPhotoMap.size > 0 ? ` (${selectedPhotoMap.size})` : ''}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
