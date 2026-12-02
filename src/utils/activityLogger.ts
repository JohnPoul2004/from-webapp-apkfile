import { collection, doc, setDoc, getDocs, deleteDoc, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../firebase';

export type ActivityAction =
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'RESTORE'
  | 'SETTINGS'
  | 'SECURITY'
  | 'AUTH'
  | 'STATUS_CHANGE'
  | 'SHARE'
  | 'CLEAR';

export const ACTIVITY_DISPLAY_CATEGORIES = [
  'Content Created',
  'Content Edited',
  'Content Deleted',
  'User Registered',
  'User Login',
  'Comment Submitted',
  'Product Published',
  'Page Created',
  'Event Updated',
  'Settings Changed'
] as const;

export type ActivityDisplayCategory = (typeof ACTIVITY_DISPLAY_CATEGORIES)[number];

export type ActivityCategory =
  | ActivityDisplayCategory
  | 'Videos'
  | 'News'
  | 'Photos'
  | 'Polls'
  | 'Quizzes'
  | 'Shorts'
  | 'Products'
  | 'Shopping'
  | 'Pages'
  | 'Events'
  | 'TV Schedule'
  | 'Profile'
  | 'Security'
  | 'Auth'
  | 'System';

export interface ActivityLogEntry {
  id: string;
  timestamp: string; // ISO 8601 string
  action: ActivityAction;
  category: ActivityCategory;
  title: string;
  details?: string;
  section?: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userPhotoURL?: string;
  status: 'success' | 'warning' | 'info' | 'error';
  metadata?: Record<string, any>;
}

const STORAGE_PREFIX = 'dmm_activity_logs_';

const DISPLAY_CATEGORY_SET = new Set<string>(ACTIVITY_DISPLAY_CATEGORIES);

/**
 * Resolves any stored activity log entry into one of the standardized display categories.
 */
export function resolveActivityDisplayCategory(entry: ActivityLogEntry): ActivityDisplayCategory {
  if (DISPLAY_CATEGORY_SET.has(entry.category)) {
    return entry.category as ActivityDisplayCategory;
  }

  const titleLower = (entry.title || '').toLowerCase();
  const detailsLower = (entry.details || '').toLowerCase();
  const combined = `${titleLower} ${detailsLower}`;

  if (combined.includes('comment')) {
    return 'Comment Submitted';
  }

  if (entry.category === 'Auth' || entry.action === 'AUTH') {
    if (
      combined.includes('register') ||
      combined.includes('sign up') ||
      combined.includes('signup') ||
      combined.includes('created account')
    ) {
      return 'User Registered';
    }
    return 'User Login';
  }

  if (
    entry.category === 'Profile' ||
    entry.category === 'Security' ||
    entry.category === 'System' ||
    entry.action === 'SETTINGS' ||
    entry.action === 'SECURITY'
  ) {
    return 'Settings Changed';
  }

  if (entry.category === 'Pages') {
    if (entry.action === 'DELETE') return 'Content Deleted';
    if (entry.action === 'CREATE' || entry.action === 'RESTORE') return 'Page Created';
    return 'Content Edited';
  }

  if (entry.category === 'Events') {
    if (entry.action === 'DELETE') return 'Content Deleted';
    if (entry.action === 'CREATE') return 'Content Created';
    return 'Event Updated';
  }

  if (entry.category === 'Products' || entry.category === 'Shopping') {
    if (entry.action === 'DELETE') return 'Content Deleted';
    if (entry.action === 'CREATE' || entry.action === 'RESTORE') return 'Product Published';
    return 'Content Edited';
  }

  if (entry.action === 'DELETE') {
    return 'Content Deleted';
  }

  if (entry.action === 'CREATE' || entry.action === 'RESTORE') {
    return 'Content Created';
  }

  return 'Content Edited';
}

/**
 * Resolves a human-readable actor name from an ActivityLogEntry.
 */
export function resolveActivityActorName(entry: ActivityLogEntry): string {
  if (entry.userName && entry.userName.trim()) return entry.userName.trim();
  if (entry.metadata?.actorName && typeof entry.metadata.actorName === 'string') {
    return entry.metadata.actorName;
  }
  if (entry.userEmail && entry.userEmail.includes('@')) {
    const localPart = entry.userEmail.split('@')[0];
    return localPart
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return 'Administrator';
}

/**
 * Gets local activity logs from localStorage for immediate resilience
 */
export function getLocalActivityLogs(userId: string): ActivityLogEntry[] {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('Failed to read local activity logs:', err);
    return [];
  }
}

/**
 * Saves local activity logs to localStorage
 */
export function saveLocalActivityLogs(userId: string, logs: ActivityLogEntry[]): void {
  if (!userId) return;
  try {
    const trimmed = logs.slice(0, 200);
    localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(trimmed));
  } catch (err) {
    console.warn('Failed to save local activity logs:', err);
  }
}

/**
 * Logs a new user action to both Firestore (audit collection) and localStorage fallback.
 */
