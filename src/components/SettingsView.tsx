import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  User,
  Camera,
  History,
  Clock,
  Lock,
  Mail,
  Key,
  Send,
  CheckCircle,
  AlertCircle,
  Check,
  MapPin,
  CreditCard,
  Palette,
  Sun,
  Moon,
  Monitor,
  Languages,
  Tag,
  UserX,
  Trash2,
  Loader2,
  ShieldCheck,
  Bell,
  Database,
  Sliders,
  ChevronRight,
  AlertTriangle,
  Sparkles,
  Save,
  RefreshCw,
  Search,
  CheckCircle2,
  X,
  Volume2,
  Eye,
  EyeOff,
  RotateCcw
} from 'lucide-react';
import { ThemeMode } from '../utils/theme';
import { AppLanguage, UserProfile } from '../types';
import { ProfilePictureHistoryItem } from './ProfilePictureHistoryModal';
import { ExportDataSection } from './ExportDataSection';
import { CollaborationEmailsSection } from './CollaborationEmailsSection';
import { readFileAsOptimizedDataUrl } from '../utils/imageHelper';

export interface SettingsViewProps {
  currentUser: any;
  currentUserProfile: UserProfile | null;
  // Profile
  settingsDisplayName: string;
  setSettingsDisplayName: (name: string) => void;
  settingsUsername: string;
  setSettingsUsername: (username: string) => void;
  settingsPhotoURL: string;
  setSettingsPhotoURL: (url: string) => void;
  settingsLanguage: AppLanguage;
  setSettingsLanguage: (lang: AppLanguage) => void;
  // Billing
  settingsBillingStreet: string;
  setSettingsBillingStreet: (val: string) => void;
  settingsBillingCity: string;
  setSettingsBillingCity: (val: string) => void;
  settingsBillingState: string;
  setSettingsBillingState: (val: string) => void;
  settingsBillingPostalCode: string;
  setSettingsBillingPostalCode: (val: string) => void;
  settingsBillingCountry: string;
  setSettingsBillingCountry: (val: string) => void;
  // Payment
  settingsCardholderName: string;
  setSettingsCardholderName: (val: string) => void;
  settingsCardNumber: string;
  handleSettingsCardNumberInput: (e: React.ChangeEvent<HTMLInputElement>) => void;
  settingsExpiry: string;
  handleSettingsExpiryInput: (e: React.ChangeEvent<HTMLInputElement>) => void;
  settingsCvv: string;
  handleSettingsCvvInput: (e: React.ChangeEvent<HTMLInputElement>) => void;
  paymentTouched: { cardNumber: boolean; expiry: boolean; cvv: boolean };
  setPaymentTouched: React.Dispatch<React.SetStateAction<{ cardNumber: boolean; expiry: boolean; cvv: boolean }>>;
  paymentValidation: {
    brand: 'visa' | 'mastercard' | 'amex' | 'discover' | 'jcb' | 'unknown';
    cardError: string | null;
    cardValid: boolean;
    expiryError: string | null;
    expiryValid: boolean;
    cvvError: string | null;
    cvvValid: boolean;
    hasAnyError: boolean;
  };
  isSavingSettings: boolean;
  handleSaveSettings: (e: React.FormEvent) => Promise<void>;
  // Appearance
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  isDarkMode: boolean;
  // Photo lock policy
  isPhotoLocked: boolean;
  lastPhotoUpdateMs: number;
  nextAllowedPhotoDateFormatted: string;
  daysUntilNextPhotoEdit: number;
  handleSimulateYearPassed: () => void;
  photoHistory: ProfilePictureHistoryItem[];
  setShowPhotoHistoryModal: (show: boolean) => void;
  addToPhotoHistory: (url: string) => void;
  // Name lock policy
  isProfileNameLocked: boolean;
  lastProfileNameUpdateMs: number;
  nextAllowedProfileNameDateFormatted: string;
  daysUntilNextProfileNameEdit: number;
  handleSimulate100DaysPassed: () => void;
  // Tags
  setShowTagManagerModal: (show: boolean) => void;
  // Security
  newEmailInput: string;
  setNewEmailInput: (email: string) => void;
  emailCurrentPassword: string;
  setEmailCurrentPassword: (pw: string) => void;
  emailLoading: boolean;
  emailMsg: { type: 'success' | 'error'; text: string } | null;
  handleChangeEmail: (e: React.FormEvent) => Promise<void>;
  handleSendCurrentEmailVerification: () => Promise<void>;
  currentEmailVerificationSending: boolean;
  passwordCurrentPassword: string;
  setPasswordCurrentPassword: (pw: string) => void;
  newPasswordInput: string;
  setNewPasswordInput: (pw: string) => void;
  confirmPasswordInput: string;
  setConfirmPasswordInput: (pw: string) => void;
  passwordLoading: boolean;
  passwordMsg: { type: 'success' | 'error'; text: string } | null;
  handleChangePassword: (e: React.FormEvent) => Promise<void>;
  handleSendResetEmail: () => Promise<void>;
  resetEmailSending: boolean;
  // Deactivate / Delete
  showDeactivateSection: boolean;
  setShowDeactivateSection: (show: boolean) => void;
  deactivateReasonInput: string;
  setDeactivateReasonInput: (val: string) => void;
  deactivatePassword: string;
  setDeactivatePassword: (val: string) => void;
  deactivateLoading: boolean;
  deactivateMsg: { type: 'success' | 'error'; text: string } | null;
  setDeactivateMsg: (msg: { type: 'success' | 'error'; text: string } | null) => void;
  handleDeactivateAccount: (e: React.FormEvent) => Promise<void>;
  showDeactivateConfirm: boolean;
  setShowDeactivateConfirm: (show: boolean) => void;
  deletionReason: string;
  setDeletionReason: (val: string) => void;
  handleDeleteAccount: (e: React.FormEvent) => Promise<void>;
  setActionNotice: (msg: string) => void;
}

type SettingCategoryKey =
  | 'all'
  | 'profile'
  | 'billing'
  | 'payment'
  | 'appearance'
  | 'notifications'
  | 'collabEmails'
  | 'data'
  | 'security'
  | 'danger';

interface SettingCategoryMeta {
  key: SettingCategoryKey;
  label: string;
  description: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badge?: string;
}

const SETTING_CATEGORIES: SettingCategoryMeta[] = [
  {
    key: 'all',
    label: 'All Settings',
    description: 'Complete overview of all configurable preferences',
    icon: Sliders
  },
  {
    key: 'profile',
    label: 'Profile & Identity',
    description: 'Avatar, display name, handle, and trust policy',
    icon: User
  },
  {
    key: 'billing',
    label: 'Billing & Address',
    description: 'Shipping address, invoicing, and tax details',
    icon: MapPin
  },
  {
    key: 'payment',
    label: 'Payment Methods',
    description: 'Credit cards, digital wallets, and verification',
    icon: CreditCard
  },
  {
    key: 'appearance',
    label: 'Appearance & Language',
    description: 'Light, dark, system themes, and display locale',
    icon: Palette
  },
  {
    key: 'notifications',
    label: 'Notifications & Alerts',
    description: 'Email digests, instant alerts, and preferences',
    icon: Bell
  },
  {
    key: 'collabEmails',
    label: 'Collaboration Emails',
    description: 'Team invites, shared access, and secondary emails',
    icon: Mail,
    badge: 'New'
  },
  {
    key: 'data',
    label: 'Data & Taxonomy',
    description: 'GDPR export, data backup, and custom tags',
    icon: Database
  },
  {
    key: 'security',
    label: 'Security & Credentials',
    description: 'Password update, email change, and 2FA info',
    icon: ShieldCheck
  },
  {
    key: 'danger',
    label: 'Account Status & Deletion',
    description: 'Temporary deactivation or 100-day deletion',
    icon: AlertTriangle,
    badge: 'Danger'
  }
];

