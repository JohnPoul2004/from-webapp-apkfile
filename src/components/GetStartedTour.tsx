import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Compass,
  Plus,
  Layers,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  X,
  CheckCircle2,
  Film
} from 'lucide-react';

export interface GetStartedTourProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSection?: (section: any) => void;
  onTriggerCreate?: () => void;
  isDarkMode?: boolean;
}

interface TourStep {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: React.FC<{ size?: number; className?: string }>;
  targetLabel: string;
  highlightTag: string;
  tips: string[];
  actionBtnText?: string;
  accentColor: string;
}

export const GetStartedTour: React.FC<GetStartedTourProps> = ({
  isOpen,
  onClose,
  onSelectSection,
  onTriggerCreate,
  isDarkMode = false
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  const steps: TourStep[] = [
    {
      id: 'welcome',
      title: 'Welcome to Your Creator Dashboard',
      subtitle: 'Real-time hub for all your channels and multimedia content',
      description:
        'Manage, publish, and track engagement across entertainment broadcasts, breaking news, curated photo galleries, community polls, and interactive quizzes all in one unified workspace.',
      icon: Compass,
      targetLabel: 'Main Workspace',
      highlightTag: 'Overview',
      tips: [
        'Live engagement metrics for reactions, shares, and analytics',
        'Built-in resource quotas with real-time Firestore synchronization',
        'Instant Light and Dark mode toggle at the top navigation'
      ],
      accentColor: 'from-blue-500/25 to-indigo-500/25 text-blue-600 dark:text-blue-400'
    },
    {
      id: 'navigation',
      title: 'Primary Dashboard Navigation',
      subtitle: 'Seamlessly switch channels, feeds, and tools',
      description:
        'Use the sidebar navigation on desktop (or menu drawer on mobile & tablet) to jump between primary sections: Home, Entertainment, Replay, Coding, News, and Settings.',
      icon: Layers,
      targetLabel: 'Sidebar & Channel Hub',
      highlightTag: 'Navigation',
      tips: [
        'Explore Entertainment, Replay, Coding, and News channels',
        'Use the top navigation tab bar to browse Videos, Shorts, Showbiz News, Photos, Polls, Quiz, and Products',
        'Review resource limits anytime to stay ahead of tier capacity'
      ],
      accentColor: 'from-amber-500/25 to-orange-500/25 text-amber-600 dark:text-amber-400'
    },
    {
      id: 'subtabs',
      title: 'Content Category Tabs',
      subtitle: 'Media, Articles, Galleries, Polls, Quiz, and Products',
      description:
        'Use the horizontal navigation tab bar at the top of the workspace to switch between Videos, Shorts, Showbiz News, Photos, Polls, Quiz, and Products.',
      icon: Film,
      targetLabel: 'Category Tab Bar',
      highlightTag: 'Media Formats',
      tips: [
        'Media: Supports YouTube, Vimeo, Dailymotion, and direct video files',
        'Galleries: Multi-image collections with scroll & slideshow modes',
        'Polls & Quizzes: Live community voting and instant scoring'
      ],
      accentColor: 'from-emerald-500/25 to-teal-500/25 text-emerald-600 dark:text-emerald-400'
    },
    {
      id: 'create',
      title: "The 'Create' Action Button",
      subtitle: 'Publish new items with AI assistance & instant preview',
      description:
        "The primary 'Create' button is located in the top action toolbar across all channels. Tap it to launch the rich Creation Modal equipped with Gemini AI descriptions, cover image upload, and visibility settings.",
      icon: Plus,
      targetLabel: 'Primary Create Button',
      highlightTag: 'Create Content',
      tips: [
        'AI Assistance: Generate engaging summaries with one click',
        'Visibility Controls: Publish as Public, Unlisted, or Private',
        'Safety & Trash: Soft-delete with 100-day restore protection'
      ],
      accentColor: 'from-rose-500/25 to-pink-500/25 text-rose-600 dark:text-rose-400'
    },
    {
      id: 'ready',
      title: "You're Ready to Create!",
      subtitle: 'Take your network to the next level',
      description:
        'You can revisit this quick tour anytime from the Help section or dashboard header. Start by publishing your first post or exploring the channel analytics.',
      icon: Sparkles,
      targetLabel: 'Get Started',
      highlightTag: 'Complete',
      tips: [
        'Need assistance? Head over to the Help tab for complete video guides',
        'Check out Quota & Upgrades to unlock higher limits and premium features'
      ],
      accentColor: 'from-violet-500/25 to-purple-500/25 text-violet-600 dark:text-violet-400'
    }
  ];

  const currentStep = steps[currentStepIndex];

  useEffect(() => {
    if (isOpen) {
      setCurrentStepIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleFinishTour();
      } else if (e.key === 'ArrowRight') {
        if (currentStepIndex < steps.length - 1) {
          setCurrentStepIndex((prev) => prev + 1);
        }
      } else if (e.key === 'ArrowLeft') {
        if (currentStepIndex > 0) {
          setCurrentStepIndex((prev) => prev - 1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentStepIndex, steps.length]);

  const handleFinishTour = () => {
    try {
      localStorage.setItem('dmm_get_started_tour_completed', 'true');
    } catch {}
    onClose();
  };

  const handleNext = () => {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      handleFinishTour();
    }
  };

  const handleBack = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  };

  if (!isOpen) return null;

  const StepIcon = currentStep.icon;
  const progressPercentage = Math.round(((currentStepIndex + 1) / steps.length) * 100);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-6 overflow-y-auto font-['Montserrat',sans-serif]">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={handleFinishTour}
          className="fixed inset-0 bg-slate-950/75 backdrop-blur-md cursor-pointer"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ type: 'spring', damping: 26, stiffness: 320 }}
          className="relative w-full max-w-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-3xl shadow-2xl overflow-hidden z-10 my-auto flex flex-col text-slate-900 dark:text-[#F8FAFC]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header Banner */}
          <div className="relative h-24 sm:h-28 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-950 p-4 sm:p-6 flex items-center justify-between overflow-hidden">
            <div className="absolute -right-8 -top-8 w-36 h-36 bg-white/5 rounded-full blur-xl pointer-events-none" />
            <div className="absolute left-1/3 -bottom-10 w-32 h-32 bg-blue-500/10 rounded-full blur-lg pointer-events-none" />

            <div className="relative z-10 flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-center text-white shadow-inner">
                <StepIcon size={22} className="animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/20 text-white backdrop-blur-sm">
                    {currentStep.highlightTag}
                  </span>
                  <span className="text-slate-300 text-xs font-semibold tabular-nums">
                    Step {currentStepIndex + 1} of {steps.length} ({progressPercentage}%)
                  </span>
                </div>
                <h3 className="text-white font-bold text-sm sm:text-base leading-tight mt-0.5">
                  Get Started Tour
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={handleFinishTour}
              className="relative z-10 p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
              title="Close tour"
              aria-label="Close tour"
            >
              <X size={18} />
            </button>
          </div>

          {/* Progress Bar Line */}
          <div className="w-full h-1 bg-slate-100 dark:bg-[#1E293B]">
            <div
              className="h-full bg-[#2563EB] dark:bg-[#60A5FA] transition-all duration-300"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>

          {/* Body Content */}
          <div className="p-5 sm:p-7 space-y-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep.id}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div>
                  <h4 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                    {currentStep.title}
                  </h4>
                  <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-1">
                    {currentStep.subtitle}
                  </p>
                </div>

                <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-[#1E293B]/50 border border-slate-200/80 dark:border-[#334155] text-xs sm:text-sm text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
                  {currentStep.description}
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Key Highlights & Tips
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {currentStep.tips.map((tip, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-[#0B1120] p-3 rounded-xl border border-slate-200/70 dark:border-[#1E293B]"
                      >
                        <CheckCircle2
                          size={15}
                          className="text-emerald-500 shrink-0 mt-0.5"
                        />
                        <span className="font-medium">{tip}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {currentStepIndex === steps.length - 1 && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 font-semibold text-center">
                    🎉 You have completed the Get Started Tour! You are all set to build and manage your content.
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Footer Controls */}
          <div className="p-4 sm:p-6 bg-slate-50 dark:bg-[#0B1120] border-t border-slate-200 dark:border-[#1E293B] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-1.5">
              {steps.map((s, idx) => {
                const isActive = idx === currentStepIndex;
                const isPast = idx < currentStepIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setCurrentStepIndex(idx)}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'w-7 bg-slate-900 dark:bg-white'
                        : isPast
                        ? 'w-2 bg-slate-400 dark:bg-slate-600'
                        : 'w-2 bg-slate-200 dark:bg-slate-800'
                    }`}
                    title={`Step ${idx + 1}`}
                    aria-label={`Step ${idx + 1}`}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={handleFinishTour}
                className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer min-h-[38px]"
              >
                Skip Tour
              </button>

              {currentStepIndex > 0 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1E293B] border border-slate-200 dark:border-[#334155] transition-all flex items-center gap-1.5 cursor-pointer min-h-[38px]"
                >
                  <ArrowLeft size={14} />
                  <span>Back</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleNext}
                className="flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-blue-800 text-white transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer min-h-[38px] active:scale-98"
              >
                <span>
                  {currentStepIndex === steps.length - 1 ? 'Got it, let’s go!' : 'Next'}
                </span>
                {currentStepIndex < steps.length - 1 && <ArrowRight size={14} />}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default GetStartedTour;
