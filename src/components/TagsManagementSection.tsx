import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Tag,
  Plus,
  Search,
  MoreVertical,
  Pencil,
  Trash2,
  Check,
  X,
  AlertCircle,
  Loader2,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Filter
} from 'lucide-react';
import { getTagStyle, cleanTagName } from '../utils/tagHelper';
import {
  fetchAllManagedTags,
  createTagInFirestore,
  renameTagEverywhere,
  toggleTagActiveStatus,
  deleteTagEverywhere,
  ManagedTagStat,
  TAG_CONTENT_COLLECTIONS
} from '../utils/tagService';

interface TagsManagementSectionProps {
  currentUser: any;
  variant?: 'page' | 'modal';
  initialSelectedTag?: string | null;
  onClose?: () => void;
  onSelectTagToFilter?: (tagName: string) => void;
  onTagsUpdated?: () => void;
}

export const TagsManagementSection: React.FC<TagsManagementSectionProps> = ({
  currentUser,
  variant = 'page',
  initialSelectedTag = null,
  onClose,
  onSelectTagToFilter,
  onTagsUpdated
}) => {
  const [loading, setLoading] = useState(true);
  const [tagStats, setTagStats] = useState<ManagedTagStat[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Selected tag highlight
  const [selectedTagName, setSelectedTagName] = useState<string | null>(initialSelectedTag);

  // Add Tag UI state (triggered by icon-only Add button)
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');
  const [newTagActive, setNewTagActive] = useState(true);
  const [addError, setAddError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // More Options dropdown menu state
  const [openMenuTag, setOpenMenuTag] = useState<string | null>(null);

  // Inline Edit Tag state
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editNameInput, setEditNameInput] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [processingTag, setProcessingTag] = useState<string | null>(null);

  // Delete confirmation dialog state
  const [tagToDelete, setTagToDelete] = useState<ManagedTagStat | null>(null);

  // Action feedback banner
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const addInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialSelectedTag) {
      setSelectedTagName(initialSelectedTag);
    }
  }, [initialSelectedTag]);

  const loadTags = async () => {
    if (!currentUser?.uid) {
      setTagStats([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const list = await fetchAllManagedTags(currentUser.uid);
      setTagStats(list);
    } catch (err) {
      console.error('Failed to load tags:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTags();
    const handleSync = () => {
      loadTags();
    };
    window.addEventListener('dmm-tags-updated', handleSync);
    return () => window.removeEventListener('dmm-tags-updated', handleSync);
  }, [currentUser?.uid]);

  // Close More Options menu on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-tag-menu-container]')) {
        setOpenMenuTag(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuTag(null);
        if (tagToDelete) setTagToDelete(null);
      }
    };
    window.addEventListener('click', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [tagToDelete]);

  useEffect(() => {
    if (isAddOpen) {
      setTimeout(() => addInputRef.current?.focus(), 40);
    }
  }, [isAddOpen]);

  const showNotice = (msg: string) => {
    setActionError(null);
    setActionSuccess(msg);
    setTimeout(() => {
      setActionSuccess((curr) => (curr === msg ? null : curr));
    }, 4000);
  };

  // Live duplicate check for Add
  const addDuplicateMatch = useMemo(() => {
    const cleaned = cleanTagName(newTagInput).toLowerCase();
    if (!cleaned) return null;
    return tagStats.find((t) => t.slug === cleaned) || null;
  }, [newTagInput, tagStats]);

  // Live duplicate check for Edit
  const editDuplicateMatch = useMemo(() => {
    if (!editingTag) return null;
    const cleaned = cleanTagName(editNameInput).toLowerCase();
    const oldKey = cleanTagName(editingTag).toLowerCase();
    if (!cleaned || cleaned === oldKey) return null;
    return tagStats.find((t) => t.slug === cleaned) || null;
  }, [editNameInput, editingTag, tagStats]);

  const handleCreateTag = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentUser?.uid) return;

    const cleaned = cleanTagName(newTagInput);
    if (!cleaned) {
      setAddError('Please enter a tag name.');
      return;
    }
    if (cleaned.length > 30) {
      setAddError('Tag name must be 30 characters or less.');
      return;
    }
    if (addDuplicateMatch) {
      setAddError(`Tag "#${addDuplicateMatch.name}" already exists.`);
      return;
    }

    setIsCreating(true);
    setAddError(null);
    try {
      const created = await createTagInFirestore(
        currentUser.uid,
        cleaned,
        newTagActive,
        currentUser.email || undefined
      );
      setNewTagInput('');
      setNewTagActive(true);
      setIsAddOpen(false);
      setSelectedTagName(created.name);
      await loadTags();
      onTagsUpdated?.();
      showNotice(`Created tag #${created.name} and synced to Firestore.`);
    } catch (err: any) {
      setAddError(err?.message || 'Failed to create tag.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleRenameTag = async (oldName: string) => {
    if (!currentUser?.uid) return;
    const cleaned = cleanTagName(editNameInput);
    if (!cleaned) {
      setEditError('Tag name cannot be empty.');
      return;
    }
    if (cleaned.length > 30) {
      setEditError('Tag name must be 30 characters or less.');
      return;
    }
    if (editDuplicateMatch) {
      setEditError(`Tag "#${editDuplicateMatch.name}" already exists.`);
      return;
    }
    if (cleaned === oldName) {
      setEditingTag(null);
      setEditError(null);
      return;
    }

    setProcessingTag(oldName);
    setEditError(null);
    try {
      const res = await renameTagEverywhere(
        currentUser.uid,
        oldName,
        cleaned,
        currentUser.email || undefined
      );
      if (selectedTagName?.toLowerCase() === oldName.toLowerCase()) {
        setSelectedTagName(res.newName);
      }
      setEditingTag(null);
      await loadTags();
      onTagsUpdated?.();
      showNotice(
        `Renamed #${oldName} to #${res.newName}${
          res.updatedCount > 0 ? ` across ${res.updatedCount} content item(s)` : ''
        }.`
      );
    } catch (err: any) {
      setEditError(err?.message || 'Failed to rename tag.');
    } finally {
      setProcessingTag(null);
    }
  };

  const handleToggleStatus = async (stat: ManagedTagStat) => {
    if (!currentUser?.uid) return;
    setOpenMenuTag(null);
    setProcessingTag(stat.name);
    try {
      const nextActive = !stat.isActive;
      await toggleTagActiveStatus(
        currentUser.uid,
        stat.name,
        nextActive,
        currentUser.email || undefined
      );
      await loadTags();
      onTagsUpdated?.();
      showNotice(
        `Marked #${stat.name} as ${nextActive ? 'Active' : 'Inactive'}.`
      );
    } catch (err: any) {
      setActionError(err?.message || 'Failed to update tag status.');
    } finally {
      setProcessingTag(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!currentUser?.uid || !tagToDelete) return;
    const targetName = tagToDelete.name;
    setProcessingTag(targetName);
    try {
      const res = await deleteTagEverywhere(
        currentUser.uid,
        targetName,
        currentUser.email || undefined
      );
      if (selectedTagName?.toLowerCase() === targetName.toLowerCase()) {
        setSelectedTagName(null);
      }
      setTagToDelete(null);
      await loadTags();
      onTagsUpdated?.();
      showNotice(
        `Deleted #${targetName}${
          res.updatedCount > 0
            ? ` and removed from ${res.updatedCount} content item(s)`
            : ''
        }.`
      );
    } catch (err: any) {
      setActionError(err?.message || 'Failed to delete tag.');
    } finally {
      setProcessingTag(null);
    }
  };

  const filteredStats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^#/, '');
    if (!q) return tagStats;
    return tagStats.filter((s) => s.name.toLowerCase().includes(q));
  }, [tagStats, searchQuery]);

  const activeCount = useMemo(
    () => tagStats.filter((t) => t.isActive).length,
    [tagStats]
  );
  const totalAssignments = useMemo(
    () => tagStats.reduce((sum, t) => sum + t.totalCount, 0),
    [tagStats]
  );

  const isModal = variant === 'modal';

  return (
    <section
      aria-label="Tags Management"
      className={`font-['Montserrat',sans-serif] w-full flex flex-col ${
        isModal
          ? 'h-full min-h-0'
          : 'max-w-6xl mx-auto py-4 sm:py-6 px-3 sm:px-6 space-y-5'
      }`}
    >
      <div
        className={`flex flex-col ${
          isModal
            ? 'h-full min-h-0'
            : 'bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl sm:rounded-3xl shadow-xs overflow-hidden'
        }`}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between gap-3 shrink-0 bg-white dark:bg-[#0F172A]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0 border border-[#DBEAFE] dark:border-[#334155]">
              <Tag size={18} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                Tags Management
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                {tagStats.length} {tagStats.length === 1 ? 'tag' : 'tags'} &middot;{' '}
                {activeCount} active &middot; {totalAssignments} assignment
                {totalAssignments === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Icon-only Add Tag button */}
            <button
              type="button"
              onClick={() => {
                setIsAddOpen((prev) => !prev);
                setAddError(null);
              }}
              aria-label="Add Tag"
              title="Add Tag"
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                isAddOpen
                  ? 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A]'
                  : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
              }`}
            >
              {isAddOpen ? <X size={18} /> : <Plus size={18} />}
            </button>

            {isModal && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Tags Management"
                title="Close"
                className="w-10 h-10 rounded-xl text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] flex items-center justify-center cursor-pointer transition-colors"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>

        {/* Action Notices */}
        {(actionSuccess || actionError) && (
          <div className="px-5 sm:px-6 pt-4 shrink-0">
            {actionSuccess && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                  <span className="font-semibold">{actionSuccess}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActionSuccess(null)}
                  className="p-1 rounded hover:bg-emerald-100 dark:hover:bg-emerald-900/40 cursor-pointer"
                  aria-label="Dismiss notice"
                >
                  <X size={13} />
                </button>
              </div>
            )}
            {actionError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-800 dark:text-rose-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertCircle size={15} className="text-rose-600 shrink-0" />
                  <span className="font-semibold">{actionError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActionError(null)}
                  className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/40 cursor-pointer"
                  aria-label="Dismiss error"
                >
                  <X size={13} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Inline Add Tag Form */}
        {isAddOpen && (
          <form
            onSubmit={handleCreateTag}
            className="mx-5 sm:mx-6 mt-4 p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-[#334155] space-y-3 shrink-0 animate-in fade-in duration-150"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Create New Tag
              </span>
              <button
                type="button"
                onClick={() => setNewTagActive((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                  newTagActive
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                }`}
              >
                {newTagActive ? <CheckCircle2 size={12} /> : <PauseCircle size={12} />}
                <span>{newTagActive ? 'Active' : 'Inactive'}</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#94A3B8]">
                  #
                </span>
                <input
                  ref={addInputRef}
                  type="text"
                  value={newTagInput}
                  onChange={(e) => {
                    setNewTagInput(e.target.value);
                    if (addError) setAddError(null);
                  }}
                  placeholder="Enter tag name (e.g. Trending, Showbiz)..."
                  maxLength={32}
                  className="w-full pl-7 pr-3 py-2.5 text-xs font-semibold bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddOpen(false);
                    setNewTagInput('');
                    setAddError(null);
                  }}
                  className="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E2E8F0] dark:hover:bg-[#1E293B] cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || Boolean(addDuplicateMatch) || !cleanTagName(newTagInput)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 disabled:cursor-not-allowed text-white cursor-pointer transition-all flex items-center gap-1.5 shadow-xs"
                >
                  {isCreating ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Check size={13} />
                  )}
                  <span>Save Tag</span>
                </button>
              </div>
            </div>

            {(addError || addDuplicateMatch) && (
              <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <AlertCircle size={13} className="shrink-0" />
                <span>
                  {addError ||
                    `Tag "#${addDuplicateMatch?.name}" already exists. Duplicate tag names are not allowed.`}
                </span>
              </p>
            )}
          </form>
        )}

        {/* Search Field */}
        <div className="px-5 sm:px-6 pt-4 pb-3 shrink-0">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tags by name..."
              aria-label="Search tags by name"
              className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm font-medium bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB] transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Tags Responsive Grid / List */}
        <div className="px-5 sm:px-6 pb-6 flex-1 overflow-y-auto">
          {loading ? (
            <div className="h-56 flex flex-col items-center justify-center gap-2.5">
              <Loader2 size={24} className="animate-spin text-[#2563EB]" />
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Loading tags from Firebase Firestore...
              </p>
            </div>
          ) : filteredStats.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-center p-6 bg-[#F8FAFC] dark:bg-[#0B1120]/60 rounded-2xl border border-dashed border-[#CBD5E1] dark:border-[#334155]">
              <div className="w-11 h-11 rounded-full bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center text-[#94A3B8] mb-3">
                <Tag size={20} />
              </div>
              <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {searchQuery ? `No tags matching "${searchQuery}"` : 'No tags created yet'}
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-sm">
                {searchQuery
                  ? 'Try a different keyword or clear the search filter.'
                  : 'Use the + button at the top right to create your first tag.'}
              </p>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="mt-3 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA] cursor-pointer hover:opacity-90"
                >
                  Clear Search
                </button>
              )}
            </div>
          ) : (
            <div
              className={`grid gap-3 ${
                isModal
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {filteredStats.map((stat) => {
                const isEditing = editingTag === stat.name;
                const isProcessing = processingTag === stat.name;
                const isSelected =
                  selectedTagName?.toLowerCase() === stat.name.toLowerCase();
                const isMenuOpen = openMenuTag === stat.name;
                const style = getTagStyle(stat.name);

                return (
                  <div
                    key={stat.slug}
                    onClick={() => {
                      if (!isEditing) {
                        setSelectedTagName((prev) =>
                          prev?.toLowerCase() === stat.name.toLowerCase()
                            ? null
                            : stat.name
                        );
                      }
                    }}
                    className={`relative p-4 rounded-2xl border transition-all duration-150 flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#EFF6FF]/60 dark:bg-[#1E293B]/70 border-[#2563EB] dark:border-[#60A5FA] ring-1 ring-[#2563EB]/20'
                        : 'bg-white dark:bg-[#0B1120]/70 border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                    } ${!stat.isActive && !isSelected ? 'opacity-85' : ''}`}
                  >
                    {/* Top Row: Tag Pill + Status + Icon-only More Options Menu */}
                    <div className="flex items-start justify-between gap-2">
                      {isEditing ? (
                        <div
                          className="flex-1 space-y-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center gap-1.5">
                            <div className="relative flex-1">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#94A3B8]">
                                #
                              </span>
                              <input
                                type="text"
                                value={editNameInput}
                                onChange={(e) => {
                                  setEditNameInput(e.target.value);
                                  if (editError) setEditError(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleRenameTag(stat.name);
                                  if (e.key === 'Escape') {
                                    setEditingTag(null);
                                    setEditError(null);
                                  }
                                }}
                                maxLength={32}
                                autoFocus
                                className="w-full pl-6 pr-2.5 py-1.5 text-xs font-bold bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                                placeholder="Tag name"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRenameTag(stat.name)}
                              disabled={isProcessing || Boolean(editDuplicateMatch)}
                              aria-label="Save tag name"
                              title="Save"
                              className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white cursor-pointer"
                            >
                              {isProcessing ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Check size={14} />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTag(null);
                                setEditError(null);
                              }}
                              aria-label="Cancel edit"
                              title="Cancel"
                              className="p-1.5 rounded-lg bg-[#E2E8F0] hover:bg-[#CBD5E1] dark:bg-[#1E293B] dark:hover:bg-[#334155] text-[#475569] dark:text-[#CBD5E1] cursor-pointer"
                            >
                              <X size={14} />
                            </button>
                          </div>
                          {(editError || editDuplicateMatch) && (
                            <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                              {editError ||
                                `Tag "#${editDuplicateMatch?.name}" already exists.`}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border max-w-full ${
                              isSelected
                                ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-[#2563EB] dark:border-[#60A5FA]'
                                : !stat.isActive
                                ? 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#64748B] dark:text-[#94A3B8] border-dashed border-[#CBD5E1] dark:border-[#334155]'
                                : `${style.bg} ${style.text} ${style.border} ${style.darkBg} ${style.darkText} ${style.darkBorder}`
                            }`}
                          >
                            <span className="truncate">#{stat.name}</span>
                          </span>

                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              stat.isActive
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                stat.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                              }`}
                            />
                            <span>{stat.isActive ? 'Active' : 'Inactive'}</span>
                          </span>
                        </div>
                      )}

                      {/* Icon-only More Options Menu */}
                      {!isEditing && (
                        <div
                          className="relative shrink-0"
                          data-tag-menu-container
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuTag((prev) =>
                                prev === stat.name ? null : stat.name
                              )
                            }
                            disabled={isProcessing}
                            aria-label={`More options for ${stat.name}`}
                            aria-expanded={isMenuOpen}
                            title="More options"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer transition-colors"
                          >
                            {isProcessing ? (
                              <Loader2 size={15} className="animate-spin" />
                            ) : (
                              <MoreVertical size={16} />
                            )}
                          </button>

                          {isMenuOpen && (
                            <div
                              role="menu"
                              className="absolute right-0 mt-1 w-44 rounded-xl bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] shadow-xl py-1.5 z-30 animate-in fade-in duration-100"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenuTag(null);
                                  setEditingTag(stat.name);
                                  setEditNameInput(stat.name);
                                  setEditError(null);
                                }}
                                className="w-full px-3 py-2 text-left text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] flex items-center gap-2 cursor-pointer"
                              >
                                <Pencil size={13} className="text-[#64748B]" />
                                <span>Edit Tag</span>
                              </button>

                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => handleToggleStatus(stat)}
                                className="w-full px-3 py-2 text-left text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] flex items-center gap-2 cursor-pointer"
                              >
                                {stat.isActive ? (
                                  <>
                                    <PauseCircle size={13} className="text-amber-500" />
                                    <span>Mark Inactive</span>
                                  </>
                                ) : (
                                  <>
                                    <PlayCircle size={13} className="text-emerald-500" />
                                    <span>Mark Active</span>
                                  </>
                                )}
                              </button>

                              {onSelectTagToFilter && (
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuTag(null);
                                    onSelectTagToFilter(stat.name);
                                    onClose?.();
                                  }}
                                  className="w-full px-3 py-2 text-left text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] flex items-center gap-2 cursor-pointer"
                                >
                                  <Filter size={13} className="text-[#2563EB]" />
                                  <span>Filter Content</span>
                                </button>
                              )}

                              <div className="my-1 border-t border-[#E2E8F0] dark:border-[#1E293B]" />

                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenuTag(null);
                                  setTagToDelete(stat);
                                }}
                                className="w-full px-3 py-2 text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2 cursor-pointer"
                              >
                                <Trash2 size={13} />
                                <span>Delete Tag</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Bottom Row: Usage Count & Content Type Breakdown */}
                    <div className="space-y-1.5 pt-1 border-t border-[#F1F5F9] dark:border-[#1E293B]/80">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                        <span>
                          {stat.totalCount === 0
                            ? 'No assigned content yet'
                            : `${stat.totalCount} assigned item${
                                stat.totalCount === 1 ? '' : 's'
                              }`}
                        </span>
                      </div>

                      {Object.keys(stat.breakdown).length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {Object.entries(stat.breakdown).map(([colId, count]) => {
                            const colMeta = TAG_CONTENT_COLLECTIONS.find(
                              (c) => c.id === colId
                            );
                            return (
                              <span
                                key={colId}
                                className="px-2 py-0.5 rounded-md bg-[#F1F5F9] dark:bg-[#1E293B] text-[10px] font-semibold text-[#475569] dark:text-[#CBD5E1]"
                              >
                                {colMeta?.name || colId}: {count}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {tagToDelete && (
        <div
          className="fixed inset-0 z-60 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => !processingTag && setTagToDelete(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-tag-dialog-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] shadow-2xl p-5 sm:p-6 space-y-4 font-['Montserrat',sans-serif]"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertCircle size={20} />
              </div>
              <div className="space-y-1 min-w-0">
                <h3
                  id="delete-tag-dialog-title"
                  className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  Delete #{tagToDelete.name}?
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                  This will remove <span className="font-bold text-[#0F172A] dark:text-white">#{tagToDelete.name}</span> from Firebase Firestore and automatically unassign it from{' '}
                  <span className="font-bold text-[#0F172A] dark:text-white">
                    {tagToDelete.totalCount}
                  </span>{' '}
                  associated content item{tagToDelete.totalCount === 1 ? '' : 's'}. Content items themselves will not be deleted.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={Boolean(processingTag)}
                onClick={() => setTagToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(processingTag)}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer shadow-xs flex items-center gap-1.5 disabled:opacity-60"
              >
                {processingTag ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Trash2 size={13} />
                )}
                <span>Delete Tag</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default TagsManagementSection;
