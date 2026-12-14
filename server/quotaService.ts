import path from 'path';
import fs from 'fs';
import { DatabaseSync } from 'node:sqlite';
import type { QuotaTierName } from '../src/types.ts';
import {
  MONTHLY_RESET_ANCHOR,
  QUOTA_BILLING_TIMEZONE,
  QUOTA_RESET_DAY,
  QUOTA_RESET_HOUR,
  QUOTA_RESET_MINUTE,
  QUOTA_RESET_SCHEDULE_LABEL,
  QUOTA_RESET_SECOND,
  evaluateBillingCycleRollover,
  getMonthlyManilaCycleWindow,
  isAlignedToMonthlyManilaSchedule,
  normalizeQuotaTierName,
  sanitizeRawQuotaMap,
  sanitizeTimeZone,
  subtractOneBillingMonth,
  subtractQuotaBaseline,
  sumQuotaMap
} from '../src/utils/quotaBillingCycle.ts';
import type { BillingAnchor, RawQuotaMap } from '../src/utils/quotaBillingCycle.ts';
import {
  getGeminiImageLimitForTier,
  getGeminiPromptLimitForTier,
  getTierCategoryLimits,
  getTierStorageLimitBytes,
  getTierTotalItemsLimit
} from '../src/utils/quotaPlanLimits.ts';

export interface QuotaHistoryRecord {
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

export interface QuotaCategoryBreakdownItem {
  id: string;
  label: string;
  used: number;
  limit: number;
  remaining: number;
  isUnlimited: boolean;
  storageBytes: number;
}

export interface AuthoritativeQuotaStatus {
  uid: string;
  planTier: QuotaTierName;
  totalLimit: number;
  usedQuota: number;
  remainingQuota: number;
  usagePercent: number;
  quotaStatus: 'Available' | 'Almost Reached' | 'Limit Reached' | 'Exceeded';
  storageBytesUsed: number;
  storageLimitBytes: number;
  storagePercent: number;
  rawCounts: RawQuotaMap;
  baselineCounts: RawQuotaMap;
  effectiveCounts: RawQuotaMap & { products: number };
  rawSizes: RawQuotaMap;
  baselineSizes: RawQuotaMap;
  effectiveSizes: RawQuotaMap & { products: number };
  categoryBreakdown: Record<string, QuotaCategoryBreakdownItem>;
  aiPromptsUsed: number;
  aiPromptsLimit: number;
  aiPromptsUnlimited: boolean;
  aiImagesUsed: number;
  aiImagesLimit: number;
  aiImagesUnlimited: boolean;
  cycleId: string;
  cycleStartAt: string;
  lastResetAt: string | null;
  lastResetCycleId: string | null;
  nextResetAt: string;
  timeZone: string;
  anchorDay: number;
  resetScheduleLabel: string;
  resetStatus: 'idle' | 'pending_retry' | 'error';
  retryCount: number;
  lastError: string | null;
  history: QuotaHistoryRecord[];
  updatedAt: string;
}

export interface QuotaSyncPayload {
  email?: string;
  planTier?: QuotaTierName | string;
  timeZone?: string;
  snapshotsReady?: boolean;
  rawCounts?: Partial<Record<string, unknown>>;
  rawSizes?: Partial<Record<string, unknown>>;
  legacyBaselineCounts?: Partial<Record<string, unknown>>;
  legacyBaselineSizes?: Partial<Record<string, unknown>>;
  legacyNextResetAt?: string | null;
  legacyLastResetAt?: string | null;
  legacyCycleStartAt?: string | null;
  legacyLastResetCycleId?: string | null;
  legacyAiPromptsUsed?: number;
  legacyAiImagesUsed?: number;
}

interface QuotaAccountRow {
  uid: string;
  email: string | null;
  plan_tier: string;
  time_zone: string;
  anchor_day: number;
  anchor_hour: number;
  anchor_minute: number;
  anchor_second: number;
  current_cycle_id: string;
  cycle_start_at: string;
  next_reset_at: string;
  last_reset_at: string | null;
  last_reset_cycle_id: string | null;
  raw_counts_json: string;
  baseline_counts_json: string;
  raw_sizes_json: string;
  baseline_sizes_json: string;
  ai_prompts_used: number;
  ai_images_used: number;
  reset_status: string;
  retry_count: number;
  next_retry_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

type QuotaEventListener = (event: {
  type: 'quota_reset' | 'quota_updated';
  status: AuthoritativeQuotaStatus;
}) => void;

const EMPTY_QUOTA_MAP: RawQuotaMap = {
  videos: 0,
  shorts: 0,
  news: 0,
  photos: 0,
  polls: 0,
  quiz: 0,
  pages: 0,
  events: 0,
  shopping: 0
};

function safeParseMap(json: string | null | undefined): RawQuotaMap {
  if (!json) return { ...EMPTY_QUOTA_MAP };
  try {
    return sanitizeRawQuotaMap(JSON.parse(json));
  } catch {
    return { ...EMPTY_QUOTA_MAP };
  }
}

function computeStatusLabel(
  used: number,
  limit: number
): 'Available' | 'Almost Reached' | 'Limit Reached' | 'Exceeded' {
  if (used > limit) return 'Exceeded';
  if (limit > 0 && used === limit) return 'Limit Reached';
  const pct = limit > 0 ? Math.round((used / limit) * 100) : 0;
  if (pct >= 75) return 'Almost Reached';
  return 'Available';
}

export class QuotaService {
  private db: DatabaseSync;
  private listeners = new Map<string, Set<QuotaEventListener>>();
  private schedulerTimer: NodeJS.Timeout | null = null;
  private testInjectedFailureUids = new Set<string>();

