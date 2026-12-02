import React, { useState, useMemo } from 'react';
import {
  HelpCircle,
  Search,
  Compass,
  User,
  LogIn,
  FilePlus2,
  Video,
  Newspaper,
  Image as ImageIcon,
  ShoppingBag,
  Layers,
  MessageSquare,
  Bell,
  ShieldCheck,
  Flag,
  Wrench,
  Mail,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  X
} from 'lucide-react';
import GetStartedTourCard from './GetStartedTourCard';
import { User as FirebaseUser } from 'firebase/auth';
import { DashboardSection, SubTab } from '../types';
import {
  InfoPageContainer,
  InfoPageHeader,
  InfoSurfaceCard,
  InfoAccordionItem,
  InfoSubmissionModal,
  InquiryModalType
} from './info/InfoSectionShell';

export interface HelpViewProps {
  currentUser?: FirebaseUser | null;
  onStartTour?: () => void;
  onNavigateSection?: (section: DashboardSection, subTab?: SubTab) => void;
}

interface HelpTopicCard {
  id: string;
  title: string;
  summary: string;
  icon: React.FC<{ size?: number; className?: string }>;
  steps: string[];
  tips: string[];
  targetSection?: DashboardSection;
  targetSubTab?: SubTab;
  actionLabel?: string;
}

interface FaqItem {
  id: string;
  topicId: string;
  category: string;
  question: string;
  answer: string;
}

