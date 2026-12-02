import React, { useRef, useState, useEffect, useCallback } from 'react';
import { X, Filter, ChevronLeft, ChevronRight, Check, PauseCircle } from 'lucide-react';
import { getTagStyle } from '../utils/tagHelper';
import { fetchTagStatusMap } from '../utils/tagService';

export interface TagWithCount {
  name: string;
  count: number;
}

interface TagFilterBarProps {
  tags: TagWithCount[];
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  totalItemsCount: number;
  userId?: string;
  className?: string;
}

export const TagFilterBar: React.FC<TagFilterBarProps> = ({
  tags = [],
  selectedTag,
  onSelectTag,
  totalItemsCount,
  userId,
  className = ''
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [tagStatusMap, setTagStatusMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    const loadStatuses = async () => {
      const map = await fetchTagStatusMap(userId);
      if (mounted) setTagStatusMap(map);
    };
    loadStatuses();
    window.addEventListener('dmm-tags-updated', loadStatuses);
    return () => {
      mounted = false;
      window.removeEventListener('dmm-tags-updated', loadStatuses);
    };
  }, [userId]);

  const checkScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 6);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 6);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    checkScroll();
    el.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll);
    return () => {
      el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, [checkScroll, tags]);

  const scrollTags = (direction: 'left' | 'right') => {
    const el = containerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction === 'left' ? -180 : 180, behavior: 'smooth' });
    setTimeout(checkScroll, 300);
  };

  if (tags.length === 0) {
    return null;
  }

  return (
    <div
      className={`relative flex items-center w-full select-none font-['Montserrat',sans-serif] ${className}`}
    >
      {/* Left Scroll Button */}
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollTags('left')}
          className="absolute left-0 z-20 hidden sm:flex items-center justify-center w-6 h-6 rounded-full bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] shadow-sm text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] cursor-pointer -ml-1 transition-transform active:scale-95"
          aria-label="Scroll tags left"
        >
          <ChevronLeft size={13} />
        </button>
      )}

      {/* Left Fade Mask */}
      {canScrollLeft && (
        <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-zinc-50 dark:from-[#09090B] to-transparent pointer-events-none z-10" />
      )}

      {/* Scrollable Container */}
      <div
        ref={containerRef}
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 text-xs w-full scroll-smooth touch-pan-x"
        style={{ WebkitOverflowScrolling: 'touch', overscrollBehaviorX: 'contain' }}
      >
        <div className="flex items-center gap-1 text-[#64748B] dark:text-[#94A3B8] font-bold shrink-0 text-[11px] uppercase tracking-wider pr-1">
          <Filter size={12} />
          <span>Tags:</span>
        </div>

        {/* "All" button */}
        <button
          type="button"
          onClick={() => onSelectTag(null)}
          className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 flex items-center gap-1.5 touch-manipulation min-h-[32px] ${
            selectedTag === null
              ? 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] shadow-xs'
              : 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E2E8F0] dark:hover:bg-[#334155]'
          }`}
        >
          <span>All</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums ${
              selectedTag === null
                ? 'bg-white/20 text-white dark:bg-black/15 dark:text-[#0F172A]'
                : 'bg-[#E2E8F0] dark:bg-[#0F172A] text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            {totalItemsCount}
          </span>
        </button>

        {/* Individual Tag Chips */}
        {tags.map(({ name, count }) => {
          const key = name.toLowerCase();
          const isSelected = selectedTag?.toLowerCase() === key;
          const isActive = tagStatusMap[key] !== false;
          const style = getTagStyle(name);

          let chipStyle = '';
          if (isSelected) {
            chipStyle =
              'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-[#2563EB] dark:border-[#60A5FA] ring-2 ring-[#2563EB]/25 shadow-xs';
          } else if (!isActive) {
            chipStyle =
              'bg-[#F1F5F9] dark:bg-[#1E293B]/50 border-dashed border-[#CBD5E1] dark:border-[#334155] text-[#64748B] dark:text-[#94A3B8] opacity-80 hover:opacity-100';
          } else {
            chipStyle = `${style.bg} ${style.text} ${style.border} ${style.darkBg} ${style.darkText} ${style.darkBorder} hover:shadow-2xs`;
          }

          return (
            <button
              key={name}
              type="button"
              onClick={() => onSelectTag(isSelected ? null : name)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer shrink-0 flex items-center gap-1.5 touch-manipulation min-h-[32px] ${chipStyle}`}
            >
              {isSelected ? (
                <Check size={11} className="shrink-0" />
              ) : !isActive ? (
                <PauseCircle size={11} className="shrink-0 opacity-75" />
              ) : null}
              <span>#{name}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-black/5 dark:bg-white/10 opacity-85'
                }`}
              >
                {count}
              </span>
              {isSelected && <X size={12} className="opacity-80 hover:opacity-100 ml-0.5" />}
            </button>
          );
        })}

        {selectedTag && (
          <button
            type="button"
            onClick={() => onSelectTag(null)}
            className="text-[11px] text-[#64748B] hover:text-[#0F172A] dark:hover:text-white underline font-semibold shrink-0 ml-1 cursor-pointer whitespace-nowrap min-h-[32px] flex items-center"
          >
            Clear filter
          </button>
        )}
      </div>

      {/* Right Fade Mask */}
      {canScrollRight && (
        <div className="absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-zinc-50 dark:from-[#09090B] to-transparent pointer-events-none z-10" />
      )}

      {/* Right Scroll Button */}
      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollTags('right')}
          className="absolute right-0 z-20 hidden sm:flex items-center justify-center w-6 h-6 rounded-full bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] shadow-sm text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] cursor-pointer -mr-1 transition-transform active:scale-95"
          aria-label="Scroll tags right"
        >
          <ChevronRight size={13} />
        </button>
      )}
    </div>
  );
};

export default TagFilterBar;
