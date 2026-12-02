import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  X,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Check,
  LayoutGrid,
  Grid3X3,
  List,
  MoreVertical,
  CheckSquare,
  Square,
  Pencil,
  Trash2,
  SlidersHorizontal,
  Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DashboardSection, SubTab } from '../types';

export interface SortOptionItem {
  id: string;
  label: string;
  shortLabel: string;
}

export const CORE_SORT_OPTIONS: SortOptionItem[] = [
  { id: 'date-desc', label: 'Newest First', shortLabel: 'Newest First' },
  { id: 'date-asc', label: 'Oldest First', shortLabel: 'Oldest First' },
  { id: 'title-asc', label: 'Title: A to Z', shortLabel: 'Title: A–Z' },
  { id: 'title-desc', label: 'Title: Z to A', shortLabel: 'Title: Z–A' },
  { id: 'recently-updated', label: 'Recently Updated', shortLabel: 'Updated' },
  { id: 'recently-published', label: 'Most Recently Published', shortLabel: 'Published' }
];

export const PRODUCT_SORT_OPTIONS: SortOptionItem[] = [
  { id: 'price-asc', label: 'Price: Low to High', shortLabel: 'Price: Low' },
  { id: 'price-desc', label: 'Price: High to Low', shortLabel: 'Price: High' }
];

export interface ContentToolbarProps {
  activeSection: DashboardSection;
  activeSubTab: SubTab;
  activeTabDisplayLabel: string;
  currentItemLabel: string;
  totalCount: number;
  filteredCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  recentQueries?: string[];
  availableTags?: { name: string; count: number }[];
  onSelectTagFilter?: (tag: string | null) => void;
  onSearchBlur?: () => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
  viewMode: 'card' | 'grid' | 'list';
  onViewModeChange: (mode: 'card' | 'grid' | 'list') => void;
  supportsBulkEdit: boolean;
  isSelectionMode: boolean;
  onToggleSelectionMode: (active: boolean) => void;
  selectedCount: number;
  isAllSelected: boolean;
  onToggleSelectAll: () => void;
  onClearSelection: () => void;
  onEditSelected: () => void;
  onMoveSelected?: () => void;
  onDeleteSelected: () => void;
  onCreateClick?: () => void;
  onDeletedClick?: () => void;
  isArchiveSection?: boolean;
}

interface FloatingPos {
  top: number;
  left: number;
  openUp: boolean;
}