const POPULAR_HELP_TOPICS: HelpTopicCard[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    summary: 'Tour the Home feed, sidebar navigation, and Light/Dark workspace layout.',
    icon: Compass,
    targetSection: 'Home',
    actionLabel: 'Go to Home',
    steps: [
      'Use the left sidebar (or mobile menu icon) to switch between Home, Pages, Events, and media categories.',
      'Use the top header Options menu to switch between Light Mode, Dark Mode, and compact sidebar layout.',
      'Open the Home section anytime to browse featured highlights, search content, and jump into category feeds.'
    ],
    tips: [
      'You can launch the interactive Get Started Tour directly from this topic panel.'
    ]
  },
  {
    id: 'account-profile',
    title: 'Account and Profile',
    summary: 'Update your display name, username, profile photo, and language preferences.',
    icon: User,
    targetSection: 'Settings',
    actionLabel: 'Open Settings',
    steps: [
      'Click your profile card at the bottom of the sidebar or top-right of the Home header to view account options.',
      'Open Settings to edit your display name, @username, profile picture, language, and saved billing details.',
      'Save changes to synchronize your profile with Cloud Firestore across sessions.'
    ],
    tips: [
      'You can review past profile pictures from your Profile Picture History inside Settings.'
    ]
  },
  {
    id: 'login-registration',
    title: 'Login and Registration',
    summary: 'Sign in with email and password, create a new account, or reset a forgotten password.',
    icon: LogIn,
    steps: [
      'Enter your registered email address and password on the Login screen to access your workspace.',
      'New users can click Sign Up to register with full name, email, password strength validation, and policy acceptance.',
      'If you forget your password, click "Forgot Password?" on the Login page to request a password reset email.'
    ],
    tips: [
      'Check "Remember Me" on trusted devices to pre-fill your email address on future visits.'
    ]
  },
  {
    id: 'content-creation',
    title: 'Content Creation and Publishing',
    summary: 'Create drafts, assign visibility, schedule dates, and manage Trash recovery.',
    icon: FilePlus2,
    targetSection: 'Entertainment',
    actionLabel: 'Open Publishing Workspace',
    steps: [
      'Choose a category from the sidebar (such as Entertainment, News, Coding, or Tech) and select a sub-tab.',
      'Click the "+ Create" button to enter title, media/cover photo, rich description, tags, and location links.',
      'Choose Publication Status (Published or Draft) and Visibility before saving to Firestore.'
    ],
    tips: [
      'Soft-deleted items remain safely recoverable inside the Deleted Trash modal for 100 days.'
    ]
  },
  {
    id: 'videos-shorts',
    title: 'Videos and Shorts',
    summary: 'Publish widescreen video broadcasts and vertical short-form clips.',
    icon: Video,
    targetSection: 'Entertainment',
    targetSubTab: 'Videos',
    actionLabel: 'Open Videos',
    steps: [
      'Select the Videos or Shorts sub-tab inside any media category.',
      'Paste a supported video URL (YouTube, Vimeo, Dailymotion, Facebook, Instagram, Threads) or direct video link.',
      'Add a cover photo, title, and description, then click Create to publish to your channel and Home feed.'
    ],
    tips: [
      'Published Videos and Shorts automatically appear on the DMM Network Philippines Home page.'
    ]
  },
  {
    id: 'showbiz-news',
    title: 'Showbiz News',
    summary: 'Write entertainment stories, breaking headlines, and formatted articles.',
    icon: Newspaper,
    targetSection: 'News',
    targetSubTab: 'Showbiz News',
    actionLabel: 'Open Showbiz News',
    steps: [
      'Navigate to News (or any category) and select the Showbiz News sub-tab.',
      'Upload a 16:9 cover image and enter a clear, engaging headline.',
      'Compose the full story using the rich text editor and attach tags or Page/Event locations.'
    ],
    tips: [
      'Ensure news reporting follows Community Standards regarding accuracy and reputational care.'
    ]
  },
  {
    id: 'photos-polls-quizzes',
    title: 'Photos, Polls and Quizzes',
    summary: 'Create photo slideshows, community voting polls, and interactive trivia quizzes.',
    icon: ImageIcon,
    targetSection: 'Entertainment',
    targetSubTab: 'Photos',
    actionLabel: 'Open Photos',
    steps: [
      'Switch to the Photos, Polls, or Quizzes sub-tab depending on the interactive format you want to create.',
      'For Photos, add a cover photo plus extra gallery images; for Polls, configure question options; for Quizzes, mark correct answers.',
      'Click any published card to test the slideshow viewer, cast votes, or score quiz submissions.'
    ],
    tips: [
      'Linking Polls and Quizzes to an Event location displays them inside that Event detail view.'
    ]
  },
  {
    id: 'products',
    title: 'Products',
    summary: 'Manage product listings, pricing, stock status, shopping cart, and orders.',
    icon: ShoppingBag,
    targetSection: 'Entertainment',
    targetSubTab: 'Products',
    actionLabel: 'Open Products',
    steps: [
      'Open the Products sub-tab to add merchandise with product photography, current price, original price, and stock status.',
      'Visitors can preview product details, add items to their Cart, and record orders.',
      'Use the toolbar sort options to organize products by date or pricing.'
    ],
    tips: [
      'Square 1:1 product photos display cleanly without cropping inside the Product Viewer.'
    ]
  },
  {
    id: 'pages-events',
    title: 'Pages and Events',
    summary: 'Build hub pages and schedule public or private events with linked media.',
    icon: Layers,
    targetSection: 'Pages',
    actionLabel: 'Open Pages',
    steps: [
      'Select Pages or Events directly from the left sidebar.',
      'Create a Page with a title, @username handle, cover photo, and Page Location—or create an Event with start/end dates and Event Location.',
      'When creating Videos, News, Photos, Polls, or Quizzes, link them to a Page or Event Location to aggregate them automatically.'
    ],
    tips: [
      'Only Published Pages and Public Events appear in the Home section under Pages and Events.'
    ]
  },
  {
    id: 'comments-reactions',
    title: 'Comments and Reactions',
    summary: 'Engage with audiences through comments, likes, reactions, and shares.',
    icon: MessageSquare,
    targetSection: 'Home',
    actionLabel: 'Explore Content',
    steps: [
      'Open any Video, Short, Showbiz News article, Photo album, Poll, Quiz, or Product viewer.',
      'Use the interaction controls below the media to leave comments, react, or share.',
      'Aggregate engagement counts update your Home and analytics overview automatically.'
    ],
    tips: [
      'Keep discussions respectful and report abusive comments using the Reporting tools.'
    ]
  },
  {
    id: 'notifications',
    title: 'Notifications',
    summary: 'Review collaboration invites, event reminders, and workspace updates.',
    icon: Bell,
    targetSection: 'Home',
    actionLabel: 'Check Home Notifications',
    steps: [
      'Look for the Collaboration button in the top header or the Notification Bell inside the Home header.',
      'Click the Notification icon to view pending collaboration invites and upcoming public events.',
      'Open Collaboration Invites to accept or decline shared content permissions.'
    ],
    tips: [
      'Notification badges clear automatically once pending collaboration invites are handled.'
    ]
  },
  {
    id: 'privacy-security',
    title: 'Privacy and Security',
    summary: 'Manage password updates, email changes, visibility settings, and account deletion.',
    icon: ShieldCheck,
    targetSection: 'Settings',
    actionLabel: 'Security Settings',
    steps: [
      'Open Settings from the sidebar to update your email address, change your password, or review account security.',
      'Set individual content items to Private, Unlisted, or Draft when you do not want them visible on the public Home feed.',
      'If needed, schedule account deletion in Settings with a 100-day recovery window.'
    ],
    tips: [
      'Review our Privacy Policy for full details on data storage and user rights.'
    ]
  },
  {
    id: 'reporting-content',
    title: 'Reporting Content',
    summary: 'Flag policy violations, spam, impersonation, or safety concerns.',
    icon: Flag,
    targetSection: 'Community Standards',
    actionLabel: 'View Community Standards',
    steps: [
      'Review our Community Standards to check which policy category applies to the issue.',
      'Click "Report a Violation" on the Community Standards page or "Report a Problem" here in the Help Center.',
      'Provide specific item titles, links, and details so reviewers can inspect the submission.'
    ],
    tips: [
      'Include clear screenshots, URLs, or item IDs when describing the incident.'
    ]
  },
  {
    id: 'technical-support',
    title: 'Technical Support',
    summary: 'Troubleshoot playback issues, Firestore sync errors, quotas, and browser cache.',
    icon: Wrench,
    steps: [
      'Check your internet connection and click "Retry" if the Home feed displays a Firestore sync notice.',
      'Verify that embedded video URLs are public/embeddable and not restricted by the third-party host.',
      'Check the Quota section in the sidebar if you encounter creation limits, or use "Report a Problem" below for technical assistance.'
    ],
    tips: [
      'Refreshing the browser or clearing stale site cache resolves most temporary media playback glitches.'
    ]
  }
];

