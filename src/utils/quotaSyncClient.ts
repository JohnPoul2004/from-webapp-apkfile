import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import type { QuotaTierName } from '../types';
import {
  CachedAuthoritativeQuotaState,
  QUOTA_TIERS,
  QUOTA_BASELINE_KEY,
  QUOTA_BASELINE_SIZES_KEY,
  QUOTA_CYCLE_START_KEY,
  QUOTA_LAST_RESET_CYCLE_KEY,
  QUOTA_RESET_STORAGE_KEY,
  LAST_QUOTA_RESET_KEY,
  applyAuthoritativeQuotaState,
  getCycleAiImagesUsed,
  getCycleAiPromptsUsed,
  getUserTimeZone
} from '../data/quotaTiers';
import {
  QuotaHistoryEntry,
  readLocalQuotaHistory,
  recordQuotaHistoryEntry
} from './quotaHistoryHelper';

export interface BackendQuotaStatusResponse extends CachedAuthoritativeQuotaState {
  history?: QuotaHistoryEntry[];
}

const lastMirroredDigestByUid = new Map<string, string>();

async function getBearerToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken();
  } catch {
    return null;
  }
}

export async function mirrorQuotaStateToFirestore(
  state: BackendQuotaStatusResponse
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !state.uid || user.uid !== state.uid) return;

  const tierCfg = QUOTA_TIERS[state.planTier] || QUOTA_TIERS.Free;
  const payload = {
    activeQuotaTier: state.planTier,
    quotaCycleId: state.cycleId,
    quotaCycleStartAt: state.cycleStartAt,
    quotaLastResetAt: state.lastResetAt,
    quotaLastResetCycleId: state.lastResetCycleId || null,
    quotaNextResetAt: state.nextResetAt,
    quotaUsed: state.usedQuota,
    quotaLimit: state.totalLimit,
    quotaRemaining: state.remainingQuota,
    quotaUsagePercent: state.usagePercent,
    quotaStatus: state.quotaStatus,
    quotaTimeZone: state.timeZone,
    quotaResetSchedule: state.resetScheduleLabel,
    quotaResetStatus: state.resetStatus,
    quotaRetryCount: state.retryCount,
    quotaLastError: state.lastError || null,
    quotaStorageUsedBytes: state.storageBytesUsed,
    quotaStorageLimitBytes: state.storageLimitBytes,
    quotaStoragePercent: state.storagePercent,
    quotaBaselineCounts: state.baselineCounts,
    quotaBaselineSizes: state.baselineSizes,
    quotaCategoryUsage: state.categoryBreakdown || {},
    quotaLimits: {
      totalItemsLimit: state.totalLimit,
      totalStorageBytes: state.storageLimitBytes,
      aiPromptsLimit: state.aiPromptsLimit,
      aiImagesLimit: state.aiImagesLimit,
      categories: tierCfg.limits
    },
    quotaAiPromptsUsed: state.aiPromptsUsed,
    quotaAiPromptsLimit: state.aiPromptsLimit,
    quotaAiPromptsUnlimited: state.aiPromptsUnlimited,
    quotaAiImagesUsed: state.aiImagesUsed,
    quotaAiImagesLimit: state.aiImagesLimit,
    quotaAiImagesUnlimited: state.aiImagesUnlimited,
    quotaUpdatedAt: state.updatedAt
  };

  const digest = JSON.stringify({
    activeQuotaTier: payload.activeQuotaTier,
    quotaCycleId: payload.quotaCycleId,
    quotaLastResetAt: payload.quotaLastResetAt,
    quotaNextResetAt: payload.quotaNextResetAt,
    quotaUsed: payload.quotaUsed,
    quotaRemaining: payload.quotaRemaining,
    quotaResetStatus: payload.quotaResetStatus,
    quotaAiPromptsUsed: payload.quotaAiPromptsUsed,
    quotaAiImagesUsed: payload.quotaAiImagesUsed,
    quotaCategoryUsage: payload.quotaCategoryUsage
  });

  if (lastMirroredDigestByUid.get(state.uid) !== digest) {
    try {
      const userRef = doc(db, 'users', state.uid);
      await setDoc(userRef, payload, { merge: true });
      lastMirroredDigestByUid.set(state.uid, digest);
    } catch (err) {
      console.warn('[QuotaSync] Firestore user mirror skipped:', err);
    }
  }

  // Sync authoritative reset logs from backend into Firestore & local quota history
  if (Array.isArray(state.history) && state.history.length > 0) {
    const existingLocal = readLocalQuotaHistory(state.uid);
    const existingIds = new Set(existingLocal.map((e) => e.id));
    for (const item of state.history) {
      if (!existingIds.has(item.id)) {
        await recordQuotaHistoryEntry(state.uid, {
          id: item.id,
          timestamp: item.timestamp,
          category: item.category,
          previousUsage: item.previousUsage,
          currentUsage: item.currentUsage,
          resetType: item.resetType,
          isReset: item.isReset
        });
      }
    }
  }
}

