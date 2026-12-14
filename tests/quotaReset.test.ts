import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QUOTA_BILLING_TIMEZONE,
  QUOTA_RESET_SCHEDULE_LABEL,
  VALID_QUOTA_TIERS,
  addOneBillingMonth,
  createAnchorFromDate,
  evaluateBillingCycleRollover,
  extractZonedParts,
  getMonthlyManilaCycleWindow,
  zonedWallTimeToUtc
} from '../src/utils/quotaBillingCycle.ts';
import { QuotaService } from '../server/quotaService.ts';

test('Billing cycle handles month-end clamping (Jan 31 -> Feb 28/29 -> Mar 31) and DST transitions', () => {
  // Non-leap year 2026 in UTC
  const jan31Utc = new Date('2026-01-31T14:30:00.000Z');
  const anchorUtc = createAnchorFromDate(jan31Utc, 'UTC');
  assert.equal(anchorUtc.anchorDay, 31);

  const febReset = addOneBillingMonth(jan31Utc, anchorUtc);
  assert.equal(febReset.toISOString(), '2026-02-28T14:30:00.000Z');

  // Anchor day 31 is preserved so March lands back on March 31
  const marReset = addOneBillingMonth(febReset, anchorUtc);
  assert.equal(marReset.toISOString(), '2026-03-31T14:30:00.000Z');

  // Leap year 2024 in Asia/Manila (UTC+8, no DST)
  const manilaJan31 = zonedWallTimeToUtc(2024, 1, 31, 0, 15, 0, 'Asia/Manila');
  const anchorManila = createAnchorFromDate(manilaJan31, 'Asia/Manila');
  const manilaFeb = addOneBillingMonth(manilaJan31, anchorManila);
  const manilaFebParts = extractZonedParts(manilaFeb, 'Asia/Manila');
  assert.deepEqual(manilaFebParts, {
    year: 2024,
    month: 2,
    day: 29,
    hour: 0,
    minute: 15,
    second: 0
  });

  // DST transition in America/New_York (spring forward March 8, 2026) keeps wall-clock 09:00
  const nyFeb15 = zonedWallTimeToUtc(2026, 2, 15, 9, 0, 0, 'America/New_York');
  const anchorNy = createAnchorFromDate(nyFeb15, 'America/New_York');
  const nyMar15 = addOneBillingMonth(nyFeb15, anchorNy);
  const nyMarParts = extractZonedParts(nyMar15, 'America/New_York');
  assert.deepEqual(nyMarParts, {
    year: 2026,
    month: 3,
    day: 15,
    hour: 9,
    minute: 0,
    second: 0
  });
});

test('Asia/Manila 8th day 9:57 PM schedule window calculates exact boundaries before and after 21:57:00', () => {
  const beforeReset = zonedWallTimeToUtc(2026, 12, 8, 21, 56, 59, QUOTA_BILLING_TIMEZONE);
  const wBefore = getMonthlyManilaCycleWindow(beforeReset);
  assert.equal(
    wBefore.cycleStartAt.toISOString(),
    zonedWallTimeToUtc(2026, 11, 8, 21, 57, 0, QUOTA_BILLING_TIMEZONE).toISOString()
  );
  assert.equal(
    wBefore.nextResetAt.toISOString(),
    zonedWallTimeToUtc(2026, 12, 8, 21, 57, 0, QUOTA_BILLING_TIMEZONE).toISOString()
  );

  const atReset = zonedWallTimeToUtc(2026, 12, 8, 21, 57, 0, QUOTA_BILLING_TIMEZONE);
  const wAt = getMonthlyManilaCycleWindow(atReset);
  assert.equal(
    wAt.cycleStartAt.toISOString(),
    zonedWallTimeToUtc(2026, 12, 8, 21, 57, 0, QUOTA_BILLING_TIMEZONE).toISOString()
  );
  assert.equal(
    wAt.nextResetAt.toISOString(),
    zonedWallTimeToUtc(2027, 1, 8, 21, 57, 0, QUOTA_BILLING_TIMEZONE).toISOString()
  );
  assert.equal(wAt.scheduleLabel, QUOTA_RESET_SCHEDULE_LABEL);
});

