import type { QuotaTierName } from '../types.ts';
import { QUOTA_TIERS } from '../data/quotaTiers.ts';
import { normalizeQuotaTierName } from './quotaBillingCycle.ts';

export function getTierTotalItemsLimit(tierName?: QuotaTierName | string): number {
  const normalized = normalizeQuotaTierName(tierName);
  return (QUOTA_TIERS[normalized] || QUOTA_TIERS.Free).totalItemsLimit;
}

export function getTierStorageLimitBytes(tierName?: QuotaTierName | string): number {
  const normalized = normalizeQuotaTierName(tierName);
  return (QUOTA_TIERS[normalized] || QUOTA_TIERS.Free).totalStorageBytes;
}

export function getTierCategoryLimits(tierName?: QuotaTierName | string) {
  const normalized = normalizeQuotaTierName(tierName);
  return (QUOTA_TIERS[normalized] || QUOTA_TIERS.Free).limits;
}

export function getGeminiPromptLimitForTier(
  tierName?: QuotaTierName | string
): { limit: number; isUnlimited: boolean } {
  const normalized = normalizeQuotaTierName(tierName);
  switch (normalized) {
    case 'Free':
      return { limit: 25, isUnlimited: false };
    case 'Bronze':
      return { limit: 250, isUnlimited: false };
    case 'Silver':
      return { limit: 500, isUnlimited: false };
    case 'Ruby':
      return { limit: 1000, isUnlimited: false };
    case 'Gold':
      return { limit: 2500, isUnlimited: false };
    case 'Diamond':
      return { limit: 5000, isUnlimited: false };
    case 'Platinum':
    case 'Sapphire':
    case 'Emerald':
    case 'Amethyst':
    case 'Pearl':
    case 'Obsidian':
    case 'Titanium':
      return { limit: 10000, isUnlimited: true };
    default:
      return { limit: 25, isUnlimited: false };
  }
}

export function getGeminiImageLimitForTier(
  tierName?: QuotaTierName | string
): { limit: number; isUnlimited: boolean } {
  const normalized = normalizeQuotaTierName(tierName);
  switch (normalized) {
    case 'Free':
      return { limit: 10, isUnlimited: false };
    case 'Bronze':
      return { limit: 50, isUnlimited: false };
    case 'Silver':
      return { limit: 100, isUnlimited: false };
    case 'Ruby':
      return { limit: 250, isUnlimited: false };
    case 'Gold':
      return { limit: 500, isUnlimited: false };
    case 'Diamond':
      return { limit: 1000, isUnlimited: false };
    case 'Platinum':
    case 'Sapphire':
    case 'Emerald':
    case 'Amethyst':
    case 'Pearl':
    case 'Obsidian':
    case 'Titanium':
      return { limit: 5000, isUnlimited: true };
    default:
      return { limit: 10, isUnlimited: false };
  }
}