function readLegacySyncHints(): {
  legacyBaselineCounts?: Record<string, number>;
  legacyBaselineSizes?: Record<string, number>;
  legacyNextResetAt?: string | null;
  legacyLastResetAt?: string | null;
  legacyCycleStartAt?: string | null;
  legacyLastResetCycleId?: string | null;
  legacyAiPromptsUsed?: number;
  legacyAiImagesUsed?: number;
} {
  try {
    const rawNext = localStorage.getItem(QUOTA_RESET_STORAGE_KEY);
    const parsedNextMs = rawNext ? parseInt(rawNext, 10) : NaN;
    const legacyNextResetAt =
      !isNaN(parsedNextMs) && parsedNextMs > 0
        ? new Date(parsedNextMs).toISOString()
        : null;

    const legacyLastResetAt = localStorage.getItem(LAST_QUOTA_RESET_KEY) || null;
    const legacyCycleStartAt = localStorage.getItem(QUOTA_CYCLE_START_KEY) || null;
    const legacyLastResetCycleId = localStorage.getItem(QUOTA_LAST_RESET_CYCLE_KEY) || null;

    let legacyBaselineCounts: Record<string, number> | undefined;
    const baseCountsStr = localStorage.getItem(QUOTA_BASELINE_KEY);
    if (baseCountsStr) {
      legacyBaselineCounts = JSON.parse(baseCountsStr);
    }

    let legacyBaselineSizes: Record<string, number> | undefined;
    const baseSizesStr = localStorage.getItem(QUOTA_BASELINE_SIZES_KEY);
    if (baseSizesStr) {
      legacyBaselineSizes = JSON.parse(baseSizesStr);
    }

    return {
      legacyBaselineCounts,
      legacyBaselineSizes,
      legacyNextResetAt,
      legacyLastResetAt,
      legacyCycleStartAt,
      legacyLastResetCycleId,
      legacyAiPromptsUsed: getCycleAiPromptsUsed(),
      legacyAiImagesUsed: getCycleAiImagesUsed()
    };
  } catch {
    return {};
  }
}