test('Deployment / initial sync does NOT reset active current-cycle quota prematurely', () => {
  const svc = new QuotaService(':memory:');
  try {
    const start = zonedWallTimeToUtc(2026, 12, 8, 22, 5, 0, QUOTA_BILLING_TIMEZONE);
    const synced = svc.syncAccount(
      'user-active-1',
      {
        email: 'creator@example.com',
        planTier: 'Gold',
        timeZone: 'Asia/Manila',
        snapshotsReady: true,
        rawCounts: { videos: 12, news: 5, photos: 8, polls: 1, quiz: 0, shorts: 4, pages: 1, events: 0, shopping: 2 },
        rawSizes: { videos: 1024 * 1024 * 50, photos: 1024 * 1024 * 10 }
      },
      start
    );

    assert.equal(synced.planTier, 'Gold');
    assert.equal(synced.timeZone, 'Asia/Manila');
    assert.equal(synced.usedQuota, 33);
    assert.equal(synced.remainingQuota, synced.totalLimit - 33);
    assert.equal(synced.lastResetAt, null);
    assert.equal(
      synced.nextResetAt,
      zonedWallTimeToUtc(2027, 1, 8, 21, 57, 0, QUOTA_BILLING_TIMEZONE).toISOString()
    );

    // Even if snapshotsReady=false comes in transiently, baseline/raw must not break
    const transient = svc.syncAccount(
      'user-active-1',
      {
        snapshotsReady: false,
        rawCounts: { videos: 0, news: 0, photos: 0 }
      },
      zonedWallTimeToUtc(2026, 12, 10, 10, 0, 0, QUOTA_BILLING_TIMEZONE)
    );
    assert.equal(transient.usedQuota, 33);
  } finally {
    svc.close();
  }
});

