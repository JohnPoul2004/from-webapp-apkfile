import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Gamepad2,
  RotateCcw,
  Undo,
  Trophy,
  Play,
  Pause,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  Layers,
  Droplets,
  Waves,
  Plus,
  Volume2,
  VolumeX,
  Lightbulb,
  HelpCircle,
  Award,
  Zap,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type GameTab = 'water-sort' | 'snake' | '2048' | 'blank-page';

export function GamesView() {
  const [activeTab, setActiveTab] = useState<GameTab>('water-sort');

  return (
    <div className="w-full h-full max-w-6xl mx-auto py-3 sm:py-6 px-2.5 sm:px-6 overflow-y-auto space-y-4 sm:space-y-6">
      {/* Header & Game Switcher Tabs */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-3.5 sm:p-6 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0 border border-cyan-500/20">
            <Droplets className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black text-zinc-900 dark:text-white tracking-tight">Games Arcade</h2>
              <span className="px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider bg-cyan-100 text-cyan-700 dark:bg-cyan-950/80 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
                Water & Arcade
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 font-medium">
              Water Sort Puzzle, Snake, 2048 & Games template
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 sm:gap-1.5 bg-zinc-100 dark:bg-zinc-800/80 p-1 sm:p-1.5 rounded-xl sm:rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60 overflow-x-auto w-full md:w-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('water-sort')}
            className={`px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
              activeTab === 'water-sort'
                ? 'bg-white dark:bg-zinc-900 text-cyan-600 dark:text-cyan-400 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <Droplets className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Water Sort</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('snake')}
            className={`px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
              activeTab === 'snake'
                ? 'bg-white dark:bg-zinc-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Snake</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('2048')}
            className={`px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
              activeTab === '2048'
                ? 'bg-white dark:bg-zinc-900 text-amber-600 dark:text-amber-400 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>2048</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('blank-page')}
            className={`px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
              activeTab === 'blank-page'
                ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Blank Page</span>
          </button>
        </div>
      </div>

      {/* Main Game Container */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-3 sm:p-8 shadow-sm">
        {activeTab === 'water-sort' && <WaterSortGame />}
        {activeTab === 'snake' && <SnakeGame />}
        {activeTab === '2048' && <Game2048 />}
        {activeTab === 'blank-page' && <BlankPageGameView />}
      </div>
    </div>
  );
}

/* ====================================================================
   1. WATER SORT PUZZLE GAME COMPONENT
   ==================================================================== */

interface WaterColorDef {
  id: string;
  name: string;
  gradient: string;
  topColor: string;
  glow: string;
  border: string;
}

const WATER_PALETTE: Record<string, WaterColorDef> = {
  ocean: {
    id: 'ocean',
    name: 'Ocean Blue',
    gradient: 'from-cyan-500 via-sky-500 to-blue-600',
    topColor: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.5)',
    border: 'border-sky-400',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Green',
    gradient: 'from-emerald-400 via-teal-500 to-green-600',
    topColor: '#34d399',
    glow: 'rgba(52, 211, 153, 0.5)',
    border: 'border-emerald-400',
  },
  crimson: {
    id: 'crimson',
    name: 'Ruby Crimson',
    gradient: 'from-rose-500 via-pink-600 to-red-600',
    topColor: '#fb7185',
    glow: 'rgba(251, 113, 133, 0.5)',
    border: 'border-rose-400',
  },
  amber: {
    id: 'amber',
    name: 'Solar Gold',
    gradient: 'from-amber-300 via-yellow-400 to-orange-500',
    topColor: '#fde047',
    glow: 'rgba(253, 224, 71, 0.5)',
    border: 'border-amber-300',
  },
  violet: {
    id: 'violet',
    name: 'Mystic Purple',
    gradient: 'from-purple-500 via-indigo-600 to-violet-700',
    topColor: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.5)',
    border: 'border-purple-400',
  },
  orange: {
    id: 'orange',
    name: 'Flame Orange',
    gradient: 'from-orange-400 via-amber-500 to-red-500',
    topColor: '#fb923c',
    glow: 'rgba(251, 146, 60, 0.5)',
    border: 'border-orange-400',
  },
  teal: {
    id: 'teal',
    name: 'Neon Cyan',
    gradient: 'from-teal-300 via-cyan-400 to-teal-600',
    topColor: '#2dd4bf',
    glow: 'rgba(45, 212, 191, 0.5)',
    border: 'border-teal-300',
  },
  magenta: {
    id: 'magenta',
    name: 'Neon Pink',
    gradient: 'from-fuchsia-400 via-pink-500 to-purple-600',
    topColor: '#e879f9',
    glow: 'rgba(232, 121, 249, 0.5)',
    border: 'border-fuchsia-400',
  },
};

const INITIAL_LEVELS: { id: number; title: string; tubes: string[][] }[] = [
  {
    id: 1,
    title: 'Aqua Starter',
    tubes: [
      ['ocean', 'emerald', 'ocean', 'emerald'],
      ['emerald', 'crimson', 'ocean', 'crimson'],
      ['crimson', 'emerald', 'crimson', 'ocean'],
      [],
      [],
    ],
  },
  {
    id: 2,
    title: 'Cascade Flow',
    tubes: [
      ['amber', 'ocean', 'emerald', 'amber'],
      ['emerald', 'crimson', 'ocean', 'amber'],
      ['crimson', 'amber', 'emerald', 'crimson'],
      ['ocean', 'crimson', 'ocean', 'emerald'],
      [],
      [],
    ],
  },
  {
    id: 3,
    title: 'Mystic Potions',
    tubes: [
      ['violet', 'amber', 'ocean', 'violet'],
      ['emerald', 'crimson', 'violet', 'amber'],
      ['crimson', 'violet', 'emerald', 'amber'],
      ['ocean', 'emerald', 'crimson', 'ocean'],
      ['amber', 'ocean', 'crimson', 'emerald'],
      [],
      [],
    ],
  },
  {
    id: 4,
    title: 'Prism Alchemy',
    tubes: [
      ['orange', 'teal', 'violet', 'orange'],
      ['amber', 'emerald', 'crimson', 'teal'],
      ['violet', 'amber', 'orange', 'crimson'],
      ['emerald', 'violet', 'teal', 'amber'],
      ['crimson', 'orange', 'emerald', 'violet'],
      ['teal', 'amber', 'crimson', 'emerald'],
      [],
      [],
    ],
  },
  {
    id: 5,
    title: 'Vibrant Vortex',
    tubes: [
      ['magenta', 'orange', 'teal', 'magenta'],
      ['violet', 'amber', 'emerald', 'orange'],
      ['crimson', 'violet', 'magenta', 'amber'],
      ['emerald', 'crimson', 'orange', 'teal'],
      ['amber', 'magenta', 'violet', 'crimson'],
      ['teal', 'emerald', 'amber', 'violet'],
      ['orange', 'teal', 'emerald', 'crimson'],
      [],
      [],
    ],
  },
];

// Web Audio sound synthesizer helper
function playWaterSound(type: 'select' | 'pour' | 'win' | 'error' | 'undo' | 'add_tube') {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    if (type === 'select') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(840, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else if (type === 'pour') {
      const bufferSize = ctx.sampleRate * 0.3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(450, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(1400, ctx.currentTime + 0.3);
      filter.Q.value = 4;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } else if (type === 'win') {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const startTime = ctx.currentTime + idx * 0.11;
        gain.gain.setValueAtTime(0.2, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.45);
      });
    } else if (type === 'error') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(90, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } else if (type === 'undo' || type === 'add_tube') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    }
  } catch {
    // Ignore autoplay restriction or missing AudioContext
  }
}