const GENERAL_FAQS: FaqItem[] = [
  {
    id: 'faq-publish-home',
    topicId: 'content-creation',
    category: 'Publishing',
    question: 'Why does a Draft or Private item not show up on the Home page?',
    answer:
      'The Home section only displays published and publicly accessible items. Items saved as Draft, Private, Unlisted, Unpublished, or moved to Trash are intentionally filtered out of the homepage feed.'
  },
  {
    id: 'faq-edit-profile',
    topicId: 'account-profile',
    category: 'Account',
    question: 'How do I change my display name, username, or profile picture?',
    answer:
      'Open Settings from the sidebar or click your profile avatar in the Home header and choose Profile Settings. Any updates you save synchronize directly with your Firestore user profile.'
  },
  {
    id: 'faq-deleted-recovery',
    topicId: 'content-creation',
    category: 'Recovery',
    question: 'Can I recover content or an account after deleting it?',
    answer:
      'Yes. Deleted content items remain inside the Deleted Trash modal for 100 days so you can restore them anytime before expiration. Scheduled account deletions also include a 100-day recovery window.'
  },
  {
    id: 'faq-video-embeds',
    topicId: 'videos-shorts',
    category: 'Videos & Shorts',
    question: 'Which video URLs are supported for Videos and Shorts?',
    answer:
      'You can paste standard watch links, share links, or Shorts links from YouTube, Vimeo, Dailymotion, Facebook, Instagram, and Threads, as well as direct HTML5 video URLs.'
  },
  {
    id: 'faq-pages-events-link',
    topicId: 'pages-events',
    category: 'Pages & Events',
    question: 'How do I link my videos or news articles to a Page or Event?',
    answer:
      'When creating or editing a Video, Short, Showbiz News article, Photo album, Poll, Quiz, or Product, select your Page Location or Event Location from the form dropdown.'
  },
  {
    id: 'faq-collab-invites',
    topicId: 'notifications',
    category: 'Collaboration',
    question: 'How do collaboration notifications work?',
    answer:
      'When another user invites you to collaborate on an item, a notification badge appears on the Collaboration button in the top header and the bell icon in the Home header. You can accept or decline invites directly from the Collaboration dialog.'
  },
  {
    id: 'faq-report-issue',
    topicId: 'reporting-content',
    category: 'Safety & Support',
    question: 'How do I report inappropriate content or a technical bug?',
    answer:
      'Use the "Report a Violation" button in Community Standards for policy issues, or click "Report a Problem" or "Contact Support" in the Help Center for technical bugs and general inquiries.'
  }
];

