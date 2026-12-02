import { BillingCycle, QuotaTierName } from '../types';
import { QUOTA_TIERS } from '../data/quotaTiers';

export type PlanCategory = 'Free' | 'Basic' | 'Pro' | 'Premium';

export const getPlanCategory = (tierName: QuotaTierName): PlanCategory => {
  switch (tierName) {
    case 'Free':
      return 'Free';
    case 'Bronze':
    case 'Silver':
    case 'Ruby':
      return 'Basic';
    case 'Gold':
    case 'Diamond':
    case 'Platinum':
      return 'Pro';
    case 'Sapphire':
    case 'Emerald':
    case 'Amethyst':
    case 'Pearl':
    case 'Obsidian':
    case 'Titanium':
    default:
      return 'Premium';
  }
};

export const formatTierStorage = (bytes: number): string => {
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1000) {
    const tb = gb / 1000;
    return `${Number.isInteger(tb) ? tb : tb.toFixed(1)} TB`;
  }
  return `${Math.round(gb)} GB`;
};

export const getTierPriceDetails = (tierName: QuotaTierName, billingCycle: BillingCycle) => {
  const tier = QUOTA_TIERS[tierName];
  if (!tier) {
    return {
      price: '₱0',
      cadence: '/ forever',
      subtext: null as string | null,
      isFreePrice: true
    };
  }

  let price = tier.priceMonthly;
  let cadence = '/ month';
  let subtext: string | null = null;

  if (billingCycle === 'weekly') {
    price = tier.priceWeekly || tier.priceMonthly;
    cadence = '/ week';
  } else if (billingCycle === 'monthly') {
    price = tier.priceMonthly;
    cadence = '/ month';
  } else if (billingCycle === 'yearly') {
    price = tier.priceYearly || tier.priceAnnual;
    cadence = '/ year';
    if (tierName !== 'Free' && tier.priceAnnual) {
      subtext = `Equivalent to ${tier.priceAnnual}/month (20% off)`;
    }
  } else if (billingCycle === 'lifetime') {
    price = tier.priceLifetime || tier.priceMonthly;
    cadence = 'one-time';
    if (tierName !== 'Free') {
      subtext = 'Single payment, lifetime access';
    }
  }

  const isFreePrice = tierName === 'Free' || price === '₱0' || price === '$0' || price === '0';
  return {
    price,
    cadence: isFreePrice ? '/ forever' : cadence,
    subtext: isFreePrice ? null : subtext,
    isFreePrice
  };
};

export const getTierAccessAndSupport = (tierName: QuotaTierName) => {
  const category = getPlanCategory(tierName);
  switch (category) {
    case 'Free':
      return {
        accessLevel: 'Standard Access',
        supportOption: 'Community Help Center',
        cloudCaching: false,
        priorityAccess: false,
        benefits: [
          'Standard workspace publishing tools',
          'Basic content quotas across all media types',
          'Community Help Center & documentation'
        ]
      };
    case 'Basic':
      return {
        accessLevel: 'Creator Access',
        supportOption: 'Standard Email Support',
        cloudCaching: false,
        priorityAccess: false,
        benefits: [
          'Expanded monthly media & publishing limits',
          'Increased Pages, Events & Shopping capacity',
          'Higher Gemini AI & Image Token allowances'
        ]
      };
    case 'Pro':
      return {
        accessLevel: 'Pro Studio Access',
        supportOption: 'Priority Support',
        cloudCaching: tierName === 'Diamond' || tierName === 'Platinum',
        priorityAccess: tierName === 'Platinum',
        benefits: [
          'High-volume production & agency quotas',
          'Enhanced cloud caching & multi-channel sync',
          tierName === 'Platinum' ? 'Unlimited Gemini AI Chat & Image Tokens' : 'Expanded Gemini AI & Image Token pools'
        ]
      };
    case 'Premium':
    default:
      return {
        accessLevel: 'Priority Enterprise Access',
        supportOption: 'Dedicated Priority Support',
        cloudCaching: true,
        priorityAccess: true,
        benefits: [
          'Maximum workspace item & terabyte storage limits',
          'Unlimited Gemini AI Chat & AI Image Tokens',
          'Priority infrastructure throughput & support'
        ]
      };
  }
};