function WaterSortGame() {
  const TUBE_CAPACITY = 4;

  const [levelIndex, setLevelIndex] = useState(0);
  const [tubes, setTubes] = useState<string[][]>([]);
  const [selectedTube, setSelectedTube] = useState<number | null>(null);
  const [pouringFromTo, setPouringFromTo] = useState<{ from: number; to: number } | null>(null);
  const [history, setHistory] = useState<string[][][]>([]);
  const [moves, setMoves] = useState(0);
  const [isWon, setIsWon] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hint, setHint] = useState<{ from: number; to: number } | null>(null);
  const [totalCleared, setTotalCleared] = useState(() => {
    return parseInt(localStorage.getItem('watersort_cleared_count') || '0', 10);
  });
  const [showGuide, setShowGuide] = useState(false);

  // Initialize level
  const initLevel = useCallback((lvlIdx: number) => {
    const template = INITIAL_LEVELS[lvlIdx % INITIAL_LEVELS.length];
    const deepCopy = template.tubes.map((tube) => [...tube]);
    setTubes(deepCopy);
    setSelectedTube(null);
    setPouringFromTo(null);
    setHistory([]);
    setMoves(0);
    setIsWon(false);
    setHint(null);
  }, []);

  useEffect(() => {
    initLevel(levelIndex);
  }, [levelIndex, initLevel]);

  // Generate random custom level
  const generateRandomLevel = () => {
    const colorKeys = Object.keys(WATER_PALETTE);
    const numColors = Math.min(4 + Math.floor(levelIndex / 2), 8);
    const chosenColors = colorKeys.slice(0, numColors);

    const pool: string[] = [];
    chosenColors.forEach((color) => {
      for (let i = 0; i < TUBE_CAPACITY; i++) pool.push(color);
    });

    // Shuffle pool
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const newTubes: string[][] = [];
    for (let i = 0; i < numColors; i++) {
      newTubes.push(pool.slice(i * 4, (i + 1) * 4));
    }
    // Add 2 empty tubes
    newTubes.push([]);
    newTubes.push([]);

    setTubes(newTubes);
    setSelectedTube(null);
    setPouringFromTo(null);
    setHistory([]);
    setMoves(0);
    setIsWon(false);
    setHint(null);
    if (soundEnabled) playWaterSound('add_tube');
  };

  // Check win condition
  const checkWin = (currentTubes: string[][]) => {
    for (const tube of currentTubes) {
      if (tube.length === 0) continue;
      if (tube.length !== TUBE_CAPACITY) return false;
      const firstColor = tube[0];
      if (!tube.every((color) => color === firstColor)) return false;
    }
    return true;
  };

  // Check if a tube is complete
  const isTubeComplete = (tube: string[]) => {
    if (tube.length !== TUBE_CAPACITY) return false;
    return tube.every((c) => c === tube[0]);
  };

  // Handle bottle tap
  const handleTubeClick = (tubeIdx: number) => {
    if (isWon || pouringFromTo) return;
    setHint(null);

    // If no tube selected
    if (selectedTube === null) {
      if (tubes[tubeIdx].length === 0) {
        if (soundEnabled) playWaterSound('error');
        return;
      }
      // Cannot pick up complete tube
      if (isTubeComplete(tubes[tubeIdx])) {
        if (soundEnabled) playWaterSound('select');
        return;
      }
      setSelectedTube(tubeIdx);
      if (soundEnabled) playWaterSound('select');
    } else if (selectedTube === tubeIdx) {
      // Deselect
      setSelectedTube(null);
      if (soundEnabled) playWaterSound('select');
    } else {
      // Pour from selectedTube to tubeIdx
      const src = tubes[selectedTube];
      const dest = tubes[tubeIdx];

      if (src.length === 0) {
        setSelectedTube(null);
        return;
      }

      if (dest.length >= TUBE_CAPACITY) {
        if (dest.length > 0 && !isTubeComplete(dest)) {
          setSelectedTube(tubeIdx);
          if (soundEnabled) playWaterSound('select');
        } else {
          setSelectedTube(null);
          if (soundEnabled) playWaterSound('error');
        }
        return;
      }

      const topColorSrc = src[src.length - 1];
      const topColorDest = dest.length > 0 ? dest[dest.length - 1] : null;

      // Rule: Can pour if destination is empty OR destination top color matches source top color
      if (topColorDest === null || topColorDest === topColorSrc) {
        // Calculate how many matching units are at top of source
        let consecutiveCount = 0;
        for (let i = src.length - 1; i >= 0; i--) {
          if (src[i] === topColorSrc) consecutiveCount++;
          else break;
        }

        const freeSpace = TUBE_CAPACITY - dest.length;
        const pourAmount = Math.min(consecutiveCount, freeSpace);

        // Perform pour state update
        setHistory((prev) => [...prev, tubes.map((t) => [...t])]);
        setPouringFromTo({ from: selectedTube, to: tubeIdx });

        if (soundEnabled) playWaterSound('pour');

        setTimeout(() => {
          const newTubes = tubes.map((t) => [...t]);
          for (let p = 0; p < pourAmount; p++) {
            const unit = newTubes[selectedTube].pop()!;
            newTubes[tubeIdx].push(unit);
          }

          setTubes(newTubes);
          setMoves((m) => m + 1);
          setSelectedTube(null);
          setPouringFromTo(null);

          if (checkWin(newTubes)) {
            setIsWon(true);
            if (soundEnabled) playWaterSound('win');
            setTotalCleared((prev) => {
              const updated = prev + 1;
              localStorage.setItem('watersort_cleared_count', updated.toString());
              return updated;
            });
          }
        }, 220);
      } else {
        // Switch selection to new tube if it has liquid
        if (dest.length > 0 && !isTubeComplete(dest)) {
          setSelectedTube(tubeIdx);
          if (soundEnabled) playWaterSound('select');
        } else {
          setSelectedTube(null);
          if (soundEnabled) playWaterSound('error');
        }
      }
    }
  };

  // Add extra tube powerup
  const handleAddTube = () => {
    if (isWon) return;
    setHistory((prev) => [...prev, tubes.map((t) => [...t])]);
    setTubes((prev) => [...prev, []]);
    if (soundEnabled) playWaterSound('add_tube');
  };

  // Undo move
  const handleUndo = () => {
    if (history.length === 0 || isWon || pouringFromTo) return;
    const lastState = history[history.length - 1];
    setHistory((prev) => prev.slice(0, prev.length - 1));
    setTubes(lastState);
    setSelectedTube(null);
    setMoves((m) => Math.max(0, m - 1));
    setHint(null);
    if (soundEnabled) playWaterSound('undo');
  };

  // Hint logic
  const handleGetHint = () => {
    if (isWon || pouringFromTo) return;
    // Find first valid pour
    for (let f = 0; f < tubes.length; f++) {
      const src = tubes[f];
      if (src.length === 0 || isTubeComplete(src)) continue;
      const srcTop = src[src.length - 1];

      for (let t = 0; t < tubes.length; t++) {
        if (f === t) continue;
        const dest = tubes[t];
        if (dest.length >= TUBE_CAPACITY) continue;
        const destTop = dest.length > 0 ? dest[dest.length - 1] : null;

        if (destTop === null || destTop === srcTop) {
          setHint({ from: f, to: t });
          if (soundEnabled) playWaterSound('select');
          return;
        }
      }
    }
    if (soundEnabled) playWaterSound('error');
  };

  return (
    <div className="flex flex-col items-center space-y-4 sm:space-y-6">
      {/* Top Header Bar */}
      <div className="w-full max-w-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-gradient-to-r from-cyan-500/10 via-sky-500/10 to-blue-500/10 dark:from-cyan-950/40 dark:to-blue-950/40 p-3 sm:p-4 rounded-2xl sm:rounded-3xl border border-cyan-200 dark:border-cyan-800/60 shadow-xs">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-cyan-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-cyan-500/30">
            <Waves className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                Water Sort
              </span>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-cyan-200 dark:bg-cyan-900 text-cyan-800 dark:text-cyan-200">
                Lvl {levelIndex + 1}
              </span>
            </div>
            <h3 className="text-xs sm:text-base font-black text-zinc-900 dark:text-white truncate">
              {INITIAL_LEVELS[levelIndex % INITIAL_LEVELS.length]?.title || `Puzzle #${levelIndex + 1}`}
            </h3>
          </div>
        </div>

        {/* Stats & Controls */}
        <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5">
            <div className="text-center px-2 py-0.5 sm:py-1 bg-white/80 dark:bg-zinc-800/80 rounded-lg sm:rounded-xl border border-cyan-200/50 dark:border-cyan-800/40">
              <span className="text-[8px] sm:text-[9px] font-bold text-zinc-400 uppercase block">Moves</span>
              <span className="text-xs sm:text-sm font-black text-zinc-900 dark:text-white">{moves}</span>
            </div>

            <div className="text-center px-2 py-0.5 sm:py-1 bg-white/80 dark:bg-zinc-800/80 rounded-lg sm:rounded-xl border border-cyan-200/50 dark:border-cyan-800/40">
              <span className="text-[8px] sm:text-[9px] font-bold text-zinc-400 uppercase block">Cleared</span>
              <span className="text-xs sm:text-sm font-black text-cyan-600 dark:text-cyan-400">{totalCleared}</span>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0 || isWon}
              className="p-1.5 sm:p-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg sm:rounded-xl text-zinc-700 dark:text-zinc-200 hover:bg-cyan-50 dark:hover:bg-cyan-950 disabled:opacity-40 transition cursor-pointer shadow-xs active:scale-95"
              title="Undo Move"
            >
              <Undo className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={handleGetHint}
              disabled={isWon}
              className="p-1.5 sm:p-2 bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-300 dark:border-amber-700 rounded-lg sm:rounded-xl hover:bg-amber-100 dark:hover:bg-amber-900/40 transition cursor-pointer shadow-xs active:scale-95"
              title="Get Move Hint"
            >
              <Lightbulb className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={handleAddTube}
              disabled={isWon || tubes.length >= 12}
              className="p-1.5 sm:p-2 bg-cyan-500/10 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 border border-cyan-300 dark:border-cyan-700 rounded-lg sm:rounded-xl hover:bg-cyan-100 dark:hover:bg-cyan-900/40 transition cursor-pointer shadow-xs active:scale-95"
              title="Add Extra Flask (+1 Bottle)"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="p-1.5 sm:p-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg sm:rounded-xl text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer shadow-xs active:scale-95"
              title={soundEnabled ? 'Mute Sound' : 'Unmute Sound'}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
            </button>
            <button
              type="button"
              onClick={() => initLevel(levelIndex)}
              className="p-1.5 sm:p-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg sm:rounded-xl text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer shadow-xs active:scale-95"
              title="Restart Level"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Level Selection & Preset Controls */}
      <div className="w-full max-w-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full scrollbar-none">
          <span className="text-[11px] sm:text-xs font-bold text-zinc-500 dark:text-zinc-400 shrink-0">Levels:</span>
          {INITIAL_LEVELS.map((lvl, idx) => (
            <button
              key={lvl.id}
              type="button"
              onClick={() => setLevelIndex(idx)}
              className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer shrink-0 ${
                levelIndex === idx
                  ? 'bg-cyan-600 text-white shadow-xs'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 justify-end">
          <button
            type="button"
            onClick={generateRandomLevel}
            className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-extrabold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 active:scale-95 transition"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Random Puzzle</span>
          </button>
          <button
            type="button"
            onClick={() => setShowGuide((g) => !g)}
            className="p-1.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl transition cursor-pointer"
            title="How to Play"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* How to play overlay */}
      {showGuide && (
        <div className="w-full max-w-2xl bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 rounded-2xl p-3.5 text-xs text-cyan-900 dark:text-cyan-200 space-y-2">
          <h4 className="font-black text-xs sm:text-sm flex items-center gap-2 text-cyan-700 dark:text-cyan-300">
            <Droplets className="w-4 h-4" /> How to Play Water Sort
          </h4>
          <ul className="list-disc list-inside space-y-1 font-medium leading-relaxed text-[11px] sm:text-xs">
            <li>Tap any test tube to select the top liquid layer.</li>
            <li>Tap another tube to pour liquid into it.</li>
            <li>You can only pour if the target tube is empty OR its top color matches the liquid being poured!</li>
            <li>Sort all matching liquid colors into separate test tubes to clear the level.</li>
            <li>Stuck? Tap <strong className="text-amber-600 dark:text-amber-300">💡 Hint</strong> or <strong className="text-cyan-600 dark:text-cyan-300">+ Bottle</strong> to add a new empty tube!</li>
          </ul>
        </div>
      )}

      {/* Victory Celebration Overlay */}
      <AnimatePresence>
        {isWon && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            className="w-full max-w-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-xl flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4"
          >
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/30">
                <Award className="w-7 h-7 sm:w-8 sm:h-8 animate-bounce" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-white/20 text-[9px] sm:text-[10px] font-black uppercase tracking-wider">
                    Victory!
                  </span>
                  <div className="flex gap-0.5 text-amber-300">
                    <Sparkles className="w-3 h-3" />
                    <Sparkles className="w-3 h-3" />
                    <Sparkles className="w-3 h-3" />
                  </div>
                </div>
                <h4 className="font-black text-lg sm:text-xl mt-0.5">Level Cleared!</h4>
                <p className="text-[11px] sm:text-xs text-emerald-100 mt-0.5 font-medium">
                  Sorted all water colors in {moves} moves. Fantastic job!
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={() => setLevelIndex((l) => (l + 1) % INITIAL_LEVELS.length)}
                className="w-full sm:w-auto px-5 py-2.5 sm:px-6 sm:py-3 bg-white text-emerald-700 hover:bg-emerald-50 font-black text-xs rounded-xl sm:rounded-2xl shadow-md transition cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
              >
                <span>Next Level</span>
                <Play className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Water Tubes Grid */}
      <div className="relative w-full max-w-3xl min-h-[280px] sm:min-h-[340px] p-3 sm:p-6 bg-zinc-50/80 dark:bg-zinc-800/40 rounded-2xl sm:rounded-3xl border border-zinc-200/80 dark:border-zinc-800 flex flex-wrap items-end justify-center gap-2 xs:gap-3 sm:gap-6 transition-all">
        {tubes.map((tube, tubeIdx) => {
          const isSelected = selectedTube === tubeIdx;
          const isHintSource = hint?.from === tubeIdx;
          const isHintTarget = hint?.to === tubeIdx;
          const isPourSource = pouringFromTo?.from === tubeIdx;
          const isPourTarget = pouringFromTo?.to === tubeIdx;
          const complete = isTubeComplete(tube);

          return (
            <div key={tubeIdx} className="flex flex-col items-center group touch-none">
              {/* Top Cork Seal / Lock Indicator */}
              <div className="h-5 sm:h-6 flex items-center justify-center mb-0.5 sm:mb-1">
                {complete && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="flex items-center gap-0.5 sm:gap-1 bg-emerald-500 text-white text-[8px] sm:text-[10px] font-black px-1.5 sm:px-2 py-0.5 rounded-full shadow-xs"
                  >
                    <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                    <span>SORTED</span>
                  </motion.div>
                )}
                {!complete && isSelected && (
                  <motion.div
                    initial={{ y: 3, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="w-6 sm:w-8 h-2.5 sm:h-3 bg-amber-700 rounded-t-md border border-amber-600 shadow-xs"
                  />
                )}
              </div>

              {/* Glass Bottle Test Tube Container */}
              <button
                type="button"
                onClick={() => handleTubeClick(tubeIdx)}
                className={`relative flex flex-col-reverse items-center justify-start w-10 xs:w-12 sm:w-14 md:w-16 h-40 xs:h-48 sm:h-52 md:h-56 p-0.5 sm:p-1 rounded-b-2xl sm:rounded-b-3xl rounded-t-lg sm:rounded-t-xl border-2 transition-all duration-200 cursor-pointer overflow-hidden backdrop-blur-xs touch-manipulation ${
                  isSelected
                    ? 'border-cyan-400 bg-cyan-500/10 ring-2 sm:ring-4 ring-cyan-400/30 -translate-y-4 sm:-translate-y-5 shadow-xl scale-105'
                    : isHintSource
                    ? 'border-amber-400 bg-amber-500/10 ring-2 sm:ring-4 ring-amber-400/40 -translate-y-2 animate-bounce'
                    : isHintTarget
                    ? 'border-emerald-400 bg-emerald-500/10 ring-2 sm:ring-4 ring-emerald-400/40 ring-dashed animate-pulse'
                    : isPourSource
                    ? 'border-cyan-500 shadow-lg -translate-y-3 sm:-translate-y-4 rotate-12 transition-transform'
                    : isPourTarget
                    ? 'border-cyan-400 bg-cyan-500/10 ring-2 ring-cyan-400/20'
                    : complete
                    ? 'border-emerald-500/60 bg-emerald-500/5 shadow-xs'
                    : 'border-zinc-300 dark:border-zinc-700 bg-white/60 dark:bg-zinc-900/60 hover:border-cyan-400/80 hover:bg-cyan-500/5'
                }`}
                style={{
                  boxShadow: isSelected
                    ? '0 12px 24px -6px rgba(6, 182, 212, 0.3), inset 0 2px 8px rgba(255, 255, 255, 0.4)'
                    : 'inset 0 2px 6px rgba(255, 255, 255, 0.3), 0 4px 12px rgba(0,0,0,0.05)',
                }}
              >
                {/* Glass Measurement Notch Lines */}
                <div className="absolute inset-y-0 left-0.5 sm:left-1 flex flex-col justify-between py-4 sm:py-6 pointer-events-none opacity-20">
                  <div className="w-1 sm:w-1.5 h-0.5 bg-zinc-900 dark:bg-white rounded-full" />
                  <div className="w-1 sm:w-1.5 h-0.5 bg-zinc-900 dark:bg-white rounded-full" />
                  <div className="w-1 sm:w-1.5 h-0.5 bg-zinc-900 dark:bg-white rounded-full" />
                </div>

                {/* Glass Sheen / Reflection Line */}
                <div className="absolute inset-y-0 right-1 sm:right-1.5 w-0.5 sm:w-1 bg-gradient-to-b from-white/40 via-white/10 to-transparent rounded-full pointer-events-none z-20" />

                {/* Water Liquid Layers */}
                {tube.map((colorId, layerIdx) => {
                  const paletteObj = WATER_PALETTE[colorId] || WATER_PALETTE.ocean;
                  const isTopLayer = layerIdx === tube.length - 1;

                  return (
                    <div
                      key={layerIdx}
                      className={`relative w-full h-[25%] bg-gradient-to-t ${paletteObj.gradient} transition-all duration-300 flex items-center justify-center overflow-hidden ${
                        layerIdx === 0 ? 'rounded-b-xl sm:rounded-b-2xl' : ''
                      }`}
                      style={{
                        boxShadow: `inset 0 1px 3px rgba(255,255,255,0.3), 0 2px 6px ${paletteObj.glow}`,
                      }}
                    >
                      {/* Wavy Surface Effect on Top Layer */}
                      {isTopLayer && (
                        <div
                          className="absolute top-0 inset-x-0 h-1.5 sm:h-2 bg-white/40 animate-pulse pointer-events-none"
                          style={{
                            clipPath: 'polygon(0 0, 25% 100%, 50% 0, 75% 100%, 100% 0, 100% 100%, 0 100%)',
                          }}
                        />
                      )}

                      {/* Gentle Water Bubbles Animation */}
                      <div className="absolute inset-0 opacity-25 flex items-center justify-around pointer-events-none">
                        <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-white animate-ping" />
                        <span className="w-0.5 h-0.5 sm:w-1 sm:h-1 rounded-full bg-white animate-pulse" />
                      </div>
                    </div>
                  );
                })}

                {/* Empty Capacity Slots Background Guide */}
                {Array.from({ length: TUBE_CAPACITY - tube.length }).map((_, emptyIdx) => (
                  <div
                    key={`empty-${emptyIdx}`}
                    className="w-full h-[25%] border-t border-dashed border-zinc-200 dark:border-zinc-800/40"
                  />
                ))}
              </button>

              {/* Tube Number Label */}
              <span className="text-[9px] sm:text-[10px] font-extrabold text-zinc-400 dark:text-zinc-500 mt-1 sm:mt-2">
                #{tubeIdx + 1}
              </span>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 text-center font-medium max-w-md px-2">
        Tap a vial to select liquid, then tap a destination vial to pour. Match all colors to clear the level!
      </p>
    </div>
  );
}

/* ====================================================================
   2. SNAKE GAME COMPONENT
   ==================================================================== */
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

function SnakeGame() {
  const GRID_SIZE = 15;
  const INITIAL_SNAKE = [
    { x: 7, y: 7 },
    { x: 7, y: 8 },
    { x: 7, y: 9 },
  ];

  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Direction>('UP');
  const [food, setFood] = useState({ x: 3, y: 3 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    return parseInt(localStorage.getItem('snake_high_score') || '0', 10);
  });
  const [isGameOver, setIsGameOver] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed] = useState(150);

  const dirRef = useRef(direction);
  dirRef.current = direction;

  // Generate random food
  const spawnFood = useCallback((currentSnake: { x: number; y: number }[]) => {
    let newX: number;
    let newY: number;
    do {
      newX = Math.floor(Math.random() * GRID_SIZE);
      newY = Math.floor(Math.random() * GRID_SIZE);
    } while (currentSnake.some((segment) => segment.x === newX && segment.y === newY));
    return { x: newX, y: newY };
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection('UP');
    setScore(0);
    setIsGameOver(false);
    setIsPlaying(true);
    setFood(spawnFood(INITIAL_SNAKE));
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isPlaying || isGameOver) return;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (dirRef.current !== 'DOWN') setDirection('UP');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (dirRef.current !== 'UP') setDirection('DOWN');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (dirRef.current !== 'RIGHT') setDirection('LEFT');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (dirRef.current !== 'LEFT') setDirection('RIGHT');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isGameOver]);

  // Main game ticker loop
  useEffect(() => {
    if (!isPlaying || isGameOver) return;

    const timer = setInterval(() => {
      setSnake((prevSnake) => {
        const head = { ...prevSnake[0] };

        switch (dirRef.current) {
          case 'UP':
            head.y -= 1;
            break;
          case 'DOWN':
            head.y += 1;
            break;
          case 'LEFT':
            head.x -= 1;
            break;
          case 'RIGHT':
            head.x += 1;
            break;
        }

        // Wall collision check
        if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
          setIsGameOver(true);
          setIsPlaying(false);
          return prevSnake;
        }

        // Self collision check
        if (prevSnake.some((s) => s.x === head.x && s.y === head.y)) {
          setIsGameOver(true);
          setIsPlaying(false);
          return prevSnake;
        }

        const newSnake = [head, ...prevSnake];

        // Check food collision
        if (head.x === food.x && head.y === food.y) {
          setScore((s) => {
            const nextScore = s + 10;
            if (nextScore > highScore) {
              setHighScore(nextScore);
              localStorage.setItem('snake_high_score', nextScore.toString());
            }
            return nextScore;
          });
          setFood(spawnFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    }, speed);

    return () => clearInterval(timer);
  }, [isPlaying, isGameOver, food, speed, spawnFood, highScore]);

  return (
    <div className="flex flex-col items-center space-y-4 sm:space-y-5">
      {/* Header controls */}
      <div className="w-full max-w-md flex items-center justify-between bg-zinc-50 dark:bg-zinc-800/50 p-3 sm:p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Classic Arcade
          </span>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-zinc-600 dark:text-zinc-300">
              Score: <strong className="text-zinc-900 dark:text-white text-sm">{score}</strong>
            </span>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
              Best: <strong>{highScore}</strong>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isPlaying && !isGameOver && (
            <button
              type="button"
              onClick={resetGame}
              className="px-3.5 py-1.5 sm:px-4 sm:py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 active:scale-95 transition"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Start</span>
            </button>
          )}

          {isPlaying && (
            <button
              type="button"
              onClick={() => setIsPlaying(false)}
              className="px-3 py-1.5 sm:py-2 bg-zinc-200 dark:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1 active:scale-95 transition"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          )}

          {!isPlaying && isPlaying === false && !isGameOver && score > 0 && (
            <button
              type="button"
              onClick={() => setIsPlaying(true)}
              className="px-3 py-1.5 sm:py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl cursor-pointer active:scale-95 transition"
            >
              Resume
            </button>
          )}

          <button
            type="button"
            onClick={resetGame}
            className="p-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-xl cursor-pointer active:scale-95 transition"
            title="Restart"
          >
            <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>

      {/* Grid Canvas */}
      <div className="relative p-2 bg-zinc-950 rounded-2xl shadow-xl border-4 border-zinc-800">
        <div
          className="grid gap-0.5 bg-zinc-900 rounded-xl overflow-hidden touch-none"
          style={{
            gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
            width: 'min(320px, 86vw)',
            height: 'min(320px, 86vw)',
          }}
        >
          {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, idx) => {
            const x = idx % GRID_SIZE;
            const y = Math.floor(idx / GRID_SIZE);

            const isHead = snake[0].x === x && snake[0].y === y;
            const isBody = snake.slice(1).some((s) => s.x === x && s.y === y);
            const isFood = food.x === x && food.y === y;

            return (
              <div
                key={idx}
                className={`w-full h-full rounded-xs transition-colors ${
                  isHead
                    ? 'bg-emerald-400 shadow-sm'
                    : isBody
                    ? 'bg-emerald-600/80'
                    : isFood
                    ? 'bg-rose-500 rounded-full scale-90 animate-pulse'
                    : 'bg-zinc-950/60'
                }`}
              />
            );
          })}
        </div>

        {/* Game Over Overlay */}
        {isGameOver && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-xs rounded-2xl flex flex-col items-center justify-center text-white p-4 text-center">
            <h4 className="text-xl font-black text-rose-500">Game Over!</h4>
            <p className="text-xs text-zinc-300 mt-1">Final Score: {score}</p>
            <button
              type="button"
              onClick={resetGame}
              className="mt-4 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-black text-xs rounded-xl shadow-lg cursor-pointer active:scale-95 transition"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* On-screen Directional D-Pad for Mobile & Tablet */}
      <div className="flex flex-col items-center gap-1.5 touch-manipulation">
        <button
          type="button"
          onClick={() => {
            if (dirRef.current !== 'DOWN') setDirection('UP');
          }}
          className="p-3.5 sm:p-4 bg-zinc-100 dark:bg-zinc-800 rounded-2xl active:scale-95 text-zinc-800 dark:text-zinc-100 cursor-pointer shadow-xs border border-zinc-200 dark:border-zinc-700"
        >
          <ArrowUp className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
        <div className="flex items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={() => {
              if (dirRef.current !== 'RIGHT') setDirection('LEFT');
            }}
            className="p-3.5 sm:p-4 bg-zinc-100 dark:bg-zinc-800 rounded-2xl active:scale-95 text-zinc-800 dark:text-zinc-100 cursor-pointer shadow-xs border border-zinc-200 dark:border-zinc-700"
          >
            <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (dirRef.current !== 'UP') setDirection('DOWN');
            }}
            className="p-3.5 sm:p-4 bg-zinc-100 dark:bg-zinc-800 rounded-2xl active:scale-95 text-zinc-800 dark:text-zinc-100 cursor-pointer shadow-xs border border-zinc-200 dark:border-zinc-700"
          >
            <ArrowDown className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (dirRef.current !== 'LEFT') setDirection('RIGHT');
            }}
            className="p-3.5 sm:p-4 bg-zinc-100 dark:bg-zinc-800 rounded-2xl active:scale-95 text-zinc-800 dark:text-zinc-100 cursor-pointer shadow-xs border border-zinc-200 dark:border-zinc-700"
          >
            <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ====================================================================
   3. 2048 GAME COMPONENT
   ==================================================================== */
