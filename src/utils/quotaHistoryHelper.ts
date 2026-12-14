import { collection, doc, getDocs, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { QUOTA_CYCLE_ID_KEY, getLastQuotaResetDate } from '../data/quotaTiers';

export interface QuotaHistoryEntry {
  id: string;
  timestamp: string;
  category: string;
  previousUsage: number;
  currentUsage: number;
  change: number;
  changeLabel: string;
  resetType: 'Usage Update' | 'Auto Monthly Reset' | 'Manual Reset';
  isReset: boolean;
}

const HISTORY_KEY_PREFIX = 'dmm_quota_history_';
const SNAPSHOT_KEY_PREFIX = 'dmm_quota_snapshot_';
const SNAPSHOT_CYCLE_PREFIX = 'dmm_quota_snapshot_cycle_';

const getHistoryStorageKey = (uid: string) => `${HISTORY_KEY_PREFIX}${uid || 'guest'}`;
const getSnapshotStorageKey = (uid: string) => `${SNAPSHOT_KEY_PREFIX}${uid || 'guest'}`;
const getSnapshotCycleKey = (uid: string) => `${SNAPSHOT_CYCLE_PREFIX}${uid || 'guest'}`;

export const readLocalQuotaHistory = (uid: string): QuotaHistoryEntry[] => {
  try {
    const raw = localStorage.getItem(getHistoryStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveLocalQuotaHistory = (uid: string, entries: QuotaHistoryEntry[]) => {
  try {
    const sorted = [...entries]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 200);
    localStorage.setItem(getHistoryStorageKey(uid), JSON.stringify(sorted));
  } catch {
    // Ignore storage quota errors
  }
};

export const readQuotaSnapshot = (uid: string): Record<string, number> | null => {
  try {
    const raw = localStorage.getItem(getSnapshotStorageKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

export const saveQuotaSnapshot = (
  uid: string,
  snapshot: Record<string, number>,
  cycleId?: string
) => {
  try {
    localStorage.setItem(getSnapshotStorageKey(uid), JSON.stringify(snapshot));
    const activeCycle = cycleId || localStorage.getItem(QUOTA_CYCLE_ID_KEY) || '';
    if (activeCycle) {
      localStorage.setItem(getSnapshotCycleKey(uid), activeCycle);
    }
  } catch {
    // Ignore storage quota errors
  }
};

export const recordQuotaHistoryEntry = async (
  uid: string,
  entry: Omit<QuotaHistoryEntry, 'id' | 'timestamp' | 'change' | 'changeLabel'> & {
    id?: string;
    timestamp?: string;
  }
): Promise<QuotaHistoryEntry> => {
  const change = entry.currentUsage - entry.previousUsage;
  const changeLabel = entry.isReset
    ? change === 0
      ? 'Reset (0)'
      : `Reset (${change})`
    : change > 0
    ? `+${change}`
    : `${change}`;

  const fullEntry: QuotaHistoryEntry = {
    id: entry.id || `qh_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: entry.timestamp || new Date().toISOString(),
    category: entry.category,
    previousUsage: entry.previousUsage,
    currentUsage: entry.currentUsage,
    change,
    changeLabel,
    resetType: entry.resetType,
    isReset: entry.isReset
  };

  const current = readLocalQuotaHistory(uid);
  saveLocalQuotaHistory(uid, [fullEntry, ...current.filter((item) => item.id !== fullEntry.id)]);

  if (uid && uid !== 'guest') {
    try {
      const ref = doc(db, 'users', uid, 'quota_history', fullEntry.id);
      await setDoc(
        ref,
        {
          ...fullEntry,
          serverCreatedAt: serverTimestamp()
        },
        { merge: true }
      );
    } catch {
      // Fallback already persisted in localStorage
    }
  }

  return fullEntry;
};

export const syncQuotaSnapshotAndHistory = async (
  uid: string,
  currentSnapshot: Record<string, { label: string; used: number }>,
  currentCycleId?: string
): Promise<boolean> => {
  const prevSnapshot = readQuotaSnapshot(uid);
  const prevCycleId = (() => {
    try {
      return localStorage.getItem(getSnapshotCycleKey(uid)) || '';
    } catch {
      return '';
    }
  })();
  const activeCycleId =
    currentCycleId ||
    (() => {
      try {
        return localStorage.getItem(QUOTA_CYCLE_ID_KEY) || '';
      } catch {
        return '';
      }
    })();

  const nextNumbers: Record<string, number> = {};
  Object.entries(currentSnapshot).forEach(([key, val]) => {
    nextNumbers[key] = val.used;
  });

  // Reset snapshot cleanly across billing cycle rollovers instead of logging "-N Usage Update" per category
  const isCycleRollover = Boolean(prevCycleId && activeCycleId && prevCycleId !== activeCycleId);

  if (!prevSnapshot || isCycleRollover) {
    saveQuotaSnapshot(uid, nextNumbers, activeCycleId);

    const lastReset = getLastQuotaResetDate();
    if (lastReset) {
      const existing = readLocalQuotaHistory(uid);
      const resetId = activeCycleId
        ? `qh_reset_${uid}_${activeCycleId}`
        : `qh_reset_${lastReset.getTime()}`;
      const alreadyHasReset = existing.some(
        (e) =>
          e.id === resetId ||
          (e.isReset && Math.abs(new Date(e.timestamp).getTime() - lastReset.getTime()) < 5000)
      );
      if (!alreadyHasReset) {
        const prevTotal = prevSnapshot
          ? Object.values(prevSnapshot).reduce((acc, v) => acc + (Number(v) || 0), 0)
          : 0;
        await recordQuotaHistoryEntry(uid, {
          id: resetId,
          timestamp: lastReset.toISOString(),
          category: 'All Quota Categories',
          previousUsage: prevTotal,
          currentUsage: 0,
          resetType: 'Auto Monthly Reset',
          isReset: true
        });
        return true;
      }
    }
    return false;
  }

  let changed = false;
  for (const [key, info] of Object.entries(currentSnapshot)) {
    const prevVal = prevSnapshot[key];
    if (typeof prevVal === 'number' && prevVal !== info.used) {
      changed = true;
      await recordQuotaHistoryEntry(uid, {
        category: info.label,
        previousUsage: prevVal,
        currentUsage: info.used,
        resetType: 'Usage Update',
        isReset: false
      });
    }
  }

  saveQuotaSnapshot(uid, nextNumbers, activeCycleId);
  return changed;
};

export const fetchQuotaHistory = async (uid: string): Promise<QuotaHistoryEntry[]> => {
  let local = readLocalQuotaHistory(uid);
  if (local.length === 0) {
    const defaultEntry: QuotaHistoryEntry = {
      id: `qh_init_${Date.now()}`,
      timestamp: new Date().toISOString(),
      category: 'Workspace Quota',
      previousUsage: 0,
      currentUsage: 0,
      change: 0,
      changeLabel: 'Initialized (0)',
      resetType: 'Usage Update',
      isReset: false
    };
    local = [defaultEntry];
    saveLocalQuotaHistory(uid, local);
  }

  if (!uid || uid === 'guest') {
    return local.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  try {
    const colRef = collection(db, 'users', uid, 'quota_history');
    const snap = await getDocs(colRef);

    const map = new Map<string, QuotaHistoryEntry>();
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      map.set(docSnap.id, {
        id: docSnap.id,
        timestamp: data.timestamp || new Date().toISOString(),
        category: data.category || 'Workspace Quota',
        previousUsage: Number(data.previousUsage ?? 0),
        currentUsage: Number(data.currentUsage ?? 0),
        change: Number(data.change ?? 0),
        changeLabel: data.changeLabel || String(data.change ?? 0),
        resetType: data.resetType || (data.isReset ? 'Auto Monthly Reset' : 'Usage Update'),
        isReset: Boolean(data.isReset)
      });
    });

    local.forEach((item) => {
      if (!map.has(item.id)) {
        map.set(item.id, item);
      }
    });

    const merged = Array.from(map.values()).sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    saveLocalQuotaHistory(uid, merged);
    return merged;
  } catch (err) {
    console.warn('Quota history fetch cloud fallback:', err);
    return local.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }
};
