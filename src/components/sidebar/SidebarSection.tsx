import React, { useState, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { DashboardSection } from '../../types';
import { SidebarSectionConfig } from './types';
import { SidebarNavItem } from './SidebarNavItem';

interface SidebarSectionProps {
  section: SidebarSectionConfig;
  activeSection: DashboardSection;
  isCollapsed: boolean;
  isMobile?: boolean;
  isFirst?: boolean;
  onSelectSection: (id: DashboardSection) => void;
}

export const SidebarSection: React.FC<SidebarSectionProps> = ({
  section,
  activeSection,
  isCollapsed,
  isMobile = false,
  isFirst = false,
  onSelectSection
}) => {
  const hasActiveInMore = Boolean(
    section.moreItems?.some((item) => item.id === activeSection)
  );
  const [isMoreExpanded, setIsMoreExpanded] = useState(hasActiveInMore);

  useEffect(() => {
    if (hasActiveInMore) {
      setIsMoreExpanded(true);
    }
  }, [hasActiveInMore]);

  const collapsedMode = isCollapsed && !isMobile;

  return (
    <section
      aria-label={section.heading}
      className={isFirst ? 'pt-1' : 'pt-3 mt-3 border-t border-[var(--sidebar-divider)] theme-chrome-transition'}
    >
      {/* Category Heading (Hidden in Collapsed Mode) */}
      {!collapsedMode && (
        <div className="px-3 pb-2 flex items-center justify-between gap-2">
          <h4 className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[var(--sidebar-text-muted)] select-none">
            {section.heading}
          </h4>
        </div>
      )}

      {/* Primary Items */}
      <div className="space-y-1">
        {section.items.map((item) => (
          <SidebarNavItem
            key={item.id}
            item={item}
            isActive={activeSection === item.id}
            isCollapsed={isCollapsed}
            isMobile={isMobile}
            onSelect={onSelectSection}
          />
        ))}
      </div>

      {/* Collapsible Additional Channels / Tools (preserves all existing app routes cleanly) */}
      {section.moreItems && section.moreItems.length > 0 && (
        <div className="mt-1">
          {!collapsedMode && (
            <button
              type="button"
              onClick={() => setIsMoreExpanded((prev) => !prev)}
              aria-expanded={isMoreExpanded}
              className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-[11.5px] font-medium text-[var(--sidebar-text-muted)] hover:text-[var(--sidebar-text)] hover:bg-[var(--sidebar-surface-hover)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              <span className="truncate">
                {isMoreExpanded
                  ? `Hide ${section.moreLabel || 'More'}`
                  : `${section.moreLabel || 'More'} (${section.moreItems.length})`}
              </span>
              <ChevronDown
                size={14}
                className={`shrink-0 transition-transform duration-150 ${
                  isMoreExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}

          {(isMoreExpanded || hasActiveInMore) && !collapsedMode && (
            <div className="mt-1 space-y-1 pl-1">
              {section.moreItems.map((item) => (
                <SidebarNavItem
                  key={item.id}
                  item={item}
                  isActive={activeSection === item.id}
                  isCollapsed={isCollapsed}
                  isMobile={isMobile}
                  onSelect={onSelectSection}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
