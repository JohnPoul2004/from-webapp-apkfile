import React, { useState } from 'react';
import {
  Video,
  Film,
  Newspaper,
  Image as ImageIcon,
  Vote,
  ShoppingBag,
  Layers,
  Calendar,
  Mail,
  ExternalLink,
  Copy,
  Check,
  Target,
  Compass,
  Globe,
  ShieldCheck,
  ArrowUpRight
} from 'lucide-react';
import { DashboardSection } from '../types';
import {
  InfoPageContainer,
  InfoPageHeader,
  InfoSurfaceCard
} from './info/InfoSectionShell';

export interface AboutViewProps {
  onNavigateSection?: (section: DashboardSection) => void;
}

const PLATFORM_FEATURES = [
  {
    title: 'Videos & Broadcasts',
    description:
      'Publish long-form videos, replay programs, and embedded streams organized across dedicated media channels.',
    icon: Video,
    section: 'Entertainment' as DashboardSection
  },
  {
    title: 'Trending Shorts',
    description:
      'Share concise vertical clips designed for quick mobile discovery and rapid audience engagement.',
    icon: Film,
    section: 'Entertainment' as DashboardSection
  },
  {
    title: 'Showbiz News',
    description:
      'Compose and format entertainment coverage, headlines, and editorial updates with rich media support.',
    icon: Newspaper,
    section: 'News' as DashboardSection
  },
  {
    title: 'Photos & Galleries',
    description:
      'Curate cover photography and multi-photo albums with captions and interactive slideshow viewing.',
    icon: ImageIcon,
    section: 'Entertainment' as DashboardSection
  },
  {
    title: 'Polls & Quizzes',
    description:
      'Invite community participation through live audience voting polls and multi-question trivia quizzes.',
    icon: Vote,
    section: 'Entertainment' as DashboardSection
  },
  {
    title: 'Official Products',
    description:
      'Showcase merchandise and catalog listings with structured pricing, cart support, and order tracking.',
    icon: ShoppingBag,
    section: 'Entertainment' as DashboardSection
  },
  {
    title: 'Pages & Creator Hubs',
    description:
      'Create dedicated pages and handles that automatically group linked videos, news, photos, and polls.',
    icon: Layers,
    section: 'Pages' as DashboardSection
  },
  {
    title: 'Public Events & Tools',
    description:
      'Coordinate scheduled events alongside built-in TV schedules, weather updates, and community utilities.',
    icon: Calendar,
    section: 'Events' as DashboardSection
  }
];

const SOCIAL_LINKS = [
  {
    name: 'Facebook',
    handle: '@DMMNetworkPhilippines',
    href: 'https://www.facebook.com',
    note: 'Official Placeholder URL'
  },
  {
    name: 'YouTube',
    handle: '@DMMNetworkPH',
    href: 'https://www.youtube.com',
    note: 'Official Placeholder URL'
  },
  {
    name: 'Instagram',
    handle: '@dmmnetwork.ph',
    href: 'https://www.instagram.com',
    note: 'Official Placeholder URL'
  },
  {
    name: 'X (Twitter)',
    handle: '@DMMNetworkPH',
    href: 'https://x.com',
    note: 'Official Placeholder URL'
  },
  {
    name: 'TikTok',
    handle: '@dmmnetworkph',
    href: 'https://www.tiktok.com',
    note: 'Official Placeholder URL'
  }
];

const OFFICIAL_EMAIL = 'support@dmm-network.app';

