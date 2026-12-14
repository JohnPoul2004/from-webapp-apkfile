import React, { useEffect } from 'react';
import {
  X,
  User,
  Mail,
  AtSign,
  CheckCircle2,
  AlertCircle,
  Gauge,
  Pencil,
  UserCog,
  ShieldCheck,
  MapPin
} from 'lucide-react';
import { UserProfile, QuotaTierName } from '../../types';

interface AccountProfileModalProps {
  isOpen: boolean;
  mode: 'my-profile' | 'account-info';
  onClose: () => void;
  fullName: string;
  username?: string;
  email: string;
  emailVerified?: boolean;
  uid?: string;
  photoURL?: string;
  activeTier: QuotaTierName;
  quotaUsed: number;
  quotaLimit: number;
  quotaNextResetAt?: string | null;
  quotaLastResetAt?: string | null;
  profile?: UserProfile | null;
  onEditProfile: () => void;
  onManageAccount: () => void;
  onOpenQuota: () => void;
  onOpenPrivacySecurity: () => void;
}

export const AccountProfileModal: React.FC<AccountProfileModalProps> = ({
  isOpen,
  mode,
  onClose,
  fullName,
  username,
  email,
  emailVerified,
  uid,
  photoURL,
  activeTier,
  quotaUsed,
  quotaLimit,
  quotaNextResetAt,
  quotaLastResetAt,
  profile,
  onEditProfile,
  onManageAccount,
  onOpenQuota,
  onOpenPrivacySecurity
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const initials = (fullName || email || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'U';

  const quotaPct = Math.min(100, Math.round((quotaUsed / Math.max(1, quotaLimit)) * 100));

  const formattedNextReset = quotaNextResetAt
    ? (() => {
        const d = new Date(quotaNextResetAt);
        return isNaN(d.getTime())
          ? null
          : d.toLocaleDateString('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric' });
      })()
    : null;

  const formattedLastReset = quotaLastResetAt
    ? (() => {
        const d = new Date(quotaLastResetAt);
        return isNaN(d.getTime())
          ? null
          : d.toLocaleDateString('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric' });
      })()
    : null;

  const billingLocation = [
    profile?.billingAddress?.city,
    profile?.billingAddress?.state,
    profile?.billingAddress?.country
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'my-profile' ? 'My Profile' : 'Account Information'}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] text-slate-900 dark:text-[#F8FAFC] shadow-2xl overflow-hidden theme-chrome-transition"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-slate-50 dark:bg-[#1E293B]/60 border-b border-slate-200 dark:border-[#1E293B] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <User size={17} className="text-[#2563EB] dark:text-[#60A5FA]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
              {mode === 'my-profile' ? 'My Profile' : 'Account Information'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Identity Banner */}
          <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-slate-50 dark:bg-[#1E293B]/70 border border-slate-200 dark:border-[#334155]">
            {photoURL ? (
              <img
                src={photoURL}
                alt={fullName}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border border-slate-200 dark:border-[#334155] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#2563EB] text-white font-bold text-base flex items-center justify-center shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-base font-bold text-slate-900 dark:text-[#F8FAFC] truncate">{fullName}</p>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8] truncate">{email}</p>
              <div className="flex items-center gap-2 mt-1.5 text-[11px]">
                {username && (
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-[#94A3B8]">
                    <AtSign size={11} className="text-[#2563EB] dark:text-[#60A5FA]" />
                    {username}
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    emailVerified
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {emailVerified ? <CheckCircle2 size={11} /> : <AlertCircle size={11} />}
                  {emailVerified ? 'Verified' : 'Unverified'}
                </span>
              </div>
            </div>
          </div>

          {/* Structured Account Details */}
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-[#1E293B]">
              <span className="text-slate-500 dark:text-[#94A3B8] flex items-center gap-2">
                <Mail size={13} />
                <span>Email Address</span>
              </span>
              <span className="font-medium text-slate-900 dark:text-[#F8FAFC] truncate max-w-[210px]">{email}</span>
            </div>

            {mode === 'account-info' && uid && (
              <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-[#1E293B]">
                <span className="text-slate-500 dark:text-[#94A3B8]">Account ID</span>
                <span className="font-mono text-[11px] text-slate-900 dark:text-[#F8FAFC] truncate max-w-[200px]">
                  {uid}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-[#1E293B]">
              <span className="text-slate-500 dark:text-[#94A3B8] flex items-center gap-2">
                <Gauge size={13} />
                <span>Quota Plan</span>
              </span>
              <span className="font-semibold text-slate-900 dark:text-[#F8FAFC] tabular-nums">
                {activeTier} ({quotaUsed}/{quotaLimit} · {quotaPct}%)
              </span>
            </div>

            {(formattedNextReset || formattedLastReset) && (
              <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-[#1E293B]">
                <span className="text-slate-500 dark:text-[#94A3B8]">Billing Cycle Reset</span>
                <span className="font-medium text-slate-900 dark:text-[#F8FAFC] tabular-nums text-right">
                  {formattedNextReset ? `Next: ${formattedNextReset}` : ''}
                  {formattedNextReset && formattedLastReset ? ' · ' : ''}
                  {formattedLastReset ? `Last: ${formattedLastReset}` : ''}
                </span>
              </div>
            )}

            {billingLocation && (
              <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-[#1E293B]">
                <span className="text-slate-500 dark:text-[#94A3B8] flex items-center gap-2">
                  <MapPin size={13} />
                  <span>Location</span>
                </span>
                <span className="font-medium text-slate-900 dark:text-[#F8FAFC] truncate max-w-[210px]">
                  {billingLocation}
                </span>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditProfile();
              }}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Pencil size={13} />
              <span>Edit Profile</span>
            </button>
            {mode === 'my-profile' ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onManageAccount();
                }}
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 dark:bg-[#1E293B] dark:hover:bg-[#334155] dark:border-[#334155] dark:text-[#F8FAFC] text-xs font-semibold transition-colors cursor-pointer"
              >
                <UserCog size={13} />
                <span>Manage Account</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPrivacySecurity();
                }}
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 dark:bg-[#1E293B] dark:hover:bg-[#334155] dark:border-[#334155] dark:text-[#F8FAFC] text-xs font-semibold transition-colors cursor-pointer"
              >
                <ShieldCheck size={13} />
                <span>Privacy &amp; Security</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenQuota();
            }}
            className="w-full py-2 rounded-xl text-[11px] font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors cursor-pointer"
          >
            View Detailed Quota Usage
          </button>
        </div>
      </div>
    </div>
  );
};