export const SettingsView: React.FC<SettingsViewProps> = (props) => {
  const [activeCategory, setActiveCategory] = useState<SettingCategoryKey>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Notification Preferences State (Functional interactive toggles saved in localStorage)
  const [notifications, setNotifications] = useState<{
    emailAlerts: boolean;
    weeklyDigest: boolean;
    activityAlerts: boolean;
    soundEffects: boolean;
  }>(() => {
    try {
      const uid = props.currentUser?.uid || 'guest';
      const stored = localStorage.getItem(`dmm_notifications_prefs_${uid}`);
      if (stored) return JSON.parse(stored);
    } catch (_) {}
    return {
      emailAlerts: true,
      weeklyDigest: false,
      activityAlerts: true,
      soundEffects: true
    };
  });

  const handleToggleNotification = (key: keyof typeof notifications) => {
    setNotifications((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        const uid = props.currentUser?.uid || 'guest';
        localStorage.setItem(`dmm_notifications_prefs_${uid}`, JSON.stringify(next));
      } catch (_) {}
      props.setActionNotice(`Notification preference updated.`);
      return next;
    });
  };

  const [showDeactivatePw, setShowDeactivatePw] = useState(false);
  const [showDeletePw, setShowDeletePw] = useState(false);

  const openDeactivateDialog = () => {
    props.setShowDeactivateConfirm(false);
    props.setDeactivatePassword('');
    props.setDeactivateMsg(null);
    setShowDeactivatePw(false);
    props.setShowDeactivateSection(true);
  };

  const closeDeactivateDialog = () => {
    if (props.deactivateLoading) return;
    props.setShowDeactivateSection(false);
    props.setDeactivatePassword('');
    props.setDeactivateReasonInput('');
    props.setDeactivateMsg(null);
    setShowDeactivatePw(false);
  };

  const openDeleteDialog = () => {
    props.setShowDeactivateSection(false);
    props.setDeactivatePassword('');
    props.setDeactivateMsg(null);
    setShowDeletePw(false);
    props.setShowDeactivateConfirm(true);
  };

  const closeDeleteDialog = () => {
    if (props.deactivateLoading) return;
    props.setShowDeactivateConfirm(false);
    props.setDeactivatePassword('');
    props.setDeletionReason('');
    props.setDeactivateMsg(null);
    setShowDeletePw(false);
  };

  const isDeactivateReady =
    Boolean(props.deactivateReasonInput.trim()) &&
    Boolean(props.deactivatePassword.trim()) &&
    !props.deactivateLoading;

  const isDeleteReady =
    Boolean(props.deletionReason.trim()) &&
    Boolean(props.deactivatePassword.trim()) &&
    !props.deactivateLoading;

  const handleDeleteFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDeleteReady) {
      if (!props.deletionReason.trim()) {
        props.setDeactivateMsg({ type: 'error', text: 'Please provide a reason for deleting your account.' });
      } else if (!props.deactivatePassword.trim()) {
        props.setDeactivateMsg({ type: 'error', text: 'Please enter your current password to verify your identity.' });
      }
      return;
    }
    props.handleDeleteAccount(e);
  };

  useEffect(() => {
    if (!props.showDeactivateSection && !props.showDeactivateConfirm) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !props.deactivateLoading) {
        if (props.showDeactivateSection) {
          closeDeactivateDialog();
        } else if (props.showDeactivateConfirm) {
          closeDeleteDialog();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [props.showDeactivateSection, props.showDeactivateConfirm, props.deactivateLoading]);

  const isVisible = (key: SettingCategoryKey) => {
    if (activeCategory === 'all') {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const meta = SETTING_CATEGORIES.find((c) => c.key === key);
      const extraKeywords =
        key === 'danger' ? 'deactivate delete permanent recovery lifecycle reactivate' : '';
      return (
        meta?.label.toLowerCase().includes(q) ||
        meta?.description.toLowerCase().includes(q) ||
        extraKeywords.includes(q)
      );
    }
    return activeCategory === key;
  };

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 bg-slate-50/60 dark:bg-zinc-950 overflow-y-auto animate-in fade-in duration-150">
      <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#1E293B] pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] mb-1">
              <span>Account Management</span>
              <span aria-hidden="true">/</span>
              <span>Preferences</span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              Settings & Preferences
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-2xl leading-relaxed">
              Manage your personal identity, payment methods, regional preferences, and security credentials.
            </p>
          </div>

          {/* Quick Search Settings Filter */}
          <div className="relative w-full md:w-64 shrink-0">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search settings..."
              className="w-full pl-9 pr-8 py-2 text-xs bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB] shadow-2xs"
            />
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] p-0.5 cursor-pointer"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Category Navigation Bar (Horizontal on mobile/tablet, Pill List on desktop) */}
        <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-1.5 shadow-2xs">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 touch-pan-x scroll-smooth">
            {SETTING_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.key);
                    setSearchQuery('');
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap transition-all cursor-pointer min-h-[38px] ${
                    isActive
                      ? 'bg-[#2563EB] text-white shadow-xs font-bold'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E293B]'
                  }`}
                >
                  <Icon size={14} className={isActive ? 'text-white' : 'text-[#64748B] dark:text-[#94A3B8]'} />
                  <span>{cat.label}</span>
                  {cat.badge && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      isActive ? 'bg-white/20 text-white' : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400'
                    }`}>
                      {cat.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="space-y-6">

          {/* ============================================================== */}
          {/* SECTION 1: PROFILE & IDENTITY SETTINGS */}
          {/* ============================================================== */}
          {isVisible('profile') && (
            <form
              id="settings-edit-profile-section"
              onSubmit={props.handleSaveSettings}
              className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 sm:p-7 shadow-xs space-y-6 scroll-mt-6"
            >
              {/* Category Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-[#1E293B] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center font-bold shrink-0">
                    <User size={20} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Profile & Identity
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Personalize your public profile representation and account identifier
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={props.isSavingSettings}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs active:scale-98 transition-all shrink-0 min-h-[38px]"
                >
                  {props.isSavingSettings ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save size={14} />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>

              {/* 1-Year Profile Picture Policy Banner */}
              <div
                className={`p-4 rounded-2xl border text-xs space-y-2 transition-all ${
                  props.isPhotoLocked
                    ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/40 text-amber-900 dark:text-amber-200'
                    : 'bg-blue-50/60 dark:bg-blue-950/20 border-blue-100 dark:border-blue-900/30 text-[#1E3A8A] dark:text-blue-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold">
                    <Clock
                      size={16}
                      className={props.isPhotoLocked ? 'text-amber-600 dark:text-amber-400' : 'text-[#2563EB] dark:text-[#60A5FA]'}
                    />
                    <span>1-Year Profile Picture Edit Policy</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        props.isPhotoLocked
                          ? 'bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-100'
                          : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                      }`}
                    >
                      {props.isPhotoLocked ? `Locked (${props.daysUntilNextPhotoEdit}d remaining)` : 'Editable Now'}
                    </span>
                  </div>

                  {props.isPhotoLocked && (
                    <button
                      type="button"
                      onClick={props.handleSimulateYearPassed}
                      className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors shadow-2xs"
                    >
                      Bypass 1-Year Lock (Dev Mode)
                    </button>
                  )}
                </div>

                <p className="text-[11px] leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                  {props.isPhotoLocked ? (
                    <span>
                      Your profile picture was last updated on <strong>{new Date(props.lastPhotoUpdateMs).toLocaleDateString()}</strong>.
                      Under the community authenticity policy, profile pictures can only be changed once every 365 days.
                      Next allowed update date: <strong>{props.nextAllowedPhotoDateFormatted}</strong> ({props.daysUntilNextPhotoEdit} days remaining).
                    </span>
                  ) : (
                    <span>
                      You can update your profile photo now. Note: Once saved, profile photo edits are locked for 365 days to maintain verified user continuity.
                    </span>
                  )}
                </p>
              </div>

              {/* Profile Picture Uploader */}
              <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-slate-50/70 dark:bg-[#1E293B]/40 border border-slate-200/80 dark:border-[#334155]/60">
                <div className="relative group shrink-0">
                  {props.settingsPhotoURL ? (
                    <img
                      src={props.settingsPhotoURL}
                      alt="Avatar Preview"
                      className="w-20 h-20 rounded-full object-cover border-2 border-white dark:border-zinc-700 shadow-sm"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-[#0F172A] dark:bg-zinc-800 text-white font-black text-2xl flex items-center justify-center shadow-sm">
                      {(props.settingsDisplayName || props.currentUser?.email || 'U').slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <label
                    className={`absolute bottom-0 right-0 p-1.5 rounded-full text-white border border-white dark:border-zinc-800 shadow-sm transition-colors ${
                      props.isPhotoLocked ? 'bg-zinc-500 cursor-not-allowed' : 'bg-[#0F172A] hover:bg-zinc-800 cursor-pointer'
                    }`}
                  >
                    <Camera size={14} />
                    <input
                      type="file"
                      accept="image/*"
                      disabled={props.isPhotoLocked}
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (props.isPhotoLocked) {
                          alert(
                            `Profile pictures can only be changed once every 1 year (365 days).\n\nLast updated: ${new Date(
                              props.lastPhotoUpdateMs
                            ).toLocaleDateString()}\nNext allowed edit date: ${props.nextAllowedPhotoDateFormatted} (${
                              props.daysUntilNextPhotoEdit
                            } days remaining).`
                          );
                          return;
                        }
                        try {
                          const optimized = await readFileAsOptimizedDataUrl(file, 400, 400, 0.7);
                          props.setSettingsPhotoURL(optimized);
                          props.addToPhotoHistory(optimized);
                        } catch (err: any) {
                          alert(err.message || 'Failed to process image');
                        }
                      }}
                    />
                  </label>
                </div>

                <div className="text-center sm:text-left space-y-1.5 flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Profile Picture Avatar
                  </h4>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    Upload a portrait photo or custom illustration to represent your identity across channels.
                  </p>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <label
                      className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all shadow-2xs flex items-center gap-1.5 min-h-[32px] ${
                        props.isPhotoLocked
                          ? 'border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 cursor-not-allowed'
                          : 'border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-[#334155] dark:text-[#E2E8F0] cursor-pointer'
                      }`}
                    >
                      <Camera size={13} className="text-[#64748B] dark:text-[#94A3B8]" />
                      <span>{props.isPhotoLocked ? 'Upload Locked' : 'Choose Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={props.isPhotoLocked}
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (props.isPhotoLocked) return;
                          try {
                            const optimized = await readFileAsOptimizedDataUrl(file, 400, 400, 0.7);
                            props.setSettingsPhotoURL(optimized);
                            props.addToPhotoHistory(optimized);
                          } catch (err: any) {
                            alert(err.message || 'Failed to process image');
                          }
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => props.setShowPhotoHistoryModal(true)}
                      className="px-3 py-1.5 rounded-xl border border-blue-200 dark:border-blue-900/50 bg-blue-50 dark:bg-blue-950/30 hover:bg-blue-100 dark:hover:bg-blue-950/60 text-[#2563EB] dark:text-[#60A5FA] text-[11px] font-bold cursor-pointer transition-colors shadow-2xs flex items-center gap-1.5 min-h-[32px]"
                    >
                      <History size={13} />
                      <span>Avatar History</span>
                      {props.photoHistory.length > 0 && (
                        <span className="px-1.5 py-0.2 bg-blue-200 dark:bg-blue-800 text-blue-900 dark:text-blue-100 rounded-full text-[10px] font-extrabold">
                          {props.photoHistory.length}
                        </span>
                      )}
                    </button>

                    {props.settingsPhotoURL && (
                      <button
                        type="button"
                        disabled={props.isPhotoLocked}
                        onClick={() => {
                          if (props.isPhotoLocked) return;
                          props.setSettingsPhotoURL('');
                        }}
                        className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-colors min-h-[32px] ${
                          props.isPhotoLocked
                            ? 'border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed'
                            : 'border-rose-200 dark:border-rose-900/40 bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-100 dark:hover:bg-rose-950/40 text-rose-700 dark:text-rose-400 cursor-pointer'
                        }`}
                      >
                        {props.isPhotoLocked ? 'Remove (Locked)' : 'Remove Picture'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* 100-Day Name Policy Banner */}
              <div
                className={`p-4 rounded-2xl border text-xs space-y-2 transition-all ${
                  props.isProfileNameLocked
                    ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/40 text-amber-900 dark:text-amber-200'
                    : 'bg-blue-50/60 dark:bg-blue-950/20 border-blue-100 dark:border-blue-900/30 text-[#1E3A8A] dark:text-blue-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold">
                    <Clock
                      size={16}
                      className={props.isProfileNameLocked ? 'text-amber-600 dark:text-amber-400' : 'text-[#2563EB] dark:text-[#60A5FA]'}
                    />
                    <span>100-Day Name & Username Edit Policy</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        props.isProfileNameLocked
                          ? 'bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-100'
                          : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                      }`}
                    >
                      {props.isProfileNameLocked ? `Locked (${props.daysUntilNextProfileNameEdit}d remaining)` : 'Editable Now'}
                    </span>
                  </div>

                  {props.isProfileNameLocked && (
                    <button
                      type="button"
                      onClick={props.handleSimulate100DaysPassed}
                      className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors shadow-2xs"
                    >
                      Bypass 100-Day Lock (Dev Mode)
                    </button>
                  )}
                </div>

                <p className="text-[11px] leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                  {props.isProfileNameLocked ? (
                    <span>
                      Your Full Name and Username were last updated on <strong>{new Date(props.lastProfileNameUpdateMs).toLocaleDateString()}</strong>.
                      Next allowed modification date: <strong>{props.nextAllowedProfileNameDateFormatted}</strong> ({props.daysUntilNextProfileNameEdit} days remaining).
                    </span>
                  ) : (
                    <span>
                      You can edit your Display Name and Username now. Once submitted, changes are locked for 100 days to prevent impersonation.
                    </span>
                  )}
                </p>
              </div>

              {/* Name, Username, and Email Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0]">
                      Display Name / Full Name
                    </label>
                    {props.isProfileNameLocked && (
                      <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                        🔒 Locked
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    disabled={props.isProfileNameLocked}
                    value={props.settingsDisplayName}
                    onChange={(e) => props.setSettingsDisplayName(e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl border transition-all font-medium ${
                      props.isProfileNameLocked
                        ? 'bg-slate-100 dark:bg-zinc-800/80 border-slate-200 dark:border-zinc-800 text-zinc-500 cursor-not-allowed'
                        : 'bg-slate-50 dark:bg-[#1E293B] border-slate-200 dark:border-[#334155] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white dark:focus:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC]'
                    }`}
                    placeholder="Your full name"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0]">
                      Username / Handle
                    </label>
                    {props.isProfileNameLocked && (
                      <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                        🔒 Locked
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8] text-xs font-bold">@</span>
                    <input
                      type="text"
                      disabled={props.isProfileNameLocked}
                      value={props.settingsUsername}
                      onChange={(e) =>
                        props.setSettingsUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))
                      }
                      className={`w-full pl-7 pr-3.5 py-2.5 text-xs rounded-xl border transition-all font-medium ${
                        props.isProfileNameLocked
                          ? 'bg-slate-100 dark:bg-zinc-800/80 border-slate-200 dark:border-zinc-800 text-zinc-500 cursor-not-allowed'
                          : 'bg-slate-50 dark:bg-[#1E293B] border-slate-200 dark:border-[#334155] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white dark:focus:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC]'
                      }`}
                      placeholder="username"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0]">
                      Current Account Email (Primary)
                    </label>
                    {props.currentUser?.email && (
                      props.currentUser.emailVerified ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                          Unverified
                        </span>
                      )
                    )}
                  </div>
                  <input
                    type="email"
                    disabled
                    defaultValue={props.currentUser?.email || ''}
                    className="w-full px-3.5 py-2.5 text-xs bg-slate-100 dark:bg-[#1E293B]/70 border border-slate-200 dark:border-[#334155] rounded-xl text-[#64748B] dark:text-[#94A3B8] cursor-not-allowed"
                  />
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1">
                    To modify your login email address, use the <strong>Security & Credentials</strong> section below.
                  </p>
                </div>
              </div>
            </form>
          )}

          {/* ============================================================== */}
          {/* SECTION 2: BILLING & SHIPPING ADDRESS */}
          {/* ============================================================== */}
          {isVisible('billing') && (
            <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 sm:p-7 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1E293B] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center font-bold shrink-0">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Billing & Shipping Address
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Default delivery and billing destination for marketplace orders, subscriptions, and receipts
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1">
                    Street Address / House Number
                  </label>
                  <input
                    type="text"
                    value={props.settingsBillingStreet}
                    onChange={(e) => props.setSettingsBillingStreet(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white dark:focus:bg-[#0F172A] transition-all text-[#0F172A] dark:text-[#F8FAFC] font-medium"
                    placeholder="123 Orchard Road, Unit 4B"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      value={props.settingsBillingCity}
                      onChange={(e) => props.setSettingsBillingCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white dark:focus:bg-[#0F172A] transition-all text-[#0F172A] dark:text-[#F8FAFC] font-medium"
                      placeholder="City / Municipality"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1">
                      State / Province
                    </label>
                    <input
                      type="text"
                      value={props.settingsBillingState}
                      onChange={(e) => props.setSettingsBillingState(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white dark:focus:bg-[#0F172A] transition-all text-[#0F172A] dark:text-[#F8FAFC] font-medium"
                      placeholder="State / Region"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1">
                      Postal Code / ZIP
                    </label>
                    <input
                      type="text"
                      value={props.settingsBillingPostalCode}
                      onChange={(e) => props.setSettingsBillingPostalCode(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white dark:focus:bg-[#0F172A] transition-all text-[#0F172A] dark:text-[#F8FAFC] font-medium"
                      placeholder="10001"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1">
                    Country / Region
                  </label>
                  <input
                    type="text"
                    value={props.settingsBillingCountry}
                    onChange={(e) => props.setSettingsBillingCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white dark:focus:bg-[#0F172A] transition-all text-[#0F172A] dark:text-[#F8FAFC] font-medium"
                    placeholder="Philippines, United States, Japan, etc."
                  />
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* SECTION 3: PAYMENT METHODS */}
          {/* ============================================================== */}
          {isVisible('payment') && (
            <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 sm:p-7 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1E293B] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center font-bold shrink-0">
                    <CreditCard size={20} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Payment Methods & Card Credentials
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Stored credit and debit cards for subscription renewal and checkout
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1">
                    Cardholder Full Name
                  </label>
                  <input
                    type="text"
                    value={props.settingsCardholderName}
                    onChange={(e) => props.setSettingsCardholderName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white dark:focus:bg-[#0F172A] transition-all text-[#0F172A] dark:text-[#F8FAFC] font-medium"
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0]">
                      Card Number
                    </label>
                    <div className="flex items-center gap-1">
                      <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded border transition-colors ${props.paymentValidation.brand === 'visa' ? 'bg-blue-600 text-white border-blue-600 shadow-2xs' : 'bg-slate-100 dark:bg-[#1E293B] text-[#94A3B8] border-slate-200 dark:border-[#334155]'}`}>Visa</span>
                      <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded border transition-colors ${props.paymentValidation.brand === 'mastercard' ? 'bg-amber-600 text-white border-amber-600 shadow-2xs' : 'bg-slate-100 dark:bg-[#1E293B] text-[#94A3B8] border-slate-200 dark:border-[#334155]'}`}>MC</span>
                      <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded border transition-colors ${props.paymentValidation.brand === 'amex' ? 'bg-cyan-600 text-white border-cyan-600 shadow-2xs' : 'bg-slate-100 dark:bg-[#1E293B] text-[#94A3B8] border-slate-200 dark:border-[#334155]'}`}>Amex</span>
                      <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded border transition-colors ${props.paymentValidation.brand === 'discover' ? 'bg-orange-600 text-white border-orange-600 shadow-2xs' : 'bg-slate-100 dark:bg-[#1E293B] text-[#94A3B8] border-slate-200 dark:border-[#334155]'}`}>Disc</span>
                      <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded border transition-colors ${props.paymentValidation.brand === 'jcb' ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs' : 'bg-slate-100 dark:bg-[#1E293B] text-[#94A3B8] border-slate-200 dark:border-[#334155]'}`}>JCB</span>
                    </div>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      value={props.settingsCardNumber}
                      onChange={props.handleSettingsCardNumberInput}
                      onBlur={() => props.setPaymentTouched((prev) => ({ ...prev, cardNumber: true }))}
                      placeholder="4111 2222 3333 4444"
                      maxLength={19}
                      className={`w-full pl-9 pr-9 py-2.5 text-xs font-mono tracking-wider bg-slate-50 dark:bg-[#1E293B] border rounded-xl focus:outline-none focus:ring-2 focus:bg-white dark:focus:bg-[#0F172A] transition-all text-[#0F172A] dark:text-[#F8FAFC] font-medium ${
                        props.paymentTouched.cardNumber && props.paymentValidation.cardError
                          ? 'border-rose-400 dark:border-rose-500/70 focus:ring-rose-500'
                          : props.paymentTouched.cardNumber && props.paymentValidation.cardValid
                          ? 'border-emerald-500 dark:border-emerald-500/70 focus:ring-emerald-500'
                          : 'border-slate-200 dark:border-[#334155] focus:ring-[#2563EB]'
                      }`}
                    />
                    <CreditCard size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                    {props.paymentTouched.cardNumber && props.settingsCardNumber.length > 0 && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                        {props.paymentValidation.cardValid ? (
                          <CheckCircle size={15} className="text-emerald-500" />
                        ) : props.paymentValidation.cardError ? (
                          <AlertCircle size={15} className="text-rose-500" />
                        ) : null}
                      </div>
                    )}
                  </div>
                  {props.paymentTouched.cardNumber && props.paymentValidation.cardError && (
                    <p className="text-[11px] text-rose-500 dark:text-rose-400 font-medium mt-1 flex items-center gap-1">
                      <AlertCircle size={12} />
                      <span>{props.paymentValidation.cardError}</span>
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1">
                      Expiration Date
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={props.settingsExpiry}
                        onChange={props.handleSettingsExpiryInput}
                        onBlur={() => props.setPaymentTouched((prev) => ({ ...prev, expiry: true }))}
                        placeholder="MM/YY"
                        maxLength={5}
                        className={`w-full px-3 pr-8 py-2.5 text-xs font-mono text-center bg-slate-50 dark:bg-[#1E293B] border rounded-xl focus:outline-none focus:ring-2 focus:bg-white dark:focus:bg-[#0F172A] transition-all text-[#0F172A] dark:text-[#F8FAFC] font-medium ${
                          props.paymentTouched.expiry && props.paymentValidation.expiryError
                            ? 'border-rose-400 dark:border-rose-500/70 focus:ring-rose-500'
                            : props.paymentTouched.expiry && props.paymentValidation.expiryValid
                            ? 'border-emerald-500 dark:border-emerald-500/70 focus:ring-emerald-500'
                            : 'border-slate-200 dark:border-[#334155] focus:ring-[#2563EB]'
                        }`}
                      />
                      {props.paymentTouched.expiry && props.settingsExpiry.length > 0 && (
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                          {props.paymentValidation.expiryValid ? (
                            <CheckCircle size={14} className="text-emerald-500" />
                          ) : props.paymentValidation.expiryError ? (
                            <AlertCircle size={14} className="text-rose-500" />
                          ) : null}
                        </div>
                      )}
                    </div>
                    {props.paymentTouched.expiry && props.paymentValidation.expiryError && (
                      <p className="text-[10px] text-rose-500 dark:text-rose-400 font-medium mt-1 flex items-center gap-1">
                        <AlertCircle size={11} />
                        <span>{props.paymentValidation.expiryError}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1">
                      CVV / Security Code
                    </label>
                    <div className="relative">
                      <input
                        type="password"
                        value={props.settingsCvv}
                        onChange={props.handleSettingsCvvInput}
                        onBlur={() => props.setPaymentTouched((prev) => ({ ...prev, cvv: true }))}
                        placeholder={props.paymentValidation.brand === 'amex' ? '1234' : '123'}
                        maxLength={4}
                        className={`w-full pl-3 pr-8 py-2.5 text-xs font-mono text-center bg-slate-50 dark:bg-[#1E293B] border rounded-xl focus:outline-none focus:ring-2 focus:bg-white dark:focus:bg-[#0F172A] transition-all text-[#0F172A] dark:text-[#F8FAFC] font-medium ${
                          props.paymentTouched.cvv && props.paymentValidation.cvvError
                            ? 'border-rose-400 dark:border-rose-500/70 focus:ring-rose-500'
                            : props.paymentTouched.cvv && props.paymentValidation.cvvValid
                            ? 'border-emerald-500 dark:border-emerald-500/70 focus:ring-emerald-500'
                            : 'border-slate-200 dark:border-[#334155] focus:ring-[#2563EB]'
                        }`}
                      />
                      <Lock size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                      {props.paymentTouched.cvv && props.settingsCvv.length > 0 && (
                        <div className="absolute right-7 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                          {props.paymentValidation.cvvValid ? (
                            <CheckCircle size={13} className="text-emerald-500" />
                          ) : props.paymentValidation.cvvError ? (
                            <AlertCircle size={13} className="text-rose-500" />
                          ) : null}
                        </div>
                      )}
                    </div>
                    {props.paymentTouched.cvv && props.paymentValidation.cvvError && (
                      <p className="text-[10px] text-rose-500 dark:text-rose-400 font-medium mt-1 flex items-center gap-1">
                        <AlertCircle size={11} />
                        <span>{props.paymentValidation.cvvError}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* SECTION 4: APPEARANCE & REGIONAL SETTINGS */}
          {/* ============================================================== */}
          {isVisible('appearance') && (
            <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 sm:p-7 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1E293B] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center font-bold shrink-0">
                    <Palette size={20} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Appearance & Language
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Custom visual themes, surface brightness, and multilingual translation
                    </p>
                  </div>
                </div>
              </div>

              {/* Theme Mode Radios */}
              <div className="space-y-3">
                <div>
                  <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Dashboard Color Scheme
                  </span>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                    Select a persistent visual theme or mirror your operating system preference.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Theme mode selector">
                  {([
                    { id: 'light' as ThemeMode, label: 'Light Mode', desc: 'Crisp bright canvas', icon: Sun },
                    { id: 'dark' as ThemeMode, label: 'Dark Mode', desc: 'Deep high-contrast slate', icon: Moon },
                    { id: 'system' as ThemeMode, label: 'System Default', desc: 'Sync with OS device', icon: Monitor }
                  ]).map(({ id, label, desc, icon: ModeIcon }) => {
                    const isSelected = props.themeMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        id={`settings-theme-${id}`}
                        onClick={() => props.setThemeMode(id)}
                        className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border text-left transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                          isSelected
                            ? 'bg-blue-50/80 dark:bg-blue-950/30 border-[#2563EB] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-white shadow-2xs'
                            : 'bg-slate-50 dark:bg-[#1E293B] border-slate-200 dark:border-[#334155] text-[#334155] dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#334155]/60'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <ModeIcon
                            size={16}
                            className={`shrink-0 mt-0.5 ${
                              isSelected ? 'text-[#2563EB] dark:text-[#60A5FA]' : 'text-[#64748B] dark:text-[#94A3B8]'
                            }`}
                          />
                          <div className="min-w-0">
                            <span className="text-xs font-bold block leading-tight">{label}</span>
                            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] block mt-0.5 leading-snug">
                              {desc}
                            </span>
                          </div>
                        </div>
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-[#2563EB] text-white flex items-center justify-center shrink-0">
                            <Check size={12} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Language Selection Dropdown */}
              <div className="pt-4 border-t border-slate-100 dark:border-[#1E293B]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label htmlFor="settings-language-select" className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                      <Languages size={14} className="text-[#2563EB] dark:text-[#60A5FA]" />
                      <span>Interface Language</span>
                    </label>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      Translates system controls, announcements, and navigation headers
                    </p>
                  </div>
                  <div className="relative min-w-[220px]">
                    <select
                      id="settings-language-select"
                      value={props.settingsLanguage}
                      onChange={(e) => {
                        const newLang = e.target.value as AppLanguage;
                        props.setSettingsLanguage(newLang);
                        try {
                          localStorage.setItem('dmm_app_language', newLang);
                        } catch (_) {}
                        props.setActionNotice(`Language preference updated to ${newLang}.`);
                      }}
                      className="w-full text-xs font-semibold px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB] cursor-pointer transition-all shadow-2xs"
                    >
                      <option value="Default Language">Default Language (Auto Detect)</option>
                      <option value="English">English (United States)</option>
                      <option value="Tagalog">Filipino / Tagalog</option>
                      <option value="Cebuano">Bisaya / Cebuano</option>
                      <option value="Ilocano">Ilokano</option>
                      <option value="Pangasinan">Pangasinan</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* SECTION 5: NOTIFICATIONS & PREFERENCES */}
          {/* ============================================================== */}
          {isVisible('notifications') && (
            <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 sm:p-7 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1E293B] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center font-bold shrink-0">
                    <Bell size={20} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Notifications & Alerts
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Configure dispatch channels, alert frequency, and sound notifications
                    </p>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {/* Email Notifications Toggle */}
                <div className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0 flex-1">
                    <label htmlFor="toggle-email-alerts" className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer block">
                      Email Notifications
                    </label>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      Receive weekly product digests, event reminders, and new comment alerts in your inbox.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    id="toggle-email-alerts"
                    aria-checked={notifications.emailAlerts}
                    onClick={() => handleToggleNotification('emailAlerts')}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                      notifications.emailAlerts ? 'bg-[#2563EB]' : 'bg-slate-200 dark:bg-zinc-700'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        notifications.emailAlerts ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Activity & Comment Alerts Toggle */}
                <div className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0 flex-1">
                    <label htmlFor="toggle-activity-alerts" className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer block">
                      Real-Time Activity & Discussion Alerts
                    </label>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      Get notified when someone votes on your polls, replies to your articles, or reacts to your media.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    id="toggle-activity-alerts"
                    aria-checked={notifications.activityAlerts}
                    onClick={() => handleToggleNotification('activityAlerts')}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                      notifications.activityAlerts ? 'bg-[#2563EB]' : 'bg-slate-200 dark:bg-zinc-700'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        notifications.activityAlerts ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Weekly Performance Digest */}
                <div className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0 flex-1">
                    <label htmlFor="toggle-weekly-digest" className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer block">
                      Weekly Creator Digest
                    </label>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      Summary of view counts, audience engagement, subscriber milestones, and quota usage.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    id="toggle-weekly-digest"
                    aria-checked={notifications.weeklyDigest}
                    onClick={() => handleToggleNotification('weeklyDigest')}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                      notifications.weeklyDigest ? 'bg-[#2563EB]' : 'bg-slate-200 dark:bg-zinc-700'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        notifications.weeklyDigest ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Audio Feedback / Sound Effects */}
                <div className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0 flex-1">
                    <label htmlFor="toggle-sound-effects" className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer block">
                      Interface Sound Effects
                    </label>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      Play subtle audio chime when completing actions, placing orders, or receiving notices.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    id="toggle-sound-effects"
                    aria-checked={notifications.soundEffects}
                    onClick={() => handleToggleNotification('soundEffects')}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                      notifications.soundEffects ? 'bg-[#2563EB]' : 'bg-slate-200 dark:bg-zinc-700'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        notifications.soundEffects ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* SECTION: COLLABORATION EMAILS                                   */}
          {/* ============================================================== */}
          {isVisible('collabEmails') && (
            <CollaborationEmailsSection
              currentUser={props.currentUser}
              setActionNotice={props.setActionNotice}
            />
          )}

          {/* ============================================================== */}
          {/* SECTION 6: DATA PORTABILITY & TAG TAXONOMY */}
          {/* ============================================================== */}
          {isVisible('data') && (
            <div className="space-y-6">
              {/* Integrated Data Portability / Export */}
              <ExportDataSection
                currentUser={props.currentUser}
                onNotice={(msg) => {
                  props.setActionNotice(msg);
                }}
              />

              {/* Tag Management Card */}
              <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 sm:p-7 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-[#1E293B] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center font-bold shrink-0">
                      <Tag size={20} />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        Tag & Taxonomy Management
                      </h2>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        Organize custom tags, campaign labels, and content classifications across all media
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => props.setShowTagManagerModal(true)}
                    className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs flex items-center justify-center gap-1.5 shrink-0 min-h-[38px] active:scale-98"
                  >
                    <Tag size={14} />
                    <span>Open Tag Manager</span>
                  </button>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-[#1E293B]/40 rounded-xl border border-slate-200/80 dark:border-[#334155]/60 text-xs text-[#475569] dark:text-[#94A3B8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      Global Content Tagging
                    </p>
                    <p className="text-[11px] leading-relaxed">
                      Create badges like <span className="font-semibold text-blue-600 dark:text-blue-400">#Featured</span>, <span className="font-semibold text-rose-600 dark:text-rose-400">#Exclusive</span>, or specific event markers to group videos, photos, and news.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* SECTION 7: SECURITY & CREDENTIALS */}
          {/* ============================================================== */}
          {isVisible('security') && (
            <div
              id="settings-privacy-security-section"
              className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 sm:p-7 shadow-xs space-y-6 scroll-mt-6"
            >
              <div className="border-b border-slate-100 dark:border-[#1E293B] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center font-bold shrink-0">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Security & Account Credentials
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Update your account email address and password with cryptographic re-authentication
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Change Email Form */}
                <form
                  onSubmit={props.handleChangeEmail}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-[#334155]/60 bg-slate-50/60 dark:bg-[#1E293B]/30 space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                        <Mail className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
                        <span>Change Email Address</span>
                      </h3>
                      {props.currentUser?.email && (
                        props.currentUser.emailVerified ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                            <CheckCircle className="w-3 h-3 text-emerald-600" /> Verified
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                              <AlertCircle className="w-3 h-3 text-amber-600" /> Unverified
                            </span>
                            <button
                              type="button"
                              onClick={props.handleSendCurrentEmailVerification}
                              disabled={props.currentEmailVerificationSending}
                              className="text-[10px] font-bold text-[#2563EB] hover:underline cursor-pointer disabled:opacity-50"
                            >
                              {props.currentEmailVerificationSending ? 'Sending...' : 'Verify'}
                            </button>
                          </div>
                        )
                      )}
                    </div>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1">
                      Current: <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{props.currentUser?.email || 'N/A'}</span>
                    </p>
                  </div>

                  {props.emailMsg && (
                    <div
                      className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                        props.emailMsg.type === 'success'
                          ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/30'
                          : 'bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/30'
                      }`}
                    >
                      <span>{props.emailMsg.text}</span>
                    </div>
                  )}

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1">
                        New Email Address
                      </label>
                      <input
                        type="email"
                        value={props.newEmailInput}
                        onChange={(e) => props.setNewEmailInput(e.target.value)}
                        placeholder="you@domain.com"
                        className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#0F172A] rounded-xl border border-slate-200 dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1">
                        Current Password (for identity verification)
                      </label>
                      <input
                        type="password"
                        value={props.emailCurrentPassword}
                        onChange={(e) => props.setEmailCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#0F172A] rounded-xl border border-slate-200 dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={props.emailLoading}
                    className="w-full py-2.5 px-4 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer min-h-[38px] active:scale-98"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{props.emailLoading ? 'Verifying & Sending...' : 'Send Verification & Update Email'}</span>
                  </button>
                </form>

                {/* Change Password Form */}
                <form
                  onSubmit={props.handleChangePassword}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-[#334155]/60 bg-slate-50/60 dark:bg-[#1E293B]/30 space-y-4"
                >
                  <div>
                    <h3 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                      <Key className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
                      <span>Change Account Password</span>
                    </h3>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1">
                      Choose a robust password with letters, numbers, and symbols
                    </p>
                  </div>

                  {props.passwordMsg && (
                    <div
                      className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                        props.passwordMsg.type === 'success'
                          ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/30'
                          : 'bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/30'
                      }`}
                    >
                      <span>{props.passwordMsg.text}</span>
                    </div>
                  )}

                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-semibold text-[#334155] dark:text-[#E2E8F0]">
                          Current Password
                        </label>
                        <button
                          type="button"
                          onClick={props.handleSendResetEmail}
                          disabled={props.resetEmailSending}
                          className="text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer disabled:opacity-50"
                        >
                          {props.resetEmailSending ? 'Sending reset link...' : 'Forgot password?'}
                        </button>
                      </div>
                      <input
                        type="password"
                        value={props.passwordCurrentPassword}
                        onChange={(e) => props.setPasswordCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#0F172A] rounded-xl border border-slate-200 dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1">
                        New Password
                      </label>
                      <input
                        type="password"
                        value={props.newPasswordInput}
                        onChange={(e) => props.setNewPasswordInput(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#0F172A] rounded-xl border border-slate-200 dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        value={props.confirmPasswordInput}
                        onChange={(e) => props.setConfirmPasswordInput(e.target.value)}
                        placeholder="Re-enter new password"
                        className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#0F172A] rounded-xl border border-slate-200 dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={props.passwordLoading}
                    className="w-full py-2.5 px-4 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer min-h-[38px] active:scale-98"
                  >
                    <Key className="w-3.5 h-3.5" />
                    <span>{props.passwordLoading ? 'Updating Password...' : 'Update Password'}</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* SECTION 8 & 9: DEACTIVATE ACCOUNT & DELETE ACCOUNT */}
          {/* ============================================================== */}
          {isVisible('danger') && (
            <div className="space-y-6">
              {!props.showDeactivateSection && !props.showDeactivateConfirm && props.deactivateMsg && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`p-3.5 rounded-xl text-xs font-medium flex items-center justify-between gap-3 border ${
                    props.deactivateMsg.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50'
                      : 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-900/50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {props.deactivateMsg.type === 'success' ? (
                      <CheckCircle2 size={16} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <AlertCircle size={16} className="shrink-0 text-rose-600 dark:text-rose-400" />
                    )}
                    <span>{props.deactivateMsg.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => props.setDeactivateMsg(null)}
                    aria-label="Dismiss notification"
                    className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Section 8: Deactivate Account (Temporary & Reversible) */}
              <section
                aria-labelledby="deactivate-account-heading"
                className="bg-white dark:bg-[#0F172A] rounded-2xl border border-amber-200/90 dark:border-amber-900/50 p-5 sm:p-7 shadow-xs space-y-5"
              >
                <div className="flex items-start sm:items-center gap-3.5 border-b border-slate-100 dark:border-[#1E293B] pb-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <UserX size={20} />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="deactivate-account-heading"
                      className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                    >
                      Deactivate Account
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      Temporarily disable your account while preserving all your data and content
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="text-xs sm:text-[13px] text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                    Deactivating your account pauses your presence on the platform without erasing your history. You can restore full access anytime simply by logging back in with your credentials.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
                    <div className="p-3.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/15 border border-amber-200/60 dark:border-amber-900/35 space-y-1">
                      <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                        Profile &amp; Visibility
                      </p>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                        Your public profile, avatar, and username are hidden from search and other members while deactivated.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/15 border border-amber-200/60 dark:border-amber-900/35 space-y-1">
                      <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                        Posts &amp; Activity
                      </p>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                        Your videos, shorts, showbiz news, photos, polls, quizzes, products, and comments are safely preserved and hidden.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/15 border border-amber-200/60 dark:border-amber-900/35 space-y-1">
                      <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                        Easy Reactivation
                      </p>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                        Sign in again whenever you are ready to return and reactivate your account immediately.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-[#1E293B]">
                  <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <RotateCcw size={14} className="text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>Temporary &amp; reversible — log back in anytime to reactivate.</span>
                  </div>

                  <button
                    type="button"
                    onClick={openDeactivateDialog}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] sm:min-h-[40px] rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300/80 dark:border-amber-800/70 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0F172A]"
                  >
                    <UserX size={15} />
                    <span>Deactivate Account</span>
                  </button>
                </div>
              </section>

              {/* Section 9: Delete Account (Permanent after 100-Day Recovery Period) */}
              <section
                aria-labelledby="delete-account-heading"
                className="bg-white dark:bg-[#0F172A] rounded-2xl border border-rose-200/90 dark:border-rose-900/60 p-5 sm:p-7 shadow-xs space-y-5"
              >
                <div className="flex items-start sm:items-center gap-3.5 border-b border-rose-100 dark:border-rose-950/50 pb-4">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-800/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <Trash2 size={20} />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="delete-account-heading"
                      className="text-base font-bold text-rose-950 dark:text-rose-200"
                    >
                      Delete Account
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      Permanently remove your account and all associated content after the 100-day recovery window
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/45 flex items-start gap-3">
                    <AlertTriangle size={18} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs leading-relaxed">
                      <p className="font-bold text-rose-950 dark:text-rose-200">
                        Account deletion is permanent once finalized
                      </p>
                      <p className="text-rose-900/85 dark:text-rose-300/90">
                        Scheduling deletion removes your profile, personal details, uploaded videos, shorts, showbiz news, photos, polls, quizzes, comments, custom pages, events, and shop products.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#1E293B]/45 border border-slate-200/80 dark:border-[#334155]/70 space-y-1">
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        Data Scheduled for Removal
                      </p>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                        All account identity records, authentication credentials, saved preferences, comments, and published or drafted media across every category.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#1E293B]/45 border border-slate-200/80 dark:border-[#334155]/70 space-y-1">
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        100-Day Recovery Period
                      </p>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                        You are signed out immediately and given a 100-day grace period to sign back in and cancel deletion. After 100 days, deletion becomes irreversible.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-rose-100 dark:border-rose-950/50">
                  <div className="flex items-center gap-2 text-xs text-rose-700 dark:text-rose-400 font-medium">
                    <AlertTriangle size={14} className="shrink-0" />
                    <span>Requires password verification and confirmation before proceeding.</span>
                  </div>

                  <button
                    type="button"
                    onClick={openDeleteDialog}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] sm:min-h-[40px] rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer shadow-xs whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0F172A]"
                  >
                    <Trash2 size={15} />
                    <span>Delete Account</span>
                  </button>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>

      {/* ================================================================== */}
      {/* ACCESSIBLE CONFIRMATION DIALOG: DEACTIVATE ACCOUNT                 */}
      {/* ================================================================== */}
      {props.showDeactivateSection &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px] overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeDeactivateDialog();
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="deactivate-dialog-title"
              aria-describedby="deactivate-dialog-description"
              className="w-full max-w-lg bg-white dark:bg-[#0F172A] rounded-2xl border border-amber-200 dark:border-amber-900/60 shadow-2xl overflow-hidden my-auto"
            >
              <div className="flex items-start justify-between gap-3 p-5 sm:p-6 border-b border-slate-100 dark:border-[#1E293B]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <h3
                      id="deactivate-dialog-title"
                      className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                    >
                      Deactivate Account
                    </h3>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Temporary disablement — reversible anytime
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeDeactivateDialog}
                  disabled={props.deactivateLoading}
                  aria-label="Close deactivate account dialog"
                  className="p-2 rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E293B] transition-colors cursor-pointer disabled:opacity-40"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={props.handleDeactivateAccount} className="p-5 sm:p-6 space-y-4">
                <div
                  id="deactivate-dialog-description"
                  className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-900/45 text-xs text-amber-950 dark:text-amber-200 space-y-1.5 leading-relaxed"
                >
                  <p className="font-bold">What happens when you deactivate:</p>
                  <ul className="list-disc list-inside space-y-1 text-[11px] text-amber-900/90 dark:text-amber-200/90">
                    <li>Your profile, visibility, and published items are hidden from other users.</li>
                    <li>All videos, shorts, news, photos, polls, quizzes, and products remain intact.</li>
                    <li>Log back in at any time to reactivate your account and restore full access.</li>
                  </ul>
                </div>

                {props.deactivateMsg && (
                  <div
                    role="alert"
                    className={`p-3 rounded-xl text-xs flex items-start gap-2 border ${
                      props.deactivateMsg.type === 'success'
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50'
                        : 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-900/50'
                    }`}
                  >
                    {props.deactivateMsg.type === 'success' ? (
                      <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    )}
                    <span>{props.deactivateMsg.text}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="deactivate-reason-input"
                    className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1.5"
                  >
                    Reason for Deactivation <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="deactivate-reason-input"
                    value={props.deactivateReasonInput}
                    onChange={(e) => props.setDeactivateReasonInput(e.target.value)}
                    placeholder="Let us know why you are taking a break..."
                    disabled={props.deactivateLoading}
                    className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#0B1120] rounded-xl border border-slate-200 dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-amber-500 min-h-[78px] resize-none disabled:opacity-60"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="deactivate-password-input"
                    className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1.5"
                  >
                    Verify Current Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="deactivate-password-input"
                      type={showDeactivatePw ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={props.deactivatePassword}
                      onChange={(e) => props.setDeactivatePassword(e.target.value)}
                      placeholder="Enter your account password"
                      disabled={props.deactivateLoading}
                      className="w-full pl-3.5 pr-10 py-2.5 text-xs bg-white dark:bg-[#0B1120] rounded-xl border border-slate-200 dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-60"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowDeactivatePw((prev) => !prev)}
                      aria-label={showDeactivatePw ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
                    >
                      {showDeactivatePw ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-[#1E293B]">
                  <button
                    type="button"
                    onClick={closeDeactivateDialog}
                    disabled={props.deactivateLoading}
                    className="px-4 py-2.5 min-h-[44px] sm:min-h-[40px] bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] text-[#334155] dark:text-[#E2E8F0] text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!isDeactivateReady}
                    className="px-5 py-2.5 min-h-[44px] sm:min-h-[40px] bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    {props.deactivateLoading ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        <span>Deactivating Account...</span>
                      </>
                    ) : (
                      <>
                        <UserX size={15} />
                        <span>Confirm Deactivation</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* ================================================================== */}
      {/* ACCESSIBLE CONFIRMATION DIALOG: DELETE ACCOUNT                     */}
      {/* ================================================================== */}
      {props.showDeactivateConfirm &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-[2px] overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeDeleteDialog();
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-dialog-title"
              aria-describedby="delete-dialog-description"
              className="w-full max-w-lg bg-white dark:bg-[#0F172A] rounded-2xl border border-rose-200 dark:border-rose-900/70 shadow-2xl overflow-hidden my-auto"
            >
              <div className="flex items-start justify-between gap-3 p-5 sm:p-6 border-b border-rose-100 dark:border-rose-950/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <Trash2 size={20} />
                  </div>
                  <div>
                    <h3
                      id="delete-dialog-title"
                      className="text-base font-bold text-rose-950 dark:text-rose-200"
                    >
                      Permanently Delete Account
                    </h3>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Permanent data loss after the 100-day recovery window
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeDeleteDialog}
                  disabled={props.deactivateLoading}
                  aria-label="Close delete account dialog"
                  className="p-2 rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E293B] transition-colors cursor-pointer disabled:opacity-40"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleDeleteFormSubmit} className="p-5 sm:p-6 space-y-4">
                <div
                  id="delete-dialog-description"
                  className="p-3.5 rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/90 dark:border-rose-900/50 text-xs text-rose-950 dark:text-rose-200 space-y-1.5 leading-relaxed"
                >
                  <p className="font-bold flex items-center gap-1.5">
                    <AlertTriangle size={14} className="text-rose-600 dark:text-rose-400 shrink-0" />
                    <span>Warning: Permanent Data Loss</span>
                  </p>
                  <p className="text-[11px] text-rose-900/90 dark:text-rose-200/90">
                    Deleting your account removes your profile, personal details, videos, shorts, showbiz articles, photos, polls, quizzes, comments, custom pages, events, and shop products. You will be signed out and have 100 days to log back in and cancel before permanent purge.
                  </p>
                </div>

                {props.deactivateMsg && (
                  <div
                    role="alert"
                    className={`p-3 rounded-xl text-xs flex items-start gap-2 border ${
                      props.deactivateMsg.type === 'success'
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50'
                        : 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-900/50'
                    }`}
                  >
                    {props.deactivateMsg.type === 'success' ? (
                      <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    )}
                    <span>{props.deactivateMsg.text}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="delete-reason-input"
                    className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1.5"
                  >
                    Reason for Account Deletion <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="delete-reason-input"
                    value={props.deletionReason}
                    onChange={(e) => props.setDeletionReason(e.target.value)}
                    placeholder="Tell us why you are deleting your account..."
                    disabled={props.deactivateLoading}
                    className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#0B1120] rounded-xl border border-slate-200 dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-rose-500 min-h-[72px] resize-none disabled:opacity-60"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="delete-password-input"
                    className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1.5"
                  >
                    Verify Current Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="delete-password-input"
                      type={showDeletePw ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={props.deactivatePassword}
                      onChange={(e) => props.setDeactivatePassword(e.target.value)}
                      placeholder="Enter your account password"
                      disabled={props.deactivateLoading}
                      className="w-full pl-3.5 pr-10 py-2.5 text-xs bg-white dark:bg-[#0B1120] rounded-xl border border-slate-200 dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-rose-500 disabled:opacity-60"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowDeletePw((prev) => !prev)}
                      aria-label={showDeletePw ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
                    >
                      {showDeletePw ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-rose-100 dark:border-rose-950/50">
                  <button
                    type="button"
                    onClick={closeDeleteDialog}
                    disabled={props.deactivateLoading}
                    className="px-4 py-2.5 min-h-[44px] sm:min-h-[40px] bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] text-[#334155] dark:text-[#E2E8F0] text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!isDeleteReady}
                    className="px-5 py-2.5 min-h-[44px] sm:min-h-[40px] bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    {props.deactivateLoading ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        <span>Deleting Account...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 size={15} />
                        <span>Permanently Delete Account</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
