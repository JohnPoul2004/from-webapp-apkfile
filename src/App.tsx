import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Mail,
  Lock,
  User,
  AtSign,
  CheckCircle,
  Eye,
  EyeOff,
  AlertCircle,
  X,
  LogOut,
  Home,
  Film,
  RotateCcw,
  Code,
  Newspaper,
  ShieldCheck,
  Bell,
  Send,
  Menu,
  Plus,
  Trash2,
  Play,
  MoreVertical,
  Pencil,
  BarChart3,
  Share2,
  MessageSquare,
  TrendingUp,
  Zap,
  Settings,
  MapPin,
  FileText,
  Vote,
  Shield,
  Music,
  Clapperboard,
  Tv,
  Building2,
  Utensils,
  Gamepad2,
  Laptop,
  Video,
  Flame,
  Heart,
  UserCheck,
  Trophy,
  Radio,
  HeartHandshake,
  Award,
  Smile,
  SmilePlus,
  Users,
  Layers,
  Calendar,
  Search,
  HelpCircle,
  Info,
  Camera,
  Globe,
  Languages,
  Loader2,
  Sun,
  Moon,
  Compass,
  History,
  UserX,
  Tag,
  CreditCard,
  Clock,
  ShoppingCart,
  Package,
  MousePointerClick,
  CloudSun,
  PlayCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Palette,
  Check,
  Wand2,
  Copy,
  Archive,
  Wifi,
  WifiOff,
  ArrowUpDown,
  CheckSquare,
  Square,
  LayoutGrid,
  Grid3X3,
  List,
  RefreshCw,
  Timer,
  Keyboard,
  PanelLeft,
  Monitor
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { auth, db } from './firebase';
import {
  doc,
  setDoc,
  getDoc,
  collection,
  onSnapshot,
  serverTimestamp,
  deleteDoc,
  updateDoc,
  deleteField
} from 'firebase/firestore';
import { DashboardSection, SubTab, QuotaTierName, UserProfile, CartItem, OrderItem, AppLanguage, CollaborationInvite } from './types';
import {
  QUOTA_TIERS,
  QUOTA_TIER_NAMES,
  getQuotaResetDate,
  isQuotaLimitExceeded,
  checkAndAutoResetQuota,
  getEffectiveQuotaCounts,
  readCachedAuthoritativeQuotaState,
  CachedAuthoritativeQuotaState
} from './data/quotaTiers';
import { sumQuotaMap } from './utils/quotaBillingCycle';
import {
  syncQuotaWithBackend,
  updatePlanWithBackend,
  subscribeToQuotaEvents
} from './utils/quotaSyncClient';
import {
  ThemeMode,
  ResolvedTheme,
  THEME_STORAGE_KEY,
  getStoredThemeMode,
  isValidThemeMode,
  resolveThemeMode,
  applyThemeToDocument
} from './utils/theme';
import CreateModal from './components/CreateModal';
import DeletedModal from './components/DeletedModal';
import ItemDetailModal from './components/ItemDetailModal';
import VideoWatchView from './components/VideoWatchView';
import ShortsWatchView from './components/ShortsWatchView';
import ShowbizNewsView from './components/ShowbizNewsView';
import PhotosView from './components/PhotosView';
import PollViewer from './components/PollViewer';
import QuizViewer from './components/QuizViewer';
import ProductViewer from './components/ProductViewer';
import MyCartModal from './components/MyCartModal';
import MyOrdersModal from './components/MyOrdersModal';
import FirestoreRulesModal from './components/FirestoreRulesModal';
import CollaborationInvitesModal from './components/CollaborationInvitesModal';
import { QuotaView } from './components/QuotaView';
import { UpgradeView } from './components/UpgradeView';
import { HelpView } from './components/HelpView';
import { AboutView } from './components/AboutView';
import { ActivityLogView } from './components/ActivityLogView';
import { SoloParentView } from './components/SoloParentView';
import { HighlightText } from './components/HighlightText';
import { ExportDataSection } from './components/ExportDataSection';
import { TagFilterBar } from './components/TagFilterBar';
import { TagManagerModal } from './components/TagManagerModal';
import { TagsManagementSection } from './components/TagsManagementSection';
import { ProfilePictureHistoryModal, ProfilePictureHistoryItem } from './components/ProfilePictureHistoryModal';
import ItemCard, { ItemCardSkeleton, ItemCardSkeletonGrid } from './components/ItemCard';
import BulkActionBar from './components/BulkActionBar';
import BulkTagModal from './components/BulkTagModal';
import BulkVisibilityModal from './components/BulkVisibilityModal';
import BulkDeleteModal from './components/BulkDeleteModal';
import BulkPrintModal from './components/BulkPrintModal';
import BulkMoveModal from './components/BulkMoveModal';
import ContentToolbar from './components/ContentToolbar';
import SwitchAccountModal from './components/SwitchAccountModal';
import UpgradePlanButton from './components/UpgradePlanButton';
import AddAccountModal from './components/AddAccountModal';
import { getTagStyle } from './utils/tagHelper';
import GetStartedTour from './components/GetStartedTour';
import PagesEventsManager from './components/PagesEventsManager';
import DeletionScheduled from './components/DeletionScheduled';
import DeactivatedView from './components/DeactivatedView';
import CommunityStandardsView from './components/CommunityStandardsView';
import { TermsOfServiceView } from './components/legal/TermsOfServiceView';
import { PrivacyPolicyView } from './components/legal/PrivacyPolicyView';
import TVScheduleView from './components/TVScheduleView';
import { WeatherSection } from './components/WeatherSection';
import { CatchNowView } from './components/CatchNowView';
import { GeminiView } from './components/GeminiView';
import { GenerateAIImageView } from './components/GenerateAIImageView';
import { GamesView } from './components/GamesView';
import { TimerView } from './components/TimerView';
import { NewsRtmpEndpointsView } from './components/NewsRtmpEndpointsView';
import HomeView, { HomeCategoryKey } from './components/home/HomeView';
import { SettingsView } from './components/SettingsView';
import { OfflineToast, triggerOfflineSimulation, useNetworkStatus } from './components/OfflineToast';
import { AuthView } from './components/auth/AuthView';
import { Sidebar } from './components/sidebar/Sidebar';
import { AccountProfileModal } from './components/sidebar/AccountProfileModal';
import { AccountDropdownAction } from './components/sidebar/types';
import { NavigationTabs, NavigationTabItem } from './components/navigation/NavigationTabs';
import {
  handleFirestoreError,
  OperationType,
  getLocalItems,
  getDeletedLocalItems,
  saveLocalItem,
  deleteLocalItem,
  saveDeletedLocalItem,
  isPermissionDeniedError,
  testFirestoreConnection
} from './utils/firestoreHelper';
import {
  MAX_COLLABORATION_INVITES,
  loadCollaborationInvitesForUser,
  fetchAcceptedSharedItems,
  getUserCollaborationRole
} from './utils/collaborationHelper';
import { logActivity } from './utils/activityLogger';
import { getVideoThumbnail, getVideoDomain } from './utils/videoHelper';
import { getRelativeTime } from './utils/dateHelper';
import { optimizePayloadForFirestore, getEstimatedByteSize, readFileAsOptimizedDataUrl } from './utils/imageHelper';
import {
  verifyBeforeUpdateEmail,
  updateEmail,
  updatePassword,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential
} from 'firebase/auth';
import { Key } from 'lucide-react';

