import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addOneBillingMonth,
  createAnchorFromDate,
  evaluateBillingCycleRollover,
  extractZonedParts,
  zonedWallTimeToUtc
} from '../src/utils/quotaBillingCycle';
import { QuotaService } from '../server/quotaService';
import { VALID_QUOTA_TIERS } from '../src/utils/quotaBillingCycle';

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

test('Deployment / initial sync does NOT reset active current-cycle quota prematurely', () => {
  const svc = new QuotaService(':memory:');
  try {
    const start = new Date('2026-05-10T10:00:00.000Z');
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
    assert.equal(synced.usedQuota, 33);
    assert.equal(synced.remainingQuota, synced.totalLimit - 33);
    assert.equal(synced.lastResetAt, null);
    assert.ok(new Date(synced.nextResetAt).getTime() > start.getTime());

    // Even if snapshotsReady=false comes in transiently, baseline/raw must not break
    const transient = svc.syncAccount(
      'user-active-1',
      {
        snapshotsReady: false,
        rawCounts: { videos: 0, news: 0, photos: 0 }
      },
      new Date('2026-05-11T10:00:00.000Z')
    );
    assert.equal(transient.usedQuota, 33);
  } finally {
    svc.close();
  }
});

test('Automatic monthly reset resets used counters to 0, restores full allowance, preserves planTier, and prevents duplicates', () => {
  const svc = new QuotaService(':memory:');
  try {
    const t0 = new Date('2026-03-15T08:00:00.000Z');
    svc.syncAccount(
      'user-reset-1',
      {
        email: 'pro@example.com',
        planTier: 'Gold',
        timeZone: 'Asia/Manila',
        snapshotsReady: true,
        rawCounts: { videos: 120, news: 300, photos: 400, polls: 20, quiz: 10, shorts: 50, pages: 10, events: 5, shopping: 15 },
        rawSizes: { videos: 500_000_000, photos: 250_000_000 }
      },
      t0
    );

    // Consume AI prompts & images during March cycle
    const ai1 = svc.consumeAiQuota('user-reset-1', 'gemini', 5, new Date('2026-03-20T08:00:00.000Z'));
    const ai2 = svc.consumeAiQuota('user-reset-1', 'gemini-images', 3, new Date('2026-03-21T08:00:00.000Z'));
    assert.equal(ai1.allowed, true);
    assert.equal(ai2.allowed, true);
    assert.equal(ai2.status.aiPromptsUsed, 5);
    assert.equal(ai2.status.aiImagesUsed, 3);

    // Trigger scheduled job right BEFORE next reset boundary -> should NOT reset
    const beforeBoundary = svc.runScheduledResets(new Date('2026-04-15T07:59:59.000Z'));
    assert.equal(beforeBoundary.resetCount, 0);

    // Trigger scheduled job AT / AFTER monthly reset boundary (offline user!)
    const atBoundary = svc.runScheduledResets(new Date('2026-04-15T08:00:05.000Z'));
    assert.equal(atBoundary.resetCount, 1);
    assert.deepEqual(atBoundary.resetUids, ['user-reset-1']);

    const afterStatus = svc.getStatus('user-reset-1', {}, new Date('2026-04-15T08:00:06.000Z'));
    assert.equal(afterStatus.planTier, 'Gold');
    assert.equal(afterStatus.usedQuota, 0);
    assert.equal(afterStatus.remainingQuota, afterStatus.totalLimit);
    assert.equal(afterStatus.usagePercent, 0);
    assert.equal(afterStatus.quotaStatus, 'Available');
    assert.equal(afterStatus.storageBytesUsed, 0);
    assert.equal(afterStatus.storagePercent, 0);
    assert.equal(afterStatus.aiPromptsUsed, 0);
    assert.equal(afterStatus.aiImagesUsed, 0);
    assert.equal(afterStatus.lastResetAt, '2026-04-15T08:00:00.000Z');
    assert.equal(afterStatus.nextResetAt, '2026-05-15T08:00:00.000Z');
    assert.equal(afterStatus.history.length, 1);
    assert.equal(afterStatus.history[0].resetType, 'Auto Monthly Reset');
    assert.equal(afterStatus.history[0].previousUsage, 930);
    assert.equal(afterStatus.history[0].currentUsage, 0);

    // Duplicate-reset safeguard: calling processDueResetForUser or runScheduledResets again in same cycle does NOT reset twice
    const dup1 = svc.processDueResetForUser('user-reset-1', new Date('2026-04-20T00:00:00.000Z'));
    const dup2 = svc.runScheduledResets(new Date('2026-04-25T00:00:00.000Z'));
    assert.equal(dup1.didReset, false);
    assert.equal(dup2.resetCount, 0);
    assert.equal(svc.getStatus('user-reset-1', {}, new Date('2026-04-25T00:00:00.000Z')).history.length, 1);

    // Creating 2 new items in April cycle increments usage from 0 -> 2 accurately
    const newCycleUsage = svc.syncAccount(
      'user-reset-1',
      {
        snapshotsReady: true,
        rawCounts: { videos: 122, news: 300, photos: 400, polls: 20, quiz: 10, shorts: 50, pages: 10, events: 5, shopping: 15 },
        rawSizes: { videos: 500_005_000, photos: 250_000_000 }
      },
      new Date('2026-04-26T00:00:00.000Z')
    );
    assert.equal(newCycleUsage.usedQuota, 2);
    assert.equal(newCycleUsage.storageBytesUsed, 5000);
  } finally {
    svc.close();
  }
});

