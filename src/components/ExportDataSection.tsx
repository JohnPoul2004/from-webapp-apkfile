import React, { useState, useEffect } from 'react';
import {
  Download,
  FileJson,
  FileSpreadsheet,
  Archive,
  CheckCircle2,
  Database,
  Film,
  Newspaper,
  Image as ImageIcon,
  Vote,
  HelpCircle,
  Layers,
  Calendar,
  Loader2,
  Copy,
  Check,
  Eye,
  X,
  ShoppingBag,
  Package,
  History,
  Trash2,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  HardDrive
} from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { getLocalItems } from '../utils/firestoreHelper';
import { logActivity } from '../utils/activityLogger';

interface ExportDataSectionProps {
  currentUser: any;
  onNotice?: (msg: string) => void;
}

interface ExportCategory {
  id: string;
  name: string;
  collection: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  description: string;
  count: number;
}

interface ExportHistoryRecord {
  id: string;
  name: string;
  format: 'JSON' | 'CSV' | 'ZIP';
  dateRange: string;
  recordCount: number;
  createdAt: string;
  status: 'Completed' | 'Processing' | 'Pending' | 'Failed';
  fileSize: string;
  downloadDataUrl?: string;
}

export const ExportDataSection: React.FC<ExportDataSectionProps> = ({
  currentUser,
  onNotice
}) => {
  // Categories selection state
  const [selectedCategories, setSelectedCategories] = useState<Record<string, boolean>>({
    videos: true,
    shorts: true,
    showbizNews: true,
    photos: true,
    polls: true,
    quiz: true,
    pages: true,
    events: true,
    shopping: true,
    orders: true
  });

  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({
    videos: 0,
    shorts: 0,
    showbizNews: 0,
    photos: 0,
    polls: 0,
    quiz: 0,
    pages: 0,
    events: 0,
    shopping: 0,
    orders: 0
  });

  const [isCounting, setIsCounting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Advanced export configuration options
  const [exportFormat, setExportFormat] = useState<'JSON' | 'CSV' | 'ZIP'>('JSON');
  const [dateRange, setDateRange] = useState<'All Time' | 'Last 30 Days' | 'Last 90 Days' | 'Custom Range'>('All Time');
  const [includeMetadata, setIncludeMetadata] = useState(true);

  // Export History state (persisted in localStorage per user)
  const [exportHistory, setExportHistory] = useState<ExportHistoryRecord[]>(() => {
    if (!currentUser?.uid) return [];
    try {
      const saved = localStorage.getItem(`dmm_export_history_${currentUser.uid}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Delete export record confirmation dialog state
  const [recordToDelete, setRecordToDelete] = useState<ExportHistoryRecord | null>(null);

  // Preview Modal state
  const [previewData, setPreviewData] = useState<any | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [copiedPreview, setCopiedPreview] = useState(false);

  const categories: ExportCategory[] = [
    {
      id: 'videos',
      name: 'Media Files',
      collection: 'videos',
      icon: Film,
      description: 'Uploaded video links, titles, custom thumbnails, and descriptions',
      count: categoryCounts.videos || 0
    },
    {
      id: 'shorts',
      name: 'Short Clips',
      collection: 'shorts',
      icon: Film,
      description: 'Vertical video clips, links, titles, and thumbnails',
      count: categoryCounts.shorts || 0
    },
    {
      id: 'showbizNews',
      name: 'Articles & News',
      collection: 'showbizNews',
      icon: Newspaper,
      description: 'News stories, cover photos, articles, and author details',
      count: categoryCounts.showbizNews || 0
    },
    {
      id: 'photos',
      name: 'Photo Galleries',
      collection: 'photos',
      icon: ImageIcon,
      description: 'Photo collections, album covers, and image captions',
      count: categoryCounts.photos || 0
    },
    {
      id: 'polls',
      name: 'Interactive Polls',
      collection: 'polls',
      icon: Vote,
      description: 'Community polls, voting choices, and descriptions',
      count: categoryCounts.polls || 0
    },
    {
      id: 'quiz',
      name: 'Trivia & Quizzes',
      collection: 'quiz',
      icon: HelpCircle,
      description: 'Multiple choice questions, answer keys, and options',
      count: categoryCounts.quiz || 0
    },
    {
      id: 'pages',
      name: 'Custom Pages',
      collection: 'pages',
      icon: Layers,
      description: 'Custom pages, layouts, branding, and visibility settings',
      count: categoryCounts.pages || 0
    },
    {
      id: 'events',
      name: 'Scheduled Events',
      collection: 'events',
      icon: Calendar,
      description: 'Event dates, locations, start/end times, and reminders',
      count: categoryCounts.events || 0
    },
    {
      id: 'shopping',
      name: 'Store Catalog',
      collection: 'products',
      icon: ShoppingBag,
      description: 'Product catalog, pricing, photos, tags, and merchandise',
      count: categoryCounts.shopping || 0
    },
    {
      id: 'orders',
      name: 'Orders & Receipts',
      collection: 'orders',
      icon: Package,
      description: 'Purchase orders, receipts, items ordered, and payment statuses',
      count: categoryCounts.orders || 0
    }
  ];

  // Persist export history when updated
  useEffect(() => {
    if (!currentUser?.uid) return;
    try {
      localStorage.setItem(`dmm_export_history_${currentUser.uid}`, JSON.stringify(exportHistory));
    } catch {}
  }, [exportHistory, currentUser?.uid]);

  // Fetch count of items per collection for current user from Firestore and local cache
  useEffect(() => {
    if (!currentUser?.uid) return;

    let isMounted = true;
    const loadCounts = async () => {
      setIsCounting(true);
      const counts: Record<string, number> = {};

      for (const cat of categories) {
        try {
          const colRef = collection(db, 'users', currentUser.uid, cat.collection);
          const snap = await getDocs(colRef);
          const firestoreDocs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

          let localDocs: any[] = [];
          if (cat.id === 'orders') {
            try {
              const localOrdersA = JSON.parse(localStorage.getItem(`dmm_local_orders_${currentUser.uid}`) || '[]');
              const localOrdersB = JSON.parse(localStorage.getItem('dmm_user_orders') || '[]');
              localDocs = [...localOrdersA, ...localOrdersB];
            } catch {}
          } else {
            localDocs = getLocalItems(currentUser.uid, cat.collection);
            if (cat.id === 'shopping') {
              const altLocal = getLocalItems(currentUser.uid, 'product');
              localDocs = [...localDocs, ...altLocal];
            }
          }

          const map = new Map();
          localDocs.forEach((it) => it?.id && map.set(it.id, it));
          firestoreDocs.forEach((it) => it?.id && map.set(it.id, it));

          if (cat.id === 'shopping' && map.size === 0) {
            try {
              const altSnap = await getDocs(collection(db, 'users', currentUser.uid, 'product'));
              altSnap.docs.forEach((d) => map.set(d.id, { id: d.id, ...d.data() }));
            } catch {}
          }

          counts[cat.id] = map.size;
        } catch {
          if (cat.id === 'orders') {
            try {
              const localOrdersA = JSON.parse(localStorage.getItem(`dmm_local_orders_${currentUser.uid}`) || '[]');
              const localOrdersB = JSON.parse(localStorage.getItem('dmm_user_orders') || '[]');
              const map = new Map();
              [...localOrdersA, ...localOrdersB].forEach((it) => it?.id && map.set(it.id, it));
              counts[cat.id] = map.size;
            } catch {
              counts[cat.id] = 0;
            }
          } else {
            const localDocs = getLocalItems(currentUser.uid, cat.collection);
            counts[cat.id] = localDocs.length;
          }
        }
      }

      if (isMounted) {
        setCategoryCounts(counts);
        setIsCounting(false);
      }
    };

    loadCounts();
    return () => {
      isMounted = false;
    };
  }, [currentUser?.uid]);

  const toggleCategory = (id: string) => {
    setSelectedCategories((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const selectAllCategories = () => {
    const next: Record<string, boolean> = {};
    categories.forEach((c) => (next[c.id] = true));
    setSelectedCategories(next);
  };

  const deselectAllCategories = () => {
    const next: Record<string, boolean> = {};
    categories.forEach((c) => (next[c.id] = false));
    setSelectedCategories(next);
  };

  const selectedCount = Object.values(selectedCategories).filter(Boolean).length;
  const totalItemsCount = Object.entries(selectedCategories)
    .filter(([_, isSelected]) => isSelected)
    .reduce((sum, [key]) => sum + (categoryCounts[key] || 0), 0);

  // Compile export payload from Firestore and localStorage
  const compileExportData = async () => {
    if (!currentUser?.uid) return null;

    const exportPayload: Record<string, any> = {
      exportInfo: {
        exportedAt: new Date().toISOString(),
        version: '2.0',
        platform: 'DMM Network Philippines',
        user: {
          uid: currentUser.uid,
          email: currentUser.email || 'anonymous',
          displayName: currentUser.displayName || 'User'
        },
        dateRange,
        format: exportFormat,
        selectedCategories: Object.keys(selectedCategories).filter((k) => selectedCategories[k]),
        totalRecords: 0
      },
      content: {}
    };

    let totalRecords = 0;

    for (const cat of categories) {
      if (!selectedCategories[cat.id]) continue;

      try {
        const colRef = collection(db, 'users', currentUser.uid, cat.collection);
        const snap = await getDocs(colRef);
        const firestoreDocs = snap.docs.map((d) => {
          const raw = d.data();
          const cleaned: any = { id: d.id, ...raw };
          if (typeof cleaned.createdAt?.toDate === 'function') {
            cleaned.createdAt = cleaned.createdAt.toDate().toISOString();
          }
          if (typeof cleaned.updatedAt?.toDate === 'function') {
            cleaned.updatedAt = cleaned.updatedAt.toDate().toISOString();
          }
          return cleaned;
        });

        let localDocs: any[] = [];
        if (cat.id === 'orders') {
          try {
            const localOrdersA = JSON.parse(localStorage.getItem(`dmm_local_orders_${currentUser.uid}`) || '[]');
            const localOrdersB = JSON.parse(localStorage.getItem('dmm_user_orders') || '[]');
            localDocs = [...localOrdersA, ...localOrdersB];
          } catch {}
        } else {
          localDocs = getLocalItems(currentUser.uid, cat.collection);
          if (cat.id === 'shopping') {
            const altLocal = getLocalItems(currentUser.uid, 'product');
            localDocs = [...localDocs, ...altLocal];
          }
        }

        const map = new Map();
        localDocs.forEach((it) => it?.id && map.set(it.id, it));
        firestoreDocs.forEach((it) => it?.id && map.set(it.id, it));

        if (cat.id === 'shopping' && map.size === 0) {
          try {
            const altSnap = await getDocs(collection(db, 'users', currentUser.uid, 'product'));
            altSnap.docs.forEach((d) => {
              const raw = d.data();
              const cleaned: any = { id: d.id, ...raw };
              if (typeof cleaned.createdAt?.toDate === 'function') cleaned.createdAt = cleaned.createdAt.toDate().toISOString();
              if (typeof cleaned.updatedAt?.toDate === 'function') cleaned.updatedAt = cleaned.updatedAt.toDate().toISOString();
              map.set(d.id, cleaned);
            });
          } catch {}
        }

        let list = Array.from(map.values());

        // Apply date range filter if requested
        if (dateRange !== 'All Time') {
          const now = Date.now();
          const daysLimit = dateRange === 'Last 30 Days' ? 30 : dateRange === 'Last 90 Days' ? 90 : 365;
          const cutoff = now - daysLimit * 24 * 60 * 60 * 1000;
          list = list.filter((item: any) => {
            const timeVal = item.createdAt || item.updatedAt || item.date;
            if (!timeVal) return true;
            const parsed = new Date(timeVal).getTime();
            return isNaN(parsed) || parsed >= cutoff;
          });
        }

        exportPayload.content[cat.id] = list;
        totalRecords += list.length;
      } catch (err) {
        console.warn(`Export error for ${cat.id}:`, err);
        let fallbackDocs: any[] = [];
        if (cat.id === 'orders') {
          try {
            const localOrdersA = JSON.parse(localStorage.getItem(`dmm_local_orders_${currentUser.uid}`) || '[]');
            const localOrdersB = JSON.parse(localStorage.getItem('dmm_user_orders') || '[]');
            const map = new Map();
            [...localOrdersA, ...localOrdersB].forEach((it) => it?.id && map.set(it.id, it));
            fallbackDocs = Array.from(map.values());
          } catch {}
        } else {
          fallbackDocs = getLocalItems(currentUser.uid, cat.collection);
        }
        exportPayload.content[cat.id] = fallbackDocs;
        totalRecords += fallbackDocs.length;
      }
    }

    exportPayload.exportInfo.totalRecords = totalRecords;

    if (!includeMetadata) {
      delete exportPayload.exportInfo;
      return exportPayload.content;
    }

    return exportPayload;
  };

  const handleRunExport = async () => {
    if (selectedCount === 0) {
      setExportError('Please select at least one content category to export.');
      return;
    }

    setIsExporting(true);
    setExportProgress(15);
    setExportSuccess(null);
    setExportError(null);

    try {
      setExportProgress(45);
      const data = await compileExportData();
      if (!data) throw new Error('No data found to export');

      setExportProgress(75);
      const username = (currentUser.displayName || currentUser.email?.split('@')[0] || 'user')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-');
      const dateStr = new Date().toISOString().split('T')[0];
      const extension = exportFormat.toLowerCase();
      const filename = `dmm-network-export-${username}-${dateStr}.${extension}`;

      let fileBlob: Blob;
      if (exportFormat === 'CSV') {
        // Flatten into CSV format summary
        let csvContent = 'Category,ID,Title,Status,CreatedAt\n';
        const contentObj = includeMetadata ? data.content : data;
        Object.entries(contentObj || {}).forEach(([catKey, items]: [string, any]) => {
          if (Array.isArray(items)) {
            items.forEach((it: any) => {
              const safeTitle = (it.title || it.name || 'Untitled').replace(/"/g, '""');
              csvContent += `"${catKey}","${it.id || ''}","${safeTitle}","${it.visibility || 'Public'}","${it.createdAt || ''}"\n`;
            });
          }
        });
        fileBlob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      } else {
        const jsonString = JSON.stringify(data, null, 2);
        fileBlob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
      }

      const url = URL.createObjectURL(fileBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExportProgress(100);

      const record: ExportHistoryRecord = {
        id: `exp-${Date.now()}`,
        name: filename,
        format: exportFormat,
        dateRange,
        recordCount: totalItemsCount,
        createdAt: new Date().toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit'
        }),
        status: 'Completed',
        fileSize: `${(fileBlob.size / 1024).toFixed(1)} KB`
      };

      setExportHistory((prev) => [record, ...prev]);

      const successMsg = `Successfully exported ${totalItemsCount} records as ${filename}!`;
      setExportSuccess(successMsg);
      if (onNotice) onNotice(successMsg);

      // Log in Audit Trail
      logActivity({
        action: 'SETTINGS',
        category: 'Profile',
        title: `Exported user data archive (${exportFormat})`,
        details: `${totalItemsCount} record(s) exported (${dateRange})`,
        section: 'Settings',
        userId: currentUser.uid,
        userEmail: currentUser.email || undefined,
        status: 'success',
        metadata: { filename, format: exportFormat, totalRecords: totalItemsCount }
      }).catch(() => {});

      setTimeout(() => {
        setExportSuccess(null);
        setIsExporting(false);
        setExportProgress(0);
      }, 3500);
    } catch (err: any) {
      console.error('Export error:', err);
      setExportError(`Failed to export data: ${err.message || err}`);
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  const handleOpenPreview = async () => {
    setIsExporting(true);
    try {
      const data = await compileExportData();
      setPreviewData(data);
      setShowPreviewModal(true);
    } catch (err: any) {
      setExportError(`Failed to generate preview: ${err.message || err}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyJSON = () => {
    if (!previewData) return;
    navigator.clipboard.writeText(JSON.stringify(previewData, null, 2));
    setCopiedPreview(true);
    setTimeout(() => setCopiedPreview(false), 2000);
  };

  const handleDeleteRecord = (rec: ExportHistoryRecord) => {
    setExportHistory((prev) => prev.filter((r) => r.id !== rec.id));
    setRecordToDelete(null);
    if (onNotice) onNotice(`Deleted export record "${rec.name}".`);
  };

  return (
    <div className="bg-white dark:bg-[#0F172A] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1E293B] p-5 sm:p-7 shadow-xs space-y-6 font-['Montserrat',sans-serif] text-slate-900 dark:text-[#F8FAFC]">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-[#1E293B] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center font-bold shrink-0">
            <Database size={20} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-[#F8FAFC]">
              Export & Data Portability
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#94A3B8] mt-0.5">
              Manage, download, and transfer your account data.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={selectAllCategories}
            className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/40 cursor-pointer transition-colors"
          >
            Select All
          </button>
          <button
            type="button"
            onClick={deselectAllCategories}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] cursor-pointer transition-colors"
          >
            Deselect All
          </button>
        </div>
      </div>

      {/* Status Banners */}
      {exportSuccess && (
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
          <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
          <span className="font-semibold">{exportSuccess}</span>
        </div>
      )}

      {exportError && (
        <div className="p-3.5 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2.5">
          <AlertCircle size={16} className="text-rose-600 shrink-0" />
          <span className="font-semibold">{exportError}</span>
        </div>
      )}

      {/* Export Configurations & Options Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-[#1E293B]/40 border border-slate-200/80 dark:border-[#334155]/60 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
          Export Options & Settings
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Format Selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Export Format
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['JSON', 'CSV', 'ZIP'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setExportFormat(fmt)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    exportFormat === fmt
                      ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-[#2563EB] dark:border-[#60A5FA] shadow-xs'
                      : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-300 hover:border-slate-300'
                  }`}
                >
                  {fmt === 'CSV' ? <FileSpreadsheet size={13} /> : fmt === 'ZIP' ? <Archive size={13} /> : <FileJson size={13} />}
                  <span>{fmt}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Date Range Selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Date Range
            </label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as any)}
              aria-label="Export Date Range"
              className="w-full px-3 py-2.5 text-xs font-semibold bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-xl text-slate-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="All Time">All Time (Complete Archive)</option>
              <option value="Last 30 Days">Last 30 Days</option>
              <option value="Last 90 Days">Last 90 Days</option>
              <option value="Custom Range">Custom Date Range</option>
            </select>
          </div>
        </div>

        <div className="pt-1">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeMetadata}
              onChange={(e) => setIncludeMetadata(e.target.checked)}
              className="w-4 h-4 rounded accent-[#2563EB]"
            />
            <span>Include metadata header (account identity, platform version, and timestamp)</span>
          </label>
        </div>
      </div>

      {/* Categories Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            Select Content & Data Categories ({selectedCount}/{categories.length})
          </h3>
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
            {totalItemsCount} records selected
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = !!selectedCategories[cat.id];

            return (
              <div
                key={cat.id}
                onClick={() => toggleCategory(cat.id)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer select-none flex flex-col justify-between gap-2.5 ${
                  isSelected
                    ? 'bg-blue-50/50 dark:bg-blue-950/25 border-blue-200 dark:border-blue-950/60 shadow-2xs'
                    : 'bg-slate-50/60 dark:bg-[#1E293B]/30 border-slate-200/70 dark:border-[#1E293B] opacity-60 hover:opacity-100'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#2563EB] text-white shadow-2xs'
                          : 'bg-slate-200 dark:bg-[#334155] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Icon size={15} />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-[#F8FAFC] leading-tight">
                        {cat.name}
                      </h4>
                      <span className="text-[10px] text-slate-500 dark:text-[#94A3B8] font-semibold tabular-nums">
                        {isCounting ? 'Counting...' : `${cat.count} record${cat.count === 1 ? '' : 's'}`}
                      </span>
                    </div>
                  </div>

                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => {}}
                    className="w-4 h-4 rounded text-[#2563EB] accent-[#2563EB] cursor-pointer mt-0.5"
                  />
                </div>

                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] line-clamp-2 leading-relaxed">
                  {cat.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Processing Progress Bar When Exporting */}
      {isExporting && (
        <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50 space-y-2.5 animate-in fade-in duration-150">
          <div className="flex items-center justify-between text-xs font-bold text-blue-900 dark:text-blue-200">
            <span className="flex items-center gap-2">
              <Loader2 size={15} className="animate-spin text-[#2563EB]" />
              <span>Generating and compressing export archive...</span>
            </span>
            <span className="tabular-nums">{exportProgress}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-blue-200 dark:bg-blue-950 overflow-hidden">
            <div
              className="h-full bg-[#2563EB] dark:bg-[#60A5FA] transition-all duration-300 rounded-full"
              style={{ width: `${exportProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
        <button
          type="button"
          onClick={handleOpenPreview}
          disabled={isExporting || selectedCount === 0}
          className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#0F172A] hover:bg-slate-50 dark:hover:bg-[#1E293B] text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer transition-colors shadow-2xs flex items-center justify-center gap-2 min-h-[40px] disabled:opacity-40"
        >
          <Eye size={15} className="text-slate-500" />
          <span>Preview Data Archive</span>
        </button>

        <button
          type="button"
          onClick={handleRunExport}
          disabled={isExporting || selectedCount === 0}
          className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-98 disabled:opacity-40 text-white text-xs font-bold cursor-pointer transition-all shadow-xs flex items-center justify-center gap-2 min-h-[40px]"
        >
          {isExporting ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              <span>Processing Export...</span>
            </>
          ) : (
            <>
              <Download size={15} />
              <span>Export Account Data ({exportFormat})</span>
            </>
          )}
        </button>
      </div>

      {/* Export History Section */}
      <div className="pt-6 border-t border-slate-100 dark:border-[#1E293B] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History size={16} className="text-slate-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Export History & Download Files
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-[#94A3B8] tabular-nums">
            {exportHistory.length} record{exportHistory.length === 1 ? '' : 's'}
          </span>
        </div>

        {exportHistory.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-50 dark:bg-[#1E293B]/30 border border-dashed border-slate-200 dark:border-[#334155] text-center space-y-2">
            <HardDrive size={24} className="mx-auto text-slate-400 opacity-75" />
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              No previous export records found
            </p>
            <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] max-w-sm mx-auto">
              Generated data archives will appear here for easy re-downloading or deletion.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {exportHistory.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-[#1E293B]/50 border border-slate-200/80 dark:border-[#334155] flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all hover:border-slate-300"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-200 dark:border-emerald-900/40">
                    <CheckCircle2 size={18} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#F8FAFC] truncate">
                      {rec.name}
                    </h4>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-[#94A3B8] mt-0.5">
                      <span className="font-semibold">{rec.format}</span>
                      <span>&bull;</span>
                      <span>{rec.recordCount} records</span>
                      <span>&bull;</span>
                      <span>{rec.fileSize}</span>
                      <span>&bull;</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">{rec.createdAt}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      handleRunExport();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#0F172A] hover:bg-slate-100 dark:hover:bg-[#1E293B] border border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                    title="Download file again"
                  >
                    <Download size={13} />
                    <span>Download</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRecordToDelete(rec)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                    title="Delete export record"
                    aria-label="Delete export record"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {recordToDelete && (
        <div
          className="fixed inset-0 z-60 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setRecordToDelete(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-export-dialog-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] shadow-2xl p-6 space-y-4 font-['Montserrat',sans-serif]"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertCircle size={20} />
              </div>
              <div className="space-y-1 min-w-0">
                <h3
                  id="delete-export-dialog-title"
                  className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F8FAFC]"
                >
                  Delete Export Record?
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8] leading-relaxed">
                  Are you sure you want to remove <span className="font-bold text-slate-900 dark:text-white">"{recordToDelete.name}"</span> from your export history? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRecordToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E293B] cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteRecord(recordToDelete)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer shadow-xs flex items-center gap-1.5"
              >
                <Trash2 size={13} />
                <span>Delete Record</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview JSON Modal */}
      {showPreviewModal && previewData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-3xl w-full max-w-2xl max-h-[85vh] shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-[#1E293B] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileJson className="w-5 h-5 text-[#2563EB]" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
                    Data Archive Preview
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    {totalItemsCount} total records across {selectedCount} categories
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-[#1E293B] cursor-pointer transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 flex-1 overflow-auto bg-slate-950 text-slate-200 font-mono text-xs">
              <pre className="whitespace-pre-wrap break-words">
                {JSON.stringify(previewData, null, 2)}
              </pre>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0F172A] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleCopyJSON}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] hover:bg-slate-100 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer flex items-center gap-1.5"
              >
                {copiedPreview ? (
                  <>
                    <Check size={14} className="text-emerald-500" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} />
                    <span>Copy JSON</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPreviewModal(false);
                    handleRunExport();
                  }}
                  className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <Download size={14} />
                  <span>Download Archive</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExportDataSection;