function Game2048() {
  const [board, setBoard] = useState<number[][]>(() => createEmptyBoard());
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(() => {
    return parseInt(localStorage.getItem('2048_best_score') || '0', 10);
  });
  const [isGameOver, setIsGameOver] = useState(false);
  const [isWon, setIsWon] = useState(false);

  function createEmptyBoard() {
    return Array(4)
      .fill(0)
      .map(() => Array(4).fill(0));
  }

  // Add random tile (2 or 4)
  const addRandomTile = useCallback((currentBoard: number[][]) => {
    const emptyCells: { r: number; c: number }[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (currentBoard[r][c] === 0) emptyCells.push({ r, c });
      }
    }
    if (emptyCells.length === 0) return currentBoard;

    const { r, c } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    const newBoard = currentBoard.map((row) => [...row]);
    newBoard[r][c] = Math.random() < 0.9 ? 2 : 4;
    return newBoard;
  }, []);

  const initGame = useCallback(() => {
    let b = createEmptyBoard();
    b = addRandomTile(b);
    b = addRandomTile(b);
    setBoard(b);
    setScore(0);
    setIsGameOver(false);
    setIsWon(false);
  }, [addRandomTile]);

  useEffect(() => {
    initGame();
  }, [initGame]);

  // Slide & Merge logic per row
  const slideRow = (row: number[]) => {
    let arr = row.filter((val) => val !== 0);
    let pointsGained = 0;

    for (let i = 0; i < arr.length - 1; i++) {
      if (arr[i] === arr[i + 1]) {
        arr[i] *= 2;
        pointsGained += arr[i];
        arr[i + 1] = 0;
      }
    }

    arr = arr.filter((val) => val !== 0);
    while (arr.length < 4) arr.push(0);

    return { newRow: arr, pointsGained };
  };

  const move = useCallback(
    (dir: 'LEFT' | 'RIGHT' | 'UP' | 'DOWN') => {
      if (isGameOver) return;

      let newBoard = board.map((r) => [...r]);
      let totalGained = 0;
      let moved = false;

      if (dir === 'LEFT') {
        for (let r = 0; r < 4; r++) {
          const { newRow, pointsGained } = slideRow(newBoard[r]);
          if (newRow.join(',') !== newBoard[r].join(',')) moved = true;
          newBoard[r] = newRow;
          totalGained += pointsGained;
        }
      } else if (dir === 'RIGHT') {
        for (let r = 0; r < 4; r++) {
          const reversed = [...newBoard[r]].reverse();
          const { newRow, pointsGained } = slideRow(reversed);
          const restored = newRow.reverse();
          if (restored.join(',') !== newBoard[r].join(',')) moved = true;
          newBoard[r] = restored;
          totalGained += pointsGained;
        }
      } else if (dir === 'UP') {
        for (let c = 0; c < 4; c++) {
          const col = [newBoard[0][c], newBoard[1][c], newBoard[2][c], newBoard[3][c]];
          const { newRow, pointsGained } = slideRow(col);
          if (newRow.join(',') !== col.join(',')) moved = true;
          for (let r = 0; r < 4; r++) newBoard[r][c] = newRow[r];
          totalGained += pointsGained;
        }
      } else if (dir === 'DOWN') {
        for (let c = 0; c < 4; c++) {
          const col = [newBoard[3][c], newBoard[2][c], newBoard[1][c], newBoard[0][c]];
          const { newRow, pointsGained } = slideRow(col);
          const restored = newRow.reverse();
          const originalCol = [newBoard[0][c], newBoard[1][c], newBoard[2][c], newBoard[3][c]];
          if (restored.join(',') !== originalCol.join(',')) moved = true;
          for (let r = 0; r < 4; r++) newBoard[r][c] = restored[r];
          totalGained += pointsGained;
        }
      }

      if (moved) {
        newBoard = addRandomTile(newBoard);
        setBoard(newBoard);
        setScore((prev) => {
          const next = prev + totalGained;
          if (next > bestScore) {
            setBestScore(next);
            localStorage.setItem('2048_best_score', next.toString());
          }
          return next;
        });

        // Check 2048 win
        if (!isWon && newBoard.some((row) => row.includes(2048))) {
          setIsWon(true);
        }

        // Check Game Over
        if (!canMove(newBoard)) {
          setIsGameOver(true);
        }
      }
    },
    [board, isGameOver, isWon, bestScore, addRandomTile]
  );

  function canMove(b: number[][]) {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (b[r][c] === 0) return true;
        if (c < 3 && b[r][c] === b[r][c + 1]) return true;
        if (r < 3 && b[r][c] === b[r + 1][c]) return true;
      }
    }
    return false;
  }

  // Keyboard handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowLeft':
          move('LEFT');
          break;
        case 'ArrowRight':
          move('RIGHT');
          break;
        case 'ArrowUp':
          move('UP');
          break;
        case 'ArrowDown':
          move('DOWN');
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [move]);

  const getTileColor = (val: number) => {
    switch (val) {
      case 2:
        return 'bg-zinc-200 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-100';
      case 4:
        return 'bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-100';
      case 8:
        return 'bg-orange-400 text-white';
      case 16:
        return 'bg-orange-600 text-white';
      case 32:
        return 'bg-rose-500 text-white';
      case 64:
        return 'bg-rose-600 text-white';
      case 128:
        return 'bg-yellow-400 text-zinc-950 font-black';
      case 256:
        return 'bg-yellow-500 text-zinc-950 font-black';
      case 512:
        return 'bg-amber-500 text-white font-black';
      case 1024:
      case 2048:
        return 'bg-emerald-500 text-white font-black shadow-md';
      default:
        return val > 2048 ? 'bg-indigo-600 text-white font-black' : 'bg-zinc-300/40 dark:bg-zinc-800/40';
    }
  };

  return (
    <div className="flex flex-col items-center space-y-4 sm:space-y-5">
      {/* Top Controls */}
      <div className="w-full max-w-md flex items-center justify-between bg-zinc-50 dark:bg-zinc-800/50 p-3 sm:p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Tile Merge
          </span>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-zinc-600 dark:text-zinc-300">
              Score: <strong className="text-zinc-900 dark:text-white text-sm">{score}</strong>
            </span>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
              Best: <strong>{bestScore}</strong>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={initGame}
          className="px-3.5 py-1.5 sm:px-4 sm:py-2 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-black text-xs rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 active:scale-95 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New Game</span>
        </button>
      </div>

      {/* 2048 Board */}
      <div className="relative p-2.5 sm:p-3 bg-zinc-300 dark:bg-zinc-800 rounded-2xl shadow-inner max-w-[340px] w-[92vw]">
        <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
          {board.map((row, r) =>
            row.map((cell, c) => (
              <div
                key={`${r}-${c}`}
                className={`w-full aspect-square rounded-lg sm:rounded-xl flex items-center justify-center text-sm xs:text-base sm:text-xl font-black transition-all ${getTileColor(
                  cell
                )}`}
              >
                {cell > 0 ? cell : ''}
              </div>
            ))
          )}
        </div>

        {/* Overlays */}
        {isGameOver && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-xs rounded-2xl flex flex-col items-center justify-center text-white p-4 text-center">
            <h4 className="text-xl font-black text-rose-500">No More Moves!</h4>
            <p className="text-xs text-zinc-300 mt-1">Final Score: {score}</p>
            <button
              type="button"
              onClick={initGame}
              className="mt-4 px-5 py-2.5 bg-amber-500 text-zinc-950 font-black text-xs rounded-xl shadow-lg cursor-pointer active:scale-95 transition"
            >
              Try Again
            </button>
          </div>
        )}
      </div>

      {/* Touch Directional Controls */}
      <div className="flex flex-col items-center gap-1.5 touch-manipulation">
        <button
          type="button"
          onClick={() => move('UP')}
          className="p-3.5 sm:p-4 bg-zinc-100 dark:bg-zinc-800 rounded-2xl active:scale-95 text-zinc-800 dark:text-zinc-100 cursor-pointer shadow-xs border border-zinc-200 dark:border-zinc-700"
        >
          <ArrowUp className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
        <div className="flex items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={() => move('LEFT')}
            className="p-3.5 sm:p-4 bg-zinc-100 dark:bg-zinc-800 rounded-2xl active:scale-95 text-zinc-800 dark:text-zinc-100 cursor-pointer shadow-xs border border-zinc-200 dark:border-zinc-700"
          >
            <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
          <button
            type="button"
            onClick={() => move('DOWN')}
            className="p-3.5 sm:p-4 bg-zinc-100 dark:bg-zinc-800 rounded-2xl active:scale-95 text-zinc-800 dark:text-zinc-100 cursor-pointer shadow-xs border border-zinc-200 dark:border-zinc-700"
          >
            <ArrowDown className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
          <button
            type="button"
            onClick={() => move('RIGHT')}
            className="p-3.5 sm:p-4 bg-zinc-100 dark:bg-zinc-800 rounded-2xl active:scale-95 text-zinc-800 dark:text-zinc-100 cursor-pointer shadow-xs border border-zinc-200 dark:border-zinc-700"
          >
            <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ====================================================================
   4. BLANK PAGE GAME VIEW COMPONENT
   ==================================================================== */
function BlankPageGameView() {
  return (
    <div
      id="blank-page-games"
      className="w-full h-full min-h-[300px] sm:min-h-[350px] bg-white dark:bg-zinc-900/60 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 flex flex-col items-center justify-center text-zinc-400 p-4 sm:p-12 text-center"
    >
      <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mb-3 sm:mb-4 shadow-2xs border border-cyan-100 dark:border-cyan-900/50">
        <Gamepad2 className="w-6 h-6 sm:w-8 sm:h-8" />
      </div>
      <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100">
        Games &bull; Blank Page
      </h3>
      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-md font-medium leading-relaxed">
        This is a blank page view for the Games section. Select Water Sort, Snake, or 2048 above to start playing!
      </p>
    </div>
  );
}