export const AboutView: React.FC<AboutViewProps> = ({ onNavigateSection }) => {
  const [logoFailed, setLogoFailed] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = () => {
    try {
      navigator.clipboard?.writeText(OFFICIAL_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <InfoPageContainer>
      {/* Header with Brand Logo & About Us */}
      <InfoPageHeader
        kicker="DMM Network Philippines"
        title="About Us"
        description="DMM Network Philippines is a digital media, publishing, and community engagement platform designed to help creators, newsrooms, and community builders organize content in one unified workspace."
        icon={
          !logoFailed ? (
            <img
              src="/logo-list/logo.png"
              alt="DMM Network Philippines Logo"
              className="w-10 h-10 object-contain"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.triedFallback) {
                  img.dataset.triedFallback = 'true';
                  img.src = '/src/logo-list/logo.png';
                } else {
                  setLogoFailed(true);
                }
              }}
            />
          ) : (
            <span className="text-sm font-black tracking-wider">DMM</span>
          )
        }
        metaItems={[
          { label: 'Brand', value: 'DMM Network Philippines' },
          { label: 'Version', value: 'v2.5.0' }
        ]}
      />

      {/* Platform Introduction */}
      <InfoSurfaceCard className="p-6 sm:p-8 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          <Globe size={15} className="text-blue-600 dark:text-blue-400" />
          <span>Platform Introduction</span>
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
          A Unified Workspace for Digital Media and Community Connection
        </h2>
        <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-4xl">
          Built around multi-format storytelling, DMM Network Philippines brings together video broadcasts, short-form clips, showbiz reporting, photo galleries, interactive polls, quizzes, products, creator pages, and live events. Each section is structured to keep publishing workflows organized while supporting both Light Mode and Dark Mode across mobile, tablet, and desktop screens.
        </p>
      </InfoSurfaceCard>

      {/* Mission & Vision */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InfoSurfaceCard className="p-6 sm:p-7 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Target size={20} />
          </div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-white">Our Mission</h2>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
            To equip creators, editorial teams, and communities with accessible, reliable tools to publish meaningful media, host interactive conversations, and manage digital channels responsibly.
          </p>
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 italic">
            [Editable Placeholder: Customize with DMM Network Philippines&apos; official corporate mission statement.]
          </p>
        </InfoSurfaceCard>

        <InfoSurfaceCard className="p-6 sm:p-7 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Compass size={20} />
          </div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-white">Our Vision</h2>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
            To grow a trusted, inclusive Philippine digital media ecosystem where news, entertainment, commerce, and audience participation thrive with transparency and respect.
          </p>
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 italic">
            [Editable Placeholder: Customize with DMM Network Philippines&apos; long-term editorial vision statement.]
          </p>
        </InfoSurfaceCard>
      </div>

      {/* What the Platform Offers & Feature Cards */}
      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
            What the Platform Offers
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
            Explore the core publishing formats, community tools, and storefront capabilities available across DMM Network Philippines.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PLATFORM_FEATURES.map((feat) => {
            const IconComponent = feat.icon;
            return (
              <button
                key={feat.title}
                type="button"
                onClick={() => onNavigateSection?.(feat.section)}
                className="group text-left bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-zinc-300 dark:hover:border-zinc-700 hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/50 group-hover:text-blue-600 dark:group-hover:text-blue-400 flex items-center justify-center transition-colors">
                    <IconComponent size={19} />
                  </div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {feat.title}
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    {feat.description}
                  </p>
                </div>

                {onNavigateSection && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    <span>Open {feat.section}</span>
                    <ArrowUpRight size={13} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Social Media Links & Official Contact Information */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <InfoSurfaceCard className="lg:col-span-7 p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
              Social Media Channels
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Connect with DMM Network Philippines across social platforms. [Editable Placeholder URLs — update with verified official channel links.]
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SOCIAL_LINKS.map((social) => (
              <a
                key={social.name}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/40 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors group"
              >
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {social.name}
                  </span>
                  <span className="block text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {social.handle}
                  </span>
                </div>
                <ExternalLink
                  size={15}
                  className="text-zinc-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0 transition-colors"
                />
              </a>
            ))}
          </div>
        </InfoSurfaceCard>

        <InfoSurfaceCard className="lg:col-span-5 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Mail size={15} className="text-blue-600 dark:text-blue-400" />
              <span>Official Contact</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
              Get in Touch
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
              For editorial inquiries, partnership proposals, or account assistance, reach our team using the official contact channel below.
            </p>

            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-between gap-2">
              <a
                href={`mailto:${OFFICIAL_EMAIL}`}
                className="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline truncate"
              >
                {OFFICIAL_EMAIL}
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
              >
                {copiedEmail ? (
                  <>
                    <Check size={12} className="text-emerald-500" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={12} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 italic">
              [Editable Contact Placeholder: Replace with verified official business address, phone, or department emails if applicable.]
            </p>
          </div>

          {onNavigateSection && (
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs font-semibold">
              <button
                type="button"
                onClick={() => onNavigateSection('Help')}
                className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Visit Help Center
              </button>
              <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={() => onNavigateSection('Community Standards')}
                className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline cursor-pointer"
              >
                Community Standards
              </button>
            </div>
          )}
        </InfoSurfaceCard>
      </div>

      {/* Copyright & Version Footer */}
      <InfoSurfaceCard className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-blue-600 dark:text-blue-400 shrink-0" />
          <span>© 2026 DMM Network Philippines. All rights reserved.</span>
        </div>
        <div className="flex items-center gap-3 font-semibold text-zinc-700 dark:text-zinc-300">
          <span>Platform Version 2.5.0</span>
          {onNavigateSection && (
            <>
              <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={() => onNavigateSection('Terms of Service')}
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
              >
                Terms of Services
              </button>
              <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={() => onNavigateSection('Privacy Policy')}
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
            </>
          )}
        </div>
      </InfoSurfaceCard>
    </InfoPageContainer>
  );
};

export default AboutView;
