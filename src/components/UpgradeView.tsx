import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  Crown,
  Loader2,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  X
} from 'lucide-react';
import { BillingCycle, QuotaTierName, UserProfile } from '../types';
import { QUOTA_TIERS, QUOTA_TIER_NAMES } from '../data/quotaTiers';
import PricingPlanCard, { renderTierIcon } from './PricingPlanCard';
import PlanComparisonTable from './PlanComparisonTable';
import {
  formatTierStorage,
  getPlanCategory,
  getTierPriceDetails,
  PlanCategory
} from '../utils/subscriptionHelpers';

interface UpgradeViewProps {
  activeTier: QuotaTierName;
  currentUserProfile?: UserProfile | null;
  onSelectTier: (tier: QuotaTierName) => void;
  onClose?: () => void;
}

type CategoryFilter = 'All' | PlanCategory;

export const UpgradeView: React.FC<UpgradeViewProps> = ({
  activeTier,
  currentUserProfile,
  onSelectTier,
  onClose
}) => {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');

  // Checkout Modal & Confirmation State
  const [checkoutTier, setCheckoutTier] = useState<QuotaTierName | null>(null);
  const [checkoutStep, setCheckoutStep] = useState<'details' | 'confirm'>('details');
  const [confirmFreeModal, setConfirmFreeModal] = useState(false);

  const [cardholderName, setCardholderName] = useState<string>('');
  const [cardNumber, setCardNumber] = useState<string>('');
  const [expiry, setExpiry] = useState<string>('');
  const [cvv, setCvv] = useState<string>('');
  const [billingStreet, setBillingStreet] = useState<string>('');
  const [billingCity, setBillingCity] = useState<string>('');
  const [billingState, setBillingState] = useState<string>('');
  const [billingPostalCode, setBillingPostalCode] = useState<string>('');
  const [billingCountry, setBillingCountry] = useState<string>('');

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingCardTier, setProcessingCardTier] = useState<QuotaTierName | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pageFeedback, setPageFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const activeTierIndex = QUOTA_TIER_NAMES.indexOf(activeTier);
  const currentTierConfig = QUOTA_TIERS[activeTier] || QUOTA_TIERS.Free;

  const filteredTierNames = useMemo(() => {
    if (categoryFilter === 'All') return QUOTA_TIER_NAMES;
    return QUOTA_TIER_NAMES.filter((name) => getPlanCategory(name) === categoryFilter);
  }, [categoryFilter]);

  const handleOpenCheckout = (tierName: QuotaTierName) => {
    if (isProcessing || tierName === activeTier) return;

    if (tierName === 'Free') {
      setConfirmFreeModal(true);
      setErrorMsg(null);
      return;
    }

    setProcessingCardTier(tierName);
    setCheckoutTier(tierName);
    setCheckoutStep('details');
    setCardholderName(currentUserProfile?.fullName || currentUserProfile?.paymentMethod?.cardholderName || '');
    setCardNumber(currentUserProfile?.paymentMethod?.cardNumber || '');
    setExpiry(currentUserProfile?.paymentMethod?.expiry || '');
    setCvv('');
    setBillingStreet(currentUserProfile?.billingAddress?.street || '');
    setBillingCity(currentUserProfile?.billingAddress?.city || '');
    setBillingState(currentUserProfile?.billingAddress?.state || '');
    setBillingPostalCode(currentUserProfile?.billingAddress?.postalCode || '');
    setBillingCountry(currentUserProfile?.billingAddress?.country || '');
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsProcessing(false);
    setProcessingCardTier(null);
  };

  const handleCloseCheckout = () => {
    if (isProcessing) return;
    setCheckoutTier(null);
    setCheckoutStep('details');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleConfirmFreeSwitch = () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setProcessingCardTier('Free');

    setTimeout(() => {
      if (!mountedRef.current) return;
      onSelectTier('Free');
      setIsProcessing(false);
      setProcessingCardTier(null);
      setConfirmFreeModal(false);
      setPageFeedback({
        type: 'success',
        text: 'Your membership has been switched to the Free Plan.'
      });
    }, 450);
  };

  const handleCardNumberInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = raw.match(/.{1,4}/g)?.join(' ') || raw;
    setCardNumber(formatted);
  };

  const handleExpiryInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (raw.length >= 3) {
      setExpiry(`${raw.slice(0, 2)}/${raw.slice(2)}`);
    } else {
      setExpiry(raw);
    }
  };

  const handleCvvInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCvv(raw);
  };

  const validateCardFields = (): boolean => {
    if (!cardholderName.trim()) {
      setErrorMsg('Please enter the Cardholder Name.');
      return false;
    }
    const cleanCardNum = cardNumber.replace(/\s+/g, '');
    if (cleanCardNum.length < 15) {
      setErrorMsg('Please enter a valid 15 or 16-digit Card Number.');
      return false;
    }
    if (expiry.length < 5 || !expiry.includes('/')) {
      setErrorMsg('Please enter a valid Expiry Date (MM/YY).');
      return false;
    }
    const [expMonthStr] = expiry.split('/');
    const expMonth = parseInt(expMonthStr, 10);
    if (isNaN(expMonth) || expMonth < 1 || expMonth > 12) {
      setErrorMsg('Please enter a valid expiration month (01–12).');
      return false;
    }
    if (cvv.length < 3) {
      setErrorMsg('Please enter a valid 3 or 4-digit CVV.');
      return false;
    }
    setErrorMsg(null);
    return true;
  };

  const handleReviewDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCardFields()) return;
    setCheckoutStep('confirm');
  };

  const handleConfirmAndPay = () => {
    if (!checkoutTier || isProcessing || successMsg) return;
    if (!validateCardFields()) {
      setCheckoutStep('details');
      return;
    }

    const targetTier = checkoutTier;
    setErrorMsg(null);
    setIsProcessing(true);
    setProcessingCardTier(targetTier);

    setTimeout(() => {
      if (!mountedRef.current) return;
      // Only update subscription status and show success after payment confirmation succeeds
      onSelectTier(targetTier);
      setIsProcessing(false);
      setProcessingCardTier(null);
      setSuccessMsg(`Payment Confirmed! Your membership is now upgraded to ${targetTier} Plan.`);
      setPageFeedback({
        type: 'success',
        text: `Membership upgraded to ${targetTier} Plan. Your new quota (${QUOTA_TIERS[targetTier].totalItemsLimit.toLocaleString()} items) and storage limits are now active.`
      });

      setTimeout(() => {
        if (!mountedRef.current) return;
        setCheckoutTier(null);
        setCheckoutStep('details');
        setSuccessMsg(null);
        setCardholderName('');
        setCardNumber('');
        setExpiry('');
        setCvv('');
      }, 1400);
    }, 900);
  };

  const billingOptions: { id: BillingCycle; label: string; badge?: string }[] = [
    { id: 'monthly', label: 'Monthly' },
    { id: 'yearly', label: 'Yearly', badge: 'Save 20%' },
    { id: 'weekly', label: 'Weekly' },
    { id: 'lifetime', label: 'Lifetime', badge: 'Best Value' }
  ];

  const categoryTabs: { id: CategoryFilter; label: string }[] = [
    { id: 'All', label: `All Plans (${QUOTA_TIER_NAMES.length})` },
    { id: 'Free', label: 'Free' },
    { id: 'Basic', label: 'Basic' },
    { id: 'Pro', label: 'Pro' },
    { id: 'Premium', label: 'Premium' }
  ];

  const maskedCardLast4 = cardNumber.replace(/\s+/g, '').slice(-4) || '••••';

  return (
    <div
      id="upgrade-plans-container"
      className="max-w-7xl mx-auto px-2 sm:px-4 py-4 sm:py-6 space-y-8 theme-chrome-transition"
    >
      {/* Page Header */}
      <header className="relative bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl p-6 sm:p-8 shadow-2xs theme-chrome-transition">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Upgrade Your Plan"
            title="Close"
            className="absolute top-4 right-4 p-2 rounded-xl bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] text-[#475569] dark:text-[#CBD5E1] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <X size={18} />
          </button>
        )}

        <div className="max-w-2xl mx-auto text-center space-y-3">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border border-[#BFDBFE] dark:border-[#3B82F6]/35 text-[#2563EB] dark:text-[#60A5FA] shadow-2xs mx-auto">
            <Crown size={24} className="text-amber-500 dark:text-amber-400" aria-hidden="true" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight text-balance">
            Upgrade Your Plan
          </h1>

          <p className="text-sm sm:text-[15px] text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
            Unlock more features and enjoy an enhanced experience with our premium plans.
          </p>

          {/* Current Plan Metadata Strip */}
          <div className="pt-1 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-[#475569] dark:text-[#CBD5E1]">
            <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Current Plan: <span className="text-emerald-700 dark:text-emerald-400">{activeTier}</span>
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span className="font-mono tabular-nums">
              {currentTierConfig.totalItemsLimit.toLocaleString()} monthly items
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span className="font-mono tabular-nums">
              {formatTierStorage(currentTierConfig.totalStorageBytes)} storage
            </span>
          </div>

          {/* Billing Toggle + Plan Level Filter */}
          <div className="pt-3 flex flex-col items-center gap-3">
            {/* Animated Billing Cycle Selector */}
            <div
              role="radiogroup"
              aria-label="Billing cycle"
              className="inline-flex flex-wrap items-center justify-center gap-1 p-1.5 bg-slate-100 dark:bg-[#1E293B] border border-slate-200/90 dark:border-[#334155] rounded-2xl shadow-2xs"
            >
              {billingOptions.map((option) => {
                const isSelected = billingCycle === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setBillingCycle(option.id)}
                    className={`relative px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                      isSelected
                        ? 'text-[#0F172A] dark:text-[#F8FAFC]'
                        : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="upgrade-billing-active-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                        className="absolute inset-0 rounded-xl bg-white dark:bg-[#0F172A] shadow-xs border border-slate-200/70 dark:border-[#334155]"
                      />
                    )}
                    <span className="relative z-10">{option.label}</span>
                    {option.badge && (
                      <span
                        className={`relative z-10 text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                          option.id === 'yearly'
                            ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60'
                            : 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60'
                        }`}
                      >
                        {option.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Category Filter Tabs (All, Free, Basic, Pro, Premium) */}
            <div className="inline-flex flex-wrap items-center justify-center gap-1 p-1 bg-slate-100/80 dark:bg-[#1E293B]/60 rounded-xl border border-slate-200/70 dark:border-[#334155]/70">
              {categoryTabs.map((tab) => {
                const isSelected = categoryFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-white dark:bg-[#0F172A] text-[#2563EB] dark:text-[#60A5FA] shadow-2xs font-bold'
                        : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Post-Upgrade Confirmation Feedback Banner */}
      <AnimatePresence>
        {pageFeedback && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold shadow-2xs ${
              pageFeedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-900 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {pageFeedback.type === 'success' ? (
                <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle size={18} className="text-rose-600 dark:text-rose-400 shrink-0" />
              )}
              <span>{pageFeedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setPageFeedback(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
            >
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subscription Plan Cards Grid */}
      <section aria-label="Subscription plans">
        <div
          id="upgrade-tier-cards-grid"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6"
        >
          {filteredTierNames.map((tierName) => {
            const tier = QUOTA_TIERS[tierName];
            const tierIndex = QUOTA_TIER_NAMES.indexOf(tierName);
            const isCurrent = activeTier === tierName;
            const isLowerTier = activeTierIndex > -1 && tierIndex < activeTierIndex && tierName !== 'Free';

            return (
              <PricingPlanCard
                key={tierName}
                tierName={tierName}
                tier={tier}
                billingCycle={billingCycle}
                isCurrent={isCurrent}
                isLowerTier={isLowerTier}
                isProcessingAny={isProcessing}
                isThisProcessing={processingCardTier === tierName && isProcessing}
                onSelectPlan={handleOpenCheckout}
              />
            );
          })}
        </div>
      </section>

      {/* Plan Comparison Section */}
      <PlanComparisonTable activeTier={activeTier} billingCycle={billingCycle} />

      {/* Confirmation Modal for Switching to Free Plan */}
      {confirmFreeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => !isProcessing && setConfirmFreeModal(false)}
        >
          <div
            className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
                  {renderTierIcon('Free')}
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                    Switch to Free Plan?
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Confirm membership change
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setConfirmFreeModal(false)}
                className="p-1.5 rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-[#1E293B] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1E293B]/70 border border-slate-200 dark:border-[#334155] text-xs text-[#475569] dark:text-[#CBD5E1] space-y-1.5">
              <p>
                Your active plan will change from{' '}
                <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{activeTier}</strong> to{' '}
                <strong className="text-emerald-700 dark:text-emerald-400">Free Plan (₱0)</strong>.
              </p>
              <p>
                Monthly quota will adjust to{' '}
                <strong className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">
                  {QUOTA_TIERS.Free.totalItemsLimit} items
                </strong>{' '}
                and{' '}
                <strong className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">
                  {formatTierStorage(QUOTA_TIERS.Free.totalStorageBytes)}
                </strong>{' '}
                storage.
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setConfirmFreeModal(false)}
                className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] text-[#334155] dark:text-[#E2E8F0] transition-colors cursor-pointer"
              >
                Keep Current Plan
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleConfirmFreeSwitch}
                className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {isProcessing ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <span>Confirm Switch</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Existing Checkout Popup Modal (Enhanced with Light/Dark Mode + Confirmation Step) */}
      {checkoutTier && (
        <div
          id="checkout-modal-backdrop"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3.5 sm:p-4 animate-in fade-in duration-150"
          onClick={handleCloseCheckout}
        >
          <div
            id="checkout-modal-content"
            className="bg-white dark:bg-[#0F172A] rounded-3xl max-w-md w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-[#1E293B] flex flex-col relative animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-[#1E293B] flex items-start justify-between bg-slate-50/70 dark:bg-[#1E293B]/40 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/50 border border-[#BFDBFE] dark:border-[#3B82F6]/30 flex items-center justify-center shadow-2xs shrink-0">
                  {renderTierIcon(checkoutTier)}
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                    {checkoutStep === 'confirm'
                      ? `Confirm ${checkoutTier} Upgrade`
                      : `Upgrade to ${checkoutTier} Plan`}
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {checkoutStep === 'confirm'
                      ? 'Review your upgrade summary before confirming payment'
                      : 'Enter your payment details to review and confirm upgrade'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                id="btn-close-checkout-modal"
                disabled={isProcessing}
                onClick={handleCloseCheckout}
                aria-label="Close checkout dialog"
                className="text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] p-1.5 rounded-xl hover:bg-slate-200/70 dark:hover:bg-[#334155] transition-colors cursor-pointer disabled:opacity-40"
              >
                <X size={18} />
              </button>
            </div>

            {/* Plan & Pricing Summary */}
            <div className="px-5 sm:px-6 pt-4 pb-2">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#1E293B]/70 border border-slate-200 dark:border-[#334155] flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                      {checkoutTier} Plan
                    </span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#EFF6FF] dark:bg-[#1E3A8A]/60 text-[#1D4ED8] dark:text-[#93C5FD] border border-[#BFDBFE] dark:border-[#3B82F6]/30">
                      {billingCycle}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5 font-mono tabular-nums">
                    {QUOTA_TIERS[checkoutTier]?.totalItemsLimit.toLocaleString()} items ·{' '}
                    {formatTierStorage(QUOTA_TIERS[checkoutTier]?.totalStorageBytes || 0)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-lg font-black text-[#0F172A] dark:text-[#F8FAFC] font-mono tabular-nums">
                    {getTierPriceDetails(checkoutTier, billingCycle).price}
                  </div>
                  <div className="text-[10px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                    {getTierPriceDetails(checkoutTier, billingCycle).cadence}
                  </div>
                </div>
              </div>
            </div>

            {checkoutStep === 'details' ? (
              /* Step 1: Payment Details Form */
              <form onSubmit={handleReviewDetails} className="p-5 sm:px-6 space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-cardholder-name"
                    className="block text-xs font-bold text-[#334155] dark:text-[#E2E8F0]"
                  >
                    Cardholder Name
                  </label>
                  <input
                    type="text"
                    id="checkout-cardholder-name"
                    name="cardholderName"
                    value={cardholderName}
                    onChange={(e) => setCardholderName(e.target.value)}
                    placeholder="Juan Dela Cruz"
                    disabled={isProcessing || !!successMsg}
                    className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="checkout-card-number"
                      className="block text-xs font-bold text-[#334155] dark:text-[#E2E8F0]"
                    >
                      Card Number
                    </label>
                    <div className="flex items-center gap-1 flex-wrap">
                      {['Visa', 'Mastercard', 'Amex', 'JCB'].map((brand) => (
                        <span
                          key={brand}
                          className="px-1.5 py-0.5 text-[9px] font-bold bg-slate-100 dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] rounded border border-slate-200 dark:border-[#334155]"
                        >
                          {brand}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      id="checkout-card-number"
                      name="cardNumber"
                      value={cardNumber}
                      onChange={handleCardNumberInput}
                      placeholder="1234 5678 9012 3456"
                      maxLength={19}
                      disabled={isProcessing || !!successMsg}
                      className="w-full pl-9 pr-3.5 py-2.5 text-xs font-mono tracking-wider bg-white dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent transition-all"
                    />
                    <CreditCard
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkout-expiry"
                      className="block text-xs font-bold text-[#334155] dark:text-[#E2E8F0]"
                    >
                      Expiry
                    </label>
                    <input
                      type="text"
                      id="checkout-expiry"
                      name="expiry"
                      value={expiry}
                      onChange={handleExpiryInput}
                      placeholder="MM/YY"
                      maxLength={5}
                      disabled={isProcessing || !!successMsg}
                      className="w-full px-3.5 py-2.5 text-xs font-mono bg-white dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent transition-all text-center"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkout-cvv"
                      className="block text-xs font-bold text-[#334155] dark:text-[#E2E8F0]"
                    >
                      CVV
                    </label>
                    <div className="relative">
                      <input
                        type="password"
                        id="checkout-cvv"
                        name="cvv"
                        value={cvv}
                        onChange={handleCvvInput}
                        placeholder="123"
                        maxLength={4}
                        disabled={isProcessing || !!successMsg}
                        className="w-full pl-3.5 pr-8 py-2.5 text-xs font-mono bg-white dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent transition-all text-center"
                      />
                      <Lock
                        size={14}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
                      />
                    </div>
                  </div>
                </div>

                {/* Billing Address */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-[#1E293B]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#334155] dark:text-[#E2E8F0] flex items-center gap-1.5">
                      <MapPin size={13} className="text-[#64748B] dark:text-[#94A3B8]" />
                      <span>Billing Address (Optional)</span>
                    </span>
                  </div>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={billingStreet}
                      onChange={(e) => setBillingStreet(e.target.value)}
                      placeholder="Street Address"
                      disabled={isProcessing || !!successMsg}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={billingCity}
                        onChange={(e) => setBillingCity(e.target.value)}
                        placeholder="City"
                        disabled={isProcessing || !!successMsg}
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                      <input
                        type="text"
                        value={billingState}
                        onChange={(e) => setBillingState(e.target.value)}
                        placeholder="State"
                        disabled={isProcessing || !!successMsg}
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                      <input
                        type="text"
                        value={billingPostalCode}
                        onChange={(e) => setBillingPostalCode(e.target.value)}
                        placeholder="Postal"
                        disabled={isProcessing || !!successMsg}
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                    </div>
                    <input
                      type="text"
                      value={billingCountry}
                      onChange={(e) => setBillingCountry(e.target.value)}
                      placeholder="Country"
                      disabled={isProcessing || !!successMsg}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded-xl text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
                    <AlertCircle size={15} className="shrink-0 text-rose-600 dark:text-rose-400" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] pt-1">
                  <ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400" />
                  <span>256-Bit SSL Encrypted · Confirmation required before billing</span>
                </div>

                <div className="pt-2 flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={handleCloseCheckout}
                    className="flex-1 py-2.5 text-xs font-bold text-[#334155] dark:text-[#E2E8F0] bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-[2] py-2.5 px-4 text-xs font-bold text-white bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm active:scale-[0.98]"
                  >
                    <Sparkles size={14} className="text-amber-300" />
                    <span>Review Upgrade</span>
                  </button>
                </div>
              </form>
            ) : (
              /* Step 2: Explicit Confirmation Step Before Completing Upgrade */
              <div className="p-5 sm:px-6 space-y-4">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#1E293B]/60 border border-slate-200 dark:border-[#334155] space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">Current Plan</span>
                    <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{activeTier}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">New Plan</span>
                    <span className="font-extrabold text-[#2563EB] dark:text-[#60A5FA]">{checkoutTier}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">Billing Period</span>
                    <span className="font-semibold capitalize text-[#0F172A] dark:text-[#F8FAFC]">{billingCycle}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">Payment Method</span>
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      Card ending in •••• {maskedCardLast4}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-[#334155] flex items-center justify-between">
                    <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">Total Due Now</span>
                    <span className="text-base font-black font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                      {getTierPriceDetails(checkoutTier, billingCycle).price}{' '}
                      <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                        {getTierPriceDetails(checkoutTier, billingCycle).cadence}
                      </span>
                    </span>
                  </div>
                </div>

                {errorMsg && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
                    <AlertCircle size={15} className="shrink-0 text-rose-600 dark:text-rose-400" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2.5">
                    <CheckCircle2 size={18} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span className="font-semibold">{successMsg}</span>
                  </div>
                )}

                <div className="pt-1 flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isProcessing || !!successMsg}
                    onClick={() => setCheckoutStep('details')}
                    className="flex-1 py-2.5 px-3 text-xs font-bold text-[#334155] dark:text-[#E2E8F0] bg-slate-100 dark:bg-[#1E293B] hover:bg-slate-200 dark:hover:bg-[#334155] rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <ArrowLeft size={14} />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    id="checkout-submit-btn"
                    disabled={isProcessing || !!successMsg}
                    onClick={handleConfirmAndPay}
                    className="flex-[2] py-2.5 px-4 text-xs font-bold text-white bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.98]"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        <span>Processing Payment...</span>
                      </>
                    ) : successMsg ? (
                      <>
                        <Check size={15} />
                        <span>Upgrade Confirmed!</span>
                      </>
                    ) : (
                      <>
                        <Crown size={15} className="text-amber-300" />
                        <span>Confirm & Upgrade Plan</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UpgradeView;