export async function fetchAuthoritativeQuotaStatus(): Promise<BackendQuotaStatusResponse | null> {
  const token = await getBearerToken();
  if (!token) return null;

  const tz = encodeURIComponent(getUserTimeZone());
  const res = await fetch(`/api/quota/status?tz=${tz}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error || `Failed to load quota status (${res.status})`);
  }
  const status: BackendQuotaStatusResponse = await res.json();
  applyAuthoritativeQuotaState(status);
  void mirrorQuotaStateToFirestore(status);
  return status;
}

export async function retryQuotaResetWithBackend(): Promise<{
  didReset: boolean;
  status: BackendQuotaStatusResponse | null;
}> {
  const token = await getBearerToken();
  if (!token) {
    return { didReset: false, status: null };
  }

  const res = await fetch('/api/quota/retry-reset', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    }
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (body?.status) {
      applyAuthoritativeQuotaState(body.status);
      void mirrorQuotaStateToFirestore(body.status);
    }
    throw new Error(body?.error || `Failed to retry monthly reset (${res.status})`);
  }
  if (body?.status) {
    applyAuthoritativeQuotaState(body.status, { isResetEvent: Boolean(body.didReset) });
    void mirrorQuotaStateToFirestore(body.status);
  }
  return { didReset: Boolean(body?.didReset), status: body?.status || null };
}

export async function syncQuotaWithBackend(params: {
  uid: string;
  email?: string | null;
  planTier?: QuotaTierName;
  snapshotsReady: boolean;
  rawCounts: Record<string, number>;
  rawSizes: Record<string, number>;
}): Promise<BackendQuotaStatusResponse | null> {
  if (!params.snapshotsReady) return null;
  const token = await getBearerToken();
  if (!token) return null;

  const hints = readLegacySyncHints();
  const res = await fetch('/api/quota/sync', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      email: params.email || undefined,
      planTier: params.planTier,
      timeZone: getUserTimeZone(),
      snapshotsReady: true,
      rawCounts: params.rawCounts,
      rawSizes: params.rawSizes,
      ...hints
    })
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error || `Failed to sync quota (${res.status})`);
  }

  const status: BackendQuotaStatusResponse = await res.json();
  applyAuthoritativeQuotaState(status);
  void mirrorQuotaStateToFirestore(status);
  return status;
}

export async function updatePlanWithBackend(
  planTier: QuotaTierName
): Promise<BackendQuotaStatusResponse | null> {
  const token = await getBearerToken();
  if (!token) return null;

  const res = await fetch('/api/quota/plan', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      planTier,
      timeZone: getUserTimeZone()
    })
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error || `Failed to update quota plan (${res.status})`);
  }

  const status: BackendQuotaStatusResponse = await res.json();
  applyAuthoritativeQuotaState(status);
  void mirrorQuotaStateToFirestore(status);
  return status;
}

export async function consumeAiQuotaWithBackend(
  kind: 'gemini' | 'gemini-images',
  amount = 1
): Promise<{ allowed: boolean; status: BackendQuotaStatusResponse | null; error?: string }> {
  const token = await getBearerToken();
  if (!token) {
    return { allowed: true, status: null };
  }

  const res = await fetch('/api/quota/consume-ai', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ kind, amount })
  });

  const body = await res.json().catch(() => ({}));
  if (res.status === 429) {
    if (body?.status) {
      applyAuthoritativeQuotaState(body.status);
    }
    return {
      allowed: false,
      status: body?.status || null,
      error: body?.error || 'Monthly AI quota limit reached.'
    };
  }
  if (!res.ok) {
    throw new Error(body?.error || `Failed to record AI usage (${res.status})`);
  }

  const status = body as BackendQuotaStatusResponse;
  applyAuthoritativeQuotaState(status);
  void mirrorQuotaStateToFirestore(status);
  return { allowed: true, status };
}

/**
 * Opens an authenticated SSE stream (via fetch + Bearer token, keeping token out of URLs)
 * to receive instant notifications when the server scheduler executes an automatic monthly reset.
 */
export function subscribeToQuotaEvents(
  onStatus: (status: BackendQuotaStatusResponse, eventType: 'quota_reset' | 'quota_updated') => void
): () => void {
  let stopped = false;
  let controller: AbortController | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let reconnectAttempt = 0;

  const connect = async () => {
    if (stopped) return;
    const token = await getBearerToken();
    if (!token || stopped) {
      if (!stopped) {
        retryTimer = setTimeout(connect, 5000);
      }
      return;
    }

    controller = new AbortController();
    try {
      const response = await fetch('/api/quota/events', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'text/event-stream'
        },
        signal: controller.signal
      });

      if (!response.ok || !response.body) {
        throw new Error(`SSE HTTP ${response.status}`);
      }

      reconnectAttempt = 0;
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!stopped) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split('\n\n');
        buffer = blocks.pop() || '';

        for (const block of blocks) {
          const lines = block.split('\n');
          let evtName: 'quota_reset' | 'quota_updated' = 'quota_updated';
          const dataLines: string[] = [];

          for (const line of lines) {
            if (!line || line.startsWith(':')) continue;
            if (line.startsWith('event:')) {
              const rawName = line.slice(6).trim();
              if (rawName === 'quota_reset' || rawName === 'quota_updated') {
                evtName = rawName;
              }
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trim());
            }
          }

          if (dataLines.length > 0) {
            try {
              const parsed = JSON.parse(dataLines.join('\n')) as BackendQuotaStatusResponse;
              applyAuthoritativeQuotaState(parsed, {
                isResetEvent: evtName === 'quota_reset'
              });
              void mirrorQuotaStateToFirestore(parsed);
              onStatus(parsed, evtName);
            } catch (parseErr) {
              console.warn('[Quota SSE] Failed to parse event data:', parseErr);
            }
          }
        }
      }
    } catch (err: any) {
      if (stopped || err?.name === 'AbortError') return;
    }

    if (!stopped) {
      reconnectAttempt = Math.min(reconnectAttempt + 1, 5);
      const delayMs = Math.min(30_000, 2000 * Math.pow(2, reconnectAttempt - 1));
      retryTimer = setTimeout(connect, delayMs);
    }
  };

  void connect();

  return () => {
    stopped = true;
    if (retryTimer) clearTimeout(retryTimer);
    if (controller) controller.abort();
  };
}
