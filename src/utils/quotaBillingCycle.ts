import type { QuotaTierName } from '../types.ts';

export const VALID_QUOTA_TIERS: readonly QuotaTierName[] = [
  'Free',
  'Bronze',
  'Silver',
  'Ruby',
  'Gold',
  'Diamond',
  'Platinum',
  'Sapphire',
  'Emerald',
  'Amethyst',
  'Pearl',
  'Obsidian',
  'Titanium'
] as const;

export const QUOTA_CATEGORY_KEYS = [
  'videos',
  'shorts',
  'news',
  'photos',
  'polls',
  'quiz',
  'pages',
  'events',
  'shopping'
] as const;

export type QuotaCategoryKey = (typeof QUOTA_CATEGORY_KEYS)[number];

export interface RawQuotaMap {
  videos: number;
  shorts: number;
  news: number;
  photos: number;
  polls: number;
  quiz: number;
  pages: number;
  events: number;
  shopping: number;
}

export interface BillingAnchor {
  anchorDay: number; // 1..31
  anchorHour: number; // 0..23
  anchorMinute: number; // 0..59
  anchorSecond: number; // 0..59
  timeZone: string;
}

export interface ZonedDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number; // 0..23
  minute: number; // 0..59
  second: number; // 0..59
}

export const QUOTA_BILLING_TIMEZONE = 'Asia/Manila';
export const QUOTA_RESET_DAY = 8;
export const QUOTA_RESET_HOUR = 21; // 9 PM (24-hour clock)
export const QUOTA_RESET_MINUTE = 57; // 9:57 PM
export const QUOTA_RESET_SECOND = 0;
export const QUOTA_RESET_SCHEDULE_LABEL = '8th of every month at 9:57 PM (Asia/Manila)';

export const MONTHLY_RESET_ANCHOR: BillingAnchor = {
  anchorDay: QUOTA_RESET_DAY,
  anchorHour: QUOTA_RESET_HOUR,
  anchorMinute: QUOTA_RESET_MINUTE,
  anchorSecond: QUOTA_RESET_SECOND,
  timeZone: QUOTA_BILLING_TIMEZONE
};

export interface BillingCycleWindow {
  cycleId: string;
  cycleStartAt: Date;
  nextResetAt: Date;
  anchor: BillingAnchor;
  timeZone: string;
  scheduleLabel: string;
}

export function normalizeQuotaTierName(input: unknown): QuotaTierName {
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if ((VALID_QUOTA_TIERS as readonly string[]).includes(trimmed)) {
      return trimmed as QuotaTierName;
    }
    const lower = trimmed.toLowerCase();
    const aliasMap: Record<string, QuotaTierName> = {
      free: 'Free',
      starter: 'Bronze',
      bronze: 'Bronze',
      basic: 'Silver',
      silver: 'Silver',
      ruby: 'Ruby',
      pro: 'Gold',
      gold: 'Gold',
      diamond: 'Diamond',
      platinum: 'Platinum',
      premium: 'Sapphire',
      sapphire: 'Sapphire',
      emerald: 'Emerald',
      amethyst: 'Amethyst',
      pearl: 'Pearl',
      obsidian: 'Obsidian',
      titanium: 'Titanium'
    };
    if (aliasMap[lower]) return aliasMap[lower];
  }
  return 'Free';
}

export function isValidTimeZone(tz: unknown): tz is string {
  if (typeof tz !== 'string' || !tz.trim()) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz.trim() });
    return true;
  } catch {
    return false;
  }
}

export function sanitizeTimeZone(tz: unknown): string {
  if (isValidTimeZone(tz)) return tz.trim();
  return 'UTC';
}

export function getDaysInMonth(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

export function extractZonedParts(date: Date, timeZone: string): ZonedDateParts {
  const safeTz = sanitizeTimeZone(timeZone);
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  });
  const parts = dtf.formatToParts(date);
  const lookup = (type: Intl.DateTimeFormatPartTypes): number => {
    const found = parts.find((p) => p.type === type)?.value;
    return found ? parseInt(found, 10) : 0;
  };
  return {
    year: lookup('year'),
    month: lookup('month'),
    day: lookup('day'),
    hour: lookup('hour') % 24,
    minute: lookup('minute'),
    second: lookup('second')
  };
}

/**
 * Converts a wall-clock date/time in `timeZone` into an exact UTC Date,
 * clamping `day` to the valid number of days in that month (e.g. 31 -> Feb 28/29).
 */
