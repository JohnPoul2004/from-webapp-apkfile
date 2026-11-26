import React, { useState, useEffect, useCallback } from 'react';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  X,
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Custom event name for manual toggle/simulation
const TOGGLE_OFFLINE_EVENT = 'applet:toggle-offline-simulation';

export function triggerOfflineSimulation(forceOffline?: boolean) {
  window.dispatchEvent(
    new CustomEvent(TOGGLE_OFFLINE_EVENT, {
      detail: { forceOffline }
    })
  );
}

export interface NetworkStatus {
  isOnline: boolean;
  isSimulatedOffline: boolean;
  isChecking: boolean;
  lastOfflineAt: Date | null;
  toggleSimulation: () => void;
  checkConnection: () => Promise<boolean>;
}

export function useNetworkStatus(): NetworkStatus {
  const [isBrowserOnline, setIsBrowserOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });
  const [isSimulatedOffline, setIsSimulatedOffline] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [lastOfflineAt, setLastOfflineAt] = useState<Date | null>(null);

  useEffect(() => {
    const handleOnline = () => {
      setIsBrowserOnline(true);
    };

    const handleOffline = () => {
      setIsBrowserOnline(false);
      setLastOfflineAt(new Date());
    };

    const handleCustomToggle = (e: Event) => {
      const customEvent = e as CustomEvent<{ forceOffline?: boolean }>;
      if (typeof customEvent.detail?.forceOffline === 'boolean') {
        setIsSimulatedOffline(customEvent.detail.forceOffline);
      } else {
        setIsSimulatedOffline((prev) => !prev);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener(TOGGLE_OFFLINE_EVENT, handleCustomToggle);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener(TOGGLE_OFFLINE_EVENT, handleCustomToggle);
    };
  }, []);

  const isOnline = isBrowserOnline && !isSimulatedOffline;

  useEffect(() => {
    if (!isOnline && !lastOfflineAt) {
      setLastOfflineAt(new Date());
    } else if (isOnline) {
      setLastOfflineAt(null);
    }
  }, [isOnline, lastOfflineAt]);

  const toggleSimulation = useCallback(() => {
    setIsSimulatedOffline((prev) => !prev);
  }, []);

  const checkConnection = useCallback(async (): Promise<boolean> => {
    setIsChecking(true);
    try {
      if (isSimulatedOffline) {
        // If user is in simulated mode, testing connection resets simulation
        await new Promise((r) => setTimeout(r, 600));
        setIsSimulatedOffline(false);
        setIsChecking(false);
        return true;
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        await new Promise((r) => setTimeout(r, 500));
        setIsChecking(false);
        return false;
      }

      // Check real network connectivity
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      // Lightweight ping to check real transport connectivity
      await fetch(window.location.origin + '/?ping=' + Date.now(), {
        method: 'HEAD',
        cache: 'no-store',
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      setIsBrowserOnline(true);
      setIsChecking(false);
      return true;
    } catch {
      setIsChecking(false);
      // Still offline
      return false;
    }
  }, [isSimulatedOffline]);

  return {
    isOnline,
    isSimulatedOffline,
    isChecking,
    lastOfflineAt,
    toggleSimulation,
    checkConnection
  };
}

interface OfflineToastProps {
  onNavigateToHelp?: () => void;
}

export const OfflineToast: React.FC<OfflineToastProps> = ({ onNavigateToHelp }) => {
  const {
    isOnline,
    isSimulatedOffline,
    isChecking,
    lastOfflineAt,
    toggleSimulation,
    checkConnection
  } = useNetworkStatus();

  const [hasBeenOffline, setHasBeenOffline] = useState(false);
  const [showRestoredNotice, setShowRestoredNotice] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [checkResult, setCheckResult] = useState<'success' | 'failed' | null>(null);

  // When connection drops
  useEffect(() => {
    if (!isOnline) {
      setHasBeenOffline(true);
      setIsDismissed(false);
      setShowRestoredNotice(false);
    } else if (hasBeenOffline && isOnline) {
      // Reconnected! Show brief restored notice
      setShowRestoredNotice(true);
      setIsDismissed(false);
      const timer = setTimeout(() => {
        setShowRestoredNotice(false);
        setHasBeenOffline(false);
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [isOnline, hasBeenOffline]);

  // Handle ESC key to dismiss toast
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDismissed) {
        setIsDismissed(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDismissed]);

  const handleManualCheck = async () => {
    const success = await checkConnection();
    setCheckResult(success ? 'success' : 'failed');
    setTimeout(() => setCheckResult(null), 3000);
  };

  const elapsedMinutes = lastOfflineAt
    ? Math.max(1, Math.round((Date.now() - lastOfflineAt.getTime()) / 60000))
    : null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 sm:bottom-6 z-[90] flex justify-center sm:justify-end sm:px-6 px-3">
      <AnimatePresence>
        {/* 1. Offline Mode Toast Banner */}
        {!isOnline && !isDismissed && (
          <motion.div
            key="offline-toast"
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="pointer-events-auto w-full max-w-md bg-zinc-950 text-white rounded-2xl border border-amber-500/40 shadow-2xl overflow-hidden backdrop-blur-md"
            role="alert"
            aria-live="assertive"
          >
            {/* Top Amber Status Bar */}
            <div className="h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 w-full" />

            <div className="p-4 sm:p-4.5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5 relative">
                    <WifiOff size={20} />
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500" />
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-black text-white">
                        Offline Mode Active
                      </h4>
                      {isSimulatedOffline ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          Simulated
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-800 text-zinc-400 border border-zinc-700">
                          No Internet
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      You are disconnected from the network. Content is being served from local storage; changes will sync once back online.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsDismissed(true)}
                  className="w-7 h-7 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 flex items-center justify-center transition cursor-pointer shrink-0"
                  aria-label="Dismiss offline banner"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Status & Diagnostics Row */}
              <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  <span>
                    Local cache ready
                    {elapsedMinutes && elapsedMinutes > 1 ? ` (${elapsedMinutes}m ago)` : ''}
                  </span>
                </div>

                {checkResult === 'failed' && (
                  <span className="text-rose-400 font-bold flex items-center gap-1">
                    <AlertTriangle size={12} /> Still offline
                  </span>
                )}
                {checkResult === 'success' && (
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 size={12} /> Reconnected!
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleManualCheck}
                  disabled={isChecking}
                  className="flex-1 py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer min-h-[36px] disabled:opacity-50"
                >
                  <RefreshCw size={13} className={isChecking ? 'animate-spin text-amber-400' : ''} />
                  <span>{isChecking ? 'Checking...' : 'Check Connection'}</span>
                </button>

                {isSimulatedOffline ? (
                  <button
                    type="button"
                    onClick={toggleSimulation}
                    className="py-2 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold text-xs transition cursor-pointer min-h-[36px]"
                    title="Disable simulated offline mode"
                  >
                    Resume Online
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={toggleSimulation}
                    className="py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-bold text-xs transition cursor-pointer min-h-[36px]"
                    title="Simulate offline mode for testing"
                  >
                    Test Offline
                  </button>
                )}

                {onNavigateToHelp && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsDismissed(true);
                      onNavigateToHelp();
                    }}
                    className="py-2 px-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center gap-1 transition cursor-pointer min-h-[36px]"
                    title="View Exception Handling & Offline Guide in Help"
                  >
                    <span>Help Guide</span>
                    <ArrowRight size={12} />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* 2. Reconnected / Back Online Success Toast */}
        {showRestoredNotice && (
          <motion.div
            key="online-restored-toast"
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="pointer-events-auto w-full max-w-md bg-zinc-950 text-white rounded-2xl border border-emerald-500/40 shadow-2xl overflow-hidden backdrop-blur-md"
            role="status"
            aria-live="polite"
          >
            <div className="h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 w-full" />
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <Wifi size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-black text-white flex items-center gap-1.5">
                    <span>Back Online!</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  </h4>
                  <p className="text-xs text-zinc-400">
                    Connection restored. Real-time cloud sync and all features are operational.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowRestoredNotice(false)}
                className="w-7 h-7 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>
          </motion.div>
        )}

        {/* 3. Minimized Floating Badge if Dismissed while Offline */}
        {!isOnline && isDismissed && (
          <motion.button
            key="offline-minimized-badge"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            onClick={() => setIsDismissed(false)}
            className="pointer-events-auto px-3.5 py-2 rounded-full bg-zinc-950 text-amber-400 border border-amber-500/50 shadow-xl flex items-center gap-2 text-xs font-bold hover:bg-zinc-900 transition cursor-pointer"
            title="Click to expand Offline Mode Toast"
          >
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <WifiOff size={14} />
            <span>Offline Mode</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};
