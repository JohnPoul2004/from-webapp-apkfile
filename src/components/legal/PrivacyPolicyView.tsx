import React, { useState } from 'react';
import { Shield, Mail } from 'lucide-react';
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

export interface PrivacyPolicyViewProps {
  currentUser?: FirebaseUser | null;
  onNavigateSection?: (section: DashboardSection) => void;
}

interface PrivacySection {
  id: string;
  number: number;
  title: string;
  paragraphs: string[];
  placeholderNote?: string;
}

const PRIVACY_SECTIONS: PrivacySection[] = [
  {
    id: 'pp-information-collect',
    number: 1,
    title: 'Information We Collect',
    paragraphs: [
      'DMM Network Philippines collects only the information necessary to provide user authentication, content publishing, workspace management, and interactive community features.'
    ]
  },
  {
    id: 'pp-personal-information',
    number: 2,
    title: 'Personal Information',
    paragraphs: [
      'When you register or update your profile, we store details you provide such as your full name, username, email address, profile photo, language preference, and any content or catalog entries you voluntarily submit.'
    ],
    placeholderNote:
      '[Editable Privacy Placeholder: Specify any additional verification or billing fields applicable once payment processing is finalized.]'
  },
  {
    id: 'pp-auto-collected',
    number: 3,
    title: 'Information Automatically Collected',
    paragraphs: [
      'To maintain application functionality and security, basic operational metadata such as authentication session state, timestamps, and error diagnostics may be processed by our hosting and database infrastructure.'
    ],
    placeholderNote:
      '[Editable Privacy Placeholder: Document exact server log retention, analytics tools, or device telemetry if enabled in production.]'
  },
  {
    id: 'pp-how-we-use',
    number: 4,
    title: 'How We Use Your Information',
    paragraphs: [
      'Information is used to authenticate your account, persist and display your published videos, shorts, news, photos, polls, quizzes, products, pages, and events, enforce quota limits, and support collaborative workspace invitations.'
    ]
  },
  {
    id: 'pp-cookies',
    number: 5,
    title: 'Cookies and Similar Technologies',
    paragraphs: [
      'The application uses browser local storage and authentication session tokens to remember preferences such as Light/Dark theme mode, sidebar layout, language choice, remembered login email (when opted in), and offline draft caching.'
    ],
    placeholderNote:
      '[Editable Privacy Placeholder: Add cookie consent banner details and third-party cookie disclosures if marketing or analytics cookies are added.]'
  },
  {
    id: 'pp-data-sharing',
    number: 6,
    title: 'Data Sharing and Disclosure',
    paragraphs: [
      'Content you mark as Public or Published is visible within the platform experience according to its visibility setting. We do not sell personal information to third parties.'
    ],
    placeholderNote:
      '[Editable Privacy Placeholder: Detail lawful disclosure conditions, affiliated entities, and service-provider data processing agreements.]'
  },
  {
    id: 'pp-storage-security',
    number: 7,
    title: 'Data Storage and Security',
    paragraphs: [
      'Authentication and database records are managed via Google Firebase Authentication and Cloud Firestore with encrypted transit (HTTPS/TLS) and security rule access controls.'
    ]
  },
  {
    id: 'pp-data-retention',
    number: 8,
    title: 'Data Retention',
    paragraphs: [
      'We retain your account information and content while your account remains active. Soft-deleted content remains recoverable in Trash for 100 days before permanent removal.',
      'If you schedule your account for deletion in Settings, your account data is scheduled for permanent removal after 100 days unless you sign in to restore it during that window.'
    ]
  },
  {
    id: 'pp-user-rights',
    number: 9,
    title: 'User Privacy Rights',
    paragraphs: [
      'You can view, edit, export, or delete your profile details and published content directly inside the application, as well as request account deletion or submit privacy inquiries at any time.'
    ],
    placeholderNote:
      '[Editable Privacy Placeholder: Insert statutory privacy rights under the Philippine Data Privacy Act (RA 10173) or other applicable regional frameworks upon legal review.]'
  },
  {
    id: 'pp-third-party',
    number: 10,
    title: 'Third-Party Services',
    paragraphs: [
      'The platform uses Firebase services for cloud persistence and authentication, and allows embedding links from external media hosts (such as YouTube or Vimeo). External providers operate under their own privacy policies.'
    ]
  },
  {
    id: 'pp-childrens-privacy',
    number: 11,
    title: "Children's Privacy",
    paragraphs: [
      'DMM Network Philippines is not intended for children below the applicable legal minimum age without verified parental or guardian consent.'
    ],
    placeholderNote:
      '[Editable Privacy Placeholder: Specify exact minimum age requirement and Data Protection Officer contact steps for guardian removal requests.]'
  },
  {
    id: 'pp-updates',
    number: 12,
    title: 'Policy Updates',
    paragraphs: [
      'This Privacy Policy may be updated as platform features or regulatory requirements evolve. The Effective Date and Last Updated fields at the top of this document reflect the most recent revision.'
    ]
  },
  {
    id: 'pp-contact',
    number: 13,
    title: 'Contact Us',
    paragraphs: [
      'For privacy questions, data access requests, or deletion assistance, please contact support@dmm-network.app or submit a Privacy Inquiry using the button below.'
    ],
    placeholderNote:
      '[Editable Privacy Placeholder: Add designated Data Protection Officer (DPO) name and official mailing address.]'
  }
];