export function zonedWallTimeToUtc(
  year: number,
  month1Based: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string
): Date {
  const safeTz = sanitizeTimeZone(timeZone);
  const clampedDay = Math.max(1, Math.min(day, getDaysInMonth(year, month1Based)));
  const targetAsUtcMs = Date.UTC(year, month1Based - 1, clampedDay, hour, minute, second, 0);

  let guessMs = targetAsUtcMs;
  for (let i = 0; i < 3; i++) {
    const observed = extractZonedParts(new Date(guessMs), safeTz);
    const observedAsUtcMs = Date.UTC(
      observed.year,
      observed.month - 1,
      observed.day,
      observed.hour,
      observed.minute,
      observed.second,
      0
    );
    const diffMs = targetAsUtcMs - observedAsUtcMs;
    if (diffMs === 0) break;
    guessMs += diffMs;
  }

  return new Date(guessMs);
}

export function buildCycleId(cycleStartUtc: Date, timeZone: string): string {
  const safeTz = sanitizeTimeZone(timeZone);
  const parts = extractZonedParts(cycleStartUtc, safeTz);
  const ym = `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
  const epochSec = Math.floor(cycleStartUtc.getTime() / 1000);
  return `cycle_${ym}_${epochSec}`;
}

export function createAnchorFromDate(date: Date, timeZone: string): BillingAnchor {
  const safeTz = sanitizeTimeZone(timeZone);
  const parts = extractZonedParts(date, safeTz);
  return {
    anchorDay: parts.day,
    anchorHour: parts.hour,
    anchorMinute: parts.minute,
    anchorSecond: parts.second,
    timeZone: safeTz
  };
}

export function addOneBillingMonth(boundaryUtc: Date, anchor: BillingAnchor): Date {
  const safeTz = sanitizeTimeZone(anchor.timeZone);
  const parts = extractZonedParts(boundaryUtc, safeTz);
  let nextYear = parts.year;
  let nextMonth = parts.month + 1;
  if (nextMonth > 12) {
    nextMonth = 1;
    nextYear += 1;
  }
  return zonedWallTimeToUtc(
    nextYear,
    nextMonth,
    anchor.anchorDay,
    anchor.anchorHour,
    anchor.anchorMinute,
    anchor.anchorSecond,
    safeTz
  );
}

export function subtractOneBillingMonth(boundaryUtc: Date, anchor: BillingAnchor): Date {
  const safeTz = sanitizeTimeZone(anchor.timeZone);
  const parts = extractZonedParts(boundaryUtc, safeTz);
  let prevYear = parts.year;
  let prevMonth = parts.month - 1;
  if (prevMonth < 1) {
    prevMonth = 12;
    prevYear -= 1;
  }
  return zonedWallTimeToUtc(
    prevYear,
    prevMonth,
    anchor.anchorDay,
    anchor.anchorHour,
    anchor.anchorMinute,
    anchor.anchorSecond,
    safeTz
  );
}

/**
 * Returns the active monthly billing cycle window for `nowDate` using the canonical
 * schedule: 8th day of every month at 9:57 PM (21:57:00) in Asia/Manila.
 */
export function getMonthlyManilaCycleWindow(nowDate: Date = new Date()): BillingCycleWindow {
  const manilaParts = extractZonedParts(nowDate, QUOTA_BILLING_TIMEZONE);
  const thisMonthBoundary = zonedWallTimeToUtc(
    manilaParts.year,
    manilaParts.month,
    QUOTA_RESET_DAY,
    QUOTA_RESET_HOUR,
    QUOTA_RESET_MINUTE,
    QUOTA_RESET_SECOND,
    QUOTA_BILLING_TIMEZONE
  );

  const cycleStartAt =
    nowDate.getTime() < thisMonthBoundary.getTime()
      ? subtractOneBillingMonth(thisMonthBoundary, MONTHLY_RESET_ANCHOR)
      : thisMonthBoundary;

  const nextResetAt =
    nowDate.getTime() < thisMonthBoundary.getTime()
      ? thisMonthBoundary
      : addOneBillingMonth(thisMonthBoundary, MONTHLY_RESET_ANCHOR);

  return {
    cycleId: buildCycleId(cycleStartAt, QUOTA_BILLING_TIMEZONE),
    cycleStartAt,
    nextResetAt,
    anchor: MONTHLY_RESET_ANCHOR,
    timeZone: QUOTA_BILLING_TIMEZONE,
    scheduleLabel: QUOTA_RESET_SCHEDULE_LABEL
  };
}

export function isAlignedToMonthlyManilaSchedule(date: Date | null | undefined): boolean {
  if (!date || isNaN(date.getTime())) return false;
  const parts = extractZonedParts(date, QUOTA_BILLING_TIMEZONE);
  return (
    parts.day === QUOTA_RESET_DAY &&
    parts.hour === QUOTA_RESET_HOUR &&
    parts.minute === QUOTA_RESET_MINUTE &&
    parts.second === QUOTA_RESET_SECOND
  );
}

/**
 * Given an existing `nextResetAt` and `anchor`, computes the cycle state at `nowDate`.
 * If `nowDate >= currentNextReset`, advances month-by-month until `nextResetAt > nowDate`,
 * returning how many monthly boundaries passed (`rolledOverCycles`) and the new `lastResetAt`
 * (the exact boundary timestamp when the new active cycle began).
 */
export function evaluateBillingCycleRollover(
  currentCycleStartIso: string,
  currentNextResetIso: string,
  anchor: BillingAnchor,
  nowDate: Date = new Date()
): {
  isDue: boolean;
  rolledOverCycles: number;
  dueCycleId: string;
  cycleStartAt: string;
  nextResetAt: string;
  lastResetAt: string | null;
} {
  const safeTz = sanitizeTimeZone(anchor.timeZone);
  const nowMs = nowDate.getTime();
  let cycleStart = new Date(currentCycleStartIso);
  let nextReset = new Date(currentNextResetIso);

  if (isNaN(nextReset.getTime())) {
    const start = isNaN(cycleStart.getTime()) ? nowDate : cycleStart;
    nextReset = addOneBillingMonth(start, { ...anchor, timeZone: safeTz });
    cycleStart = start;
  }
  if (isNaN(cycleStart.getTime())) {
    cycleStart = subtractOneBillingMonth(nextReset, { ...anchor, timeZone: safeTz });
  }

  if (nowMs < nextReset.getTime()) {
    return {
      isDue: false,
      rolledOverCycles: 0,
      dueCycleId: buildCycleId(cycleStart, safeTz),
      cycleStartAt: cycleStart.toISOString(),
      nextResetAt: nextReset.toISOString(),
      lastResetAt: null
    };
  }

  let rolledOverCycles = 0;
  let safetyCounter = 0;
  while (nextReset.getTime() <= nowMs && safetyCounter < 240) {
    cycleStart = nextReset;
    nextReset = addOneBillingMonth(cycleStart, { ...anchor, timeZone: safeTz });
    rolledOverCycles += 1;
    safetyCounter += 1;
  }

  const newCycleId = buildCycleId(cycleStart, safeTz);
  return {
    isDue: true,
    rolledOverCycles,
    dueCycleId: newCycleId,
    cycleStartAt: cycleStart.toISOString(),
    nextResetAt: nextReset.toISOString(),
    lastResetAt: cycleStart.toISOString()
  };
}

export type QuotaMapLike = Partial<RawQuotaMap> | Partial<Record<string, unknown>>;

export function sanitizeRawQuotaMap(input?: QuotaMapLike | null): RawQuotaMap {
  const toNonNegInt = (v: unknown): number => {
    const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : 0;
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  };
  const src = (input || {}) as Record<string, unknown>;
  const shoppingVal = src.shopping !== undefined ? src.shopping : src.products;
  return {
    videos: toNonNegInt(src.videos),
    shorts: toNonNegInt(src.shorts),
    news: toNonNegInt(src.news),
    photos: toNonNegInt(src.photos),
    polls: toNonNegInt(src.polls),
    quiz: toNonNegInt(src.quiz),
    pages: toNonNegInt(src.pages),
    events: toNonNegInt(src.events),
    shopping: toNonNegInt(shoppingVal)
  };
}

export function subtractQuotaBaseline(
  rawInput?: QuotaMapLike | null,
  baselineInput?: QuotaMapLike | null
): RawQuotaMap & { products: number } {
  const raw = sanitizeRawQuotaMap(rawInput);
  const base = sanitizeRawQuotaMap(baselineInput);

  // If items were permanently deleted so raw < baseline, effective is 0
  const shopping = Math.max(0, raw.shopping - base.shopping);
  return {
    videos: Math.max(0, raw.videos - base.videos),
    shorts: Math.max(0, raw.shorts - base.shorts),
    news: Math.max(0, raw.news - base.news),
    photos: Math.max(0, raw.photos - base.photos),
    polls: Math.max(0, raw.polls - base.polls),
    quiz: Math.max(0, raw.quiz - base.quiz),
    pages: Math.max(0, raw.pages - base.pages),
    events: Math.max(0, raw.events - base.events),
    shopping,
    products: shopping
  };
}

export function sumQuotaMap(counts: Partial<RawQuotaMap> | null | undefined): number {
  if (!counts) return 0;
  return (
    (counts.videos || 0) +
    (counts.shorts || 0) +
    (counts.news || 0) +
    (counts.photos || 0) +
    (counts.polls || 0) +
    (counts.quiz || 0) +
    (counts.pages || 0) +
    (counts.events || 0) +
    (counts.shopping || 0)
  );
}
