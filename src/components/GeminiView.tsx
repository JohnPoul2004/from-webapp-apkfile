import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  Trash2,
  Copy,
  Check,
  Volume2,
  VolumeX,
  RotateCcw,
  Bot,
  User,
  ChevronDown,
  Globe,
  Mic,
  MessageSquare,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Zap,
  Info,
  Lock,
  ArrowUpRight,
  Plus,
  FolderHeart,
  FolderOpen,
  MessageSquarePlus,
  Pencil,
  X,
  Calendar,
  Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, QuotaTierName } from '../types';
import { getCycleAiPromptsUsed, setCycleAiUsageLocal } from '../data/quotaTiers';
import { consumeAiQuotaWithBackend } from '../utils/quotaSyncClient';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  modelUsed?: string;
  languageUsed?: string;
}

export interface SavedChatSession {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  modelUsed: string;
  languageUsed: string;
  messages: ChatMessage[];
}

export type GeminiModelId =
  | 'gemini-3.8-flash'
  | 'gemini-3.7-flash'
  | 'gemini-flash-latest'
  | 'gemini-3.1-flash-lite'
  | 'gemini-3.5-flash-lite';

export interface GeminiModelOption {
  id: GeminiModelId;
  name: string;
  tag: string;
  description: string;
}

export const GEMINI_MODELS: GeminiModelOption[] = [
  {
    id: 'gemini-3.8-flash',
    name: 'Gemini 3.8 Flash',
    tag: 'Recommended',
    description: 'Next-gen, fast, and articulate for continuous narrative prose.'
  },
  {
    id: 'gemini-3.7-flash',
    name: 'Gemini 3.7 Flash',
    tag: 'Advanced',
    description: 'Advanced reasoning and high-speed multi-modal generative intelligence.'
  },
  {
    id: 'gemini-flash-latest',
    name: 'Gemini Flash Latest',
    tag: 'Latest Stable',
    description: 'High-throughput generative intelligence with fluent continuous formatting.'
  },
  {
    id: 'gemini-3.1-flash-lite',
    name: 'Gemini 3.1 Flash Lite',
    tag: 'Ultra Fast',
    description: 'Lightweight, ultra-low latency for instant continuous answers.'
  },
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Gemini 3.5 Flash Lite',
    tag: 'High Efficiency',
    description: 'Optimized efficiency for fast longer-text explanations.'
  }
];

export type SupportedLanguage = 'English' | 'Filipino' | 'Cebuano' | 'Ilocano';
export type VoiceGender = 'Female' | 'Male';

const SAMPLE_PROMPTS = [
  "Explain how stars are born and evolve across the cosmos in a rich story.",
  "Describe the history and cultural traditions of the Philippines across generations.",
  "Write a detailed narrative describing a peaceful morning in a mountain village.",
  "Explain how modern artificial intelligence works in continuous paragraphs."
];

// Quota limits config per tier
export const getGeminiQuotaLimit = (tier?: QuotaTierName): { limit: number; isUnlimited: boolean } => {
  switch (tier) {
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
};

const getMonthKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const DEFAULT_WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-msg',
  role: 'assistant',
  text: 'Hello! I am your Gemini AI assistant. I generate comprehensive, articulate answers and deep narrative explanations written as continuous paragraphs without lists or links. You can create and save multiple chats, copy my responses, listen with speech synthesis in English, Filipino, Cebuano, or Ilocano using a Female or Male voice, and switch between Gemini models at any time.',
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  modelUsed: 'gemini-3.8-flash',
  languageUsed: 'English'
};

interface GeminiViewProps {
  currentUser?: any;
  currentUserProfile?: UserProfile | null;
  activeQuotaTier?: QuotaTierName;
  onNavigateUpgrade?: () => void;
}

