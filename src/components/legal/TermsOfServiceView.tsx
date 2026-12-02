import React, { useState } from 'react';
import { FileText, Mail } from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { DashboardSection } from '../../types';
import {
  InfoPageContainer,
  InfoPageHeader,
  InfoSurfaceCard,
  TableOfContentsNav,
  TocItem,
  InfoSubmissionModal
} from '../info/InfoSectionShell';

export interface TermsOfServiceViewProps {
  currentUser?: FirebaseUser | null;
  onNavigateSection?: (section: DashboardSection) => void;
}

interface TermsSection {
  id: string;
  number: number;
  title: string;
  paragraphs: string[];
  placeholderNote?: string;
}

const TERMS_SECTIONS: TermsSection[] = [
  {
    id: 'tos-acceptance',
    number: 1,
    title: 'Acceptance of Terms',
    paragraphs: [
      'By accessing or using the DMM Network Philippines platform, you agree to comply with these Terms of Services and all applicable community guidelines. If you do not agree with these terms, please discontinue use of the platform.'
    ],
    placeholderNote:
      '[Editable Legal Placeholder: Insert formal legal entity name, governing jurisdiction, and age eligibility confirmation as approved by legal counsel.]'
  },
  {
    id: 'tos-registration',
    number: 2,
    title: 'Account Registration',
    paragraphs: [
      'Certain features require creating an account with a valid email address and password. You are responsible for maintaining accurate account profile details and safeguarding your login credentials.',
      'Please notify platform support immediately if you believe your account has been accessed without authorization.'
    ]
  },
  {
    id: 'tos-responsibilities',
    number: 3,
    title: 'User Responsibilities',
    paragraphs: [
      'You are solely responsible for the media, articles, comments, polls, quizzes, products, pages, and events you publish or manage within your workspace, as well as ensuring your activity complies with applicable laws and the DMM Network Philippines Community Standards.'
    ]
  },
  {
    id: 'tos-ownership',
    number: 4,
    title: 'Content Ownership',
    paragraphs: [
      'You retain ownership and intellectual property rights to the original content you upload, create, and publish on the platform. Nothing in these terms transfers ownership of your original works to DMM Network Philippines.'
    ]
  },
  {
    id: 'tos-license',
    number: 5,
    title: 'Content License',
    paragraphs: [
      'When you publish or display content on the platform, you grant DMM Network Philippines a limited, non-exclusive license to host, store, format, and display that content within the application so platform features operate properly for you and your intended audience.'
    ],
    placeholderNote:
      '[Editable Legal Placeholder: Define exact worldwide/royalty-free scope, duration upon deletion, and sublicensing terms per legal counsel review.]'
  },
  {
    id: 'tos-prohibited',
    number: 6,
    title: 'Prohibited Activities',
    paragraphs: [
      'Users may not engage in harassment, hate speech, copyright infringement, spam, deceptive impersonation, unauthorized scraping, circumvention of quota or security controls, or any activity prohibited under our Community Standards.'
    ]
  },
  {
    id: 'tos-services',
    number: 7,
    title: 'Platform Services',
    paragraphs: [
      'DMM Network Philippines provides digital publishing tools, cloud storage quotas, interactive community modules, and catalog features. Platform capabilities, quotas, or layouts may be updated or refined over time to improve reliability and user experience.'
    ],
    placeholderNote:
      '[Editable Legal Placeholder: Add service availability disclaimers, subscription billing terms, and refund terms if commercial plans are offered.]'
  },
  {
    id: 'tos-termination',
    number: 8,
    title: 'Account Suspension and Termination',
    paragraphs: [
      'We reserve the right to restrict, suspend, or terminate access to accounts that violate these Terms of Services or our Community Standards.',
      'You may also request deletion of your account at any time through Account Settings. Account deletion is scheduled for 100 days after the request, during which you can restore your account by signing back in. After 100 days, associated account data (including videos, showbiz news, photos, polls, quizzes, shorts, products, pages, and events) is permanently removed.'
    ]
  },
  {
    id: 'tos-third-party',
    number: 9,
    title: 'Third-Party Services',
    paragraphs: [
      'The platform integrates with infrastructure providers (such as Google Firebase for authentication and data persistence) and supports embedded media links from external platforms. Your use of third-party websites or embedded content is subject to those providers’ own terms and policies.'
    ]
  },
  {
    id: 'tos-liability',
    number: 10,
    title: 'Limitation of Liability',
    paragraphs: [
      'The platform and its services are provided on an "as available" basis without warranties beyond those required by applicable law.'
    ],
    placeholderNote:
      '[Editable Legal Placeholder: Insert official warranty disclaimers, indemnification clauses, and statutory liability caps reviewed by legal counsel.]'
  },
  {
    id: 'tos-changes',
    number: 11,
    title: 'Changes to Terms',
    paragraphs: [
      'We may revise these Terms of Services periodically to reflect platform updates or legal requirements. Updated versions will display a revised Last Updated date at the top of this page.'
    ],
    placeholderNote:
      '[Editable Legal Placeholder: Specify advance notice window or email notification policy for material changes.]'
  },
  {
    id: 'tos-contact',
    number: 12,
    title: 'Contact Information',
    paragraphs: [
      'If you have questions regarding these Terms of Services, please contact support@dmm-network.app or submit a request through the support form below.'
    ],
    placeholderNote:
      '[Editable Legal Placeholder: Add official registered corporate address and legal department email.]'
  }
];