export const HelpView: React.FC<HelpViewProps> = ({
  currentUser,
  onStartTour,
  onNavigateSection
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('getting-started');
  const [openFaqId, setOpenFaqId] = useState<string | null>(GENERAL_FAQS[0].id);
  const [modalType, setModalType] = useState<InquiryModalType | null>(null);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const filteredTopics = useMemo(() => {
    if (!trimmedQuery) return POPULAR_HELP_TOPICS;
    return POPULAR_HELP_TOPICS.filter(
      (topic) =>
        topic.title.toLowerCase().includes(trimmedQuery) ||
        topic.summary.toLowerCase().includes(trimmedQuery) ||
        topic.steps.some((s) => s.toLowerCase().includes(trimmedQuery))
    );
  }, [trimmedQuery]);

  const filteredFaqs = useMemo(() => {
    if (!trimmedQuery) return GENERAL_FAQS;
    return GENERAL_FAQS.filter(
      (faq) =>
        faq.question.toLowerCase().includes(trimmedQuery) ||
        faq.answer.toLowerCase().includes(trimmedQuery) ||
        faq.category.toLowerCase().includes(trimmedQuery)
    );
  }, [trimmedQuery]);

  const activeTopic = useMemo(() => {
    return (
      filteredTopics.find((t) => t.id === selectedTopicId) ||
      filteredTopics[0] ||
      POPULAR_HELP_TOPICS.find((t) => t.id === selectedTopicId) ||
      POPULAR_HELP_TOPICS[0]
    );
  }, [filteredTopics, selectedTopicId]);

  const handleSelectTopic = (topicId: string) => {
    setSelectedTopicId(topicId);
    const guideEl = document.getElementById('help-topic-guide');
    if (guideEl) {
      guideEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  return (
    <InfoPageContainer>
      {/* Header with Search Bar */}
      <InfoPageHeader
        kicker="DMM Network Philippines Support"
        title="Help Center"
        description="Find step-by-step guides, browse platform topics, search frequently asked questions, or reach out to support."
        icon={<HelpCircle size={24} className="text-blue-600 dark:text-blue-400" />}
        actionSlot={
          onStartTour ? (
            <button
              type="button"
              onClick={onStartTour}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-xs font-bold transition-colors cursor-pointer"
            >
              <Compass size={15} />
              <span>Start Guided Tour</span>
            </button>
          ) : undefined
        }
      />

      {/* Get Started Tour Modern Card */}
      {onStartTour && (
        <GetStartedTourCard onStartTour={onStartTour} />
      )}

      {/* Search Bar */}
      <InfoSurfaceCard className="p-4 sm:p-5">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="How can we help you?"
            aria-label="How can we help you?"
            className="w-full h-12 pl-11 pr-11 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700/80 text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:bg-white dark:focus:bg-zinc-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear help search"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </InfoSurfaceCard>

      {/* Popular Help Topics Grid */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
              Popular Help Topics
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Select any topic below to view instructions and quick navigation links.
            </p>
          </div>
          <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            {filteredTopics.length} {filteredTopics.length === 1 ? 'topic' : 'topics'}
          </span>
        </div>

        {filteredTopics.length === 0 ? (
          <InfoSurfaceCard className="p-8 text-center space-y-2">
            <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
              No help topics match &ldquo;{searchQuery.trim()}&rdquo;
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Try a broader term or clear your search to browse all 14 topics.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-2 px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold cursor-pointer"
            >
              Clear Search
            </button>
          </InfoSurfaceCard>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {filteredTopics.map((topic) => {
              const IconComponent = topic.icon;
              const isSelected = activeTopic?.id === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => handleSelectTopic(topic.id)}
                  className={`group text-left p-4 rounded-2xl border transition-all duration-200 flex items-start gap-3.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-300 dark:border-blue-800 shadow-xs'
                      : 'bg-white dark:bg-zinc-900 border-zinc-200/80 dark:border-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700 hover:-translate-y-0.5 shadow-2xs'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-blue-600 text-white'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400'
                    }`}
                  >
                    <IconComponent size={18} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h3
                      className={`text-xs sm:text-sm font-bold leading-snug ${
                        isSelected
                          ? 'text-blue-700 dark:text-blue-300'
                          : 'text-zinc-900 dark:text-zinc-100'
                      }`}
                    >
                      {topic.title}
                    </h3>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                      {topic.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Selected Topic Guide Panel */}
      {activeTopic && (
        <InfoSurfaceCard id="help-topic-guide" className="p-6 sm:p-7 space-y-5 scroll-mt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <activeTopic.icon size={20} />
              </div>
              <div>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Topic Guide
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-zinc-950 dark:text-white">
                  {activeTopic.title}
                </h3>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeTopic.id === 'getting-started' && onStartTour && (
                <button
                  type="button"
                  onClick={onStartTour}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <Compass size={14} />
                  <span>Launch Tour</span>
                </button>
              )}

              {activeTopic.targetSection && onNavigateSection && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigateSection(activeTopic.targetSection!, activeTopic.targetSubTab)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold text-zinc-800 dark:text-zinc-100 transition-colors cursor-pointer"
                >
                  <span>{activeTopic.actionLabel || `Open ${activeTopic.targetSection}`}</span>
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>

          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {activeTopic.summary}
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-2.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                How It Works
              </h4>
              <ol className="space-y-2 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                {activeTopic.steps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-2.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Helpful Tips
              </h4>
              <ul className="space-y-2 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                {activeTopic.tips.map((tip, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-zinc-800"
                  >
                    <CheckCircle2
                      size={15}
                      className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                    />
                    <span className="leading-relaxed">{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </InfoSurfaceCard>
      )}

      {/* Frequently Asked Questions (FAQ) Accordion */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
            Frequently Asked Questions
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Quick answers to common account, publishing, and troubleshooting questions.
          </p>
        </div>

        {filteredFaqs.length === 0 ? (
          <InfoSurfaceCard className="p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No FAQ entries matched your search query.
          </InfoSurfaceCard>
        ) : (
          <div className="space-y-2.5">
            {filteredFaqs.map((faq) => (
              <InfoAccordionItem
                key={faq.id}
                metaLabel={faq.category}
                question={faq.question}
                answer={faq.answer}
                isOpen={openFaqId === faq.id}
                onToggle={() =>
                  setOpenFaqId((prev) => (prev === faq.id ? null : faq.id))
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* Contact Support & Report a Problem */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InfoSurfaceCard className="p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Mail size={19} />
            </div>
            <h3 className="text-base font-bold text-zinc-950 dark:text-white">
              Contact Support
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Need help with your account, publishing workflow, or collaboration access? Send us a message directly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setModalType('support')}
              className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-xs font-bold transition-colors cursor-pointer"
            >
              Contact Support
            </button>
            <a
              href="mailto:support@dmm-network.app"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              support@dmm-network.app
            </a>
          </div>
        </InfoSurfaceCard>

        <InfoSurfaceCard className="p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle size={19} />
            </div>
            <h3 className="text-base font-bold text-zinc-950 dark:text-white">
              Report a Problem
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Spotted a broken link, media playback error, or unexpected issue? Submit a technical report so we can investigate.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => setModalType('problem')}
              className="px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 text-rose-700 dark:text-rose-300 text-xs font-bold transition-colors cursor-pointer"
            >
              Report a Problem
            </button>
          </div>
        </InfoSurfaceCard>
      </div>

      {/* Links to Governance & Legal Policies */}
      {onNavigateSection && (
        <InfoSurfaceCard className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
              Policies &amp; Safety Guidelines
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Review our community rules, service terms, and privacy practices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigateSection('Community Standards')}
              className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-800 dark:text-zinc-100 transition-colors cursor-pointer"
            >
              Community Standards
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('Terms of Service')}
              className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-800 dark:text-zinc-100 transition-colors cursor-pointer"
            >
              Terms of Services
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('Privacy Policy')}
              className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-800 dark:text-zinc-100 transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
          </div>
        </InfoSurfaceCard>
      )}

      {/* Support / Problem Modal */}
      <InfoSubmissionModal
        isOpen={modalType !== null}
        type={modalType || 'support'}
        currentUser={currentUser}
        categories={
          modalType === 'problem'
            ? [
                { value: 'playback', label: 'Video or Media Playback' },
                { value: 'sync', label: 'Saving or Cloud Sync' },
                { value: 'ui', label: 'Display or Layout Issue' },
                { value: 'account', label: 'Login or Account Access' }
              ]
            : [
                { value: 'general', label: 'General Question' },
                { value: 'account', label: 'Account & Profile' },
                { value: 'publishing', label: 'Publishing & Content' },
                { value: 'collaboration', label: 'Collaboration & Quota' }
              ]
        }
        onClose={() => setModalType(null)}
      />
    </InfoPageContainer>
  );
};

export default HelpView;
