import React, { useState, useMemo } from 'react';
import {
  HeartHandshake,
  ShieldAlert,
  AlertTriangle,
  Ban,
  FileText,
  Scale,
  UserX,
  Lock,
  Search,
  Flag,
  Gavel,
  ShieldCheck
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { DashboardSection } from '../types';
import {
  InfoPageContainer,
  InfoPageHeader,
  InfoSurfaceCard,
  InfoSubmissionModal
} from './info/InfoSectionShell';

export interface CommunityStandardsViewProps {
  currentUser?: FirebaseUser | null;
  onNavigateSection?: (section: DashboardSection) => void;
  onBackToDashboard?: () => void;
}

interface StandardCategory {
  id: string;
  title: string;
  group: 'Safety & Conduct' | 'Trust & Integrity' | 'Rights & Privacy';
  icon: React.FC<{ size?: number; className?: string }>;
  explanation: string;
  prohibitedExamples: string[];
}

const STANDARD_CATEGORIES: StandardCategory[] = [
  {
    id: 'respectful-behavior',
    title: 'Respectful Behavior',
    group: 'Safety & Conduct',
    icon: HeartHandshake,
    explanation:
      'Constructive discussion and mutual respect help keep DMM Network Philippines welcoming for creators, readers, and viewers. Treat fellow members, guests, and moderators with dignity across comments, polls, events, and pages.',
    prohibitedExamples: [
      'Coordinated dogpiling, brigading, or encouraging others to target an individual',
      'Persistent unwanted contact or disruptive spamming inside creator comment threads',
      'Using derogatory insults designed solely to humiliate or silence another member'
    ]
  },
  {
    id: 'hate-speech-harassment',
    title: 'Hate Speech and Harassment',
    group: 'Safety & Conduct',
    icon: ShieldAlert,
    explanation:
      'We do not permit hate speech, targeted harassment, bullying, or dehumanizing content directed at individuals or groups based on race, ethnicity, nationality, religion, gender, sexual orientation, disability, or age.',
    prohibitedExamples: [
      'Slurs, hate symbols, or rhetoric promoting discrimination or inferiority',
      'Direct threats of intimidation, stalking, or blackmail against creators or users',
      'Repeated abusive remarks aimed at public figures, guests, or community participants'
    ]
  },
  {
    id: 'violence-harmful-content',
    title: 'Violence and Harmful Content',
    group: 'Safety & Conduct',
    icon: AlertTriangle,
    explanation:
      'Content depicting graphic violence, severe bodily harm, illegal weapons transactions, self-harm encouragement, or dangerous physical stunts poses real-world safety risks and is restricted on the platform.',
    prohibitedExamples: [
      'Graphic gore, brutal assaults, or animal cruelty shared to shock viewers',
      'Instructions or encouragement for self-harm, suicide, or dangerous dares',
      'Facilitating the sale of illegal weapons, explosives, or unregulated hazardous items'
    ]
  },
  {
    id: 'spam-misleading-content',
    title: 'Spam and Misleading Content',
    group: 'Trust & Integrity',
    icon: Ban,
    explanation:
      'Authentic engagement depends on honest content and interactions. Automated spam, deceptive giveaways, phishing attempts, and artificial metric manipulation undermine community trust.',
    prohibitedExamples: [
      'Posting repetitive promotional links, scam schemes, or deceptive clickbait thumbnails',
      'Using automated bots or coordinated scripts to artificially inflate poll votes or views',
      'Sharing malicious links intended to capture login credentials or financial details'
    ]
  },
  {
    id: 'copyright-ip',
    title: 'Copyright and Intellectual Property',
    group: 'Rights & Privacy',
    icon: FileText,
    explanation:
      'Creators should only publish videos, music, photographs, articles, and product assets that they own or have valid permission or licensing to distribute.',
    prohibitedExamples: [
      'Re-uploading full copyrighted broadcasts, films, or music tracks without authorization',
      'Using third-party photography, brand logos, or trademarks without proper rights or attribution',
      'Republishing paywalled articles or proprietary media assets without consent'
    ]
  },
  {
    id: 'misinformation-reputational',
    title: 'Misinformation and Reputational Risk',
    group: 'Trust & Integrity',
    icon: Scale,
    explanation:
      'Entertainment reporting and commentary must respect truthfulness and avoid fabricating harmful falsehoods, manipulated evidence, or defamatory claims presented as verified fact.',
    prohibitedExamples: [
      'Publishing knowingly fabricated criminal allegations or forged legal documents',
      'Manipulating audio, video, or screenshots to falsely attribute statements to others',
      'Spreading harmful public-safety or medical falsehoods presented as official guidance'
    ]
  },
  {
    id: 'impersonation-misrepresentation',
    title: 'Impersonation and Misrepresentation',
    group: 'Trust & Integrity',
    icon: UserX,
    explanation:
      'Accounts, pages, and event listings must accurately represent who is behind them. Pretending to be another person, celebrity, journalist, or official brand to mislead users is not allowed.',
    prohibitedExamples: [
      'Creating lookalike celebrity or creator profiles to deceive fans or solicit payments',
      'Misusing official DMM Network Philippines branding or posing as platform staff',
      'Operating parody or fan pages without clearly stating their unofficial status'
    ]
  },
  {
    id: 'user-safety-privacy',
    title: 'User Safety and Privacy',
    group: 'Rights & Privacy',
    icon: Lock,
    explanation:
      'Protecting personal privacy and minor safety is fundamental. Sharing private personal information without consent (doxxing) or exposing private media is strictly prohibited.',
    prohibitedExamples: [
      'Publishing private phone numbers, home addresses, government IDs, or financial details',
      'Sharing non-consensual intimate imagery or secretly recorded private footage',
      'Any content that exploits, endangers, or compromises the safety of minors'
    ]
  }
];

const REPORT_CATEGORIES = [
  { value: 'respectful-behavior', label: 'Respectful Behavior' },
  { value: 'hate-speech-harassment', label: 'Hate Speech and Harassment' },
  { value: 'violence-harmful-content', label: 'Violence and Harmful Content' },
  { value: 'spam-misleading-content', label: 'Spam and Misleading Content' },
  { value: 'copyright-ip', label: 'Copyright and Intellectual Property' },
  { value: 'misinformation-reputational', label: 'Misinformation and Reputational Risk' },
  { value: 'impersonation-misrepresentation', label: 'Impersonation and Misrepresentation' },
  { value: 'user-safety-privacy', label: 'User Safety and Privacy' }
];

export const CommunityStandardsView: React.FC<CommunityStandardsViewProps> = ({
  currentUser,
  onNavigateSection
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('All');
  const [showReportModal, setShowReportModal] = useState(false);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return STANDARD_CATEGORIES.filter((cat) => {
      const matchesGroup = selectedGroup === 'All' || cat.group === selectedGroup;
      if (!matchesGroup) return false;
      if (!q) return true;
      return (
        cat.title.toLowerCase().includes(q) ||
        cat.explanation.toLowerCase().includes(q) ||
        cat.prohibitedExamples.some((ex) => ex.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedGroup]);

  return (
    <InfoPageContainer>
      {/* Header */}
      <InfoPageHeader
        kicker="DMM Network Philippines Governance"
        title="Community Standards"
        description="Maintaining a safe, respectful, and trustworthy community requires clear expectations. These standards outline acceptable conduct and prohibited content across Videos, Shorts, Showbiz News, Photos, Polls, Quizzes, Products, Pages, and Events."
        icon={<ShieldCheck size={24} className="text-blue-600 dark:text-blue-400" />}
        metaItems={[
          { label: 'Scope', value: 'All Public & Community Sections' },
          { label: 'Categories', value: '8 Core Standards' }
        ]}
        actionSlot={
          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Flag size={15} />
            <span>Report a Violation</span>
          </button>
        }
      />

      {/* Search & Group Filter */}
      <InfoSurfaceCard className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search community standards or examples..."
            aria-label="Search community standards"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700/80 text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {['All', 'Safety & Conduct', 'Trust & Integrity', 'Rights & Privacy'].map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setSelectedGroup(group)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedGroup === group
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {group}
            </button>
          ))}
        </div>
      </InfoSurfaceCard>

      {/* Standards Grid */}
      {filteredCategories.length === 0 ? (
        <InfoSurfaceCard className="p-10 text-center space-y-2">
          <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
            No matching community standard found
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Try clearing your search filter to view all eight categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedGroup('All');
            }}
            className="mt-2 px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold cursor-pointer"
          >
            Reset Filters
          </button>
        </InfoSurfaceCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredCategories.map((cat) => {
            const IconComponent = cat.icon;
            return (
              <InfoSurfaceCard
                key={cat.id}
                className="p-6 flex flex-col justify-between gap-5 hover:border-zinc-300 dark:hover:border-zinc-700"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 flex items-center justify-center shrink-0">
                      <IconComponent size={19} />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                        {cat.group}
                      </span>
                      <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white leading-snug">
                        {cat.title}
                      </h2>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    {cat.explanation}
                  </p>
                </div>

                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                    Examples of Prohibited Content
                  </h3>
                  <ul className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-300">
                    {cat.prohibitedExamples.map((example, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          className="text-rose-500 font-bold leading-5 shrink-0"
                          aria-hidden="true"
                        >
                          &bull;
                        </span>
                        <span className="leading-relaxed">{example}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </InfoSurfaceCard>
            );
          })}
        </div>
      )}

      {/* Reporting, Moderation, and Enforcement */}
      <InfoSurfaceCard className="p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Gavel size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
                Reporting, Moderation, and Enforcement
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                How community reports are submitted, reviewed, and acted upon.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-xs font-bold transition-colors cursor-pointer self-start sm:self-center shrink-0"
          >
            <Flag size={14} />
            <span>Report a Violation</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300">
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-zinc-800 space-y-1.5">
            <h3 className="font-bold text-zinc-900 dark:text-zinc-100">1. Community Reporting</h3>
            <p className="text-xs leading-relaxed">
              Users can submit a violation report anytime using the Report a Violation button above. Providing clear links, titles, and context helps reviewers locate the issue quickly.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-zinc-800 space-y-1.5">
            <h3 className="font-bold text-zinc-900 dark:text-zinc-100">2. Moderation Review</h3>
            <p className="text-xs leading-relaxed">
              Reported submissions are evaluated against these Community Standards. Context such as news reporting, educational commentary, or parody disclosure may be considered during review.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-zinc-800 space-y-1.5">
            <h3 className="font-bold text-zinc-900 dark:text-zinc-100">3. Enforcement Actions</h3>
            <p className="text-xs leading-relaxed">
              Depending on severity and repeat history, enforcement may include content removal, visibility restriction, temporary feature suspension, or account termination.
            </p>
          </div>
        </div>

        <p className="text-[11px] text-zinc-400 dark:text-zinc-500 italic">
          [Editable Governance Placeholder: Insert official DMM Network Philippines review SLA timelines, formal appeals procedures, and regional compliance notices once finalized.]
        </p>

        {onNavigateSection && (
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs font-semibold">
            <button
              type="button"
              onClick={() => onNavigateSection('Terms of Service')}
              className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Read Terms of Services
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('Privacy Policy')}
              className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Read Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('Help')}
              className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline cursor-pointer"
            >
              Visit Help Center
            </button>
          </div>
        )}
      </InfoSurfaceCard>

      {/* Report Violation Modal */}
      <InfoSubmissionModal
        isOpen={showReportModal}
        type="violation"
        currentUser={currentUser}
        categories={REPORT_CATEGORIES}
        onClose={() => setShowReportModal(false)}
      />
    </InfoPageContainer>
  );
};

export default CommunityStandardsView;
