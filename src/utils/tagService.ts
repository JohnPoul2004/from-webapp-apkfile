import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { cleanTagName } from './tagHelper';
import { getLocalItems, saveLocalItem } from './firestoreHelper';
import { logActivity } from './activityLogger';
import { DashboardSection, SubTab } from '../types';

export interface TagCollectionMeta {
  id: string;
  name: string;
  subTab?: SubTab;
  defaultSection?: DashboardSection;
}

export const TAG_CONTENT_COLLECTIONS: TagCollectionMeta[] = [
  { id: 'videos', name: 'Videos', subTab: 'Videos', defaultSection: 'Entertainment' },
  { id: 'shorts', name: 'Shorts', subTab: 'Shorts', defaultSection: 'Entertainment' },
  { id: 'showbizNews', name: 'Showbiz News', subTab: 'Showbiz News', defaultSection: 'News' },
  { id: 'photos', name: 'Photos', subTab: 'Photos', defaultSection: 'Entertainment' },
  { id: 'polls', name: 'Polls', subTab: 'Polls', defaultSection: 'Entertainment' },
  { id: 'quiz', name: 'Quizzes', subTab: 'Quizzes', defaultSection: 'Entertainment' },
  { id: 'products', name: 'Products', subTab: 'Products', defaultSection: 'Entertainment' },
  { id: 'pages', name: 'Pages', defaultSection: 'Pages' },
  { id: 'events', name: 'Events', defaultSection: 'Events' }
];

export interface TagContentRef {
  id: string;
  colName: string;
  colLabel: string;
  subTab?: SubTab;
  section?: DashboardSection;
  title: string;
  tags: string[];
  thumbnail?: string;
  rawItem: any;
}

export interface ManagedTagStat {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  totalCount: number;
  breakdown: Record<string, number>;
  items: TagContentRef[];
  createdAt?: any;
  updatedAt?: any;
}

export interface StoredTagDoc {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt?: any;
  updatedAt?: any;
  createdBy?: string;
}

export const normalizeTagKey = (raw: string): string =>
  cleanTagName(raw).toLowerCase();

export const createTagDocId = (raw: string): string => {
  const cleaned = normalizeTagKey(raw);
  const slug = cleaned
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (slug) return slug;
  // Fallback deterministic base36 hash for non-ASCII tags
  let hash = 0;
  for (let i = 0; i < cleaned.length; i++) {
    hash = (hash << 5) - hash + cleaned.charCodeAt(i);
    hash |= 0;
  }
  return `tag-${Math.abs(hash).toString(36)}`;
};

const getLocalTagsStorageKey = (uid: string) => `dmm_local_tags_${uid}`;

