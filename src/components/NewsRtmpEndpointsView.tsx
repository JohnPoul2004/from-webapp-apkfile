import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Copy, Globe, Radio } from 'lucide-react';

interface BroadcastEndpointItem {
  id: string;
  label: string;
  value: string;
  hasAnotherWidgetBadge?: boolean;
  isPrimaryUrl?: boolean;
  copiedMessage: string;
}

const BROADCAST_ENDPOINTS: BroadcastEndpointItem[] = [
  {
    id: 'livestream-url',
    label: 'Copy Livestream URL',
    value: 'rtmp://a.rtmp.youtube.com/live2',
    isPrimaryUrl: true,
    copiedMessage: 'Copied RTMP URL to clipboard'
  },
  {
    id: 'replace-social-media',
    label: 'Replace Social Media',
    value: 'gj8t-zfbr-qs7s-s29b-3xja',
    copiedMessage: 'Copied Replace Social Media key to clipboard'
  },
  {
    id: 'balita-sunday',
    label: 'Balita Pambansang Sunday',
    value: 'vrat-s74g-rupv-hk6c-12jj',
    copiedMessage: 'Copied Balita Pambansang Sunday key to clipboard'
  },
  {
    id: 'balita-hapon',
    label: 'Balita Pambansang sa Hapon',
    value: '384x-1b6p-e44r-ks48-91g5',
    hasAnotherWidgetBadge: true,
    copiedMessage: 'Copied Balita Pambansang sa Hapon key to clipboard'
  },
  {
    id: 'balitang-xp',
    label: 'Balitang XP',
    value: 'kszb-w229-rjr2-myar-61zw',
    hasAnotherWidgetBadge: true,
    copiedMessage: 'Copied Balitang XP key to clipboard'
  },
  {
    id: 'palakasang-balita',
    label: 'Palakasang Balita',
    value: 'be56-pyts-d2g6-x8sx-d9ed',
    hasAnotherWidgetBadge: true,
    copiedMessage: 'Copied Palakasang Balita key to clipboard'
  },
  {
    id: 'balita-tanghali',
    label: 'Balita Pambansang sa Tanghali',
    value: 'vsdb-4yfw-zu7m-022m-8v98',
    hasAnotherWidgetBadge: true,
    copiedMessage: 'Copied Balita Pambansang sa Tanghali key to clipboard'
  },
  {
    id: 'solo-parent',
    label: 'Solo Parent',
    value: '3amy-v51u-4zgu-vsjp-2140',
    copiedMessage: 'Copied Solo Parent key to clipboard'
  },
  {
    id: 'standby-mode',
    label: 'Standby Mode (for Woman, Wife, Widow and Maid)',
    value: 'qv3u-g26f-bfj7-e51h-ep77',
    hasAnotherWidgetBadge: true,
    copiedMessage: 'Copied Standby Mode (for Woman, Wife, Widow and Maid) key to clipboard'
  }
];

interface NewsRtmpEndpointsViewProps {
  isConnected: boolean;
  onToggleConnection: () => void;
  onReturnToDashboard: () => void;
}