export function GeminiView({
  currentUser,
  currentUserProfile,
  activeQuotaTier = 'Free',
  onNavigateUpgrade
}: GeminiViewProps) {
  // Current active chat metadata
  const [activeChatId, setActiveChatId] = useState<string | null>(() => {
    try {
      return localStorage.getItem('dmm_gemini_active_chat_id') || null;
    } catch {
      return null;
    }
  });

  const [activeChatName, setActiveChatName] = useState<string>(() => {
    try {
      return localStorage.getItem('dmm_gemini_active_chat_name') || 'Main Conversation';
    } catch {
      return 'Main Conversation';
    }
  });

  // Saved Chats List
  const [savedChats, setSavedChats] = useState<SavedChatSession[]>(() => {
    try {
      const saved = localStorage.getItem('dmm_gemini_saved_chats_list');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore
    }
    return [];
  });

  // Modals for Create Chat and My Chat
  const [showCreateChatModal, setShowCreateChatModal] = useState(false);
  const [showMyChatModal, setShowMyChatModal] = useState(false);
  const [newChatNameInput, setNewChatNameInput] = useState('');
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editingChatName, setEditingChatName] = useState('');
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem('dmm_gemini_chat_history');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore
    }
    return [DEFAULT_WELCOME_MESSAGE];
  });

  const [inputPrompt, setInputPrompt] = useState('');
  const [selectedModel, setSelectedModel] = useState<GeminiModelId>('gemini-3.8-flash');
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>('English');
  const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = useState(false);
  const [voiceGender, setVoiceGender] = useState<VoiceGender>('Female');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Monthly prompt quota tracking (cycle-aware & live-synced with resets)
  const [monthlyPromptsUsed, setMonthlyPromptsUsed] = useState<number>(() =>
    getCycleAiPromptsUsed()
  );

  useEffect(() => {
    const syncUsage = () => {
      setMonthlyPromptsUsed(getCycleAiPromptsUsed());
    };
    const handleReset = () => {
      setMonthlyPromptsUsed(0);
    };
    window.addEventListener('dmm-gemini-quota-updated', syncUsage);
    window.addEventListener('dmm-quota-state-updated', syncUsage);
    window.addEventListener('dmm-quota-reset', handleReset);
    return () => {
      window.removeEventListener('dmm-gemini-quota-updated', syncUsage);
      window.removeEventListener('dmm-quota-state-updated', syncUsage);
      window.removeEventListener('dmm-quota-reset', handleReset);
    };
  }, []);

  // Calculate quota limits
  const { limit: quotaLimit, isUnlimited } = getGeminiQuotaLimit(activeQuotaTier);
  const remainingPrompts = isUnlimited ? Infinity : Math.max(0, quotaLimit - monthlyPromptsUsed);
  const isQuotaExceeded = !isUnlimited && remainingPrompts <= 0;
  const usagePercentage = isUnlimited ? 0 : Math.min(100, Math.round((monthlyPromptsUsed / quotaLimit) * 100));

  // Audio Playback states
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const modelDropdownRef = useRef<HTMLDivElement>(null);
  const languageDropdownRef = useRef<HTMLDivElement>(null);

  // Save history & active chat state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('dmm_gemini_chat_history', JSON.stringify(messages));
      if (activeChatId) {
        localStorage.setItem('dmm_gemini_active_chat_id', activeChatId);
      } else {
        localStorage.removeItem('dmm_gemini_active_chat_id');
      }
      localStorage.setItem('dmm_gemini_active_chat_name', activeChatName);
    } catch {
      // ignore
    }
  }, [messages, activeChatId, activeChatName]);

  // Sync active chat session into savedChats list whenever messages update
  useEffect(() => {
    if (activeChatId && messages.length > 0) {
      setSavedChats((prev) => {
        const index = prev.findIndex((c) => c.id === activeChatId);
        const now = new Date().toLocaleString();
        if (index >= 0) {
          const updated = [...prev];
          updated[index] = {
            ...updated[index],
            name: activeChatName,
            updatedAt: now,
            modelUsed: selectedModel,
            languageUsed: selectedLanguage,
            messages: messages
          };
          try {
            localStorage.setItem('dmm_gemini_saved_chats_list', JSON.stringify(updated));
          } catch {}
          return updated;
        }
        return prev;
      });
    }
  }, [messages, activeChatId, activeChatName, selectedModel, selectedLanguage]);

  // Persist savedChats whenever changed
  const saveChatSessionsToStorage = (sessions: SavedChatSession[]) => {
    setSavedChats(sessions);
    try {
      localStorage.setItem('dmm_gemini_saved_chats_list', JSON.stringify(sessions));
    } catch {}
  };

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (modelDropdownRef.current && !modelDropdownRef.current.contains(e.target as Node)) {
        setIsModelDropdownOpen(false);
      }
      if (languageDropdownRef.current && !languageDropdownRef.current.contains(e.target as Node)) {
        setIsLanguageDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Stop speech when component unmounts
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const triggerToast = (msg: string) => {
    setFeedbackToast(msg);
    setTimeout(() => setFeedbackToast(null), 3500);
  };

  // Handle Save in Create Chat Popup
  const handleCreateChatSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newChatNameInput.trim();
    if (!trimmedName) return;

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingMessageId(null);

    const newId = `chat-${Date.now()}`;
    const timestampStr = new Date().toLocaleString([], {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const initialMessage: ChatMessage = {
      id: `welcome-${Date.now()}`,
      role: 'assistant',
      text: `Chat "${trimmedName}" started. Ask anything to receive comprehensive, flowing explanations in continuous paragraphs without lists or links.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      modelUsed: selectedModel,
      languageUsed: selectedLanguage
    };

    const newSession: SavedChatSession = {
      id: newId,
      name: trimmedName,
      createdAt: timestampStr,
      updatedAt: timestampStr,
      modelUsed: selectedModel,
      languageUsed: selectedLanguage,
      messages: [initialMessage]
    };

    const updated = [newSession, ...savedChats];
    saveChatSessionsToStorage(updated);

    setActiveChatId(newId);
    setActiveChatName(trimmedName);
    setMessages([initialMessage]);
    setNewChatNameInput('');
    setShowCreateChatModal(false);

    // Open My Chat popup as requested in results after create/button clicked
    triggerToast(`Created "${trimmedName}" successfully!`);
  };

  // Handle Loading a Saved Chat
  const handleLoadSavedChat = (session: SavedChatSession) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingMessageId(null);

    setActiveChatId(session.id);
    setActiveChatName(session.name);
    setMessages(session.messages.length > 0 ? session.messages : [DEFAULT_WELCOME_MESSAGE]);
    if (session.modelUsed && GEMINI_MODELS.some((m) => m.id === session.modelUsed)) {
      setSelectedModel(session.modelUsed as GeminiModelId);
    }
    if (session.languageUsed) {
      setSelectedLanguage(session.languageUsed as SupportedLanguage);
    }
    setShowMyChatModal(false);
    triggerToast(`Loaded chat: "${session.name}"`);
  };

  // Handle Delete a Saved Chat
  const handleDeleteSavedChat = (chatId: string) => {
    const chatToDelete = savedChats.find((c) => c.id === chatId);
    const updated = savedChats.filter((c) => c.id !== chatId);
    saveChatSessionsToStorage(updated);

    if (activeChatId === chatId) {
      setActiveChatId(null);
      setActiveChatName('Main Conversation');
      setMessages([DEFAULT_WELCOME_MESSAGE]);
    }
    triggerToast(`Deleted chat "${chatToDelete?.name || 'Chat'}"`);
  };

  // Handle Renaming a Saved Chat
  const handleSaveRename = (chatId: string) => {
    const trimmed = editingChatName.trim();
    if (!trimmed) {
      setEditingChatId(null);
      return;
    }
    const updated = savedChats.map((c) => (c.id === chatId ? { ...c, name: trimmed } : c));
    saveChatSessionsToStorage(updated);

    if (activeChatId === chatId) {
      setActiveChatName(trimmed);
    }
    setEditingChatId(null);
    setEditingChatName('');
    triggerToast(`Chat renamed to "${trimmed}"`);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputPrompt.trim();
    if (!trimmed || isLoading) return;

    if (isQuotaExceeded) {
      setErrorMessage(`Monthly Gemini quota limit (${quotaLimit} prompts) reached for your ${activeQuotaTier} Plan. Please upgrade your plan for higher monthly limits or unlimited prompts.`);
      return;
    }

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      modelUsed: selectedModel,
      languageUsed: selectedLanguage
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInputPrompt('');
    setIsLoading(true);
    setErrorMessage(null);

    try {
      let response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: updatedMessages.map((m) => ({ role: m.role, text: m.text })),
          model: selectedModel,
          language: selectedLanguage
        })
      });

      // Auto-retry once on 503 high demand spike
      if (response.status === 503) {
        await new Promise((resolve) => setTimeout(resolve, 1200));
        response = await fetch('/api/gemini/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history: updatedMessages.map((m) => ({ role: m.role, text: m.text })),
            model: selectedModel,
            language: selectedLanguage
          })
        });
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to communicate with Gemini AI.');
      }

      const newUsed = monthlyPromptsUsed + 1;
      setMonthlyPromptsUsed(newUsed);
      setCycleAiUsageLocal('gemini', newUsed);
      void consumeAiQuotaWithBackend('gemini', 1).then((res) => {
        if (res?.status) {
          setMonthlyPromptsUsed(res.status.aiPromptsUsed);
        }
      }).catch(() => {});

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'No response text received.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: selectedModel,
        languageUsed: selectedLanguage
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      console.error('Gemini error:', err);
      setErrorMessage(err.message || 'Something went wrong while chatting with Gemini.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyText = (msgId: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMessageId(msgId);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const handleDeleteMessage = (msgId: string) => {
    if (playingMessageId === msgId && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setPlayingMessageId(null);
    }
    setMessages((prev) => prev.filter((m) => m.id !== msgId));
  };

  const handleClearAllMessages = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingMessageId(null);
    setMessages([]);
    localStorage.removeItem('dmm_gemini_chat_history');
    triggerToast('Conversation cleared');
  };

  const handlePlaySound = (msgId: string, text: string) => {
    if (!('speechSynthesis' in window)) {
      alert('Speech synthesis is not supported in this browser.');
      return;
    }

    if (playingMessageId === msgId) {
      window.speechSynthesis.cancel();
      setPlayingMessageId(null);
      return;
    }

    window.speechSynthesis.cancel();
    setPlayingMessageId(msgId);

    const utterance = new SpeechSynthesisUtterance(text);

    let langCode = 'en-US';
    if (selectedLanguage === 'Filipino' || selectedLanguage === 'Cebuano' || selectedLanguage === 'Ilocano') {
      langCode = 'fil-PH';
    }
    utterance.lang = langCode;

    if (voiceGender === 'Female') {
      utterance.pitch = 1.15;
      utterance.rate = 0.98;
    } else {
      utterance.pitch = 0.85;
      utterance.rate = 0.95;
    }

    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length > 0) {
      const isFemaleDesired = voiceGender === 'Female';
      const langVoices = voices.filter((v) =>
        v.lang.toLowerCase().includes(langCode.slice(0, 2).toLowerCase())
      );

      const targetList = langVoices.length > 0 ? langVoices : voices;
      const matchedVoice = targetList.find((v) => {
        const name = v.name.toLowerCase();
        if (isFemaleDesired) {
          return name.includes('female') || name.includes('woman') || name.includes('zira') || name.includes('samantha') || name.includes('karen') || name.includes('victoria');
        } else {
          return name.includes('male') || name.includes('man') || name.includes('david') || name.includes('george') || name.includes('guy') || name.includes('daniel');
        }
      });

      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
    }

    utterance.onend = () => {
      setPlayingMessageId(null);
    };

    utterance.onerror = () => {
      setPlayingMessageId(null);
    };

    window.speechSynthesis.speak(utterance);
  };

  const currentSelectedModelObj =
    GEMINI_MODELS.find((m) => m.id === selectedModel) || GEMINI_MODELS[0];

  return (
    <div className="w-full max-w-5xl mx-auto space-y-3 sm:space-y-5 pb-8 sm:pb-12 px-1 sm:px-2 md:px-0">
      {/* Toast Notification */}
      {feedbackToast && (
        <div className="fixed top-5 right-5 z-60 bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 px-4 py-2.5 rounded-2xl shadow-xl text-xs font-bold flex items-center gap-2 border border-amber-500/30 animate-in fade-in slide-in-from-top-3 duration-200">
          <Check size={14} className="text-amber-400 stroke-[3]" />
          <span>{feedbackToast}</span>
        </div>
      )}

      {/* Top Banner & Title Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/5 dark:from-amber-950/40 dark:via-zinc-900 dark:to-zinc-900 border border-amber-500/20 dark:border-zinc-800 rounded-2xl sm:rounded-3xl p-4 sm:p-5 md:p-6 shadow-sm">
        {/* Header Branding & Active Chat Title */}
        <div className="flex items-center gap-3 sm:gap-3.5">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-br from-amber-500 via-amber-600 to-orange-500 text-zinc-950 flex items-center justify-center shrink-0 shadow-md ring-2 sm:ring-4 ring-amber-500/20">
            <Sparkles size={20} className="sm:w-6 sm:h-6 stroke-[2.5]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl md:text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-50 font-sans truncate">
                Gemini AI Chat
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-zinc-950 text-[9px] sm:text-[10px] font-black uppercase tracking-wider shadow-2xs whitespace-nowrap">
                Continuous Prose
              </span>
              <span className="px-2 py-0.5 rounded-full bg-zinc-900 dark:bg-zinc-800 text-amber-400 border border-amber-500/30 text-[9px] sm:text-[10px] font-bold tracking-tight whitespace-nowrap">
                {activeQuotaTier} Plan
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 text-[11px] sm:text-xs text-zinc-600 dark:text-zinc-400">
              <span className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                Current: {activeChatName}
              </span>
              <span>&bull;</span>
              <span>{savedChats.length} saved chats</span>
            </div>
          </div>
        </div>

        {/* Action Controls Toolbar with Create Chat & My Chat Icon Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-1 lg:pt-0 border-t lg:border-t-0 border-zinc-200/50 dark:border-zinc-800/60">
          {/* CREATE CHAT ICON BUTTON */}
          <button
            type="button"
            id="gemini-create-chat-btn"
            onClick={() => {
              setNewChatNameInput('');
              setShowCreateChatModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-950 text-xs font-black shadow-xs active:scale-95 transition-all cursor-pointer min-h-[36px]"
            title="Create New Chat"
          >
            <MessageSquarePlus size={15} className="stroke-[2.5]" />
            <span className="hidden sm:inline">Create Chat</span>
          </button>

          {/* MY CHAT ICON BUTTON */}
          <button
            type="button"
            id="gemini-my-chat-btn"
            onClick={() => setShowMyChatModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:border-amber-500 text-zinc-800 dark:text-zinc-200 text-xs font-bold shadow-2xs active:scale-95 transition-all cursor-pointer min-h-[36px]"
            title="View My Saved Chats"
          >
            <FolderHeart size={15} className="text-amber-500 shrink-0" />
            <span>My Chat</span>
            <span className="px-1.5 py-0.2 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
              {savedChats.length}
            </span>
          </button>

          {/* Gemini Models Dropdown Menu */}
          <div ref={modelDropdownRef} className="relative flex-1 sm:flex-initial">
            <button
              type="button"
              id="gemini-models-dropdown-btn"
              onClick={() => setIsModelDropdownOpen((prev) => !prev)}
              className="w-full sm:w-auto inline-flex items-center justify-between sm:justify-start gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-amber-500 transition-all cursor-pointer shadow-2xs min-h-[36px]"
            >
              <div className="flex items-center gap-1.5 truncate">
                <Bot size={13} className="text-amber-500 shrink-0" />
                <span className="truncate">{currentSelectedModelObj.name}</span>
              </div>
              <span className="hidden xs:inline text-[9px] sm:text-[10px] px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-semibold shrink-0">
                {currentSelectedModelObj.tag}
              </span>
              <ChevronDown size={13} className={`text-zinc-400 shrink-0 transition-transform ${isModelDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isModelDropdownOpen && (
              <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-[calc(100vw-32px)] sm:w-80 max-w-sm bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95">
                <div className="px-3 py-1.5 border-b border-zinc-100 dark:border-zinc-800 mb-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                    Select Gemini Model
                  </span>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {GEMINI_MODELS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelectedModel(m.id);
                        setIsModelDropdownOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 text-left flex items-start justify-between gap-2 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer ${
                        selectedModel === m.id ? 'bg-amber-50/70 dark:bg-amber-950/30' : ''
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                            {m.name}
                          </span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-semibold">
                            {m.tag}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                          {m.description}
                        </p>
                      </div>
                      {selectedModel === m.id && (
                        <Check size={14} className="text-amber-500 shrink-0 mt-0.5 stroke-[3]" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Language Selector */}
          <div ref={languageDropdownRef} className="relative">
            <button
              type="button"
              id="gemini-language-dropdown-btn"
              onClick={() => setIsLanguageDropdownOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-amber-500 transition-all cursor-pointer shadow-2xs min-h-[36px]"
            >
              <Globe size={13} className="text-amber-500 shrink-0" />
              <span>{selectedLanguage}</span>
              <ChevronDown size={13} className={`text-zinc-400 shrink-0 transition-transform ${isLanguageDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isLanguageDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-44 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95">
                <div className="px-3 py-1 border-b border-zinc-100 dark:border-zinc-800 mb-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                    Speech Language
                  </span>
                </div>
                {(['English', 'Filipino', 'Cebuano', 'Ilocano'] as SupportedLanguage[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setSelectedLanguage(lang);
                      setIsLanguageDropdownOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs font-semibold flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer ${
                      selectedLanguage === lang ? 'text-amber-600 dark:text-amber-400 font-bold bg-amber-50/50 dark:bg-amber-950/20' : 'text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <span>{lang}</span>
                    {selectedLanguage === lang && <Check size={12} className="text-amber-500 stroke-[3]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Voice Gender Toggle */}
          <div className="inline-flex items-center p-0.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 min-h-[36px]">
            <button
              type="button"
              id="voice-female-btn"
              onClick={() => setVoiceGender('Female')}
              className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                voiceGender === 'Female'
                  ? 'bg-white dark:bg-zinc-900 text-amber-600 dark:text-amber-400 shadow-2xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Female
            </button>
            <button
              type="button"
              id="voice-male-btn"
              onClick={() => setVoiceGender('Male')}
              className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                voiceGender === 'Male'
                  ? 'bg-white dark:bg-zinc-900 text-amber-600 dark:text-amber-400 shadow-2xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Male
            </button>
          </div>

          {/* Clear Chat */}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClearAllMessages}
              className="p-2 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-rose-600 hover:border-rose-300 dark:hover:border-rose-900 transition-all cursor-pointer shadow-2xs min-h-[36px] min-w-[36px] flex items-center justify-center"
              title="Clear active conversation"
            >
              <RotateCcw size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Quota Limit Notice or Error Alert */}
      {errorMessage && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 text-xs flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="text-rose-600 dark:text-rose-400 shrink-0" />
            <span className="font-semibold">{errorMessage}</span>
          </div>
          {onNavigateUpgrade && (
            <button
              type="button"
              onClick={onNavigateUpgrade}
              className="px-3 py-1.5 bg-amber-500 text-zinc-950 rounded-lg text-xs font-black shrink-0 hover:bg-amber-400 cursor-pointer shadow-2xs flex items-center gap-1"
            >
              <span>Upgrade Plan</span>
              <ArrowUpRight size={13} />
            </button>
          )}
        </div>
      )}

      {/* Main Chat Conversation Container */}
      <div className="bg-white dark:bg-zinc-900/90 rounded-2xl sm:rounded-3xl border border-zinc-200/90 dark:border-zinc-800 shadow-xl overflow-hidden flex flex-col h-[65vh] sm:h-[70vh] min-h-[460px] max-h-[780px]">
        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-5">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isPlaying = playingMessageId === msg.id;
            const isCopied = copiedMessageId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex gap-2.5 sm:gap-3.5 items-start ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
              >
                {/* Avatar */}
                {isUser ? (
                  currentUserProfile?.photoURL || currentUser?.photoURL ? (
                    <img
                      src={currentUserProfile?.photoURL || currentUser?.photoURL}
                      alt="User"
                      className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 rounded-full object-cover shrink-0 border border-zinc-200 dark:border-zinc-700 shadow-xs"
                    />
                  ) : (
                    <div className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-black flex items-center justify-center shrink-0 shadow-xs">
                      <User size={14} />
                    </div>
                  )
                ) : (
                  <div className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 text-zinc-950 font-black flex items-center justify-center shrink-0 shadow-xs ring-2 ring-amber-500/20">
                    <Sparkles size={14} className="sm:w-4 sm:h-4 stroke-[2.5]" />
                  </div>
                )}

                {/* Bubble Container */}
                <div
                  className={`max-w-[92%] sm:max-w-[84%] md:max-w-[78%] rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 md:p-5 space-y-2.5 sm:space-y-3 shadow-xs ${
                    isUser
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 rounded-tr-xs'
                      : 'bg-zinc-50 dark:bg-zinc-800/60 text-zinc-800 dark:text-zinc-200 border border-zinc-200/80 dark:border-zinc-700/70 rounded-tl-xs'
                  }`}
                >
                  {/* Header info */}
                  <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] opacity-70 pb-1 border-b border-zinc-200/40 dark:border-zinc-700/40">
                    <span className="font-bold truncate">
                      {isUser ? 'You' : `Gemini AI (${msg.modelUsed || selectedModel})`}
                    </span>
                    <span className="font-mono shrink-0">{msg.timestamp}</span>
                  </div>

                  {/* Body Text */}
                  <div className="text-xs sm:text-sm font-sans font-normal leading-relaxed whitespace-pre-line space-y-2.5 sm:space-y-3 break-words">
                    {msg.text}
                  </div>

                  {/* Action Bar (Copy, Play Sound, Delete) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-200/40 dark:border-zinc-700/40">
                    {/* Left: Play status indicator */}
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isPlaying && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500 text-zinc-950 text-[9px] sm:text-[10px] font-black tracking-wide animate-pulse truncate">
                          <Volume2 size={11} className="shrink-0" />
                          <span className="truncate">Speaking ({selectedLanguage} &bull; {voiceGender})</span>
                        </span>
                      )}
                    </div>

                    {/* Right: Buttons */}
                    <div className="flex items-center gap-1 ml-auto shrink-0">
                      {/* Copy Icon Button */}
                      <button
                        type="button"
                        onClick={() => handleCopyText(msg.id, msg.text)}
                        className={`p-1.5 rounded-lg transition-all cursor-pointer min-h-[28px] min-w-[28px] flex items-center justify-center ${
                          isUser
                            ? 'hover:bg-white/20 text-white/80 hover:text-white'
                            : 'hover:bg-zinc-200/80 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                        }`}
                        title="Copy message to clipboard"
                        aria-label="Copy text"
                      >
                        {isCopied ? (
                          <Check size={14} className="text-emerald-500 stroke-[3]" />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>

                      {/* Play Sound Icon Button */}
                      <button
                        type="button"
                        onClick={() => handlePlaySound(msg.id, msg.text)}
                        className={`p-1.5 rounded-lg transition-all cursor-pointer min-h-[28px] min-w-[28px] flex items-center justify-center ${
                          isPlaying
                            ? 'bg-amber-500 text-zinc-950 font-bold shadow-xs'
                            : isUser
                            ? 'hover:bg-white/20 text-white/80 hover:text-white'
                            : 'hover:bg-zinc-200/80 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-amber-600 dark:hover:text-amber-400'
                        }`}
                        title={isPlaying ? 'Stop speaking' : `Play sound in ${selectedLanguage} (${voiceGender})`}
                        aria-label="Play sound"
                      >
                        {isPlaying ? <VolumeX size={14} /> : <Volume2 size={14} />}
                      </button>

                      {/* Delete Icon Button */}
                      <button
                        type="button"
                        onClick={() => handleDeleteMessage(msg.id)}
                        className={`p-1.5 rounded-lg transition-all cursor-pointer min-h-[28px] min-w-[28px] flex items-center justify-center ${
                          isUser
                            ? 'hover:bg-rose-500/30 text-white/80 hover:text-rose-300'
                            : 'hover:bg-rose-50 dark:hover:bg-rose-950/40 text-zinc-400 hover:text-rose-600'
                        }`}
                        title="Delete this message"
                        aria-label="Delete message"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex gap-2.5 sm:gap-3.5 items-start">
              <div className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 text-zinc-950 flex items-center justify-center shrink-0 animate-spin">
                <Sparkles size={14} />
              </div>
              <div className="bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 md:p-5 border border-zinc-200/80 dark:border-zinc-700/70 space-y-2 max-w-[85%] sm:max-w-[70%]">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400">
                  <Loader2 size={13} className="animate-spin" />
                  <span>Gemini is generating continuous prose...</span>
                </div>
                <div className="space-y-1.5">
                  <div className="h-2.5 bg-zinc-200 dark:bg-zinc-700 rounded-full animate-pulse w-full" />
                  <div className="h-2.5 bg-zinc-200 dark:bg-zinc-700 rounded-full animate-pulse w-4/5" />
                  <div className="h-2.5 bg-zinc-200 dark:bg-zinc-700 rounded-full animate-pulse w-2/3" />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Sample Prompt Suggestions */}
        {messages.length <= 2 && (
          <div className="px-3 sm:px-5 py-2 bg-zinc-50/70 dark:bg-zinc-900/60 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center gap-2 overflow-x-auto no-scrollbar">
            <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-zinc-400 shrink-0">
              Try:
            </span>
            {SAMPLE_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setInputPrompt(prompt)}
                className="px-2.5 sm:px-3 py-1 rounded-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 text-[10px] sm:text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Live Quota Limits & Input Bar Container */}
        <div className="p-2.5 sm:p-3.5 md:p-4 bg-zinc-50 dark:bg-zinc-900 border-t border-zinc-200/80 dark:border-zinc-800 space-y-2">
          {/* Live Quota Bar & Plan Status */}
          <div className="flex items-center justify-between gap-2 px-1 text-[10px] sm:text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-extrabold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 truncate">
                <Sparkles size={12} className="text-amber-500 shrink-0" />
                <span>Monthly Quota:</span>
              </span>
              <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                {isUnlimited ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">Unlimited Prompts</span>
                ) : (
                  <span className={remainingPrompts <= 3 ? 'text-rose-600 dark:text-rose-400 font-black' : 'text-zinc-900 dark:text-zinc-100'}>
                    {remainingPrompts} of {quotaLimit} remaining this month
                  </span>
                )}
              </span>
            </div>

            {/* Quota Tier Badge / Upgrade Prompt */}
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="hidden xs:inline-block text-[9px] px-2 py-0.5 rounded-md bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold">
                {activeQuotaTier} Tier
              </span>
              {!isUnlimited && onNavigateUpgrade && (
                <button
                  type="button"
                  onClick={onNavigateUpgrade}
                  className="inline-flex items-center gap-0.5 text-[10px] font-black text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  <span>Upgrade</span>
                  <ArrowUpRight size={11} />
                </button>
              )}
            </div>
          </div>

          {/* Mini Quota Usage Progress Bar */}
          {!isUnlimited && (
            <div className="w-full bg-zinc-200 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  usagePercentage > 85 ? 'bg-rose-500' : usagePercentage > 60 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${usagePercentage}%` }}
              />
            </div>
          )}

          {/* Form with Send Button with Quota Limits */}
          <form onSubmit={handleSendMessage} className="flex items-end gap-2 sm:gap-3 pt-0.5">
            <div className="flex-1 relative">
              <textarea
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                disabled={isQuotaExceeded}
                placeholder={
                  isQuotaExceeded
                    ? `Monthly quota limit reached (${quotaLimit}/${quotaLimit}). Upgrade to continue chatting...`
                    : `Ask Gemini in ${selectedLanguage}... (Shift+Enter for newline)`
                }
                rows={2}
                className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm rounded-xl sm:rounded-2xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 focus:border-amber-500 placeholder:text-zinc-400 resize-none transition-all leading-normal ${
                  isQuotaExceeded
                    ? 'bg-zinc-100 dark:bg-zinc-800/50 border border-rose-300 dark:border-rose-900/60 text-zinc-400 cursor-not-allowed'
                    : 'bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100'
                }`}
              />
            </div>

            {/* SEND BUTTON WITH QUOTA LIMITS */}
            {isQuotaExceeded ? (
              <button
                type="button"
                onClick={onNavigateUpgrade}
                className="px-3.5 sm:px-5 py-3 sm:py-3.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 font-black text-xs rounded-xl sm:rounded-2xl flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer shadow-md active:scale-95 shrink-0 min-h-[44px]"
                title="Monthly quota limit reached. Click to Upgrade plan"
              >
                <Lock size={14} className="stroke-[2.5]" />
                <div className="flex flex-col items-start text-left leading-tight">
                  <span>Upgrade</span>
                  <span className="text-[9px] opacity-85 font-mono font-bold">0/{quotaLimit} left</span>
                </div>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!inputPrompt.trim() || isLoading}
                className="px-3.5 sm:px-5 py-3 sm:py-3.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-zinc-950 font-black text-xs rounded-xl sm:rounded-2xl flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer disabled:cursor-not-allowed shadow-md active:scale-95 shrink-0 min-h-[44px]"
                title={`Send prompt (${isUnlimited ? 'Unlimited' : `${remainingPrompts}/${quotaLimit} prompts remaining this month`})`}
              >
                {isLoading ? (
                  <div className="flex items-center gap-1.5">
                    <Loader2 size={16} className="animate-spin" />
                    <span className="hidden sm:inline">Sending...</span>
                  </div>
                ) : (
                  <>
                    <Send size={15} />
                    <span className="hidden sm:inline">Send</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-zinc-950/15 dark:bg-zinc-950/25 text-[10px] font-mono font-black tracking-tight text-zinc-950 border border-zinc-950/10">
                      {isUnlimited ? '∞' : `${remainingPrompts}/${quotaLimit}`}
                    </span>
                  </>
                )}
              </button>
            )}
          </form>

          <div className="flex flex-col xs:flex-row items-start xs:items-center justify-between gap-1 pt-1 px-1 text-[9px] sm:text-[10px] text-zinc-400 dark:text-zinc-500">
            <span className="truncate">Powered by {currentSelectedModelObj.name} &bull; Prose mode</span>
            <span className="shrink-0">Voice: {selectedLanguage} ({voiceGender})</span>
          </div>
        </div>
      </div>

      {/* POPUP: CREATE CHAT (Chat Name -> Save) */}
      <AnimatePresence>
        {showCreateChatModal && (
          <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col"
            >
              {/* Modal Header */}
              <div className="px-6 py-5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/10 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <MessageSquarePlus size={20} className="stroke-[2.5]" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-zinc-900 dark:text-zinc-50">
                      Create Chat
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Start a new dedicated Gemini conversation
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateChatModal(false)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Modal Form: Chat Name -> Save */}
              <form onSubmit={handleCreateChatSave} className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="create-chat-name" className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Chat Name
                  </label>
                  <input
                    id="create-chat-name"
                    type="text"
                    required
                    autoFocus
                    value={newChatNameInput}
                    onChange={(e) => setNewChatNameInput(e.target.value)}
                    placeholder="e.g. Science & Space History, Travel Guide..."
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500 focus:bg-white dark:focus:bg-zinc-900 transition-all font-medium"
                  />
                </div>

                <div className="p-3 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 rounded-2xl flex items-start gap-2.5 text-[11px] text-amber-900 dark:text-amber-300">
                  <Sparkles size={15} className="text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    Your new chat will be initialized with prose formatting and automatically saved to your <span className="font-bold">My Chat</span> history.
                  </span>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateChatModal(false)}
                    className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!newChatNameInput.trim()}
                    className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-zinc-950 text-xs font-black rounded-xl flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Check size={14} className="stroke-[3]" />
                    <span>Save</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* POPUP: MY CHAT (Saved Chats List & Management) */}
      <AnimatePresence>
        {showMyChatModal && (
          <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              {/* Modal Header */}
              <div className="px-6 py-5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/10 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <FolderHeart size={20} className="stroke-[2.5]" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                      <span>My Chat</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                        {savedChats.length} Saved
                      </span>
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Manage, resume, rename, and load your saved conversations
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowMyChatModal(false);
                      setShowCreateChatModal(true);
                    }}
                    className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 text-zinc-950 text-xs font-black hover:bg-amber-400 transition-all cursor-pointer shadow-xs"
                  >
                    <Plus size={13} className="stroke-[3]" />
                    <span>Create Chat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMyChatModal(false)}
                    className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Modal Body: Saved Chats List */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
                {savedChats.length === 0 ? (
                  <div className="py-12 text-center bg-zinc-50 dark:bg-zinc-800/40 rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-800 p-6 space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
                      <MessageSquarePlus size={28} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                        No Saved Chats Yet
                      </h4>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-sm mx-auto">
                        Click "Create Chat" to name and save your conversations with Gemini AI.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMyChatModal(false);
                        setShowCreateChatModal(true);
                      }}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black rounded-xl inline-flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
                    >
                      <Plus size={14} className="stroke-[3]" />
                      <span>Create Your First Chat</span>
                    </button>
                  </div>
                ) : (
                  savedChats.map((session) => {
                    const isActive = activeChatId === session.id;
                    const isEditing = editingChatId === session.id;

                    return (
                      <div
                        key={session.id}
                        className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isActive
                            ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-500/40 shadow-xs ring-1 ring-amber-500/30'
                            : 'bg-zinc-50/80 dark:bg-zinc-800/60 hover:bg-zinc-100/80 dark:hover:bg-zinc-800 border-zinc-200/80 dark:border-zinc-700/70'
                        }`}
                      >
                        {/* Chat Info / Edit Mode */}
                        <div className="min-w-0 flex-1 space-y-1">
                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                autoFocus
                                value={editingChatName}
                                onChange={(e) => setEditingChatName(e.target.value)}
                                className="flex-1 px-3 py-1.5 bg-white dark:bg-zinc-900 border border-amber-500 rounded-xl text-xs text-zinc-900 dark:text-zinc-100 font-bold focus:outline-hidden"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveRename(session.id)}
                                className="px-2.5 py-1.5 bg-amber-500 text-zinc-950 text-xs font-black rounded-lg cursor-pointer hover:bg-amber-400"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingChatId(null)}
                                className="p-1.5 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-sm font-black text-zinc-900 dark:text-zinc-50 truncate">
                                {session.name}
                              </h4>
                              {isActive && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-zinc-950 text-[9px] font-black uppercase tracking-wider">
                                  Active
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 flex-wrap">
                            <span>{session.messages?.length || 0} messages</span>
                            <span>&bull;</span>
                            <span className="truncate">{session.modelUsed || 'Gemini 3.8 Flash'}</span>
                            <span>&bull;</span>
                            <span>{session.updatedAt || session.createdAt}</span>
                          </div>
                        </div>

                        {/* Actions: Open / Rename / Delete */}
                        <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                          <button
                            type="button"
                            onClick={() => handleLoadSavedChat(session)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                              isActive
                                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                                : 'bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black'
                            }`}
                            title="Load and chat in this session"
                          >
                            <FolderOpen size={13} />
                            <span>{isActive ? 'Current' : 'Open'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingChatId(session.id);
                              setEditingChatName(session.name);
                            }}
                            className="p-2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 rounded-xl transition-colors cursor-pointer"
                            title="Rename Chat"
                          >
                            <Pencil size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteSavedChat(session.id)}
                            className="p-2 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer"
                            title="Delete this chat"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setShowMyChatModal(false);
                    setShowCreateChatModal(true);
                  }}
                  className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={13} />
                  <span>Create New Chat</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowMyChatModal(false)}
                  className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