export default function ContentToolbar({
  activeSubTab,
  activeTabDisplayLabel,
  currentItemLabel,
  totalCount,
  filteredCount,
  searchQuery,
  onSearchChange,
  recentQueries = [],
  availableTags = [],
  onSelectTagFilter,
  onSearchBlur,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  supportsBulkEdit,
  isSelectionMode,
  onToggleSelectionMode,
  selectedCount,
  isAllSelected,
  onToggleSelectAll,
  onClearSelection,
  onEditSelected,
  onDeleteSelected,
  onCreateClick,
  onDeletedClick,
  isArchiveSection = false
}: ContentToolbarProps) {
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isViewSubmenuOpen, setIsViewSubmenuOpen] = useState(true);

  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const sortBtnRef = useRef<HTMLButtonElement | null>(null);
  const sortMenuRef = useRef<HTMLDivElement | null>(null);
  const moreBtnRef = useRef<HTMLButtonElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  const [sortPos, setSortPos] = useState<FloatingPos | null>(null);
  const [morePos, setMorePos] = useState<FloatingPos | null>(null);

  const sortOptions =
    activeSubTab === 'Products'
      ? [...CORE_SORT_OPTIONS, ...PRODUCT_SORT_OPTIONS]
      : CORE_SORT_OPTIONS;

  const currentSortOption =
    sortOptions.find((opt) => opt.id === sortBy) || sortOptions[0];

  const computePosition = useCallback(
    (anchor: HTMLElement | null, menuWidth: number, estimatedHeight: number): FloatingPos | null => {
      if (!anchor || typeof window === 'undefined') return null;
      const rect = anchor.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const openUp = rect.bottom + estimatedHeight > vh - 12 && rect.top > estimatedHeight;
      const top = openUp ? Math.max(12, rect.top - 8) : Math.min(vh - 12, rect.bottom + 8);
      const idealLeft = rect.right - menuWidth;
      const left = Math.max(12, Math.min(idealLeft, vw - menuWidth - 12));
      return { top, left, openUp };
    },
    []
  );

  // Close search suggestions on outside click
  useEffect(() => {
    if (!isSearchFocused) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [isSearchFocused]);

  // Sort dropdown positioning & outside click / escape
  useEffect(() => {
    if (!isSortOpen) return;
    const sync = () => setSortPos(computePosition(sortBtnRef.current, 224, 280));
    sync();

    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!sortMenuRef.current?.contains(t) && !sortBtnRef.current?.contains(t)) {
        setIsSortOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSortOpen(false);
        sortBtnRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', sync);
    window.addEventListener('scroll', sync, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', sync, true);
    };
  }, [isSortOpen, computePosition]);

  // More Options dropdown positioning & outside click / escape
  useEffect(() => {
    if (!isMoreOpen) return;
    const sync = () => setMorePos(computePosition(moreBtnRef.current, 240, 320));
    sync();

    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!moreMenuRef.current?.contains(t) && !moreBtnRef.current?.contains(t)) {
        setIsMoreOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMoreOpen(false);
        moreBtnRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', sync);
    window.addEventListener('scroll', sync, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', sync, true);
    };
  }, [isMoreOpen, computePosition]);

  const viewOptions: Array<{
    id: 'card' | 'grid' | 'list';
    label: string;
    description: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'card',
      label: 'Card View',
      description: '16:9 media cards with date & details',
      icon: <LayoutGrid size={14} />
    },
    {
      id: 'grid',
      label: 'Grid View',
      description: 'Compact visual thumbnail tiles',
      icon: <Grid3X3 size={14} />
    },
    {
      id: 'list',
      label: 'List View',
      description: 'Horizontal rows with quick actions',
      icon: <List size={14} />
    }
  ];

  return (
    <div
      className="w-full bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-xs transition-colors"
      role="toolbar"
      aria-label="Content management toolbar"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
        {/* LEFT SIDE: Content Selection Indicator / Bulk Edit Controls */}
        <div className="flex items-center gap-2 flex-wrap min-w-0 w-full lg:w-auto">
          {isSelectionMode && supportsBulkEdit ? (
            <div className="w-full lg:w-auto flex flex-col sm:flex-row sm:flex-wrap lg:flex-nowrap sm:items-center gap-2">
              {/* Row 1 on mobile: Select All + Selected Count + Mobile Cancel */}
              <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={onToggleSelectAll}
                    disabled={filteredCount === 0}
                    title={isAllSelected ? 'Deselect all visible items' : 'Select all visible items'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] sm:min-h-[36px] rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                      isAllSelected
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-[#F3F4F6] dark:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] border-[#E5E7EB] dark:border-[#374151] hover:bg-[#E5E7EB] dark:hover:bg-[#273449]'
                    }`}
                  >
                    {isAllSelected ? <CheckSquare size={14} /> : <Square size={14} />}
                    <span>{isAllSelected ? 'All Selected' : 'Select All'}</span>
                  </button>

                  <span className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] tabular-nums whitespace-nowrap px-1">
                    {selectedCount} <span className="text-[#6B7280] dark:text-[#9CA3AF] font-normal">selected</span>
                  </span>
                </div>

                {/* Mobile quick Cancel */}
                <button
                  type="button"
                  onClick={onClearSelection}
                  title="Cancel Bulk Edit Mode"
                  className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[38px] rounded-xl text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                >
                  <X size={14} />
                  <span>Cancel</span>
                </button>
              </div>

              {/* Row 2 on mobile (inline wrap on tablet, single row on desktop): Action Buttons + Tablet/Desktop Cancel */}
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                {selectedCount > 0 && (
                  <>
                    {!isArchiveSection && (
                      <button
                        type="button"
                        onClick={onEditSelected}
                        title={selectedCount === 1 ? 'Edit selected item' : 'Edit tags on selected items'}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[38px] sm:min-h-[36px] rounded-xl text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                      >
                        <Pencil size={13} />
                        <span>Edit Selected</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={onDeleteSelected}
                      title="Delete selected items"
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[38px] sm:min-h-[36px] rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                    >
                      <Trash2 size={13} />
                      <span>Delete Selected</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={onClearSelection}
                  title="Cancel Bulk Edit Mode"
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-xl text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                >
                  <X size={13} />
                  <span>Cancel</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs sm:text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                {activeTabDisplayLabel}
              </span>
              <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums whitespace-nowrap">
                · {filteredCount}
                {searchQuery ? ` of ${totalCount}` : ''} {filteredCount === 1 ? 'item' : 'items'}
              </span>
            </div>
          )}
        </div>

        {/* CENTER / MAIN AREA + RIGHT SIDE */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-2 flex-1 min-w-0">
          {/* 1. Search Input */}
          <div ref={searchContainerRef} className="relative flex-1 sm:flex-initial sm:w-56 md:w-64 min-w-[140px]">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] dark:text-[#9CA3AF] pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => onSearchBlur?.()}
              placeholder={`Search ${currentItemLabel.toLowerCase()}...`}
              aria-label={`Search ${currentItemLabel.toLowerCase()}`}
              className="w-full pl-9 pr-9 py-2.5 sm:py-1.5 text-xs bg-[#F3F4F6] dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] rounded-xl text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#3B82F6] focus:bg-white dark:focus:bg-[#1F2937] transition-all h-11 sm:h-9"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                title="Clear search"
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 sm:p-1 rounded-md text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#E5E7EB] dark:hover:bg-[#374151] transition-colors cursor-pointer"
              >
                <X size={14} />
              </button>
            )}

            {/* Recent Queries & Popular Tags Suggestions */}
            {isSearchFocused && (recentQueries.length > 0 || availableTags.length > 0) && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] rounded-xl shadow-xl p-2.5 text-xs">
                {recentQueries.length > 0 && (
                  <div className="mb-2">
                    <div className="px-2 py-1 text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                      Recent Searches
                    </div>
                    {recentQueries.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onMouseDown={() => {
                          onSearchChange(q);
                          setIsSearchFocused(false);
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-lg text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#273449] transition-colors truncate cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
                {availableTags.length > 0 && onSelectTagFilter && (
                  <div>
                    <div className="px-2 py-1 text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                      Popular Tags
                    </div>
                    <div className="flex flex-wrap gap-1.5 px-1.5 pt-0.5">
                      {availableTags.slice(0, 6).map((t) => (
                        <button
                          key={t.name}
                          type="button"
                          onMouseDown={() => {
                            onSelectTagFilter(t.name);
                            onSearchChange('');
                            setIsSearchFocused(false);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] dark:bg-[#111827] hover:bg-[#E5E7EB] dark:hover:bg-[#273449] text-[#111827] dark:text-[#F9FAFB] text-[11px] transition-colors cursor-pointer"
                        >
                          #{t.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. Create Button (icon-only with mobile 44px target) */}
          <button
            type="button"
            onClick={() => onCreateClick?.()}
            disabled={!onCreateClick || isArchiveSection}
            title={isArchiveSection ? 'Create is unavailable in Archives' : 'Create New'}
            aria-label="Create New"
            className="min-w-[44px] min-h-[44px] sm:w-9 sm:h-9 sm:min-w-0 sm:min-h-0 rounded-xl border border-[#E5E7EB] dark:border-[#374151] bg-[#F3F4F6] dark:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] hover:bg-[#EFF6FF] dark:hover:bg-[#2563EB]/20 hover:border-[#3B82F6]/60 hover:text-[#2563EB] dark:hover:text-[#60A5FA] active:scale-95 flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <Plus size={18} />
          </button>

          {/* 3. Deleted Button (icon-only with mobile 44px target) */}
          <button
            type="button"
            onClick={() => onDeletedClick?.()}
            disabled={!onDeletedClick}
            title="Deleted Content"
            aria-label="Deleted Content"
            className="min-w-[44px] min-h-[44px] sm:w-9 sm:h-9 sm:min-w-0 sm:min-h-0 rounded-xl border border-[#E5E7EB] dark:border-[#374151] bg-[#F3F4F6] dark:bg-[#1F2937] text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#E5E7EB] dark:hover:bg-[#273449] hover:text-[#111827] dark:hover:text-[#F9FAFB] active:scale-95 flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <Trash2 size={18} />
          </button>

          {/* 4. Sort Button */}
          <button
            ref={sortBtnRef}
            type="button"
            onClick={() => {
              setIsMoreOpen(false);
              setIsSortOpen((prev) => !prev);
            }}
            title="Sort content"
            aria-label={`Sort by ${currentSortOption.label}`}
            aria-haspopup="menu"
            aria-expanded={isSortOpen}
            className={`inline-flex items-center gap-1.5 px-3 min-h-[44px] sm:min-h-0 sm:h-9 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
              isSortOpen
                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                : 'bg-[#F3F4F6] dark:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] border-[#E5E7EB] dark:border-[#374151] hover:bg-[#E5E7EB] dark:hover:bg-[#273449]'
            }`}
          >
            <ArrowUpDown size={14} className="shrink-0" />
            <span className="hidden sm:inline">{currentSortOption.shortLabel}</span>
            <ChevronDown
              size={13}
              className={`shrink-0 transition-transform duration-150 ${isSortOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {/* 5. More Options Button (⋮ with mobile 44px target) */}
          <button
            ref={moreBtnRef}
            type="button"
            onClick={() => {
              setIsSortOpen(false);
              setIsMoreOpen((prev) => !prev);
            }}
            title="More options"
            aria-label="Content toolbar more options"
            aria-haspopup="menu"
            aria-expanded={isMoreOpen}
            className={`min-w-[44px] min-h-[44px] sm:w-9 sm:h-9 sm:min-w-0 sm:min-h-0 rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
              isMoreOpen
                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                : 'bg-[#F3F4F6] dark:bg-[#1F2937] text-[#6B7280] dark:text-[#9CA3AF] border-[#E5E7EB] dark:border-[#374151] hover:bg-[#E5E7EB] dark:hover:bg-[#273449] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
            }`}
          >
            <MoreVertical size={18} />
          </button>
        </div>
      </div>

      {/* Portal: Sort Dropdown Menu */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isSortOpen && sortPos && (
              <motion.div
                ref={sortMenuRef}
                initial={{ opacity: 0, scale: 0.96, y: sortPos.openUp ? 4 : -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: sortPos.openUp ? 4 : -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  position: 'fixed',
                  top: sortPos.top,
                  left: sortPos.left,
                  transform: sortPos.openUp ? 'translateY(-100%)' : undefined,
                  zIndex: 95
                }}
                role="menu"
                aria-label="Sort options"
                className="w-56 rounded-xl bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] p-1.5 shadow-2xl text-xs flex flex-col gap-0.5"
              >
                <div className="px-2.5 py-1.5 text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] flex items-center gap-1.5">
                  <SlidersHorizontal size={12} />
                  <span>Sort By</span>
                </div>
                {sortOptions.map((opt) => {
                  const selected = sortBy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      onClick={() => {
                        onSortChange(opt.id);
                        setIsSortOpen(false);
                      }}
                      className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#EFF6FF] dark:bg-[#2563EB]/20 text-[#2563EB] dark:text-[#60A5FA] font-semibold'
                          : 'text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#273449]'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {selected && <Check size={14} className="shrink-0 text-[#3B82F6]" />}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Portal: More Options (⋮) Dropdown Menu with Bulk Edit + View Submenu */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isMoreOpen && morePos && (
              <motion.div
                ref={moreMenuRef}
                initial={{ opacity: 0, scale: 0.96, y: morePos.openUp ? 4 : -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: morePos.openUp ? 4 : -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  position: 'fixed',
                  top: morePos.top,
                  left: morePos.left,
                  transform: morePos.openUp ? 'translateY(-100%)' : undefined,
                  zIndex: 95
                }}
                role="menu"
                aria-label="Content toolbar options"
                className="w-60 rounded-xl bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] p-1.5 shadow-2xl text-xs flex flex-col gap-0.5"
              >
                {/* Bulk Edit Toggle */}
                {supportsBulkEdit && (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={totalCount === 0}
                    onClick={() => {
                      if (isSelectionMode) {
                        onClearSelection();
                      } else {
                        onToggleSelectionMode(true);
                      }
                      setIsMoreOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-40 ${
                      isSelectionMode
                        ? 'bg-[#EFF6FF] dark:bg-[#2563EB]/20 text-[#2563EB] dark:text-[#60A5FA] font-semibold'
                        : 'text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#273449] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <CheckSquare
                        size={14}
                        className={isSelectionMode ? 'text-[#3B82F6]' : 'text-[#6B7280] dark:text-[#9CA3AF]'}
                      />
                      <span>{isSelectionMode ? 'Exit Bulk Edit' : 'Bulk Edit'}</span>
                    </span>
                    {isSelectionMode && (
                      <span className="text-[11px] font-semibold tabular-nums text-[#3B82F6]">
                        Active
                      </span>
                    )}
                  </button>
                )}

                {supportsBulkEdit && (
                  <div className="my-1 border-t border-[#E5E7EB] dark:border-[#374151]" role="separator" />
                )}

                {/* View Submenu */}
                <button
                  type="button"
                  role="menuitem"
                  aria-expanded={isViewSubmenuOpen}
                  onClick={() => setIsViewSubmenuOpen((prev) => !prev)}
                  className="w-full px-2.5 py-2 rounded-lg text-left text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F3F4F6] dark:hover:bg-[#273449] hover:text-[#111827] dark:hover:text-[#F9FAFB] flex items-center justify-between gap-2 font-semibold transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <LayoutGrid size={14} />
                    <span>View</span>
                  </span>
                  <ChevronRight
                    size={13}
                    className={`transition-transform duration-150 ${isViewSubmenuOpen ? 'rotate-90' : ''}`}
                  />
                </button>

                {isViewSubmenuOpen && (
                  <div className="pl-2 pr-0.5 py-0.5 flex flex-col gap-0.5" role="group" aria-label="View submenu">
                    {viewOptions.map((opt) => {
                      const active = viewMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={active}
                          onClick={() => {
                            onViewModeChange(opt.id);
                            setIsMoreOpen(false);
                          }}
                          className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#EFF6FF] dark:bg-[#2563EB]/20 text-[#2563EB] dark:text-[#60A5FA] font-semibold'
                              : 'text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#273449]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span className={active ? 'text-[#3B82F6]' : 'text-[#6B7280] dark:text-[#9CA3AF]'}>
                              {opt.icon}
                            </span>
                            <span>{opt.label}</span>
                          </span>
                          {active && <Check size={14} className="shrink-0 text-[#3B82F6]" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {isSelectionMode && filteredCount > 0 && (
                  <>
                    <div className="my-1 border-t border-[#E5E7EB] dark:border-[#374151]" role="separator" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onToggleSelectAll();
                        setIsMoreOpen(false);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-left text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#273449] flex items-center gap-2.5 font-medium transition-colors cursor-pointer"
                    >
                      {isAllSelected ? (
                        <Square size={14} className="text-[#6B7280] dark:text-[#9CA3AF]" />
                      ) : (
                        <CheckSquare size={14} className="text-[#3B82F6]" />
                      )}
                      <span>{isAllSelected ? 'Deselect All Visible' : `Select All (${filteredCount})`}</span>
                    </button>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