export const NewsRtmpEndpointsView: React.FC<NewsRtmpEndpointsViewProps> = ({
  isConnected,
  onToggleConnection,
  onReturnToDashboard
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async (endpoint: BroadcastEndpointItem) => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(endpoint.value);
      } else {
        const tempInput = document.createElement('textarea');
        tempInput.value = endpoint.value;
        tempInput.setAttribute('readonly', '');
        tempInput.style.position = 'fixed';
        tempInput.style.opacity = '0';
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setCopiedId(endpoint.id);
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId(null);
      }, 2000);
    } catch (err) {
      console.error('Failed to copy RTMP endpoint value:', err);
    }
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-slate-50 dark:bg-[#0f141c] text-slate-900 dark:text-slate-100 rounded-2xl theme-chrome-transition">
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10 space-y-6">
        {/* Broadcast Control Header Card */}
        <header className="bg-white dark:bg-[#171f2b] border border-slate-200 dark:border-[#263244] rounded-2xl px-5 py-7 sm:px-8 sm:py-9 shadow-[0_8px_24px_rgba(15,23,42,0.06)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.32)] text-center space-y-5 theme-chrome-transition">
          <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl bg-emerald-50 dark:bg-emerald-500/12 border border-emerald-200 dark:border-emerald-400/25 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center shadow-[0_0_24px_rgba(16,185,129,0.12)] dark:shadow-[0_0_28px_rgba(16,185,129,0.14)] theme-chrome-transition">
            <Globe size={32} strokeWidth={1.9} />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-[#101722] border border-slate-200 dark:border-[#263244] text-[11px] font-bold uppercase tracking-[0.14em] text-slate-700 dark:text-slate-200 whitespace-nowrap theme-chrome-transition">
                <Radio size={13} className="text-sky-600 dark:text-sky-400 shrink-0" />
                <span>RTMP BROADCAST STREAM</span>
              </span>

              <button
                type="button"
                onClick={onToggleConnection}
                aria-pressed={isConnected}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 min-h-[32px] rounded-full text-[11px] font-extrabold uppercase tracking-[0.12em] theme-chrome-transition transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:focus-visible:ring-emerald-400 ${
                  isConnected
                    ? 'bg-emerald-50 border border-emerald-300 text-emerald-800 hover:bg-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.14)] dark:bg-emerald-500/15 dark:border-emerald-400/45 dark:text-emerald-300 dark:hover:bg-emerald-500/25 dark:shadow-[0_0_18px_rgba(16,185,129,0.2)]'
                    : 'bg-slate-100 border border-slate-300 text-slate-600 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:border-slate-600/60 dark:text-slate-300 dark:hover:bg-slate-700/80'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full transition-all ${
                    isConnected
                      ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)] dark:bg-emerald-400 dark:shadow-[0_0_10px_#34d399]'
                      : 'bg-slate-400 dark:bg-slate-500'
                  }`}
                />
                <span>{isConnected ? 'CONNECTED' : 'OFFLINE'}</span>
              </button>
            </div>

            <h1 className="font-broadcast-display text-2xl sm:text-3xl lg:text-4xl font-normal uppercase tracking-[0.04em] text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
              News RTMP &amp; Broadcast Endpoints
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl mx-auto font-medium leading-relaxed">
              Real-time RTMP stream endpoints and social media replacement keys for live broadcasts and multi-platform distribution.
            </p>
          </div>
        </header>

        {/* Primary Ingest Server URL + Channel Stream Keys Grid */}
        <section aria-label="Broadcast Endpoints and Stream Keys" className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {BROADCAST_ENDPOINTS.map((endpoint) => {
            const isCopied = copiedId === endpoint.id;
            const inputId = `rtmp-endpoint-${endpoint.id}`;

            return (
              <div
                key={endpoint.id}
                className={`bg-white dark:bg-[#171f2b] border border-slate-200 dark:border-[#263244] hover:border-slate-300 dark:hover:border-[#364761] rounded-2xl p-4 sm:p-5 shadow-[0_4px_14px_rgba(15,23,42,0.05)] dark:shadow-[0_6px_20px_rgba(0,0,0,0.22)] theme-chrome-transition flex flex-col justify-between gap-3 ${
                  endpoint.isPrimaryUrl ? 'md:col-span-2' : ''
                }`}
              >
                {/* Title & Optional Widget Badge */}
                <div className="flex items-start justify-between gap-3">
                  <label
                    htmlFor={inputId}
                    className="text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.06em] text-slate-800 dark:text-slate-100 leading-snug break-words min-w-0"
                  >
                    {endpoint.label}
                  </label>

                  {endpoint.hasAnotherWidgetBadge && (
                    <span className="shrink-0 whitespace-nowrap inline-flex items-center px-2.5 py-0.5 rounded-md bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-400/35 text-[10px] font-extrabold uppercase tracking-[0.08em] text-sky-700 dark:text-sky-300 theme-chrome-transition">
                      ANOTHER WIDGET
                    </span>
                  )}
                </div>

                {/* Recessed Read-Only Input + Tactile Copy Button */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <input
                      id={inputId}
                      type="text"
                      readOnly
                      value={endpoint.value}
                      onFocus={(e) => e.currentTarget.select()}
                      aria-label={endpoint.label}
                      className="w-full min-w-0 min-h-[44px] px-3.5 py-2.5 bg-slate-50 dark:bg-[#0b1017] border border-slate-300 dark:border-[#222e40] focus:border-sky-500 dark:focus:border-sky-400/70 focus:outline-none rounded-xl font-broadcast-mono text-xs sm:text-[13px] font-medium tracking-[0.02em] text-slate-900 dark:text-slate-100 select-all cursor-text shadow-[inset_0_1px_3px_rgba(15,23,42,0.08)] dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)] truncate theme-chrome-transition"
                    />

                    <button
                      type="button"
                      onClick={() => void handleCopy(endpoint)}
                      title={`Copy ${endpoint.label}`}
                      aria-label={`Copy ${endpoint.label}`}
                      className={`shrink-0 min-h-[44px] min-w-[44px] px-3.5 sm:px-4 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-[0.06em] theme-chrome-transition transition-all duration-150 cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:focus-visible:ring-emerald-400 ${
                        isCopied
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.14)] dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/55 dark:shadow-[0_0_16px_rgba(16,185,129,0.2)]'
                          : 'bg-slate-900 hover:bg-slate-800 text-white border border-slate-900 dark:bg-[#222e40] dark:hover:bg-[#2c3b52] dark:text-slate-100 dark:border-[#344660] shadow-xs'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check size={15} className="text-emerald-600 dark:text-emerald-300 shrink-0" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={15} className="shrink-0" />
                          <span className="hidden sm:inline">Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  {isCopied && (
                    <p
                      role="status"
                      aria-live="polite"
                      className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 pt-0.5"
                    >
                      <Check size={12} className="shrink-0" />
                      <span>{endpoint.copiedMessage}</span>
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {/* Bottom Navigation Footer */}
        <footer className="pt-4 border-t border-slate-200 dark:border-[#263244] flex items-center justify-center theme-chrome-transition">
          <button
            type="button"
            onClick={onReturnToDashboard}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-white dark:text-[#0f141c] rounded-xl text-xs sm:text-sm font-extrabold uppercase tracking-[0.06em] shadow-sm theme-chrome-transition transition-all duration-150 cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
          >
            <ArrowLeft size={16} className="shrink-0" />
            <span>Return to Dashboard</span>
          </button>
        </footer>
      </div>
    </div>
  );
};

export default NewsRtmpEndpointsView;