export const TermsOfServiceView: React.FC<TermsOfServiceViewProps> = ({
  currentUser,
  onNavigateSection
}) => {
  const [activeId, setActiveId] = useState<string>(TERMS_SECTIONS[0].id);
  const [showContactModal, setShowContactModal] = useState(false);

  const tocItems: TocItem[] = TERMS_SECTIONS.map((s) => ({
    id: s.id,
    label: `${s.number}. ${s.title}`
  }));

  const handleScrollTo = (id: string) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <InfoPageContainer>
      <InfoPageHeader
        kicker="Legal & Platform Governance"
        title="Terms of Services"
        description="Please review the terms governing access to and use of the DMM Network Philippines digital media platform and creator workspace."
        icon={<FileText size={24} className="text-blue-600 dark:text-blue-400" />}
        metaItems={[
          { label: 'Effective Date', value: '[Editable Placeholder — Pending Official Release]' },
          { label: 'Last Updated', value: 'September 2026' }
        ]}
        actionSlot={
          <button
            type="button"
            onClick={() => setShowContactModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-100 transition-colors cursor-pointer"
          >
            <Mail size={15} />
            <span>Legal / Support Inquiry</span>
          </button>
        }
      />

      {/* Two-Column Document Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 lg:sticky lg:top-4">
          <TableOfContentsNav
            title="Sections"
            items={tocItems}
            activeId={activeId}
            onSelect={handleScrollTo}
          />
        </aside>

        <div className="lg:col-span-8 space-y-4">
          {TERMS_SECTIONS.map((sec) => (
            <InfoSurfaceCard
              key={sec.id}
              id={sec.id}
              className="p-6 sm:p-7 space-y-3 scroll-mt-4"
            >
              <h2 className="text-base sm:text-lg font-extrabold text-zinc-950 dark:text-white">
                {sec.number}. {sec.title}
              </h2>

              <div className="space-y-2.5 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-[70ch]">
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              {sec.placeholderNote && (
                <p className="text-[11px] text-zinc-400 dark:text-zinc-500 italic pt-1">
                  {sec.placeholderNote}
                </p>
              )}

              {sec.id === 'tos-contact' && (
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href="mailto:support@dmm-network.app"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold hover:opacity-90 transition-opacity"
                  >
                    <Mail size={14} />
                    <span>support@dmm-network.app</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowContactModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <span>Open Inquiry Form</span>
                  </button>
                </div>
              )}
            </InfoSurfaceCard>
          ))}

          {onNavigateSection && (
            <InfoSurfaceCard className="p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-zinc-500 dark:text-zinc-400 font-medium">
                Related governance documents
              </span>
              <div className="flex flex-wrap items-center gap-4 font-semibold">
                <button
                  type="button"
                  onClick={() => onNavigateSection('Privacy Policy')}
                  className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Privacy Policy
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSection('Community Standards')}
                  className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Community Standards
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSection('Help')}
                  className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline cursor-pointer"
                >
                  Help Center
                </button>
              </div>
            </InfoSurfaceCard>
          )}
        </div>
      </div>

      <InfoSubmissionModal
        isOpen={showContactModal}
        type="support"
        currentUser={currentUser}
        defaultCategory="terms"
        categories={[
          { value: 'terms', label: 'Terms of Services Question' },
          { value: 'licensing', label: 'Content & Licensing Inquiry' },
          { value: 'account', label: 'Account Status Inquiry' }
        ]}
        onClose={() => setShowContactModal(false)}
      />
    </InfoPageContainer>
  );
};

export default TermsOfServiceView;
