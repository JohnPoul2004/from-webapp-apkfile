import React, { useMemo, useState } from 'react';
import {
  House,
  Clapperboard,
  RotateCcw,
  Code2,
  Newspaper,
  Music,
  Film,
  Tv,
  Building2,
  Utensils,
  Gamepad2,
  Laptop,
  Video,
  Flame,
  Sparkles,
  Trophy,
  Archive,
  Heart,
  Shield,
  HeartHandshake,
  Award,
  Smile,
  SmilePlus,
  User,
  Users,
  Radio,
  RadioTower,
  UsersRound,
  CloudSun,
  Timer,
  PlayCircle,
  Wand2,
  History,
  Gauge,
  Settings,
  Zap,
  HelpCircle,
  Info,
  ShieldCheck,
  FileText,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Tag,
  Layers,
  Calendar,
  Smartphone
} from 'lucide-react';
import { DashboardSection, QuotaTierName } from '../../types';
import { SidebarAccountProfile } from './SidebarAccountProfile';
import { SidebarSection } from './SidebarSection';
import { AccountDropdownAction, SidebarSectionConfig } from './types';

interface SidebarProps {
  activeSection: DashboardSection;
  onSelectSection: (section: DashboardSection) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobile?: boolean;
  onCloseMobile?: () => void;
  userFullName: string;
  userEmail: string;
  userPhotoURL?: string;
  onAccountAction: (action: AccountDropdownAction) => void;
  quotaUsed: number;
  quotaLimit: number;
  quotaTierName: QuotaTierName;
  isLivestreamLive?: boolean;
  isRtmpConnected?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  isCollapsed,
  onToggleCollapse,
  isMobile = false,
  onCloseMobile,
  userFullName,
  userEmail,
  userPhotoURL,
  onAccountAction,
  quotaUsed,
  quotaLimit,
  quotaTierName,
  isLivestreamLive = true,
  isRtmpConnected = true
}) => {
  const collapsedMode = isCollapsed && !isMobile;
  const [logoLoadError, setLogoLoadError] = useState(false);

  const sections: SidebarSectionConfig[] = useMemo(
    () => [
      {
        id: 'main-menu',
        heading: 'MAIN MENU',
        items: [
          { id: 'Home', label: 'Home', icon: House },
          { id: 'Pages', label: 'Pages', icon: Layers },
          { id: 'Events', label: 'Events', icon: Calendar }
        ]
      },
      {
        id: 'media-channels',
        heading: 'MEDIA & CHANNELS',
        moreLabel: 'More Channels',
        items: [
          { id: 'Entertainment', label: 'Entertainment', icon: Clapperboard },
          { id: 'Replay', label: 'Replay', icon: RotateCcw },
          { id: 'Coding', label: 'Coding', icon: Code2 }
        ],
        moreItems: [
          { id: 'News', label: 'News', icon: Newspaper },
          { id: 'Music', label: 'Music', icon: Music },
          { id: 'Movies', label: 'Movies', icon: Film },
          { id: 'Idents', label: 'Idents', icon: Tv },
          { id: 'Public Affairs', label: 'Public Affairs', icon: Building2 },
          { id: 'Mukbang', label: 'Mukbang', icon: Utensils },
          { id: 'Gaming', label: 'Gaming', icon: Gamepad2 },
          { id: 'Tech', label: 'Tech', icon: Laptop },
          { id: 'Vlog', label: 'Vlog', icon: Video },
          { id: 'Smash', label: 'Smash', icon: Flame },
          { id: 'Specials', label: 'Specials', icon: Sparkles },
          { id: 'Radio 1st', label: 'Radio 1st', icon: Radio },
          { id: 'Radio 2nd', label: 'Radio 2nd', icon: Radio },
          { id: 'Sports', label: 'Sports', icon: Trophy },
          { id: 'Archives', label: 'Archives', icon: Archive }
        ]
      },
      {
        id: 'family-community',
        heading: 'FAMILY & COMMUNITY',
        moreLabel: 'More Family',
        items: [
          { id: 'Mothers', label: 'Mothers', icon: Heart },
          { id: 'Fathers', label: 'Fathers', icon: Shield }
        ],
        moreItems: [
          { id: 'Grandmothers', label: 'Grandmothers', icon: HeartHandshake },
          { id: 'Grandfathers', label: 'Grandfathers', icon: Award },
          { id: 'Granddaughters', label: 'Granddaughters', icon: Smile },
          { id: 'Grandsons', label: 'Grandsons', icon: SmilePlus },
          { id: 'Daughters', label: 'Daughters', icon: User },
          { id: 'Sons', label: 'Sons', icon: User },
          { id: 'Sisters', label: 'Sisters', icon: Users },
          { id: 'Brothers', label: 'Brothers', icon: Users },
          { id: 'Boyfriend', label: 'Boyfriend', icon: Heart },
          { id: 'Girlfriend', label: 'Girlfriend', icon: Heart },
          { id: 'Wife', label: 'Wife', icon: Heart },
          { id: 'Husband', label: 'Husband', icon: Heart },
          { id: 'Auntie', label: 'Auntie', icon: User },
          { id: 'Uncle', label: 'Uncle', icon: User },
          { id: 'Cousin', label: 'Cousin', icon: Users },
          { id: 'Nephew', label: 'Nephew', icon: User },
          { id: 'Niece', label: 'Niece', icon: User }
        ]
      },
      {
        id: 'miscellaneous',
        heading: 'MISCELLANEOUS',
        moreLabel: 'More Tools',
        items: [
          {
            id: 'Livestream News RTMP',
            label: 'Livestream News RTMP',
            icon: RadioTower,
            statusBadge: isRtmpConnected
              ? isLivestreamLive
                ? { label: 'LIVE', tone: 'live' }
                : { label: 'CONNECTED', tone: 'connected' }
              : { label: 'OFFLINE', tone: 'offline' }
          },
          { id: 'Solo Parent', label: 'Solo Parent', icon: UsersRound },
          { id: 'DMM Media App', label: 'DMM Media App', icon: Smartphone }
        ],
        moreItems: [
          { id: 'TV Schedule', label: 'TV Schedule', icon: Tv },
          { id: 'Weather', label: 'Weather', icon: CloudSun },
          { id: 'Catch Now', label: 'Catch Now', icon: PlayCircle },
          { id: 'Gemini', label: 'Gemini', icon: Sparkles },
          { id: 'Generate AI Image', label: 'Generate AI Image', icon: Wand2 },
          { id: 'Games', label: 'Games', icon: Gamepad2 },
          { id: 'Timer', label: 'Timer', icon: Timer },
          { id: 'Tags', label: 'Tags', icon: Tag },
          { id: 'Activity Log', label: 'Activity Log', icon: History }
        ]
      },
      {
        id: 'account-services',
        heading: 'ACCOUNT & SERVICES',
        moreLabel: 'More Services',
        items: [
          {
            id: 'Quota',
            label: 'Quota',
            icon: Gauge,
            quotaProgress: {
              used: quotaUsed,
              limit: quotaLimit,
              tierName: quotaTierName
            }
          },
          { id: 'Settings', label: 'Settings', icon: Settings }
        ],
        moreItems: [
          { id: 'Upgrade', label: 'Upgrade', icon: Zap },
          { id: 'Help', label: 'Help', icon: HelpCircle },
          { id: 'About', label: 'About', icon: Info },
          { id: 'Community Standards', label: 'Community Standards', icon: ShieldCheck },
          { id: 'Terms of Service', label: 'Terms of Service', icon: FileText },
          { id: 'Privacy Policy', label: 'Privacy Policy', icon: Shield }
        ]
      }
    ],
    [isLivestreamLive, isRtmpConnected, quotaUsed, quotaLimit, quotaTierName]
  );

  const handleSelect = (sectionId: DashboardSection) => {
    onSelectSection(sectionId);
    if (isMobile && onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--sidebar-bg)] text-[var(--sidebar-text)] theme-chrome-transition select-none">
      {/* Top Logo Section (Image-Only) */}
      <div
        id={isMobile ? 'mobile-sidebar-brand-header' : 'sidebar-brand-header'}
        className={`relative flex items-center justify-center shrink-0 border-b border-[var(--sidebar-divider)] theme-chrome-transition transition-[padding] duration-300 ease-out ${
          collapsedMode
            ? 'flex-col gap-2.5 px-2 py-3.5'
            : 'px-14 py-4'
        }`}
      >
        <button
          type="button"
          onClick={() => handleSelect('Home')}
          title="Home"
          aria-label="Home"
          className={`flex items-center justify-center rounded-xl transition-all duration-200 ease-out hover:opacity-90 hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer ${
            collapsedMode ? 'w-full px-1 py-1' : 'px-2 py-1'
          }`}
        >
          {!logoLoadError ? (
            <img
              src="/logo-list/logo.png"
              alt="Brand logo"
              draggable={false}
              className={`w-auto max-w-full object-contain transition-all duration-300 ease-out ${
                collapsedMode ? 'max-h-10 h-auto' : 'h-12 sm:h-14'
              }`}
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.dataset.triedFallback) {
                  target.dataset.triedFallback = 'true';
                  target.src = '/src/logo-list/logo.png';
                } else {
                  setLogoLoadError(true);
                }
              }}
            />
          ) : (
            <div
              role="img"
              aria-label="Brand logo"
              className={`rounded-xl bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] transition-all duration-300 ease-out ${
                collapsedMode ? 'h-9 w-12' : 'h-12 sm:h-14 w-28'
              }`}
            />
          )}
        </button>

        {isMobile ? (
          <button
            type="button"
            id="mobile-sidebar-close-btn"
            onClick={onCloseMobile}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-xl text-[var(--sidebar-icon)] hover:text-[var(--sidebar-text)] hover:bg-[var(--sidebar-surface-hover)] transition-colors cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        ) : (
          <button
            type="button"
            id="sidebar-collapse-toggle-btn"
            onClick={onToggleCollapse}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`p-2 rounded-xl text-[var(--sidebar-icon)] hover:text-[var(--sidebar-text)] hover:bg-[var(--sidebar-surface-hover)] transition-colors cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
              collapsedMode ? '' : 'absolute right-3 top-1/2 -translate-y-1/2'
            }`}
          >
            {isCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        )}
      </div>

      {/* Dedicated Account Profile / User Dropdown at Top of Sidebar */}
      <div
        className={`shrink-0 border-b border-[var(--sidebar-divider)] theme-chrome-transition ${
          collapsedMode ? 'px-2 py-3' : 'px-3 py-3'
        }`}
      >
        <SidebarAccountProfile
          fullName={userFullName}
          email={userEmail}
          photoURL={userPhotoURL}
          isCollapsed={isCollapsed}
          isMobile={isMobile}
          onAction={(action) => {
            onAccountAction(action);
            if (isMobile && onCloseMobile) {
              onCloseMobile();
            }
          }}
        />
      </div>

      {/* Scrollable Navigation Sections */}
      <nav
        aria-label="Sidebar Navigation"
        className={`flex-1 overflow-y-auto overflow-x-hidden min-h-0 ${
          collapsedMode ? 'px-2 py-3' : 'px-3 py-3'
        }`}
      >
        {sections.map((section, idx) => (
          <SidebarSection
            key={section.id}
            section={section}
            activeSection={activeSection}
            isCollapsed={isCollapsed}
            isMobile={isMobile}
            isFirst={idx === 0}
            onSelectSection={handleSelect}
          />
        ))}
      </nav>
    </div>
  );
};

export default Sidebar;