const formatBytes = (bytes: number, decimals = 2): string => {
  if (!bytes || bytes <= 0) return '0 KB';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  if (i === 0) return `${bytes} B`;
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

function getCardBrand(cardNumber: string): 'visa' | 'mastercard' | 'amex' | 'discover' | 'jcb' | 'unknown' {
  const digits = cardNumber.replace(/\D/g, '');
  if (!digits) return 'unknown';
  if (/^4/.test(digits)) return 'visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'mastercard';
  if (/^3[47]/.test(digits)) return 'amex';
  if (/^(6011|65|64[4-9]|622)/.test(digits)) return 'discover';
  if (/^35/.test(digits)) return 'jcb';
  return 'unknown';
}

function isValidLuhnCard(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits.charAt(i), 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

const SUB_TABS: SubTab[] = ['Videos', 'Shorts', 'Showbiz News', 'Photos', 'Polls', 'Quizzes', 'Products'];

const NAVIGATION_TAB_ITEMS: NavigationTabItem<SubTab>[] = [
  { id: 'Videos', label: 'Videos' },
  { id: 'Shorts', label: 'Shorts' },
  { id: 'Showbiz News', label: 'Showbiz News' },
  { id: 'Photos', label: 'Photos' },
  { id: 'Polls', label: 'Polls' },
  { id: 'Quizzes', label: 'Quiz' },
  { id: 'Products', label: 'Products' }
];

const SOLO_PARENT_SUB_TABS: SubTab[] = [
  'Google',
  'X (formerly Twitter)',
  'Instagram',
  'TikTok',
  'Patreon',
  'Twitch',
  'Bilibili',
  'Threads',
  'Dailymotion',
  'Vimeo'
];

const getTabSlug = (tab: SubTab): string => {
  if (tab === 'Quizzes') return 'quiz';
  return tab.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
};

const getTabFromSearch = (search: string): SubTab | null => {
  try {
    const params = new URLSearchParams(search);
    const slug = params.get('tab')?.toLowerCase().trim();
    if (!slug) return null;
    if (slug === 'quiz' || slug === 'quizzes') return 'Quizzes';
    const allTabs: SubTab[] = [...SUB_TABS, ...SOLO_PARENT_SUB_TABS];
    return allTabs.find((t) => getTabSlug(t) === slug) || null;
  } catch {
    return null;
  }
};


export const COMMUNITY_STANDARDS_SECTIONS = [
  'Copyright',
  'Community Standards',
  'Nudity or Sexual',
  'Spam and Scams',
  'Hate Speech',
  'Trademark',
  'Counterfeit',
  'Legal Complaint',
  'Privacy Standards',
  'Impersonation',
  'Harassment',
  'Violent or Graphic Content',
  'Guns, Drugs and Regulated Goods',
  'Harmful and Dangerous Policy',
  'Child Policy',
  'Defamation',
  'Circumvention of Technological Measures',
  'Content Removal and Account Termination'
];

// Helper to map tab names to requested button labels (Video, Showbiz News, Photos, Polls, Quiz)
const getItemLabel = (tab: SubTab): string => {
  switch (tab) {
    case 'Videos':
      return 'Video';
    case 'Showbiz News':
      return 'Showbiz News';
    case 'Photos':
      return 'Photos';
    case 'Polls':
      return 'Polls';
    case 'Quizzes':
      return 'Quiz';
    case 'Shorts':
      return 'Shorts';
    case 'Products':
      return 'Products';
    default:
      return tab;
  }
};

// 1st Widget Component for Solo Parent - Google Section
const SoloParentGoogleWidgetOne: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPassword, setCopiedPassword] = useState(false);
  const [activeLang, setActiveLang] = useState<'All' | 'Filipino' | 'English' | 'Cebuano' | 'Ilocano' | 'Pangasinan'>('Filipino');

  const emailValue = "soloparentone@gmail.com";
  const passwordValue = "SoloParent-1stEdition";

  const translations = [
    { id: 'Filipino', label: 'Tagalog / Filipino', text: 'Si Lotlot de Belen ay si Belen, solo parent na may tatlong anak.' },
    { id: 'English', label: 'English', text: 'Lotlot de Belen is Belen, a solo parent with three children.' },
    { id: 'Cebuano', label: 'Cebuano', text: 'Si Lotlot de Belen mao si Belen, usa ka solo parent nga adunay tulo ka anak.' },
    { id: 'Ilocano', label: 'Ilocano', text: 'Ni Lotlot de Belen ket ni Belen, maysa a solo parent nga addaan iti tallo nga ubbing.' },
    { id: 'Pangasinan', label: 'Pangasinan', text: 'Si Lotlot de Belen kay si Belen, maysa ya solo parent ya walay taloran anak.' }
  ];

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(emailValue);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(passwordValue);
    setCopiedPassword(true);
    setTimeout(() => setCopiedPassword(false), 2000);
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden transition-all my-auto">
      {/* Decorative Gradient Accent */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

      {/* Title Header */}
      <div className="flex items-center gap-3.5 mb-4">
        <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800/80 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-2xs shrink-0">
          <Globe size={22} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/80 px-2 py-0.5 rounded-md border border-blue-200 dark:border-blue-800/60">
              1st Widget
            </span>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Google &bull; Solo Parent
            </span>
          </div>
          <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
            Solo Parent One
          </h3>
        </div>
      </div>

      {/* Description & Translations Callout */}
      <div className="mb-5 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/60 leading-relaxed space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
            DMM Modified Replay
          </p>
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
            Translations
          </span>
        </div>

        {/* Language Switcher Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
          {(['Filipino', 'English', 'Cebuano', 'Ilocano', 'Pangasinan', 'All'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setActiveLang(lang)}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeLang === lang
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-zinc-200/70 dark:bg-zinc-700/60 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-zinc-700'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        {/* Translations Content */}
        <div className="space-y-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-700/50">
          {translations
            .filter((t) => activeLang === 'All' || t.id === activeLang)
            .map((t) => (
              <div key={t.id} className="text-xs sm:text-sm">
                <span className="inline-block px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300 bg-blue-100/70 dark:bg-blue-950/80 rounded-md mr-2">
                  {t.label}
                </span>
                <span className="font-medium text-zinc-700 dark:text-zinc-200">
                  {t.text}
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* Form Fields */}
      <div className="space-y-5">
        {/* Email Field */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Email Address
          </label>
          <div className="relative flex items-center">
            <Mail size={16} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
            <input
              type="email"
              disabled
              value={emailValue}
              className="w-full pl-10 pr-12 py-2.5 text-xs sm:text-sm font-medium bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-zinc-700 dark:text-zinc-200 cursor-not-allowed select-all shadow-2xs"
            />
            <button
              type="button"
              onClick={handleCopyEmail}
              className="absolute right-2.5 p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
              title="Copy Email"
            >
              {copiedEmail ? (
                <>
                  <Check size={15} className="text-emerald-500" />
                  <span className="text-[10px] text-emerald-500 font-bold hidden sm:inline">Copied</span>
                </>
              ) : (
                <Copy size={15} />
              )}
            </button>
          </div>
        </div>

        {/* Password Field */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Password
          </label>
          <div className="relative flex items-center">
            <Lock size={16} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
            <input
              type={showPassword ? 'text' : 'password'}
              disabled
              value={passwordValue}
              className="w-full pl-10 pr-20 py-2.5 text-xs sm:text-sm font-medium bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-zinc-700 dark:text-zinc-200 cursor-not-allowed select-all shadow-2xs"
            />
            <div className="absolute right-2 flex items-center gap-1">
              {/* Show/Hide Password Toggle Icon Button */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer"
                title={showPassword ? 'Hide Password' : 'Show Password'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>

              {/* Copy Password Icon Button */}
              <button
                type="button"
                onClick={handleCopyPassword}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
                title="Copy Password"
              >
                {copiedPassword ? (
                  <>
                    <Check size={15} className="text-emerald-500" />
                    <span className="text-[10px] text-emerald-500 font-bold hidden sm:inline">Copied</span>
                  </>
                ) : (
                  <Copy size={15} />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 1st Widget Component for Solo Parent - X (formerly Twitter) Section
const SoloParentTwitterWidgetOne: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPassword, setCopiedPassword] = useState(false);
  const [activeLang, setActiveLang] = useState<'All' | 'Filipino' | 'Italian' | 'Finnish' | 'Waray' | 'Spanish' | 'Bikol'>('Filipino');

  const emailValue = "soloparentone@gmail.com";
  const passwordValue = "SoloParent-1stEdition";

  const translations = [
    { id: 'Filipino', label: 'Tagalog / Filipino', text: 'Si Lotlot de Belen ay si Belen, solo parent na may tatlong anak.' },
    { id: 'Italian', label: 'Italian', text: 'Lotlot de Belen è Belen, un genitore single con tre figli.' },
    { id: 'Finnish', label: 'Finnish', text: 'Lotlot de Belen on Belen, yksinhuoltaja, jolla on kolme lasta.' },
    { id: 'Waray', label: 'Waray', text: 'Si Lotlot de Belen amo si Belen, solo parent nga may tulo ka anak.' },
    { id: 'Spanish', label: 'Spanish', text: 'Lotlot de Belen es Belen, una madre soltera con tres hijos.' },
    { id: 'Bikol', label: 'Bikol', text: 'Si Lotlot de Belen si Belen, sarong solo parent na may tolong aki.' }
  ];

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(emailValue);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(passwordValue);
    setCopiedPassword(true);
    setTimeout(() => setCopiedPassword(false), 2000);
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden transition-all my-auto">
      {/* Decorative Gradient Accent for X */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-zinc-800 via-zinc-950 to-zinc-700 dark:from-zinc-100 dark:to-zinc-400" />

      {/* Title Header */}
      <div className="flex items-center gap-3.5 mb-4">
        <div className="w-11 h-11 rounded-2xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-zinc-900 dark:text-zinc-100 shadow-2xs shrink-0">
          <Share2 size={22} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md border border-zinc-300 dark:border-zinc-700">
              1st Widget
            </span>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider truncate">
              X (Twitter) &bull; Solo Parent
            </span>
          </div>
          <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
            Solo Parent One
          </h3>
        </div>
      </div>

      {/* Description & Translations Callout */}
      <div className="mb-5 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/60 leading-relaxed space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
            DMM Modified Replay
          </p>
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
            Translations
          </span>
        </div>

        {/* Language Switcher Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
          {(['Filipino', 'Italian', 'Finnish', 'Waray', 'Spanish', 'Bikol', 'All'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setActiveLang(lang)}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeLang === lang
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-2xs'
                  : 'bg-zinc-200/70 dark:bg-zinc-700/60 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-zinc-700'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        {/* Translations Content */}
        <div className="space-y-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-700/50">
          {translations
            .filter((t) => activeLang === 'All' || t.id === activeLang)
            .map((t) => (
              <div key={t.id} className="text-xs sm:text-sm">
                <span className="inline-block px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-zinc-800 dark:text-zinc-200 bg-zinc-200/80 dark:bg-zinc-700/80 rounded-md mr-2">
                  {t.label}
                </span>
                <span className="font-medium text-zinc-700 dark:text-zinc-200">
                  {t.text}
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* Form Fields */}
      <div className="space-y-5">
        {/* Email Field */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Email Address
          </label>
          <div className="relative flex items-center">
            <Mail size={16} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
            <input
              type="email"
              disabled
              value={emailValue}
              className="w-full pl-10 pr-12 py-2.5 text-xs sm:text-sm font-medium bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-zinc-700 dark:text-zinc-200 cursor-not-allowed select-all shadow-2xs"
            />
            <button
              type="button"
              onClick={handleCopyEmail}
              className="absolute right-2.5 p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
              title="Copy Email"
            >
              {copiedEmail ? (
                <>
                  <Check size={15} className="text-emerald-500" />
                  <span className="text-[10px] text-emerald-500 font-bold hidden sm:inline">Copied</span>
                </>
              ) : (
                <Copy size={15} />
              )}
            </button>
          </div>
        </div>

        {/* Password Field */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Password
          </label>
          <div className="relative flex items-center">
            <Lock size={16} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
            <input
              type={showPassword ? 'text' : 'password'}
              disabled
              value={passwordValue}
              className="w-full pl-10 pr-20 py-2.5 text-xs sm:text-sm font-medium bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-zinc-700 dark:text-zinc-200 cursor-not-allowed select-all shadow-2xs"
            />
            <div className="absolute right-2 flex items-center gap-1">
              {/* Show/Hide Password Toggle Icon Button */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer"
                title={showPassword ? 'Hide Password' : 'Show Password'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>

              {/* Copy Password Icon Button */}
              <button
                type="button"
                onClick={handleCopyPassword}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
                title="Copy Password"
              >
                {copiedPassword ? (
                  <>
                    <Check size={15} className="text-emerald-500" />
                    <span className="text-[10px] text-emerald-500 font-bold hidden sm:inline">Copied</span>
                  </>
                ) : (
                  <Copy size={15} />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 1st Widget Component for Solo Parent - Instagram Section
const SoloParentInstagramWidgetOne: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPassword, setCopiedPassword] = useState(false);
  const [activeLang, setActiveLang] = useState<'All' | 'Filipino' | 'Indonesian' | 'Irish' | 'Japanese' | 'Latin' | 'Malay'>('Filipino');

  const emailValue = "soloparentone@gmail.com";
  const passwordValue = "SoloParent-1stEdition";

  const translations = [
    { id: 'Filipino', label: 'Tagalog / Filipino', text: 'Si Lotlot de Belen ay si Belen, solo parent na may tatlong anak.' },
    { id: 'Indonesian', label: 'Indonesian', text: 'Lotlot de Belen adalah Belen, orang tua tunggal dengan tiga anak.' },
    { id: 'Irish', label: 'Irish', text: 'Is í Lotlot de Belen Belen, tuismitheoir singil le triúr páistí.' },
    { id: 'Japanese', label: 'Japanese', text: 'Lotlot de BelenはBelenで、3人の子供を持つひとり親です。' },
    { id: 'Latin', label: 'Latin', text: 'Lotlot de Belen est Belen, parens solus cum tribus liberis.' },
    { id: 'Malay', label: 'Malay', text: 'Lotlot de Belen ialah Belen, ibu/bapa tunggal dengan tiga orang anak.' }
  ];

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(emailValue);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(passwordValue);
    setCopiedPassword(true);
    setTimeout(() => setCopiedPassword(false), 2000);
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden transition-all my-auto">
      {/* Decorative Gradient Accent for Instagram */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-rose-500 to-purple-600" />

      {/* Title Header */}
      <div className="flex items-center gap-3.5 mb-4">
        <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800/80 flex items-center justify-center text-rose-600 dark:text-rose-400 shadow-2xs shrink-0">
          <Camera size={22} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/80 px-2 py-0.5 rounded-md border border-rose-200 dark:border-rose-800/60">
              1st Widget
            </span>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider truncate">
              Instagram &bull; Solo Parent
            </span>
          </div>
          <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
            Solo Parent One
          </h3>
        </div>
      </div>

      {/* Description & Translations Callout */}
      <div className="mb-5 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/60 leading-relaxed space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
            DMM Modified Replay
          </p>
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
            Translations
          </span>
        </div>

        {/* Language Switcher Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
          {(['Filipino', 'Indonesian', 'Irish', 'Japanese', 'Latin', 'Malay', 'All'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setActiveLang(lang)}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeLang === lang
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'bg-zinc-200/70 dark:bg-zinc-700/60 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-zinc-700'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        {/* Translations Content */}
        <div className="space-y-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-700/50">
          {translations
            .filter((t) => activeLang === 'All' || t.id === activeLang)
            .map((t) => (
              <div key={t.id} className="text-xs sm:text-sm">
                <span className="inline-block px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300 bg-rose-100/70 dark:bg-rose-950/80 rounded-md mr-2">
                  {t.label}
                </span>
                <span className="font-medium text-zinc-700 dark:text-zinc-200">
                  {t.text}
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* Form Fields */}
      <div className="space-y-5">
        {/* Email Field */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Email Address
          </label>
          <div className="relative flex items-center">
            <Mail size={16} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
            <input
              type="email"
              disabled
              value={emailValue}
              className="w-full pl-10 pr-12 py-2.5 text-xs sm:text-sm font-medium bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-zinc-700 dark:text-zinc-200 cursor-not-allowed select-all shadow-2xs"
            />
            <button
              type="button"
              onClick={handleCopyEmail}
              className="absolute right-2.5 p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
              title="Copy Email"
            >
              {copiedEmail ? (
                <>
                  <Check size={15} className="text-emerald-500" />
                  <span className="text-[10px] text-emerald-500 font-bold hidden sm:inline">Copied</span>
                </>
              ) : (
                <Copy size={15} />
              )}
            </button>
          </div>
        </div>

        {/* Password Field */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Password
          </label>
          <div className="relative flex items-center">
            <Lock size={16} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
            <input
              type={showPassword ? 'text' : 'password'}
              disabled
              value={passwordValue}
              className="w-full pl-10 pr-20 py-2.5 text-xs sm:text-sm font-medium bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-zinc-700 dark:text-zinc-200 cursor-not-allowed select-all shadow-2xs"
            />
            <div className="absolute right-2 flex items-center gap-1">
              {/* Show/Hide Password Toggle Icon Button */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer"
                title={showPassword ? 'Hide Password' : 'Show Password'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>

              {/* Copy Password Icon Button */}
              <button
                type="button"
                onClick={handleCopyPassword}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
                title="Copy Password"
              >
                {copiedPassword ? (
                  <>
                    <Check size={15} className="text-emerald-500" />
                    <span className="text-[10px] text-emerald-500 font-bold hidden sm:inline">Copied</span>
                  </>
                ) : (
                  <Copy size={15} />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 1st Widget Component for Solo Parent - TikTok Section
const SoloParentTikTokWidgetOne: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPassword, setCopiedPassword] = useState(false);
  const [activeLang, setActiveLang] = useState<'All' | 'Filipino' | 'Chinese' | 'Korean' | 'Luo' | 'Arabic' | 'Dari'>('Filipino');

  const emailValue = "soloparentone@gmail.com";
  const passwordValue = "SoloParent-1stNumber";

  const translations = [
    { id: 'Filipino', label: 'Tagalog / Filipino', text: 'Si Lotlot de Belen ay si Belen, solo parent na may tatlong anak.' },
    { id: 'Chinese', label: 'Chinese', text: 'Lotlot de Belen是Belen，一位育有三个孩子的单亲父母。' },
    { id: 'Korean', label: 'Korean', text: 'Lotlot de Belen은 세 자녀를 둔 한부모인 Belen입니다.' },
    { id: 'Luo', label: 'Luo', text: 'Lotlot de Belen en Belen, janyo ma nigi nyithindo adek.' },
    { id: 'Arabic', label: 'Arabic', text: 'لوتلوت دي بيلين هي بيلين، والدة وحيدة ولديها ثلاثة أطفال.' },
    { id: 'Dari', label: 'Dari', text: 'لوتلوت دی بلن همان بلن است، یک والیدن تنها با سه فرزند.' }
  ];

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(emailValue);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(passwordValue);
    setCopiedPassword(true);
    setTimeout(() => setCopiedPassword(false), 2000);
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden transition-all my-auto">
      {/* Decorative Gradient Accent for TikTok */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-cyan-400 via-zinc-900 to-rose-500" />

      {/* Title Header */}
      <div className="flex items-center gap-3.5 mb-4">
        <div className="w-11 h-11 rounded-2xl bg-cyan-50 dark:bg-cyan-950/70 border border-cyan-200 dark:border-cyan-800/80 flex items-center justify-center text-cyan-600 dark:text-cyan-400 shadow-2xs shrink-0">
          <Video size={22} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/80 px-2 py-0.5 rounded-md border border-cyan-200 dark:border-cyan-800/60">
              1st Widget
            </span>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider truncate">
              TikTok &bull; Solo Parent
            </span>
          </div>
          <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
            Solo Parent One
          </h3>
        </div>
      </div>

      {/* Description & Translations Callout */}
      <div className="mb-5 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/60 leading-relaxed space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
            DMM Modified Replay
          </p>
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
            Translations
          </span>
        </div>

        {/* Language Switcher Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
          {(['Filipino', 'Chinese', 'Korean', 'Luo', 'Arabic', 'Dari', 'All'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setActiveLang(lang)}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeLang === lang
                  ? 'bg-cyan-600 text-white shadow-2xs'
                  : 'bg-zinc-200/70 dark:bg-zinc-700/60 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-zinc-700'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        {/* Translations Content */}
        <div className="space-y-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-700/50">
          {translations
            .filter((t) => activeLang === 'All' || t.id === activeLang)
            .map((t) => (
              <div key={t.id} className="text-xs sm:text-sm">
                <span className="inline-block px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-cyan-700 dark:text-cyan-300 bg-cyan-100/70 dark:bg-cyan-950/80 rounded-md mr-2">
                  {t.label}
                </span>
                <span className="font-medium text-zinc-700 dark:text-zinc-200">
                  {t.text}
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* Form Fields */}
      <div className="space-y-5">
        {/* Email Field */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Email Address
          </label>
          <div className="relative flex items-center">
            <Mail size={16} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
            <input
              type="email"
              disabled
              value={emailValue}
              className="w-full pl-10 pr-12 py-2.5 text-xs sm:text-sm font-medium bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-zinc-700 dark:text-zinc-200 cursor-not-allowed select-all shadow-2xs"
            />
            <button
              type="button"
              onClick={handleCopyEmail}
              className="absolute right-2.5 p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
              title="Copy Email"
            >
              {copiedEmail ? (
                <>
                  <Check size={15} className="text-emerald-500" />
                  <span className="text-[10px] text-emerald-500 font-bold hidden sm:inline">Copied</span>
                </>
              ) : (
                <Copy size={15} />
              )}
            </button>
          </div>
        </div>

        {/* Password Field */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Password
          </label>
          <div className="relative flex items-center">
            <Lock size={16} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
            <input
              type={showPassword ? 'text' : 'password'}
              disabled
              value={passwordValue}
              className="w-full pl-10 pr-20 py-2.5 text-xs sm:text-sm font-medium bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-zinc-700 dark:text-zinc-200 cursor-not-allowed select-all shadow-2xs"
            />
            <div className="absolute right-2 flex items-center gap-1">
              {/* Show/Hide Password Toggle Icon Button */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer"
                title={showPassword ? 'Hide Password' : 'Show Password'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>

              {/* Copy Password Icon Button */}
              <button
                type="button"
                onClick={handleCopyPassword}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
                title="Copy Password"
              >
                {copiedPassword ? (
                  <>
                    <Check size={15} className="text-emerald-500" />
                    <span className="text-[10px] text-emerald-500 font-bold hidden sm:inline">Copied</span>
                  </>
                ) : (
                  <Copy size={15} />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 1st Widget Component for Solo Parent - Patreon Section
const SoloParentPatreonWidgetOne: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPassword, setCopiedPassword] = useState(false);
  const [activeLang, setActiveLang] = useState<'All' | 'Filipino' | 'Swedish' | 'Tamil' | 'Igbo' | 'Hmong' | 'Hausa'>('Filipino');

  const emailValue = "soloparentone@gmail.com";
  const passwordValue = "SoloParent-1stEdition";

  const translations = [
    { id: 'Filipino', label: 'Tagalog / Filipino', text: 'Si Lotlot de Belen ay si Belen, solo parent na may tatlong anak.' },
    { id: 'Swedish', label: 'Swedish', text: 'Lotlot de Belen är Belen, en ensamstående förälder med tre barn.' },
    { id: 'Tamil', label: 'Tamil', text: 'லாட்லாட் டி பெலன் மூன்று குழந்தைகளுடன் வாழும் ஒரு தனித்தாய்/தந்தை பெலன் ஆவார்.' },
    { id: 'Igbo', label: 'Igbo', text: 'Lotlot de Belen bụ Belen, nne/nna naanị ya na-azụ ụmụ kolatara ụmụ atọ.' },
    { id: 'Hmong', label: 'Hmong', text: 'Lotlot de Belen yog Belen, tsev neeg niam/txiv ib leeg muaj peb leeg me nyuam.' },
    { id: 'Hausa', label: 'Hausa', text: 'Lotlot de Belen ita ce Belen, mahaifiya/mahaifi guda daya da ke da yara uku.' }
  ];

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(emailValue);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(passwordValue);
    setCopiedPassword(true);
    setTimeout(() => setCopiedPassword(false), 2000);
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden transition-all my-auto">
      {/* Decorative Gradient Accent for Patreon */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500" />

      {/* Title Header */}
      <div className="flex items-center gap-3.5 mb-4">
        <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800/80 flex items-center justify-center text-rose-600 dark:text-rose-400 shadow-2xs shrink-0">
          <Heart size={22} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/80 px-2 py-0.5 rounded-md border border-rose-200 dark:border-rose-800/60">
              1st Widget
            </span>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider truncate">
              Patreon &bull; Solo Parent
            </span>
          </div>
          <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
            Solo Parent One
          </h3>
        </div>
      </div>

      {/* Description & Translations Callout */}
      <div className="mb-5 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/60 leading-relaxed space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
            DMM Modified Replay
          </p>
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
            Translations
          </span>
        </div>

        {/* Language Switcher Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
          {(['Filipino', 'Swedish', 'Tamil', 'Igbo', 'Hmong', 'Hausa', 'All'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setActiveLang(lang)}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeLang === lang
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'bg-zinc-200/70 dark:bg-zinc-700/60 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-zinc-700'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        {/* Translations Content */}
        <div className="space-y-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-700/50">
          {translations
            .filter((t) => activeLang === 'All' || t.id === activeLang)
            .map((t) => (
              <div key={t.id} className="text-xs sm:text-sm">
                <span className="inline-block px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300 bg-rose-100/70 dark:bg-rose-950/80 rounded-md mr-2">
                  {t.label}
                </span>
                <span className="font-medium text-zinc-700 dark:text-zinc-200">
                  {t.text}
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* Form Fields */}
      <div className="space-y-5">
        {/* Email Field */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Email Address
          </label>
          <div className="relative flex items-center">
            <Mail size={16} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
            <input
              type="email"
              disabled
              value={emailValue}
              className="w-full pl-10 pr-12 py-2.5 text-xs sm:text-sm font-medium bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-zinc-700 dark:text-zinc-200 cursor-not-allowed select-all shadow-2xs"
            />
            <button
              type="button"
              onClick={handleCopyEmail}
              className="absolute right-2.5 p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
              title="Copy Email"
            >
              {copiedEmail ? (
                <>
                  <Check size={15} className="text-emerald-500" />
                  <span className="text-[10px] text-emerald-500 font-bold hidden sm:inline">Copied</span>
                </>
              ) : (
                <Copy size={15} />
              )}
            </button>
          </div>
        </div>

        {/* Password Field */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Password
          </label>
          <div className="relative flex items-center">
            <Lock size={16} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
            <input
              type={showPassword ? 'text' : 'password'}
              disabled
              value={passwordValue}
              className="w-full pl-10 pr-20 py-2.5 text-xs sm:text-sm font-medium bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-zinc-700 dark:text-zinc-200 cursor-not-allowed select-all shadow-2xs"
            />
            <div className="absolute right-2 flex items-center gap-1">
              {/* Show/Hide Password Toggle Icon Button */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer"
                title={showPassword ? 'Hide Password' : 'Show Password'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>

              {/* Copy Password Icon Button */}
              <button
                type="button"
                onClick={handleCopyPassword}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
                title="Copy Password"
              >
                {copiedPassword ? (
                  <>
                    <Check size={15} className="text-emerald-500" />
                    <span className="text-[10px] text-emerald-500 font-bold hidden sm:inline">Copied</span>
                  </>
                ) : (
                  <Copy size={15} />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 1st Widget Component for Solo Parent - Twitch Section
const SoloParentTwitchWidgetOne: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPassword, setCopiedPassword] = useState(false);
  const [activeLang, setActiveLang] = useState<'All' | 'Filipino' | 'Bengali' | 'Chechen' | 'Chichewa' | 'Dogri' | 'Marshallese'>('Filipino');

  const emailValue = "soloparentone@gmail.com";
  const passwordValue = "SoloParent-1stEdition";

  const translations = [
    { id: 'Filipino', label: 'Tagalog / Filipino', text: 'Si Lotlot de Belen ay si Belen, solo parent na may tatlong anak.' },
    { id: 'Bengali', label: 'Bengali', text: 'লটলট ডি বেলেন হলেন বেলেন, যিনি তিনটি সন্তানের একজন একক অভিভাবক।' },
    { id: 'Chechen', label: 'Chechen', text: 'Лотлот де Белен ю Белен, кхо бера долу цхьаъ бен воцу да-нана.' },
    { id: 'Chichewa', label: 'Chichewa', text: 'Lotlot de Belen ndi Belen, kholo limodzi lomwe lili ndi ana atatu.' },
    { id: 'Dogri', label: 'Dogri', text: 'લોટલોટ ડી બેલેન બેલેન એ, જેહડી ત્રણેં બચ્ચેં દી કલ્લી મા/પ્યો એ।' },
    { id: 'Marshallese', label: 'Marshallese', text: 'Lotlot de Belen ej Belen, juon jinen/jemen im eloñ jilu ajri ro nejin.' }
  ];

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(emailValue);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(passwordValue);
    setCopiedPassword(true);
    setTimeout(() => setCopiedPassword(false), 2000);
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden transition-all my-auto">
      {/* Decorative Gradient Accent for Twitch */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-purple-600 via-violet-500 to-indigo-500" />

      {/* Title Header */}
      <div className="flex items-center gap-3.5 mb-4">
        <div className="w-11 h-11 rounded-2xl bg-purple-50 dark:bg-purple-950/70 border border-purple-200 dark:border-purple-800/80 flex items-center justify-center text-purple-600 dark:text-purple-400 shadow-2xs shrink-0">
          <Tv size={22} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/80 px-2 py-0.5 rounded-md border border-purple-200 dark:border-purple-800/60">
              1st Widget
            </span>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider truncate">
              Twitch &bull; Solo Parent
            </span>
          </div>
          <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
            Solo Parent One
          </h3>
        </div>
      </div>

      {/* Description & Translations Callout */}
      <div className="mb-5 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/60 leading-relaxed space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
            DMM Modified Replay
          </p>
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
            Translations
          </span>
        </div>

        {/* Language Switcher Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
          {(['Filipino', 'Bengali', 'Chechen', 'Chichewa', 'Dogri', 'Marshallese', 'All'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setActiveLang(lang)}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeLang === lang
                  ? 'bg-purple-600 text-white shadow-2xs'
                  : 'bg-zinc-200/70 dark:bg-zinc-700/60 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-zinc-700'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        {/* Translations Content */}
        <div className="space-y-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-700/50">
          {translations
            .filter((t) => activeLang === 'All' || t.id === activeLang)
            .map((t) => (
              <div key={t.id} className="text-xs sm:text-sm">
                <span className="inline-block px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300 bg-purple-100/70 dark:bg-purple-950/80 rounded-md mr-2">
                  {t.label}
                </span>
                <span className="font-medium text-zinc-700 dark:text-zinc-200">
                  {t.text}
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* Form Fields */}
      <div className="space-y-5">
        {/* Email Field */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Email Address
          </label>
          <div className="relative flex items-center">
            <Mail size={16} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
            <input
              type="email"
              disabled
              value={emailValue}
              className="w-full pl-10 pr-12 py-2.5 text-xs sm:text-sm font-medium bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-zinc-700 dark:text-zinc-200 cursor-not-allowed select-all shadow-2xs"
            />
            <button
              type="button"
              onClick={handleCopyEmail}
              className="absolute right-2.5 p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
              title="Copy Email"
            >
              {copiedEmail ? (
                <>
                  <Check size={15} className="text-emerald-500" />
                  <span className="text-[10px] text-emerald-500 font-bold hidden sm:inline">Copied</span>
                </>
              ) : (
                <Copy size={15} />
              )}
            </button>
          </div>
        </div>

        {/* Password Field */}
        <div>
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
            Password
          </label>
          <div className="relative flex items-center">
            <Lock size={16} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
            <input
              type={showPassword ? 'text' : 'password'}
              disabled
              value={passwordValue}
              className="w-full pl-10 pr-20 py-2.5 text-xs sm:text-sm font-medium bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-zinc-700 dark:text-zinc-200 cursor-not-allowed select-all shadow-2xs"
            />
            <div className="absolute right-2 flex items-center gap-1">
              {/* Show/Hide Password Toggle Icon Button */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer"
                title={showPassword ? 'Hide Password' : 'Show Password'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>

              {/* Copy Password Icon Button */}
              <button
                type="button"
                onClick={handleCopyPassword}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
                title="Copy Password"
              >
                {copiedPassword ? (
                  <>
                    <Check size={15} className="text-emerald-500" />
                    <span className="text-[10px] text-emerald-500 font-bold hidden sm:inline">Copied</span>
                  </>
                ) : (
                  <Copy size={15} />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const getDeleteLabel = (tab: SubTab): string => {
  switch (tab) {
    case 'Videos':
      return 'Delete Videos';
    case 'Showbiz News':
      return 'Delete News';
    case 'Photos':
      return 'Delete Photos';
    case 'Polls':
      return 'Delete Polls';
    case 'Quizzes':
      return 'Delete Quiz';
    case 'Shorts':
      return 'Delete Shorts';
    case 'Products':
      return 'Delete Products';
    default:
      return 'Delete';
  }
};

export default function App() {
  const { isOnline, isSimulatedOffline, toggleSimulation } = useNetworkStatus();
  const [showCommunityStandardsModal, setShowCommunityStandardsModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Active dashboard view
  const [activeSection, setActiveSection] = useState<DashboardSection>('Home');

  // Sub-tab for Entertainment, Replay, Coding, News (Home section has no tabs)
  const [activeSubTab, setActiveSubTab] = useState<SubTab>(() => {
    if (typeof window !== 'undefined') {
      return getTabFromSearch(window.location.search) || 'Videos';
    }
    return 'Videos';
  });

  // Analytics KPI Grid detailed metrics toggle (persisted in localStorage)
  const [showDetailedMetrics, setShowDetailedMetrics] = useState<boolean>(() => {
    try {
      return localStorage.getItem('dmm_show_detailed_kpi_metrics') === 'true';
    } catch {
      return false;
    }
  });

  const toggleDetailedMetrics = useCallback(() => {
    setShowDetailedMetrics((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('dmm_show_detailed_kpi_metrics', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const handleSelectSubTab = useCallback((tab: SubTab) => {
    setSelectedItemDetail(null);
    if (tab !== activeSubTab) {
      setItemsLoading(true);
    }
    setActiveSubTab(tab);
    setSearchQuery('');
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        const slug = getTabSlug(tab);
        if (url.searchParams.get('tab') !== slug) {
          url.searchParams.set('tab', slug);
          window.history.pushState({ subTab: tab }, '', `${url.pathname}${url.search}${url.hash}`);
        }
      } catch {
        // ignore URL update errors
      }
    }
  }, [activeSubTab]);

  useEffect(() => {
    const handlePopState = () => {
      const urlTab = getTabFromSearch(window.location.search);
      if (urlTab) {
        setSelectedItemDetail(null);
        setItemsLoading(true);
        setActiveSubTab(urlTab);
        setSearchQuery('');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (activeSection === 'Solo Parent') {
      if (!SOLO_PARENT_SUB_TABS.includes(activeSubTab)) {
        setActiveSubTab('Google');
      }
    } else {
      if (SOLO_PARENT_SUB_TABS.includes(activeSubTab)) {
        setActiveSubTab('Videos');
      }
    }
  }, [activeSection]);

  // Mobile sidebar drawer state & Desktop/Tablet collapsible sidebar state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('dmm_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [accountProfileModal, setAccountProfileModal] = useState<{
    open: boolean;
    mode: 'my-profile' | 'account-info';
  }>({ open: false, mode: 'my-profile' });
  const [isLivestreamLive, setIsLivestreamLive] = useState(true);
  const [isRtmpConnected, setIsRtmpConnected] = useState(true);

  const handleToggleSidebarCollapse = useCallback(() => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('dmm_sidebar_collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  // Centralized theme state: 'light' | 'dark' | 'system'
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getStoredThemeMode());
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    resolveThemeMode(getStoredThemeMode())
  );
  const isDarkMode = resolvedTheme === 'dark';

  const setIsDarkMode = useCallback((value: boolean | ((prev: boolean) => boolean)) => {
    setThemeMode((prevMode) => {
      const currentIsDark = resolveThemeMode(prevMode) === 'dark';
      const nextDark = typeof value === 'function' ? value(currentIsDark) : value;
      return nextDark ? 'dark' : 'light';
    });
  }, []);

  // Appearance Color Theme state: 'none' | 'blue' | 'yellow' | 'green' | 'red' | 'purple' | 'pink' | 'orange'
  const [themeColor, setThemeColor] = useState<'none' | 'blue' | 'yellow' | 'green' | 'red' | 'purple' | 'pink' | 'orange'>(() => {
    try {
      const saved = localStorage.getItem('dmm_theme_color');
      if (saved && ['none', 'blue', 'yellow', 'green', 'red', 'purple', 'pink', 'orange'].includes(saved)) {
        return saved as 'none' | 'blue' | 'yellow' | 'green' | 'red' | 'purple' | 'pink' | 'orange';
      }
    } catch {
      // ignore
    }
    return 'yellow';
  });

  // State to toggle Appearance & Display Preferences submenus in Options dropdown
  const [isAppearanceMenuOpen, setIsAppearanceMenuOpen] = useState(false);
  const [isDisplayPrefsOpen, setIsDisplayPrefsOpen] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);

  // Header Options Dropdown state
  const [isHeaderOptionsOpen, setIsHeaderOptionsOpen] = useState(false);
  const headerOptionsRef = useRef<HTMLDivElement>(null);

  const handleToggleHeaderSidebar = useCallback(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) {
      setIsMobileMenuOpen((prev) => !prev);
    } else {
      handleToggleSidebarCollapse();
    }
  }, [handleToggleSidebarCollapse]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (headerOptionsRef.current && !headerOptionsRef.current.contains(event.target as Node)) {
        setIsHeaderOptionsOpen(false);
      }
    };
    if (isHeaderOptionsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isHeaderOptionsOpen]);

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isHeaderOptionsOpen) setIsHeaderOptionsOpen(false);
        if (showShortcutsModal) setShowShortcutsModal(false);
        return;
      }
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (!isTyping && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        handleToggleHeaderSidebar();
      }
    };
    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => document.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isHeaderOptionsOpen, showShortcutsModal, handleToggleHeaderSidebar]);

  useEffect(() => {
    setResolvedTheme(applyThemeToDocument(themeMode));

    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (themeMode === 'system') {
        setResolvedTheme(applyThemeToDocument('system'));
      }
    };

    const handleStorageSync = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY && isValidThemeMode(event.newValue)) {
        setThemeMode(event.newValue);
      }
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleSystemChange);
    } else if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(handleSystemChange);
    }
    window.addEventListener('storage', handleStorageSync);

    return () => {
      if (typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', handleSystemChange);
      } else if (typeof mediaQuery.removeListener === 'function') {
        mediaQuery.removeListener(handleSystemChange);
      }
      window.removeEventListener('storage', handleStorageSync);
    };
  }, [themeMode]);

  const actionButtonsRef = useRef<HTMLDivElement>(null);
  const searchDropdownRef = useRef<HTMLDivElement>(null);

  // Load recent queries and handle outside click
  useEffect(() => {
    const saved = localStorage.getItem('dmm_recent_queries');
    if (saved) setRecentQueries(JSON.parse(saved));

    const handleClickOutside = (e: MouseEvent) => {
      if (searchDropdownRef.current && !searchDropdownRef.current.contains(e.target as Node)) {
        setIsSearchDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Save recent queries on blur
  const handleSearchBlur = () => {
    if (searchQuery && !recentQueries.includes(searchQuery)) {
      const updated = [searchQuery, ...recentQueries].slice(0, 5);
      setRecentQueries(updated);
      localStorage.setItem('dmm_recent_queries', JSON.stringify(updated));
    }
  };

  useEffect(() => {
    const root = window.document.documentElement;
    root.setAttribute('data-theme-color', themeColor);
    localStorage.setItem('dmm_theme_color', themeColor);
  }, [themeColor]);

  // Create, Edit & Deleted modal states
  const [activeModal, setActiveModal] = useState<{
    type: 'create' | 'deleted' | 'edit' | 'switch-account' | 'add-account';
    item: string;
    itemToEdit?: any;
  } | null>(null);

  // Get Started Overlay Tour state
  const [isTourOpen, setIsTourOpen] = useState(false);

  // Check if new user should be guided with Get Started Tour
  useEffect(() => {
    if (currentUser && !authLoading) {
      try {
        const tourSeen = localStorage.getItem('dmm_get_started_tour_completed');
        if (!tourSeen) {
          const timer = setTimeout(() => {
            setIsTourOpen(true);
          }, 700);
          return () => clearTimeout(timer);
        }
      } catch {
        // ignore localStorage access error
      }
    }
  }, [currentUser, authLoading]);

  // Debounced resize observer for section-action-buttons
  useEffect(() => {
    const element = actionButtonsRef.current;
    if (!element) return;

    const applySpacing = () => {
      // Calculate ideal spacing based on element dimensions
      const width = element.offsetWidth;
      const isMobile = width < 640;
      // Example spacing logic
      const spacing = isMobile ? '0.75rem' : '1.5rem';
      element.style.setProperty('--action-button-gap', spacing);
    };

    const debounce = (fn: Function, ms: number) => {
      let timer: any;
      return () => {
        clearTimeout(timer);
        timer = setTimeout(fn, ms);
      };
    };

    const debouncedApply = debounce(applySpacing, 150);

    const observer = new ResizeObserver(debouncedApply);
    observer.observe(element);

    // Apply initially
    applySpacing();

    return () => {
      observer.disconnect();
    };
  }, [activeSection, activeSubTab]); // Re-run when view mode switches
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState('');
  const [tabItems, setTabItems] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  const [recentQueries, setRecentQueries] = useState<string[]>([]);
  const [selectedTagFilter, setSelectedTagFilter] = useState<string | null>(null);
  const [showTagManagerModal, setShowTagManagerModal] = useState(false);
  const [initialTagsPageTag, setInitialTagsPageTag] = useState<string | null>(null);
  const handleNavigateToTagsPage = (tag?: string) => {
    setSelectedItemDetail(null);
    setInitialTagsPageTag(tag || null);
    setActiveSection('Tags');
  };
  const [itemsLoading, setItemsLoading] = useState(true);
  const [itemsError, setItemsError] = useState<string | null>(null);
  const [itemsRetryKey, setItemsRetryKey] = useState(0);

  // View mode state per sub-tab ('card' | 'grid' | 'list') with localStorage persistence
  const [viewModesByTab, setViewModesByTab] = useState<Record<string, 'card' | 'grid' | 'list'>>(() => {
    try {
      const saved = localStorage.getItem('dmm_content_view_modes');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const currentViewMode: 'card' | 'grid' | 'list' = viewModesByTab[activeSubTab] || 'card';

  const handleSetViewMode = (mode: 'card' | 'grid' | 'list') => {
    setViewModesByTab((prev) => {
      const updated = { ...prev, [activeSubTab]: mode };
      try {
        localStorage.setItem('dmm_content_view_modes', JSON.stringify(updated));
      } catch (e) {
        console.warn('Failed to save view mode:', e);
      }
      return updated;
    });
  };

  // Bulk Edit / Multi-selection state for media feeds (Videos, Photos, Shorts, News)
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [activeBulkModal, setActiveBulkModal] = useState<'tags' | 'visibility' | 'delete' | 'print' | 'move' | null>(null);
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);

  // Feeds supporting Bulk Edit mode (Polls, Quizzes, Products, and media feeds)
  const isFeedView = ['Polls', 'Quizzes', 'Products', 'Videos', 'Photos', 'Shorts', 'Showbiz News'].includes(activeSubTab) || activeSection === 'News';
  const isArchiveDeleteOnlyFeed = ['Polls', 'Quizzes', 'Products'].includes(activeSubTab);

  // Shopping Cart state
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem('dmm_user_cart');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [showCartModal, setShowCartModal] = useState(false);
  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [ordersCount, setOrdersCount] = useState<number>(0);
  const [showCollaborationInvitesModal, setShowCollaborationInvitesModal] = useState(false);
  const [incomingCollabInvites, setIncomingCollabInvites] = useState<CollaborationInvite[]>([]);
  const [dismissedCollabBanner, setDismissedCollabBanner] = useState(false);

  const pendingCollabInvites = useMemo(
    () => incomingCollabInvites.filter((inv) => inv.status === 'Pending'),
    [incomingCollabInvites]
  );
  const acceptedCollabCount = useMemo(
    () => incomingCollabInvites.filter((inv) => inv.status === 'Accepted').length,
    [incomingCollabInvites]
  );

  useEffect(() => {
    if (!currentUser) {
      setIncomingCollabInvites([]);
      return;
    }
    let mounted = true;
    const syncInvites = async () => {
      const { incoming } = await loadCollaborationInvitesForUser(
        currentUser.uid,
        currentUser.email
      );
      if (mounted) {
        setIncomingCollabInvites(incoming);
      }
    };
    syncInvites();
    const onUpdated = () => {
      syncInvites();
    };
    window.addEventListener('collaborations_updated', onUpdated);
    return () => {
      mounted = false;
      window.removeEventListener('collaborations_updated', onUpdated);
    };
  }, [currentUser?.uid, currentUser?.email]);
  const [localProductClicks, setLocalProductClicks] = useState<number>(() => {
    try {
      const val = localStorage.getItem('dmm_product_clicks_count');
      return val ? parseInt(val, 10) : 0;
    } catch {
      return 0;
    }
  });

  const handleRecordProductClick = (_productId?: string) => {
    try {
      const next = (localProductClicks || 0) + 1;
      setLocalProductClicks(next);
      localStorage.setItem('dmm_product_clicks_count', String(next));
      window.dispatchEvent(new Event('dmm-product-click'));
    } catch (e) {
      console.warn('Failed to persist product click:', e);
    }
  };

  useEffect(() => {
    const handleSyncClick = () => {
      try {
        const val = localStorage.getItem('dmm_product_clicks_count');
        if (val) setLocalProductClicks(parseInt(val, 10));
      } catch {
        // ignore
      }
    };
    window.addEventListener('dmm-product-click', handleSyncClick);
    return () => window.removeEventListener('dmm-product-click', handleSyncClick);
  }, []);

  // Sync cart items with localStorage and window custom events
  useEffect(() => {
    const syncCart = () => {
      try {
        const raw = localStorage.getItem('dmm_user_cart');
        setCartItems(raw ? JSON.parse(raw) : []);
      } catch {
        setCartItems([]);
      }
    };
    const handleOpenCart = () => {
      syncCart();
      setShowCartModal(true);
    };
    window.addEventListener('dmm-cart-updated', syncCart);
    window.addEventListener('dmm-open-cart', handleOpenCart);
    window.addEventListener('storage', syncCart);
    return () => {
      window.removeEventListener('dmm-cart-updated', syncCart);
      window.removeEventListener('dmm-open-cart', handleOpenCart);
      window.removeEventListener('storage', syncCart);
    };
  }, []);

  // Sync orders count with Firestore and localStorage
  useEffect(() => {
    let unsubscribe = () => {};

    const syncLocalOrdersCount = () => {
      try {
        let count = 0;
        if (currentUser?.uid) {
          const userOrdersRaw = localStorage.getItem(`dmm_local_orders_${currentUser.uid}`);
          if (userOrdersRaw) {
            count += (JSON.parse(userOrdersRaw) || []).length;
          }
        }
        const genericRaw = localStorage.getItem('dmm_user_orders');
        if (genericRaw) {
          const genericList = JSON.parse(genericRaw) || [];
          count = Math.max(count, genericList.length);
        }
        setOrdersCount(count);
      } catch {
        // ignore
      }
    };

    if (currentUser?.uid) {
      try {
        const ordersRef = collection(db, 'users', currentUser.uid, 'orders');
        unsubscribe = onSnapshot(
          ordersRef,
          (snapshot) => {
            setOrdersCount(snapshot.size);
          },
          () => {
            syncLocalOrdersCount();
          }
        );
      } catch {
        syncLocalOrdersCount();
      }
    } else {
      syncLocalOrdersCount();
    }

    const handleOrdersSync = () => {
      syncLocalOrdersCount();
    };
    const handleOpenOrders = () => {
      syncLocalOrdersCount();
      setShowOrdersModal(true);
    };

    window.addEventListener('dmm-order-placed', handleOrdersSync);
    window.addEventListener('dmm-open-orders', handleOpenOrders);
    window.addEventListener('storage', handleOrdersSync);

    return () => {
      unsubscribe();
      window.removeEventListener('dmm-order-placed', handleOrdersSync);
      window.removeEventListener('dmm-open-orders', handleOpenOrders);
      window.removeEventListener('storage', handleOrdersSync);
    };
  }, [currentUser?.uid]);

  const totalCartCount = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
  }, [cartItems]);

  const handleUpdateCart: React.Dispatch<React.SetStateAction<CartItem[]>> = (updater) => {
    setCartItems((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem('dmm_user_cart', JSON.stringify(next));
        window.dispatchEvent(new Event('dmm-cart-updated'));
      } catch (e) {
        console.warn('Failed to save cart:', e);
      }
      return next;
    });
  };

  // Compute unique available tags with counts for the active tabItems
  const availableTags = useMemo(() => {
    const map = new Map<string, number>();
    tabItems.forEach((item) => {
      if (Array.isArray(item.tags)) {
        item.tags.forEach((tag: string) => {
          const cleaned = typeof tag === 'string' ? tag.trim().replace(/^#/, '') : '';
          if (cleaned) {
            map.set(cleaned, (map.get(cleaned) || 0) + 1);
          }
        });
      }
    });
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [tabItems]);

  // Filter tabItems based on tag filter, search query (title or tag match), and archive status
  const filteredTabItems = useMemo(() => {
    return tabItems.filter((item) => {
      // If viewing Archives, only show archived items. If viewing normal feeds, exclude archived items.
      if (activeSection === 'Archives' && !item.isArchived) {
        return false;
      }
      if (activeSection !== 'Archives' && item.isArchived) {
        return false;
      }

      // 1. Tag filter matching
      if (selectedTagFilter) {
        const itemTags: string[] = Array.isArray(item.tags)
          ? item.tags.map((t: string) => (typeof t === 'string' ? t.trim().replace(/^#/, '').toLowerCase() : ''))
          : [];
        const matchesTag = itemTags.includes(selectedTagFilter.toLowerCase());
        if (!matchesTag) return false;
      }

      // 2. Search query matching (matches title, description, category, author, question, and tags)
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const titleMatch = (item.title || item.name || '').toLowerCase().includes(q);
      const descMatch = (item.description || item.content || item.summary || '').toLowerCase().includes(q);
      const categoryMatch = (item.category || item.section || '').toLowerCase().includes(q);
      const authorMatch = (item.author || item.creatorName || item.createdByEmail || '').toLowerCase().includes(q);
      const questionMatch = (item.question || '').toLowerCase().includes(q);
      const tagMatch = Array.isArray(item.tags) && item.tags.some((t: string) =>
        (typeof t === 'string' ? t.toLowerCase() : '').includes(q)
      );
      return titleMatch || descMatch || categoryMatch || authorMatch || questionMatch || tagMatch;
    });
  }, [tabItems, selectedTagFilter, searchQuery, activeSection]);

  const [sortBy, setSortBy] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('dmm_content_sort_by');
      if (saved === 'name-asc') return 'title-asc';
      if (saved === 'name-desc') return 'title-desc';
      if (saved === 'time-desc') return 'recently-updated';
      if (saved === 'time-asc') return 'date-asc';
      if (saved) return saved;
    } catch {}
    return 'date-desc';
  });

  const handleSetSortBy = useCallback((nextSort: string) => {
    setSortBy(nextSort);
    try {
      localStorage.setItem('dmm_content_sort_by', nextSort);
    } catch {}
  }, []);

  const sortedTabItems = useMemo(() => {
    const getItemTimestamp = (val: any): number => {
      if (!val) return 0;
      if (typeof val === 'number') return val;
      if (typeof val?.toMillis === 'function') return val.toMillis();
      if (typeof val?.seconds === 'number') return val.seconds * 1000;
      const parsed = new Date(val).getTime();
      return Number.isNaN(parsed) ? 0 : parsed;
    };

    const list = [...filteredTabItems];
    list.sort((a, b) => {
      const createdA = getItemTimestamp(a.createdAt || a.date || a.timestamp || a.updatedAt);
      const createdB = getItemTimestamp(b.createdAt || b.date || b.timestamp || b.updatedAt);
      const updatedA = getItemTimestamp(a.updatedAt || a.lastEditedAt || a.createdAt || a.date);
      const updatedB = getItemTimestamp(b.updatedAt || b.lastEditedAt || b.createdAt || b.date);
      const publishedA = getItemTimestamp(a.publishedAt || a.date || a.createdAt || a.timestamp);
      const publishedB = getItemTimestamp(b.publishedAt || b.date || b.createdAt || b.timestamp);
      const nameA = String(a.title || a.name || '').trim().toLowerCase();
      const nameB = String(b.title || b.name || '').trim().toLowerCase();
      const priceA = Number(a.price || a.pricing || 0);
      const priceB = Number(b.price || b.pricing || 0);

      switch (sortBy) {
        case 'date-asc':
          return createdA - createdB;
        case 'date-desc':
          return createdB - createdA;
        case 'title-asc':
        case 'name-asc':
          return nameA.localeCompare(nameB);
        case 'title-desc':
        case 'name-desc':
          return nameB.localeCompare(nameA);
        case 'recently-updated':
        case 'time-desc':
          return updatedB - updatedA;
        case 'recently-published':
          return publishedB - publishedA;
        case 'time-asc':
          return createdA - createdB;
        case 'price-asc':
          return priceA - priceB;
        case 'price-desc':
          return priceB - priceA;
        default:
          return createdB - createdA;
      }
    });
    return list;
  }, [filteredTabItems, sortBy]);

  const [selectedItemDetail, setSelectedItemDetail] = useState<any | null>(null);

  useEffect(() => {
    setSelectedItemDetail(null);
  }, [activeSection, activeSubTab]);

  useEffect(() => {
    if (!selectedItemDetail?.id) return;
    const updated = tabItems.find((it) => it.id === selectedItemDetail.id);
    if (updated && updated !== selectedItemDetail) {
      setSelectedItemDetail(updated);
    }
  }, [tabItems]);

  const [showRulesModal, setShowRulesModal] = useState(false);
  const [hasFirestorePermissionError, setHasFirestorePermissionError] = useState(false);

  // Settings profile states
  const [settingsDisplayName, setSettingsDisplayName] = useState('');
  const [settingsUsername, setSettingsUsername] = useState('');
  const [settingsPhotoURL, setSettingsPhotoURL] = useState('');
  const [settingsLanguage, setSettingsLanguage] = useState<AppLanguage>(() => {
    try {
      const stored = localStorage.getItem('dmm_app_language');
      if (stored && ['Default Language', 'English', 'Tagalog', 'Cebuano', 'Ilocano', 'Pangasinan'].includes(stored)) {
        return stored as AppLanguage;
      }
    } catch (_) {}
    return 'Default Language';
  });
  const [settingsBillingStreet, setSettingsBillingStreet] = useState('');
  const [settingsBillingCity, setSettingsBillingCity] = useState('');
  const [settingsBillingState, setSettingsBillingState] = useState('');
  const [settingsBillingPostalCode, setSettingsBillingPostalCode] = useState('');
  const [settingsBillingCountry, setSettingsBillingCountry] = useState('');
  const [settingsCardholderName, setSettingsCardholderName] = useState('');
  const [settingsCardNumber, setSettingsCardNumber] = useState('');
  const [settingsExpiry, setSettingsExpiry] = useState('');
  const [settingsCvv, setSettingsCvv] = useState('');
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [paymentTouched, setPaymentTouched] = useState({
    cardNumber: false,
    expiry: false,
    cvv: false
  });

  // Profile Picture History state & handlers
  const [showPhotoHistoryModal, setShowPhotoHistoryModal] = useState(false);
  const [photoHistory, setPhotoHistory] = useState<ProfilePictureHistoryItem[]>([]);
  const [lastPhotoUpdateAt, setLastPhotoUpdateAt] = useState<string | null>(() => {
    try {
      const u = auth.currentUser?.uid;
      if (u) return localStorage.getItem(`dmm_last_photo_update_${u}`) || null;
    } catch (_) {}
    return null;
  });

  const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
  const lastPhotoUpdateMs = lastPhotoUpdateAt ? new Date(lastPhotoUpdateAt).getTime() : 0;
  const photoTimeDiff = lastPhotoUpdateAt ? Date.now() - lastPhotoUpdateMs : ONE_YEAR_MS + 1000;
  const isPhotoLocked = lastPhotoUpdateAt ? photoTimeDiff < ONE_YEAR_MS : false;
  const nextAllowedPhotoDate = lastPhotoUpdateAt ? new Date(lastPhotoUpdateMs + ONE_YEAR_MS) : null;
  const nextAllowedPhotoDateFormatted = nextAllowedPhotoDate
    ? nextAllowedPhotoDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '';
  const daysUntilNextPhotoEdit = nextAllowedPhotoDate
    ? Math.max(1, Math.ceil((nextAllowedPhotoDate.getTime() - Date.now()) / (24 * 60 * 60 * 1000)))
    : 0;

  const handleSimulateYearPassed = () => {
    setLastPhotoUpdateAt(null);
    if (currentUser) {
      localStorage.removeItem(`dmm_last_photo_update_${currentUser.uid}`);
      setDoc(doc(db, 'users', currentUser.uid), { lastPhotoUpdateAt: null }, { merge: true }).catch(() => {});
    }
    setActionNotice('Profile picture edit limit unlocked! You can now update your picture.');
    setTimeout(() => setActionNotice(''), 3000);
  };

  // Full Name and Username 100-Day Edit Policy state & handlers
  const [lastProfileNameUpdateAt, setLastProfileNameUpdateAt] = useState<string | null>(() => {
    try {
      const u = auth.currentUser?.uid;
      if (u) return localStorage.getItem(`dmm_last_name_update_${u}`) || null;
    } catch (_) {}
    return null;
  });

  const ONE_HUNDRED_DAYS_MS = 100 * 24 * 60 * 60 * 1000;
  const lastProfileNameUpdateMs = lastProfileNameUpdateAt ? new Date(lastProfileNameUpdateAt).getTime() : 0;
  const profileNameTimeDiff = lastProfileNameUpdateAt ? Date.now() - lastProfileNameUpdateMs : ONE_HUNDRED_DAYS_MS + 1000;
  const isProfileNameLocked = lastProfileNameUpdateAt ? profileNameTimeDiff < ONE_HUNDRED_DAYS_MS : false;
  const nextAllowedProfileNameDate = lastProfileNameUpdateAt ? new Date(lastProfileNameUpdateMs + ONE_HUNDRED_DAYS_MS) : null;
  const nextAllowedProfileNameDateFormatted = nextAllowedProfileNameDate
    ? nextAllowedProfileNameDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '';
  const daysUntilNextProfileNameEdit = nextAllowedProfileNameDate
    ? Math.max(1, Math.ceil((nextAllowedProfileNameDate.getTime() - Date.now()) / (24 * 60 * 60 * 1000)))
    : 0;

  const handleSimulate100DaysPassed = () => {
    setLastProfileNameUpdateAt(null);
    if (currentUser) {
      localStorage.removeItem(`dmm_last_name_update_${currentUser.uid}`);
      setDoc(doc(db, 'users', currentUser.uid), { lastProfileNameUpdateAt: null }, { merge: true }).catch(() => {});
    }
    setActionNotice('Name & Username edit limit unlocked! You can now change your Full Name and Username.');
    setTimeout(() => setActionNotice(''), 3000);
  };

  useEffect(() => {
    if (currentUser) {
      try {
        const localSaved = localStorage.getItem(`dmm_avatar_history_${currentUser.uid}`);
        if (localSaved) {
          const parsed = JSON.parse(localSaved);
          if (Array.isArray(parsed)) {
            setPhotoHistory(parsed);
          }
        }
      } catch (_) {}
    }
  }, [currentUser]);

  const addToPhotoHistory = (newPhotoURL: string) => {
    if (!newPhotoURL || !currentUser) return;

    setPhotoHistory((prev) => {
      const exists = prev.some((item) => item.url === newPhotoURL);
      if (exists) return prev;

      const newItem: ProfilePictureHistoryItem = {
        id: Date.now().toString(),
        url: newPhotoURL,
        uploadedAt: new Date().toISOString()
      };
      const updated = [newItem, ...prev];

      try {
        localStorage.setItem(`dmm_avatar_history_${currentUser.uid}`, JSON.stringify(updated));
      } catch (_) {}

      setDoc(doc(db, 'users', currentUser.uid), { avatarHistory: updated }, { merge: true }).catch(() => {});

      return updated;
    });
  };

  const handleDeletePhotoFromHistory = (id: string) => {
    if (!currentUser) return;
    setPhotoHistory((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem(`dmm_avatar_history_${currentUser.uid}`, JSON.stringify(updated));
      } catch (_) {}
      setDoc(doc(db, 'users', currentUser.uid), { avatarHistory: updated }, { merge: true }).catch(() => {});
      return updated;
    });
  };

  const handleClearPhotoHistory = () => {
    if (!currentUser) return;
    setPhotoHistory([]);
    try {
      localStorage.removeItem(`dmm_avatar_history_${currentUser.uid}`);
    } catch (_) {}
    setDoc(doc(db, 'users', currentUser.uid), { avatarHistory: [] }, { merge: true }).catch(() => {});
  };

  const paymentValidation = useMemo(() => {
    const brand = getCardBrand(settingsCardNumber);
    const rawCard = settingsCardNumber.replace(/\D/g, '');
    const rawCvv = settingsCvv.replace(/\D/g, '');

    let cardError: string | null = null;
    let cardValid = false;
    if (rawCard.length > 0) {
      const requiredDigits = brand === 'amex' ? 15 : 16;
      if (rawCard.length < 13) {
        cardError = `Card number must be ${brand === 'amex' ? '15 digits' : '16 digits'}`;
      } else if (rawCard.length < requiredDigits && rawCard.length < 16) {
        cardError = `Incomplete card number (${rawCard.length}/${requiredDigits} digits)`;
      } else if (!isValidLuhnCard(rawCard)) {
        cardError = 'Invalid card number checksum';
      } else {
        cardValid = true;
      }
    }

    let expiryError: string | null = null;
    let expiryValid = false;
    if (settingsExpiry.trim().length > 0) {
      if (settingsExpiry.trim().length < 5 || !settingsExpiry.includes('/')) {
        expiryError = 'Format must be MM/YY';
      } else {
        const [mmStr, yyStr] = settingsExpiry.trim().split('/');
        const mm = parseInt(mmStr, 10);
        const yy = parseInt(yyStr, 10);
        if (isNaN(mm) || mm < 1 || mm > 12) {
          expiryError = 'Month must be 01-12';
        } else if (isNaN(yy) || yyStr.length !== 2) {
          expiryError = 'Year must be 2 digits (YY)';
        } else {
          const now = new Date();
          const currentYear = now.getFullYear() % 100;
          const currentMonth = now.getMonth() + 1;
          if (yy < currentYear || (yy === currentYear && mm < currentMonth)) {
            expiryError = 'Card has expired';
          } else if (yy > currentYear + 30) {
            expiryError = 'Invalid expiration year';
          } else {
            expiryValid = true;
          }
        }
      }
    }

    let cvvError: string | null = null;
    let cvvValid = false;
    if (rawCvv.length > 0) {
      const expectedLen = brand === 'amex' ? 4 : 3;
      if (rawCvv.length < expectedLen) {
        cvvError = `CVV must be ${expectedLen} digits${brand === 'amex' ? ' for Amex' : ''}`;
      } else if (rawCvv.length > expectedLen && brand !== 'amex') {
        cvvError = 'CVV must be 3 digits';
      } else {
        cvvValid = true;
      }
    }

    return {
      brand,
      cardError,
      cardValid,
      expiryError,
      expiryValid,
      cvvError,
      cvvValid,
      hasAnyError: !!(cardError || expiryError || cvvError)
    };
  }, [settingsCardNumber, settingsExpiry, settingsCvv]);

  // Synchronize settings states when currentUser or currentUserProfile loaded
  useEffect(() => {
    if (currentUser) {
      setSettingsDisplayName(currentUserProfile?.fullName || currentUser.displayName || '');
      setSettingsUsername(currentUserProfile?.username || '');
      setSettingsPhotoURL(currentUserProfile?.photoURL || '');
      setSettingsBillingStreet(currentUserProfile?.billingAddress?.street || '');
      setSettingsBillingCity(currentUserProfile?.billingAddress?.city || '');
      setSettingsBillingState(currentUserProfile?.billingAddress?.state || '');
      setSettingsBillingPostalCode(currentUserProfile?.billingAddress?.postalCode || '');
      setSettingsBillingCountry(currentUserProfile?.billingAddress?.country || '');
      setSettingsCardholderName(currentUserProfile?.paymentMethod?.cardholderName || '');
      setSettingsCardNumber(currentUserProfile?.paymentMethod?.cardNumber || '');
      setSettingsExpiry(currentUserProfile?.paymentMethod?.expiry || '');
      setSettingsCvv(currentUserProfile?.paymentMethod?.cvv || '');
      if (currentUserProfile?.language && ['Default Language', 'English', 'Tagalog', 'Cebuano', 'Ilocano', 'Pangasinan'].includes(currentUserProfile.language)) {
        setSettingsLanguage(currentUserProfile.language as AppLanguage);
      }
    }
  }, [currentUser, currentUserProfile]);
  const [quotaCounts, setQuotaCounts] = useState({
    videos: 0,
    news: 0,
    photos: 0,
    polls: 0,
    quiz: 0,
    shorts: 0,
    products: 0,
    shopping: 0,
    pages: 0,
    events: 0
  });
  const [quotaSizes, setQuotaSizes] = useState({
    videos: 0,
    news: 0,
    photos: 0,
    polls: 0,
    quiz: 0,
    shorts: 0,
    products: 0,
    shopping: 0,
    pages: 0,
    events: 0
  });

  const [allCategoriesItems, setAllCategoriesItems] = useState<Record<string, any[]>>({
    videos: [],
    showbizNews: [],
    photos: [],
    polls: [],
    quiz: [],
    shorts: [],
    products: [],
    pages: [],
    events: []
  });

  const [homeFeedLoading, setHomeFeedLoading] = useState<boolean>(true);
  const [homeFeedError, setHomeFeedError] = useState<string | null>(null);
  const [homeFeedRetryKey, setHomeFeedRetryKey] = useState<number>(0);

  const [trafficPoints, setTrafficPoints] = useState<number[]>([150, 280, 190, 390, 320, 480, 610]);

  const [firestoreOverallMetrics, setFirestoreOverallMetrics] = useState<any>(null);

  const [activeQuotaTier, setActiveQuotaTier] = useState<QuotaTierName>(() => {
    try {
      const saved = localStorage.getItem('dmm_active_quota_tier');
      if (
        saved &&
        ['Free', 'Bronze', 'Silver', 'Ruby', 'Gold', 'Diamond', 'Platinum', 'Sapphire', 'Emerald', 'Amethyst', 'Pearl', 'Obsidian', 'Titanium'].includes(saved)
      ) {
        return saved as QuotaTierName;
      }
    } catch {}
    return 'Free';
  });

  const [authoritativeQuotaStatus, setAuthoritativeQuotaStatus] = useState<CachedAuthoritativeQuotaState | null>(() =>
    readCachedAuthoritativeQuotaState(auth.currentUser?.uid)
  );
  const [quotaStateRevision, setQuotaStateRevision] = useState<number>(0);

  const handleSelectTier = (tier: QuotaTierName) => {
    setActiveQuotaTier(tier);
    try {
      localStorage.setItem('dmm_active_quota_tier', tier);
    } catch {}
    if (currentUser) {
      void updatePlanWithBackend(tier)
        .then((status) => {
          if (status) {
            setAuthoritativeQuotaStatus(status);
            setQuotaStateRevision((r) => r + 1);
          }
        })
        .catch((err) => {
          console.warn('Quota plan backend sync warning:', err);
        });
    }
    setActionNotice(`Quota tier successfully updated to ${tier}! Storage and item limits updated.`);
  };

  const getCategoryKeyForSubTab = (subTab: string): 'videos' | 'news' | 'photos' | 'polls' | 'quiz' | 'shorts' | 'products' => {
    if (subTab === 'Videos') return 'videos';
    if (subTab === 'Showbiz News' || subTab === 'News') return 'news';
    if (subTab === 'Photos') return 'photos';
    if (subTab === 'Polls') return 'polls';
    if (subTab === 'Quiz') return 'quiz';
    if (subTab === 'Shorts') return 'shorts';
    if (subTab === 'Products') return 'products';
    return 'videos';
  };

  const handleCreateClick = () => {
    checkAndAutoResetQuota(quotaCounts, quotaSizes);
    const catKey = getCategoryKeyForSubTab(activeSubTab);
    if (isQuotaLimitExceeded(quotaCounts, activeQuotaTier, catKey)) {
      const resetDate = authoritativeQuotaStatus?.nextResetAt
        ? new Date(authoritativeQuotaStatus.nextResetAt)
        : getQuotaResetDate();
      const formattedDate = resetDate.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
      const formattedTime = resetDate.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
      setActionNotice(`Quota Limit Exceeded. Please upgrade your plan or wait for the automatic monthly quota reset on ${formattedDate} at ${formattedTime}.`);
      return;
    }
    setActiveModal({ type: 'create', item: getItemLabel(activeSubTab) });
  };

  // Change Email State
  const [newEmailInput, setNewEmailInput] = useState('');
  const [emailCurrentPassword, setEmailCurrentPassword] = useState('');
  const [emailMsg, setEmailMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [emailLoading, setEmailLoading] = useState(false);

  // Change Password State
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [passwordCurrentPassword, setPasswordCurrentPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [resetEmailSending, setResetEmailSending] = useState(false);

  // Deactivate/Delete Account State
  const [deactivatePassword, setDeactivatePassword] = useState('');
  const [deletionReason, setDeletionReason] = useState('');
  const [deactivateMsg, setDeactivateMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [deactivateLoading, setDeactivateLoading] = useState(false);
  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
  const [deletionScheduledData, setDeletionScheduledData] = useState<{
    scheduledAt: any;
    deletionDate: any;
    reason?: string;
  } | null>(null);
  const [isDeactivated, setIsDeactivated] = useState(false);
  const [showDeactivateSection, setShowDeactivateSection] = useState(false);
  const [deactivateReasonInput, setDeactivateReasonInput] = useState('');

  const handleDeactivateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deactivateLoading) return;
    setDeactivateMsg(null);
    const user = auth.currentUser;
    if (!user || !user.email) {
      setDeactivateMsg({ type: 'error', text: 'User session not found.' });
      return;
    }
    if (!deactivatePassword.trim()) {
      setDeactivateMsg({ type: 'error', text: 'Please enter your password to confirm.' });
      return;
    }
    if (!deactivateReasonInput.trim()) {
      setDeactivateMsg({ type: 'error', text: 'Please provide a reason for deactivating your account.' });
      return;
    }

    setDeactivateLoading(true);
    try {
      const credential = EmailAuthProvider.credential(user.email, deactivatePassword.trim());
      await reauthenticateWithCredential(user, credential);
      
      await setDoc(doc(db, 'users', user.uid), {
        isDeactivated: true,
        deactivationReason: deactivateReasonInput.trim(),
        deactivatedAt: serverTimestamp()
      }, { merge: true });

      setShowDeactivateSection(false);
      setDeactivatePassword('');
      setDeactivateReasonInput('');
      setDeactivateMsg({ type: 'success', text: 'Your account has been deactivated. You can reactivate it anytime by logging back in.' });
      setActionNotice('Your account has been deactivated. You can reactivate it by logging in again.');
      setTimeout(() => setActionNotice(''), 4000);
    } catch (err: any) {
      console.warn('Deactivate account notice:', err?.code || err?.message);
      const code = err?.code || '';
      let msg = 'Failed to deactivate account.';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials') {
        msg = 'Incorrect password. Please check your password and try again.';
      } else if (code === 'auth/too-many-requests') {
        msg = 'Too many attempts. Please wait a moment and try again.';
      } else if (err?.message) {
        msg = err.message;
      }
      setDeactivateMsg({ type: 'error', text: msg });
    } finally {
      setDeactivateLoading(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deactivateLoading) return;
    setDeactivateMsg(null);
    const user = auth.currentUser;
    if (!user || !user.email) {
      setDeactivateMsg({ type: 'error', text: 'User session not found.' });
      return;
    }
    if (!deactivatePassword.trim()) {
      setDeactivateMsg({ type: 'error', text: 'Please enter your password to confirm.' });
      return;
    }
    if (!deletionReason.trim()) {
      setDeactivateMsg({ type: 'error', text: 'Please provide a reason for deleting your account.' });
      return;
    }

    setDeactivateLoading(true);
    try {
      // Step 1: Re-authenticate
      const credential = EmailAuthProvider.credential(user.email, deactivatePassword.trim());
      await reauthenticateWithCredential(user, credential);
      
      // Step 2: Schedule deletion in Firestore (100 days from now)
      const now = new Date();
      const deletionDate = new Date();
      deletionDate.setDate(now.getDate() + 100);

      await setDoc(doc(db, 'users', user.uid), {
        deletionScheduledAt: serverTimestamp(),
        deletionDate: deletionDate,
        deletionReason: deletionReason.trim()
      }, { merge: true });

      setShowDeactivateConfirm(false);
      setDeactivatePassword('');
      setDeletionReason('');
      setDeactivateMsg({ type: 'success', text: 'Account deletion scheduled. You can cancel within 100 days by logging back in.' });

      // Step 3: Log out and show notice
      await signOut(auth);
      setActiveTab('login');
      setActionNotice('Account deletion scheduled in 100 days.');
    } catch (err: any) {
      console.warn('Delete account notice:', err?.code || err?.message);
      const code = err?.code || '';
      let msg = 'Failed to schedule account deletion.';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials') {
        msg = 'Incorrect password. Please check your password and try again.';
      } else if (code === 'auth/too-many-requests') {
        msg = 'Too many attempts. Please try again later.';
      } else if (err?.message) {
        msg = err.message;
      }
      setDeactivateMsg({ type: 'error', text: msg });
    } finally {
      setDeactivateLoading(false);
    }
  };

  const handleRestoreAccount = async () => {
    const user = auth.currentUser;
    if (!user) return;
    
    setDeactivateLoading(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        deletionScheduledAt: deleteField(),
        deletionDate: deleteField(),
        deletionReason: deleteField()
      });
      setDeletionScheduledData(null);
      setActionNotice('Account restored successfully!');
    } catch (err: any) {
      console.error('Failed to restore account:', err);
      alert('Failed to restore account. Please try again or contact support.');
    } finally {
      setDeactivateLoading(false);
    }
  };

  const handleSendResetEmail = async () => {
    const targetEmail = auth.currentUser?.email || currentUser?.email;
    if (!targetEmail) {
      setPasswordMsg({ type: 'error', text: 'No user email found to send reset link.' });
      return;
    }
    setResetEmailSending(true);
    setPasswordMsg(null);
    try {
      await sendPasswordResetEmail(auth, targetEmail.trim());
      setPasswordMsg({
        type: 'success',
        text: `Password reset link sent to ${targetEmail}! Check your inbox to create a new password.`
      });
    } catch (err: any) {
      console.warn('Password reset email notice:', err?.code || err?.message);
      const code = err?.code || '';
      let msg = 'Failed to send password reset email. Please try again.';
      if (code === 'auth/too-many-requests') {
        msg = 'Too many attempts. Please wait a few moments and try again.';
      }
      setPasswordMsg({ type: 'error', text: msg });
    } finally {
      setResetEmailSending(false);
    }
  };

  const [currentEmailVerificationSending, setCurrentEmailVerificationSending] = useState(false);

  const handleSendCurrentEmailVerification = async () => {
    const user = auth.currentUser;
    if (!user || !user.email) {
      setEmailMsg({ type: 'error', text: 'No user session found.' });
      return;
    }
    setCurrentEmailVerificationSending(true);
    try {
      await sendEmailVerification(user);
      setEmailMsg({
        type: 'success',
        text: `Verification link sent to ${user.email}! Please check your inbox (and spam folder) to verify.`
      });
    } catch (err: any) {
      console.warn('Current email verification notice:', err?.code || err?.message);
      let msg = 'Failed to send verification email.';
      if (err?.code === 'auth/too-many-requests') {
        msg = 'Too many requests. Please wait a few moments before trying again.';
      }
      setEmailMsg({ type: 'error', text: msg });
    } finally {
      setCurrentEmailVerificationSending(false);
    }
  };

  const handleSettingsCardNumberInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    const brand = getCardBrand(raw);
    const maxDigits = brand === 'amex' ? 15 : 16;
    const truncated = raw.slice(0, maxDigits);

    let formatted = '';
    if (brand === 'amex') {
      if (truncated.length > 10) {
        formatted = `${truncated.slice(0, 4)} ${truncated.slice(4, 10)} ${truncated.slice(10)}`;
      } else if (truncated.length > 4) {
        formatted = `${truncated.slice(0, 4)} ${truncated.slice(4)}`;
      } else {
        formatted = truncated;
      }
    } else {
      const chunks = truncated.match(/.{1,4}/g);
      formatted = chunks ? chunks.join(' ') : truncated;
    }

    setSettingsCardNumber(formatted);
    setPaymentTouched(prev => ({ ...prev, cardNumber: true }));
  };

  const handleSettingsExpiryInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const rawDigits = val.replace(/\D/g, '').slice(0, 4);

    if (rawDigits.length === 0) {
      setSettingsExpiry('');
      setPaymentTouched(prev => ({ ...prev, expiry: true }));
      return;
    }

    let formatted = rawDigits;
    if (rawDigits.length === 1) {
      const firstDigit = parseInt(rawDigits, 10);
      if (firstDigit >= 2 && firstDigit <= 9) {
        formatted = `0${firstDigit}/`;
      }
    } else if (rawDigits.length >= 2) {
      let month = parseInt(rawDigits.slice(0, 2), 10);
      if (month < 1) month = 1;
      if (month > 12) month = 12;
      const monthStr = month < 10 ? `0${month}` : `${month}`;
      const yearStr = rawDigits.slice(2);
      formatted = yearStr ? `${monthStr}/${yearStr}` : `${monthStr}/`;
    }

    setSettingsExpiry(formatted);
    setPaymentTouched(prev => ({ ...prev, expiry: true }));
  };

  const handleSettingsCvvInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    const brand = getCardBrand(settingsCardNumber);
    const maxLen = brand === 'amex' ? 4 : 4;
    setSettingsCvv(raw.slice(0, maxLen));
    setPaymentTouched(prev => ({ ...prev, cvv: true }));
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    const dName = settingsDisplayName.trim();
    const uName = settingsUsername.trim();
    if (!dName) {
      setActionNotice('Display Name cannot be empty.');
      return;
    }

    const nameOrUsernameChanged =
      dName !== (currentUserProfile?.fullName || '') ||
      uName !== (currentUserProfile?.username || '');

    if (nameOrUsernameChanged && isProfileNameLocked) {
      setActionNotice(`Full Name and Username can only be updated once every 100 days. Next edit available: ${nextAllowedProfileNameDateFormatted} (${daysUntilNextProfileNameEdit} days remaining).`);
      return;
    }

    // Check payment validation if any card field is provided
    const hasCardNumber = settingsCardNumber.trim().length > 0;
    const hasExpiry = settingsExpiry.trim().length > 0;
    const hasCvv = settingsCvv.trim().length > 0;

    if (hasCardNumber || hasExpiry || hasCvv) {
      setPaymentTouched({ cardNumber: true, expiry: true, cvv: true });
      if (paymentValidation.hasAnyError) {
        setActionNotice('Please fix payment method validation errors before saving.');
        return;
      }
      if (!hasCardNumber || !hasExpiry || !hasCvv) {
        setActionNotice('Please complete all payment fields (Card Number, Expiration, CVV).');
        return;
      }
    }

    setIsSavingSettings(true);
    try {
      // Update Firebase Auth Profile (Display Name only to avoid Photo URL length limit errors)
      const liveAuthUser = auth.currentUser;
      const targetUser = (liveAuthUser && typeof liveAuthUser.getIdToken === 'function')
        ? liveAuthUser
        : (currentUser && typeof (currentUser as any).getIdToken === 'function')
        ? currentUser
        : null;

      if (targetUser) {
        try {
          await updateProfile(targetUser, {
            displayName: dName
          });
        } catch (authErr) {
          console.warn('Could not update Firebase Auth displayName directly, proceeding with Firestore sync:', authErr);
        }
      }

      const billingAddressObj = {
        street: settingsBillingStreet.trim(),
        city: settingsBillingCity.trim(),
        state: settingsBillingState.trim(),
        postalCode: settingsBillingPostalCode.trim(),
        country: settingsBillingCountry.trim()
      };

      const paymentMethodObj = {
        cardholderName: settingsCardholderName.trim(),
        cardNumber: settingsCardNumber.trim(),
        expiry: settingsExpiry.trim(),
        cvv: settingsCvv.trim()
      };

      const photoChanged = settingsPhotoURL !== (currentUserProfile?.photoURL || '');
      const nowIso = new Date().toISOString();

      if (settingsPhotoURL) {
        addToPhotoHistory(settingsPhotoURL);
      }

      if (photoChanged && settingsPhotoURL) {
        setLastPhotoUpdateAt(nowIso);
        try {
          localStorage.setItem(`dmm_last_photo_update_${currentUser.uid}`, nowIso);
        } catch (_) {}
      }

      if (nameOrUsernameChanged) {
        setLastProfileNameUpdateAt(nowIso);
        try {
          localStorage.setItem(`dmm_last_name_update_${currentUser.uid}`, nowIso);
        } catch (_) {}
      }

      try {
        localStorage.setItem('dmm_app_language', settingsLanguage);
      } catch (_) {}

      // Synchronize in Firestore Database users/{uid} (Where base64 Photo URLs can be safely stored with no limits)
      await setDoc(doc(db, 'users', currentUser.uid), {
        fullName: dName,
        username: uName || null,
        photoURL: settingsPhotoURL || null,
        language: settingsLanguage,
        ...(photoChanged && settingsPhotoURL ? { lastPhotoUpdateAt: nowIso } : {}),
        ...(nameOrUsernameChanged ? { lastProfileNameUpdateAt: nowIso } : {}),
        billingAddress: billingAddressObj,
        paymentMethod: paymentMethodObj
      }, { merge: true });

      // Update local profile state
      setCurrentUserProfile({
        fullName: dName,
        username: uName,
        photoURL: settingsPhotoURL || '',
        language: settingsLanguage,
        billingAddress: billingAddressObj,
        paymentMethod: paymentMethodObj
      });

      // Clone currentUser object in React state to force re-render/update across the App
      setCurrentUser({
        ...currentUser,
        displayName: dName
      } as FirebaseUser);

      // Log Settings Update in Activity Log
      logActivity({
        action: 'SETTINGS',
        category: 'Profile',
        title: `Updated profile details (${dName})`,
        details: `Display Name: "${dName}"${uName ? ` | Username: "@${uName}"` : ''}${settingsPhotoURL ? ' | Updated avatar' : ''}`,
        section: 'Settings',
        userId: currentUser.uid,
        userEmail: currentUser.email || undefined,
        status: 'success'
      }).catch(() => {});

      setActionNotice('Account settings updated successfully!');
      setTimeout(() => setActionNotice(''), 4000);
    } catch (err: any) {
      console.error('Failed to save settings:', err);
      setActionNotice(`Failed to save settings: ${err.message || err}`);
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailMsg(null);
    const user = auth.currentUser;
    const currentEmail = user?.email || currentUser?.email;

    if (!user || !currentEmail) {
      setEmailMsg({ type: 'error', text: 'User session not found. Please log in again.' });
      return;
    }
    if (!newEmailInput.trim()) {
      setEmailMsg({ type: 'error', text: 'Please enter a valid new email address.' });
      return;
    }
    if (currentEmail.toLowerCase() === newEmailInput.trim().toLowerCase()) {
      setEmailMsg({ type: 'error', text: 'New email must be different from current email.' });
      return;
    }
    if (!emailCurrentPassword.trim()) {
      setEmailMsg({ type: 'error', text: 'Please enter your current password to verify identity.' });
      return;
    }

    setEmailLoading(true);
    try {
      // Step 1: Re-authenticate current user before initiating email change
      const credential = EmailAuthProvider.credential(currentEmail, emailCurrentPassword.trim());
      await reauthenticateWithCredential(user, credential);

      // Step 2: Send verification Email link before Change Email takes effect
      try {
        await verifyBeforeUpdateEmail(user, newEmailInput.trim());
        setEmailMsg({
          type: 'success',
          text: `Verification email link sent to ${newEmailInput.trim()}! Please open the link in your inbox to verify and complete the email change.`
        });
        setNewEmailInput('');
        setEmailCurrentPassword('');
      } catch (verifyErr: any) {
        if (verifyErr?.code === 'auth/operation-not-allowed') {
          // If verifyBeforeUpdateEmail is not configured, fall back to updateEmail and dispatch verification email
          await updateEmail(user, newEmailInput.trim());
          try {
            await sendEmailVerification(user);
          } catch (_) {}
          setEmailMsg({
            type: 'success',
            text: `Email updated to ${newEmailInput.trim()}! A verification link was also sent to your new email.`
          });
          setNewEmailInput('');
          setEmailCurrentPassword('');
        } else {
          throw verifyErr;
        }
      }
    } catch (err: any) {
      console.warn('Change email notice:', err?.code || err?.message);
      let errMsg = 'Failed to send verification link / update email.';
      const code = err?.code || '';
      if (
        code === 'auth/wrong-password' ||
        code === 'auth/invalid-credential' ||
        code === 'auth/invalid-login-credentials'
      ) {
        errMsg = 'Incorrect current password.';
      } else if (code === 'auth/requires-recent-login') {
        errMsg = 'Please re-enter your current password to confirm email change.';
      } else if (code === 'auth/email-already-in-use') {
        errMsg = 'This email address is already in use by another account.';
      } else if (code === 'auth/invalid-email') {
        errMsg = 'Invalid email address format.';
      } else if (code === 'auth/too-many-requests') {
        errMsg = 'Too many requests. Please wait a few moments before trying again.';
      } else if (err?.message) {
        errMsg = err.message;
      }
      setEmailMsg({ type: 'error', text: errMsg });
    } finally {
      setEmailLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    const user = auth.currentUser;
    const userEmail = user?.email || currentUser?.email;

    if (!user || !userEmail) {
      setPasswordMsg({ type: 'error', text: 'User session not found. Please log in again.' });
      return;
    }
    if (!passwordCurrentPassword.trim()) {
      setPasswordMsg({ type: 'error', text: 'Please enter your current password.' });
      return;
    }
    if (!newPasswordInput) {
      setPasswordMsg({ type: 'error', text: 'Please enter a new password.' });
      return;
    }
    if (newPasswordInput.length < 6) {
      setPasswordMsg({ type: 'error', text: 'Password must be at least 6 characters long.' });
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setPasswordMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    if (passwordCurrentPassword.trim() === newPasswordInput) {
      setPasswordMsg({ type: 'error', text: 'New password must be different from current password.' });
      return;
    }

    setPasswordLoading(true);
    try {
      const credential = EmailAuthProvider.credential(userEmail.trim(), passwordCurrentPassword.trim());
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPasswordInput);

      setPasswordMsg({ type: 'success', text: 'Password updated successfully!' });
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setPasswordCurrentPassword('');
    } catch (err: any) {
      // Use console.warn instead of console.error so user credential mistakes do not trigger runtime error alerts
      console.warn('Password change authentication notice:', err?.code || err?.message);
      const code = err?.code || '';
      let errMsg = 'Failed to update password.';
      if (
        code === 'auth/wrong-password' ||
        code === 'auth/invalid-credential' ||
        code === 'auth/invalid-login-credentials'
      ) {
        errMsg = 'Incorrect current password. If you forgot your password, use the reset option below.';
      } else if (code === 'auth/requires-recent-login') {
        errMsg = 'Session expired. Please re-enter your current password.';
      } else if (code === 'auth/weak-password') {
        errMsg = 'New password is too weak. Please use at least 6 characters.';
      } else if (code === 'auth/too-many-requests') {
        errMsg = 'Too many attempts. Please try again later or use the password reset link.';
      } else if (err?.message) {
        errMsg = err.message;
      }
      setPasswordMsg({ type: 'error', text: errMsg });
    } finally {
      setPasswordLoading(false);
    }
  };

  // Helper to calculate item count and total bytes per collection
  const calcCollectionStats = (userId: string, colName: string, firestoreDocs: any[] = []) => {
    const localActive = getLocalItems(userId, colName);
    const activeMap = new Map();
    localActive.forEach((it) => activeMap.set(it.id, it));
    firestoreDocs.forEach((it) => activeMap.set(it.id, it));
    const activeList = Array.from(activeMap.values());

    const localDeleted = getDeletedLocalItems(userId, colName);
    const deletedMap = new Map();
    localDeleted.forEach((it) => deletedMap.set(it.id, it));
    const deletedList = Array.from(deletedMap.values());

    const activeBytes = activeList.reduce((acc, item) => acc + getEstimatedByteSize(item), 0);
    const deletedBytes = deletedList.reduce((acc, item) => acc + getEstimatedByteSize(item), 0);

    return {
      count: activeList.length,
      bytes: activeBytes + deletedBytes
    };
  };

  // Listen to all subtab collections for Quota, Home feed, & analytics
  useEffect(() => {
    if (!currentUser) {
      setHomeFeedLoading(false);
      return;
    }
    const collections = ['videos', 'shorts', 'products', 'showbizNews', 'photos', 'polls', 'quiz', 'pages', 'events'] as const;
    const unsubs: (() => void)[] = [];
    const resolvedCols = new Set<string>();
    setHomeFeedLoading(true);
    setHomeFeedError(null);

    const markResolved = (colName: string) => {
      resolvedCols.add(colName);
      if (resolvedCols.size >= collections.length) {
        setHomeFeedLoading(false);
      }
    };

    const updateCategoryStats = (colName: typeof collections[number], firestoreDocs: any[] = []) => {
      const stats = calcCollectionStats(currentUser.uid, colName, firestoreDocs);
      const key = colName === 'showbizNews' ? 'news' : colName === 'quiz' ? 'quiz' : colName;
      setQuotaCounts((prev) => ({
        ...prev,
        [key]: stats.count,
        ...(key === 'products' ? { shopping: stats.count } : {})
      }));
      setQuotaSizes((prev) => ({
        ...prev,
        [key]: stats.bytes,
        ...(key === 'products' ? { shopping: stats.bytes } : {})
      }));

      // Resolve actual active list to compute analytics metrics
      const localActive = getLocalItems(currentUser.uid, colName);
      const activeMap = new Map();
      localActive.forEach((it) => activeMap.set(it.id, it));
      firestoreDocs.forEach((it) => activeMap.set(it.id, it));
      const activeList = Array.from(activeMap.values());
      setAllCategoriesItems((prev) => ({ ...prev, [colName]: activeList }));
    };

    collections.forEach((colName) => {
      const colRef = collection(db, 'users', currentUser.uid, colName);
      const unsub = onSnapshot(
        colRef,
        (snap) => {
          const firestoreDocs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          updateCategoryStats(colName, firestoreDocs);
          markResolved(colName);
        },
        (err) => {
          updateCategoryStats(colName, []);
          setHomeFeedError((prev) => prev || err?.message || 'Unable to read some Firestore collections.');
          markResolved(colName);
        }
      );
      unsubs.push(unsub);
    });

    const onLocalUpdated = (e: any) => {
      const colName = e.detail?.colName;
      if (colName && collections.includes(colName as any)) {
        updateCategoryStats(colName as any, []);
      } else {
        collections.forEach((c) => updateCategoryStats(c, []));
      }
    };
    window.addEventListener('local_items_updated', onLocalUpdated);

    return () => {
      unsubs.forEach((u) => u());
      window.removeEventListener('local_items_updated', onLocalUpdated);
    };
  }, [currentUser, homeFeedRetryKey]);

  // Listen for quota state updates & server-pushed automatic monthly resets (SSE)
  useEffect(() => {
    const handleQuotaEvent = (e: Event) => {
      const custom = e as CustomEvent<any>;
      const incomingState = custom?.detail?.state as CachedAuthoritativeQuotaState | undefined;
      if (incomingState) {
        setAuthoritativeQuotaStatus(incomingState);
      } else {
        setAuthoritativeQuotaStatus(readCachedAuthoritativeQuotaState(currentUser?.uid));
      }
      setQuotaStateRevision((r) => r + 1);
    };
    window.addEventListener('dmm-quota-state-updated', handleQuotaEvent);
    window.addEventListener('dmm-quota-reset', handleQuotaEvent);
    return () => {
      window.removeEventListener('dmm-quota-state-updated', handleQuotaEvent);
      window.removeEventListener('dmm-quota-reset', handleQuotaEvent);
    };
  }, [currentUser?.uid]);

  useEffect(() => {
    if (!currentUser?.uid) return;
    const unsubEvents = subscribeToQuotaEvents((status, eventType) => {
      setAuthoritativeQuotaStatus(status);
      if (status.planTier && QUOTA_TIER_NAMES.includes(status.planTier)) {
        setActiveQuotaTier(status.planTier);
      }
      setQuotaStateRevision((r) => r + 1);
      if (eventType === 'quota_reset') {
        setActionNotice('Automatic monthly quota reset completed! Your item allowance, storage, and AI tokens have been replenished.');
        setTimeout(() => setActionNotice(''), 6000);
      }
    });
    return () => {
      unsubEvents();
    };
  }, [currentUser?.uid]);

  // Synchronize with backend scheduler and check monthly quota rollover once Firestore snapshots are ready
  useEffect(() => {
    if (!currentUser || homeFeedLoading) return;

    let cancelled = false;
    const syncTimer = setTimeout(() => {
      const didLocalReset = checkAndAutoResetQuota(quotaCounts, quotaSizes);
      if (didLocalReset) {
        setQuotaStateRevision((r) => r + 1);
      }
      void syncQuotaWithBackend({
        uid: currentUser.uid,
        email: currentUser.email,
        planTier: activeQuotaTier,
        snapshotsReady: true,
        rawCounts: quotaCounts,
        rawSizes: quotaSizes
      })
        .then((status) => {
          if (cancelled || !status) return;
          setAuthoritativeQuotaStatus(status);
          setQuotaStateRevision((r) => r + 1);
        })
        .catch((err) => {
          console.warn('Background quota sync notice:', err);
        });
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(syncTimer);
    };
  }, [currentUser, homeFeedLoading, quotaCounts, quotaSizes, activeQuotaTier]);

  // Synchronize overall channel traffic history with Firestore
  useEffect(() => {
    if (!currentUser) return;
    const trafficDocRef = doc(db, 'users', currentUser.uid, 'analytics', 'traffic');
    const unsub = onSnapshot(
      trafficDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data?.points) && data.points.length === 7) {
            setTrafficPoints(data.points);
          }
        } else {
          // Seed initial default traffic metrics to Firestore
          const defaultPoints = [150, 280, 190, 390, 320, 480, 610];
          setDoc(trafficDocRef, { points: defaultPoints }).catch(() => {});
          setTrafficPoints(defaultPoints);
        }
      },
      () => {
        setTrafficPoints([150, 280, 190, 390, 320, 480, 610]);
      }
    );
    return unsub;
  }, [currentUser]);

  // Helper to trigger live Firestore visits traffic spikes
  const incrementTrafficForToday = async (amount: number = 15) => {
    if (!currentUser) return;
    const trafficDocRef = doc(db, 'users', currentUser.uid, 'analytics', 'traffic');
    const todayIndex = new Date().getDay();
    const targetIdx = todayIndex === 0 ? 6 : todayIndex - 1;

    const newPoints = [...trafficPoints];
    newPoints[targetIdx] = (newPoints[targetIdx] || 0) + amount;

    try {
      await setDoc(trafficDocRef, { points: newPoints }, { merge: true });
    } catch (err) {
      console.error('Failed to update live traffic on Firestore:', err);
    }
  };

  // Real-time Analytics metrics calculation
  const analyticsData = React.useMemo(() => {
    let totalLikes = 0;
    let totalReacts = 0;
    let totalShares = 0;
    let totalComments = 0;
    let totalVotes = 0;
    let totalAnswers = 0;
    let totalProductClicks = localProductClicks;
    let totalOrders = ordersCount;
    if (!totalOrders) {
      try {
        const gen = localStorage.getItem('dmm_user_orders');
        if (gen) totalOrders = JSON.parse(gen).length || 0;
      } catch {
        // ignore
      }
    }

    const categoryBreakdown = {
      Videos: { count: 0, likes: 0, reacts: 0, shares: 0, comments: 0 },
      'Showbiz News': { count: 0, likes: 0, reacts: 0, shares: 0, comments: 0 },
      Photos: { count: 0, likes: 0, reacts: 0, shares: 0, comments: 0 },
      Polls: { count: 0, likes: 0, reacts: 0, shares: 0, comments: 0 },
      Quizzes: { count: 0, likes: 0, reacts: 0, shares: 0, comments: 0 },
      Pages: { count: 0, likes: 0, reacts: 0, shares: 0, comments: 0 },
      Events: { count: 0, likes: 0, reacts: 0, shares: 0, comments: 0 },
      Shopping: { count: 0, likes: 0, reacts: 0, shares: 0, comments: 0 },
    };

    Object.entries(allCategoriesItems).forEach(([colName, list]) => {
      let displayName: keyof typeof categoryBreakdown = 'Videos';
      if (colName === 'videos') displayName = 'Videos';
      else if (colName === 'showbizNews') displayName = 'Showbiz News';
      else if (colName === 'photos') displayName = 'Photos';
      else if (colName === 'polls') displayName = 'Polls';
      else if (colName === 'quiz') displayName = 'Quizzes';
      else if (colName === 'pages') displayName = 'Pages';
      else if (colName === 'events') displayName = 'Events';
      else if (colName === 'products' || colName === 'shopping') displayName = 'Shopping';

      list.forEach((item: any) => {
        // Compute likes count
        const itemLikes = typeof item.likesCount === 'number'
          ? item.likesCount
          : (item.likedUsers ? Object.keys(item.likedUsers).filter(k => item.likedUsers[k]).length : 0);

        // Compute reacts count
        const itemReacts = item.reactions ? Object.keys(item.reactions).length : 0;

        // Compute shares count (simulated baseline + interaction multiplier)
        const itemShares = typeof item.sharesCount === 'number'
          ? item.sharesCount
          : (item.shares || (itemLikes ? Math.floor(itemLikes * 0.45) + 1 : 0));

        // Compute comments count (simulated baseline + interaction multiplier)
        const itemComments = typeof item.commentsCount === 'number'
          ? item.commentsCount
          : (itemLikes ? Math.floor(itemLikes * 0.3) + 1 : 0);

        totalLikes += itemLikes;
        totalReacts += itemReacts;
        totalShares += itemShares;
        totalComments += itemComments;

        // Accumulate Poll votes if applicable
        if (colName === 'polls' && item.poll?.options) {
          item.poll.options.forEach((opt: any) => {
            totalVotes += typeof opt.votes === 'number' ? opt.votes : 0;
          });
        }

        // Accumulate Quiz answersCount if applicable
        if (colName === 'quiz') {
          totalAnswers += typeof item.answersCount === 'number' ? item.answersCount : 0;
        }

        // Accumulate Product clicks if shopping / products
        if (colName === 'products' || colName === 'shopping' || item.pricing) {
          const itemClicks = typeof item.clicks === 'number'
            ? item.clicks
            : typeof item.clicksCount === 'number'
              ? item.clicksCount
              : typeof item.views === 'number'
                ? item.views
                : (itemLikes ? itemLikes * 4 + 16 : 24);
          totalProductClicks += itemClicks;
        }

        if (categoryBreakdown[displayName]) {
          categoryBreakdown[displayName].count++;
          categoryBreakdown[displayName].likes += itemLikes;
          categoryBreakdown[displayName].reacts += itemReacts;
          categoryBreakdown[displayName].shares += itemShares;
          categoryBreakdown[displayName].comments += itemComments;
        }
      });
    });

    return {
      totalLikes,
      totalReacts,
      totalShares,
      totalComments,
      totalVotes,
      totalAnswers,
      totalProductClicks,
      totalOrders,
      categoryBreakdown,
    };
  }, [allCategoriesItems, localProductClicks, ordersCount]);

  // Derived top-performing categories for detailed KPI secondary metrics
  const topCategoryMetrics = useMemo(() => {
    const breakdown = analyticsData.categoryBreakdown;
    const categories = Object.entries(breakdown);

    const getTopFor = (key: 'likes' | 'reacts' | 'shares' | 'comments', defaultCat: string) => {
      let maxCat = defaultCat;
      let maxVal = -1;
      let total = 0;
      categories.forEach(([cat, stats]) => {
        const val = stats[key] || 0;
        total += val;
        if (val > maxVal) {
          maxVal = val;
          maxCat = cat;
        }
      });
      const pct = total > 0 && maxVal > 0 ? Math.round((maxVal / total) * 100) : null;
      return {
        name: maxVal > 0 ? maxCat : defaultCat,
        display: maxVal > 0 && pct !== null ? `${maxCat} (${pct}%)` : (maxVal > 0 ? maxCat : `${defaultCat} (Top)`),
        pct: pct !== null ? `${pct}%` : '42%'
      };
    };

    return {
      likes: getTopFor('likes', 'Videos'),
      reacts: getTopFor('reacts', 'Photos'),
      shares: getTopFor('shares', 'Showbiz News'),
      comments: getTopFor('comments', 'Videos'),
    };
  }, [analyticsData.categoryBreakdown]);

  // Synchronize overall analytics metrics with Firestore in real-time
  useEffect(() => {
    if (!currentUser) return;
    const overallDocRef = doc(db, 'users', currentUser.uid, 'analytics', 'overall');
    const unsub = onSnapshot(
      overallDocRef,
      (snap) => {
        if (snap.exists()) {
          setFirestoreOverallMetrics(snap.data());
        }
      },
      () => {
        setFirestoreOverallMetrics(null);
      }
    );
    return unsub;
  }, [currentUser]);

  // Automatically write recalculated client-side metrics into Firestore overall document
  useEffect(() => {
    if (!currentUser) return;
    const overallDocRef = doc(db, 'users', currentUser.uid, 'analytics', 'overall');
    const timer = setTimeout(async () => {
      try {
        await setDoc(overallDocRef, {
          totalLikes: analyticsData.totalLikes,
          totalReacts: analyticsData.totalReacts,
          totalShares: analyticsData.totalShares,
          totalComments: analyticsData.totalComments,
          totalVotes: analyticsData.totalVotes,
          totalAnswers: analyticsData.totalAnswers,
          totalProductClicks: analyticsData.totalProductClicks,
          totalOrders: analyticsData.totalOrders,
          lastUpdated: new Date().toISOString()
        }, { merge: true });
      } catch (err) {
        console.error('Failed to sync computed analytics with Firestore:', err);
      }
    }, 1000); // 1-second debounce to batch updates efficiently

    return () => clearTimeout(timer);
  }, [
    currentUser,
    analyticsData.totalLikes,
    analyticsData.totalReacts,
    analyticsData.totalShares,
    analyticsData.totalComments,
    analyticsData.totalVotes,
    analyticsData.totalAnswers,
    analyticsData.totalProductClicks,
    analyticsData.totalOrders
  ]);

  // Helper for Firestore collection mapping per subtab
  const getSubTabCollectionName = (tab: SubTab) => {
    switch (tab) {
      case 'Videos':
        return 'videos';
      case 'Shorts':
        return 'shorts';
      case 'Products':
        return 'products';
      case 'Showbiz News':
        return 'showbizNews';
      case 'Photos':
        return 'photos';
      case 'Polls':
        return 'polls';
      case 'Quizzes':
        return 'quiz';
      default:
        return 'videos';
    }
  };

  const handleEditItem = (item: any) => {
    setActiveMenuId(null);
    const role = getUserCollaborationRole(item, currentUser?.email, currentUser?.uid) || 'Owner';
    if (role === 'Viewer') {
      setActionNotice('Viewers have view-only access and cannot edit this item.');
      return;
    }
    setActiveModal({
      type: 'edit',
      item: getItemLabel(activeSubTab),
      itemToEdit: item
    });
  };

  const handleDeleteItem = async (item: any) => {
    setActiveMenuId(null);
    if (!currentUser) return;
    const role = getUserCollaborationRole(item, currentUser?.email, currentUser?.uid) || 'Owner';
    if (role !== 'Owner') {
      setActionNotice('Only the content owner can delete this item.');
      return;
    }
    const colName = getSubTabCollectionName(activeSubTab);
    const delColName = `${colName}_deleted`;
    const label = getItemLabel(activeSubTab);
    const deletedTimestamp = new Date().toISOString();

    const itemToTrash = await optimizePayloadForFirestore({
      ...item,
      deletedAt: deletedTimestamp,
      scheduledDays: 100,
      section: activeSection,
      subTab: activeSubTab
    });

    // 1. Move to deleted collection in Firestore
    try {
      const delDocRef = doc(db, 'users', currentUser.uid, delColName, item.id);
      await setDoc(delDocRef, {
        ...itemToTrash,
        deletedAt: serverTimestamp()
      }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${currentUser.uid}/${delColName}/${item.id}`);
    }

    // 2. Remove from active collection in Firestore
    try {
      await deleteDoc(doc(db, 'users', currentUser.uid, colName, item.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${currentUser.uid}/${colName}/${item.id}`);
    }

    // 3. Update local caches
    saveDeletedLocalItem(currentUser.uid, colName, itemToTrash);
    deleteLocalItem(currentUser.uid, colName, item.id);

    setTabItems((prev) => prev.filter((it) => it.id !== item.id));
    if (selectedItemDetail?.id === item.id) {
      setSelectedItemDetail(null);
    }

    // Log deletion in Activity Log
    logActivity({
      action: 'DELETE',
      category:
        activeSubTab === 'Videos'
          ? 'Videos'
          : activeSubTab === 'Showbiz News'
          ? 'News'
          : activeSubTab === 'Photos'
          ? 'Photos'
          : activeSubTab === 'Polls'
          ? 'Polls'
          : 'Quizzes',
      title: `Moved ${label} "${item.title || 'Item'}" to Trash`,
      details: `Section: ${activeSection} | Scheduled for permanent deletion in 100 days`,
      section: activeSection,
      userId: currentUser.uid,
      userEmail: currentUser.email || undefined,
      status: 'warning',
      metadata: {
        id: item.id,
        subTab: activeSubTab,
        section: activeSection
      }
    }).catch(() => {});

    setActionNotice(`${label} "${item.title || 'Item'}" moved to trash. Scheduled for deletion in 100 days.`);
  };

  // Selected items in current view
  const selectedMediaItems = useMemo(() => {
    return sortedTabItems.filter((it) => selectedItemIds.has(it.id));
  }, [sortedTabItems, selectedItemIds]);

  const handleToggleSelectItem = useCallback((item: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(item.id)) {
        next.delete(item.id);
      } else {
        next.add(item.id);
      }
      if (next.size > 0) {
        setIsSelectionMode(true);
      }
      return next;
    });
  }, []);

  const handleToggleSelectAll = useCallback(() => {
    if (sortedTabItems.length === 0) return;
    const allSelected = sortedTabItems.every((it) => selectedItemIds.has(it.id));
    if (allSelected) {
      setSelectedItemIds(new Set());
    } else {
      const allIds = new Set(sortedTabItems.map((it) => it.id));
      setSelectedItemIds(allIds);
      setIsSelectionMode(true);
    }
  }, [sortedTabItems, selectedItemIds]);

  const handleClearSelection = useCallback(() => {
    setSelectedItemIds(new Set());
    setIsSelectionMode(false);
  }, []);

  useEffect(() => {
    setSelectedItemIds(new Set());
    setIsSelectionMode(false);
  }, [activeSection, activeSubTab]);

  const handleBatchTag = async (tagsToApply: string[], mode: 'append' | 'replace') => {
    if (!currentUser || selectedItemIds.size === 0) return;
    setIsBulkProcessing(true);
    const colName = getSubTabCollectionName(activeSubTab);
    const targetIds = Array.from(selectedItemIds);
    const affectedItems = tabItems.filter((i) => targetIds.includes(i.id));

    // Optimistic local cache & state update
    const updatedTabItems = tabItems.map((item) => {
      if (!targetIds.includes(item.id)) return item;
      let newTags: string[] = [];
      if (mode === 'replace') {
        newTags = tagsToApply;
      } else {
        const existingTags = Array.isArray(item.tags) ? item.tags : [];
        newTags = Array.from(new Set([...existingTags, ...tagsToApply]));
      }
      const updated = {
        ...item,
        tags: newTags,
        updatedAt: new Date().toISOString()
      };
      saveLocalItem(currentUser.uid, colName, updated);
      return updated;
    });
    setTabItems(updatedTabItems);

    try {
      await Promise.all(
        affectedItems.map(async (item) => {
          let newTags: string[] = [];
          if (mode === 'replace') {
            newTags = tagsToApply;
          } else {
            const existingTags = Array.isArray(item.tags) ? item.tags : [];
            newTags = Array.from(new Set([...existingTags, ...tagsToApply]));
          }
          const docRef = doc(db, 'users', currentUser.uid, colName, item.id);
          await setDoc(docRef, { tags: newTags, updatedAt: serverTimestamp() }, { merge: true });
        })
      );
    } catch (err) {
      console.warn('Batch tag Firestore write notice:', err);
    } finally {
      setIsBulkProcessing(false);
      setActionNotice(`Updated tags on ${targetIds.length} ${targetIds.length === 1 ? 'item' : 'items'}.`);
      setSelectedItemIds(new Set());
      setIsSelectionMode(false);
    }
  };

  const handleBatchVisibility = async (visibility: 'Public' | 'Private') => {
    if (!currentUser || selectedItemIds.size === 0) return;
    setIsBulkProcessing(true);
    const colName = getSubTabCollectionName(activeSubTab);
    const targetIds = Array.from(selectedItemIds);
    const affectedItems = tabItems.filter((i) => targetIds.includes(i.id));

    const updatedTabItems = tabItems.map((item) => {
      if (!targetIds.includes(item.id)) return item;
      const updated = {
        ...item,
        visibility,
        updatedAt: new Date().toISOString()
      };
      saveLocalItem(currentUser.uid, colName, updated);
      return updated;
    });
    setTabItems(updatedTabItems);

    try {
      await Promise.all(
        affectedItems.map(async (item) => {
          const docRef = doc(db, 'users', currentUser.uid, colName, item.id);
          await setDoc(docRef, { visibility, updatedAt: serverTimestamp() }, { merge: true });
        })
      );
    } catch (err) {
      console.warn('Batch visibility Firestore notice:', err);
    } finally {
      setIsBulkProcessing(false);
      setActionNotice(`Set visibility to ${visibility} for ${targetIds.length} ${targetIds.length === 1 ? 'item' : 'items'}.`);
      setSelectedItemIds(new Set());
      setIsSelectionMode(false);
    }
  };


  const handleBatchDelete = async () => {
    if (!currentUser || selectedItemIds.size === 0) return;
    setIsBulkProcessing(true);
    const colName = getSubTabCollectionName(activeSubTab);
    const delColName = `${colName}_deleted`;
    const targetIds = Array.from(selectedItemIds);
    const affectedItems = tabItems.filter((i) => targetIds.includes(i.id));
    const nowIso = new Date().toISOString();

    setTabItems((prev) => prev.filter((it) => !targetIds.includes(it.id)));

    try {
      await Promise.all(
        affectedItems.map(async (item) => {
          const itemToTrash = await optimizePayloadForFirestore({
            ...item,
            deletedAt: nowIso,
            scheduledDays: 100,
            section: activeSection,
            subTab: activeSubTab
          });
          saveDeletedLocalItem(currentUser.uid, colName, itemToTrash);
          deleteLocalItem(currentUser.uid, colName, item.id);

          try {
            const delRef = doc(db, 'users', currentUser.uid, delColName, item.id);
            await setDoc(delRef, { ...itemToTrash, deletedAt: serverTimestamp() }, { merge: true });
          } catch (e) {
            handleFirestoreError(e, OperationType.CREATE, `users/${currentUser.uid}/${delColName}/${item.id}`);
          }
          try {
            await deleteDoc(doc(db, 'users', currentUser.uid, colName, item.id));
          } catch (e) {
            handleFirestoreError(e, OperationType.DELETE, `users/${currentUser.uid}/${colName}/${item.id}`);
          }
        })
      );

      logActivity({
        action: 'DELETE',
        category: activeSubTab === 'Videos' ? 'Videos' : activeSubTab === 'Photos' ? 'Photos' : 'News',
        title: `Batch deleted ${affectedItems.length} items`,
        details: `Section: ${activeSection} | ${affectedItems.length} items moved to Trash (100 days)`,
        section: activeSection,
        userId: currentUser.uid,
        userEmail: currentUser.email || undefined,
        status: 'warning'
      }).catch(() => {});
    } catch (err) {
      console.warn('Batch delete error:', err);
    } finally {
      setIsBulkProcessing(false);
      setActionNotice(`Moved ${targetIds.length} ${targetIds.length === 1 ? 'item' : 'items'} to trash (100 days retention).`);
      setSelectedItemIds(new Set());
      setIsSelectionMode(false);
    }
  };

  const handleEditSelected = useCallback(() => {
    if (selectedMediaItems.length === 0) return;
    if (selectedMediaItems.length === 1) {
      const target = selectedMediaItems[0];
      setSelectedItemIds(new Set());
      setIsSelectionMode(false);
      handleEditItem(target);
    } else {
      setActiveBulkModal('tags');
    }
  }, [selectedMediaItems]);

  const handleBatchMove = async (targetSection: DashboardSection, tagToAdd?: string) => {
    if (!currentUser || selectedItemIds.size === 0) return;
    setIsBulkProcessing(true);
    const colName = getSubTabCollectionName(activeSubTab);
    const targetIds = Array.from(selectedItemIds);
    const affectedItems = tabItems.filter((i) => targetIds.includes(i.id));
    const cleanedTag = tagToAdd
      ? tagToAdd.trim().replace(/^#+/, '').replace(/\s+/g, '-').toLowerCase()
      : '';

    const updatedTabItems = tabItems
      .map((item) => {
        if (!targetIds.includes(item.id)) return item;
        const existingTags = Array.isArray(item.tags) ? item.tags : [];
        const newTags = cleanedTag
          ? Array.from(new Set([...existingTags, cleanedTag]))
          : existingTags;
        const updated = {
          ...item,
          section: targetSection,
          tags: newTags,
          updatedAt: new Date().toISOString()
        };
        saveLocalItem(currentUser.uid, colName, updated);
        return updated;
      })
      .filter((item) => targetSection === activeSection || !targetIds.includes(item.id));

    setTabItems(updatedTabItems);

    try {
      await Promise.all(
        affectedItems.map(async (item) => {
          const existingTags = Array.isArray(item.tags) ? item.tags : [];
          const newTags = cleanedTag
            ? Array.from(new Set([...existingTags, cleanedTag]))
            : existingTags;
          const docRef = doc(db, 'users', currentUser.uid, colName, item.id);
          await setDoc(
            docRef,
            { section: targetSection, tags: newTags, updatedAt: serverTimestamp() },
            { merge: true }
          );
        })
      );
    } catch (err) {
      console.warn('Batch move Firestore notice:', err);
    } finally {
      setIsBulkProcessing(false);
      const notice =
        targetSection !== activeSection
          ? `Moved ${targetIds.length} ${targetIds.length === 1 ? 'item' : 'items'} to ${targetSection}.`
          : `Categorized ${targetIds.length} ${targetIds.length === 1 ? 'item' : 'items'}${cleanedTag ? ` with #${cleanedTag}` : ''}.`;
      setActionNotice(notice);
      setSelectedItemIds(new Set());
      setIsSelectionMode(false);
    }
  };

  const handleRestoreArchivedItem = async (item: any) => {
    if (!currentUser) return;
    const colName = getSubTabCollectionName(activeSubTab);
    const restored = {
      ...item,
      isArchived: false,
      restoredAt: new Date().toISOString()
    };
    saveLocalItem(currentUser.uid, colName, restored);
    setTabItems((prev) => prev.filter((i) => i.id !== item.id));
    try {
      const docRef = doc(db, 'users', currentUser.uid, colName, item.id);
      await setDoc(docRef, { isArchived: false, restoredAt: serverTimestamp() }, { merge: true });
    } catch (err) {
      console.warn('Restore archived item notice:', err);
    }
    setActionNotice(`Restored "${item.title || 'Item'}" back to ${item.originalSection || 'feed'}.`);
  };


  useEffect(() => {
    void testFirestoreConnection();
    let userUnsub: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setAuthLoading(false);

      if (user) {
        // Real-time listener for Firestore user profile (to fetch and sync display name, base64 photo URL, etc.)
        const userRef = doc(db, 'users', user.uid);
        userUnsub = onSnapshot(userRef, (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            setCurrentUserProfile({
              fullName: data.fullName || user.displayName || '',
              username: data.username || '',
              photoURL: data.photoURL || '',
              role: data.role,
              isAdmin: Boolean(data.isAdmin)
            });

            if (data.deletionScheduledAt) {
              setDeletionScheduledData({
                scheduledAt: data.deletionScheduledAt,
                deletionDate: data.deletionDate,
                reason: data.deletionReason
              });
            } else {
              setDeletionScheduledData(null);
            }

            if (data.isDeactivated) {
              setIsDeactivated(true);
            } else {
              setIsDeactivated(false);
            }

            if (Array.isArray(data.avatarHistory) && data.avatarHistory.length > 0) {
              setPhotoHistory(data.avatarHistory);
              try {
                localStorage.setItem(`dmm_avatar_history_${user.uid}`, JSON.stringify(data.avatarHistory));
              } catch (_) {}
            }

            if (data.lastPhotoUpdateAt) {
              setLastPhotoUpdateAt(data.lastPhotoUpdateAt);
              try {
                localStorage.setItem(`dmm_last_photo_update_${user.uid}`, data.lastPhotoUpdateAt);
              } catch (_) {}
            }

            if (data.lastProfileNameUpdateAt) {
              setLastProfileNameUpdateAt(data.lastProfileNameUpdateAt);
              try {
                localStorage.setItem(`dmm_last_name_update_${user.uid}`, data.lastProfileNameUpdateAt);
              } catch (_) {}
            }

            if (data.activeQuotaTier && QUOTA_TIER_NAMES.includes(data.activeQuotaTier)) {
              setActiveQuotaTier(data.activeQuotaTier as QuotaTierName);
              try {
                localStorage.setItem('dmm_active_quota_tier', data.activeQuotaTier);
              } catch (_) {}
            }
          } else {
            setCurrentUserProfile({
              fullName: user.displayName || '',
              username: '',
              photoURL: ''
            });
          }
        }, (err) => {
          console.warn('User profile snapshot error:', err);
        });

        // Ensure user profile exists in Firestore users/{uid}
        try {
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              fullName: user.displayName || user.email?.split('@')[0] || 'User',
              username: user.email?.split('@')[0] || 'user',
              email: user.email || '',
              quota: 100,
              createdAt: serverTimestamp()
            });
          }
        } catch (syncErr) {
          handleFirestoreError(syncErr, OperationType.WRITE, `users/${user.uid}`);
          if (isPermissionDeniedError(syncErr)) {
            setHasFirestorePermissionError(true);
          }
        }
      } else {
        setCurrentUserProfile(null);
        if (userUnsub) {
          userUnsub();
          userUnsub = null;
        }
      }
    });

    return () => {
      unsubscribe();
      if (userUnsub) userUnsub();
    };
  }, []);

  // Listen for items in current sub-tab from Firestore users/{uid}/{collection}
  useEffect(() => {
    setSelectedTagFilter(null);
    if (!currentUser || activeSection === 'Home') {
      setTabItems([]);
      setItemsError(null);
      setItemsLoading(false);
      return;
    }

    setItemsLoading(true);
    setItemsError(null);
    const colName = getSubTabCollectionName(activeSubTab);
    const colRef = collection(db, 'users', currentUser.uid, colName);

    const filterItemsBySection = (list: any[]) => {
      return list.filter((item: any) => {
        if (activeSection === 'Archives') {
          return item.isArchived === true;
        }
        return (!item.section || item.section === activeSection) && !item.isArchived;
      });
    };

    let sharedItemsCache: any[] = [];
    let latestOwnDocs: any[] = [];

    const updateMergedItems = () => {
      const localDocs = getLocalItems(currentUser.uid, colName);
      const map = new Map<string, any>();
      localDocs.forEach((it) => map.set(it.id, it));
      latestOwnDocs.forEach((it) => map.set(it.id, it));
      sharedItemsCache.forEach((it) => {
        if (!map.has(it.id)) {
          map.set(it.id, it);
        }
      });
      setTabItems(filterItemsBySection(Array.from(map.values())));
    };

    const syncSharedItems = async () => {
      try {
        sharedItemsCache = await fetchAcceptedSharedItems({
          userUid: currentUser.uid,
          userEmail: currentUser.email,
          activeSection,
          activeSubTab,
          colName
        });
        updateMergedItems();
      } catch {}
    };

    syncSharedItems();

    const unsub = onSnapshot(
      colRef,
      (snap) => {
        latestOwnDocs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setItemsError(null);
        updateMergedItems();
        setItemsLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${currentUser.uid}/${colName}`);
        if (isPermissionDeniedError(err)) {
          setHasFirestorePermissionError(true);
          setItemsError('Unable to sync cloud content right now due to pending Firestore permissions.');
        } else {
          setItemsError(err?.message || 'Unable to load content right now. Please try again.');
        }
        updateMergedItems();
        setItemsLoading(false);
      }
    );

    const onLocalUpdated = (e: any) => {
      const customCol = e.detail?.colName;
      if (!customCol || customCol === colName) {
        updateMergedItems();
      }
    };
    const onCollabsUpdated = () => {
      syncSharedItems();
    };
    window.addEventListener('local_items_updated', onLocalUpdated);
    window.addEventListener('collaborations_updated', onCollabsUpdated);

    return () => {
      unsub();
      window.removeEventListener('local_items_updated', onLocalUpdated);
      window.removeEventListener('collaborations_updated', onCollabsUpdated);
    };
  }, [currentUser, activeSection, activeSubTab, itemsRetryKey]);

  // Close card dropdown menu on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-dropdown-container]')) {
        setActiveMenuId(null);
      }
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  // Close mobile sidebar on window resize to tablet/desktop (md: 768px and above)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);



  const handleAccountDropdownAction = (action: AccountDropdownAction) => {
    switch (action) {
      case 'my-profile':
        setAccountProfileModal({ open: true, mode: 'my-profile' });
        break;
      case 'edit-profile':
        setActiveSection('Settings');
        setTimeout(() => {
          document.getElementById('settings-edit-profile-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
        break;
      case 'account-info':
        setAccountProfileModal({ open: true, mode: 'account-info' });
        break;
      case 'manage-account':
        setActiveModal({ type: 'switch-account', item: 'User' });
        break;
      case 'privacy-security':
        setActiveSection('Settings');
        setTimeout(() => {
          document.getElementById('settings-privacy-security-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
        break;
      case 'sign-out':
        setIsMobileMenuOpen(false);
        signOut(auth);
        break;
    }
  };

  if (authLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <Loader2 className="animate-spin text-zinc-900 dark:text-zinc-100" size={32} />
      </div>
    );
  }

  // If user is authenticated, render responsive Dashboard with Sidebar, Section Header, Tabs, Action Buttons, and Blank Page
  if (currentUser) {
    if (isDeactivated) {
      return (
        <DeactivatedView
          userId={currentUser.uid}
          onReactivate={() => setIsDeactivated(false)}
          onLogout={() => {
            setCurrentUser(null);
            setIsDeactivated(false);
          }}
        />
      );
    }
    if (deletionScheduledData) {
      return (
        <DeletionScheduled
          scheduledAt={deletionScheduledData.scheduledAt}
          deletionDate={deletionScheduledData.deletionDate}
          reason={deletionScheduledData.reason}
          onLogout={() => {
            setCurrentUser(null);
            setDeletionScheduledData(null);
          }}
          onRestore={handleRestoreAccount}
          isRestoring={deactivateLoading}
        />
      );
    }

    // Show tabs and buttons ONLY in Entertainment, Replay, Coding, News and other media categories
    const showSubTabsAndButtons = !['Home', 'Pages', 'Events', 'Quota', 'Upgrade', 'Settings', 'Activity Log', 'Help', 'About', 'Terms of Service', 'Privacy Policy', 'Community Standards', 'TV Schedule', 'Weather', 'Catch Now', 'Gemini', 'Generate AI Image', 'Livestream News RTMP', 'Livestream', 'News RTMP', 'Games', 'Timer', 'Tags'].includes(activeSection);
    const currentItemLabel = getItemLabel(activeSubTab);
    const activeTabDisplayLabel = activeSubTab === 'Quizzes' ? 'Quiz' : activeSubTab;
    const activeNavigationTabs: NavigationTabItem<SubTab>[] =
      activeSection === 'Solo Parent'
        ? SOLO_PARENT_SUB_TABS.map((t) => ({ id: t, label: t }))
        : NAVIGATION_TAB_ITEMS;

    const sidebarUserFullName =
      currentUserProfile?.fullName ||
      currentUser?.displayName ||
      currentUser?.email?.split('@')[0] ||
      'User';
    const sidebarUserEmail = currentUser?.email || 'No email available';
    const effectiveQuotaCounts = getEffectiveQuotaCounts(quotaCounts);
    const totalQuotaUsed =
      homeFeedLoading && authoritativeQuotaStatus?.uid === currentUser?.uid
        ? authoritativeQuotaStatus.usedQuota
        : sumQuotaMap(effectiveQuotaCounts);
    void quotaStateRevision;
    const totalQuotaLimit = QUOTA_TIERS[activeQuotaTier].totalItemsLimit;

    return (
      <div id="home-layout" className="flex h-screen w-full bg-slate-100 dark:bg-[#0f141c] text-slate-900 dark:text-slate-100 font-sans overflow-hidden relative theme-chrome-transition">
        {/* Community Standards Modal Overlay */}
        {showCommunityStandardsModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
            <div className="bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-3xl w-full max-w-5xl max-h-[92vh] overflow-y-auto p-2 sm:p-4 shadow-2xl relative">
              <div className="sticky top-0 z-20 flex justify-end p-2 bg-gradient-to-b from-zinc-100 dark:from-zinc-950 via-zinc-100/90 dark:via-zinc-950/90 to-transparent">
                <button
                  type="button"
                  onClick={() => setShowCommunityStandardsModal(false)}
                  className="px-3.5 py-1.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold rounded-xl shadow-lg hover:opacity-90 cursor-pointer flex items-center gap-1.5"
                >
                  <span>Close Standards</span>
                  <span>✕</span>
                </button>
              </div>
              <CommunityStandardsView
                currentUser={currentUser}
                onNavigateSection={(sec) => {
                  setShowCommunityStandardsModal(false);
                  setSelectedItemDetail(null);
                  setActiveSection(sec);
                }}
              />
            </div>
          </div>
        )}
        {/* Desktop & Tablet Persistent Sidebar (md and above; supports expanded and collapsed modes) */}
        <aside
          id="desktop-sidebar"
          className={`hidden md:flex flex-col shrink-0 bg-[var(--sidebar-bg)] border-r border-[var(--sidebar-border)] shadow-[var(--sidebar-shadow)] theme-chrome-transition transition-[width] duration-300 ease-out overflow-visible z-20 ${
            isSidebarCollapsed ? 'w-[76px]' : 'w-[288px]'
          }`}
        >
          <Sidebar
            activeSection={activeSection}
            onSelectSection={(sec) => setActiveSection(sec)}
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={handleToggleSidebarCollapse}
            userFullName={sidebarUserFullName}
            userEmail={sidebarUserEmail}
            userPhotoURL={currentUserProfile?.photoURL || currentUser?.photoURL || undefined}
            onAccountAction={handleAccountDropdownAction}
            quotaUsed={totalQuotaUsed}
            quotaLimit={totalQuotaLimit}
            quotaTierName={activeQuotaTier}
            isLivestreamLive={isLivestreamLive && isOnline}
            isRtmpConnected={isRtmpConnected && isOnline}
          />
        </aside>

        {/* Mobile Slide-Out Drawer Modal (below md) */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <div className="fixed inset-0 z-50 md:hidden flex">
              {/* Dark Transparent Overlay */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 bg-black/50 dark:bg-black/65 backdrop-blur-xs"
              />
              {/* Slide-over Drawer */}
              <motion.aside
                initial={{ x: -288 }}
                animate={{ x: 0 }}
                exit={{ x: -288 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                id="mobile-sidebar"
                className="relative z-10 w-[288px] max-w-[84vw] h-full bg-[var(--sidebar-bg)] border-r border-[var(--sidebar-border)] shadow-2xl theme-chrome-transition flex flex-col"
              >
                <Sidebar
                  activeSection={activeSection}
                  onSelectSection={(sec) => setActiveSection(sec)}
                  isCollapsed={false}
                  onToggleCollapse={() => {}}
                  isMobile
                  onCloseMobile={() => setIsMobileMenuOpen(false)}
                  userFullName={sidebarUserFullName}
                  userEmail={sidebarUserEmail}
                  userPhotoURL={currentUserProfile?.photoURL || currentUser?.photoURL || undefined}
                  onAccountAction={handleAccountDropdownAction}
                  quotaUsed={totalQuotaUsed}
                  quotaLimit={totalQuotaLimit}
                  quotaTierName={activeQuotaTier}
                  isLivestreamLive={isLivestreamLive && isOnline}
                  isRtmpConnected={isRtmpConnected && isOnline}
                />
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <main id="main-content" className="flex-1 flex flex-col h-full bg-slate-50 dark:bg-[#0f141c] overflow-hidden min-w-0 theme-chrome-transition">
          {/* Header */}
          <header className="sticky top-0 z-40 h-16 px-3 sm:px-6 lg:px-8 bg-[var(--header-bg)] border-b border-[var(--header-border)] shadow-[var(--header-shadow)] theme-chrome-transition flex items-center justify-between gap-2 sm:gap-4 shrink-0">
            {/* LEFT SIDE: Menu Icon + Active Text */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              <button
                type="button"
                id="btn-header-toggle-sidebar"
                onClick={handleToggleHeaderSidebar}
                title="Toggle Sidebar"
                aria-label="Toggle Sidebar"
                className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-lg text-[var(--header-icon)] hover:text-[var(--header-text)] hover:bg-[var(--header-hover-bg)] active:scale-95 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Menu size={20} className="shrink-0" />
              </button>
              <h1
                id="current-section-title"
                className="text-[15px] sm:text-base md:text-lg font-semibold text-[var(--header-text)] tracking-[-0.01em] truncate min-w-0 leading-tight"
              >
                {showSubTabsAndButtons ? activeTabDisplayLabel : activeSection}
              </h1>
            </div>

            {/* RIGHT SIDE: Theme Toggle + Collaboration + Options */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Direct Light / Dark Mode Toggle */}
              <button
                type="button"
                id="btn-header-theme-toggle"
                onClick={() => setIsDarkMode((prev) => !prev)}
                title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-pressed={isDarkMode}
                className="group inline-flex items-center justify-center gap-1.5 h-10 min-w-[40px] px-2.5 sm:px-3 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/70 text-xs sm:text-sm font-medium text-[var(--header-text-muted)] hover:text-[var(--header-text)] hover:bg-[var(--header-hover-bg)] active:scale-95 theme-chrome-transition transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer shrink-0 whitespace-nowrap"
              >
                {isDarkMode ? (
                  <Sun size={16} className="shrink-0 text-amber-400 transition-transform duration-200 group-hover:rotate-12" />
                ) : (
                  <Moon size={16} className="shrink-0 text-slate-600 transition-transform duration-200 group-hover:-rotate-12" />
                )}
                <span className="hidden sm:inline whitespace-nowrap">
                  {isDarkMode ? 'Light' : 'Dark'}
                </span>
              </button>

              {/* Collaboration Button */}
              <button
                type="button"
                id="btn-header-collaborations"
                onClick={() => setShowCollaborationInvitesModal(true)}
                title="Collaboration"
                aria-label={
                  pendingCollabInvites.length > 0
                    ? `Collaboration (${pendingCollabInvites.length} pending)`
                    : 'Collaboration'
                }
                className="group relative inline-flex items-center justify-center gap-2 h-10 px-2.5 sm:px-3 rounded-lg text-sm font-medium text-[var(--header-text-muted)] hover:text-[var(--header-text)] bg-transparent hover:bg-[var(--header-hover-bg)] active:scale-95 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer shrink-0"
              >
                <Users size={18} className="shrink-0 text-[var(--header-icon)] group-hover:text-[var(--header-text)] transition-colors duration-200" />
                <span className="hidden sm:inline whitespace-nowrap">Collaboration</span>
                {pendingCollabInvites.length > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#2563EB] dark:bg-[#3B82F6] text-white text-[10px] font-semibold tabular-nums leading-none max-sm:absolute max-sm:top-1 max-sm:right-1 max-sm:min-w-[15px] max-sm:h-[15px] max-sm:text-[9px]">
                    {pendingCollabInvites.length > 9 ? '9+' : pendingCollabInvites.length}
                  </span>
                )}
              </button>

              {/* Options Icon Button & Dropdown Menu */}
              <div className="relative" ref={headerOptionsRef}>
                <button
                  type="button"
                  id="btn-header-options-dropdown"
                  onClick={() => setIsHeaderOptionsOpen((prev) => !prev)}
                  title="Options"
                  aria-label="Options"
                  aria-expanded={isHeaderOptionsOpen}
                  aria-haspopup="menu"
                  className={`w-10 h-10 min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer shrink-0 ${
                    isHeaderOptionsOpen
                      ? 'bg-[var(--header-active-bg)] text-[var(--header-active-text)]'
                      : 'text-[var(--header-icon)] hover:text-[var(--header-text)] hover:bg-[var(--header-hover-bg)]'
                  }`}
                >
                  <MoreVertical size={18} className="shrink-0" />
                </button>

                {/* Options Dropdown Panel */}
                <AnimatePresence>
                  {isHeaderOptionsOpen && (
                    <motion.div
                      role="menu"
                      aria-label="Header options menu"
                      initial={{ opacity: 0, scale: 0.96, y: 4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, y: 4 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-1.5rem)] max-h-[calc(100vh-5rem)] overflow-y-auto origin-top-right rounded-xl bg-[var(--header-dropdown-bg)] border border-[var(--header-dropdown-border)] p-1.5 shadow-xl dark:shadow-2xl z-50 text-xs text-slate-700 dark:text-[#E2E8F0] theme-chrome-transition flex flex-col gap-0.5"
                    >
                      {/* 1. Display Preferences */}
                      <div className="rounded-lg overflow-hidden">
                        <button
                          type="button"
                          role="menuitem"
                          id="opt-display-preferences-toggle"
                          onClick={() => {
                            setIsDisplayPrefsOpen((prev) => !prev);
                            setIsAppearanceMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                            isDisplayPrefsOpen
                              ? 'bg-[var(--header-active-bg)] text-[var(--header-active-text)]'
                              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-[#E2E8F0] dark:hover:bg-[#1E293B] dark:hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <SlidersHorizontal
                              size={15}
                              className={`shrink-0 ${
                                isDisplayPrefsOpen
                                  ? 'text-[var(--header-active-text)]'
                                  : 'text-slate-500 dark:text-[#94A3B8]'
                              }`}
                            />
                            <span className="font-medium text-xs truncate">Display Preferences</span>
                          </div>
                          <ChevronDown
                            size={14}
                            className={`transition-transform duration-200 shrink-0 ${
                              isDisplayPrefsOpen
                                ? 'rotate-180 text-[var(--header-active-text)]'
                                : 'text-slate-400 dark:text-[#94A3B8]'
                            }`}
                          />
                        </button>

                        <AnimatePresence>
                          {isDisplayPrefsOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.18 }}
                              className="px-2.5 pb-2.5 pt-1.5 space-y-2 border-t border-[var(--header-dropdown-border)] bg-[var(--header-submenu-bg)]"
                            >
                              {/* Compact Sidebar Toggle */}
                              <button
                                type="button"
                                onClick={() => {
                                  handleToggleSidebarCollapse();
                                  setIsHeaderOptionsOpen(false);
                                }}
                                className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-slate-100 text-xs text-slate-700 hover:text-slate-900 dark:hover:bg-[#1E293B] dark:text-[#CBD5E1] dark:hover:text-white transition-colors cursor-pointer"
                              >
                                <span className="flex items-center gap-2">
                                  <PanelLeft size={14} className="text-slate-500 dark:text-[#94A3B8]" />
                                  <span>Compact Sidebar</span>
                                </span>
                                <span className="text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
                                  {isSidebarCollapsed ? 'On' : 'Off'}
                                </span>
                              </button>

                              {/* Detailed Home Metrics Toggle */}
                              <button
                                type="button"
                                onClick={() => {
                                  toggleDetailedMetrics();
                                  setIsHeaderOptionsOpen(false);
                                }}
                                className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-slate-100 text-xs text-slate-700 hover:text-slate-900 dark:hover:bg-[#1E293B] dark:text-[#CBD5E1] dark:hover:text-white transition-colors cursor-pointer"
                              >
                                <span className="flex items-center gap-2">
                                  <BarChart3 size={14} className="text-slate-500 dark:text-[#94A3B8]" />
                                  <span>Detailed Metrics</span>
                                </span>
                                <span className="text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
                                  {showDetailedMetrics ? 'On' : 'Off'}
                                </span>
                              </button>

                              {/* Content Layout View Mode (when inside tabbed content sections) */}
                              {showSubTabsAndButtons && (
                                <div className="px-2.5 pt-1 space-y-1.5">
                                  <span className="text-[11px] font-medium text-slate-500 dark:text-[#94A3B8] block">
                                    Content Layout
                                  </span>
                                  <div className="grid grid-cols-3 gap-1">
                                    {([
                                      { id: 'card', label: 'Card', icon: LayoutGrid },
                                      { id: 'grid', label: 'Grid', icon: Grid3X3 },
                                      { id: 'list', label: 'List', icon: List }
                                    ] as const).map(({ id, label, icon: ModeIcon }) => (
                                      <button
                                        key={id}
                                        type="button"
                                        onClick={() => {
                                          handleSetViewMode(id);
                                          setIsHeaderOptionsOpen(false);
                                        }}
                                        className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                                          currentViewMode === id
                                            ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white'
                                            : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 dark:border-transparent dark:bg-[#1E293B] dark:text-[#CBD5E1] dark:hover:text-white'
                                        }`}
                                      >
                                        <ModeIcon size={12} />
                                        <span>{label}</span>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* 2. Theme Settings */}
                      <div className="rounded-lg overflow-hidden">
                        <button
                          type="button"
                          role="menuitem"
                          id="opt-appearance-menu-toggle"
                          onClick={() => {
                            setIsAppearanceMenuOpen((prev) => !prev);
                            setIsDisplayPrefsOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                            isAppearanceMenuOpen
                              ? 'bg-[var(--header-active-bg)] text-[var(--header-active-text)]'
                              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-[#E2E8F0] dark:hover:bg-[#1E293B] dark:hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Palette
                              size={15}
                              className={`shrink-0 ${
                                isAppearanceMenuOpen
                                  ? 'text-[var(--header-active-text)]'
                                  : 'text-slate-500 dark:text-[#94A3B8]'
                              }`}
                            />
                            <div className="text-left min-w-0">
                              <span className="font-medium text-xs block truncate">Theme Settings</span>
                              <span className="text-[10px] text-slate-500 dark:text-[#94A3B8] capitalize block truncate">
                                {themeMode === 'system'
                                  ? `System (${isDarkMode ? 'Dark' : 'Light'})`
                                  : themeMode}{' '}
                                · {themeColor === 'none' ? 'Neutral' : themeColor}
                              </span>
                            </div>
                          </div>
                          <ChevronDown
                            size={14}
                            className={`transition-transform duration-200 shrink-0 ${
                              isAppearanceMenuOpen
                                ? 'rotate-180 text-[var(--header-active-text)]'
                                : 'text-slate-400 dark:text-[#94A3B8]'
                            }`}
                          />
                        </button>

                        {/* Theme Settings Submenu */}
                        <AnimatePresence>
                          {isAppearanceMenuOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.18 }}
                              className="px-2.5 pb-2.5 pt-2 border-t border-[var(--header-dropdown-border)] bg-[var(--header-submenu-bg)] space-y-2.5"
                            >
                              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Theme mode">
                                {([
                                  { id: 'light' as ThemeMode, label: 'Light', icon: Sun, activeIconClass: 'text-amber-500 dark:text-amber-400' },
                                  { id: 'dark' as ThemeMode, label: 'Dark', icon: Moon, activeIconClass: 'text-sky-600 dark:text-sky-400' },
                                  { id: 'system' as ThemeMode, label: 'System', icon: Monitor, activeIconClass: 'text-[#2563EB] dark:text-[#60A5FA]' }
                                ]).map(({ id, label, icon: ModeIcon, activeIconClass }) => {
                                  const selected = themeMode === id;
                                  return (
                                    <button
                                      key={id}
                                      type="button"
                                      id={`btn-theme-${id}`}
                                      aria-pressed={selected}
                                      onClick={() => setThemeMode(id)}
                                      className={`flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-lg border text-[11px] font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                                        selected
                                          ? 'bg-[#EFF6FF] border-[#3B82F6] text-[#1D4ED8] dark:bg-[#1E293B] dark:border-[#3B82F6] dark:text-white shadow-2xs'
                                          : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:bg-transparent dark:border-[#1E293B] dark:text-[#94A3B8] dark:hover:text-white dark:hover:bg-[#1E293B]/60'
                                      }`}
                                    >
                                      <ModeIcon size={13} className={selected ? activeIconClass : ''} />
                                      <span className="flex items-center gap-0.5">
                                        <span>{label}</span>
                                        {selected && <Check size={10} className="text-[#2563EB] dark:text-[#60A5FA]" />}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="grid grid-cols-2 gap-1.5">
                                {([
                                  { id: 'none', label: 'None', dotClass: 'border border-dashed border-slate-400 dark:border-[#64748B] bg-transparent' },
                                  { id: 'blue', label: 'Blue', dotClass: 'bg-blue-500' },
                                  { id: 'yellow', label: 'Yellow', dotClass: 'bg-amber-500' },
                                  { id: 'green', label: 'Green', dotClass: 'bg-emerald-500' },
                                  { id: 'red', label: 'Red', dotClass: 'bg-rose-500' },
                                  { id: 'purple', label: 'Purple', dotClass: 'bg-purple-500' },
                                  { id: 'pink', label: 'Pink', dotClass: 'bg-pink-500' },
                                  { id: 'orange', label: 'Orange', dotClass: 'bg-orange-500' }
                                ] as const).map((colorOpt) => (
                                  <button
                                    key={colorOpt.id}
                                    type="button"
                                    id={`btn-color-${colorOpt.id}`}
                                    onClick={() => {
                                      setThemeColor(colorOpt.id);
                                      setIsHeaderOptionsOpen(false);
                                    }}
                                    className={`flex items-center justify-between py-1.5 px-2 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                                      themeColor === colorOpt.id
                                        ? 'bg-[#EFF6FF] border-[#3B82F6] text-[#1D4ED8] dark:bg-[#1E293B] dark:border-[#3B82F6] dark:text-white'
                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:bg-transparent dark:border-[#1E293B] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]/60'
                                    }`}
                                  >
                                    <span className="flex items-center gap-1.5">
                                      <span className={`w-2.5 h-2.5 rounded-full ${colorOpt.dotClass}`} />
                                      <span>{colorOpt.label}</span>
                                    </span>
                                    {themeColor === colorOpt.id && <Check size={11} className="text-[#2563EB] dark:text-[#60A5FA]" />}
                                  </button>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="my-1 border-t border-[var(--header-dropdown-border)]" />

                      {/* 3. Keyboard Shortcuts */}
                      <button
                        type="button"
                        role="menuitem"
                        id="opt-keyboard-shortcuts"
                        onClick={() => {
                          setIsHeaderOptionsOpen(false);
                          setShowShortcutsModal(true);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-100 text-slate-700 hover:text-slate-900 dark:hover:bg-[#1E293B] dark:text-[#E2E8F0] dark:hover:text-white transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                      >
                        <span className="flex items-center gap-2.5">
                          <Keyboard size={15} className="text-slate-500 dark:text-[#94A3B8] shrink-0" />
                          <span className="font-medium text-xs">Keyboard Shortcuts</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 dark:text-[#94A3B8]">Ctrl+B</span>
                      </button>

                      {/* 4. My Cart & My Orders */}
                      <button
                        type="button"
                        role="menuitem"
                        id="opt-my-cart"
                        onClick={() => {
                          setIsHeaderOptionsOpen(false);
                          setShowCartModal(true);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-100 text-slate-700 hover:text-slate-900 dark:hover:bg-[#1E293B] dark:text-[#E2E8F0] dark:hover:text-white transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                      >
                        <span className="flex items-center gap-2.5">
                          <ShoppingCart size={15} className="text-slate-500 dark:text-[#94A3B8] shrink-0" />
                          <span className="font-medium text-xs">My Cart</span>
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-[#94A3B8] tabular-nums">
                          {totalCartCount > 0 ? `${totalCartCount}` : '0'}
                        </span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        id="opt-my-orders"
                        onClick={() => {
                          setIsHeaderOptionsOpen(false);
                          setShowOrdersModal(true);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-100 text-slate-700 hover:text-slate-900 dark:hover:bg-[#1E293B] dark:text-[#E2E8F0] dark:hover:text-white transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                      >
                        <span className="flex items-center gap-2.5">
                          <Package size={15} className="text-slate-500 dark:text-[#94A3B8] shrink-0" />
                          <span className="font-medium text-xs">My Orders</span>
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-[#94A3B8] tabular-nums">
                          {ordersCount > 0 ? `${ordersCount}` : '0'}
                        </span>
                      </button>

                      <div className="my-1 border-t border-[var(--header-dropdown-border)]" />

                      {/* 5. Notifications & Rules */}
                      <button
                        type="button"
                        role="menuitem"
                        id="opt-notifications"
                        onClick={() => {
                          setIsHeaderOptionsOpen(false);
                          setShowRulesModal(true);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-100 text-slate-700 hover:text-slate-900 dark:hover:bg-[#1E293B] dark:text-[#E2E8F0] dark:hover:text-white transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                      >
                        <span className="flex items-center gap-2.5">
                          <Bell
                            size={15}
                            className={
                              hasFirestorePermissionError
                                ? 'text-amber-500 dark:text-amber-400 shrink-0'
                                : 'text-slate-500 dark:text-[#94A3B8] shrink-0'
                            }
                          />
                          <span className="font-medium text-xs">Notifications & Rules</span>
                        </span>
                        {hasFirestorePermissionError && (
                          <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">Action Req.</span>
                        )}
                      </button>

                      {/* 6. Offline Mode Toggle */}
                      <button
                        type="button"
                        role="menuitem"
                        id="opt-offline-mode"
                        onClick={() => {
                          setIsHeaderOptionsOpen(false);
                          toggleSimulation();
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-100 text-slate-700 hover:text-slate-900 dark:hover:bg-[#1E293B] dark:text-[#E2E8F0] dark:hover:text-white transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                      >
                        <span className="flex items-center gap-2.5">
                          {!isOnline ? (
                            <WifiOff size={15} className="text-amber-500 dark:text-amber-400 shrink-0" />
                          ) : (
                            <Wifi size={15} className="text-slate-500 dark:text-[#94A3B8] shrink-0" />
                          )}
                          <span className="font-medium text-xs">Offline Mode</span>
                        </span>
                        <span
                          className={`text-[11px] ${
                            !isOnline
                              ? 'text-amber-600 dark:text-amber-400 font-medium'
                              : 'text-slate-500 dark:text-[#94A3B8]'
                          }`}
                        >
                          {!isOnline ? 'Active' : 'Online'}
                        </span>
                      </button>

                      {/* 7. Get Started Tour */}
                      <button
                        type="button"
                        role="menuitem"
                        id="opt-get-started-tour"
                        onClick={() => {
                          setIsHeaderOptionsOpen(false);
                          setIsTourOpen(true);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-100 text-slate-700 hover:text-slate-900 dark:hover:bg-[#1E293B] dark:text-[#E2E8F0] dark:hover:text-white transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                      >
                        <span className="flex items-center gap-2.5">
                          <Compass size={15} className="text-slate-500 dark:text-[#94A3B8] shrink-0" />
                          <span className="font-medium text-xs">Get Started Tour</span>
                        </span>
                      </button>

                      {/* 8. Settings */}
                      <button
                        type="button"
                        role="menuitem"
                        id="opt-settings"
                        onClick={() => {
                          setIsHeaderOptionsOpen(false);
                          setActiveSection('Settings');
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-100 text-slate-700 hover:text-slate-900 dark:hover:bg-[#1E293B] dark:text-[#E2E8F0] dark:hover:text-white transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                      >
                        <span className="flex items-center gap-2.5">
                          <Settings size={15} className="text-slate-500 dark:text-[#94A3B8] shrink-0" />
                          <span className="font-medium text-xs">Settings</span>
                        </span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </header>

          {/* Firestore Notice Banner if permission is denied */}
          {hasFirestorePermissionError && (
            <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <AlertCircle size={14} className="text-amber-600 shrink-0" />
                <span>
                  <strong>Firestore Notice:</strong> Cloud Firestore in project <code className="font-bold">dmm-network-acaf1</code> has default locked rules. Items are safely saved in local storage.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowRulesModal(true)}
                className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-[11px] shrink-0 cursor-pointer"
              >
                View 1-Minute Fix
              </button>
            </div>
          )}

          {/* Horizontal Text-Only Navigation Tab Section + Action Bar */}
          {showSubTabsAndButtons && (
            <div id="section-subtabs-toolbar" className="relative z-30 w-full shrink-0">
              <NavigationTabs
                tabs={activeNavigationTabs}
                activeTab={activeSubTab}
                onSelectTab={handleSelectSubTab}
                ariaLabel={`${activeSection} navigation tabs`}
              />

              {/* Secondary Context Strip: Section Context & Sync Status */}
              {activeSection !== 'Solo Parent' && (
                <div
                  id="section-action-buttons"
                  ref={actionButtonsRef}
                  className="w-full bg-zinc-50/90 dark:bg-[#0F172A]/85 border-b border-[#E5E7EB] dark:border-[#374151] px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-2.5"
                >
                  {/* Section Context & Sync Indicator */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs sm:text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                      {activeSection}
                    </span>
                    <span className="text-[#9CA3AF]" aria-hidden="true">/</span>
                    <span className="text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF] truncate">
                      {activeTabDisplayLabel}
                    </span>
                    {tabItems.some((i) => i.isLocalOnly) ? (
                      <button
                        type="button"
                        onClick={() => setShowRulesModal(true)}
                        className="text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:underline cursor-pointer whitespace-nowrap ml-1"
                      >
                        Local Storage (Rules Pending)
                      </button>
                    ) : (
                      <span className="hidden md:inline text-[11px] font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap ml-1">
                        Synced
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Pending Collaboration Email Banner (Accept or Decline up to 20 collaborations) */}
          {pendingCollabInvites.length > 0 && !dismissedCollabBanner && (
            <div className="mx-4 sm:mx-6 lg:mx-8 mt-3 p-3 rounded-xl text-xs font-semibold flex items-center justify-between border gap-3 bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200">
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail size={16} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span className="leading-tight">
                  You have <strong>{pendingCollabInvites.length}</strong> pending collaboration email invite{pendingCollabInvites.length > 1 ? 's' : ''}. Accept or decline up to {MAX_COLLABORATION_INVITES} invites ({acceptedCollabCount}/{MAX_COLLABORATION_INVITES} used).
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowCollaborationInvitesModal(true)}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
                >
                  Review Emails
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedCollabBanner(true)}
                  className="p-1 text-indigo-500 hover:text-indigo-800 dark:hover:text-indigo-100 cursor-pointer"
                  aria-label="Dismiss collaboration banner"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Action Success Alert Notification */}
          {actionNotice && (() => {
            const isQuotaError =
              (actionNotice.toLowerCase().includes('quota limit') ||
                actionNotice.toLowerCase().includes('limit exceeded') ||
                (actionNotice.toLowerCase().includes('quota') && actionNotice.toLowerCase().includes('exceeded'))) &&
              !actionNotice.toLowerCase().includes('success');
            return (
              <div
                className={`mx-4 sm:mx-6 lg:mx-8 mt-3 p-3 rounded-xl text-xs font-semibold flex items-center justify-between border gap-2 ${
                  isQuotaError
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                <div className="flex items-center gap-2.5 flex-1 flex-wrap sm:flex-nowrap min-w-0">
                  <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                    {isQuotaError ? (
                      <AlertCircle size={16} className="text-rose-600 shrink-0" />
                    ) : (
                      <CheckCircle size={16} className="text-emerald-600 shrink-0" />
                    )}
                    <span className="leading-tight">{actionNotice}</span>
                  </div>
                  {isQuotaError && (
                    <UpgradePlanButton
                      id="btn-quota-banner-upgrade"
                      onClick={() => {
                        setActiveSection('Upgrade');
                        setActionNotice('');
                      }}
                      size="sm"
                      className="sm:ml-2"
                    />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActionNotice('')}
                  className={`p-1 cursor-pointer shrink-0 ${
                    isQuotaError
                      ? 'text-rose-600 hover:text-rose-900'
                      : 'text-emerald-600 hover:text-emerald-900'
                  }`}
                >
                  <X size={14} />
                </button>
              </div>
            );
          })()}

          {/* Main Page Area */}
          {['Pages', 'Events'].includes(activeSection) ? (
            <div className="flex-1 w-full h-full min-h-0 overflow-hidden flex flex-col p-0">
              {activeSection === 'Pages' && (
                <PagesEventsManager
                  type="Pages"
                  currentUser={currentUser}
                  currentUserProfile={currentUserProfile}
                  quotaCounts={quotaCounts}
                  activeTier={activeQuotaTier}
                  onActionNotice={setActionNotice}
                  onSelectTier={() => setActiveSection('Upgrade')}
                />
              )}
              {activeSection === 'Events' && (
                <PagesEventsManager
                  type="Events"
                  currentUser={currentUser}
                  currentUserProfile={currentUserProfile}
                  quotaCounts={quotaCounts}
                  activeTier={activeQuotaTier}
                  onActionNotice={setActionNotice}
                  onSelectTier={() => setActiveSection('Upgrade')}
                />
              )}
            </div>
          ) : (
            <div className="flex-1 p-3.5 sm:p-6 lg:p-8 flex items-center justify-center overflow-auto min-h-0">
              {!showSubTabsAndButtons ? (
                <div className="w-full h-full overflow-y-auto p-2 sm:p-4">
                {activeSection === 'Home' && (
                  <HomeView
                    allCategoriesItems={allCategoriesItems}
                    isLoading={homeFeedLoading}
                    error={homeFeedError}
                    onRetry={() => setHomeFeedRetryKey((k) => k + 1)}
                    currentUser={currentUser}
                    currentUserProfile={currentUserProfile}
                    pendingCollabInvites={pendingCollabInvites}
                    showDetailedMetrics={showDetailedMetrics}
                    analyticsSummary={{
                      totalLikes: firestoreOverallMetrics?.totalLikes ?? analyticsData.totalLikes,
                      totalReacts: firestoreOverallMetrics?.totalReacts ?? analyticsData.totalReacts,
                      totalShares: firestoreOverallMetrics?.totalShares ?? analyticsData.totalShares,
                      totalComments: firestoreOverallMetrics?.totalComments ?? analyticsData.totalComments,
                      totalVotes: firestoreOverallMetrics?.totalVotes ?? analyticsData.totalVotes,
                      totalAnswers: firestoreOverallMetrics?.totalAnswers ?? analyticsData.totalAnswers,
                      totalProductClicks: firestoreOverallMetrics?.totalProductClicks ?? analyticsData.totalProductClicks,
                      totalOrders: firestoreOverallMetrics?.totalOrders ?? (ordersCount || analyticsData.totalOrders)
                    }}
                    onOpenItem={(item: any, categoryKey: HomeCategoryKey) => {
                      if (!item) return;
                      if (categoryKey === 'pages') {
                        setSelectedItemDetail(null);
                        const pageSlug = item.id || item.username || item.pageUsername || '';
                        if (pageSlug) {
                          window.history.replaceState(null, '', `${window.location.pathname}#page=${encodeURIComponent(pageSlug)}`);
                        }
                        setActiveSection('Pages');
                        return;
                      }
                      if (categoryKey === 'events') {
                        setSelectedItemDetail(null);
                        const eventSlug = item.id || item.username || '';
                        if (eventSlug) {
                          window.history.replaceState(null, '', `${window.location.pathname}#event=${encodeURIComponent(eventSlug)}`);
                        }
                        setActiveSection('Events');
                        return;
                      }

                      const nonTabbedSections = [
                        'Home', 'Pages', 'Events', 'Archives', 'Quota', 'Upgrade', 'Settings',
                        'Activity Log', 'Help', 'About', 'Terms of Service', 'Privacy Policy',
                        'Community Standards', 'TV Schedule', 'Weather', 'Catch Now', 'Gemini',
                        'Generate AI Image', 'Livestream News RTMP', 'Livestream', 'News RTMP',
                        'Games', 'Timer', 'Tags'
                      ];
                      const subTabMap: Record<Exclude<HomeCategoryKey, 'pages' | 'events'>, SubTab> = {
                        videos: 'Videos',
                        shorts: 'Shorts',
                        showbizNews: 'Showbiz News',
                        photos: 'Photos',
                        polls: 'Polls',
                        quiz: 'Quizzes',
                        products: 'Products'
                      };
                      const nextSubTab = subTabMap[categoryKey];
                      const fallbackSection: DashboardSection = categoryKey === 'showbizNews' ? 'News' : 'Entertainment';
                      const nextSection: DashboardSection =
                        item.section && !nonTabbedSections.includes(item.section)
                          ? item.section
                          : fallbackSection;

                      if (categoryKey === 'products') {
                        handleRecordProductClick(item?.id);
                      }
                      setActiveSection(nextSection);
                      setActiveSubTab(nextSubTab);
                      setSelectedItemDetail(item);
                    }}
                    onNavigateSection={(sec, sub) => {
                      setSelectedItemDetail(null);
                      setActiveSection(sec);
                      if (sub) {
                        setActiveSubTab(sub);
                      }
                    }}
                    onOpenNotifications={() => setShowCollaborationInvitesModal(true)}
                    onOpenProfile={() => handleAccountDropdownAction('my-profile')}
                  />
                )}
                {activeSection === 'Quota' && (
                  <QuotaView
                    quotaCounts={{
                      ...quotaCounts,
                      shopping: quotaCounts.shopping !== undefined ? quotaCounts.shopping : quotaCounts.products
                    }}
                    quotaSizes={{
                      ...quotaSizes,
                      shopping: quotaSizes.shopping !== undefined ? quotaSizes.shopping : quotaSizes.products
                    }}
                    activeTier={activeQuotaTier}
                    snapshotsReady={!homeFeedLoading}
                    authoritativeStatus={authoritativeQuotaStatus}
                    onSelectTier={handleSelectTier}
                    onNavigateToUpgrade={() => setActiveSection('Upgrade')}
                    onResetQuota={() => {
                      setQuotaStateRevision((r) => r + 1);
                      setActionNotice('Quota successfully reset for this month! Your monthly resource balances and AI tokens have been replenished.');
                      setTimeout(() => setActionNotice(''), 5000);
                    }}
                  />
                )}
                {activeSection === 'Upgrade' && (
                  <UpgradeView
                    activeTier={activeQuotaTier}
                    currentUserProfile={currentUserProfile}
                    onSelectTier={handleSelectTier}
                  />
                )}

                {activeSection === 'Settings' && (
                  <SettingsView
                    currentUser={currentUser}
                    currentUserProfile={currentUserProfile}
                    settingsDisplayName={settingsDisplayName}
                    setSettingsDisplayName={setSettingsDisplayName}
                    settingsUsername={settingsUsername}
                    setSettingsUsername={setSettingsUsername}
                    settingsPhotoURL={settingsPhotoURL}
                    setSettingsPhotoURL={setSettingsPhotoURL}
                    settingsLanguage={settingsLanguage}
                    setSettingsLanguage={setSettingsLanguage}
                    settingsBillingStreet={settingsBillingStreet}
                    setSettingsBillingStreet={setSettingsBillingStreet}
                    settingsBillingCity={settingsBillingCity}
                    setSettingsBillingCity={setSettingsBillingCity}
                    settingsBillingState={settingsBillingState}
                    setSettingsBillingState={setSettingsBillingState}
                    settingsBillingPostalCode={settingsBillingPostalCode}
                    setSettingsBillingPostalCode={setSettingsBillingPostalCode}
                    settingsBillingCountry={settingsBillingCountry}
                    setSettingsBillingCountry={setSettingsBillingCountry}
                    settingsCardholderName={settingsCardholderName}
                    setSettingsCardholderName={setSettingsCardholderName}
                    settingsCardNumber={settingsCardNumber}
                    handleSettingsCardNumberInput={handleSettingsCardNumberInput}
                    settingsExpiry={settingsExpiry}
                    handleSettingsExpiryInput={handleSettingsExpiryInput}
                    settingsCvv={settingsCvv}
                    handleSettingsCvvInput={handleSettingsCvvInput}
                    paymentTouched={paymentTouched}
                    setPaymentTouched={setPaymentTouched}
                    paymentValidation={paymentValidation}
                    isSavingSettings={isSavingSettings}
                    handleSaveSettings={handleSaveSettings}
                    themeMode={themeMode}
                    setThemeMode={setThemeMode}
                    isDarkMode={isDarkMode}
                    isPhotoLocked={isPhotoLocked}
                    lastPhotoUpdateMs={lastPhotoUpdateMs}
                    nextAllowedPhotoDateFormatted={nextAllowedPhotoDateFormatted}
                    daysUntilNextPhotoEdit={daysUntilNextPhotoEdit}
                    handleSimulateYearPassed={handleSimulateYearPassed}
                    photoHistory={photoHistory}
                    setShowPhotoHistoryModal={setShowPhotoHistoryModal}
                    addToPhotoHistory={addToPhotoHistory}
                    isProfileNameLocked={isProfileNameLocked}
                    lastProfileNameUpdateMs={lastProfileNameUpdateMs}
                    nextAllowedProfileNameDateFormatted={nextAllowedProfileNameDateFormatted}
                    daysUntilNextProfileNameEdit={daysUntilNextProfileNameEdit}
                    handleSimulate100DaysPassed={handleSimulate100DaysPassed}
                    setShowTagManagerModal={setShowTagManagerModal}
                    newEmailInput={newEmailInput}
                    setNewEmailInput={setNewEmailInput}
                    emailCurrentPassword={emailCurrentPassword}
                    setEmailCurrentPassword={setEmailCurrentPassword}
                    emailLoading={emailLoading}
                    emailMsg={emailMsg}
                    handleChangeEmail={handleChangeEmail}
                    handleSendCurrentEmailVerification={handleSendCurrentEmailVerification}
                    currentEmailVerificationSending={currentEmailVerificationSending}
                    passwordCurrentPassword={passwordCurrentPassword}
                    setPasswordCurrentPassword={setPasswordCurrentPassword}
                    newPasswordInput={newPasswordInput}
                    setNewPasswordInput={setNewPasswordInput}
                    confirmPasswordInput={confirmPasswordInput}
                    setConfirmPasswordInput={setConfirmPasswordInput}
                    passwordLoading={passwordLoading}
                    passwordMsg={passwordMsg}
                    handleChangePassword={handleChangePassword}
                    handleSendResetEmail={handleSendResetEmail}
                    resetEmailSending={resetEmailSending}
                    showDeactivateSection={showDeactivateSection}
                    setShowDeactivateSection={setShowDeactivateSection}
                    deactivateReasonInput={deactivateReasonInput}
                    setDeactivateReasonInput={setDeactivateReasonInput}
                    deactivatePassword={deactivatePassword}
                    setDeactivatePassword={setDeactivatePassword}
                    deactivateLoading={deactivateLoading}
                    deactivateMsg={deactivateMsg}
                    setDeactivateMsg={setDeactivateMsg}
                    handleDeactivateAccount={handleDeactivateAccount}
                    showDeactivateConfirm={showDeactivateConfirm}
                    setShowDeactivateConfirm={setShowDeactivateConfirm}
                    deletionReason={deletionReason}
                    setDeletionReason={setDeletionReason}
                    handleDeleteAccount={handleDeleteAccount}
                    setActionNotice={setActionNotice}
                  />
                )}
                {activeSection === 'Activity Log' && (
                  <ActivityLogView
                    userId={currentUser?.uid}
                    userEmail={currentUser?.email || undefined}
                    userName={currentUserProfile?.fullName || currentUser?.displayName || undefined}
                    userPhotoURL={currentUserProfile?.photoURL || currentUser?.photoURL || undefined}
                    onNavigateToSection={(sec) => setActiveSection(sec as any)}
                  />
                )}
                {activeSection === 'Tags' && (
                  <TagsManagementSection
                    currentUser={currentUser}
                    variant="page"
                    initialSelectedTag={initialTagsPageTag}
                    onTagsUpdated={() => setItemsRetryKey((k) => k + 1)}
                  />
                )}
                {activeSection === 'Help' && (
                  <HelpView
                    currentUser={currentUser}
                    onStartTour={() => setIsTourOpen(true)}
                    onNavigateSection={(sec, sub) => {
                      setSelectedItemDetail(null);
                      setActiveSection(sec);
                      if (sub) setActiveSubTab(sub);
                    }}
                  />
                )}
                {activeSection === 'About' && (
                  <AboutView
                    onNavigateSection={(sec) => {
                      setSelectedItemDetail(null);
                      setActiveSection(sec);
                    }}
                  />
                )}
                {activeSection === 'Community Standards' && (
                  <CommunityStandardsView
                    currentUser={currentUser}
                    onNavigateSection={(sec) => {
                      setSelectedItemDetail(null);
                      setActiveSection(sec);
                    }}
                  />
                )}
                {activeSection === 'TV Schedule' && (
                  <TVScheduleView
                    currentUser={currentUser}
                    currentUserProfile={currentUserProfile}
                    onActionNotice={setActionNotice}
                  />
                )}
                {activeSection === 'Weather' && (
                  <WeatherSection />
                )}
                {activeSection === 'Livestream' && (
                  <div className="w-full h-full max-w-4xl mx-auto space-y-4 sm:space-y-6 py-4 sm:py-6 px-3 sm:px-6 overflow-y-auto">
                    <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-5 sm:p-8 lg:p-10 shadow-sm space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 dark:border-zinc-800 pb-5">
                        <div className="flex items-center gap-3.5">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                            isLivestreamLive && isOnline
                              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/50'
                              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 border-zinc-200 dark:border-zinc-700'
                          }`}>
                            <Radio size={24} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h2 className="text-lg sm:text-xl font-black text-zinc-900 dark:text-white tracking-tight">
                                Livestream Broadcast Center
                              </h2>
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                                isLivestreamLive && isOnline
                                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                                  : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                              }`}>
                                {isLivestreamLive && isOnline && <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />}
                                {isLivestreamLive && isOnline ? 'LIVE' : 'OFFLINE'}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                              Manage live broadcast signal status and switch to RTMP ingest streams or live programming.
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setIsLivestreamLive((prev) => !prev)}
                          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 min-h-[40px] ${
                            isLivestreamLive
                              ? 'bg-rose-600 hover:bg-rose-700 text-white'
                              : 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90'
                          }`}
                        >
                          {isLivestreamLive ? 'End Live Signal' : 'Go Live'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <button
                          type="button"
                          onClick={() => setActiveSection('News RTMP')}
                          className="text-left p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/60 hover:border-blue-500/50 transition-all cursor-pointer space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-zinc-900 dark:text-white">News RTMP Keys</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              isRtmpConnected && isOnline
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                            }`}>
                              {isRtmpConnected && isOnline ? 'CONNECTED' : 'OFFLINE'}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            Open RTMP endpoints and stream keys for live feeds.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveSection('Catch Now')}
                          className="text-left p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/60 hover:border-blue-500/50 transition-all cursor-pointer space-y-1.5"
                        >
                          <span className="text-xs font-bold text-zinc-900 dark:text-white block">Catch Now Streams</span>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            Jump directly to live broadcast channels and replays.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveSection('TV Schedule')}
                          className="text-left p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/60 hover:border-blue-500/50 transition-all cursor-pointer space-y-1.5"
                        >
                          <span className="text-xs font-bold text-zinc-900 dark:text-white block">TV Schedule</span>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            Review program lineup and scheduled live airings.
                          </p>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                {(activeSection === 'Livestream News RTMP' || activeSection === 'News RTMP') && (
                  <NewsRtmpEndpointsView
                    isConnected={isRtmpConnected && isOnline}
                    onToggleConnection={() => setIsRtmpConnected((prev) => !prev)}
                    onReturnToDashboard={() => setActiveSection('Home')}
                  />
                )}
                {activeSection === 'Catch Now' && (
                  <CatchNowView
                    currentUser={currentUser}
                    currentUserProfile={currentUserProfile}
                  />
                )}
                {activeSection === 'Gemini' && (
                  <GeminiView
                    currentUser={currentUser}
                    currentUserProfile={currentUserProfile}
                    activeQuotaTier={activeQuotaTier}
                    onNavigateUpgrade={() => setActiveSection('Upgrade')}
                  />
                )}
                {activeSection === 'Generate AI Image' && (
                  <GenerateAIImageView
                    currentUser={currentUser}
                    currentUserProfile={currentUserProfile}
                    activeQuotaTier={activeQuotaTier}
                    onNavigateUpgrade={() => setActiveSection('Upgrade')}
                  />
                )}
                {activeSection === 'Games' && (
                  <GamesView />
                )}
                {activeSection === 'Timer' && (
                  <TimerView />
                )}
                {activeSection === 'Archives' && (
                  tabItems.length === 0 ? (
                    <div
                      key={`${activeSection}-${activeSubTab}`}
                      id={`blank-page-${activeSection.toLowerCase()}-${activeSubTab.toLowerCase().replace(/\s+/g, '-')}`}
                      className="w-full h-full min-h-[300px] sm:min-h-[420px] bg-white dark:bg-zinc-900/60 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 flex flex-col items-center justify-center text-zinc-400 p-6 sm:p-10 shadow-2xs text-center"
                    >
                      <div className="w-14 h-14 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-500 dark:text-zinc-400 mb-3 shadow-2xs">
                        <Archive size={28} />
                      </div>
                      <h3 className="text-base font-bold text-zinc-800 dark:text-zinc-100">
                        DMM Archives &bull; {activeSubTab}
                      </h3>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-md">
                        No archived media in {activeSubTab}. Content archived via Bulk Edit will appear here and can be restored at any time.
                      </p>
                    </div>
                  ) : (
                    <div className="w-full h-full overflow-y-auto pr-1 space-y-4">
                      <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
                        <div>
                          <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100 flex items-center gap-2">
                            <Archive size={16} className="text-amber-500" />
                            Archived {activeSubTab} ({sortedTabItems.length})
                          </h3>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            Archived items are preserved here and hidden from your active media feeds.
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                        {sortedTabItems.map((item) => (
                          <div
                            key={item.id}
                            className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col justify-between gap-3 text-white shadow-md"
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold">
                                  Archived
                                </span>
                                {item.originalSection && (
                                  <span>From: {item.originalSection}</span>
                                )}
                              </div>
                              <h4 className="font-bold text-sm text-zinc-100 line-clamp-1">{item.title || 'Untitled'}</h4>
                              {item.description && (
                                <p className="text-xs text-zinc-400 line-clamp-2">{item.description}</p>
                              )}
                            </div>
                            <div className="flex items-center justify-between pt-2.5 border-t border-zinc-800 text-xs">
                              <span className="text-[11px] text-zinc-500 font-mono">
                                {item.views !== undefined ? `${item.views} views` : '0 views'}
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleRestoreArchivedItem(item)}
                                  className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                                  title="Restore to active feed"
                                >
                                  <RotateCcw size={12} className="text-emerald-400" />
                                  <span>Restore</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem(item)}
                                  className="p-1.5 rounded-lg hover:bg-rose-950/50 text-zinc-400 hover:text-rose-400 transition-colors cursor-pointer"
                                  title="Move to Trash"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                )}
                {activeSection === 'Terms of Service' && (
                  <TermsOfServiceView
                    currentUser={currentUser}
                    onNavigateSection={(sec) => {
                      setSelectedItemDetail(null);
                      setActiveSection(sec);
                    }}
                  />
                )}
                {activeSection === 'Privacy Policy' && (
                  <PrivacyPolicyView
                    currentUser={currentUser}
                    onNavigateSection={(sec) => {
                      setSelectedItemDetail(null);
                      setActiveSection(sec);
                    }}
                  />
                )}
              </div>
            ) : itemsLoading ? (
              <div className="w-full h-full overflow-y-auto pr-1 space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                      {activeSection} &bull; {activeTabDisplayLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                    <span>Syncing with Cloud Firestore...</span>
                  </div>
                </div>

                <ItemCardSkeletonGrid activeSubTab={activeSubTab} viewMode={currentViewMode} />
              </div>
            ) : activeSection === 'Solo Parent' ? (
              activeSubTab === 'Google' ? (
                <div className="w-full h-full flex items-center justify-center p-4">
                  <SoloParentGoogleWidgetOne />
                </div>
              ) : activeSubTab === 'X (formerly Twitter)' ? (
                <div className="w-full h-full flex items-center justify-center p-4">
                  <SoloParentTwitterWidgetOne />
                </div>
              ) : activeSubTab === 'Instagram' ? (
                <div className="w-full h-full flex items-center justify-center p-4">
                  <SoloParentInstagramWidgetOne />
                </div>
              ) : activeSubTab === 'TikTok' ? (
                <div className="w-full h-full flex items-center justify-center p-4">
                  <SoloParentTikTokWidgetOne />
                </div>
              ) : activeSubTab === 'Patreon' ? (
                <div className="w-full h-full flex items-center justify-center p-4">
                  <SoloParentPatreonWidgetOne />
                </div>
              ) : activeSubTab === 'Twitch' ? (
                <div className="w-full h-full flex items-center justify-center p-4">
                  <SoloParentTwitchWidgetOne />
                </div>
              ) : (
                <SoloParentView
                  currentUser={currentUser}
                  setActionNotice={setActionNotice}
                />
              )
            ) : itemsError && tabItems.length === 0 ? (
              <motion.div
                key={`error-${activeSection}-${activeSubTab}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="w-full h-full min-h-[280px] sm:min-h-[380px] bg-white dark:bg-[#1F2937] rounded-2xl border border-rose-200 dark:border-rose-500/30 flex flex-col items-center justify-center p-5 sm:p-8 shadow-sm text-center"
              >
                <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-500/15 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-3">
                  <AlertCircle size={24} />
                </div>
                <h3 className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">
                  Failed to load {currentItemLabel} content
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1 max-w-md mb-4">
                  {itemsError}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setItemsError(null);
                      setItemsLoading(true);
                      setItemsRetryKey((k) => k + 1);
                    }}
                    className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                  >
                    <RefreshCw size={14} />
                    <span>Try Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateClick}
                    className="px-4 py-2 bg-[#F3F4F6] hover:bg-[#E5E7EB] dark:bg-[#111827] dark:hover:bg-[#273449] text-[#111827] dark:text-[#F9FAFB] border border-[#E5E7EB] dark:border-[#374151] rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus size={14} />
                    <span>Create {currentItemLabel}</span>
                  </button>
                </div>
              </motion.div>
            ) : activeSubTab === 'Videos' && selectedItemDetail ? (
              <div className="w-full h-full overflow-y-auto pr-1">
                <VideoWatchView
                  item={selectedItemDetail}
                  subTab={activeSubTab}
                  currentUser={currentUser}
                  currentUserProfile={currentUserProfile}
                  relatedFallbackItems={tabItems}
                  onSelectVideo={(relItem) => setSelectedItemDetail(relItem)}
                  onEdit={(it) => handleEditItem(it)}
                  onDelete={(it) => handleDeleteItem(it)}
                  onSelectTag={(tag) => {
                    setSelectedTagFilter(tag);
                    setSelectedItemDetail(null);
                  }}
                  onNavigateToTagsPage={handleNavigateToTagsPage}
                />
              </div>
            ) : activeSubTab === 'Shorts' && selectedItemDetail ? (
              <div className="w-full h-full overflow-y-auto pr-1">
                <ShortsWatchView
                  item={selectedItemDetail}
                  subTab={activeSubTab}
                  currentUser={currentUser}
                  currentUserProfile={currentUserProfile}
                  relatedFallbackItems={tabItems}
                  onSelectShort={(relItem) => setSelectedItemDetail(relItem)}
                  onEdit={(it) => handleEditItem(it)}
                  onDelete={(it) => handleDeleteItem(it)}
                  onSelectTag={(tag) => {
                    setSelectedTagFilter(tag);
                    setSelectedItemDetail(null);
                  }}
                  onNavigateToTagsPage={handleNavigateToTagsPage}
                />
              </div>
            ) : activeSubTab === 'Showbiz News' && selectedItemDetail ? (
              <div className="w-full h-full overflow-y-auto pr-1">
                <ShowbizNewsView
                  item={selectedItemDetail}
                  subTab={activeSubTab}
                  currentUser={currentUser}
                  currentUserProfile={currentUserProfile}
                  relatedFallbackItems={tabItems}
                  onSelectArticle={(relItem) => setSelectedItemDetail(relItem)}
                  onEdit={(it) => handleEditItem(it)}
                  onDelete={(it) => handleDeleteItem(it)}
                  onSelectTag={(tag) => {
                    setSelectedTagFilter(tag);
                    setSelectedItemDetail(null);
                  }}
                  onNavigateToTagsPage={handleNavigateToTagsPage}
                />
              </div>
            ) : activeSubTab === 'Photos' && selectedItemDetail ? (
              <div className="w-full h-full overflow-y-auto pr-1">
                <PhotosView
                  item={selectedItemDetail}
                  subTab={activeSubTab}
                  currentUser={currentUser}
                  currentUserProfile={currentUserProfile}
                  relatedFallbackItems={tabItems}
                  onSelectPhoto={(relItem) => setSelectedItemDetail(relItem)}
                  onEdit={(it) => handleEditItem(it)}
                  onDelete={(it) => handleDeleteItem(it)}
                  onSelectTag={(tag) => {
                    setSelectedTagFilter(tag);
                    setSelectedItemDetail(null);
                  }}
                  onNavigateToTagsPage={handleNavigateToTagsPage}
                />
              </div>
            ) : activeSubTab === 'Polls' && selectedItemDetail ? (
              <div className="w-full h-full overflow-y-auto pr-1">
                <PollViewer
                  item={selectedItemDetail}
                  subTab={activeSubTab}
                  currentUser={currentUser}
                  currentUserProfile={currentUserProfile}
                  relatedFallbackItems={tabItems}
                  onSelectPoll={(relItem) => setSelectedItemDetail(relItem)}
                  onEdit={(it) => handleEditItem(it)}
                  onDelete={(it) => handleDeleteItem(it)}
                  onSelectTag={(tag) => {
                    setSelectedTagFilter(tag);
                    setSelectedItemDetail(null);
                  }}
                  onNavigateToTagsPage={handleNavigateToTagsPage}
                />
              </div>
            ) : activeSubTab === 'Quizzes' && selectedItemDetail ? (
              <div className="w-full h-full overflow-y-auto pr-1">
                <QuizViewer
                  item={selectedItemDetail}
                  subTab={activeSubTab}
                  currentUser={currentUser}
                  currentUserProfile={currentUserProfile}
                  relatedFallbackItems={tabItems}
                  onSelectQuiz={(relItem) => setSelectedItemDetail(relItem)}
                  onEdit={(it) => handleEditItem(it)}
                  onDelete={(it) => handleDeleteItem(it)}
                  onSelectTag={(tag) => {
                    setSelectedTagFilter(tag);
                    setSelectedItemDetail(null);
                  }}
                  onNavigateToTagsPage={handleNavigateToTagsPage}
                />
              </div>
            ) : activeSubTab === 'Products' && selectedItemDetail ? (
              <div className="w-full h-full overflow-y-auto pr-1">
                <ProductViewer
                  item={selectedItemDetail}
                  subTab={activeSubTab}
                  currentUser={currentUser}
                  currentUserProfile={currentUserProfile}
                  relatedFallbackItems={tabItems}
                  onSelectProduct={(relItem) => setSelectedItemDetail(relItem)}
                  onCheckout={(prod, qty) => {
                    // Open Cart/Checkout or handle direct checkout
                    setShowCartModal(true);
                  }}
                  onEdit={(it) => handleEditItem(it)}
                  onDelete={(it) => handleDeleteItem(it)}
                  onSelectTag={(tag) => {
                    setSelectedTagFilter(tag);
                    setSelectedItemDetail(null);
                  }}
                  onNavigateToTagsPage={handleNavigateToTagsPage}
                />
              </div>
            ) : tabItems.length === 0 ? (
              <div className="w-full h-full overflow-y-auto pr-1 space-y-4">
                <ContentToolbar
                  activeSection={activeSection}
                  activeSubTab={activeSubTab}
                  activeTabDisplayLabel={activeTabDisplayLabel}
                  currentItemLabel={currentItemLabel}
                  totalCount={0}
                  filteredCount={0}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  recentQueries={recentQueries}
                  availableTags={availableTags}
                  onSelectTagFilter={setSelectedTagFilter}
                  onSearchBlur={handleSearchBlur}
                  sortBy={sortBy}
                  onSortChange={handleSetSortBy}
                  viewMode={currentViewMode}
                  onViewModeChange={handleSetViewMode}
                  supportsBulkEdit={isFeedView}
                  isSelectionMode={isSelectionMode}
                  onToggleSelectionMode={setIsSelectionMode}
                  selectedCount={selectedItemIds.size}
                  isAllSelected={false}
                  onToggleSelectAll={handleToggleSelectAll}
                  onClearSelection={handleClearSelection}
                  onEditSelected={handleEditSelected}
                  onMoveSelected={() => setActiveBulkModal('move')}
                  onDeleteSelected={() => setActiveBulkModal('delete')}
                  onCreateClick={handleCreateClick}
                  onDeletedClick={() => setActiveModal({ type: 'deleted', item: currentItemLabel })}
                  isArchiveSection={activeSection === 'Archives'}
                />

                <motion.div
                  key={`empty-${activeSection}-${activeSubTab}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  id={`blank-page-${activeSection.toLowerCase()}-${activeSubTab.toLowerCase().replace(/\s+/g, '-')}`}
                  className="w-full min-h-[260px] sm:min-h-[340px] bg-white dark:bg-[#1F2937] rounded-2xl border border-dashed border-[#D1D5DB] dark:border-[#374151] flex flex-col items-center justify-center text-[#6B7280] dark:text-[#9CA3AF] p-4 sm:p-8 shadow-xs text-center transition-colors"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#F3F4F6] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] flex items-center justify-center text-[#6B7280] dark:text-[#9CA3AF] mb-3 shadow-2xs">
                    <Plus size={24} />
                  </div>
                  <h3 className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">No {currentItemLabel} items yet</h3>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1 max-w-sm mb-4">
                    Click the button below to create your first {currentItemLabel.toLowerCase()} in {activeSection}.
                  </p>
                  <button
                    type="button"
                    onClick={handleCreateClick}
                    className="px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-[0.98] flex items-center gap-1.5"
                  >
                    <Plus size={15} />
                    <span>Create {currentItemLabel}</span>
                  </button>
                </motion.div>
              </div>
            ) : (
              <motion.div
                key={`content-${activeSection}-${activeSubTab}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className={`w-full h-full overflow-y-auto pr-1 space-y-4 ${
                  isFeedView && selectedItemIds.size > 0 ? 'pb-36 sm:pb-28 lg:pb-24' : 'pb-6'
                }`}
              >
                <ContentToolbar
                  activeSection={activeSection}
                  activeSubTab={activeSubTab}
                  activeTabDisplayLabel={activeTabDisplayLabel}
                  currentItemLabel={currentItemLabel}
                  totalCount={tabItems.length}
                  filteredCount={sortedTabItems.length}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  recentQueries={recentQueries}
                  availableTags={availableTags}
                  onSelectTagFilter={setSelectedTagFilter}
                  onSearchBlur={handleSearchBlur}
                  sortBy={sortBy}
                  onSortChange={handleSetSortBy}
                  viewMode={currentViewMode}
                  onViewModeChange={handleSetViewMode}
                  supportsBulkEdit={isFeedView}
                  isSelectionMode={isSelectionMode}
                  onToggleSelectionMode={setIsSelectionMode}
                  selectedCount={selectedItemIds.size}
                  isAllSelected={
                    sortedTabItems.length > 0 &&
                    sortedTabItems.every((it) => selectedItemIds.has(it.id))
                  }
                  onToggleSelectAll={handleToggleSelectAll}
                  onClearSelection={handleClearSelection}
                  onEditSelected={handleEditSelected}
                  onMoveSelected={() => setActiveBulkModal('move')}
                  onDeleteSelected={() => setActiveBulkModal('delete')}
                  onCreateClick={handleCreateClick}
                  onDeletedClick={() => setActiveModal({ type: 'deleted', item: currentItemLabel })}
                  isArchiveSection={activeSection === 'Archives'}
                />

                {/* Tag Filter Bar */}
                {availableTags.length > 0 && (
                  <div className="mb-3.5 pb-2.5 border-b border-[#E5E7EB] dark:border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <TagFilterBar
                      tags={availableTags}
                      selectedTag={selectedTagFilter}
                      onSelectTag={setSelectedTagFilter}
                      totalItemsCount={tabItems.length}
                      userId={currentUser?.uid}
                      className="flex-1 min-w-0"
                    />
                    <button
                      type="button"
                      onClick={() => setShowTagManagerModal(true)}
                      className="self-start sm:self-center px-2.5 py-1 text-[11px] font-bold text-[#374151] dark:text-[#CBD5E1] hover:text-[#111827] dark:hover:text-white bg-[#F3F4F6] dark:bg-[#1E293B] hover:bg-[#E5E7EB] dark:hover:bg-[#334155] border border-[#E5E7EB] dark:border-[#334155] rounded-lg flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors shadow-2xs"
                      title="Manage Tags & Labels"
                    >
                      <Tag size={12} className="text-[#6B7280] dark:text-[#94A3B8]" />
                      <span>Manage Tags</span>
                    </button>
                  </div>
                )}

                {itemsError && !tabItems.some((i) => i.isLocalOnly) && (
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
                    <div className="flex items-center gap-2 min-w-0">
                      <AlertCircle size={15} className="shrink-0" />
                      <span className="truncate">{itemsError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setItemsError(null);
                        setItemsLoading(true);
                        setItemsRetryKey((k) => k + 1);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold shrink-0 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <RefreshCw size={12} />
                      <span>Retry</span>
                    </button>
                  </div>
                )}

                {sortedTabItems.length === 0 ? (
                  <div className="w-full bg-white dark:bg-[#1F2937] rounded-2xl border border-dashed border-[#D1D5DB] dark:border-[#374151] p-8 flex flex-col items-center justify-center text-center shadow-xs">
                    <Search size={24} className="text-[#6B7280] dark:text-[#9CA3AF] mb-2" />
                    <p className="text-xs font-bold text-[#111827] dark:text-[#F9FAFB]">
                      {selectedTagFilter && searchQuery
                        ? `No items found tagged #${selectedTagFilter} matching "${searchQuery}"`
                        : selectedTagFilter
                        ? `No ${currentItemLabel.toLowerCase()} items found with tag #${selectedTagFilter}`
                        : `No ${currentItemLabel.toLowerCase()} items found matching "${searchQuery}"`}
                    </p>
                    <div className="flex items-center gap-2 mt-2.5">
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="px-3 py-1.5 text-xs font-bold text-[#111827] dark:text-[#F9FAFB] bg-[#F3F4F6] hover:bg-[#E5E7EB] dark:bg-[#111827] dark:hover:bg-[#273449] rounded-xl transition-colors cursor-pointer"
                        >
                          Clear search filter
                        </button>
                      )}
                      {selectedTagFilter && (
                        <button
                          type="button"
                          onClick={() => setSelectedTagFilter(null)}
                          className="px-3 py-1.5 text-xs font-bold text-[#111827] dark:text-[#F9FAFB] bg-[#F3F4F6] hover:bg-[#E5E7EB] dark:bg-[#111827] dark:hover:bg-[#273449] rounded-xl transition-colors cursor-pointer"
                        >
                          Clear tag filter
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <motion.div
                      key={`${activeSection}-${activeSubTab}-${currentViewMode}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.2 }}
                      className={
                        currentViewMode === 'list'
                          ? "flex flex-col gap-2.5 sm:gap-3"
                          : currentViewMode === 'grid'
                          ? "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4 items-stretch"
                          : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 items-stretch"
                      }
                    >
                      {sortedTabItems.map((item) => (
                        <ItemCard
                          key={item.id}
                          item={item}
                          currentUser={currentUser}
                          activeSection={activeSection}
                          activeSubTab={activeSubTab}
                          viewMode={currentViewMode}
                          searchQuery={searchQuery}
                          selectedTagFilter={selectedTagFilter}
                          activeMenuId={activeMenuId}
                          setActiveMenuId={setActiveMenuId}
                          selectable={isFeedView}
                          isSelectionMode={isSelectionMode}
                          isSelected={selectedItemIds.has(item.id)}
                          onToggleSelect={handleToggleSelectItem}
                          onSelect={(it) => {
                            if (it?.pricing || activeSubTab === 'Products') {
                              handleRecordProductClick(it?.id);
                            }
                            setSelectedItemDetail(it);
                          }}
                          onEdit={(it) => handleEditItem(it)}
                          onDelete={(it) => handleDeleteItem(it)}
                          onSelectTag={(tag) => setSelectedTagFilter(tag)}
                          onNotice={(msg) => {
                            setActionNotice(msg);
                            setTimeout(() => setActionNotice(''), 3500);
                          }}
                          getDeleteLabel={getDeleteLabel}
                        />
                      ))}
                    </motion.div>
                )}
              
              </motion.div>
            )}
            </div>
          )}
        </main>

        {/* Modal for Create / Edit (Video, Showbiz News, Photos, Polls, Quiz) */}
        {(activeModal?.type === 'create' || activeModal?.type === 'edit') && (
          <CreateModal
            currentUser={currentUser}
            activeSection={activeSection}
            activeSubTab={activeSubTab}
            itemToEdit={activeModal.itemToEdit}
            quotaCounts={quotaCounts}
            activeTier={activeQuotaTier}
            onClose={() => setActiveModal(null)}
            onSelectTier={() => setActiveSection('Upgrade')}
            onSuccess={(msg) => {
              setActionNotice(msg);
              setActiveModal(null);
            }}
          />
        )}

        {/* Modal for Deleted (Video, Showbiz News, Photos, Polls, Quiz) */}
        {activeModal?.type === 'deleted' && (
          <DeletedModal
            currentUser={currentUser}
            activeSection={activeSection}
            activeSubTab={activeSubTab}
            onClose={() => setActiveModal(null)}
            onActionNotice={(msg) => setActionNotice(msg)}
          />
        )}


        {/* Modal for viewing item details (Products) */}
        {selectedItemDetail && !(showSubTabsAndButtons && (activeSubTab === 'Videos' || activeSubTab === 'Shorts' || activeSubTab === 'Showbiz News' || activeSubTab === 'Photos' || activeSubTab === 'Polls' || activeSubTab === 'Quizzes' || activeSubTab === 'Products')) && (
          <ItemDetailModal
            item={selectedItemDetail}
            subTab={activeSubTab}
            currentUser={currentUser}
            currentUserProfile={currentUserProfile}
            onClose={() => setSelectedItemDetail(null)}
            onEdit={(item) => handleEditItem(item)}
            onDelete={() => handleDeleteItem(selectedItemDetail)}
            onSelectTag={(tag) => {
              setSelectedTagFilter(tag);
              setSelectedItemDetail(null);
            }}
            onNavigateToTagsPage={handleNavigateToTagsPage}
          />
        )}

        {/* Account Profile / Account Information Modal (triggered from Sidebar Account Dropdown) */}
        <AccountProfileModal
          isOpen={accountProfileModal.open}
          mode={accountProfileModal.mode}
          onClose={() => setAccountProfileModal((prev) => ({ ...prev, open: false }))}
          fullName={sidebarUserFullName}
          username={currentUserProfile?.username}
          email={sidebarUserEmail}
          emailVerified={currentUser?.emailVerified}
          uid={currentUser?.uid}
          photoURL={currentUserProfile?.photoURL || currentUser?.photoURL || undefined}
          activeTier={activeQuotaTier}
          quotaUsed={totalQuotaUsed}
          quotaLimit={totalQuotaLimit}
          quotaNextResetAt={authoritativeQuotaStatus?.nextResetAt ?? null}
          quotaLastResetAt={authoritativeQuotaStatus?.lastResetAt ?? null}
          profile={currentUserProfile}
          onEditProfile={() => handleAccountDropdownAction('edit-profile')}
          onManageAccount={() => handleAccountDropdownAction('manage-account')}
          onOpenQuota={() => setActiveSection('Quota')}
          onOpenPrivacySecurity={() => handleAccountDropdownAction('privacy-security')}
        />

        {/* Modal for Switching Account */}
        <SwitchAccountModal
          isOpen={activeModal?.type === 'switch-account'}
          onClose={() => setActiveModal(null)}
          onAddAccount={() => setActiveModal({ type: 'add-account', item: 'User' })}
          currentUser={currentUser}
        />

        {/* Modal for Adding Account */}
        <AddAccountModal
          isOpen={activeModal?.type === 'add-account'}
          onClose={() => setActiveModal(null)}
        />

        {/* My Cart Modal */}
        {showCartModal && (
          <MyCartModal
            currentUser={currentUser}
            currentUserProfile={currentUserProfile}
            cartItems={cartItems}
            onUpdateCart={handleUpdateCart}
            onClose={() => setShowCartModal(false)}
            onNavigateShopping={() => {
              setShowCartModal(false);
              setActiveSection('Home');
              setActiveSubTab('Products');
            }}
            onOrderPlaced={(order) => {
              setActionNotice(`Order #${order.id.slice(-6)} placed successfully!`);
              setTimeout(() => setActionNotice(''), 4000);
              window.dispatchEvent(new Event('dmm-order-placed'));
            }}
          />
        )}

        {/* My Orders Modal */}
        {showOrdersModal && (
          <MyOrdersModal
            currentUser={currentUser}
            currentUserProfile={currentUserProfile}
            onClose={() => setShowOrdersModal(false)}
            onNavigateProducts={() => {
              setShowOrdersModal(false);
              setActiveSection('Home');
              setActiveSubTab('Products');
            }}
          />
        )}

        {/* Firestore Rules & Database Setup Modal */}
        {showRulesModal && (
          <FirestoreRulesModal onClose={() => setShowRulesModal(false)} />
        )}

        {/* Keyboard Shortcuts Modal */}
        {showShortcutsModal && (
          <div
            className="fixed inset-0 z-50 bg-black/50 dark:bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setShowShortcutsModal(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="shortcuts-modal-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] text-slate-900 dark:text-[#F8FAFC] shadow-2xl overflow-hidden theme-chrome-transition"
            >
              <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1E293B] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Keyboard size={18} className="text-[#2563EB] dark:text-[#60A5FA]" />
                  <h3 id="shortcuts-modal-title" className="text-sm font-semibold">
                    Keyboard Shortcuts
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowShortcutsModal(false)}
                  aria-label="Close Keyboard Shortcuts"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:text-white dark:hover:bg-[#1E293B] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-4 py-1.5 border-b border-slate-200 dark:border-[#1E293B]/70">
                  <span className="text-slate-600 dark:text-[#CBD5E1]">Toggle Sidebar</span>
                  <kbd className="px-2 py-1 rounded-md bg-slate-100 text-slate-800 border border-slate-200 dark:border-transparent dark:bg-[#1E293B] dark:text-[#F8FAFC] font-mono text-[11px]">
                    Ctrl / Cmd + B
                  </kbd>
                </div>
                <div className="flex items-center justify-between gap-4 py-1.5 border-b border-slate-200 dark:border-[#1E293B]/70">
                  <span className="text-slate-600 dark:text-[#CBD5E1]">Navigate Section Tabs</span>
                  <kbd className="px-2 py-1 rounded-md bg-slate-100 text-slate-800 border border-slate-200 dark:border-transparent dark:bg-[#1E293B] dark:text-[#F8FAFC] font-mono text-[11px]">
                    ← / →
                  </kbd>
                </div>
                <div className="flex items-center justify-between gap-4 py-1.5">
                  <span className="text-slate-600 dark:text-[#CBD5E1]">Close Open Menu or Modal</span>
                  <kbd className="px-2 py-1 rounded-md bg-slate-100 text-slate-800 border border-slate-200 dark:border-transparent dark:bg-[#1E293B] dark:text-[#F8FAFC] font-mono text-[11px]">
                    Esc
                  </kbd>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Collaboration Email Invites Modal (Accept or Decline up to 20 collaborations) */}
        {showCollaborationInvitesModal && currentUser && (
          <CollaborationInvitesModal
            isOpen={showCollaborationInvitesModal}
            onClose={() => setShowCollaborationInvitesModal(false)}
            currentUser={currentUser}
            onNotice={(msg) => setActionNotice(msg)}
            onOpenSharedItem={(invite) => {
              setShowCollaborationInvitesModal(false);
              if (invite.section) {
                setActiveSection(invite.section);
              }
              if (invite.subTab) {
                setActiveSubTab(invite.subTab);
              }
              if (invite.itemSnapshot) {
                setSelectedItemDetail({
                  ...invite.itemSnapshot,
                  id: invite.itemId,
                  _collabRole: invite.role,
                  _ownerUid: invite.ownerUid,
                  _ownerEmail: invite.ownerEmail,
                  _ownerName: invite.ownerName,
                  _inviteId: invite.id
                });
              }
            }}
          />
        )}

        {/* Tag & Label Management System Modal */}
        {showTagManagerModal && (
          <TagManagerModal
            currentUser={currentUser}
            isOpen={showTagManagerModal}
            onClose={() => setShowTagManagerModal(false)}
            onSelectTagToFilter={(tag) => setSelectedTagFilter(tag)}
            onTagsUpdated={() => setItemsRetryKey((k) => k + 1)}
          />
        )}

        {/* Profile Picture History Modal */}
        {showPhotoHistoryModal && (
          <ProfilePictureHistoryModal
            isOpen={showPhotoHistoryModal}
            onClose={() => setShowPhotoHistoryModal(false)}
            currentPhotoURL={settingsPhotoURL}
            history={photoHistory}
            isPhotoLocked={isPhotoLocked}
            nextEditDateFormatted={nextAllowedPhotoDateFormatted}
            daysRemaining={daysUntilNextPhotoEdit}
            onSimulateYearPassed={handleSimulateYearPassed}
            onSelectPhoto={(url) => {
              setSettingsPhotoURL(url);
              setActionNotice('Selected profile picture from history!');
              setTimeout(() => setActionNotice(''), 3000);
            }}
            onDeletePhoto={(id) => handleDeletePhotoFromHistory(id)}
            onClearHistory={() => handleClearPhotoHistory()}
            onUploadNewPhoto={(url) => {
              setSettingsPhotoURL(url);
              addToPhotoHistory(url);
              setActionNotice('New profile picture uploaded and saved to history!');
              setTimeout(() => setActionNotice(''), 3000);
            }}
          />
        )}

        {/* Get Started Tour Overlay with Motion Components */}
        <GetStartedTour
          isOpen={isTourOpen}
          onClose={() => setIsTourOpen(false)}
          onSelectSection={(sec) => setActiveSection(sec)}
          onTriggerCreate={handleCreateClick}
          isDarkMode={isDarkMode}
        />

        {/* Contextual Floating Bulk Action Bar */}
        {isFeedView && !selectedItemDetail && selectedItemIds.size > 0 && (
          <BulkActionBar
            selectedCount={selectedItemIds.size}
            totalFilteredCount={sortedTabItems.length}
            isAllSelected={sortedTabItems.length > 0 && sortedTabItems.every((i) => selectedItemIds.has(i.id))}
            onToggleSelectAll={handleToggleSelectAll}
            onClearSelection={handleClearSelection}
            onEditSelected={handleEditSelected}
            onOpenMoveModal={() => setActiveBulkModal('move')}
            onOpenTagModal={() => setActiveBulkModal('tags')}
            onOpenVisibilityModal={() => setActiveBulkModal('visibility')}
            onOpenDeleteModal={() => setActiveBulkModal('delete')}
            onPrint={() => setActiveBulkModal('print')}
            isProcessing={isBulkProcessing}
            showTagAndVisibility={!isArchiveDeleteOnlyFeed}
          />
        )}

        {/* Batch Move / Categorize Modal */}
        <BulkMoveModal
          isOpen={activeBulkModal === 'move'}
          selectedItems={selectedMediaItems}
          currentSection={activeSection}
          onClose={() => setActiveBulkModal(null)}
          onApplyMove={handleBatchMove}
        />

        {/* Batch Tagging Modal */}
        <BulkTagModal
          isOpen={activeBulkModal === 'tags'}
          selectedItems={selectedMediaItems}
          availableTags={availableTags.map((t) => t.name)}
          onClose={() => setActiveBulkModal(null)}
          onApplyTags={handleBatchTag}
        />

        {/* Batch Visibility Modal */}
        <BulkVisibilityModal
          isOpen={activeBulkModal === 'visibility'}
          selectedItems={selectedMediaItems}
          onClose={() => setActiveBulkModal(null)}
          onApplyVisibility={handleBatchVisibility}
        />

        {/* Batch Deletion Modal */}
        <BulkDeleteModal
          isOpen={activeBulkModal === 'delete'}
          selectedItems={selectedMediaItems}
          onClose={() => setActiveBulkModal(null)}
          onApplyDelete={handleBatchDelete}
        />

        {/* Printable Summary Grid Modal */}
        <BulkPrintModal
          isOpen={activeBulkModal === 'print'}
          selectedItems={selectedMediaItems}
          activeSubTab={activeSubTab}
          activeSection={activeSection}
          currentUserProfile={currentUserProfile}
          currentUser={currentUser}
          onClose={() => setActiveBulkModal(null)}
        />
      </div>
    );
  }

  // Modern, responsive Authentication UI for Login, Signup, and Forgot Password
  return (
    <>
      <AuthView
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
      />
      {/* Offline Mode Toast Notification & Auto-recovery Monitor */}
      <OfflineToast onNavigateToHelp={() => setActiveSection('Help')} />
    </>
  );
}