test('Automatic monthly reset at 8th 9:57 PM Asia/Manila resets all categories to 0, restores full limits, preserves planTier, and prevents duplicates', () => {
  const svc = new QuotaService(':memory:');
  try {
    // User synced during the November 8 -> December 8 cycle (before Dec 8 9:57 PM Manila)
    const t0 = zonedWallTimeToUtc(2026, 11, 20, 14, 0, 0, QUOTA_BILLING_TIMEZONE);
    const beforeSync = svc.syncAccount(
      'user-reset-1',
      {
        email: 'pro@example.com',
        planTier: 'Gold',
        snapshotsReady: true,
        rawCounts: { videos: 120, news: 300, photos: 400, polls: 20, quiz: 10, shorts: 50, pages: 10, events: 5, shopping: 15 },
        rawSizes: { videos: 500_000_000, photos: 250_000_000 }
      },
      t0
    );

    assert.equal(
      beforeSync.nextResetAt,
      zonedWallTimeToUtc(2026, 12, 8, 21, 57, 0, QUOTA_BILLING_TIMEZONE).toISOString()
    );

    // Consume AI prompts & images during November cycle
    const ai1 = svc.consumeAiQuota('user-reset-1', 'gemini', 5, zonedWallTimeToUtc(2026, 11, 25, 9, 0, 0, QUOTA_BILLING_TIMEZONE));
    const ai2 = svc.consumeAiQuota('user-reset-1', 'gemini-images', 3, zonedWallTimeToUtc(2026, 11, 26, 9, 0, 0, QUOTA_BILLING_TIMEZONE));
    assert.equal(ai1.allowed, true);
    assert.equal(ai2.allowed, true);
    assert.equal(ai2.status.aiPromptsUsed, 5);
    assert.equal(ai2.status.aiImagesUsed, 3);

    // Trigger scheduled job right BEFORE Dec 8 9:57:00 PM Asia/Manila -> should NOT reset
    const beforeBoundary = svc.runScheduledResets(
      zonedWallTimeToUtc(2026, 12, 8, 21, 56, 59, QUOTA_BILLING_TIMEZONE)
    );
    assert.equal(beforeBoundary.resetCount, 0);

    // Trigger scheduled job AT / AFTER Dec 8 9:57:00 PM Asia/Manila (even while offline!)
    const atBoundary = svc.runScheduledResets(
      zonedWallTimeToUtc(2026, 12, 8, 21, 57, 5, QUOTA_BILLING_TIMEZONE)
    );
    assert.equal(atBoundary.resetCount, 1);
    assert.deepEqual(atBoundary.resetUids, ['user-reset-1']);

    const afterStatus = svc.getStatus(
      'user-reset-1',
      {},
      zonedWallTimeToUtc(2026, 12, 8, 21, 57, 10, QUOTA_BILLING_TIMEZONE)
    );
    assert.equal(afterStatus.planTier, 'Gold');
    assert.equal(afterStatus.usedQuota, 0);
    assert.equal(afterStatus.remainingQuota, afterStatus.totalLimit);
    assert.equal(afterStatus.usagePercent, 0);
    assert.equal(afterStatus.quotaStatus, 'Available');
    assert.equal(afterStatus.storageBytesUsed, 0);
    assert.equal(afterStatus.storagePercent, 0);
    assert.equal(afterStatus.aiPromptsUsed, 0);
    assert.equal(afterStatus.aiImagesUsed, 0);
    assert.equal(
      afterStatus.lastResetAt,
      zonedWallTimeToUtc(2026, 12, 8, 21, 57, 0, QUOTA_BILLING_TIMEZONE).toISOString()
    );
    assert.equal(
      afterStatus.nextResetAt,
      zonedWallTimeToUtc(2027, 1, 8, 21, 57, 0, QUOTA_BILLING_TIMEZONE).toISOString()
    );
    assert.equal(afterStatus.history.length, 1);
    assert.equal(afterStatus.history[0].resetType, 'Auto Monthly Reset');
    assert.equal(afterStatus.history[0].previousUsage, 930);
    assert.equal(afterStatus.history[0].currentUsage, 0);

    // Every category independently resets to 0 used and full remaining monthly limit
    for (const catKey of Object.keys(afterStatus.categoryBreakdown)) {
      const cat = afterStatus.categoryBreakdown[catKey];
      assert.equal(cat.used, 0, `Category ${catKey} used should reset to 0`);
      if (!cat.isUnlimited) {
        assert.equal(cat.remaining, cat.limit, `Category ${catKey} remaining should match full limit`);
      }
    }

    // Duplicate-reset safeguard: calling processDueResetForUser or runScheduledResets again in same cycle does NOT reset twice
    const dup1 = svc.processDueResetForUser(
      'user-reset-1',
      zonedWallTimeToUtc(2026, 12, 15, 12, 0, 0, QUOTA_BILLING_TIMEZONE)
    );
    const dup2 = svc.runScheduledResets(
      zonedWallTimeToUtc(2026, 12, 25, 12, 0, 0, QUOTA_BILLING_TIMEZONE)
    );
    assert.equal(dup1.didReset, false);
    assert.equal(dup2.resetCount, 0);
    assert.equal(
      svc.getStatus('user-reset-1', {}, zonedWallTimeToUtc(2026, 12, 25, 12, 0, 0, QUOTA_BILLING_TIMEZONE)).history.length,
      1
    );

    // Creating 2 new items in December cycle increments usage from 0 -> 2 accurately
    const newCycleUsage = svc.syncAccount(
      'user-reset-1',
      {
        snapshotsReady: true,
        rawCounts: { videos: 122, news: 300, photos: 400, polls: 20, quiz: 10, shorts: 50, pages: 10, events: 5, shopping: 15 },
        rawSizes: { videos: 500_005_000, photos: 250_000_000 }
      },
      zonedWallTimeToUtc(2026, 12, 26, 10, 0, 0, QUOTA_BILLING_TIMEZONE)
    );
    assert.equal(newCycleUsage.usedQuota, 2);
    assert.equal(newCycleUsage.storageBytesUsed, 5000);
  } finally {
    svc.close();
  }
});

