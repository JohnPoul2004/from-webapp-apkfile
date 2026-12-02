import React, { useState, useEffect } from 'react';
import { Compass, Sparkles, ArrowRight, CheckCircle2, X } from 'lucide-react';

interface GetStartedTourCardProps {
  onStartTour: () => void;
  isDarkMode?: boolean;
}

export const GetStartedTourCard: React.FC<GetStartedTourCardProps> = ({
  onStartTour,
  isDarkMode = false
}) => {
  const [isDismissed, setIsDismissed] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    try {
      const completed = localStorage.getItem('dmm_get_started_tour_completed');
      if (completed === 'true') {
        setIsCompleted(true);
      }
    } catch {}
  }, []);

  if (isDismissed) return null;

  return (
    <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-blue-50/90 via-indigo-50/70 to-purple-50/80 dark:from-blue-950/30 dark:via-indigo-950/20 dark:to-purple-950/30 border border-blue-200/80 dark:border-blue-900/40 p-5 sm:p-7 shadow-sm font-['Montserrat',sans-serif] text-slate-900 dark:text-[#F8FAFC]">
      {/* Background ambient glow shapes */}
      <div className="absolute -right-10 -top-10 w-44 h-44 bg-blue-400/10 dark:bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute right-1/4 -bottom-12 w-36 h-36 bg-purple-400/10 dark:bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#2563EB] dark:bg-[#3B82F6] text-white flex items-center justify-center shrink-0 shadow-md">
            <Compass size={26} className="animate-pulse" />
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                Onboarding Guide
              </span>
              {isCompleted && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 size={13} />
                  <span>Tour Completed</span>
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
              Get Started Tour
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
              Explore the platform and learn how to use its features with a quick guided tour.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
          <button
            type="button"
            onClick={onStartTour}
            className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-98 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer min-h-[40px]"
          >
            <Sparkles size={15} />
            <span>{isCompleted ? 'Restart Tour' : 'Start Tour'}</span>
            <ArrowRight size={14} />
          </button>

          <button
            type="button"
            onClick={() => setIsDismissed(true)}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-white/60 dark:hover:bg-[#1E293B] transition-colors cursor-pointer"
            title="Dismiss card"
            aria-label="Dismiss card"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default GetStartedTourCard;
