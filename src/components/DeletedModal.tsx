import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  X,
  Trash2,
  RotateCcw,
  Clock,
  AlertCircle,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Search,
  CheckSquare,
  Square,
  Calendar,
  FileText,
  Film,
  Image as ImageIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DashboardSection, SubTab } from '../types';
import { User as FirebaseUser } from 'firebase/auth';
import { collection, getDocs, deleteDoc, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import {
  handleFirestoreError,
  OperationType,
  getDeletedLocalItems,
  removeDeletedLocalItem,
  saveLocalItem,
  calculateDaysRemaining
} from '../utils/firestoreHelper';
import { getVideoThumbnail } from '../utils/videoHelper';
import { optimizePayloadForFirestore } from '../utils/imageHelper';
import { getCompactDateTime, parseDate } from '../utils/dateHelper';
import { getCategoryThumbnailSvg } from './TopContentBreakdownWidget';

interface DeletedModalProps {
  currentUser: FirebaseUser;
  activeSection: DashboardSection;
  activeSubTab: SubTab;
  onClose: () => void;
  onActionNotice?: (msg: string) => void;
}

const getSubTabSingularLabel = (tab: SubTab): string => {
  switch (tab) {
    case 'Videos':
      return 'Video';
    case 'Shorts':
      return 'Short';
    case 'Products':
      return 'Product';
    case 'Showbiz News':
      return 'Showbiz News';
    case 'Photos':
      return 'Image';
    case 'Polls':
      return 'Poll';
    case 'Quizzes':
      return 'Quiz';
    default:
      return 'Item';
  }
};

const getSubTabCollectionName = (tab: SubTab): string => {
  switch (tab) {
    case 'Videos':
      return 'videos';
    case 'Shorts':
      return 'shorts';
    case 'Products':
      return 'products';
    case 'Showbiz News':
      return 'showbizNews';
    case 'Photos':
      return 'photos';
    case 'Polls':
      return 'polls';
    case 'Quizzes':
      return 'quiz';
    default:
      return 'videos';
  }
};

const getSubTabDeletedCollectionName = (tab: SubTab): string => {
  return `${getSubTabCollectionName(tab)}_deleted`;
};

const resolveDeletedItemThumbnail = (item: any, subTab: SubTab): string => {
  const candidates = [
    item?.coverPhoto,
    item?.photo,
    item?.photoUrl,
    item?.thumbnail,
    item?.thumbnailUrl,
    item?.mediaUrl,
    item?.image,
    item?.imageUrl,
    Array.isArray(item?.photos) ? item.photos[0] : null,
    Array.isArray(item?.otherPhoto)
      ? typeof item.otherPhoto[0] === 'string'
        ? item.otherPhoto[0]
        : item.otherPhoto[0]?.photo || item.otherPhoto[0]?.url || item.otherPhoto[0]?.imageUrl
      : null,
    Array.isArray(item?.mediaUrls) ? item.mediaUrls[0] : null,
    Array.isArray(item?.images) ? item.images[0] : null,
    item?.poll?.coverPhoto,
    item?.quiz?.coverPhoto
  ];

  for (const c of candidates) {
    if (typeof c === 'string' && c.trim().length > 0) {
      return c.trim();
    }
  }

  const videoUrl = item?.videoUrl || item?.url || item?.mediaLink || item?.embedUrl;
  const detected = getVideoThumbnail(videoUrl, item?.coverPhoto);
  if (detected) return detected;

  return getCategoryThumbnailSvg(subTab, item?.title || subTab, item?.id || '');
};

const resolveContentTypeLabel = (item: any, subTab: SubTab): string => {
  if (typeof item?.contentType === 'string' && item.contentType.trim()) {
    return item.contentType.trim();
  }
  if (typeof item?.type === 'string' && item.type.trim() && item.type.toLowerCase() !== 'deleted') {
    return item.type.trim();
  }
  if (item?.videoUrl || subTab === 'Videos') return 'Video';
  if (subTab === 'Shorts') return 'Short';
  if (subTab === 'Photos') return 'Image';
  return getSubTabSingularLabel(subTab);
};

export default function DeletedModal({
  currentUser,
  activeSection,
  activeSubTab,
  onClose,
  onActionNotice
}: DeletedModalProps) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [processingAction, setProcessingAction] = useState<'restore' | 'delete' | null>(null);
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [itemToDeleteConfirm, setItemToDeleteConfirm] = useState<any | null>(null);
  const [bulkDeleteConfirmMode, setBulkDeleteConfirmMode] = useState<'selected' | 'all' | null>(null);
  const [isDeletingFromFirestore, setIsDeletingFromFirestore] = useState(false);

  const isAnyModalBusy = isDeletingFromFirestore || isBulkProcessing || processingId !== null;

  const loadItems = useCallback(async () => {
    setLoading(true);
    const delColName = getSubTabDeletedCollectionName(activeSubTab);
    const colName = getSubTabCollectionName(activeSubTab);
    let firestoreDocs: any[] = [];

    try {
      const colRef = collection(db, 'users', currentUser.uid, delColName);
      const snap = await getDocs(colRef);
      firestoreDocs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `users/${currentUser.uid}/${delColName}`);
    }

    const localDocs = getDeletedLocalItems(currentUser.uid, colName);
    const mergedMap = new Map<string, any>();
    localDocs.forEach((d) => mergedMap.set(d.id, d));
    firestoreDocs.forEach((d) => mergedMap.set(d.id, d));

    const all = Array.from(mergedMap.values()).sort((a, b) => {
      const aMs = parseDate(a?.deletedAt)?.getTime() ?? 0;
      const bMs = parseDate(b?.deletedAt)?.getTime() ?? 0;
      return bMs - aMs;
    });

    setItems(all);
    setSelectedIds(new Set());
    setLoading(false);
  }, [activeSubTab, currentUser.uid]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  // Escape key handling (close confirm dialog first, then main popup)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isAnyModalBusy) return;
      if (itemToDeleteConfirm) {
        setItemToDeleteConfirm(null);
        return;
      }
      if (bulkDeleteConfirmMode) {
        setBulkDeleteConfirmMode(null);
        return;
      }
      onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isAnyModalBusy, itemToDeleteConfirm, bulkDeleteConfirmMode, onClose]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const title = String(item?.title || item?.headline || item?.name || '').toLowerCase();
      const desc = String(item?.description || item?.caption || item?.summary || '').toLowerCase();
      const typeLabel = resolveContentTypeLabel(item, activeSubTab).toLowerCase();
      const tags = Array.isArray(item?.tags) ? item.tags.join(' ').toLowerCase() : '';
      const idStr = String(item?.id || '').toLowerCase();
      return (
        title.includes(q) ||
        desc.includes(q) ||
        typeLabel.includes(q) ||
        tags.includes(q) ||
        idStr.includes(q)
      );
    });
  }, [items, searchQuery, activeSubTab]);

  const selectedCount = useMemo(() => {
    if (selectedIds.size === 0) return 0;
    const validIds = new Set(items.map((i) => i.id));
    let count = 0;
    selectedIds.forEach((id) => {
      if (validIds.has(id)) count += 1;
    });
    return count;
  }, [selectedIds, items]);

  const isAllFilteredSelected =
    filteredItems.length > 0 && filteredItems.every((item) => selectedIds.has(item.id));

  const toggleSelectItem = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    if (filteredItems.length === 0) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (isAllFilteredSelected) {
        filteredItems.forEach((item) => next.delete(item.id));
      } else {
        filteredItems.forEach((item) => next.add(item.id));
      }
      return next;
    });
  };

  const restoreSingleItem = async (item: any, silent = false) => {
    const colName = getSubTabCollectionName(activeSubTab);
    const delColName = getSubTabDeletedCollectionName(activeSubTab);

    const { deletedAt, scheduledDays, ...cleanItem } = item;
    const restoredItem = await optimizePayloadForFirestore({
      ...cleanItem,
      section: cleanItem.section || activeSection,
      restoredAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    try {
      const activeDocRef = doc(db, 'users', currentUser.uid, colName, item.id);
      await setDoc(
        activeDocRef,
        {
          ...restoredItem,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${currentUser.uid}/${colName}/${item.id}`);
    }

    try {
      const delDocRef = doc(db, 'users', currentUser.uid, delColName, item.id);
      await deleteDoc(delDocRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${currentUser.uid}/${delColName}/${item.id}`);
    }

    saveLocalItem(currentUser.uid, colName, restoredItem);
    removeDeletedLocalItem(currentUser.uid, colName, item.id);

    setItems((prev) => prev.filter((i) => i.id !== item.id));
    setSelectedIds((prev) => {
      if (!prev.has(item.id)) return prev;
      const next = new Set(prev);
      next.delete(item.id);
      return next;
    });

    if (!silent) {
      const notice = `"${item.title || 'Item'}" restored to ${activeSection}.`;
      setStatusMessage(notice);
      onActionNotice?.(notice);
    }
  };

  const handleRestore = async (item: any) => {
    if (isAnyModalBusy) return;
    setProcessingId(item.id);
    setProcessingAction('restore');
    try {
      await restoreSingleItem(item);
    } finally {
      setProcessingId(null);
      setProcessingAction(null);
    }
  };

  const handleRestoreSelected = async () => {
    const targets = items.filter((item) => selectedIds.has(item.id));
    if (targets.length === 0 || isAnyModalBusy) return;
    setIsBulkProcessing(true);
    setProcessingAction('restore');
    try {
      for (const item of targets) {
        await restoreSingleItem(item, true);
      }
      const notice = `${targets.length} ${targets.length === 1 ? 'item' : 'items'} restored to ${activeSection}.`;
      setStatusMessage(notice);
      onActionNotice?.(notice);
    } finally {
      setIsBulkProcessing(false);
      setProcessingAction(null);
    }
  };

  const executeDeletePermanent = async (item: any) => {
    if (!item) return;
    setIsDeletingFromFirestore(true);
    setProcessingId(item.id);
    setProcessingAction('delete');
    const colName = getSubTabCollectionName(activeSubTab);
    const delColName = getSubTabDeletedCollectionName(activeSubTab);

    try {
      const delDocRef = doc(db, 'users', currentUser.uid, delColName, item.id);
      await deleteDoc(delDocRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${currentUser.uid}/${delColName}/${item.id}`);
    }

    removeDeletedLocalItem(currentUser.uid, colName, item.id);
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    setSelectedIds((prev) => {
      if (!prev.has(item.id)) return prev;
      const next = new Set(prev);
      next.delete(item.id);
      return next;
    });
    setProcessingId(null);
    setProcessingAction(null);
    setIsDeletingFromFirestore(false);
    setItemToDeleteConfirm(null);

    const typeLabel = resolveContentTypeLabel(item, activeSubTab);
    const notice = `${typeLabel} "${item.title || 'Item'}" permanently deleted.`;
    setStatusMessage(notice);
    onActionNotice?.(notice);
  };

  const bulkTargetItems = useMemo(() => {
    if (bulkDeleteConfirmMode === 'selected') {
      return items.filter((item) => selectedIds.has(item.id));
    }
    if (bulkDeleteConfirmMode === 'all') {
      return items;
    }
    return [];
  }, [bulkDeleteConfirmMode, items, selectedIds]);

  const executeBulkDeletePermanent = async () => {
    if (bulkTargetItems.length === 0) return;
    setIsDeletingFromFirestore(true);
    setProcessingAction('delete');
    const colName = getSubTabCollectionName(activeSubTab);
    const delColName = getSubTabDeletedCollectionName(activeSubTab);
    const deletedIdSet = new Set(bulkTargetItems.map((i) => i.id));

    for (const item of bulkTargetItems) {
      try {
        await deleteDoc(doc(db, 'users', currentUser.uid, delColName, item.id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${currentUser.uid}/${delColName}/${item.id}`);
      }
      removeDeletedLocalItem(currentUser.uid, colName, item.id);
    }

    setItems((prev) => prev.filter((i) => !deletedIdSet.has(i.id)));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      deletedIdSet.forEach((id) => next.delete(id));
      return next;
    });

    const deletedCount = bulkTargetItems.length;
    setIsDeletingFromFirestore(false);
    setProcessingAction(null);
    setBulkDeleteConfirmMode(null);

    const notice = `${deletedCount} deleted ${deletedCount === 1 ? 'item' : 'items'} permanently removed.`;
    setStatusMessage(notice);
    onActionNotice?.(notice);
  };

  const renderContentTypeIcon = (typeLabel: string) => {
    const lower = typeLabel.toLowerCase();
    if (lower.includes('video') || lower.includes('short')) {
      return <Film size={11} className="shrink-0" />;
    }
    if (lower.includes('image') || lower.includes('photo')) {
      return <ImageIcon size={11} className="shrink-0" />;
    }
    return <FileText size={11} className="shrink-0" />;
  };

  return (
    <div
      id="deleted-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isAnyModalBusy && !itemToDeleteConfirm && !bulkDeleteConfirmMode) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto"
    >
      <motion.div
        id="deleted-modal-card"
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="deleted-modal-title"
        className="w-full max-w-3xl bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] rounded-2xl shadow-2xl p-4 sm:p-6 relative my-auto max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-[#E5E7EB] dark:border-[#374151] shrink-0 gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#F3F4F6] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] flex items-center justify-center text-[#111827] dark:text-[#F9FAFB] shrink-0">
                <Trash2 size={17} />
              </div>
              <div className="min-w-0">
                <h3
                  id="deleted-modal-title"
                  className="text-lg sm:text-xl font-bold text-[#111827] dark:text-[#F9FAFB] leading-tight"
                >
                  Deleted Content
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] font-medium mt-0.5 tabular-nums">
                  {activeSection} &middot; {activeSubTab} &middot; {items.length}{' '}
                  {items.length === 1 ? 'item' : 'items'}
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            id="close-deleted-modal-btn"
            onClick={() => !isAnyModalBusy && onClose()}
            disabled={isAnyModalBusy}
            className="w-9 h-9 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#111827] rounded-xl transition-colors cursor-pointer flex items-center justify-center shrink-0 disabled:opacity-45"
            aria-label="Close Deleted Content"
            title="Close"
          >
            <X size={19} />
          </button>
        </div>

        {/* Search + Multi-Select Controls Bar */}
        {!loading && items.length > 0 && (
          <div className="pt-3.5 pb-2.5 space-y-2.5 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              {/* Search Deleted Content */}
              <div className="relative flex-1 min-w-0">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280] dark:text-[#9CA3AF] pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search deleted content by title, type, or tag..."
                  aria-label="Search deleted content"
                  className="w-full h-9 pl-9 pr-8 text-xs bg-[#F3F4F6] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] rounded-xl text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#3B82F6] transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear deleted search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#E5E7EB] dark:hover:bg-[#374151] cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* Select All Toggle */}
              <button
                type="button"
                onClick={toggleSelectAllFiltered}
                disabled={filteredItems.length === 0 || isAnyModalBusy}
                className={`inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 ${
                  isAllFilteredSelected
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-[#F3F4F6] dark:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] border-[#E5E7EB] dark:border-[#374151] hover:bg-[#E5E7EB] dark:hover:bg-[#273449]'
                }`}
              >
                {isAllFilteredSelected ? <CheckSquare size={14} /> : <Square size={14} />}
                <span>{isAllFilteredSelected ? 'All Selected' : 'Select All'}</span>
              </button>
            </div>

            {/* Bulk Selection Action Strip */}
            <AnimatePresence>
              {selectedCount > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="px-3 py-2 rounded-xl bg-[#EFF6FF] dark:bg-[#111827] border border-[#BFDBFE] dark:border-[#3B82F6]/40 flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="text-xs font-semibold text-[#1E3A8A] dark:text-[#93C5FD] tabular-nums">
                    {selectedCount} {selectedCount === 1 ? 'item' : 'items'} selected
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleRestoreSelected}
                      disabled={isAnyModalBusy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isBulkProcessing && processingAction === 'restore' ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <RotateCcw size={13} />
                      )}
                      <span>Restore Selected</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkDeleteConfirmMode('selected')}
                      disabled={isAnyModalBusy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                      <span>Permanently Delete Selected</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds(new Set())}
                      disabled={isAnyModalBusy}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Retention Notice Banner */}
        <div className="my-2 px-3.5 py-2.5 bg-amber-50/90 dark:bg-amber-500/10 border border-amber-200/90 dark:border-amber-500/25 rounded-xl flex items-center gap-2.5 text-amber-900 dark:text-amber-200 shrink-0 text-xs">
          <Clock size={15} className="text-amber-600 dark:text-amber-400 shrink-0" />
          <p className="leading-snug">
            Deleted items are automatically purged after 100 days. Restore any item to return it to{' '}
            <span className="font-semibold">{activeSection}</span>, or permanently delete it now.
          </p>
        </div>

        {/* Status Feedback */}
        {statusMessage && (
          <div className="mb-2 px-3.5 py-2 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-xl text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">{statusMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMessage('')}
              className="text-emerald-700 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-white p-1 cursor-pointer shrink-0"
              aria-label="Dismiss notice"
            >
              <X size={13} />
            </button>
          </div>
        )}

        {/* Scrollable Items List */}
        <div className="flex-1 overflow-y-auto py-2 space-y-2.5 min-h-[200px] pr-0.5">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-[#6B7280] dark:text-[#9CA3AF]">
              <Loader2 size={24} className="animate-spin mb-2.5 text-[#3B82F6]" />
              <p className="text-xs font-medium">Loading deleted content...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="py-14 px-4 text-center">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F3F4F6] dark:bg-[#111827] flex items-center justify-center text-[#6B7280] dark:text-[#9CA3AF] mb-3 border border-[#E5E7EB] dark:border-[#374151]">
                <Trash2 size={22} />
              </div>
              <h4 className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">
                No deleted content
              </h4>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1 max-w-sm mx-auto">
                There are no deleted items in {activeSection} &middot; {activeSubTab}. Deleted items
                will appear here so you can restore or permanently remove them.
              </p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-14 px-4 text-center">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F3F4F6] dark:bg-[#111827] flex items-center justify-center text-[#6B7280] dark:text-[#9CA3AF] mb-3 border border-[#E5E7EB] dark:border-[#374151]">
                <Search size={20} />
              </div>
              <h4 className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">
                No matching deleted items
              </h4>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1 max-w-sm mx-auto mb-3">
                No deleted items match &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#F3F4F6] dark:bg-[#111827] hover:bg-[#E5E7EB] dark:hover:bg-[#273449] text-[#111827] dark:text-[#F9FAFB] border border-[#E5E7EB] dark:border-[#374151] cursor-pointer transition-colors"
              >
                Clear Search
              </button>
            </div>
          ) : (
            filteredItems.map((item) => {
              const daysLeft = calculateDaysRemaining(item.deletedAt, 100);
              const thumb = resolveDeletedItemThumbnail(item, activeSubTab);
              const typeLabel = resolveContentTypeLabel(item, activeSubTab);
              const originalDateRaw = item.createdAt || item.publishedAt || item.date;
              const originalDateText = getCompactDateTime(originalDateRaw);
              const deletedDateText = getCompactDateTime(item.deletedAt);
              const isItemBusy = processingId === item.id || isBulkProcessing;
              const isSelected = selectedIds.has(item.id);

              return (
                <div
                  key={item.id}
                  className={`p-3 sm:p-3.5 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#EFF6FF]/60 dark:bg-[#2563EB]/10 border-[#3B82F6]/60'
                      : 'bg-[#F9FAFB] dark:bg-[#111827] border-[#E5E7EB] dark:border-[#374151] hover:border-[#D1D5DB] dark:hover:border-[#4B5563]'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                    {/* Selection Checkbox */}
                    <button
                      type="button"
                      onClick={() => toggleSelectItem(item.id)}
                      disabled={isAnyModalBusy}
                      aria-label={`Select ${item.title || 'item'}`}
                      aria-pressed={isSelected}
                      className={`mt-1 sm:mt-0 w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isSelected
                          ? 'text-[#2563EB] dark:text-[#60A5FA]'
                          : 'text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                      }`}
                    >
                      {isSelected ? <CheckSquare size={18} /> : <Square size={18} />}
                    </button>

                    {/* 16:9 Thumbnail Preview */}
                    <div className="w-24 sm:w-28 aspect-video rounded-lg bg-slate-900 overflow-hidden shrink-0 border border-[#E5E7EB] dark:border-[#374151]">
                      <img
                        src={thumb}
                        alt={item.title || 'Deleted content preview'}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.currentTarget;
                          const fallback = getCategoryThumbnailSvg(
                            activeSubTab,
                            item?.title || activeSubTab,
                            item?.id || ''
                          );
                          if (target.src !== fallback) {
                            target.src = fallback;
                          }
                        }}
                      />
                    </div>

                    {/* Metadata */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#E5E7EB]/80 dark:bg-[#1F2937] text-[#374151] dark:text-[#D1D5DB] border border-[#D1D5DB]/60 dark:border-[#374151]">
                          {renderContentTypeIcon(typeLabel)}
                          <span>{typeLabel}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-800 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-500/15 px-2 py-0.5 rounded-md tabular-nums">
                          <Clock size={10} />
                          <span>
                            {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left
                          </span>
                        </span>
                      </div>

                      <h4 className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] line-clamp-2 leading-snug">
                        {item.title || item.headline || item.name || 'Untitled item'}
                      </h4>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                        {originalDateText && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={11} className="shrink-0" />
                            <span>Created: {originalDateText}</span>
                          </span>
                        )}
                        {deletedDateText && (
                          <span className="inline-flex items-center gap-1">
                            <Trash2 size={11} className="shrink-0" />
                            <span>Deleted: {deletedDateText}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Per-Item Actions */}
                  <div className="flex items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[#E5E7EB] dark:border-[#374151]">
                    <button
                      type="button"
                      id={`restore-item-btn-${item.id}`}
                      onClick={() => handleRestore(item)}
                      disabled={isItemBusy}
                      className="flex-1 md:flex-none px-3 py-2 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] bg-white dark:bg-[#1F2937] hover:bg-[#EFF6FF] dark:hover:bg-[#2563EB]/20 hover:border-[#3B82F6]/60 hover:text-[#2563EB] dark:hover:text-[#60A5FA] border border-[#E5E7EB] dark:border-[#374151] rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer min-h-[36px] disabled:opacity-50"
                    >
                      {processingId === item.id && processingAction === 'restore' ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <RotateCcw size={13} />
                      )}
                      <span>Restore</span>
                    </button>

                    <button
                      type="button"
                      id={`delete-permanent-btn-${item.id}`}
                      onClick={() => setItemToDeleteConfirm(item)}
                      disabled={isItemBusy}
                      aria-label={`Permanently delete ${item.title || 'item'}`}
                      className="flex-1 md:flex-none px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/30 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer min-h-[36px] disabled:opacity-50"
                    >
                      {processingId === item.id && processingAction === 'delete' ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Trash2 size={13} />
                      )}
                      <span>Permanently Delete</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-3.5 border-t border-[#E5E7EB] dark:border-[#374151] flex items-center justify-between gap-2 shrink-0 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => setBulkDeleteConfirmMode('all')}
                disabled={isAnyModalBusy}
                className="px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 rounded-xl transition-colors cursor-pointer disabled:opacity-45"
              >
                Empty Trash ({items.length})
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => !isAnyModalBusy && onClose()}
            disabled={isAnyModalBusy}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] bg-[#F3F4F6] dark:bg-[#111827] hover:bg-[#E5E7EB] dark:hover:bg-[#273449] border border-[#E5E7EB] dark:border-[#374151] rounded-xl cursor-pointer transition-colors disabled:opacity-45"
          >
            Close
          </button>
        </div>

        {/* Single Item Permanent Delete Confirmation Popup */}
        {itemToDeleteConfirm && (
          <div
            id="delete-permanent-confirm-popup"
            onClick={(e) => {
              if (e.target === e.currentTarget && !isDeletingFromFirestore) {
                setItemToDeleteConfirm(null);
              }
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-popup-title"
            className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              id="delete-permanent-popup-card"
              className="w-full max-w-md bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] rounded-2xl shadow-2xl p-5 sm:p-6 relative flex flex-col gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-rose-100 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle size={22} />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                    Permanent Deletion
                  </span>
                  <h3
                    id="delete-popup-title"
                    className="text-base font-bold text-[#111827] dark:text-[#F9FAFB] leading-snug mt-0.5"
                  >
                    Permanently delete this item?
                  </h3>
                </div>
                <button
                  type="button"
                  id="close-delete-popup-btn"
                  onClick={() => !isDeletingFromFirestore && setItemToDeleteConfirm(null)}
                  disabled={isDeletingFromFirestore}
                  className="p-1.5 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#111827] rounded-xl transition-colors cursor-pointer"
                  aria-label="Close confirmation"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="bg-[#F9FAFB] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] rounded-xl p-3 flex items-center gap-3">
                <div className="w-16 aspect-video rounded-lg bg-slate-900 overflow-hidden shrink-0 border border-[#E5E7EB] dark:border-[#374151]">
                  <img
                    src={resolveDeletedItemThumbnail(itemToDeleteConfirm, activeSubTab)}
                    alt={itemToDeleteConfirm.title || 'Item thumbnail'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                    {itemToDeleteConfirm.title || 'Untitled item'}
                  </p>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 truncate">
                    {resolveContentTypeLabel(itemToDeleteConfirm, activeSubTab)} &middot;{' '}
                    {activeSection}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-rose-50/80 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl text-xs text-rose-900 dark:text-rose-200 space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertCircle size={14} className="shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>This action cannot be undone</span>
                </p>
                <p className="text-[11px] text-rose-700 dark:text-rose-300 leading-relaxed">
                  This item will be permanently removed from your account and cannot be restored
                  later.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  id="cancel-delete-permanent-popup-btn"
                  onClick={() => setItemToDeleteConfirm(null)}
                  disabled={isDeletingFromFirestore}
                  className="px-4 py-2 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] bg-[#F3F4F6] dark:bg-[#111827] hover:bg-[#E5E7EB] dark:hover:bg-[#273449] border border-[#E5E7EB] dark:border-[#374151] rounded-xl transition-colors cursor-pointer min-h-[38px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  id="confirm-delete-permanent-popup-btn"
                  onClick={() => executeDeletePermanent(itemToDeleteConfirm)}
                  disabled={isDeletingFromFirestore}
                  className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 min-h-[38px]"
                >
                  {isDeletingFromFirestore ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 size={14} />
                      <span>Permanently Delete</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Multi-Select / Empty Trash Permanent Delete Confirmation Popup */}
        {bulkDeleteConfirmMode && (
          <div
            id="bulk-delete-confirm-popup"
            onClick={(e) => {
              if (e.target === e.currentTarget && !isDeletingFromFirestore) {
                setBulkDeleteConfirmMode(null);
              }
            }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              id="bulk-delete-popup-card"
              className="w-full max-w-md bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] rounded-2xl shadow-2xl p-5 sm:p-6 relative flex flex-col gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-rose-100 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle size={22} />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                    {bulkDeleteConfirmMode === 'all' ? 'Empty Trash' : 'Permanent Bulk Delete'}
                  </span>
                  <h3 className="text-base font-bold text-[#111827] dark:text-[#F9FAFB] leading-snug mt-0.5 tabular-nums">
                    Permanently delete {bulkTargetItems.length}{' '}
                    {bulkTargetItems.length === 1 ? 'item' : 'items'}?
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => !isDeletingFromFirestore && setBulkDeleteConfirmMode(null)}
                  disabled={isDeletingFromFirestore}
                  className="p-1.5 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#111827] rounded-xl transition-colors cursor-pointer"
                  aria-label="Close confirmation"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-3 bg-rose-50/80 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl text-xs text-rose-900 dark:text-rose-200 space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertCircle size={14} className="shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>Irreversible action</span>
                </p>
                <p className="text-[11px] text-rose-700 dark:text-rose-300 leading-relaxed">
                  {bulkTargetItems.length}{' '}
                  {bulkTargetItems.length === 1 ? 'item' : 'items'} in {activeSection} &middot;{' '}
                  {activeSubTab} will be permanently deleted and cannot be recovered.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setBulkDeleteConfirmMode(null)}
                  disabled={isDeletingFromFirestore}
                  className="px-4 py-2 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] bg-[#F3F4F6] dark:bg-[#111827] hover:bg-[#E5E7EB] dark:hover:bg-[#273449] border border-[#E5E7EB] dark:border-[#374151] rounded-xl transition-colors cursor-pointer min-h-[38px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeBulkDeletePermanent}
                  disabled={isDeletingFromFirestore}
                  className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 min-h-[38px]"
                >
                  {isDeletingFromFirestore ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 size={14} />
                      <span>
                        {bulkDeleteConfirmMode === 'all'
                          ? 'Empty Trash Permanently'
                          : 'Permanently Delete Selected'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