test('Transient reset failure enters pending_retry (and error after repeated failures) and recovers automatically on retry', () => {
  const svc = new QuotaService(':memory:');
  try {
    const t0 = zonedWallTimeToUtc(2026, 1, 5, 10, 0, 0, QUOTA_BILLING_TIMEZONE);
    svc.syncAccount(
      'user-retry-1',
      {
        planTier: 'Silver',
        snapshotsReady: true,
        rawCounts: { videos: 10 }
      },
      t0
    );

    svc.injectNextResetFailureForTest('user-retry-1');
    const failedRun = svc.runScheduledResets(
      zonedWallTimeToUtc(2026, 1, 8, 21, 57, 5, QUOTA_BILLING_TIMEZONE)
    );
    assert.equal(failedRun.resetCount, 0);
    assert.equal(failedRun.failedCount, 1);

    // Follow-up read recovers automatically when transient error clears
    const pendingStatus = svc.getStatus(
      'user-retry-1',
      {},
      zonedWallTimeToUtc(2026, 1, 8, 21, 57, 6, QUOTA_BILLING_TIMEZONE)
    );
    assert.equal(pendingStatus.usedQuota, 0);
    assert.equal(pendingStatus.resetStatus, 'idle');

    // Explicit failure before next retry exposes pending_retry + error tracking
    svc.injectNextResetFailureForTest('user-retry-1');
    const failDirect = svc.processDueResetForUser(
      'user-retry-1',
      zonedWallTimeToUtc(2026, 2, 8, 21, 57, 1, QUOTA_BILLING_TIMEZONE)
    );
    assert.equal(failDirect.didReset, false);
    assert.equal(failDirect.status.resetStatus, 'pending_retry');
    assert.equal(failDirect.status.retryCount, 1);
    assert.ok(failDirect.status.lastError?.includes('Simulated transient'));

    // Next scheduled tick recovers cleanly
    const recoveredRun = svc.runScheduledResets(
      zonedWallTimeToUtc(2026, 2, 8, 21, 57, 10, QUOTA_BILLING_TIMEZONE)
    );
    assert.equal(recoveredRun.resetCount, 1);
    const recovered = svc.getStatus(
      'user-retry-1',
      {},
      zonedWallTimeToUtc(2026, 2, 8, 21, 57, 11, QUOTA_BILLING_TIMEZONE)
    );
    assert.equal(recovered.resetStatus, 'idle');
    assert.equal(recovered.retryCount, 0);
    assert.equal(recovered.lastError, null);
  } finally {
    svc.close();
  }
});

test('Multi-month offline catchup and all 13 subscription plans (including Free) preserve full allowance after reset', () => {
  const svc = new QuotaService(':memory:');
  try {
    for (const tier of VALID_QUOTA_TIERS) {
      const uid = `user-tier-${tier}`;
      svc.syncAccount(
        uid,
        {
          planTier: tier,
          snapshotsReady: true,
          rawCounts: { videos: 5, photos: 5 }
        },
        zonedWallTimeToUtc(2026, 1, 5, 12, 0, 0, QUOTA_BILLING_TIMEZONE)
      );

      // Jump 3 months ahead (offline user crossing Jan 8, Feb 8, Mar 8, Apr 8 @ 9:57 PM Manila)
      const afterThreeMonths = zonedWallTimeToUtc(2026, 4, 9, 12, 0, 0, QUOTA_BILLING_TIMEZONE);
      const res = svc.processDueResetForUser(uid, afterThreeMonths);
      assert.equal(res.didReset, true);
      assert.equal(res.status.planTier, tier);
      assert.equal(res.status.usedQuota, 0);
      assert.equal(res.status.remainingQuota, res.status.totalLimit);
      assert.equal(res.status.usagePercent, 0);
      assert.equal(res.status.quotaStatus, 'Available');
      assert.equal(
        res.status.lastResetAt,
        zonedWallTimeToUtc(2026, 4, 8, 21, 57, 0, QUOTA_BILLING_TIMEZONE).toISOString()
      );
      assert.equal(
        res.status.nextResetAt,
        zonedWallTimeToUtc(2026, 5, 8, 21, 57, 0, QUOTA_BILLING_TIMEZONE).toISOString()
      );
    }

    // Verify evaluateBillingCycleRollover count across 4 monthly boundaries (Jan 8, Feb 8, Mar 8, Apr 8)
    const janWindow = getMonthlyManilaCycleWindow(
      zonedWallTimeToUtc(2026, 1, 5, 12, 0, 0, QUOTA_BILLING_TIMEZONE)
    );
    const rollover = evaluateBillingCycleRollover(
      janWindow.cycleStartAt.toISOString(),
      janWindow.nextResetAt.toISOString(),
      janWindow.anchor,
      zonedWallTimeToUtc(2026, 4, 9, 12, 0, 0, QUOTA_BILLING_TIMEZONE)
    );
    assert.equal(rollover.isDue, true);
    assert.equal(rollover.rolledOverCycles, 4);
  } finally {
    svc.close();
  }
});
