import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  deleteField,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  CollaboratorItem,
  CollaboratorRole,
  CollaborationStatus,
  CollaborationInvite,
  DashboardSection,
  SubTab
} from '../types';
import { getLocalItems, saveLocalItem } from './firestoreHelper';

export const MAX_COLLABORATION_INVITES = 20;
export const MAX_COLLABORATIONS = MAX_COLLABORATION_INVITES;

const LOCAL_INVITES_KEY = 'dmm_collaboration_invites_v1';

export function normalizeEmail(email?: string | null): string {
  return (email || '').trim().toLowerCase();
}

export function isValidCollaboratorEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function buildInviteId(
  ownerUid: string,
  colName: string,
  itemId: string,
  collaboratorEmail: string
): string {
  const safeEmail = normalizeEmail(collaboratorEmail).replace(/[^a-z0-9]/g, '_');
  const safeOwner = (ownerUid || 'owner').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeCol = (colName || 'items').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeItem = (itemId || 'item').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${safeOwner}__${safeCol}__${safeItem}__${safeEmail}`;
}

export function getAllLocalCollaborationInvites(): CollaborationInvite[] {
  try {
    const raw = localStorage.getItem(LOCAL_INVITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAllLocalCollaborationInvites(invites: CollaborationInvite[]) {
  try {
    localStorage.setItem(LOCAL_INVITES_KEY, JSON.stringify(invites));
    window.dispatchEvent(new CustomEvent('collaborations_updated'));
  } catch (err) {
    console.warn('Failed to persist local collaboration invites:', err);
  }
}

export function getIncomingInvitesFromLocal(userEmail?: string | null): CollaborationInvite[] {
  const email = normalizeEmail(userEmail);
  if (!email) return [];
  return getAllLocalCollaborationInvites().filter(
    (inv) => normalizeEmail(inv.collaboratorEmail) === email
  );
}

export function getSentInvitesFromLocal(ownerUid?: string | null): CollaborationInvite[] {
  if (!ownerUid) return [];
  return getAllLocalCollaborationInvites().filter((inv) => inv.ownerUid === ownerUid);
}

export function getUserCollaborationRole(
  item: any,
  userEmail?: string | null,
  userUid?: string | null
): 'Owner' | CollaboratorRole | null {
  if (!item) return null;
  if (item._collabRole === 'Editor' || item._collabRole === 'Viewer') {
    return item._collabRole;
  }
  const ownerId = item.ownerUid || item.userId;
  if (!userUid || !ownerId || ownerId === userUid) {
    return 'Owner';
  }
  const targetEmail = normalizeEmail(userEmail);
  if (!targetEmail || !Array.isArray(item.collaborators)) return null;
  const match = item.collaborators.find(
    (c: CollaboratorItem) =>
      normalizeEmail(c.email) === targetEmail && c.status === 'Accepted'
  );
  return match ? match.role : null;
}

/**
 * Look up registered Firestore user UIDs matching invited collaborator emails
 */
async function findUsersByEmails(emails: string[]): Promise<Record<string, string>> {
  const emailToUid: Record<string, string> = {};
  const targets = new Set(emails.map(normalizeEmail).filter(Boolean));
  if (targets.size === 0) return emailToUid;

  try {
    const usersSnap = await getDocs(collection(db, 'users'));
    usersSnap.forEach((uDoc) => {
      const data = uDoc.data();
      const uEmail = normalizeEmail(data?.email);
      if (uEmail && targets.has(uEmail)) {
        emailToUid[uEmail] = uDoc.id;
      }
    });
  } catch (err) {
    console.warn('User email lookup notice:', err);
  }

  return emailToUid;
}

function buildCompactSnapshot(payload: any): any {
  if (!payload || typeof payload !== 'object') return {};
  const {
    id,
    title,
    document,
    description,
    videoUrl,
    coverPhoto,
    photo,
    pricing,
    tags,
    visibility,
    pageLocation,
    eventLocation,
    section,
    poll,
    quiz,
    otherPhoto,
    collaborators,
    ownerUid,
    ownerEmail,
    ownerName,
    createdAt
  } = payload;
  return {
    id,
    title,
    document,
    description,
    videoUrl,
    coverPhoto,
    photo,
    pricing,
    tags,
    visibility,
    pageLocation,
    eventLocation,
    section,
    poll,
    quiz,
    otherPhoto: Array.isArray(otherPhoto) ? otherPhoto.slice(0, 6) : undefined,
    collaborators,
    ownerUid,
    ownerEmail,
    ownerName,
    createdAt: createdAt && typeof createdAt === 'string' ? createdAt : new Date().toISOString()
  };
}

export async function syncItemCollaborations(params: {
  itemId: string;
  colName: string;
  subTab: SubTab;
  section: DashboardSection;
  itemTitle: string;
  coverPhoto?: string;
  ownerUid: string;
  ownerEmail: string;
  ownerName: string;
  collaborators: CollaboratorItem[];
  itemPayload?: any;
}) {
  const {
    itemId,
    colName,
    subTab,
    section,
    itemTitle,
    coverPhoto,
    ownerUid,
    ownerEmail,
    ownerName,
    collaborators,
    itemPayload
  } = params;

  const allCollaborators = collaborators || [];
  const activeEmails = new Set(allCollaborators.map((c) => normalizeEmail(c.email)));
  const snapshot = buildCompactSnapshot({
    ...itemPayload,
    id: itemId,
    title: itemTitle,
    coverPhoto,
    section,
    collaborators: allCollaborators,
    ownerUid,
    ownerEmail,
    ownerName
  });

  // 1. Update local collaboration invites store
  const existingInvites = getAllLocalCollaborationInvites();
  const remainingInvites = existingInvites.filter((inv) => {
    if (inv.itemId === itemId && inv.ownerUid === ownerUid && inv.colName === colName) {
      return activeEmails.has(normalizeEmail(inv.collaboratorEmail));
    }
    return true;
  });

  const newOrUpdatedInvites: CollaborationInvite[] = allCollaborators.map((collab) => {
    const email = normalizeEmail(collab.email);
    const id = buildInviteId(ownerUid, colName, itemId, email);
    const prev = existingInvites.find((inv) => inv.id === id);
    const resolvedStatus = collab.status || prev?.status || 'Pending';
    const resolvedRespondedAt =
      resolvedStatus === 'Pending' ? undefined : collab.respondedAt || prev?.respondedAt;
    const baseInvite: CollaborationInvite = {
      id,
      itemId,
      colName,
      subTab,
      section,
      itemTitle: itemTitle || 'Untitled Content',
      coverPhoto: coverPhoto || '',
      ownerUid,
      ownerEmail: normalizeEmail(ownerEmail),
      ownerName: ownerName || ownerEmail || 'Creator',
      collaboratorEmail: email,
      role: collab.role,
      status: resolvedStatus,
      invitedAt: collab.invitedAt || prev?.invitedAt || new Date().toISOString(),
      ...(resolvedRespondedAt ? { respondedAt: resolvedRespondedAt } : {}),
      itemSnapshot: snapshot
    };
    return baseInvite;
  });

  const mergedMap = new Map<string, CollaborationInvite>();
  remainingInvites.forEach((inv) => mergedMap.set(inv.id, inv));
  newOrUpdatedInvites.forEach((inv) => mergedMap.set(inv.id, inv));
  saveAllLocalCollaborationInvites(Array.from(mergedMap.values()));

  // 2. Sync to Firestore (owner's sentCollaborations + target users' collaborationInvites & notifications)
  try {
    const emailToUid = await findUsersByEmails(
      allCollaborators.map((c) => normalizeEmail(c.email))
    );

    // Delete removed sentCollaborations
    const removedForItem = existingInvites.filter(
      (inv) =>
        inv.itemId === itemId &&
        inv.ownerUid === ownerUid &&
        inv.colName === colName &&
        !activeEmails.has(normalizeEmail(inv.collaboratorEmail))
    );

    await Promise.all(
      removedForItem.map(async (rem) => {
        try {
          await deleteDoc(doc(db, 'users', ownerUid, 'sentCollaborations', rem.id));
        } catch {}
        try {
          const targetMap = await findUsersByEmails([rem.collaboratorEmail]);
          const targetUid = targetMap[normalizeEmail(rem.collaboratorEmail)];
          if (targetUid) {
            await deleteDoc(doc(db, 'users', targetUid, 'collaborationInvites', rem.id));
          }
        } catch {}
      })
    );

    await Promise.all(
      newOrUpdatedInvites.map(async (invite) => {
        try {
          await setDoc(
            doc(db, 'users', ownerUid, 'sentCollaborations', invite.id),
            { ...invite, updatedAt: serverTimestamp() },
            { merge: true }
          );
        } catch {}

        const targetUid = emailToUid[normalizeEmail(invite.collaboratorEmail)];
        if (targetUid) {
          try {
            await setDoc(
              doc(db, 'users', targetUid, 'collaborationInvites', invite.id),
              { ...invite, updatedAt: serverTimestamp() },
              { merge: true }
            );
            if (invite.status === 'Pending') {
              await setDoc(
                doc(db, 'users', targetUid, 'notifications', `collab_${invite.id}`),
                {
                  id: `collab_${invite.id}`,
                  title: `Collaboration Invite (${invite.role}): ${invite.itemTitle}`,
                  description: `${invite.ownerName} (${invite.ownerEmail}) invited ${invite.collaboratorEmail} as ${invite.role} on "${invite.itemTitle}".`,
                  type: 'system',
                  time: 'Just now',
                  unread: true,
                  inviteId: invite.id
                },
                { merge: true }
              );
            }
          } catch {}
        }
      })
    );
  } catch (err) {
    console.warn('Firestore collaboration sync notice:', err);
  }
}

function getInviteActivityTime(inv?: CollaborationInvite): number {
  if (!inv) return 0;
  const respondedMs = inv.respondedAt ? new Date(inv.respondedAt).getTime() : 0;
  const invitedMs = inv.invitedAt ? new Date(inv.invitedAt).getTime() : 0;
  return Math.max(
    Number.isFinite(respondedMs) ? respondedMs : 0,
    Number.isFinite(invitedMs) ? invitedMs : 0
  );
}

function pickFresherInvite(
  existing: CollaborationInvite | undefined,
  candidate: CollaborationInvite
): CollaborationInvite {
  if (!existing) return candidate;
  const existingTime = getInviteActivityTime(existing);
  const candidateTime = getInviteActivityTime(candidate);
  if (candidateTime > existingTime) return candidate;
  if (existingTime > candidateTime) return existing;
  if (candidate.status !== 'Pending' && existing.status === 'Pending') return candidate;
  if (existing.status !== 'Pending' && candidate.status === 'Pending') return existing;
  return candidate;
}

export async function loadCollaborationInvitesForUser(
  userUid?: string | null,
  userEmail?: string | null
): Promise<{ incoming: CollaborationInvite[]; sent: CollaborationInvite[] }> {
  const normalizedEmail = normalizeEmail(userEmail);
  const incomingMap = new Map<string, CollaborationInvite>();
  const sentMap = new Map<string, CollaborationInvite>();

  // 1. Seed from local cache
  getIncomingInvitesFromLocal(normalizedEmail).forEach((inv) =>
    incomingMap.set(inv.id, pickFresherInvite(incomingMap.get(inv.id), inv))
  );
  getSentInvitesFromLocal(userUid).forEach((inv) =>
    sentMap.set(inv.id, pickFresherInvite(sentMap.get(inv.id), inv))
  );

  if (userUid) {
    // 2. Fetch user's direct Firestore collaborationInvites
    try {
      const inSnap = await getDocs(collection(db, 'users', userUid, 'collaborationInvites'));
      inSnap.forEach((d) => {
        const data = d.data() as CollaborationInvite;
        if (!normalizedEmail || normalizeEmail(data.collaboratorEmail) === normalizedEmail) {
          const item = { ...data, id: d.id };
          incomingMap.set(d.id, pickFresherInvite(incomingMap.get(d.id), item));
        }
      });
    } catch {}

    // 3. Also scan other users' sentCollaborations matching userEmail (cross-account Firestore discovery)
    if (normalizedEmail) {
      try {
        const usersSnap = await getDocs(collection(db, 'users'));
        await Promise.all(
          usersSnap.docs
            .filter((u) => u.id !== userUid)
            .slice(0, 25)
            .map(async (uDoc) => {
              try {
                const sentSnap = await getDocs(
                  collection(db, 'users', uDoc.id, 'sentCollaborations')
                );
                sentSnap.forEach((sDoc) => {
                  const data = sDoc.data() as CollaborationInvite;
                  if (normalizeEmail(data.collaboratorEmail) === normalizedEmail) {
                    const item = { ...data, id: sDoc.id };
                    incomingMap.set(sDoc.id, pickFresherInvite(incomingMap.get(sDoc.id), item));
                  }
                });
              } catch {}
            })
        );
      } catch {}
    }

    // 4. Fetch user's sentCollaborations
    try {
      const outSnap = await getDocs(collection(db, 'users', userUid, 'sentCollaborations'));
      outSnap.forEach((d) => {
        const data = d.data() as CollaborationInvite;
        const item = { ...data, id: d.id };
        sentMap.set(d.id, pickFresherInvite(sentMap.get(d.id), item));
      });
    } catch {}
  }

  // Merge discovered invites into local cache so UI stays consistent
  const allExisting = getAllLocalCollaborationInvites();
  const combined = new Map<string, CollaborationInvite>();
  allExisting.forEach((inv) => combined.set(inv.id, inv));
  incomingMap.forEach((inv) => combined.set(inv.id, pickFresherInvite(combined.get(inv.id), inv)));
  sentMap.forEach((inv) => combined.set(inv.id, pickFresherInvite(combined.get(inv.id), inv)));

  const hasChanges =
    combined.size !== allExisting.length ||
    allExisting.some((prev) => {
      const next = combined.get(prev.id);
      return (
        !next ||
        next.status !== prev.status ||
        next.respondedAt !== prev.respondedAt ||
        next.invitedAt !== prev.invitedAt
      );
    });

  if (hasChanges) {
    try {
      localStorage.setItem(LOCAL_INVITES_KEY, JSON.stringify(Array.from(combined.values())));
    } catch {}
  }

  const incoming = Array.from(incomingMap.values()).sort(
    (a, b) => new Date(b.invitedAt || 0).getTime() - new Date(a.invitedAt || 0).getTime()
  );
  const sent = Array.from(sentMap.values()).sort(
    (a, b) => new Date(b.invitedAt || 0).getTime() - new Date(a.invitedAt || 0).getTime()
  );

  return { incoming, sent };
}

export async function respondToCollaborationInvite(params: {
  invite: CollaborationInvite;
  decision: CollaborationStatus;
  responderUid?: string | null;
  responderEmail?: string | null;
}): Promise<{ ok: boolean; error?: string; updatedInvite?: CollaborationInvite }> {
  const { invite, decision, responderUid, responderEmail } = params;
  const targetEmail = normalizeEmail(responderEmail || invite.collaboratorEmail);

  // Enforce 20 invites limit when accepting collaboration email invites
  if (decision === 'Accepted' && invite.status !== 'Accepted') {
    const { incoming } = await loadCollaborationInvitesForUser(responderUid, targetEmail);
    const acceptedCount = incoming.filter(
      (i) => i.status === 'Accepted' && i.id !== invite.id
    ).length;

    if (acceptedCount >= MAX_COLLABORATION_INVITES) {
      return {
        ok: false,
        error: `Invite limit reached: You can accept up to ${MAX_COLLABORATION_INVITES} invites. Leave an existing invite before accepting a new one.`
      };
    }
  }

  const nowIso = new Date().toISOString();
  const updatedInvite: CollaborationInvite =
    decision === 'Pending'
      ? (() => {
          const { respondedAt: _removed, ...rest } = invite;
          return {
            ...rest,
            status: 'Pending',
            invitedAt: nowIso
          };
        })()
      : {
          ...invite,
          status: decision,
          respondedAt: nowIso
        };

  // 1. Update local invites cache
  const allInvites = getAllLocalCollaborationInvites();
  const nextInvites = allInvites.some((i) => i.id === invite.id)
    ? allInvites.map((i) => (i.id === invite.id ? updatedInvite : i))
    : [updatedInvite, ...allInvites];
  saveAllLocalCollaborationInvites(nextInvites);

  // 2. Update Firestore invite docs (recipient + owner)
  const firestoreStatusPatch =
    decision === 'Pending'
      ? {
          status: 'Pending' as const,
          invitedAt: nowIso,
          respondedAt: deleteField(),
          updatedAt: serverTimestamp()
        }
      : {
          status: decision,
          respondedAt: nowIso,
          updatedAt: serverTimestamp()
        };

  if (responderUid) {
    try {
      await setDoc(
        doc(db, 'users', responderUid, 'collaborationInvites', invite.id),
        firestoreStatusPatch,
        { merge: true }
      );
    } catch {}
  }

  if (invite.ownerUid) {
    try {
      await setDoc(
        doc(db, 'users', invite.ownerUid, 'sentCollaborations', invite.id),
        firestoreStatusPatch,
        { merge: true }
      );
    } catch {}

    const mapCollaboratorStatus = (c: CollaboratorItem): CollaboratorItem => {
      if (normalizeEmail(c.email) !== normalizeEmail(invite.collaboratorEmail)) return c;
      if (decision === 'Pending') {
        const { respondedAt: _removed, ...rest } = c;
        return { ...rest, status: 'Pending', invitedAt: nowIso };
      }
      return { ...c, status: decision, respondedAt: nowIso };
    };

    // 3. Update collaborators array inside owner's content document
    try {
      const itemRef = doc(db, 'users', invite.ownerUid, invite.colName, invite.itemId);
      const itemSnap = await getDoc(itemRef);
      if (itemSnap.exists()) {
        const itemData = itemSnap.data();
        const currentCollabs: CollaboratorItem[] = Array.isArray(itemData?.collaborators)
          ? itemData.collaborators
          : [];
        const updatedCollabs = currentCollabs.map(mapCollaboratorStatus);
        await setDoc(
          itemRef,
          { collaborators: updatedCollabs, updatedAt: serverTimestamp() },
          { merge: true }
        );
      }
    } catch {}

    // Also update local cache of owner's item if present on same device
    try {
      const localOwnerItems = getLocalItems(invite.ownerUid, invite.colName);
      const localMatch = localOwnerItems.find((it) => it.id === invite.itemId);
      if (localMatch) {
        const updatedCollabs = (localMatch.collaborators || []).map(mapCollaboratorStatus);
        saveLocalItem(invite.ownerUid, invite.colName, {
          ...localMatch,
          collaborators: updatedCollabs
        });
      }
    } catch {}
  }

  return { ok: true, updatedInvite };
}

export async function fetchAcceptedSharedItems(params: {
  userUid: string;
  userEmail?: string | null;
  activeSection: DashboardSection;
  activeSubTab: SubTab;
  colName: string;
}): Promise<any[]> {
  const { userUid, userEmail, activeSection, activeSubTab, colName } = params;
  if (!userEmail) return [];

  const { incoming } = await loadCollaborationInvitesForUser(userUid, userEmail);
  const acceptedForTab = incoming.filter(
    (inv) =>
      inv.status === 'Accepted' &&
      inv.ownerUid !== userUid &&
      inv.colName === colName &&
      (activeSection === 'Archives'
        ? Boolean(inv.itemSnapshot?.isArchived)
        : inv.section === activeSection && !inv.itemSnapshot?.isArchived)
  );

  const items = await Promise.all(
    acceptedForTab.map(async (inv) => {
      let latest: any = null;
      try {
        const snap = await getDoc(doc(db, 'users', inv.ownerUid, inv.colName, inv.itemId));
        if (snap.exists()) {
          latest = { id: snap.id, ...snap.data() };
        }
      } catch {}

      if (!latest) {
        const localOwner = getLocalItems(inv.ownerUid, inv.colName);
        latest = localOwner.find((it) => it.id === inv.itemId) || null;
      }

      const resolved = latest || inv.itemSnapshot;
      if (!resolved) return null;

      // Verify collaborator is still listed on latest doc (unless using snapshot)
      if (latest && Array.isArray(latest.collaborators)) {
        const entry = latest.collaborators.find(
          (c: CollaboratorItem) =>
            normalizeEmail(c.email) === normalizeEmail(userEmail) && c.status === 'Accepted'
        );
        if (!entry) return null;
        return {
          ...resolved,
          id: inv.itemId,
          _collabRole: entry.role,
          _ownerUid: inv.ownerUid,
          _ownerEmail: inv.ownerEmail,
          _ownerName: inv.ownerName,
          _inviteId: inv.id,
          _subTab: activeSubTab
        };
      }

      return {
        ...resolved,
        id: inv.itemId,
        _collabRole: inv.role,
        _ownerUid: inv.ownerUid,
        _ownerEmail: inv.ownerEmail,
        _ownerName: inv.ownerName,
        _inviteId: inv.id,
        _subTab: activeSubTab
      };
    })
  );

  return items.filter(Boolean);
}

export async function cancelSentCollaborationInvite(
  invite: CollaborationInvite,
  ownerUid: string
): Promise<void> {
  // 1. Remove from local invites store
  const nextInvites = getAllLocalCollaborationInvites().filter((i) => i.id !== invite.id);
  saveAllLocalCollaborationInvites(nextInvites);

  // 2. Remove from Firestore sentCollaborations & recipient collaborationInvites
  try {
    await deleteDoc(doc(db, 'users', ownerUid, 'sentCollaborations', invite.id));
  } catch {}

  try {
    const emailToUid = await findUsersByEmails([invite.collaboratorEmail]);
    const targetUid = emailToUid[normalizeEmail(invite.collaboratorEmail)];
    if (targetUid) {
      await deleteDoc(doc(db, 'users', targetUid, 'collaborationInvites', invite.id));
    }
  } catch {}

  // 3. Remove collaborator from the content item document & local item cache
  try {
    const itemRef = doc(db, 'users', ownerUid, invite.colName, invite.itemId);
    const snap = await getDoc(itemRef);
    if (snap.exists()) {
      const data = snap.data();
      const updated = (Array.isArray(data?.collaborators) ? data.collaborators : []).filter(
        (c: CollaboratorItem) =>
          normalizeEmail(c.email) !== normalizeEmail(invite.collaboratorEmail)
      );
      await setDoc(itemRef, { collaborators: updated, updatedAt: serverTimestamp() }, { merge: true });
    }
  } catch {}

  try {
    const localOwnerItems = getLocalItems(ownerUid, invite.colName);
    const localMatch = localOwnerItems.find((it) => it.id === invite.itemId);
    if (localMatch && Array.isArray(localMatch.collaborators)) {
      const updated = localMatch.collaborators.filter(
        (c: CollaboratorItem) =>
          normalizeEmail(c.email) !== normalizeEmail(invite.collaboratorEmail)
      );
      saveLocalItem(ownerUid, invite.colName, { ...localMatch, collaborators: updated });
    }
  } catch {}
}

export async function dismissIncomingCollaborationInvite(
  invite: CollaborationInvite,
  userUid?: string | null
): Promise<void> {
  const nextInvites = getAllLocalCollaborationInvites().filter((i) => i.id !== invite.id);
  saveAllLocalCollaborationInvites(nextInvites);

  if (userUid) {
    try {
      await deleteDoc(doc(db, 'users', userUid, 'collaborationInvites', invite.id));
    } catch {}
  }
}