  constructor(dbPath?: string) {
    const resolvedPath =
      dbPath || path.join(process.cwd(), 'data', 'quota.db');
    if (resolvedPath !== ':memory:') {
      const dir = path.dirname(resolvedPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
    this.db = new DatabaseSync(resolvedPath);
    if (resolvedPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
    }
    this.db.exec('PRAGMA busy_timeout = 5000;');
    this.initSchema();
  }

  private initSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS quota_accounts (
        uid TEXT PRIMARY KEY,
        email TEXT,
        plan_tier TEXT NOT NULL DEFAULT 'Free',
        time_zone TEXT NOT NULL DEFAULT 'UTC',
        anchor_day INTEGER NOT NULL,
        anchor_hour INTEGER NOT NULL,
        anchor_minute INTEGER NOT NULL,
        anchor_second INTEGER NOT NULL,
        current_cycle_id TEXT NOT NULL,
        cycle_start_at TEXT NOT NULL,
        next_reset_at TEXT NOT NULL,
        last_reset_at TEXT,
        last_reset_cycle_id TEXT,
        raw_counts_json TEXT NOT NULL,
        baseline_counts_json TEXT NOT NULL,
        raw_sizes_json TEXT NOT NULL,
        baseline_sizes_json TEXT NOT NULL,
        ai_prompts_used INTEGER NOT NULL DEFAULT 0,
        ai_images_used INTEGER NOT NULL DEFAULT 0,
        reset_status TEXT NOT NULL DEFAULT 'idle',
        retry_count INTEGER NOT NULL DEFAULT 0,
        next_retry_at TEXT,
        last_error TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_quota_accounts_next_reset
        ON quota_accounts (next_reset_at, reset_status);

      CREATE TABLE IF NOT EXISTS quota_reset_logs (
        id TEXT PRIMARY KEY,
        uid TEXT NOT NULL,
        cycle_id TEXT NOT NULL,
        reset_type TEXT NOT NULL,
        category TEXT NOT NULL,
        previous_usage INTEGER NOT NULL,
        current_usage INTEGER NOT NULL,
        plan_tier TEXT NOT NULL,
        executed_at TEXT NOT NULL,
        UNIQUE(uid, cycle_id, reset_type)
      );

      CREATE INDEX IF NOT EXISTS idx_quota_reset_logs_uid_time
        ON quota_reset_logs (uid, executed_at DESC);
    `);
  }

  public close() {
    this.stopScheduler();
    this.db.close();
  }

  public subscribe(uid: string, listener: QuotaEventListener): () => void {
    let set = this.listeners.get(uid);
    if (!set) {
      set = new Set();
      this.listeners.set(uid, set);
    }
    set.add(listener);
    return () => {
      const currentSet = this.listeners.get(uid);
      if (!currentSet) return;
      currentSet.delete(listener);
      if (currentSet.size === 0) {
        this.listeners.delete(uid);
      }
    };
  }

  private emit(
    uid: string,
    type: 'quota_reset' | 'quota_updated',
    status: AuthoritativeQuotaStatus
  ) {
    const set = this.listeners.get(uid);
    if (!set) return;
    set.forEach((listener) => {
      try {
        listener({ type, status });
      } catch (err) {
        console.error('[QuotaService] SSE listener error:', err);
      }
    });
  }

  /**
   * Used exclusively in automated tests to simulate a transient reset failure
   * and verify retry + exponential backoff recovery.
   */
  public injectNextResetFailureForTest(uid: string) {
    this.testInjectedFailureUids.add(uid);
  }

  private getRow(uid: string): QuotaAccountRow | undefined {
    return this.db
      .prepare('SELECT * FROM quota_accounts WHERE uid = ?')
      .get(uid) as QuotaAccountRow | undefined;
  }

  private getHistoryForUid(uid: string): QuotaHistoryRecord[] {
    const rows = this.db
      .prepare(
        `SELECT id, cycle_id, reset_type, category, previous_usage, current_usage, executed_at
         FROM quota_reset_logs
         WHERE uid = ?
         ORDER BY executed_at DESC
         LIMIT 100`
      )
      .all(uid) as Array<{
      id: string;
      cycle_id: string;
      reset_type: string;
      category: string;
      previous_usage: number;
      current_usage: number;
      executed_at: string;
    }>;

    return rows.map((r) => {
      const change = r.current_usage - r.previous_usage;
      const isReset = r.reset_type === 'Auto Monthly Reset' || r.reset_type === 'Manual Reset';
      return {
        id: r.id,
        timestamp: r.executed_at,
        category: r.category,
        previousUsage: r.previous_usage,
        currentUsage: r.current_usage,
        change,
        changeLabel: isReset
          ? change === 0
            ? 'Reset (0)'
            : `Reset (${change})`
          : change > 0
          ? `+${change}`
          : `${change}`,
        resetType:
          r.reset_type === 'Manual Reset'
            ? 'Manual Reset'
            : r.reset_type === 'Auto Monthly Reset'
            ? 'Auto Monthly Reset'
            : 'Usage Update',
        isReset
      };
    });
  }

  private rowToStatus(row: QuotaAccountRow): AuthoritativeQuotaStatus {
    const planTier = normalizeQuotaTierName(row.plan_tier);
    const totalLimit = getTierTotalItemsLimit(planTier);
    const storageLimitBytes = getTierStorageLimitBytes(planTier);
    const categoryLimits = getTierCategoryLimits(planTier);
    const promptLimits = getGeminiPromptLimitForTier(planTier);
    const imageLimits = getGeminiImageLimitForTier(planTier);

    const rawCounts = safeParseMap(row.raw_counts_json);
    const baselineCounts = safeParseMap(row.baseline_counts_json);
    const effectiveCounts = subtractQuotaBaseline(rawCounts, baselineCounts);

    const rawSizes = safeParseMap(row.raw_sizes_json);
    const baselineSizes = safeParseMap(row.baseline_sizes_json);
    const effectiveSizes = subtractQuotaBaseline(rawSizes, baselineSizes);

    const usedQuota = sumQuotaMap(effectiveCounts);
    const remainingQuota = Math.max(0, totalLimit - usedQuota);
    const usagePercent =
      totalLimit > 0 ? Math.min(100, Math.round((usedQuota / totalLimit) * 100)) : 0;

    const storageBytesUsed = sumQuotaMap(effectiveSizes);
    const storagePercent =
      storageLimitBytes > 0
        ? Math.min(100, Math.round((storageBytesUsed / storageLimitBytes) * 100))
        : 0;

    const aiPromptsUsed = Math.max(0, row.ai_prompts_used || 0);
    const aiImagesUsed = Math.max(0, row.ai_images_used || 0);

    const categoryDefs: Array<{
      id: keyof RawQuotaMap;
      label: string;
      limit: number;
    }> = [
      { id: 'videos', label: 'Videos', limit: categoryLimits.videos },
      { id: 'shorts', label: 'Shorts', limit: categoryLimits.shorts ?? categoryLimits.videos },
      { id: 'news', label: 'Showbiz News', limit: categoryLimits.news },
      { id: 'photos', label: 'Photos & Albums', limit: categoryLimits.photos },
      { id: 'polls', label: 'Polls & Surveys', limit: categoryLimits.polls },
      { id: 'quiz', label: 'Interactive Quizzes', limit: categoryLimits.quiz },
      { id: 'pages', label: 'Pages & Hubs', limit: categoryLimits.pages ?? 10 },
      { id: 'events', label: 'Events & Coverage', limit: categoryLimits.events ?? 10 },
      { id: 'shopping', label: 'Shopping & Merch', limit: categoryLimits.shopping ?? categoryLimits.products ?? 10 }
    ];

    const categoryBreakdown: Record<string, QuotaCategoryBreakdownItem> = {};
    for (const def of categoryDefs) {
      const catUsed = effectiveCounts[def.id] || 0;
      categoryBreakdown[def.id] = {
        id: def.id,
        label: def.label,
        used: catUsed,
        limit: def.limit,
        remaining: Math.max(0, def.limit - catUsed),
        isUnlimited: false,
        storageBytes: effectiveSizes[def.id] || 0
      };
    }

    categoryBreakdown.gemini = {
      id: 'gemini',
      label: 'Gemini AI Prompts',
      used: aiPromptsUsed,
      limit: promptLimits.limit,
      remaining: promptLimits.isUnlimited
        ? Number.MAX_SAFE_INTEGER
        : Math.max(0, promptLimits.limit - aiPromptsUsed),
      isUnlimited: promptLimits.isUnlimited,
      storageBytes: 0
    };

    categoryBreakdown['gemini-images'] = {
      id: 'gemini-images',
      label: 'Image Tokens',
      used: aiImagesUsed,
      limit: imageLimits.limit,
      remaining: imageLimits.isUnlimited
        ? Number.MAX_SAFE_INTEGER
        : Math.max(0, imageLimits.limit - aiImagesUsed),
      isUnlimited: imageLimits.isUnlimited,
      storageBytes: 0
    };

    return {
      uid: row.uid,
      planTier,
      totalLimit,
      usedQuota,
      remainingQuota,
      usagePercent,
      quotaStatus: computeStatusLabel(usedQuota, totalLimit),
      storageBytesUsed,
      storageLimitBytes,
      storagePercent,
      rawCounts,
      baselineCounts,
      effectiveCounts,
      rawSizes,
      baselineSizes,
      effectiveSizes,
      categoryBreakdown,
      aiPromptsUsed,
      aiPromptsLimit: promptLimits.limit,
      aiPromptsUnlimited: promptLimits.isUnlimited,
      aiImagesUsed,
      aiImagesLimit: imageLimits.limit,
      aiImagesUnlimited: imageLimits.isUnlimited,
      cycleId: row.current_cycle_id,
      cycleStartAt: row.cycle_start_at,
      lastResetAt: row.last_reset_at || null,
      lastResetCycleId: row.last_reset_cycle_id || null,
      nextResetAt: row.next_reset_at,
      timeZone: QUOTA_BILLING_TIMEZONE,
      anchorDay: QUOTA_RESET_DAY,
      resetScheduleLabel: QUOTA_RESET_SCHEDULE_LABEL,
      resetStatus:
        row.reset_status === 'pending_retry'
          ? 'pending_retry'
          : row.reset_status === 'error'
          ? 'error'
          : 'idle',
      retryCount: row.retry_count || 0,
      lastError: row.last_error || null,
      history: this.getHistoryForUid(row.uid),
      updatedAt: row.updated_at
    };
  }

  private alignRowToManilaSchedule(
    row: QuotaAccountRow,
    nowDate: Date = new Date()
  ): QuotaAccountRow {
    const parsedNext = new Date(row.next_reset_at);
    const alreadyAligned =
      sanitizeTimeZone(row.time_zone) === QUOTA_BILLING_TIMEZONE &&
      row.anchor_day === QUOTA_RESET_DAY &&
      row.anchor_hour === QUOTA_RESET_HOUR &&
      row.anchor_minute === QUOTA_RESET_MINUTE &&
      row.anchor_second === QUOTA_RESET_SECOND &&
      isAlignedToMonthlyManilaSchedule(parsedNext);

    if (alreadyAligned) return row;

    const currentWindow = getMonthlyManilaCycleWindow(nowDate);
    const cycleStartMs = new Date(row.cycle_start_at).getTime();
    const lastResetMs = row.last_reset_at ? new Date(row.last_reset_at).getTime() : NaN;
    const windowStartMs = currentWindow.cycleStartAt.getTime();

    const alreadyInCurrentCycle =
      (!isNaN(lastResetMs) && lastResetMs >= windowStartMs) ||
      row.last_reset_cycle_id === currentWindow.cycleId ||
      (!isNaN(cycleStartMs) && cycleStartMs >= windowStartMs);

    const nextCycleId = alreadyInCurrentCycle ? currentWindow.cycleId : row.current_cycle_id;
    const nextCycleStartAt = alreadyInCurrentCycle
      ? currentWindow.cycleStartAt.toISOString()
      : row.cycle_start_at;
    const nextResetAtIso = alreadyInCurrentCycle
      ? currentWindow.nextResetAt.toISOString()
      : currentWindow.cycleStartAt.toISOString();

    this.db
      .prepare(
        `UPDATE quota_accounts
         SET time_zone = ?,
             anchor_day = ?,
             anchor_hour = ?,
             anchor_minute = ?,
             anchor_second = ?,
             current_cycle_id = ?,
             cycle_start_at = ?,
             next_reset_at = ?,
             updated_at = ?
         WHERE uid = ?`
      )
      .run(
        QUOTA_BILLING_TIMEZONE,
        QUOTA_RESET_DAY,
        QUOTA_RESET_HOUR,
        QUOTA_RESET_MINUTE,
        QUOTA_RESET_SECOND,
        nextCycleId,
        nextCycleStartAt,
        nextResetAtIso,
        nowDate.toISOString(),
        row.uid
      );

    return this.getRow(row.uid)!;
  }

  private ensureAccountExists(
    uid: string,
    payload: QuotaSyncPayload = {},
    nowDate: Date = new Date()
  ): QuotaAccountRow {
    const existing = this.getRow(uid);
    if (existing) {
      return this.alignRowToManilaSchedule(existing, nowDate);
    }

    const nowIso = nowDate.toISOString();
    const window = getMonthlyManilaCycleWindow(nowDate);

    let lastResetAt: string | null = null;
    if (payload.legacyLastResetAt) {
      const parsedLast = new Date(payload.legacyLastResetAt);
      if (!isNaN(parsedLast.getTime())) {
        lastResetAt = parsedLast.toISOString();
      }
    }

    let lastResetCycleId: string | null =
      typeof payload.legacyLastResetCycleId === 'string' && payload.legacyLastResetCycleId
        ? payload.legacyLastResetCycleId
        : null;

    let nextResetDate = window.nextResetAt;
    let cycleStartDate = window.cycleStartAt;
    let cycleId = window.cycleId;

    // Preserve a pre-existing aligned schedule (e.g., hydrated from Firestore after server restart)
    if (payload.legacyNextResetAt) {
      const parsedNext = new Date(payload.legacyNextResetAt);
      if (!isNaN(parsedNext.getTime()) && isAlignedToMonthlyManilaSchedule(parsedNext)) {
        nextResetDate = parsedNext;
        const parsedCycleStart = payload.legacyCycleStartAt ? new Date(payload.legacyCycleStartAt) : null;
        if (parsedCycleStart && !isNaN(parsedCycleStart.getTime())) {
          cycleStartDate = parsedCycleStart;
        } else {
          cycleStartDate = subtractOneBillingMonth(parsedNext, MONTHLY_RESET_ANCHOR);
        }
        cycleId = getMonthlyManilaCycleWindow(cycleStartDate).cycleId;
      }
    }

    if (!lastResetCycleId && lastResetAt) {
      const lastResetWindow = getMonthlyManilaCycleWindow(new Date(lastResetAt));
      if (lastResetWindow.cycleStartAt.getTime() === cycleStartDate.getTime()) {
        lastResetCycleId = lastResetWindow.cycleId;
      }
    }

    const initialPlan = normalizeQuotaTierName(payload.planTier);
    const rawCounts = sanitizeRawQuotaMap(payload.rawCounts);
    const baselineCounts = sanitizeRawQuotaMap(payload.legacyBaselineCounts);
    const rawSizes = sanitizeRawQuotaMap(payload.rawSizes);
    const baselineSizes = sanitizeRawQuotaMap(payload.legacyBaselineSizes);
    const aiPrompts =
      typeof payload.legacyAiPromptsUsed === 'number' && payload.legacyAiPromptsUsed > 0
        ? Math.floor(payload.legacyAiPromptsUsed)
        : 0;
    const aiImages =
      typeof payload.legacyAiImagesUsed === 'number' && payload.legacyAiImagesUsed > 0
        ? Math.floor(payload.legacyAiImagesUsed)
        : 0;

    this.db
      .prepare(
        `INSERT INTO quota_accounts (
          uid, email, plan_tier, time_zone,
          anchor_day, anchor_hour, anchor_minute, anchor_second,
          current_cycle_id, cycle_start_at, next_reset_at,
          last_reset_at, last_reset_cycle_id,
          raw_counts_json, baseline_counts_json,
          raw_sizes_json, baseline_sizes_json,
          ai_prompts_used, ai_images_used,
          reset_status, retry_count, next_retry_at, last_error,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'idle', 0, NULL, NULL, ?, ?)`
      )
      .run(
        uid,
        payload.email || null,
        initialPlan,
        QUOTA_BILLING_TIMEZONE,
        QUOTA_RESET_DAY,
        QUOTA_RESET_HOUR,
        QUOTA_RESET_MINUTE,
        QUOTA_RESET_SECOND,
        cycleId,
        cycleStartDate.toISOString(),
        nextResetDate.toISOString(),
        lastResetAt,
        lastResetCycleId,
        JSON.stringify(rawCounts),
        JSON.stringify(baselineCounts),
        JSON.stringify(rawSizes),
        JSON.stringify(baselineSizes),
        aiPrompts,
        aiImages,
        nowIso,
        nowIso
      );

    return this.getRow(uid)!;
  }

  /**
   * Executes an idempotent automatic monthly reset if the account's billing cycle
   * has crossed its 8th day 9:57 PM Asia/Manila `next_reset_at` boundary (or is in retry state).
   */
  public processDueResetForUser(
    uid: string,
    nowDate: Date = new Date()
  ): { didReset: boolean; status: AuthoritativeQuotaStatus; error?: string } {
    const existing = this.getRow(uid);
    if (!existing) {
      throw new Error(`Quota account not found for uid: ${uid}`);
    }
    const row = this.alignRowToManilaSchedule(existing, nowDate);

    const anchor: BillingAnchor = {
      anchorDay: QUOTA_RESET_DAY,
      anchorHour: QUOTA_RESET_HOUR,
      anchorMinute: QUOTA_RESET_MINUTE,
      anchorSecond: QUOTA_RESET_SECOND,
      timeZone: QUOTA_BILLING_TIMEZONE
    };

    const rollover = evaluateBillingCycleRollover(
      row.cycle_start_at,
      row.next_reset_at,
      anchor,
      nowDate
    );

    if (!rollover.isDue) {
      return { didReset: false, status: this.rowToStatus(row) };
    }

    // Duplicate-reset safeguard: check both account marker and audit ledger
    if (row.last_reset_cycle_id === rollover.dueCycleId) {
      return { didReset: false, status: this.rowToStatus(row) };
    }

    const existingLog = this.db
      .prepare(
        `SELECT id FROM quota_reset_logs
         WHERE uid = ? AND cycle_id = ? AND reset_type = 'Auto Monthly Reset'`
      )
      .get(uid, rollover.dueCycleId) as { id: string } | undefined;

    if (existingLog) {
      return { didReset: false, status: this.rowToStatus(row) };
    }

    const nowIso = nowDate.toISOString();

    try {
      if (this.testInjectedFailureUids.has(uid)) {
        this.testInjectedFailureUids.delete(uid);
        throw new Error('Simulated transient quota reset persistence error');
      }

      this.db.exec('BEGIN IMMEDIATE');
      try {
        const freshRow = this.getRow(uid)!;
        if (freshRow.last_reset_cycle_id === rollover.dueCycleId) {
          this.db.exec('ROLLBACK');
          return { didReset: false, status: this.rowToStatus(freshRow) };
        }

        const rawCounts = safeParseMap(freshRow.raw_counts_json);
        const oldBaseline = safeParseMap(freshRow.baseline_counts_json);
        const previousUsedItems = sumQuotaMap(
          subtractQuotaBaseline(rawCounts, oldBaseline)
        );
        const rawSizes = safeParseMap(freshRow.raw_sizes_json);

        // Set baselines equal to current raw snapshots so effective usage becomes 0
        // across all workspace categories without deleting any user content.
        // Also reset AI prompt & image counters to 0 while preserving subscription planTier.
        this.db
          .prepare(
            `UPDATE quota_accounts
             SET time_zone = ?,
                 anchor_day = ?,
                 anchor_hour = ?,
                 anchor_minute = ?,
                 anchor_second = ?,
                 current_cycle_id = ?,
                 cycle_start_at = ?,
                 next_reset_at = ?,
                 last_reset_at = ?,
                 last_reset_cycle_id = ?,
                 baseline_counts_json = ?,
                 baseline_sizes_json = ?,
                 ai_prompts_used = 0,
                 ai_images_used = 0,
                 reset_status = 'idle',
                 retry_count = 0,
                 next_retry_at = NULL,
                 last_error = NULL,
                 updated_at = ?
             WHERE uid = ?`
          )
          .run(
            QUOTA_BILLING_TIMEZONE,
            QUOTA_RESET_DAY,
            QUOTA_RESET_HOUR,
            QUOTA_RESET_MINUTE,
            QUOTA_RESET_SECOND,
            rollover.dueCycleId,
            rollover.cycleStartAt,
            rollover.nextResetAt,
            rollover.lastResetAt || nowIso,
            rollover.dueCycleId,
            JSON.stringify(rawCounts),
            JSON.stringify(rawSizes),
            nowIso,
            uid
          );

        const logId = `qh_reset_${uid}_${rollover.dueCycleId}`;
        this.db
          .prepare(
            `INSERT INTO quota_reset_logs (
              id, uid, cycle_id, reset_type, category,
              previous_usage, current_usage, plan_tier, executed_at
            ) VALUES (?, ?, ?, 'Auto Monthly Reset', 'All Quota Categories', ?, 0, ?, ?)`
          )
          .run(
            logId,
            uid,
            rollover.dueCycleId,
            previousUsedItems,
            freshRow.plan_tier,
            rollover.lastResetAt || nowIso
          );

        this.db.exec('COMMIT');
      } catch (innerErr) {
        try {
          this.db.exec('ROLLBACK');
        } catch {
          // Ignore rollback error if transaction wasn't open
        }
        throw innerErr;
      }

      const updatedStatus = this.rowToStatus(this.getRow(uid)!);
      this.emit(uid, 'quota_reset', updatedStatus);
      console.log(
        `[QuotaScheduler] Auto monthly reset completed for uid=${uid} cycle=${rollover.dueCycleId} nextReset=${rollover.nextResetAt} plan=${updatedStatus.planTier}`
      );
      return { didReset: true, status: updatedStatus };
    } catch (err: any) {
      const msg = err?.message || 'Unknown error during monthly quota reset';
      console.error(`[QuotaScheduler] Failed reset for uid=${uid}:`, msg);

      const nextRetryCount = (row.retry_count || 0) + 1;
      const nextStatus = nextRetryCount >= 5 ? 'error' : 'pending_retry';
      const backoffMs = Math.min(300_000, 5_000 * Math.pow(2, nextRetryCount - 1));
      const nextRetryAt = new Date(nowDate.getTime() + backoffMs).toISOString();

      this.db
        .prepare(
          `UPDATE quota_accounts
           SET reset_status = ?,
               retry_count = ?,
               next_retry_at = ?,
               last_error = ?,
               updated_at = ?
           WHERE uid = ?`
        )
        .run(nextStatus, nextRetryCount, nextRetryAt, msg, nowIso, uid);

      const errorStatus = this.rowToStatus(this.getRow(uid)!);
      this.emit(uid, 'quota_updated', errorStatus);
      return { didReset: false, status: errorStatus, error: msg };
    }
  }

  public syncAccount(
    uid: string,
    payload: QuotaSyncPayload = {},
    nowDate: Date = new Date()
  ): AuthoritativeQuotaStatus {
    const existed = Boolean(this.getRow(uid));
    let row = this.ensureAccountExists(uid, payload, nowDate);
    const nowIso = nowDate.toISOString();

    if (existed) {
      const canUpdateSnapshots = payload.snapshotsReady !== false;
      const nextRawCounts =
        canUpdateSnapshots && payload.rawCounts
          ? sanitizeRawQuotaMap(payload.rawCounts)
          : safeParseMap(row.raw_counts_json);
      const nextRawSizes =
        canUpdateSnapshots && payload.rawSizes
          ? sanitizeRawQuotaMap(payload.rawSizes)
          : safeParseMap(row.raw_sizes_json);

      const currentBaselineCounts = safeParseMap(row.baseline_counts_json);
      const clampedBaselineCounts: RawQuotaMap = canUpdateSnapshots
        ? {
            videos: Math.min(currentBaselineCounts.videos, nextRawCounts.videos),
            shorts: Math.min(currentBaselineCounts.shorts, nextRawCounts.shorts),
            news: Math.min(currentBaselineCounts.news, nextRawCounts.news),
            photos: Math.min(currentBaselineCounts.photos, nextRawCounts.photos),
            polls: Math.min(currentBaselineCounts.polls, nextRawCounts.polls),
            quiz: Math.min(currentBaselineCounts.quiz, nextRawCounts.quiz),
            pages: Math.min(currentBaselineCounts.pages, nextRawCounts.pages),
            events: Math.min(currentBaselineCounts.events, nextRawCounts.events),
            shopping: Math.min(currentBaselineCounts.shopping, nextRawCounts.shopping)
          }
        : currentBaselineCounts;

      const currentBaselineSizes = safeParseMap(row.baseline_sizes_json);
      const clampedBaselineSizes: RawQuotaMap = canUpdateSnapshots
        ? {
            videos: Math.min(currentBaselineSizes.videos, nextRawSizes.videos),
            shorts: Math.min(currentBaselineSizes.shorts, nextRawSizes.shorts),
            news: Math.min(currentBaselineSizes.news, nextRawSizes.news),
            photos: Math.min(currentBaselineSizes.photos, nextRawSizes.photos),
            polls: Math.min(currentBaselineSizes.polls, nextRawSizes.polls),
            quiz: Math.min(currentBaselineSizes.quiz, nextRawSizes.quiz),
            pages: Math.min(currentBaselineSizes.pages, nextRawSizes.pages),
            events: Math.min(currentBaselineSizes.events, nextRawSizes.events),
            shopping: Math.min(currentBaselineSizes.shopping, nextRawSizes.shopping)
          }
        : currentBaselineSizes;

      // Adopt planTier if DB still has default 'Free' and user has an active paid plan in Firestore/local
      const nextPlan =
        row.plan_tier === 'Free' && payload.planTier
          ? normalizeQuotaTierName(payload.planTier)
          : row.plan_tier;

      this.db
        .prepare(
          `UPDATE quota_accounts
           SET email = COALESCE(?, email),
               plan_tier = ?,
               time_zone = ?,
               raw_counts_json = ?,
               baseline_counts_json = ?,
               raw_sizes_json = ?,
               baseline_sizes_json = ?,
               updated_at = ?
           WHERE uid = ?`
        )
        .run(
          payload.email || null,
          nextPlan,
          QUOTA_BILLING_TIMEZONE,
          JSON.stringify(nextRawCounts),
          JSON.stringify(clampedBaselineCounts),
          JSON.stringify(nextRawSizes),
          JSON.stringify(clampedBaselineSizes),
          nowIso,
          uid
        );
      row = this.getRow(uid)!;
    }

    const result = this.processDueResetForUser(uid, nowDate);
    this.emit(uid, result.didReset ? 'quota_reset' : 'quota_updated', result.status);
    return result.status;
  }

  public getStatus(
    uid: string,
    payload: QuotaSyncPayload = {},
    nowDate: Date = new Date()
  ): AuthoritativeQuotaStatus {
    this.ensureAccountExists(uid, payload, nowDate);
    const result = this.processDueResetForUser(uid, nowDate);
    return result.status;
  }

  public updatePlan(
    uid: string,
    tier: QuotaTierName | string,
    timeZone?: string,
    nowDate: Date = new Date()
  ): AuthoritativeQuotaStatus {
    this.ensureAccountExists(uid, { planTier: tier, timeZone }, nowDate);
    const normalizedTier = normalizeQuotaTierName(tier);
    const nowIso = nowDate.toISOString();

    this.db
      .prepare(
        `UPDATE quota_accounts
         SET plan_tier = ?,
             updated_at = ?
         WHERE uid = ?`
      )
      .run(normalizedTier, nowIso, uid);

    const result = this.processDueResetForUser(uid, nowDate);
    this.emit(uid, 'quota_updated', result.status);
    return result.status;
  }

  public consumeAiQuota(
    uid: string,
    kind: 'gemini' | 'gemini-images',
    amount = 1,
    nowDate: Date = new Date()
  ): { allowed: boolean; status: AuthoritativeQuotaStatus; error?: string } {
    this.ensureAccountExists(uid, {}, nowDate);
    // Ensure due monthly rollover runs BEFORE checking limits
    this.processDueResetForUser(uid, nowDate);

    const row = this.getRow(uid)!;
    const planTier = normalizeQuotaTierName(row.plan_tier);
    const step = Math.max(1, Math.floor(amount));

    if (kind === 'gemini') {
      const { limit, isUnlimited } = getGeminiPromptLimitForTier(planTier);
      const current = row.ai_prompts_used || 0;
      if (!isUnlimited && current + step > limit) {
        return {
          allowed: false,
          status: this.rowToStatus(row),
          error: `Monthly Gemini quota limit (${limit} prompts) reached for your ${planTier} Plan.`
        };
      }
      this.db
        .prepare(
          `UPDATE quota_accounts
           SET ai_prompts_used = ai_prompts_used + ?, updated_at = ?
           WHERE uid = ?`
        )
        .run(step, nowDate.toISOString(), uid);
    } else {
      const { limit, isUnlimited } = getGeminiImageLimitForTier(planTier);
      const current = row.ai_images_used || 0;
      if (!isUnlimited && current + step > limit) {
        return {
          allowed: false,
          status: this.rowToStatus(row),
          error: `Monthly AI image quota limit (${limit} images) reached for your ${planTier} Plan.`
        };
      }
      this.db
        .prepare(
          `UPDATE quota_accounts
           SET ai_images_used = ai_images_used + ?, updated_at = ?
           WHERE uid = ?`
        )
        .run(step, nowDate.toISOString(), uid);
    }

    const updated = this.rowToStatus(this.getRow(uid)!);
    this.emit(uid, 'quota_updated', updated);
    return { allowed: true, status: updated };
  }

  public runScheduledResets(nowDate: Date = new Date()): {
    checked: number;
    resetCount: number;
    failedCount: number;
    resetUids: string[];
  } {
    const nowIso = nowDate.toISOString();
    const dueRows = this.db
      .prepare(
        `SELECT uid FROM quota_accounts
         WHERE next_reset_at <= ?
            OR (reset_status = 'pending_retry' AND (next_retry_at IS NULL OR next_retry_at <= ?))`
      )
      .all(nowIso, nowIso) as Array<{ uid: string }>;

    let resetCount = 0;
    let failedCount = 0;
    const resetUids: string[] = [];

    for (const { uid } of dueRows) {
      const res = this.processDueResetForUser(uid, nowDate);
      if (res.didReset) {
        resetCount += 1;
        resetUids.push(uid);
      } else if (res.error) {
        failedCount += 1;
      }
    }

    return {
      checked: dueRows.length,
      resetCount,
      failedCount,
      resetUids
    };
  }

  public startScheduler(intervalMs = 30_000) {
    if (this.schedulerTimer) return;
    // Initial check at startup (non-blocking)
    try {
      this.runScheduledResets(new Date());
    } catch (err) {
      console.error('[QuotaScheduler] Startup scan error:', err);
    }
    this.schedulerTimer = setInterval(() => {
      try {
        this.runScheduledResets(new Date());
      } catch (err) {
        console.error('[QuotaScheduler] Periodic scan error:', err);
      }
    }, intervalMs);
    if (typeof this.schedulerTimer.unref === 'function') {
      this.schedulerTimer.unref();
    }
    console.log(`[QuotaScheduler] Automated monthly reset job active (interval: ${intervalMs}ms).`);
  }

  public stopScheduler() {
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }
}
