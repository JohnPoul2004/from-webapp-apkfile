import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Volume2,
  VolumeX,
  Bell,
  CheckCircle2,
  Clock,
  Sparkles,
  Zap,
  Sliders,
  Maximize2,
  Minimize2,
  Flame,
  Coffee,
  Check,
  History,
  Trash2,
  RefreshCw,
  Hash,
  Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type InputMode = 'hhmmss' | 'number';
type NumberUnit = 'seconds' | 'minutes' | 'hours';
type TimerMode = 'countdown' | 'stopwatch';

interface TimerSession {
  id: string;
  durationSeconds: number;
  completedAt: string;
  mode: TimerMode;
  label: string;
}

export function TimerView() {
  // Timer Mode: Countdown or Stopwatch
  const [timerMode, setTimerMode] = useState<TimerMode>('countdown');

  // Input mode: HH:MM:SS or Number
  const [inputMode, setInputMode] = useState<InputMode>('hhmmss');
  const [numberUnit, setNumberUnit] = useState<NumberUnit>('seconds');

  // HH:MM:SS individual inputs
  const [hours, setHours] = useState<number>(0);
  const [minutes, setMinutes] = useState<number>(5);
  const [seconds, setSeconds] = useState<number>(0);

  // Number direct input
  const [numericValue, setNumericValue] = useState<string>('300');

  // Formatted string input (e.g. "00:05:00")
  const [formattedString, setFormattedString] = useState<string>('00:05:00');

  // Active running state
  const [totalInitialSeconds, setTotalInitialSeconds] = useState<number>(300);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(300);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  // Stopwatch state
  const [stopwatchSeconds, setStopwatchSeconds] = useState<number>(0);
  const [laps, setLaps] = useState<number[]>([]);

  // Sound & notification settings
  const [isSoundEnabled, setIsSoundEnabled] = useState<boolean>(true);
  const [isTickSoundEnabled, setIsTickSoundEnabled] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Completed sessions history
  const [sessionHistory, setSessionHistory] = useState<TimerSession[]>(() => {
    try {
      const saved = localStorage.getItem('dmm_timer_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sound Generator using Web Audio API
  const playSound = useCallback((type: 'beep' | 'complete' | 'tick') => {
    if (!isSoundEnabled && type !== 'tick') return;
    if (type === 'tick' && !isTickSoundEnabled) return;

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioContextRef.current || audioContextRef.current.state === 'suspended') {
        audioContextRef.current = new AudioCtx();
      }
      const ctx = audioContextRef.current;

      if (type === 'tick') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        gain.gain.setValueAtTime(0.015, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
        return;
      }

      if (type === 'beep') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
        return;
      }

      if (type === 'complete') {
        // Melodic triple chime
        const notes = [587.33, 739.99, 880.0, 1174.66]; // D5, F#5, A5, D6
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const startTime = ctx.currentTime + idx * 0.12;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, startTime);
          gain.gain.setValueAtTime(0.2, startTime);
          gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(startTime);
          osc.stop(startTime + 0.35);
        });
      }
    } catch {
      // Audio context error or autoplay policy
    }
  }, [isSoundEnabled, isTickSoundEnabled]);

  // Convert HH:MM:SS to total seconds
  const calculateTotalSecondsFromHms = (h: number, m: number, s: number): number => {
    return Math.max(0, h * 3600 + m * 60 + s);
  };

  // Convert total seconds to HH:MM:SS format
  const formatSecondsToHms = (totalSec: number) => {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return {
      h,
      m,
      s,
      formatted: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    };
  };

  // Sync inputs when HH:MM:SS changes
  const updateFromHms = (newH: number, newM: number, newS: number) => {
    const validH = Math.min(99, Math.max(0, newH || 0));
    const validM = Math.min(59, Math.max(0, newM || 0));
    const validS = Math.min(59, Math.max(0, newS || 0));

    setHours(validH);
    setMinutes(validM);
    setSeconds(validS);

    const total = calculateTotalSecondsFromHms(validH, validM, validS);
    setTotalInitialSeconds(total);
    if (!isRunning && !isPaused) {
      setRemainingSeconds(total);
    }

    // Two-way sync to Number input
    if (numberUnit === 'seconds') {
      setNumericValue(String(total));
    } else if (numberUnit === 'minutes') {
      setNumericValue(String(parseFloat((total / 60).toFixed(2))));
    } else {
      setNumericValue(String(parseFloat((total / 3600).toFixed(2))));
    }

    setFormattedString(
      `${String(validH).padStart(2, '0')}:${String(validM).padStart(2, '0')}:${String(validS).padStart(2, '0')}`
    );
  };

  // Sync inputs when Number input changes
  const updateFromNumber = (valStr: string, unit: NumberUnit) => {
    setNumericValue(valStr);
    const num = parseFloat(valStr) || 0;
    let totalSec = 0;

    if (unit === 'seconds') {
      totalSec = Math.round(num);
    } else if (unit === 'minutes') {
      totalSec = Math.round(num * 60);
    } else {
      totalSec = Math.round(num * 3600);
    }

    totalSec = Math.max(0, Math.min(359999, totalSec)); // max 99h 59m 59s
    setTotalInitialSeconds(totalSec);
    if (!isRunning && !isPaused) {
      setRemainingSeconds(totalSec);
    }

    const { h, m, s, formatted } = formatSecondsToHms(totalSec);
    setHours(h);
    setMinutes(m);
    setSeconds(s);
    setFormattedString(formatted);
  };

  // Sync when formatted string is edited directly
  const handleFormattedStringChange = (str: string) => {
    setFormattedString(str);
    const parts = str.split(':').map((p) => parseInt(p, 10));
    if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
      updateFromHms(parts[0], parts[1], parts[2]);
    }
  };

  // Quick preset application
  const applyPreset = (presetSeconds: number) => {
    setIsRunning(false);
    setIsPaused(false);
    setIsCompleted(false);
    setTotalInitialSeconds(presetSeconds);
    setRemainingSeconds(presetSeconds);

    const { h, m, s, formatted } = formatSecondsToHms(presetSeconds);
    setHours(h);
    setMinutes(m);
    setSeconds(s);
    setFormattedString(formatted);

    if (numberUnit === 'seconds') {
      setNumericValue(String(presetSeconds));
    } else if (numberUnit === 'minutes') {
      setNumericValue(String(parseFloat((presetSeconds / 60).toFixed(2))));
    } else {
      setNumericValue(String(parseFloat((presetSeconds / 3600).toFixed(2))));
    }
  };

  // Timer Tick Engine
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        if (timerMode === 'countdown') {
          setRemainingSeconds((prev) => {
            if (prev <= 1) {
              clearInterval(timerRef.current!);
              setIsRunning(false);
              setIsPaused(false);
              setIsCompleted(true);
              playSound('complete');

              // Record in session history
              const newSession: TimerSession = {
                id: `session-${Date.now()}`,
                durationSeconds: totalInitialSeconds,
                completedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                mode: 'countdown',
                label: totalInitialSeconds >= 3600 ? 'Deep Focus Session' : 'Quick Timer'
              };
              setSessionHistory((hist) => {
                const updated = [newSession, ...hist.slice(0, 19)];
                try {
                  localStorage.setItem('dmm_timer_history', JSON.stringify(updated));
                } catch {
                  // ignore storage error
                }
                return updated;
              });

              return 0;
            }

            if (isTickSoundEnabled) {
              playSound('tick');
            }
            return prev - 1;
          });
        } else {
          // Stopwatch mode
          setStopwatchSeconds((prev) => prev + 1);
        }
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isRunning, timerMode, isTickSoundEnabled, totalInitialSeconds, playSound]);

  // Update browser tab document.title with live countdown
  useEffect(() => {
    const originalTitle = document.title;
    if (isRunning && timerMode === 'countdown') {
      const { formatted } = formatSecondsToHms(remainingSeconds);
      document.title = `(${formatted}) Timer - DMM Page`;
    } else if (isCompleted) {
      document.title = `⏰ Time's Up! - DMM Page`;
    } else {
      document.title = originalTitle;
    }
    return () => {
      document.title = originalTitle;
    };
  }, [isRunning, remainingSeconds, isCompleted, timerMode]);

  // Controls: Start, Pause, Resume, Reset
  const handleStart = () => {
    if (timerMode === 'countdown') {
      if (remainingSeconds <= 0) {
        if (totalInitialSeconds > 0) {
          setRemainingSeconds(totalInitialSeconds);
        } else {
          return;
        }
      }
    }
    setIsRunning(true);
    setIsPaused(false);
    setIsCompleted(false);
    playSound('beep');
  };

  const handlePause = () => {
    setIsRunning(false);
    setIsPaused(true);
    playSound('beep');
  };

  const handleResume = () => {
    setIsRunning(true);
    setIsPaused(false);
    playSound('beep');
  };

  const handleReset = () => {
    setIsRunning(false);
    setIsPaused(false);
    setIsCompleted(false);
    if (timerMode === 'countdown') {
      setRemainingSeconds(totalInitialSeconds);
    } else {
      setStopwatchSeconds(0);
      setLaps([]);
    }
    playSound('beep');
  };

  const handleAddMinutes = (extraMinutes: number) => {
    const extraSeconds = extraMinutes * 60;
    if (timerMode === 'countdown') {
      setRemainingSeconds((prev) => prev + extraSeconds);
      setTotalInitialSeconds((prev) => prev + extraSeconds);
      const newTotal = totalInitialSeconds + extraSeconds;
      const { h, m, s, formatted } = formatSecondsToHms(newTotal);
      setHours(h);
      setMinutes(m);
      setSeconds(s);
      setFormattedString(formatted);
      if (numberUnit === 'seconds') setNumericValue(String(newTotal));
    }
  };

  const handleAddLap = () => {
    if (timerMode === 'stopwatch') {
      setLaps((prev) => [stopwatchSeconds, ...prev]);
      playSound('beep');
    }
  };

  // Progress percentage calculation
  const progressPercent = useMemo(() => {
    if (totalInitialSeconds <= 0) return 0;
    return Math.min(100, Math.max(0, ((totalInitialSeconds - remainingSeconds) / totalInitialSeconds) * 100));
  }, [remainingSeconds, totalInitialSeconds]);

  // Current display parts
  const displayTime = useMemo(() => {
    const secs = timerMode === 'countdown' ? remainingSeconds : stopwatchSeconds;
    return formatSecondsToHms(secs);
  }, [timerMode, remainingSeconds, stopwatchSeconds]);

  // Color theme for circular indicator
  const progressColor = useMemo(() => {
    if (isCompleted) return 'text-rose-500 stroke-rose-500';
    if (remainingSeconds <= 10 && remainingSeconds > 0 && timerMode === 'countdown') {
      return 'text-amber-500 stroke-amber-500 animate-pulse';
    }
    return 'text-[#3895CF] stroke-[#3895CF]';
  }, [isCompleted, remainingSeconds, timerMode]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full max-w-6xl mx-auto py-3 sm:py-6 px-2.5 sm:px-6 overflow-y-auto space-y-4 sm:space-y-6 ${
        isFullscreen ? 'fixed inset-0 z-50 bg-white dark:bg-zinc-950 p-6 max-w-none' : ''
      }`}
    >
      {/* Header Banner */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-4 sm:p-6 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-[#3895CF]/15 text-[#3895CF] flex items-center justify-center shrink-0 border border-[#3895CF]/30 shadow-2xs">
            <Timer className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black text-zinc-900 dark:text-white tracking-tight">
                Timer & Countdown
              </h2>
              <span className="px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                Miscellaneous Sidebar Tool
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 font-medium">
              Flexible countdown timer and stopwatch with direct HH:MM:SS input and numeric value configuration.
            </p>
          </div>
        </div>

        {/* Top Controls: Mode Switcher, Audio, Fullscreen */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-xl border border-zinc-200/80 dark:border-zinc-700/60">
            <button
              type="button"
              onClick={() => {
                setTimerMode('countdown');
                setIsRunning(false);
                setIsPaused(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                timerMode === 'countdown'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Clock size={13} />
              <span>Countdown</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerMode('stopwatch');
                setIsRunning(false);
                setIsPaused(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                timerMode === 'stopwatch'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Activity size={13} />
              <span>Stopwatch</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsSoundEnabled(!isSoundEnabled)}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              isSoundEnabled
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400'
                : 'bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-400'
            }`}
            title={isSoundEnabled ? 'Audio alerts active' : 'Audio muted'}
          >
            {isSoundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-all cursor-pointer"
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>

      {/* Main Grid: Display + Inputs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        {/* Left Column (7 cols): Circular Timer & Controls */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-6 sm:p-8 shadow-xs flex flex-col items-center justify-between text-center relative overflow-hidden min-h-[460px]">
          {/* Subtle Ambient Background Glow */}
          <div
            className={`absolute -top-24 -left-24 w-72 h-72 rounded-full filter blur-3xl opacity-20 pointer-events-none transition-colors duration-700 ${
              isCompleted
                ? 'bg-rose-500'
                : isRunning
                ? 'bg-[#3895CF]'
                : 'bg-zinc-400'
            }`}
          />

          {/* Top Status Badge */}
          <div className="flex items-center justify-between w-full z-10 mb-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold tracking-wide flex items-center gap-1.5 ${
                isCompleted
                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                  : isRunning
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                  : isPaused
                  ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isCompleted
                    ? 'bg-rose-500 animate-ping'
                    : isRunning
                    ? 'bg-emerald-500 animate-pulse'
                    : isPaused
                    ? 'bg-amber-500'
                    : 'bg-zinc-400'
                }`}
              />
              <span>
                {isCompleted
                  ? "Time's Up!"
                  : isRunning
                  ? 'Timer Running'
                  : isPaused
                  ? 'Timer Paused'
                  : 'Ready to Start'}
              </span>
            </span>

            {/* Quick Extension buttons while running */}
            {timerMode === 'countdown' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddMinutes(1)}
                  className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-bold transition-all cursor-pointer border border-zinc-200 dark:border-zinc-700 shadow-2xs active:scale-95"
                  title="Add 1 Minute"
                >
                  +1 min
                </button>
                <button
                  type="button"
                  onClick={() => handleAddMinutes(5)}
                  className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-bold transition-all cursor-pointer border border-zinc-200 dark:border-zinc-700 shadow-2xs active:scale-95"
                  title="Add 5 Minutes"
                >
                  +5 min
                </button>
              </div>
            )}
          </div>

          {/* Circular Countdown Ring */}
          <div className="relative my-4 flex items-center justify-center z-10">
            <svg className="w-64 h-64 sm:w-72 sm:h-72 transform -rotate-90" viewBox="0 0 100 100">
              {/* Background track circle */}
              <circle
                cx="50"
                cy="50"
                r="42"
                stroke="currentColor"
                strokeWidth="4"
                className="text-zinc-100 dark:text-zinc-800/80 fill-none"
              />
              {/* Animated Progress Circle */}
              {timerMode === 'countdown' ? (
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeDasharray="264"
                  strokeDashoffset={264 - (264 * (100 - progressPercent)) / 100}
                  strokeLinecap="round"
                  className={`fill-none transition-all duration-500 ease-out ${progressColor}`}
                />
              ) : (
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeDasharray="264"
                  strokeDashoffset={264 - (264 * ((stopwatchSeconds % 60) / 60))}
                  strokeLinecap="round"
                  className="fill-none text-emerald-500 stroke-emerald-500 transition-all duration-300"
                />
              )}
            </svg>

            {/* Central Display */}
            <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
              {/* Glowing Digits */}
              <div className="font-mono text-3xl sm:text-4xl md:text-5xl font-black text-zinc-900 dark:text-white tracking-tight drop-shadow-sm flex items-center gap-1 select-all">
                <span>{String(displayTime.h).padStart(2, '0')}</span>
                <span className="text-zinc-400 dark:text-zinc-500 font-light">:</span>
                <span>{String(displayTime.m).padStart(2, '0')}</span>
                <span className="text-zinc-400 dark:text-zinc-500 font-light">:</span>
                <span className={remainingSeconds <= 10 && remainingSeconds > 0 && timerMode === 'countdown' ? 'text-amber-500' : ''}>
                  {String(displayTime.s).padStart(2, '0')}
                </span>
              </div>

              {/* Sub-label showing total seconds & progress percentage */}
              <div className="mt-2 text-xs font-semibold text-zinc-400 dark:text-zinc-500">
                {timerMode === 'countdown' ? (
                  <span>
                    {remainingSeconds.toLocaleString()} seconds remaining ({Math.round(100 - progressPercent)}%)
                  </span>
                ) : (
                  <span>Elapsed: {stopwatchSeconds.toLocaleString()} seconds</span>
                )}
              </div>

              {isCompleted && (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="mt-2.5 px-3 py-1 rounded-full bg-rose-500 text-white text-[11px] font-black uppercase tracking-wider shadow-md animate-bounce"
                >
                  🎉 Time Finished!
                </motion.div>
              )}
            </div>
          </div>

          {/* Primary Action Controls */}
          <div className="w-full flex items-center justify-center gap-3 z-10 pt-2 flex-wrap">
            {!isRunning && !isPaused ? (
              <button
                type="button"
                onClick={handleStart}
                className="px-8 py-3.5 rounded-2xl bg-[#3895CF] hover:bg-[#3283b8] active:bg-[#2d73a1] text-white text-sm sm:text-base font-black transition-all shadow-md hover:shadow-lg cursor-pointer flex items-center gap-2.5 active:scale-95"
              >
                <Play size={18} fill="currentColor" />
                <span>Start Timer</span>
              </button>
            ) : isRunning ? (
              <button
                type="button"
                onClick={handlePause}
                className="px-8 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white text-sm sm:text-base font-black transition-all shadow-md hover:shadow-lg cursor-pointer flex items-center gap-2.5 active:scale-95"
              >
                <Pause size={18} fill="currentColor" />
                <span>Pause</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResume}
                className="px-8 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-sm sm:text-base font-black transition-all shadow-md hover:shadow-lg cursor-pointer flex items-center gap-2.5 active:scale-95"
              >
                <Play size={18} fill="currentColor" />
                <span>Resume</span>
              </button>
            )}

            {timerMode === 'stopwatch' && isRunning && (
              <button
                type="button"
                onClick={handleAddLap}
                className="px-5 py-3.5 rounded-2xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-sm font-bold transition-all border border-zinc-300 dark:border-zinc-700 cursor-pointer shadow-2xs"
              >
                Record Lap
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="px-5 py-3.5 rounded-2xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 active:bg-zinc-300 dark:active:bg-zinc-650 text-zinc-700 dark:text-zinc-300 text-sm font-bold transition-all cursor-pointer flex items-center gap-2 border border-zinc-200 dark:border-zinc-700 active:scale-95"
              title="Reset timer to initial setting"
            >
              <RotateCcw size={16} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Right Column (5 cols): Inputs Configuration (HH:MM:SS and Number) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Input Format Selector Tabs */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Sliders size={16} className="text-[#3895CF]" />
                <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">
                  Timer Configuration
                </h3>
              </div>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-[#3895CF]/15 text-[#3895CF] border border-[#3895CF]/30">
                Synced Inputs
              </span>
            </div>

            {/* Input Mode Toggle: HH:MM:SS vs Number */}
            <div className="grid grid-cols-2 gap-2 bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60">
              <button
                type="button"
                onClick={() => setInputMode('hhmmss')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  inputMode === 'hhmmss'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Clock size={14} className={inputMode === 'hhmmss' ? 'text-[#3895CF]' : ''} />
                <span>Input HH:MM:SS</span>
              </button>

              <button
                type="button"
                onClick={() => setInputMode('number')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  inputMode === 'number'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Hash size={14} className={inputMode === 'number' ? 'text-[#3895CF]' : ''} />
                <span>Input Number</span>
              </button>
            </div>

            {/* Mode 1: HH:MM:SS Formatted Input */}
            {inputMode === 'hhmmss' && (
              <div className="space-y-4 pt-1 animate-fadeIn">
                <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
                  {/* Hours */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">
                      Hours (HH)
                    </label>
                    <div className="flex items-center justify-between border border-zinc-200 dark:border-zinc-700 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 p-1">
                      <button
                        type="button"
                        onClick={() => updateFromHms(hours - 1, minutes, seconds)}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-zinc-700 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-200 font-bold flex items-center justify-center shadow-2xs cursor-pointer"
                        title="Minus 1 Hour"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        max="99"
                        value={hours}
                        onChange={(e) => updateFromHms(parseInt(e.target.value, 10) || 0, minutes, seconds)}
                        className="w-12 text-center font-mono font-black text-lg bg-transparent text-zinc-900 dark:text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => updateFromHms(hours + 1, minutes, seconds)}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-zinc-700 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-200 font-bold flex items-center justify-center shadow-2xs cursor-pointer"
                        title="Plus 1 Hour"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Minutes */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">
                      Minutes (MM)
                    </label>
                    <div className="flex items-center justify-between border border-zinc-200 dark:border-zinc-700 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 p-1">
                      <button
                        type="button"
                        onClick={() => updateFromHms(hours, minutes - 1, seconds)}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-zinc-700 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-200 font-bold flex items-center justify-center shadow-2xs cursor-pointer"
                        title="Minus 1 Minute"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={minutes}
                        onChange={(e) => updateFromHms(hours, parseInt(e.target.value, 10) || 0, seconds)}
                        className="w-12 text-center font-mono font-black text-lg bg-transparent text-zinc-900 dark:text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => updateFromHms(hours, minutes + 1, seconds)}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-zinc-700 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-200 font-bold flex items-center justify-center shadow-2xs cursor-pointer"
                        title="Plus 1 Minute"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Seconds */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">
                      Seconds (SS)
                    </label>
                    <div className="flex items-center justify-between border border-zinc-200 dark:border-zinc-700 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 p-1">
                      <button
                        type="button"
                        onClick={() => updateFromHms(hours, minutes, seconds - 1)}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-zinc-700 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-200 font-bold flex items-center justify-center shadow-2xs cursor-pointer"
                        title="Minus 1 Second"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={seconds}
                        onChange={(e) => updateFromHms(hours, minutes, parseInt(e.target.value, 10) || 0)}
                        className="w-12 text-center font-mono font-black text-lg bg-transparent text-zinc-900 dark:text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => updateFromHms(hours, minutes, seconds + 1)}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-zinc-700 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-200 font-bold flex items-center justify-center shadow-2xs cursor-pointer"
                        title="Plus 1 Second"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Direct Text String HH:MM:SS input */}
                <div>
                  <label className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1.5">
                    Direct Timestamp String (HH:MM:SS)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="00:05:00"
                      value={formattedString}
                      onChange={(e) => handleFormattedStringChange(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-white font-mono font-bold text-sm focus:ring-2 focus:ring-[#3895CF] focus:outline-none"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-zinc-400">
                      HH:MM:SS
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Mode 2: Number Direct Input */}
            {inputMode === 'number' && (
              <div className="space-y-4 pt-1 animate-fadeIn">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Number Value
                    </label>
                    <span className="text-[10px] text-zinc-400">
                      Total: {totalInitialSeconds.toLocaleString()} seconds
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      step="any"
                      placeholder="Enter number (e.g. 300)"
                      value={numericValue}
                      onChange={(e) => updateFromNumber(e.target.value, numberUnit)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-white font-mono font-bold text-base focus:ring-2 focus:ring-[#3895CF] focus:outline-none"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400 capitalize">
                      {numberUnit}
                    </span>
                  </div>
                </div>

                {/* Unit Switcher: Seconds / Minutes / Hours */}
                <div>
                  <label className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1.5">
                    Select Number Unit
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['seconds', 'minutes', 'hours'] as const).map((unit) => (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => {
                          setNumberUnit(unit);
                          updateFromNumber(numericValue, unit);
                        }}
                        className={`py-2 px-2 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer border ${
                          numberUnit === unit
                            ? 'bg-[#3895CF]/15 border-[#3895CF] text-[#3895CF]'
                            : 'bg-zinc-50 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                        }`}
                      >
                        {unit}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Converted Preview Callout */}
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 flex items-center justify-between text-xs">
                  <span className="text-zinc-500 dark:text-zinc-400">Equivalent Timestamp:</span>
                  <span className="font-mono font-black text-zinc-900 dark:text-white">
                    {formatSecondsToHms(totalInitialSeconds).formatted}
                  </span>
                </div>
              </div>
            )}

            {/* Quick Action Presets */}
            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
              <label className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-2">
                Quick Presets
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
                {[
                  { label: '30s', secs: 30 },
                  { label: '1m', secs: 60 },
                  { label: '3m', secs: 180 },
                  { label: '5m', secs: 300 },
                  { label: '10m', secs: 600 },
                  { label: '15m', secs: 900 },
                  { label: '25m', secs: 1500 },
                  { label: '30m', secs: 1800 },
                  { label: '45m', secs: 2700 },
                  { label: '1h', secs: 3600 }
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset.secs)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                      totalInitialSeconds === preset.secs && !isRunning
                        ? 'bg-[#3895CF] text-white border-[#3895CF] shadow-2xs'
                        : 'bg-zinc-50 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700/80 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Laps or Session History */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <History size={15} className="text-zinc-400" />
                <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider">
                  {timerMode === 'stopwatch' ? `Laps (${laps.length})` : `Completed Sessions (${sessionHistory.length})`}
                </h4>
              </div>
              {timerMode === 'countdown' && sessionHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSessionHistory([]);
                    localStorage.removeItem('dmm_timer_history');
                  }}
                  className="text-[11px] font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 size={12} />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {timerMode === 'stopwatch' ? (
              laps.length === 0 ? (
                <p className="text-xs text-zinc-400 text-center py-4">
                  No laps recorded yet. Press "Record Lap" while running.
                </p>
              ) : (
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 text-xs">
                  {laps.map((lapSecs, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 font-mono"
                    >
                      <span className="text-zinc-400">Lap {laps.length - idx}</span>
                      <span className="font-bold text-zinc-800 dark:text-zinc-200">
                        {formatSecondsToHms(lapSecs).formatted}
                      </span>
                    </div>
                  ))}
                </div>
              )
            ) : sessionHistory.length === 0 ? (
              <p className="text-xs text-zinc-400 text-center py-4">
                Completed countdown timers will be logged here.
              </p>
            ) : (
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 text-xs">
                {sessionHistory.slice(0, 5).map((sess) => (
                  <div
                    key={sess.id}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-100 dark:border-zinc-800/80"
                  >
                    <div>
                      <span className="font-bold text-zinc-800 dark:text-zinc-200 block">
                        {formatSecondsToHms(sess.durationSeconds).formatted}
                      </span>
                      <span className="text-[10px] text-zinc-400">{sess.label}</span>
                    </div>
                    <span className="text-[10px] font-semibold text-zinc-400">
                      {sess.completedAt}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
export default TimerView;