export const PrivacyPolicyView: React.FC<PrivacyPolicyViewProps> = ({
  currentUser,
  onNavigateSection
}) => {
  const [activeId, setActiveId] = useState<string>(PRIVACY_SECTIONS[0].id);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const tocItems: TocItem[] = PRIVACY_SECTIONS.map((s) => ({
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
        kicker="Privacy & Data Protection"
        title="Privacy Policy"
        description="Learn how DMM Network Philippines handles account data, published media, local preferences, security controls, and your privacy choices."
        icon={<Shield size={24} className="text-blue-600 dark:text-blue-400" />}
        metaItems={[
          { label: 'Effective Date', value: '[Editable Placeholder — Pending Official Release]' },
          { label: 'Last Updated', value: 'September 2026' }
        ]}
        actionSlot={
          <button
            type="button"
            onClick={() => setShowPrivacyModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-xs font-bold transition-colors cursor-pointer"
          >
            <Mail size={15} />
            <span>Privacy Inquiry</span>
          </button>
        }
      />

      {/* Two-Column Table of Contents + Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 lg:sticky lg:top-4">
          <TableOfContentsNav
            title="Privacy Policy Table of Contents"
            items={tocItems}
            activeId={activeId}
            onSelect={handleScrollTo}
          />
        </aside>

        <div className="lg:col-span-8 space-y-4">
          {PRIVACY_SECTIONS.map((sec) => (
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

              {sec.id === 'pp-contact' && (
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPrivacyModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Mail size={14} />
                    <span>Submit Privacy Inquiry</span>
                  </button>
                  <a
                    href="mailto:support@dmm-network.app?subject=Privacy%20Inquiry"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <span>Email support@dmm-network.app</span>
                  </a>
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
                  onClick={() => onNavigateSection('Terms of Service')}
                  className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Terms of Services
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
        isOpen={showPrivacyModal}
        type="privacy"
        currentUser={currentUser}
        defaultCategory="privacy-inquiry"
        categories={[
          { value: 'privacy-inquiry', label: 'General Privacy Inquiry' },
          { value: 'data-access', label: 'Data Export / Access Request' },
          { value: 'data-deletion', label: 'Account or Data Deletion Help' }
        ]}
        onClose={() => setShowPrivacyModal(false)}
      />
    </InfoPageContainer>
  );
};

export default PrivacyPolicyView;
