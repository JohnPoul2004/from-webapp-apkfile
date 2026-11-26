import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Database,
  Search,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  User,
  Layers,
  FileCode,
  Table,
  LayoutGrid,
  Code2,
  Calendar,
  Mail,
  HardDrive,
  Download,
  Eye,
  X,
  Server,
  FolderTree,
  AlertCircle,
  Clock,
  Sparkles,
  ChevronRight,
  UserCheck,
  UserX,
  Trash2,
  Package,
  ShoppingBag,
  Film,
  Image as ImageIcon,
  HelpCircle,
  Vote,
  Newspaper,
  CheckCircle2,
  Bell
} from 'lucide-react';
import { collection, getDocs, doc, getDoc, onSnapshot, query, limit } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { UserProfile } from '../types';

interface FirestoreAccountsViewProps {
  currentUser?: any;
  currentUserProfile?: UserProfile | null;
  onNavigateSection?: (section: string) => void;
}

interface AccountDoc {
  id: string; // Document UID
  fullName?: string;
  username?: string;
  email?: string;
  photoURL?: string;
  quota?: number;
  quotaTier?: string;
  createdAt?: string;
  isDeactivated?: boolean;
  deletionScheduledAt?: string;
  deletionDate?: string;
  deletionReason?: string;
  avatarHistory?: any[];
  lastPhotoUpdateAt?: string;
  lastProfileNameUpdateAt?: string;
  [key: string]: any;
}

