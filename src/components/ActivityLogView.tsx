import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Activity,
  Search,
  RefreshCw,
  Download,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Info,
  XCircle,
  Calendar,
  Clock,
  User as UserIcon,
  Layers,
  Filter,
  RotateCcw,
  ChevronRight,
  ChevronDown,
  X,
  FileJson,
  FileSpreadsheet,
  PlusCircle,
  Pencil,
  UserPlus,
  LogIn,
  MessageSquare,
  ShoppingBag,
  FileText,
  CalendarClock,
  Settings as SettingsIcon
} from 'lucide-react';
import {
  ActivityLogEntry,
  ACTIVITY_DISPLAY_CATEGORIES,
  ActivityDisplayCategory,
  fetchActivityLogs,
  getLocalActivityLogs,
  clearAllActivityLogs,
  exportActivityLogsFile,
  resolveActivityDisplayCategory,
  resolveActivityActorName
} from '../utils/activityLogger';

interface ActivityLogViewProps {
  userId?: string;
  userEmail?: string;
  userName?: string;
  userPhotoURL?: string;
  onNavigateToSection?: (section: string) => void;
}

type DateRangePreset = 'all' | 'today' | '7d' | '30d' | 'custom';

const PAGE_SIZE = 12;

function getInitials(name: string): string {
  const parts = (name || 'A').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

function getCategoryMeta(cat: ActivityDisplayCategory): {
  icon: React.ReactNode;
  badgeClass: string;
} {
  switch (cat) {
    case 'Content Created':
      return {
        icon: <PlusCircle size={13} />,
        badgeClass: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60'
      };
    case 'Content Edited':
      return {
        icon: <Pencil size={13} />,
        badgeClass: 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800/60'
      };
    case 'Content Deleted':
      return {
        icon: <Trash2 size={13} />,
        badgeClass: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/60'
      };
    case 'User Registered':
      return {
        icon: <UserPlus size={13} />,
        badgeClass: 'text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/50 border-violet-200 dark:border-violet-800/60'
      };
    case 'User Login':
      return {
        icon: <LogIn size={13} />,
        badgeClass: 'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800/60'
      };
    case 'Comment Submitted':
      return {
        icon: <MessageSquare size={13} />,
        badgeClass: 'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800/60'
      };
    case 'Product Published':
      return {
        icon: <ShoppingBag size={13} />,
        badgeClass: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/60'
      };
    case 'Page Created':
      return {
        icon: <FileText size={13} />,
        badgeClass: 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 border-teal-200 dark:border-teal-800/60'
      };
    case 'Event Updated':
      return {
        icon: <CalendarClock size={13} />,
        badgeClass: 'text-orange-700 dark:text-orange-300 bg-orange-50 dark:bg-orange-950/50 border-orange-200 dark:border-orange-800/60'
      };
    case 'Settings Changed':
    default:
      return {
        icon: <SettingsIcon size={13} />,
        badgeClass: 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
      };
  }
}

function getStatusMeta(status: ActivityLogEntry['status']): {
  label: string;
  icon: React.ReactNode;
  className: string;
} {
  switch (status) {
    case 'warning':
      return {
        label: 'Warning',
        icon: <AlertTriangle size={13} />,
        className: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60'
      };
    case 'error':
      return {
        label: 'Failed',
        icon: <XCircle size={13} />,
        className: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60'
      };
    case 'info':
      return {
        label: 'Recorded',
        icon: <Info size={13} />,
        className: 'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800/60'
      };
    case 'success':
    default:
      return {
        label: 'Completed',
        icon: <CheckCircle2 size={13} />,
        className: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60'
      };
  }
}

function formatDateTimeDisplay(isoString: string): { date: string; time: string; relative: string } {
  const dateObj = new Date(isoString);
  if (Number.isNaN(dateObj.getTime())) {
    return { date: 'Unknown date', time: '', relative: '' };
  }

  const date = dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
  const time = dateObj.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  const diffSec = Math.floor((Date.now() - dateObj.getTime()) / 1000);
  let relative = date;
  if (diffSec < 60) relative = 'Just now';
  else if (diffSec < 3600) relative = `${Math.floor(diffSec / 60)}m ago`;
  else if (diffSec < 86400) relative = `${Math.floor(diffSec / 3600)}h ago`;
  else if (diffSec < 604800) relative = `${Math.floor(diffSec / 86400)}d ago`;

  return { date, time, relative };
}

export const ActivityLogView: React.FC<ActivityLogViewProps> = ({
  userId,
  userEmail,
  userName,
  userPhotoURL,
  onNavigateToSection
}) => {
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedUser, setSelectedUser] = useState<string>('All');
  const [dateRangePreset, setDateRangePreset] = useState<DateRangePreset>('all');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');

  // Pagination (Load More)
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  // Modals / Menus
  const [selectedLog, setSelectedLog] = useState<ActivityLogEntry | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const loadLogs = useCallback(async (showSpinner = true) => {
    if (!userId) {
      setLogs([]);
      setLoading(false);
      setError(null);
      return;
    }

    if (showSpinner) setLoading(true);
    setError(null);

    try {
      const data = await fetchActivityLogs(userId);
      setLogs(data);
    } catch (err: any) {
      console.warn('Firestore activity log read error:', err);
      const localFallback = getLocalActivityLogs(userId).sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      setLogs(localFallback);
      if (localFallback.length === 0) {
        setError('Unable to retrieve activity logs from Firestore right now.');
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [userId]);

  useEffect(() => {
    loadLogs(true);
  }, [loadLogs]);

  // Listen for real-time logged activities across components
  useEffect(() => {
    const handleNewActivity = () => {
      if (userId) {
        loadLogs(false);
      }
    };
    window.addEventListener('dmm:activity-logged', handleNewActivity);
    return () => window.removeEventListener('dmm:activity-logged', handleNewActivity);
  }, [userId, loadLogs]);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchQuery, selectedCategory, selectedUser, dateRangePreset, customStartDate, customEndDate]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadLogs(false);
  };

  const handleClearAll = async () => {
    if (!userId) return;
    setIsClearing(true);
    try {
      await clearAllActivityLogs(userId);
      setLogs([]);
      setShowClearConfirm(false);
    } finally {
      setIsClearing(false);
    }
  };

  // Enrich logs with resolved display category, actor name, and avatar
  const enrichedLogs = useMemo(() => {
    return logs.map((entry) => {
      const displayCategory = resolveActivityDisplayCategory(entry);
      const isCurrentActor = Boolean(userId && entry.userId === userId);
      const actorName =
        entry.userName?.trim() ||
        (isCurrentActor && userName?.trim()) ||
        resolveActivityActorName(entry);
      const actorEmail = entry.userEmail || (isCurrentActor ? userEmail : undefined);
      const actorPhoto = entry.userPhotoURL || (isCurrentActor ? userPhotoURL : undefined);

      return {
        entry,
        displayCategory,
        actorName,
        actorEmail,
        actorPhoto
      };
    });
  }, [logs, userId, userName, userEmail, userPhotoURL]);

  // Unique user options for filter dropdown
  const availableUsers = useMemo(() => {
    const map = new Map<string, string>();
    enrichedLogs.forEach(({ actorName, actorEmail }) => {
      const key = actorEmail || actorName;
      if (!map.has(key)) {
        map.set(key, actorEmail ? `${actorName} (${actorEmail})` : actorName);
      }
    });
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [enrichedLogs]);

  // Apply Search + Category + User + Date Range filters (always ordered newest first)
  const filteredLogs = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    const thirtyDaysAgo = now.getTime() - 30 * 24 * 60 * 60 * 1000;
    const customStartMs = customStartDate ? new Date(`${customStartDate}T00:00:00`).getTime() : null;
    const customEndMs = customEndDate ? new Date(`${customEndDate}T23:59:59`).getTime() : null;

    const q = searchQuery.trim().toLowerCase();

    return enrichedLogs.filter(({ entry, displayCategory, actorName, actorEmail }) => {
      if (selectedCategory !== 'All' && displayCategory !== selectedCategory) {
        return false;
      }

      const userKey = actorEmail || actorName;
      if (selectedUser !== 'All' && userKey !== selectedUser) {
        return false;
      }

      const ts = new Date(entry.timestamp).getTime();
      if (dateRangePreset === 'today' && ts < startOfToday) return false;
      if (dateRangePreset === '7d' && ts < sevenDaysAgo) return false;
      if (dateRangePreset === '30d' && ts < thirtyDaysAgo) return false;
      if (dateRangePreset === 'custom') {
        if (customStartMs !== null && ts < customStartMs) return false;
        if (customEndMs !== null && ts > customEndMs) return false;
      }

      if (q) {
        const haystack = [
          entry.title,
          entry.details,
          displayCategory,
          entry.section,
          actorName,
          actorEmail
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    enrichedLogs,
    searchQuery,
    selectedCategory,
    selectedUser,
    dateRangePreset,
    customStartDate,
    customEndDate
  ]);

  const visibleLogs = useMemo(
    () => filteredLogs.slice(0, visibleCount),
    [filteredLogs, visibleCount]
  );

  const hasMore = visibleCount < filteredLogs.length;

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedUser !== 'All' ||
    dateRangePreset !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedUser('All');
    setDateRangePreset('all');
    setCustomStartDate('');
    setCustomEndDate('');
  };

  // Concise Summary Metrics
  const summaryStats = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    let todayCount = 0;
    let creationCount = 0;
    let securityOrSettingsCount = 0;

    enrichedLogs.forEach(({ entry, displayCategory }) => {
      const ts = new Date(entry.timestamp).getTime();
      if (ts >= startOfToday) todayCount++;
      if (
        displayCategory === 'Content Created' ||
        displayCategory === 'Page Created' ||
        displayCategory === 'Product Published'
      ) {
        creationCount++;
      }
      if (
        displayCategory === 'Settings Changed' ||
        displayCategory === 'User Login' ||
        displayCategory === 'User Registered'
      ) {
        securityOrSettingsCount++;
      }
    });

    return {
      total: enrichedLogs.length,
      today: todayCount,
      created: creationCount,
      accountAndSettings: securityOrSettingsCount
    };
  }, [enrichedLogs]);

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5 font-['Montserrat',sans-serif] text-slate-900 dark:text-slate-50">
      {/* Header Card */}
      <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Activity size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Activity Log
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Monitor content updates, user access, publishing events, and configuration changes in real time.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing || loading}
              title="Refresh activity log"
              aria-label="Refresh activity log"
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowExportMenu((prev) => !prev)}
                disabled={filteredLogs.length === 0}
                className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
              >
                <Download size={14} />
                <span>Export</span>
                <ChevronDown size={13} />
              </button>
              {showExportMenu && (
                <div className="absolute right-0 mt-1.5 w-44 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-xl shadow-lg p-1.5 z-30">
                  <button
                    type="button"
                    onClick={() => {
                      exportActivityLogsFile(filteredLogs.map((l) => l.entry), 'csv');
                      setShowExportMenu(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <FileSpreadsheet size={14} className="text-emerald-600 dark:text-emerald-400" />
                    <span>Download CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportActivityLogsFile(filteredLogs.map((l) => l.entry), 'json');
                      setShowExportMenu(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <FileJson size={14} className="text-blue-600 dark:text-blue-400" />
                    <span>Download JSON</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowClearConfirm(true)}
              disabled={logs.length === 0}
              title="Clear all activity logs"
              aria-label="Clear all activity logs"
              className="w-9 h-9 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        {/* Summary Metrics Strip: 1 col mobile -> 2 col tablet -> 4 col desktop */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-100 dark:border-[#1E293B]">
          <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-[#1E293B]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Logged Events
            </div>
            <div className="text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
              {summaryStats.total}
            </div>
          </div>
          <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-[#1E293B]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Today&apos;s Activities
            </div>
            <div className="text-xl font-bold text-blue-600 dark:text-blue-400 mt-1 tabular-nums">
              {summaryStats.today}
            </div>
          </div>
          <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-[#1E293B]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Published &amp; Created
            </div>
            <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
              {summaryStats.created}
            </div>
          </div>
          <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-[#1E293B]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Auth &amp; Settings
            </div>
            <div className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-1 tabular-nums">
              {summaryStats.accountAndSettings}
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative md:col-span-2 lg:col-span-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search description, user, or category..."
              className="w-full h-10 pl-9 pr-8 text-xs font-medium bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Activity Type / Category Filter */}
          <div className="relative">
            <Layers size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by activity category"
              className="w-full h-10 pl-9 pr-3 text-xs font-semibold bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500/40 cursor-pointer"
            >
              <option value="All">All Activity Categories</option>
              {ACTIVITY_DISPLAY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* User Filter */}
          <div className="relative">
            <UserIcon size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              aria-label="Filter by user"
              className="w-full h-10 pl-9 pr-3 text-xs font-semibold bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500/40 cursor-pointer"
            >
              <option value="All">All Users</option>
              {availableUsers.map((u) => (
                <option key={u.key} value={u.key}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range Filter */}
          <div className="relative">
            <Calendar size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select
              value={dateRangePreset}
              onChange={(e) => setDateRangePreset(e.target.value as DateRangePreset)}
              aria-label="Filter by date range"
              className="w-full h-10 pl-9 pr-3 text-xs font-semibold bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500/40 cursor-pointer"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </div>
        </div>

        {/* Custom Date Range Pickers */}
        {dateRangePreset === 'custom' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-[#1E293B]">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="w-16 shrink-0">From:</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="flex-1 h-9 px-3 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-[#1E293B] rounded-lg text-slate-900 dark:text-white"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="w-16 shrink-0">To:</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="flex-1 h-9 px-3 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-[#1E293B] rounded-lg text-slate-900 dark:text-white"
              />
            </label>
          </div>
        )}

        {/* Active Filter Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <Filter size={13} />
            <span className="tabular-nums">
              Showing <strong className="text-slate-800 dark:text-slate-200">{visibleLogs.length}</strong> of{' '}
              <strong className="text-slate-800 dark:text-slate-200">{filteredLogs.length}</strong> matching activities
            </span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Timeline Container */}
      <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] shadow-xs overflow-hidden">
        {!userId ? (
          <div className="p-12 text-center space-y-2.5">
            <UserIcon size={36} className="mx-auto text-slate-400" />
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
              Sign in to view your Activity Log
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Authenticated accounts synchronize recent activity events securely with Firestore.
            </p>
          </div>
        ) : loading ? (
          <div className="divide-y divide-slate-100 dark:divide-[#1E293B]">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="p-4 sm:p-5 flex items-start gap-4 animate-pulse">
                <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-3 w-3/4 bg-slate-100 dark:bg-slate-800/70 rounded" />
                  <div className="h-2.5 w-36 bg-slate-100 dark:bg-slate-800/60 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : error && logs.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <AlertTriangle size={36} className="mx-auto text-rose-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Could not load activity log
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">{error}</p>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              <RefreshCw size={14} />
              <span>Retry</span>
            </button>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center space-y-2.5">
            <Activity size={36} className="mx-auto text-slate-300 dark:text-slate-600" />
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
              {hasActiveFilters ? 'No matching activities found' : 'No recent activities yet'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {hasActiveFilters
                ? 'Try clearing your search terms or selecting a broader date range or category.'
                : 'Actions such as creating content, updating events, publishing products, or signing in will appear here.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1E293B] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Clear Filters</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-[#1E293B]">
            {visibleLogs.map(({ entry, displayCategory, actorName, actorEmail, actorPhoto }) => {
              const catMeta = getCategoryMeta(displayCategory);
              const statusMeta = getStatusMeta(entry.status);
              const formatted = formatDateTimeDisplay(entry.timestamp);

              return (
                <div
                  key={entry.id}
                  onClick={() => setSelectedLog(entry)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedLog(entry);
                    }
                  }}
                  className="p-4 sm:p-5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                >
                  {/* Left: User Avatar/Initials + Timeline Body */}
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    {actorPhoto ? (
                      <img
                        src={actorPhoto}
                        alt={actorName}
                        className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-900 dark:bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {getInitials(actorName)}
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {actorName}
                        </span>
                        {actorEmail && (
                          <span className="text-[11px] text-slate-400 dark:text-slate-500 truncate max-w-[200px]">
                            {actorEmail}
                          </span>
                        )}
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${catMeta.badgeClass}`}>
                          {catMeta.icon}
                          <span>{displayCategory}</span>
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                        {entry.title}
                      </p>

                      {entry.details && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                          {entry.details}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Date/Time + Status Indicator */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0 pl-13 sm:pl-0">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${statusMeta.className}`}>
                      {statusMeta.icon}
                      <span>{statusMeta.label}</span>
                    </span>
                    <div className="text-right text-[11px] text-slate-500 dark:text-slate-400 tabular-nums flex items-center gap-1.5">
                      <Clock size={12} className="text-slate-400 shrink-0" />
                      <span>
                        {formatted.date} · {formatted.time}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Load More / Pagination Footer */}
        {filteredLogs.length > 0 && (hasMore || visibleCount > PAGE_SIZE) && (
          <div className="px-4 py-3.5 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Displaying {visibleLogs.length} of {filteredLogs.length} events
            </span>
            <div className="flex items-center gap-2">
              {visibleCount > PAGE_SIZE && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(PAGE_SIZE)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F172A] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Show Less
                </button>
              )}
              {hasMore && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  Load More ({Math.min(PAGE_SIZE, filteredLogs.length - visibleCount)} more)
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Activity Detail Modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  {resolveActivityDisplayCategory(selectedLog)}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {selectedLog.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                aria-label="Close activity details"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {selectedLog.details && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-[#1E293B] text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {selectedLog.details}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/70 dark:border-[#1E293B]">
                <div className="text-slate-400 text-[11px] font-medium">User / Administrator</div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {selectedLog.userName || (selectedLog.userId === userId ? userName : undefined) || resolveActivityActorName(selectedLog)}
                </div>
                {(selectedLog.userEmail || (selectedLog.userId === userId ? userEmail : undefined)) && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {selectedLog.userEmail || userEmail}
                  </div>
                )}
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/70 dark:border-[#1E293B]">
                <div className="text-slate-400 text-[11px] font-medium">Date &amp; Time</div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {formatDateTimeDisplay(selectedLog.timestamp).date} · {formatDateTimeDisplay(selectedLog.timestamp).time}
                </div>
                {selectedLog.section && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Section: {selectedLog.section}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              {selectedLog.section && onNavigateToSection && (
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedLog.section!;
                    setSelectedLog(null);
                    onNavigateToSection(target);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <span>Go to {selectedLog.section}</span>
                  <ChevronRight size={14} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E293B] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 size={18} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Clear Activity Log?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  This will remove all stored activity log entries from your account.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E293B] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                disabled={isClearing}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {isClearing ? 'Clearing...' : 'Confirm Clear'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActivityLogView;