export const getLocalTagRecords = (uid?: string | null): StoredTagDoc[] => {
  if (!uid) return [];
  try {
    const raw = localStorage.getItem(getLocalTagsStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveLocalTagRecords = (uid: string, records: StoredTagDoc[]) => {
  try {
    localStorage.setItem(getLocalTagsStorageKey(uid), JSON.stringify(records));
  } catch (err) {
    console.warn('Failed to persist local tags cache:', err);
  }
};

export const dispatchTagsUpdatedEvent = () => {
  try {
    window.dispatchEvent(new CustomEvent('dmm-tags-updated'));
  } catch {}
};

const resolveItemThumbnail = (item: any): string => {
  if (!item) return '';
  const candidates = [
    item.coverPhoto,
    item.photo,
    item.photoUrl,
    item.thumbnail,
    item.thumbnailUrl,
    item.imageUrl,
    item.image,
    item.mediaUrl,
    Array.isArray(item.photos) ? item.photos[0] : ''
  ];
  for (const cand of candidates) {
    if (typeof cand === 'string' && cand.trim()) {
      return cand.trim();
    }
  }
  return '';
};

const readStoredTagDocs = async (uid: string): Promise<StoredTagDoc[]> => {
  const localRecords = getLocalTagRecords(uid);
  const merged = new Map<string, StoredTagDoc>();

  localRecords.forEach((rec) => {
    const key = normalizeTagKey(rec.name);
    if (key) {
      merged.set(key, {
        ...rec,
        name: cleanTagName(rec.name),
        slug: key,
        isActive: rec.isActive !== false
      });
    }
  });

  try {
    const tagsRef = collection(db, 'users', uid, 'tags');
    const snap = await getDocs(tagsRef);
    snap.docs.forEach((d) => {
      const data = d.data() || {};
      const cleanedName = cleanTagName(String(data.name || ''));
      const key = normalizeTagKey(cleanedName);
      if (key) {
        merged.set(key, {
          id: d.id,
          name: cleanedName,
          slug: key,
          isActive: data.isActive !== false,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
          createdBy: data.createdBy
        });
      }
    });
  } catch {
    // Offline or permission fallback relies on local cache
  }

  return Array.from(merged.values());
};

const readMergedCollectionItems = async (uid: string, colId: string): Promise<any[]> => {
  let remoteItems: any[] = [];
  try {
    const colRef = collection(db, 'users', uid, colId);
    const snap = await getDocs(colRef);
    remoteItems = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    remoteItems = [];
  }

  const localItems = getLocalItems(uid, colId);
  const map = new Map<string, any>();
  localItems.forEach((it) => {
    if (it?.id) map.set(it.id, it);
  });
  remoteItems.forEach((it) => {
    if (it?.id) map.set(it.id, it);
  });
  return Array.from(map.values());
};

/**
 * Fetches all tags from `users/{uid}/tags` AND scans all content collections
 * to compute counts, assignments, and active/inactive state.
 */
export const fetchAllManagedTags = async (uid: string): Promise<ManagedTagStat[]> => {
  if (!uid) return [];

  const statsMap = new Map<string, ManagedTagStat>();
  const storedDocs = await readStoredTagDocs(uid);

  storedDocs.forEach((docRec) => {
    const key = normalizeTagKey(docRec.name);
    if (!key) return;
    statsMap.set(key, {
      id: docRec.id,
      name: docRec.name,
      slug: key,
      isActive: docRec.isActive !== false,
      totalCount: 0,
      breakdown: {},
      items: [],
      createdAt: docRec.createdAt,
      updatedAt: docRec.updatedAt
    });
  });

  for (const col of TAG_CONTENT_COLLECTIONS) {
    const mergedItems = await readMergedCollectionItems(uid, col.id);

    mergedItems.forEach((item: any) => {
      if (!Array.isArray(item.tags)) return;
      const seenOnItem = new Set<string>();

      item.tags.forEach((rawTag: string) => {
        const cleaned = cleanTagName(String(rawTag || ''));
        const key = cleaned.toLowerCase();
        if (!key || seenOnItem.has(key)) return;
        seenOnItem.add(key);

        if (!statsMap.has(key)) {
          statsMap.set(key, {
            id: createTagDocId(cleaned),
            name: cleaned,
            slug: key,
            isActive: true,
            totalCount: 0,
            breakdown: {},
            items: []
          });
        }

        const stat = statsMap.get(key)!;
        stat.totalCount += 1;
        stat.breakdown[col.id] = (stat.breakdown[col.id] || 0) + 1;
        stat.items.push({
          id: item.id,
          colName: col.id,
          colLabel: col.name,
          subTab: col.subTab,
          section: item.section || col.defaultSection,
          title: item.title || item.name || 'Untitled',
          tags: item.tags,
          thumbnail: resolveItemThumbnail(item),
          rawItem: item
        });
      });
    });
  }

  return Array.from(statsMap.values()).sort((a, b) => {
    if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
    return a.name.localeCompare(b.name);
  });
};

/**
 * Lightweight active/inactive lookup map for View Contents & Tag Filter Bar.
 */
export const fetchTagStatusMap = async (uid?: string | null): Promise<Record<string, boolean>> => {
  const effectiveUid = uid || auth.currentUser?.uid;
  if (!effectiveUid) return {};
  const docs = await readStoredTagDocs(effectiveUid);
  const statusMap: Record<string, boolean> = {};
  docs.forEach((rec) => {
    statusMap[normalizeTagKey(rec.name)] = rec.isActive !== false;
  });
  return statusMap;
};

/**
 * Creates a standalone tag in Firestore (`users/{uid}/tags`), rejecting duplicates.
 */
export const createTagInFirestore = async (
  uid: string,
  rawName: string,
  isActive: boolean = true,
  userEmail?: string
): Promise<ManagedTagStat> => {
  const cleaned = cleanTagName(rawName);
  if (!cleaned) {
    throw new Error('Please enter a tag name.');
  }
  if (cleaned.length > 30) {
    throw new Error('Tag name must be 30 characters or less.');
  }

  const existing = await fetchAllManagedTags(uid);
  const key = cleaned.toLowerCase();
  const duplicate = existing.find((t) => t.slug === key);
  if (duplicate) {
    throw new Error(`Tag "#${duplicate.name}" already exists.`);
  }

  const docId = createTagDocId(cleaned);
  const nowIso = new Date().toISOString();

  // Save to local cache immediately
  const localRecords = getLocalTagRecords(uid).filter((r) => normalizeTagKey(r.name) !== key);
  const nextLocalRecord: StoredTagDoc = {
    id: docId,
    name: cleaned,
    slug: key,
    isActive,
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: userEmail || uid
  };
  saveLocalTagRecords(uid, [nextLocalRecord, ...localRecords]);

  // Persist to Firestore
  try {
    await setDoc(
      doc(db, 'users', uid, 'tags', docId),
      {
        id: docId,
        name: cleaned,
        slug: key,
        isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: userEmail || uid
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore tag create synced locally first:', err);
  }

  logActivity({
    action: 'CREATE',
    category: 'System',
    title: `Created tag #${cleaned}`,
    details: isActive ? 'Status: Active' : 'Status: Inactive',
    section: 'Tags',
    userId: uid,
    userEmail,
    status: 'success'
  }).catch(() => {});

  dispatchTagsUpdatedEvent();

  return {
    id: docId,
    name: cleaned,
    slug: key,
    isActive,
    totalCount: 0,
    breakdown: {},
    items: [],
    createdAt: nowIso,
    updatedAt: nowIso
  };
};

/**
 * Renames a tag in Firestore (`users/{uid}/tags`) and automatically updates
 * all assigned content items across all collections, preventing duplicate names.
 */
export const renameTagEverywhere = async (
  uid: string,
  oldName: string,
  newRawName: string,
  userEmail?: string
): Promise<{ updatedCount: number; newName: string }> => {
  const oldClean = cleanTagName(oldName);
  const oldKey = oldClean.toLowerCase();
  const newClean = cleanTagName(newRawName);
  const newKey = newClean.toLowerCase();

  if (!newClean) {
    throw new Error('Please enter a tag name.');
  }
  if (newClean.length > 30) {
    throw new Error('Tag name must be 30 characters or less.');
  }

  const allTags = await fetchAllManagedTags(uid);
  const currentTag = allTags.find((t) => t.slug === oldKey);
  const duplicate = allTags.find((t) => t.slug === newKey && t.slug !== oldKey);
  if (duplicate) {
    throw new Error(`Tag "#${duplicate.name}" already exists. Duplicate tag names are not allowed.`);
  }

  if (oldClean === newClean) {
    return { updatedCount: 0, newName: newClean };
  }

  const preservedActive = currentTag ? currentTag.isActive : true;
  const oldDocId = currentTag?.id || createTagDocId(oldClean);
  const newDocId = createTagDocId(newClean);
  const nowIso = new Date().toISOString();

  // Update local tag registry
  const localRecords = getLocalTagRecords(uid).filter(
    (r) => normalizeTagKey(r.name) !== oldKey && normalizeTagKey(r.name) !== newKey
  );
  saveLocalTagRecords(uid, [
    {
      id: newDocId,
      name: newClean,
      slug: newKey,
      isActive: preservedActive,
      createdAt: currentTag?.createdAt || nowIso,
      updatedAt: nowIso,
      createdBy: userEmail || uid
    },
    ...localRecords
  ]);

  // Update Firestore tag registry
  try {
    if (oldDocId !== newDocId) {
      try {
        await deleteDoc(doc(db, 'users', uid, 'tags', oldDocId));
      } catch {}
    }
    await setDoc(
      doc(db, 'users', uid, 'tags', newDocId),
      {
        id: newDocId,
        name: newClean,
        slug: newKey,
        isActive: preservedActive,
        updatedAt: serverTimestamp(),
        createdBy: userEmail || uid
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore tag rename registry warning:', err);
  }

  // Update all assigned content items across all collections
  let updatedCount = 0;
  for (const col of TAG_CONTENT_COLLECTIONS) {
    const items = await readMergedCollectionItems(uid, col.id);
    for (const item of items) {
      if (!Array.isArray(item.tags)) continue;
      const hasOldTag = item.tags.some(
        (t: string) => cleanTagName(String(t || '')).toLowerCase() === oldKey
      );
      if (!hasOldTag) continue;

      const dedupMap = new Map<string, string>();
      item.tags.forEach((rawTag: string) => {
        const cleaned = cleanTagName(String(rawTag || ''));
        if (!cleaned) return;
        const replaced = cleaned.toLowerCase() === oldKey ? newClean : cleaned;
        const replacedKey = replaced.toLowerCase();
        if (!dedupMap.has(replacedKey)) {
          dedupMap.set(replacedKey, replaced);
        }
      });
      const updatedTags = Array.from(dedupMap.values());

      try {
        await setDoc(
          doc(db, 'users', uid, col.id, item.id),
          { tags: updatedTags, updatedAt: serverTimestamp() },
          { merge: true }
        );
      } catch {}

      try {
        saveLocalItem(uid, col.id, { ...item, tags: updatedTags });
      } catch {}

      updatedCount += 1;
    }
  }

  logActivity({
    action: 'UPDATE',
    category: 'System',
    title: `Renamed tag #${oldClean} to #${newClean}`,
    details: `Synchronized ${updatedCount} content item(s)`,
    section: 'Tags',
    userId: uid,
    userEmail,
    status: 'success'
  }).catch(() => {});

  dispatchTagsUpdatedEvent();
  return { updatedCount, newName: newClean };
};

/**
 * Toggles a tag's Active / Inactive state in Firestore and local registry.
 */
export const toggleTagActiveStatus = async (
  uid: string,
  tagName: string,
  nextActive: boolean,
  userEmail?: string
): Promise<void> => {
  const cleaned = cleanTagName(tagName);
  const key = cleaned.toLowerCase();
  if (!key) return;

  const docId = createTagDocId(cleaned);
  const nowIso = new Date().toISOString();

  const localRecords = getLocalTagRecords(uid);
  const existingIdx = localRecords.findIndex((r) => normalizeTagKey(r.name) === key);
  const nextRecord: StoredTagDoc = {
    id: existingIdx >= 0 ? localRecords[existingIdx].id : docId,
    name: existingIdx >= 0 ? localRecords[existingIdx].name : cleaned,
    slug: key,
    isActive: nextActive,
    createdAt: existingIdx >= 0 ? localRecords[existingIdx].createdAt : nowIso,
    updatedAt: nowIso,
    createdBy: userEmail || uid
  };
  const filtered = localRecords.filter((r) => normalizeTagKey(r.name) !== key);
  saveLocalTagRecords(uid, [nextRecord, ...filtered]);

  try {
    await setDoc(
      doc(db, 'users', uid, 'tags', nextRecord.id),
      {
        id: nextRecord.id,
        name: nextRecord.name,
        slug: key,
        isActive: nextActive,
        updatedAt: serverTimestamp(),
        createdBy: userEmail || uid
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore tag status toggle synced locally first:', err);
  }

  logActivity({
    action: 'UPDATE',
    category: 'System',
    title: `${nextActive ? 'Activated' : 'Deactivated'} tag #${nextRecord.name}`,
    details: `Tag status changed to ${nextActive ? 'Active' : 'Inactive'}`,
    section: 'Tags',
    userId: uid,
    userEmail,
    status: 'info'
  }).catch(() => {});

  dispatchTagsUpdatedEvent();
};

/**
 * Deletes a tag from `users/{uid}/tags` AND automatically removes it from all
 * associated content items across all collections.
 */
export const deleteTagEverywhere = async (
  uid: string,
  tagName: string,
  userEmail?: string
): Promise<{ updatedCount: number }> => {
  const cleaned = cleanTagName(tagName);
  const key = cleaned.toLowerCase();
  if (!key) return { updatedCount: 0 };

  // Remove from local tag records
  const localRecords = getLocalTagRecords(uid);
  const matchingLocal = localRecords.filter((r) => normalizeTagKey(r.name) === key);
  saveLocalTagRecords(
    uid,
    localRecords.filter((r) => normalizeTagKey(r.name) !== key)
  );

  // Remove from Firestore `users/{uid}/tags`
  const candidateIds = new Set<string>([
    createTagDocId(cleaned),
    ...matchingLocal.map((r) => r.id)
  ]);
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'tags'));
    snap.docs.forEach((d) => {
      const data = d.data() || {};
      if (normalizeTagKey(String(data.name || '')) === key) {
        candidateIds.add(d.id);
      }
    });
  } catch {}

  for (const docId of candidateIds) {
    try {
      await deleteDoc(doc(db, 'users', uid, 'tags', docId));
    } catch {}
  }

  // Remove tag from all assigned content items
  let updatedCount = 0;
  for (const col of TAG_CONTENT_COLLECTIONS) {
    const items = await readMergedCollectionItems(uid, col.id);
    for (const item of items) {
      if (!Array.isArray(item.tags)) continue;
      const hasTag = item.tags.some(
        (t: string) => cleanTagName(String(t || '')).toLowerCase() === key
      );
      if (!hasTag) continue;

      const updatedTags = item.tags.filter(
        (t: string) => cleanTagName(String(t || '')).toLowerCase() !== key
      );

      try {
        await setDoc(
          doc(db, 'users', uid, col.id, item.id),
          { tags: updatedTags, updatedAt: serverTimestamp() },
          { merge: true }
        );
      } catch {}

      try {
        saveLocalItem(uid, col.id, { ...item, tags: updatedTags });
      } catch {}

      updatedCount += 1;
    }
  }

  logActivity({
    action: 'DELETE',
    category: 'System',
    title: `Deleted tag #${cleaned}`,
    details: `Automatically unassigned from ${updatedCount} content item(s)`,
    section: 'Tags',
    userId: uid,
    userEmail,
    status: 'warning'
  }).catch(() => {});

  dispatchTagsUpdatedEvent();
  return { updatedCount };
};

/**
 * Fetches related content items across all collections that match a given tag name.
 */
export const fetchRelatedItemsForTag = async (
  uid: string | undefined | null,
  tagName: string,
  excludeItemId?: string,
  fallbackItems: any[] = []
): Promise<TagContentRef[]> => {
  const key = normalizeTagKey(tagName);
  if (!key) return [];

  const effectiveUid = uid || auth.currentUser?.uid;
  const resultsMap = new Map<string, TagContentRef>();

  const considerItem = (item: any, col: TagCollectionMeta) => {
    if (!item || !item.id || item.id === excludeItemId || item.isArchived) return;
    if (!Array.isArray(item.tags)) return;
    const matches = item.tags.some(
      (t: string) => cleanTagName(String(t || '')).toLowerCase() === key
    );
    if (!matches) return;

    const mapKey = `${col.id}::${item.id}`;
    if (!resultsMap.has(mapKey)) {
      resultsMap.set(mapKey, {
        id: item.id,
        colName: col.id,
        colLabel: col.name,
        subTab: col.subTab,
        section: item.section || col.defaultSection,
        title: item.title || item.name || 'Untitled',
        tags: item.tags,
        thumbnail: resolveItemThumbnail(item),
        rawItem: item
      });
    }
  };

  if (effectiveUid) {
    for (const col of TAG_CONTENT_COLLECTIONS) {
      const items = await readMergedCollectionItems(effectiveUid, col.id);
      items.forEach((it) => considerItem(it, col));
    }
  }

  // Also merge any caller-provided fallback items (useful for shared items)
  fallbackItems.forEach((it) => {
    if (!it || !it.id || it.id === excludeItemId) return;
    if (!Array.isArray(it.tags)) return;
    const matches = it.tags.some(
      (t: string) => cleanTagName(String(t || '')).toLowerCase() === key
    );
    if (!matches) return;
    const inferredCol = TAG_CONTENT_COLLECTIONS[0];
    const mapKey = `fallback::${it.id}`;
    const alreadyExists = Array.from(resultsMap.values()).some((r) => r.id === it.id);
    if (!alreadyExists && !resultsMap.has(mapKey)) {
      resultsMap.set(mapKey, {
        id: it.id,
        colName: inferredCol.id,
        colLabel: it.category || 'Content',
        subTab: inferredCol.subTab,
        section: it.section,
        title: it.title || it.name || 'Untitled',
        tags: it.tags,
        thumbnail: resolveItemThumbnail(it),
        rawItem: it
      });
    }
  });

  return Array.from(resultsMap.values());
};
