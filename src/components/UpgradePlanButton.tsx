import React, { useEffect, useRef, useState } from 'react';
import { Crown, Loader2, Sparkles } from 'lucide-react';

export interface UpgradePlanButtonProps {
  onClick: () => void | Promise<void>;
  loading?: boolean;
  disabled?: boolean;
  fullWidthOnMobile?: boolean;
  icon?: 'crown' | 'sparkles';
  size?: 'sm' | 'md';
  className?: string;
  id?: string;
  ariaLabel?: string;
  transitionDelayMs?: number;
}

export const UpgradePlanButton: React.FC<UpgradePlanButtonProps> = ({
  onClick,
  loading = false,
  disabled = false,
  fullWidthOnMobile = true,
  icon = 'crown',
  size = 'md',
  className = '',
  id,
  ariaLabel = 'Upgrade Plan',
  transitionDelayMs = 150
}) => {
  const [internalProcessing, setInternalProcessing] = useState(false);
  const processingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const isBusy = loading || internalProcessing;
  const isDisabled = disabled || isBusy;

  const handleClick = async () => {
    if (isDisabled || processingRef.current) return;

    processingRef.current = true;
    setInternalProcessing(true);

    try {
      if (transitionDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, transitionDelayMs));
        if (!mountedRef.current) return;
      }
      await Promise.resolve(onClick());
    } finally {
      processingRef.current = false;
      if (mountedRef.current) {
        setInternalProcessing(false);
      }
    }
  };

  const iconSize = size === 'sm' ? 14 : 15;
  const sizeClasses =
    size === 'sm'
      ? 'px-3.5 py-2 text-xs min-h-[38px]'
      : 'px-4 py-2.5 sm:py-2 text-xs sm:text-[13px] min-h-[42px] sm:min-h-[38px]';

  const responsiveWidthClass = fullWidthOnMobile ? 'w-full sm:w-auto' : '';

  const IconComponent = icon === 'sparkles' ? Sparkles : Crown;

  return (
    <button
      type="button"
      id={id}
      onClick={handleClick}
      disabled={isDisabled}
      aria-busy={isBusy}
      aria-label={isBusy ? 'Processing upgrade navigation' : ariaLabel}
      title={isBusy ? 'Processing...' : 'Upgrade Plan'}
      className={[
        'group inline-flex items-center justify-center gap-2 rounded-xl font-bold tracking-tight whitespace-nowrap select-none shrink-0',
        'transition-all duration-150 ease-out touch-manipulation',
        'text-white bg-gradient-to-r from-[#2563EB] via-[#3B5BDB] to-[#4F46E5]',
        'hover:from-[#1D4ED8] hover:via-[#364FC7] hover:to-[#4338CA] hover:brightness-105',
        'dark:from-[#3B82F6] dark:via-[#4F46E5] dark:to-[#6366F1]',
        'dark:hover:from-[#60A5FA] dark:hover:via-[#6366F1] dark:hover:to-[#818CF8]',
        'border border-[#1D4ED8]/25 dark:border-[#93C5FD]/30',
        'shadow-sm hover:shadow-md hover:shadow-blue-600/25',
        'dark:shadow-md dark:shadow-indigo-950/60 dark:hover:shadow-lg dark:hover:shadow-blue-500/25',
        'active:scale-[0.97]',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-white',
        'dark:focus-visible:ring-[#60A5FA] dark:focus-visible:ring-offset-[#0F172A]',
        isBusy
          ? 'cursor-wait opacity-90 active:scale-100'
          : disabled
          ? 'cursor-not-allowed opacity-50 active:scale-100'
          : 'cursor-pointer',
        sizeClasses,
        responsiveWidthClass,
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {isBusy ? (
        <>
          <Loader2 size={iconSize} className="animate-spin text-white shrink-0" aria-hidden="true" />
          <span>Processing...</span>
        </>
      ) : (
        <>
          <IconComponent
            size={iconSize}
            className="text-amber-300 dark:text-amber-200 shrink-0 transition-transform duration-150 group-hover:scale-110"
            aria-hidden="true"
          />
          <span>Upgrade Plan</span>
        </>
      )}
    </button>
  );
};

export default UpgradePlanButton;