export async function logActivity(
  entry: Omit<ActivityLogEntry, 'id' | 'timestamp'> & { id?: string; timestamp?: string }
): Promise<ActivityLogEntry> {
  const user = auth.currentUser;
  const uid = entry.userId || user?.uid || 'anonymous';
  const email = entry.userEmail || user?.email || undefined;
  const displayName = entry.userName || user?.displayName || undefined;
  const photoURL = entry.userPhotoURL || user?.photoURL || undefined;
  const entryId = entry.id || `act_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const timestamp = entry.timestamp || new Date().toISOString();

  const fullEntry: ActivityLogEntry = {
    id: entryId,
    timestamp,
    action: entry.action,
    category: entry.category,
    title: entry.title,
    details: entry.details,
    section: entry.section,
    userId: uid,
    userName: displayName,
    userEmail: email,
    userPhotoURL: photoURL,
    status: entry.status || 'success',
    metadata: entry.metadata
  };

  // 1. Immediately store in LocalStorage for instant UI reflection & offline safety
  const currentLogs = getLocalActivityLogs(uid);
  const updatedLogs = [fullEntry, ...currentLogs.filter((l) => l.id !== fullEntry.id)];
  saveLocalActivityLogs(uid, updatedLogs);

  // Dispatch custom window event so UI can react in realtime across components
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('dmm:activity-logged', { detail: fullEntry }));
  }

  // 2. Persist to Firestore under users/{uid}/activity_logs/{entryId}
  if (uid && uid !== 'anonymous') {
    try {
      const docRef = doc(db, 'users', uid, 'activity_logs', entryId);
      await setDoc(
        docRef,
        {
          ...fullEntry,
          serverCreatedAt: serverTimestamp()
        },
        { merge: true }
      );
    } catch {
      // Gracefully ignore Firestore permissions/offline errors since it's already in local fallback
    }
  }

  return fullEntry;
}

/**
 * Retrieves all activity logs merged from Firestore and LocalStorage, ordered newest first.
 */
export async function fetchActivityLogs(userId: string): Promise<ActivityLogEntry[]> {
  if (!userId) return [];
  const localLogs = getLocalActivityLogs(userId);

  const colRef = collection(db, 'users', userId, 'activity_logs');
  const q = query(colRef, orderBy('timestamp', 'desc'), limit(200));
  const snap = await getDocs(q);

  const cloudLogs: ActivityLogEntry[] = [];
  snap.forEach((d) => {
    const data = d.data();
    cloudLogs.push({
      id: d.id,
      timestamp: data.timestamp || new Date().toISOString(),
      action: data.action || 'UPDATE',
      category: data.category || 'System',
      title: data.title || 'Activity',
      details: data.details,
      section: data.section,
      userId: data.userId || userId,
      userName: data.userName,
      userEmail: data.userEmail,
      userPhotoURL: data.userPhotoURL,
      status: data.status || 'success',
      metadata: data.metadata
    });
  });

  // Merge cloud logs and local logs deduplicating by ID
  const map = new Map<string, ActivityLogEntry>();
  cloudLogs.forEach((item) => map.set(item.id, item));
  localLogs.forEach((item) => {
    if (!map.has(item.id)) {
      map.set(item.id, item);
    }
  });

  const combined = Array.from(map.values()).sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  saveLocalActivityLogs(userId, combined);
  return combined;
}

/**
 * Clears all activity logs for the current user
 */
export async function clearAllActivityLogs(userId: string): Promise<void> {
  if (!userId) return;
  saveLocalActivityLogs(userId, []);

  try {
    const colRef = collection(db, 'users', userId, 'activity_logs');
    const snap = await getDocs(colRef);
    const deletePromises = snap.docs.map((d) => deleteDoc(d.ref));
    await Promise.all(deletePromises);
  } catch {
    // Local cleared regardless
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('dmm:activity-logged', { detail: { action: 'CLEAR' } }));
  }
}

/**
 * Exports activity logs to a downloadable JSON or CSV file
 */
export function exportActivityLogsFile(logs: ActivityLogEntry[], format: 'json' | 'csv' = 'json'): void {
  const dateStr = new Date().toISOString().split('T')[0];
  let content = '';
  let mimeType = '';
  let filename = '';

  if (format === 'json') {
    content = JSON.stringify(logs, null, 2);
    mimeType = 'application/json';
    filename = `activity_logs_${dateStr}.json`;
  } else {
    const headers = ['ID', 'Timestamp', 'Actor', 'Email', 'Category', 'Section', 'Description', 'Details', 'Status'];
    const rows = logs.map((log) => [
      `"${log.id}"`,
      `"${log.timestamp}"`,
      `"${resolveActivityActorName(log).replace(/"/g, '""')}"`,
      `"${(log.userEmail || '').replace(/"/g, '""')}"`,
      `"${resolveActivityDisplayCategory(log)}"`,
      `"${log.section || ''}"`,
      `"${(log.title || '').replace(/"/g, '""')}"`,
      `"${(log.details || '').replace(/"/g, '""')}"`,
      `"${log.status}"`
    ]);
    content = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    mimeType = 'text/csv';
    filename = `activity_logs_${dateStr}.csv`;
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
