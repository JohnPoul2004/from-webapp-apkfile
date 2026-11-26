import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Tag, X, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { getTagStyle } from '../utils/tagHelper';

export interface TagWithCount {
  name: string;
  count: number;
}

interface TagFilterBarProps {
  tags: TagWithCount[];
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  totalItemsCount: number;
  className?: string;
}

export const TagFilterBar: React.FC<TagFilterBarProps> = ({
  tags = [],
  selectedTag,
  onSelectTag,
  totalItemsCount,
  className = ''
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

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
    <div className={`relative flex items-center w-full select-none ${className}`}>
      {/* Left Scroll Button */}
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollTags('left')}
          className="absolute left-0 z-20 hidden sm:flex items-center justify-center w-6 h-6 rounded-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shadow-sm text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 cursor-pointer -ml-1 transition-transform active:scale-95"
          aria-label="Scroll tags left"
        >
          <ChevronLeft size={13} />
        </button>
      )}

      {/* Left Fade Mask */}
      {canScrollLeft && (
        <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-zinc-50 dark:from-zinc-950 to-transparent pointer-events-none z-10" />
      )}

      {/* Scrollable Container */}
      <div
        ref={containerRef}
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 text-xs w-full scroll-smooth touch-pan-x"
        style={{ WebkitOverflowScrolling: 'touch', overscrollBehaviorX: 'contain' }}
      >
        <div className="flex items-center gap-1 text-zinc-400 font-bold shrink-0 text-[11px] uppercase tracking-wider pr-1">
          <Filter size={12} className="text-zinc-500" />
          <span>Tags:</span>
        </div>

        {/* "All" button */}
        <button
          type="button"
          onClick={() => onSelectTag(null)}
          className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0 flex items-center gap-1.5 touch-manipulation min-h-[32px] ${
            selectedTag === null
              ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-xs'
              : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
          }`}
        >
          <span>All</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-full ${
              selectedTag === null
                ? 'bg-white/20 text-white dark:bg-black/20 dark:text-zinc-900'
                : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400'
            }`}
          >
            {totalItemsCount}
          </span>
        </button>

        {/* Individual Tag Chips */}
        {tags.map(({ name, count }) => {
          const isSelected = selectedTag?.toLowerCase() === name.toLowerCase();
          const style = getTagStyle(name);

          return (
            <button
              key={name}
              type="button"
              onClick={() => onSelectTag(isSelected ? null : name)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer shrink-0 flex items-center gap-1.5 touch-manipulation min-h-[32px] ${
                isSelected
                  ? `${style.bg} ${style.text} ${style.border} ${style.darkBg} ${style.darkText} ${style.darkBorder} ring-2 ring-zinc-900 dark:ring-zinc-100 shadow-xs scale-102`
                  : 'bg-white dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-800'
              }`}
            >
              <span>#{name}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  isSelected
                    ? 'bg-black/10 dark:bg-white/10'
                    : 'bg-zinc-100 dark:bg-zinc-700 text-zinc-400 dark:text-zinc-400'
                }`}
              >
                {count}
              </span>
              {isSelected && (
                <X size={12} className="opacity-60 hover:opacity-100 ml-0.5" />
              )}
            </button>
          );
        })}

        {selectedTag && (
          <button
            type="button"
            onClick={() => onSelectTag(null)}
            className="text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 underline font-semibold shrink-0 ml-1 cursor-pointer whitespace-nowrap min-h-[32px] flex items-center"
          >
            Clear tag filter
          </button>
        )}
      </div>

      {/* Right Fade Mask */}
      {canScrollRight && (
        <div className="absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-zinc-50 dark:from-zinc-950 to-transparent pointer-events-none z-10" />
      )}

      {/* Right Scroll Button */}
      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollTags('right')}
          className="absolute right-0 z-20 hidden sm:flex items-center justify-center w-6 h-6 rounded-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shadow-sm text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 cursor-pointer -mr-1 transition-transform active:scale-95"
          aria-label="Scroll tags right"
        >
          <ChevronRight size={13} />
        </button>
      )}
    </div>
  );
};

export default TagFilterBar;
