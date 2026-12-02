import React, { useRef, useState, useLayoutEffect, useEffect, useCallback } from 'react';

export interface NavigationTabItem<T extends string = string> {
  id: T;
  label: string;
}

interface NavigationTabsProps<T extends string = string> {
  tabs: NavigationTabItem<T>[];
  activeTab: T;
  onSelectTab: (tabId: T) => void;
  ariaLabel?: string;
  className?: string;
  placement?: 'top' | 'bottom';
}

export function NavigationTabs<T extends string = string>({
  tabs,
  activeTab,
  onSelectTab,
  ariaLabel = 'Section navigation tabs',
  className = '',
  placement = 'top'
}: NavigationTabsProps<T>) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [indicatorStyle, setIndicatorStyle] = useState<{
    left: number;
    width: number;
    visible: boolean;
  }>({ left: 0, width: 0, visible: false });

  // Drag-to-scroll state for touch/mouse convenience on overflow
  const isDraggingRef = useRef(false);
  const didDragRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragScrollLeftRef = useRef(0);

  const updateIndicator = useCallback(() => {
    const activeEl = tabRefs.current[activeTab];
    const listEl = tabListRef.current;
    if (!activeEl || !listEl) {
      setIndicatorStyle((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const left = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    setIndicatorStyle({ left, width, visible: width > 0 });
  }, [activeTab]);

  useLayoutEffect(() => {
    updateIndicator();
  }, [updateIndicator, tabs]);

  useEffect(() => {
    const handleResize = () => updateIndicator();
    window.addEventListener('resize', handleResize);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && tabListRef.current) {
      observer = new ResizeObserver(() => {
        updateIndicator();
      });
      observer.observe(tabListRef.current);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (observer) observer.disconnect();
    };
  }, [updateIndicator]);

  // Keep active tab visible when scrolling horizontally on mobile/tablet
  useEffect(() => {
    const activeEl = tabRefs.current[activeTab];
    if (!activeEl) return;
    activeEl.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest'
    });
  }, [activeTab]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!tabs.length) return;
    let nextIndex: number | null = null;

    if (e.key === 'ArrowRight') {
      nextIndex = (index + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const targetTab = tabs[nextIndex];
      onSelectTab(targetTab.id);
      tabRefs.current[targetTab.id]?.focus();
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.deltaY !== 0) {
      container.scrollLeft += e.deltaY;
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    isDraggingRef.current = true;
    didDragRef.current = false;
    dragStartXRef.current = e.pageX - container.offsetLeft;
    dragScrollLeftRef.current = container.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const container = scrollContainerRef.current;
    if (!isDraggingRef.current || !container) return;
    const x = e.pageX - container.offsetLeft;
    if (Math.abs(x - dragStartXRef.current) > 5) {
      didDragRef.current = true;
    }
    if (didDragRef.current) {
      const walk = (x - dragStartXRef.current) * 1.4;
      container.scrollLeft = dragScrollLeftRef.current - walk;
    }
  };

  const handleMouseUpOrLeave = () => {
    isDraggingRef.current = false;
    setTimeout(() => {
      didDragRef.current = false;
    }, 60);
  };

  const isBottom = placement === 'bottom';

  return (
    <nav
      aria-label={ariaLabel}
      className={`w-full bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md theme-chrome-transition transition-colors duration-200 ${
        isBottom
          ? 'border-t border-[#E5E7EB] dark:border-[#1E293B] shadow-[0_-2px_10px_rgba(15,23,42,0.04)] dark:shadow-[0_-4px_16px_rgba(2,6,23,0.35)]'
          : 'border-b border-[#E5E7EB] dark:border-[#1E293B]'
      } ${className}`}
    >
      <div className="px-3 sm:px-6 lg:px-8">
        <div
          ref={scrollContainerRef}
          id="section-subtabs-bar"
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUpOrLeave}
          onMouseLeave={handleMouseUpOrLeave}
          className="overflow-x-auto scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden touch-pan-x select-none"
          style={{ WebkitOverflowScrolling: 'touch', overscrollBehaviorX: 'contain' }}
        >
          <div
            ref={tabListRef}
            role="tablist"
            aria-label={ariaLabel}
            className="relative flex items-center justify-start sm:justify-between md:justify-center gap-4 sm:gap-5 lg:gap-7 w-max min-w-full"
          >
            {tabs.map((tab, index) => {
              const isActive = activeTab === tab.id;
              const tabSlug = tab.label.toLowerCase().replace(/\s+/g, '-');

              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  id={`tab-${tabSlug}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  onClick={() => {
                    if (didDragRef.current) return;
                    onSelectTab(tab.id);
                  }}
                  className={`relative bg-transparent hover:bg-transparent active:bg-transparent px-1.5 sm:px-2 min-h-[44px] py-2.5 text-[13px] sm:text-sm leading-none whitespace-nowrap shrink-0 cursor-pointer select-none inline-flex items-center justify-center transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0F172A] ${
                    isActive
                      ? 'font-semibold text-[#2563EB] dark:text-[#60A5FA]'
                      : 'font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}

            {/* Thin Sliding Active Indicator (300ms) */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute left-0 h-[2.5px] rounded-full bg-[#2563EB] dark:bg-[#60A5FA] transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isBottom ? 'top-0' : 'bottom-0'
              }`}
              style={{
                width: `${indicatorStyle.width}px`,
                transform: `translate3d(${indicatorStyle.left}px, 0, 0)`,
                opacity: indicatorStyle.visible ? 1 : 0
              }}
            />
          </div>
        </div>
      </div>
    </nav>
  );
}

export default NavigationTabs;