const KNOWN_SUBCOLLECTIONS = [
  { id: 'videos', label: 'Videos', icon: Film, color: 'text-rose-500 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900' },
  { id: 'showbizNews', label: 'Showbiz News', icon: Newspaper, color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900' },
  { id: 'photos', label: 'Photos', icon: ImageIcon, color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900' },
  { id: 'polls', label: 'Polls', icon: Vote, color: 'text-blue-500 bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900' },
  { id: 'quiz', label: 'Quizzes', icon: HelpCircle, color: 'text-purple-500 bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-900' },
  { id: 'products', label: 'Products', icon: Package, color: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-900' },
  { id: 'orders', label: 'Orders', icon: ShoppingBag, color: 'text-teal-500 bg-teal-50 dark:bg-teal-950/40 border-teal-200 dark:border-teal-900' },
  { id: 'notifications', label: 'Notifications', icon: Bell, color: 'text-cyan-500 bg-cyan-50 dark:bg-cyan-950/40 border-cyan-200 dark:border-cyan-900' },
  { id: 'pages', label: 'Pages', icon: Layers, color: 'text-fuchsia-500 bg-fuchsia-50 dark:bg-fuchsia-950/40 border-fuchsia-200 dark:border-fuchsia-900' },
  { id: 'events', label: 'Events', icon: Calendar, color: 'text-orange-500 bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-900' },
];

export function FirestoreAccountsView({
  currentUser,
  currentUserProfile,
  onNavigateSection,
}: FirestoreAccountsViewProps) {
  const [accounts, setAccounts] = useState<AccountDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'scheduled_deletion' | 'deactivated'>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards' | 'json'>('table');
  const [selectedAccount, setSelectedAccount] = useState<AccountDoc | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  // Inspector states
  const [activeInspectorTab, setActiveInspectorTab] = useState<'fields' | 'subcollections' | 'rules' | 'json'>('fields');
  const [selectedSubcol, setSelectedSubcol] = useState('videos');
  const [subcolLoading, setSubcolLoading] = useState(false);
  const [subcolDocs, setSubcolDocs] = useState<any[]>([]);
  const [subcolCounts, setSubcolCounts] = useState<Record<string, Record<string, number>>>({});

  // Fetch all accounts from Firestore /users
  const fetchAccounts = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    setErrorNotice(null);

    try {
      const usersColRef = collection(db, 'users');
      const snap = await getDocs(usersColRef);
      const docsList: AccountDoc[] = [];

      snap.forEach((docSnap) => {
        docsList.push({
          id: docSnap.id,
          ...docSnap.data()
        } as AccountDoc);
      });

      // If currentUser is signed in and not yet in docsList, fetch or ensure currentUser's document is included
      if (currentUser?.uid) {
        const found = docsList.find((a) => a.id === currentUser.uid);
        if (!found) {
          try {
            const userDocSnap = await getDoc(doc(db, 'users', currentUser.uid));
            if (userDocSnap.exists()) {
              docsList.unshift({
                id: userDocSnap.id,
                ...userDocSnap.data()
              } as AccountDoc);
            } else {
              // Construct current user profile representation
              docsList.unshift({
                id: currentUser.uid,
                fullName: currentUserProfile?.fullName || currentUser.displayName || 'Current User',
                username: currentUserProfile?.username || currentUser.email?.split('@')[0] || 'user',
                email: currentUser.email || '',
                photoURL: currentUserProfile?.photoURL || currentUser.photoURL || '',
                createdAt: new Date().toISOString(),
                isCurrentAccount: true
              });
            }
          } catch (_) {}
        }
      }

      setAccounts(docsList);
      setLoading(false);
    } catch (err: any) {
      console.warn('Firestore users collection fetch warning:', err);
      // Fallback: If listing entire collection has permission constraint, load current user doc
      if (currentUser?.uid) {
        try {
          const userDocSnap = await getDoc(doc(db, 'users', currentUser.uid));
          const fallbackDoc: AccountDoc = userDocSnap.exists()
            ? ({ id: userDocSnap.id, ...userDocSnap.data() } as AccountDoc)
            : ({
                id: currentUser.uid,
                fullName: currentUserProfile?.fullName || currentUser.displayName || 'Current User',
                username: currentUserProfile?.username || currentUser.email?.split('@')[0] || 'user',
                email: currentUser.email || '',
                photoURL: currentUserProfile?.photoURL || currentUser.photoURL || '',
                createdAt: new Date().toISOString(),
              });
          setAccounts([fallbackDoc]);
          setErrorNotice('Viewing accounts registered under your authorized session.');
        } catch (innerErr: any) {
          setErrorNotice(innerErr.message || 'Unable to access /users collection.');
        }
      } else {
        setErrorNotice(err.message || 'Please sign in to view Firestore account documents.');
      }
      setLoading(false);
    } finally {
      if (isManualRefresh) {
        setTimeout(() => setIsRefreshing(false), 600);
      }
    }
  }, [currentUser, currentUserProfile]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  // Real-time listener for current user document
  useEffect(() => {
    if (!currentUser?.uid) return;
    const unsub = onSnapshot(doc(db, 'users', currentUser.uid), (snap) => {
      if (snap.exists()) {
        const updated = { id: snap.id, ...snap.data() } as AccountDoc;
        setAccounts((prev) => {
          const exists = prev.some((a) => a.id === snap.id);
          if (exists) {
            return prev.map((a) => (a.id === snap.id ? updated : a));
          }
          return [updated, ...prev];
        });
      }
    });
    return () => unsub();
  }, [currentUser?.uid]);

  // Fetch subcollection document counts for selected account
  const fetchSubcollectionCountsForAccount = useCallback(async (account: AccountDoc) => {
    if (!account?.id) return;
    const countsMap: Record<string, number> = {};

    await Promise.all(
      KNOWN_SUBCOLLECTIONS.map(async (sub) => {
        try {
          const subRef = collection(db, 'users', account.id, sub.id);
          const q = query(subRef, limit(50));
          const snap = await getDocs(q);
          countsMap[sub.id] = snap.size;
        } catch {
          countsMap[sub.id] = 0;
        }
      })
    );

    setSubcolCounts((prev) => ({
      ...prev,
      [account.id]: countsMap,
    }));
  }, []);

  // Fetch subcollection docs when inspecting a subcollection
  const fetchSubcollectionDocs = useCallback(async (accountId: string, subcolId: string) => {
    setSubcolLoading(true);
    try {
      const subRef = collection(db, 'users', accountId, subcolId);
      const q = query(subRef, limit(20));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setSubcolDocs(list);
    } catch (err) {
      console.warn('Subcollection fetch error:', err);
      setSubcolDocs([]);
    } finally {
      setSubcolLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedAccount && activeInspectorTab === 'subcollections') {
      fetchSubcollectionDocs(selectedAccount.id, selectedSubcol);
    }
  }, [selectedAccount, selectedSubcol, activeInspectorTab, fetchSubcollectionDocs]);

  const handleInspectAccount = (account: AccountDoc) => {
    setSelectedAccount(account);
    setActiveInspectorTab('fields');
    fetchSubcollectionCountsForAccount(account);
  };

  const handleCopyId = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(accounts, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `firestore_users_export_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleExportCSV = () => {
    if (accounts.length === 0) return;
    const headers = ['id', 'fullName', 'username', 'email', 'quota', 'createdAt', 'isDeactivated', 'deletionScheduledAt'];
    const rows = accounts.map((acc) => [
      acc.id,
      `"${(acc.fullName || '').replace(/"/g, '""')}"`,
      `"${(acc.username || '').replace(/"/g, '""')}"`,
      `"${(acc.email || '').replace(/"/g, '""')}"`,
      acc.quota || 0,
      `"${acc.createdAt || ''}"`,
      acc.isDeactivated ? 'true' : 'false',
      `"${acc.deletionScheduledAt || ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', encodeURI(csvContent));
    downloadAnchor.setAttribute('download', `firestore_users_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Filtered accounts list
  const filteredAccounts = useMemo(() => {
    return accounts.filter((acc) => {
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        acc.id.toLowerCase().includes(q) ||
        (acc.fullName && acc.fullName.toLowerCase().includes(q)) ||
        (acc.username && acc.username.toLowerCase().includes(q)) ||
        (acc.email && acc.email.toLowerCase().includes(q));

      let matchStatus = true;
      if (statusFilter === 'active') {
        matchStatus = !acc.isDeactivated && !acc.deletionScheduledAt;
      } else if (statusFilter === 'scheduled_deletion') {
        matchStatus = Boolean(acc.deletionScheduledAt);
      } else if (statusFilter === 'deactivated') {
        matchStatus = Boolean(acc.isDeactivated);
      }

      return matchQuery && matchStatus;
    });
  }, [accounts, searchQuery, statusFilter]);

  // Aggregate stats
  const stats = useMemo(() => {
    const total = accounts.length;
    const scheduled = accounts.filter((a) => a.deletionScheduledAt).length;
    const deactivated = accounts.filter((a) => a.isDeactivated).length;
    const active = total - scheduled - deactivated;
    const totalQuotaMB = accounts.reduce((acc, curr) => acc + (typeof curr.quota === 'number' ? curr.quota : 5000), 0);
    return {
      total,
      active: Math.max(0, active),
      scheduled,
      deactivated,
      totalQuotaGB: (totalQuotaMB / 1024).toFixed(1),
    };
  }, [accounts]);

  return (
    <div className="w-full h-full max-w-7xl mx-auto py-4 sm:py-6 px-3 sm:px-6 lg:px-8 space-y-6 overflow-y-auto">
      {/* Top Banner & Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20 shadow-xs">
              <Database size={26} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white tracking-tight">
                  Firestore Database for Accounts
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Collection Viewer
                </span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1 font-medium flex items-center gap-2 flex-wrap">
                <span>Target Collection:</span>
                <code className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 font-mono text-zinc-800 dark:text-zinc-200 text-xs border border-zinc-200 dark:border-zinc-700">
                  /users/{'{userId}'}
                </code>
                <span className="text-zinc-300 dark:text-zinc-700">•</span>
                <span className="text-zinc-400 dark:text-zinc-500 text-xs">dmm-network-acaf1 (default)</span>
              </p>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => fetchAccounts(true)}
              disabled={isRefreshing}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 transition-all cursor-pointer flex items-center gap-2 shadow-2xs"
              title="Refresh Firestore documents"
            >
              <RefreshCw size={14} className={isRefreshing ? 'animate-spin text-amber-500' : ''} />
              <span>{isRefreshing ? 'Syncing...' : 'Sync Database'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportJSON}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 transition-all cursor-pointer flex items-center gap-2 shadow-2xs"
              title="Export all accounts to JSON"
            >
              <Download size={14} />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 transition-all cursor-pointer flex items-center gap-2 shadow-2xs"
              title="Export accounts to CSV"
            >
              <FileCode size={14} />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {errorNotice && (
          <div className="mt-4 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-medium flex items-center gap-2.5">
            <AlertCircle size={16} className="shrink-0" />
            <span>{errorNotice}</span>
          </div>
        )}
      </div>

      {/* Database Metrics Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
              Total Accounts
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <User size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white">
              {stats.total}
            </span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              documents
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
              Active Users
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <UserCheck size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
              {stats.active}
            </span>
            <span className="text-xs text-zinc-400">verified</span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
              Pending Deletion
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Clock size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400">
              {stats.scheduled}
            </span>
            <span className="text-xs text-zinc-400">100-day window</span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
              Storage Allocated
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <HardDrive size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-purple-600 dark:text-purple-400">
              {stats.totalQuotaGB}
            </span>
            <span className="text-xs text-zinc-400">GB quota</span>
          </div>
        </div>
      </div>

      {/* Main Database Content Explorer */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-4 sm:p-6 shadow-xs space-y-4">
        {/* Search, Filter & View Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1 max-w-md">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Name, Username, Email or Document UID..."
              className="w-full pl-10 pr-4 py-2.5 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-2xl text-xs text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {/* Filter buttons */}
            <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl border border-zinc-200 dark:border-zinc-700 shrink-0">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                All ({accounts.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('active')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  statusFilter === 'active'
                    ? 'bg-white dark:bg-zinc-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('scheduled_deletion')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  statusFilter === 'scheduled_deletion'
                    ? 'bg-white dark:bg-zinc-900 text-rose-600 dark:text-rose-400 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                Deletion ({stats.scheduled})
              </button>
            </div>

            {/* View Mode Switcher */}
            <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl border border-zinc-200 dark:border-zinc-700 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-zinc-900 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
                title="Table View"
              >
                <Table size={16} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-white dark:bg-zinc-900 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
                title="Card Grid View"
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('json')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'json'
                    ? 'bg-white dark:bg-zinc-900 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
                title="Raw JSON View"
              >
                <Code2 size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Content Views */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-zinc-400 space-y-3">
            <RefreshCw size={24} className="animate-spin text-amber-500" />
            <p className="text-xs font-semibold">Connecting to Cloud Firestore /users collection...</p>
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="py-16 text-center text-zinc-400 space-y-3">
            <UserX size={36} className="mx-auto text-zinc-300 dark:text-zinc-700" />
            <p className="text-sm font-bold text-zinc-600 dark:text-zinc-300">No account documents found</p>
            <p className="text-xs max-w-sm mx-auto text-zinc-400">
              No matching records in /users for the current search or status filter.
            </p>
          </div>
        ) : viewMode === 'table' ? (
          /* Table View */
          <div className="overflow-x-auto rounded-2xl border border-zinc-200/80 dark:border-zinc-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 text-zinc-400 uppercase font-black tracking-wider text-[10px]">
                  <th className="py-3 px-4">Document UID</th>
                  <th className="py-3 px-4">User Identity</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Quota Tier</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/60 dark:divide-zinc-800">
                {filteredAccounts.map((account) => {
                  const isCurrent = currentUser?.uid === account.id;
                  const isScheduled = Boolean(account.deletionScheduledAt);
                  const isDeactivated = Boolean(account.isDeactivated);

                  return (
                    <tr
                      key={account.id}
                      onClick={() => handleInspectAccount(account)}
                      className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition cursor-pointer group"
                    >
                      {/* Document UID */}
                      <td className="py-3.5 px-4 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate max-w-[130px] sm:max-w-[180px] font-bold text-zinc-800 dark:text-zinc-200">
                            {account.id}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleCopyId(account.id, e)}
                            className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-md transition text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                            title="Copy Document UID"
                          >
                            {copiedId === account.id ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                          </button>
                        </div>
                        {isCurrent && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            Current Session
                          </span>
                        )}
                      </td>

                      {/* User identity */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          {account.photoURL ? (
                            <img
                              src={account.photoURL}
                              alt=""
                              className="w-8 h-8 rounded-full object-cover border border-zinc-200 dark:border-zinc-700"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-zinc-900 text-white font-black text-xs flex items-center justify-center shrink-0">
                              {(account.fullName || account.username || 'U').slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-zinc-900 dark:text-white truncate">
                              {account.fullName || 'Unnamed Account'}
                            </p>
                            <p className="text-[11px] text-zinc-400 truncate">
                              @{account.username || 'user'}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="py-3.5 px-4 text-zinc-600 dark:text-zinc-300">
                        <span className="truncate block max-w-[180px]">
                          {account.email || '—'}
                        </span>
                      </td>

                      {/* Quota */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold text-[11px]">
                          <HardDrive size={12} className="text-purple-500" />
                          {account.quota ? `${account.quota} MB` : '5,000 MB'}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {isScheduled ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                            <Clock size={10} /> Deletion (100d)
                          </span>
                        ) : isDeactivated ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
                            Deactivated
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
                            <CheckCircle2 size={10} /> Active
                          </span>
                        )}
                      </td>

                      {/* Created date */}
                      <td className="py-3.5 px-4 text-zinc-500 dark:text-zinc-400 text-[11px]">
                        {account.createdAt ? new Date(account.createdAt).toLocaleDateString() : '—'}
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleInspectAccount(account);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <Eye size={13} />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : viewMode === 'cards' ? (
          /* Card Grid View */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAccounts.map((account) => {
              const isCurrent = currentUser?.uid === account.id;
              const isScheduled = Boolean(account.deletionScheduledAt);

              return (
                <div
                  key={account.id}
                  onClick={() => handleInspectAccount(account)}
                  className={`bg-white dark:bg-zinc-800/60 border rounded-3xl p-5 hover:border-amber-500/50 transition-all cursor-pointer shadow-xs hover:shadow-md space-y-4 group relative ${
                    isCurrent
                      ? 'border-amber-400 dark:border-amber-600 bg-amber-500/5 ring-1 ring-amber-400/30'
                      : 'border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {account.photoURL ? (
                        <img
                          src={account.photoURL}
                          alt=""
                          className="w-12 h-12 rounded-2xl object-cover border border-zinc-200 dark:border-zinc-700 shadow-2xs"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-2xl bg-zinc-900 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-2xs">
                          {(account.fullName || account.username || 'U').slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white truncate">
                          {account.fullName || 'Unnamed Account'}
                        </h4>
                        <p className="text-xs text-zinc-400 truncate">@{account.username || 'user'}</p>
                      </div>
                    </div>

                    {isCurrent && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 shrink-0">
                        You
                      </span>
                    )}
                  </div>

                  {/* Document ID */}
                  <div className="bg-zinc-50 dark:bg-zinc-900/60 p-2.5 rounded-2xl border border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
                    <div className="min-w-0">
                      <span className="text-[10px] text-zinc-400 uppercase font-black block">Doc ID</span>
                      <code className="text-[11px] font-mono text-zinc-800 dark:text-zinc-200 truncate block">
                        {account.id}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleCopyId(account.id, e)}
                      className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      {copiedId === account.id ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                    </button>
                  </div>

                  {/* Meta details */}
                  <div className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                    <div className="flex items-center gap-2">
                      <Mail size={13} className="text-zinc-400" />
                      <span className="truncate">{account.email || 'No email registered'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <HardDrive size={13} className="text-purple-500" />
                      <span>Storage Quota: {account.quota ? `${account.quota} MB` : '5,000 MB'}</span>
                    </div>
                  </div>

                  {/* Footer status & inspect */}
                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
                    {isScheduled ? (
                      <span className="text-[10px] font-extrabold uppercase text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <Clock size={11} /> 100d Deletion
                      </span>
                    ) : (
                      <span className="text-[10px] font-extrabold uppercase text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 size={11} /> Active
                      </span>
                    )}

                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400 group-hover:translate-x-1 transition-transform inline-flex items-center gap-0.5">
                      Inspect <ChevronRight size={14} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Raw JSON View */
          <div className="relative">
            <div className="absolute right-3 top-3 z-10">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(JSON.stringify(filteredAccounts, null, 2));
                  setCopiedJson(true);
                  setTimeout(() => setCopiedJson(false), 2000);
                }}
                className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                {copiedJson ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                <span>{copiedJson ? 'Copied' : 'Copy JSON'}</span>
              </button>
            </div>
            <pre className="p-4 rounded-2xl bg-zinc-950 text-emerald-400 font-mono text-xs overflow-x-auto max-h-[600px] border border-zinc-800">
              {JSON.stringify(filteredAccounts, null, 2)}
            </pre>
          </div>
        )}
      </div>

      {/* Account Deep Document Inspector Modal / Drawer */}
      {selectedAccount && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-4 sm:p-6 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4 bg-zinc-50/50 dark:bg-zinc-950/40">
              <div className="flex items-center gap-3 min-w-0">
                {selectedAccount.photoURL ? (
                  <img
                    src={selectedAccount.photoURL}
                    alt=""
                    className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl object-cover border border-zinc-200 dark:border-zinc-700 shadow-xs shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-zinc-900 text-white font-black text-sm flex items-center justify-center shrink-0">
                    {(selectedAccount.fullName || selectedAccount.username || 'U').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base sm:text-lg font-black text-zinc-900 dark:text-white truncate">
                      {selectedAccount.fullName || 'User Document'}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                      @{selectedAccount.username || 'user'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-zinc-500 font-mono truncate">
                    <span>Path:</span>
                    <code className="text-amber-600 dark:text-amber-400 font-bold">
                      /users/{selectedAccount.id}
                    </code>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyId(selectedAccount.id)}
                  className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 transition cursor-pointer"
                  title="Copy Document UID"
                >
                  {copiedId === selectedAccount.id ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedAccount(null)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                  title="Close Inspector"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Inspector Navigation Tabs */}
            <div className="px-4 sm:px-6 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-2 overflow-x-auto bg-zinc-50 dark:bg-zinc-950/20">
              <button
                type="button"
                onClick={() => setActiveInspectorTab('fields')}
                className={`py-3 px-3.5 text-xs font-bold border-b-2 transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  activeInspectorTab === 'fields'
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Table size={14} />
                <span>Document Fields</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveInspectorTab('subcollections')}
                className={`py-3 px-3.5 text-xs font-bold border-b-2 transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  activeInspectorTab === 'subcollections'
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <FolderTree size={14} />
                <span>Subcollections Explorer</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveInspectorTab('rules')}
                className={`py-3 px-3.5 text-xs font-bold border-b-2 transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  activeInspectorTab === 'rules'
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <ShieldCheck size={14} />
                <span>Firestore Rules</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveInspectorTab('json')}
                className={`py-3 px-3.5 text-xs font-bold border-b-2 transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  activeInspectorTab === 'json'
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Code2 size={14} />
                <span>Raw JSON</span>
              </button>
            </div>

            {/* Inspector Tab Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
              {activeInspectorTab === 'fields' && (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 overflow-hidden">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 text-zinc-400 uppercase font-black text-[10px]">
                          <th className="py-2.5 px-4">Field Key</th>
                          <th className="py-2.5 px-4">Type</th>
                          <th className="py-2.5 px-4">Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200/60 dark:divide-zinc-800 font-mono text-[11px]">
                        {Object.entries(selectedAccount).map(([key, val]) => {
                          const valType = Array.isArray(val) ? 'Array' : typeof val;
                          const isComplex = typeof val === 'object' && val !== null;

                          return (
                            <tr key={key} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                              <td className="py-2.5 px-4 font-bold text-amber-600 dark:text-amber-400">
                                {key}
                              </td>
                              <td className="py-2.5 px-4">
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                                  {valType}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 text-zinc-800 dark:text-zinc-200 break-all font-sans">
                                {isComplex ? (
                                  <pre className="font-mono text-[10px] bg-zinc-100 dark:bg-zinc-800/80 p-2 rounded-lg max-h-32 overflow-y-auto">
                                    {JSON.stringify(val, null, 2)}
                                  </pre>
                                ) : (
                                  String(val ?? 'null')
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeInspectorTab === 'subcollections' && (
                <div className="space-y-4">
                  {/* Subcollections Pills */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {KNOWN_SUBCOLLECTIONS.map((sub) => {
                      const Icon = sub.icon;
                      const isSelected = selectedSubcol === sub.id;
                      const count = subcolCounts[selectedAccount.id]?.[sub.id];

                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => setSelectedSubcol(sub.id)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 shrink-0 border ${
                            isSelected
                              ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-900 dark:border-white shadow-xs'
                              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400'
                          }`}
                        >
                          <Icon size={14} />
                          <span>{sub.label}</span>
                          {typeof count === 'number' && (
                            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20 dark:bg-zinc-900/20 font-black">
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Subcollection Documents List */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-zinc-500">
                      <span className="font-mono">
                        Path: /users/{selectedAccount.id}/{selectedSubcol}
                      </span>
                      <span>{subcolDocs.length} items loaded</span>
                    </div>

                    {subcolLoading ? (
                      <div className="py-12 flex justify-center text-zinc-400">
                        <RefreshCw size={20} className="animate-spin text-amber-500" />
                      </div>
                    ) : subcolDocs.length === 0 ? (
                      <div className="py-12 text-center text-zinc-400 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl">
                        <p className="text-xs font-semibold">
                          No documents currently stored in /{selectedSubcol} for this user.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-80 overflow-y-auto">
                        {subcolDocs.map((docItem) => (
                          <div
                            key={docItem.id}
                            className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 text-xs space-y-1.5"
                          >
                            <div className="flex items-center justify-between font-mono text-[11px]">
                              <span className="font-bold text-amber-600 dark:text-amber-400">
                                {docItem.id}
                              </span>
                              <span className="text-[10px] text-zinc-400 font-sans">
                                {docItem.createdAt ? new Date(docItem.createdAt).toLocaleString() : ''}
                              </span>
                            </div>
                            <p className="font-bold text-zinc-900 dark:text-white truncate">
                              {docItem.title || docItem.name || 'Untitled Document'}
                            </p>
                            {docItem.document && (
                              <p className="text-zinc-500 text-[11px] line-clamp-2">
                                {docItem.document}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeInspectorTab === 'rules' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <ShieldCheck size={16} /> Security Rules Enforcement Active
                    </p>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      This user document is governed by Firestore security rules deployed in firestore.rules.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">
                      Applicable Rule Block
                    </h4>
                    <pre className="p-4 rounded-2xl bg-zinc-950 text-emerald-400 font-mono text-xs overflow-x-auto border border-zinc-800 leading-relaxed">
{`// User profile document
match /users/{userId} {
  allow read: if isSignedIn();
  allow write: if isOwner(userId);

  // Subcollections (videos, showbizNews, photos, polls, quiz, pages, events, products, orders)
  match /{subcollection}/{docId} {
    allow read, write: if isSignedIn();

    // Comments subcollection
    match /comments/{commentId} {
      allow read, write: if isSignedIn();
    }
  }
}`}
                    </pre>
                  </div>
                </div>
              )}

              {activeInspectorTab === 'json' && (
                <div className="relative">
                  <pre className="p-4 rounded-2xl bg-zinc-950 text-emerald-400 font-mono text-xs overflow-x-auto max-h-[450px] border border-zinc-800">
                    {JSON.stringify(selectedAccount, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