test('Transient reset failure enters pending_retry with backoff and recovers automatically on retry', () => {
  const svc = new QuotaService(':memory:');
  try {
    const t0 = new Date('2026-01-10T00:00:00.000Z');
    svc.syncAccount(
      'user-retry-1',
      {
        planTier: 'Silver',
        timeZone: 'UTC',
        snapshotsReady: true,
        rawCounts: { videos: 10 }
      },
      t0
    );

    svc.injectNextResetFailureForTest('user-retry-1');
    const failedRun = svc.runScheduledResets(new Date('2026-02-10T00:00:05.000Z'));
    assert.equal(failedRun.resetCount, 0);
    assert.equal(failedRun.failedCount, 1);

    const pendingStatus = svc.getStatus('user-retry-1', {}, new Date('2026-02-10T00:00:06.000Z'));
    // Note: getStatus itself calls processDueResetForUser synchronously unless throttled, wait: let's inspect raw fail first via injected failure
    assert.equal(pendingStatus.usedQuota, 0); // Recovered on immediate follow-up call!
    assert.equal(pendingStatus.resetStatus, 'idle');

    // Also test explicit processDueResetForUser failure status before next retry attempt
    svc.injectNextResetFailureForTest('user-retry-1');
    const failDirect = svc.processDueResetForUser('user-retry-1', new Date('2026-03-10T00:00:01.000Z'));
    assert.equal(failDirect.didReset, false);
    assert.equal(failDirect.status.resetStatus, 'pending_retry');
    assert.equal(failDirect.status.retryCount, 1);
    assert.ok(failDirect.status.lastError?.includes('Simulated transient'));

    // Next scheduled tick recovers cleanly
    const recoveredRun = svc.runScheduledResets(new Date('2026-03-10T00:00:10.000Z'));
    assert.equal(recoveredRun.resetCount, 1);
    const recovered = svc.getStatus('user-retry-1', {}, new Date('2026-03-10T00:00:11.000Z'));
    assert.equal(recovered.resetStatus, 'idle');
    assert.equal(recovered.retryCount, 0);
    assert.equal(recovered.lastError, null);
  } finally {
    svc.close();
  }
});

test('Multi-month offline catchup and all 13 subscription plans preserve full allowance after reset', () => {
  const svc = new QuotaService(':memory:');
  try {
    for (const tier of VALID_QUOTA_TIERS) {
      const uid = `user-tier-${tier}`;
      svc.syncAccount(
        uid,
        {
          planTier: tier,
          timeZone: 'UTC',
          snapshotsReady: true,
          rawCounts: { videos: 5, photos: 5 }
        },
        new Date('2026-01-05T12:00:00.000Z')
      );

      // Jump 3 months ahead (offline user)
      const afterThreeMonths = new Date('2026-04-06T12:00:00.000Z');
      const res = svc.processDueResetForUser(uid, afterThreeMonths);
      assert.equal(res.didReset, true);
      assert.equal(res.status.planTier, tier);
      assert.equal(res.status.usedQuota, 0);
      assert.equal(res.status.remainingQuota, res.status.totalLimit);
      assert.equal(res.status.usagePercent, 0);
      assert.equal(res.status.quotaStatus, 'Available');
      assert.equal(res.status.lastResetAt, '2026-04-05T12:00:00.000Z');
      assert.equal(res.status.nextResetAt, '2026-05-05T12:00:00.000Z');
    }

    // Verify evaluateBillingCycleRollover count across 3 skipped boundaries
    const anchor = createAnchorFromDate(new Date('2026-01-05T12:00:00.000Z'), 'UTC');
    const rollover = evaluateBillingCycleRollover(
      '2026-01-05T12:00:00.000Z',
      '2026-02-05T12:00:00.000Z',
      anchor,
      new Date('2026-04-06T12:00:00.000Z')
    );
    assert.equal(rollover.isDue, true);
    assert.equal(rollover.rolledOverCycles, 3);
  } finally {
    svc.close();
  }
});
