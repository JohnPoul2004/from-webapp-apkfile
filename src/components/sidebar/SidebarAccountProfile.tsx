import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  User,
  Pencil,
  Info,
  UserCog,
  ShieldCheck,
  LogOut
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AccountDropdownAction } from './types';

interface SidebarAccountProfileProps {
  fullName: string;
  email: string;
  photoURL?: string;
  isCollapsed: boolean;
  isMobile?: boolean;
  onAction: (action: AccountDropdownAction) => void;
}

const ACCOUNT_OPTIONS: {
  id: AccountDropdownAction;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  dividerBefore?: boolean;
  danger?: boolean;
}[] = [
  { id: 'my-profile', label: 'My Profile', icon: User },
  { id: 'edit-profile', label: 'Edit Profile', icon: Pencil },
  { id: 'account-info', label: 'Account Information', icon: Info },
  { id: 'manage-account', label: 'Manage Account', icon: UserCog },
  { id: 'privacy-security', label: 'Privacy & Security', icon: ShieldCheck },
  { id: 'sign-out', label: 'Sign Out', icon: LogOut, dividerBefore: true, danger: true }
];

export const SidebarAccountProfile: React.FC<SidebarAccountProfileProps> = ({
  fullName,
  email,
  photoURL,
  isCollapsed,
  isMobile = false,
  onAction
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number } | null>(null);
  const [collapsedPopoverPos, setCollapsedPopoverPos] = useState<{ top: number; left: number } | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const collapsedMode = isCollapsed && !isMobile;

  const initials = (fullName || email || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'U';

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inContainer = containerRef.current?.contains(target);
      const inPopover = popoverRef.current?.contains(target);
      if (!inContainer && !inPopover) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Close dropdown when switching between collapsed/expanded modes cleanly
  useEffect(() => {
    setIsOpen(false);
    setTooltipPos(null);
  }, [isCollapsed]);

  const handleToggle = () => {
    setTooltipPos(null);
    if (!isOpen && collapsedMode && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setCollapsedPopoverPos({
        top: Math.max(12, rect.top),
        left: rect.right + 12
      });
    }
    setIsOpen((prev) => !prev);
  };

  const handleMouseEnter = () => {
    if (!collapsedMode || isOpen || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setTooltipPos({
      top: rect.top + rect.height / 2,
      left: rect.right + 12
    });
  };

  const handleSelectOption = (actionId: AccountDropdownAction) => {
    setIsOpen(false);
    onAction(actionId);
  };

  const renderMenuItems = () => (
    <div className="py-1.5" role="menu" aria-label="Account profile options">
      {collapsedMode && (
        <div className="px-3 py-2 mb-1 border-b border-slate-200 dark:border-[#1E293B]">
          <p className="text-xs font-bold text-slate-900 dark:text-[#F8FAFC] truncate">{fullName}</p>
          <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] truncate">{email}</p>
        </div>
      )}
      {ACCOUNT_OPTIONS.map((opt) => {
        const Icon = opt.icon;
        return (
          <React.Fragment key={opt.id}>
            {opt.dividerBefore && (
              <div className="my-1.5 border-t border-slate-200 dark:border-[#1E293B]" role="separator" />
            )}
            <button
              type="button"
              role="menuitem"
              id={`sidebar-account-opt-${opt.id}`}
              onClick={() => handleSelectOption(opt.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] ${
                opt.danger
                  ? 'text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-500/15 dark:hover:text-rose-300'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-[#E2E8F0] dark:hover:bg-[#1E293B] dark:hover:text-white'
              }`}
            >
              <Icon
                size={15}
                className={
                  opt.danger
                    ? 'text-rose-500 dark:text-rose-400 shrink-0'
                    : 'text-slate-500 dark:text-[#94A3B8] shrink-0'
                }
              />
              <span className="truncate whitespace-nowrap">{opt.label}</span>
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        id="sidebar-account-profile-btn"
        type="button"
        onClick={handleToggle}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={() => setTooltipPos(null)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={collapsedMode ? `${fullName} (${email}) - Account menu` : undefined}
        className={`w-full flex items-center rounded-xl border theme-chrome-transition transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
          collapsedMode ? 'justify-center p-2' : 'justify-between gap-2.5 px-2.5 py-2.5'
        } ${
          isOpen
            ? 'bg-[#EFF6FF] border-[#93C5FD] shadow-sm dark:bg-[#1E293B] dark:border-[#3B82F6]/60'
            : 'bg-slate-50/90 border-slate-200 hover:bg-slate-100 hover:border-slate-300 dark:bg-[#1E293B]/65 dark:border-[#334155]/75 dark:hover:bg-[#1E293B] dark:hover:border-[#334155]'
        }`}
      >
        <div className={`flex items-center min-w-0 ${collapsedMode ? '' : 'gap-2.5 flex-1'}`}>
          {photoURL ? (
            <img
              src={photoURL}
              alt={fullName}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-[#334155] shrink-0 bg-white dark:bg-[#0F172A]"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[#2563EB] text-white font-bold text-xs flex items-center justify-center shrink-0 ring-2 ring-white dark:ring-[#0F172A]">
              {initials}
            </div>
          )}

          {!collapsedMode && (
            <div className="min-w-0 flex-1 text-left">
              <p className="text-[13px] font-bold text-slate-900 dark:text-[#F8FAFC] leading-tight truncate">
                {fullName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] leading-tight truncate mt-0.5">
                {email}
              </p>
            </div>
          )}
        </div>

        {!collapsedMode && (
          <ChevronDown
            size={16}
            className={`text-slate-500 dark:text-[#94A3B8] shrink-0 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-[#2563EB] dark:text-[#F8FAFC]' : ''
            }`}
          />
        )}
      </button>

      {/* Expanded / Mobile Dropdown (slides down smoothly inside sidebar) */}
      <AnimatePresence>
        {isOpen && !collapsedMode && (
          <motion.div
            ref={popoverRef}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-0 right-0 top-full mt-2 z-50 rounded-xl bg-[var(--sidebar-dropdown-bg)] border border-[var(--sidebar-dropdown-border)] shadow-xl dark:shadow-2xl overflow-hidden"
          >
            {renderMenuItems()}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsed Mode Popover Dropdown (rendered in portal to avoid clipping) */}
      {isOpen &&
        collapsedMode &&
        collapsedPopoverPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            <motion.div
              ref={popoverRef}
              initial={{ opacity: 0, x: -6, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -6, scale: 0.98 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              style={{
                position: 'fixed',
                top: collapsedPopoverPos.top,
                left: collapsedPopoverPos.left,
                zIndex: 80
              }}
              className="w-60 rounded-xl bg-[var(--sidebar-dropdown-bg)] border border-[var(--sidebar-dropdown-border)] shadow-xl dark:shadow-2xl overflow-hidden"
            >
              {renderMenuItems()}
            </motion.div>
          </AnimatePresence>,
          document.body
        )}

      {/* Collapsed Mode Hover Tooltip */}
      {collapsedMode &&
        !isOpen &&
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
            className="pointer-events-none px-3 py-2 rounded-xl bg-[var(--sidebar-dropdown-bg)] border border-[var(--sidebar-dropdown-border)] shadow-lg dark:shadow-xl max-w-[220px]"
          >
            <p className="text-xs font-bold text-slate-900 dark:text-[#F8FAFC] truncate">{fullName}</p>
            <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] truncate">{email}</p>
          </div>,
          document.body
        )}
    </div>
  );
};
