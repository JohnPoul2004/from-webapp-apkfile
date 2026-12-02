import React, { useState } from 'react';
import {
  ChevronDown,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
  List
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';

export const InfoPageContainer: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 font-['Montserrat',sans-serif] text-zinc-900 dark:text-zinc-100 ${className}`}
  >
    <div className="space-y-6 sm:space-y-8">{children}</div>
  </div>
);

interface InfoPageHeaderProps {
  kicker: string;
  title: string;
  description: string;
  icon?: React.ReactNode;
  metaItems?: { label: string; value: string }[];
  actionSlot?: React.ReactNode;
}

export const InfoPageHeader: React.FC<InfoPageHeaderProps> = ({
  kicker,
  title,
  description,
  icon,
  metaItems,
  actionSlot
}) => (
  <header className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-xs">
    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
      <div className="flex items-start gap-4 min-w-0">
        {icon && (
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center shrink-0 text-zinc-800 dark:text-zinc-100">
            {icon}
          </div>
        )}
        <div className="space-y-2 min-w-0">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400">
            {kicker}
          </p>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-zinc-950 dark:text-white leading-tight [text-wrap:balance]">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-3xl">
            {description}
          </p>

          {metaItems && metaItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 text-xs text-zinc-500 dark:text-zinc-400">
              {metaItems.map((meta, idx) => (
                <React.Fragment key={meta.label}>
                  {idx > 0 && (
                    <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                      ·
                    </span>
                  )}
                  <span>
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                      {meta.label}:
                    </span>{' '}
                    <span>{meta.value}</span>
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      </div>

      {actionSlot && <div className="shrink-0 flex flex-wrap items-center gap-2.5">{actionSlot}</div>}
    </div>
  </header>
);

export const InfoSurfaceCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  id?: string;
}> = ({ children, className = '', id }) => (
  <section
    id={id}
    className={`bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl shadow-xs transition-colors duration-200 ${className}`}
  >
    {children}
  </section>
);

export const InfoAccordionItem: React.FC<{
  question: string;
  answer: string;
  metaLabel?: string;
  isOpen: boolean;
  onToggle: () => void;
}> = ({ question, answer, metaLabel, isOpen, onToggle }) => (
  <div className="border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl bg-white dark:bg-zinc-900 overflow-hidden transition-colors duration-200 hover:border-zinc-300 dark:hover:border-zinc-700">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isOpen}
      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40"
    >
      <div className="min-w-0 space-y-0.5">
        {metaLabel && (
          <span className="block text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            {metaLabel}
          </span>
        )}
        <span className="block text-sm sm:text-[15px] font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
          {question}
        </span>
      </div>
      <ChevronDown
        size={18}
        className={`text-zinc-400 dark:text-zinc-500 shrink-0 transition-transform duration-200 ${
          isOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
        }`}
      />
    </button>

    {isOpen && (
      <div className="px-5 pb-5 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
        {answer}
      </div>
    )}
  </div>
);

export interface TocItem {
  id: string;
  label: string;
}

export const TableOfContentsNav: React.FC<{
  title?: string;
  items: TocItem[];
  activeId?: string;
  onSelect: (id: string) => void;
}> = ({ title = 'Table of Contents', items, activeId, onSelect }) => (
  <nav
    aria-label={title}
    className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3"
  >
    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 border-b border-zinc-100 dark:border-zinc-800 pb-2.5">
      <List size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />
      <span>{title}</span>
    </div>
    <ol className="space-y-1">
      {items.map((item) => {
        const isActive = activeId === item.id;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                onSelect(item.id);
              }}
              className={`block px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              {item.label}
            </a>
          </li>
        );
      })}
    </ol>
  </nav>
);

export type InquiryModalType = 'violation' | 'support' | 'problem' | 'privacy';

interface InfoSubmissionModalProps {
  isOpen: boolean;
  type: InquiryModalType;
  currentUser?: FirebaseUser | null;
  categories?: { value: string; label: string }[];
  defaultCategory?: string;
  onClose: () => void;
}

const MODAL_COPY: Record<
  InquiryModalType,
  { title: string; subtitle: string; messagePlaceholder: string; submitLabel: string }
> = {
  violation: {
    title: 'Report a Violation',
    subtitle: 'Flag content or behavior that may violate DMM Network Philippines Community Standards.',
    messagePlaceholder: 'Provide the content title, link, or specific details about the violation...',
    submitLabel: 'Submit Violation Report'
  },
  support: {
    title: 'Contact Support',
    subtitle: 'Send a question or assistance request to the DMM Network Philippines support team.',
    messagePlaceholder: 'Describe your question, account detail, or request clearly...',
    submitLabel: 'Send Support Request'
  },
  problem: {
    title: 'Report a Problem',
    subtitle: 'Let us know about a bug, playback error, or technical issue you encountered.',
    messagePlaceholder: 'Describe what happened, what section you were using, and steps to reproduce...',
    submitLabel: 'Submit Problem Report'
  },
  privacy: {
    title: 'Privacy Inquiry',
    subtitle: 'Submit a data privacy question, access request, or account data inquiry.',
    messagePlaceholder: 'Describe your privacy inquiry or data request...',
    submitLabel: 'Send Privacy Inquiry'
  }
};

export const InfoSubmissionModal: React.FC<InfoSubmissionModalProps> = ({
  isOpen,
  type,
  currentUser,
  categories,
  defaultCategory,
  onClose
}) => {
  const [category, setCategory] = useState(
    defaultCategory || categories?.[0]?.value || 'general'
  );
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const copy = MODAL_COPY[type];

  const handleClose = () => {
    setSubmitted(false);
    setErrorMsg('');
    setSubject('');
    setDetails('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!details.trim()) {
      setErrorMsg('Please enter details before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const colName = type === 'violation' ? 'policyReports' : 'supportRequests';
      const payload = {
        type,
        category: category || 'general',
        subject: subject.trim() || copy.title,
        details: details.trim(),
        userEmail: currentUser?.email || null,
        userId: currentUser?.uid || null,
        status: 'Submitted',
        createdAt: serverTimestamp()
      };

      if (currentUser?.uid) {
        await addDoc(collection(db, 'users', currentUser.uid, colName), payload);
      }

      setSubmitted(true);
    } catch (err: any) {
      setErrorMsg(
        err?.message || 'Unable to submit right now. Please try again shortly.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 font-['Montserrat',sans-serif]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
    >
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
          <div className="space-y-1">
            <h2
              id="info-modal-title"
              className="text-lg font-extrabold text-zinc-900 dark:text-white"
            >
              {copy.title}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{copy.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {submitted ? (
          <div className="py-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 size={26} />
            </div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">
              Submission Recorded
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 max-w-sm mx-auto leading-relaxed">
              Your {copy.title.toLowerCase()} has been saved{currentUser?.uid ? ' to your account records' : ''}. Thank you for helping keep DMM Network Philippines safe and reliable.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-2 px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {categories && categories.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs sm:text-sm font-medium text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                >
                  {categories.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary (optional)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs sm:text-sm font-medium text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Details <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder={copy.messagePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs sm:text-sm font-medium text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    <span>{copy.submitLabel}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
