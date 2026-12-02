import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { SidebarNavItemConfig } from './types';

interface SidebarNavItemProps {
  item: SidebarNavItemConfig;
  isActive: boolean;
  isCollapsed: boolean;
  isMobile?: boolean;
  onSelect: (id: SidebarNavItemConfig['id']) => void;
}

export const SidebarNavItem: React.FC<SidebarNavItemProps> = ({
  item,
  isActive,
  isCollapsed,
  isMobile = false,
  onSelect
}) => {
  const Icon = item.icon;
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number } | null>(null);

  const showCollapsedTooltip = isCollapsed && !isMobile;

  const updateTooltipPosition = () => {
    if (!showCollapsedTooltip || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    setTooltipPos({
      top: rect.top + rect.height / 2,
      left: rect.right + 12
    });
  };

  const hideTooltip = () => setTooltipPos(null);

  const quotaPct = item.quotaProgress
    ? Math.min(
        100,
        Math.round(
          (item.quotaProgress.used / Math.max(1, item.quotaProgress.limit)) * 100
        )
      )
    : 0;

  const quotaBarColor =
    quotaPct >= 95
      ? 'bg-rose-500'
      : quotaPct >= 80
      ? 'bg-amber-500'
      : isActive
      ? 'bg-[#2563EB] dark:bg-[#60A5FA]'
      : 'bg-[#3B82F6]';

  return (
    <>
      <button
        ref={buttonRef}
        id={`sidebar-nav-${item.id.toLowerCase().replace(/\s+/g, '-')}`}
        type="button"
        onClick={() => {
          hideTooltip();
          onSelect(item.id);
        }}
        onMouseEnter={updateTooltipPosition}
        onMouseLeave={hideTooltip}
        onFocus={updateTooltipPosition}
        onBlur={hideTooltip}
        aria-current={isActive ? 'page' : undefined}
        aria-label={isCollapsed && !isMobile ? item.label : undefined}
        className={`group relative w-full flex flex-col rounded-xl border theme-chrome-transition transition-all duration-150 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-1 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0F172A] disabled:opacity-50 disabled:pointer-events-none ${
          isMobile ? 'min-h-[44px]' : 'min-h-[40px]'
        } ${
          isCollapsed && !isMobile
            ? 'items-center justify-center px-2 py-2.5'
            : 'px-3 py-2.5'
        } ${
          isActive
            ? 'bg-[var(--sidebar-active-bg)] border-[var(--sidebar-active-border)] text-[var(--sidebar-active-text)] shadow-2xs'
            : 'border-transparent text-slate-600 hover:text-[var(--sidebar-text)] hover:bg-[var(--sidebar-surface-hover)] dark:text-[#94A3B8]'
        }`}
      >
        {/* Subtle active bar indicator */}
        {isActive && !(isCollapsed && !isMobile) && (
          <span
            aria-hidden="true"
            className="absolute left-1 top-2.5 bottom-2.5 w-[3px] rounded-full bg-[var(--sidebar-active-indicator)]"
          />
        )}

        <div
          className={`flex items-center w-full min-w-0 ${
            isCollapsed && !isMobile ? 'justify-center' : 'justify-between gap-2.5 pl-1'
          }`}
        >
          <div
            className={`flex items-center min-w-0 ${
              isCollapsed && !isMobile ? 'justify-center' : 'gap-3'
            }`}
          >
            <Icon
              size={18}
              className={`shrink-0 transition-colors duration-150 ${
                isActive
                  ? 'text-[var(--sidebar-active-icon)]'
                  : 'text-[var(--sidebar-icon)] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA]'
              }`}
            />
            {!(isCollapsed && !isMobile) && (
              <span
                title={item.label}
                className={`text-[13px] leading-none truncate whitespace-nowrap ${
                  isActive ? 'font-semibold text-[var(--sidebar-active-text)]' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            )}
          </div>

          {/* Optional status indicator (LIVE / CONNECTED) */}
          {!(isCollapsed && !isMobile) && item.statusBadge && (
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold tracking-wider uppercase shrink-0 border ${
                item.statusBadge.tone === 'live'
                  ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30'
                  : item.statusBadge.tone === 'connected'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                  : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-[#1E293B] dark:text-[#94A3B8] dark:border-[#334155]'
              }`}
            >
              {item.statusBadge.tone !== 'offline' && (
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full ${
                    item.statusBadge.tone === 'live'
                      ? 'bg-rose-500 dark:bg-rose-400 animate-pulse'
                      : 'bg-emerald-500 dark:bg-emerald-400'
                  }`}
                />
              )}
              <span>{item.statusBadge.label}</span>
            </span>
          )}

          {/* Optional compact Quota usage ratio when expanded */}
          {!(isCollapsed && !isMobile) && item.quotaProgress && (
            <span
              className={`text-[10.5px] font-semibold tabular-nums shrink-0 ${
                isActive
                  ? 'text-[var(--sidebar-active-text)]'
                  : 'text-[var(--sidebar-text-muted)]'
              }`}
            >
              {item.quotaProgress.used}/{item.quotaProgress.limit}
            </span>
          )}
        </div>

        {/* Collapsed status indicator dot */}
        {isCollapsed && !isMobile && item.statusBadge && item.statusBadge.tone !== 'offline' && (
          <span
            aria-hidden="true"
            className={`absolute top-2 right-2 w-2 h-2 rounded-full ring-2 ring-white dark:ring-[#0F172A] ${
              item.statusBadge.tone === 'live'
                ? 'bg-rose-500 animate-pulse'
                : 'bg-emerald-500 dark:bg-emerald-400'
            }`}
          />
        )}

        {/* Quota Progress Bar (Expanded Mode) */}
        {!(isCollapsed && !isMobile) && item.quotaProgress && (
          <div className="w-full mt-2 pl-1 space-y-1">
            <div
              className={`w-full h-1.5 rounded-full overflow-hidden ${
                isActive
                  ? 'bg-blue-200/80 dark:bg-blue-950/70'
                  : 'bg-slate-200 border border-slate-300/60 dark:bg-[#1E293B] dark:border-[#334155]/80'
              }`}
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${quotaBarColor}`}
                style={{ width: `${Math.max(quotaPct, item.quotaProgress.used > 0 ? 4 : 0)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] tabular-nums">
              <span
                className={
                  isActive
                    ? 'text-[var(--sidebar-active-text)]'
                    : 'text-[var(--sidebar-text-muted)]'
                }
              >
                {item.quotaProgress.tierName} Plan
              </span>
              <span
                className={
                  isActive
                    ? 'text-[var(--sidebar-active-text)] font-medium'
                    : 'text-[var(--sidebar-text-muted)]'
                }
              >
                {quotaPct}% used
              </span>
            </div>
          </div>
        )}
      </button>

      {/* Portal Tooltip for Collapsed Mode (prevents clipping in scrollable nav) */}
      {showCollapsedTooltip &&
        tooltipPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            style={{
              position: 'fixed',
              top: tooltipPos.top,
              left: tooltipPos.left,
              transform: 'translateY(-50%)',
              zIndex: 80
            }}
            className="pointer-events-none px-2.5 py-1.5 rounded-lg bg-[var(--sidebar-dropdown-bg)] text-[var(--sidebar-text)] border border-[var(--sidebar-dropdown-border)] shadow-lg dark:shadow-xl text-xs font-medium whitespace-nowrap flex items-center gap-2"
          >
            <span>{item.label}</span>
            {item.statusBadge && (
              <span
                className={`px-1.5 py-0.2 rounded text-[9.5px] font-bold uppercase tracking-wider ${
                  item.statusBadge.tone === 'live'
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                    : item.statusBadge.tone === 'connected'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-[#1E293B] dark:text-[#94A3B8]'
                }`}
              >
                {item.statusBadge.label}
              </span>
            )}
            {item.quotaProgress && (
              <span className="text-[10px] text-[var(--sidebar-text-muted)] tabular-nums">
                ({item.quotaProgress.used}/{item.quotaProgress.limit})
              </span>
            )}
          </div>,
          document.body
        )}
    </>
  );
};
