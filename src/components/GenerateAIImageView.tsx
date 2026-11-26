import React, { useState, useEffect, useRef } from 'react';
import { getApiUrl } from '../utils/apiConfig';
import {
  Sparkles,
  Image as ImageIcon,
  Wand2,
  Download,
  Trash2,
  Copy,
  Check,
  RotateCcw,
  Bot,
  Grid,
  ChevronDown,
  Loader2,
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  Plus,
  Maximize2,
  X,
  Share2,
  Layers,
  Sliders,
  Eye,
  ArrowRight,
  Lock,
  ArrowUpRight,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, QuotaTierName } from '../types';

export interface GeneratedPhotoItem {
  id: string;
  imageUrl: string;
  imageBase64?: string;
  prompt: string;
  modelUsed: string;
  aspectRatio: string;
  createdAt: string;
}

export type GeminiImageModelId =
  | 'gemini-3.1-flash-lite-image'
  | 'gemini-3.1-flash-image'
  | 'gemini-3-pro-image';

export interface GeminiImageModelOption {
  id: GeminiImageModelId;
  name: string;
  tag: string;
  description: string;
}

export const GEMINI_IMAGE_MODELS: GeminiImageModelOption[] = [
  {
    id: 'gemini-3.1-flash-lite-image',
    name: 'Gemini Nano Banana (Flash Lite)',
    tag: 'Ultra Fast Nano',
    description: 'Lightning-fast, lightweight image model fine-tuned for vibrant visuals and instant rendering.'
  },
  {
    id: 'gemini-3.1-flash-image',
    name: 'Gemini Nano Banana 2 (Flash Image)',
    tag: 'Recommended',
    description: 'High-quality image generation with vibrant illustrations, infographics, and crisp details.'
  },
  {
    id: 'gemini-3-pro-image',
    name: 'Gemini Nano Banana Pro (3 Pro Image)',
    tag: 'Pro Reasoning',
    description: 'Deep spatial composition, complex multi-object prompts, and cinematic framing.'
  }
];

export const ASPECT_RATIOS = [
  { id: '1:1', label: '1:1 (Square)', desc: 'Ideal for Instagram & Profile Avatars' },
  { id: '16:9', label: '16:9 (Landscape)', desc: 'Ideal for Banners, Headers & Desktop' },
  { id: '9:16', label: '9:16 (Portrait)', desc: 'Ideal for Mobile Stories, Reels & Shorts' },
  { id: '4:3', label: '4:3 (Classic)', desc: 'Standard photo landscape ratio' },
  { id: '3:4', label: '3:4 (Tall)', desc: 'Standard photo portrait ratio' }
];

const SAMPLE_IMAGE_PROMPTS = [
  "Create a vibrant infographic that explains photosynthesis as if it were a recipe for a plant's favorite food with sunlight, water, and CO2 in a colorful kids cookbook style.",
  "Futuristic cyberpunk Manila street with neon billboards, electric jeepneys, rain reflections, and cinematic volumetric amber lighting in 8K resolution.",
  "Cute 3D Pixar-style baby tarsier wearing tiny aviator glasses and a leather jacket resting on a lush tropical palm leaf.",
  "Hyperrealistic tropical sunset over Palawan with crystal turquoise waters, limestone cliffs, and warm glowing golden horizon."
];

export const getDefaultFallbackSvgUri = (aspectRatio = '1:1'): string => {
  const w = aspectRatio === '16:9' ? 1280 : aspectRatio === '9:16' ? 720 : 1024;
  const h = aspectRatio === '16:9' ? 720 : aspectRatio === '9:16' ? 1280 : 1024;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#1e1b4b"/>
        <stop offset="50%" stop-color="#4338ca"/>
        <stop offset="100%" stop-color="#0f172a"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.8"/>
        <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#bg)"/>
    <circle cx="${Math.round(w/2)}" cy="${Math.round(h/2)}" r="${Math.round(Math.min(w,h)*0.35)}" fill="url(#glow)"/>
    <circle cx="${Math.round(w/2)}" cy="${Math.round(h/2)}" r="${Math.round(Math.min(w,h)*0.18)}" fill="#fef08a"/>
    <path d="M 0 ${Math.round(h*0.75)} Q ${Math.round(w*0.3)} ${Math.round(h*0.55)} ${Math.round(w*0.6)} ${Math.round(h*0.7)} T ${w} ${Math.round(h*0.65)} L ${w} ${h} L 0 ${h} Z" fill="#09090b" fill-opacity="0.85"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

export const resolveImageSrc = (item?: { imageUrl?: string; imageBase64?: string; aspectRatio?: string } | null): string => {
  if (!item) return getDefaultFallbackSvgUri();
  const url = (item.imageUrl || '').trim();
  const b64 = (item.imageBase64 || '').trim();

  if (url && (url.startsWith('data:image/') || url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:'))) {
    return url;
  }
  if (b64) {
    if (b64.startsWith('data:image/')) return b64;
    return `data:image/png;base64,${b64}`;
  }
  if (url) {
    if (url.startsWith('data:')) return url;
    return `data:image/png;base64,${url}`;
  }
  return getDefaultFallbackSvgUri(item.aspectRatio);
};

// Quota rate limits config per tier for AI Images
export const getGeminiImageQuotaLimit = (tier?: QuotaTierName): { limit: number; isUnlimited: boolean } => {
  switch (tier) {
    case 'Free':
      return { limit: 10, isUnlimited: false };
    case 'Bronze':
      return { limit: 50, isUnlimited: false };
    case 'Silver':
      return { limit: 100, isUnlimited: false };
    case 'Ruby':
      return { limit: 250, isUnlimited: false };
    case 'Gold':
      return { limit: 500, isUnlimited: false };
    case 'Diamond':
      return { limit: 1000, isUnlimited: false };
    case 'Platinum':
    case 'Sapphire':
    case 'Emerald':
    case 'Amethyst':
    case 'Pearl':
    case 'Obsidian':
    case 'Titanium':
      return { limit: 5000, isUnlimited: true };
    default:
      return { limit: 10, isUnlimited: false };
  }
};

const getMonthKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

interface GenerateAIImageViewProps {
  currentUser?: any;
  currentUserProfile?: UserProfile | null;
  activeQuotaTier?: QuotaTierName;
  onNavigateUpgrade?: () => void;
}

export function GenerateAIImageView({
  currentUser,
  currentUserProfile,
  activeQuotaTier = 'Free',
  onNavigateUpgrade
}: GenerateAIImageViewProps) {
  const [activeTab, setActiveTab] = useState<'generate' | 'grid'>('generate');
  const [promptInput, setPromptInput] = useState('');
  const [selectedModel, setSelectedModel] = useState<GeminiImageModelId>('gemini-3.1-flash-lite-image');
  const [selectedAspectRatio, setSelectedAspectRatio] = useState('1:1');
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Monthly image generations quota tracking
  const [monthlyImagesUsed, setMonthlyImagesUsed] = useState<number>(() => {
    try {
      const monthKey = getMonthKey();
      const stored = localStorage.getItem(`dmm_gemini_monthly_images_${monthKey}`) || localStorage.getItem(`dmm_gemini_daily_images_${monthKey}`);
      return stored ? parseInt(stored, 10) : 0;
    } catch {
      return 0;
    }
  });

  // Calculate image quota limits
  const { limit: imageQuotaLimit, isUnlimited } = getGeminiImageQuotaLimit(activeQuotaTier);
  const remainingImages = isUnlimited ? Infinity : Math.max(0, imageQuotaLimit - monthlyImagesUsed);
  const isImageQuotaExceeded = !isUnlimited && remainingImages <= 0;
  const imageUsagePercentage = isUnlimited ? 0 : Math.min(100, Math.round((monthlyImagesUsed / imageQuotaLimit) * 100));

  // Latest generated photo - initialized from saved photos if available
  const [latestGenerated, setLatestGenerated] = useState<GeneratedPhotoItem | null>(() => {
    try {
      const stored = localStorage.getItem('dmm_generated_ai_photos');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed[0];
        }
      }
    } catch {
      // ignore
    }
    return null;
  });

  // My Photo Grid Collection
  const [myPhotos, setMyPhotos] = useState<GeneratedPhotoItem[]>(() => {
    try {
      const stored = localStorage.getItem('dmm_generated_ai_photos');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // ignore
    }
    return [];
  });

  // Lightbox preview modal state
  const [lightboxPhoto, setLightboxPhoto] = useState<GeneratedPhotoItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedBase64Id, setCopiedBase64Id] = useState<string | null>(null);
  const [showBase64BoxId, setShowBase64BoxId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [gridSearch, setGridSearch] = useState('');

  // Image AI Generation Error Popup state
  const [errorPopup, setErrorPopup] = useState<{
    title: string;
    message: string;
    isQuota?: boolean;
    suggestion?: string;
  } | null>(null);

  const modelDropdownRef = useRef<HTMLDivElement>(null);

  // Sync My Photos to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem('dmm_generated_ai_photos', JSON.stringify(myPhotos));
    } catch {
      // ignore
    }
  }, [myPhotos]);

  // Click outside model dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (modelDropdownRef.current && !modelDropdownRef.current.contains(e.target as Node)) {
        setIsModelDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleGenerateImage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = promptInput.trim();
    if (!trimmed || isGenerating) return;

    if (isImageQuotaExceeded) {
      const msg = `AI image quota reached. You have reached your monthly limit of ${imageQuotaLimit} image generations for your ${activeQuotaTier} Plan. Please upgrade your plan for higher monthly limits or unlimited generations.`;
      setErrorMessage(msg);
      setErrorPopup({
        title: 'AI image quota reached.',
        message: msg,
        isQuota: true,
        suggestion: `Your ${activeQuotaTier} Plan allows ${imageQuotaLimit} image generations per month. Upgrade to a higher plan or wait for the monthly quota reset.`
      });
      return;
    }

    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const res = await fetch(getApiUrl('/api/gemini/generate-image'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          model: selectedModel,
          aspectRatio: selectedAspectRatio
        })
      });

      let data: any = null;
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        try {
          data = await res.json();
        } catch {
          data = null;
        }
      }
      if (!res.ok || !data) {
        throw new Error(data?.error || 'Failed to generate AI image.');
      }

      // Record successful image generation quota usage
      const newCount = monthlyImagesUsed + 1;
      setMonthlyImagesUsed(newCount);
      try {
        const monthKey = getMonthKey();
        localStorage.setItem(`dmm_gemini_monthly_images_${monthKey}`, String(newCount));
        window.dispatchEvent(new Event('dmm-image-quota-updated'));
      } catch {}

      const newItem: GeneratedPhotoItem = {
        id: `img-${Date.now()}`,
        imageUrl: data.imageUrl,
        imageBase64: data.imageBase64,
        prompt: data.prompt || trimmed,
        modelUsed: data.modelUsed || selectedModel,
        aspectRatio: data.aspectRatio || selectedAspectRatio,
        createdAt: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })
      };

      setLatestGenerated(newItem);
      setMyPhotos((prev) => [newItem, ...prev]);
      showToast('AI Image generated successfully and added to My Photo Grid!');
    } catch (err: any) {
      console.error('Image Generation Error:', err);
      const msg = err.message || 'Something went wrong while generating the AI image.';
      setErrorMessage(msg);

      const isQuota = msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('limit') || msg.toLowerCase().includes('429');
      const isHighDemand = msg.toLowerCase().includes('high demand') || msg.toLowerCase().includes('503') || msg.toLowerCase().includes('busy');

      setErrorPopup({
        title: isQuota ? 'Image Generation Rate Limit' : isHighDemand ? 'Gemini Engine Busy' : 'Image AI Generation Error',
        message: msg,
        isQuota,
        suggestion: isQuota
          ? 'You have reached the maximum monthly image generation quota for your current tier. Upgrading your plan will immediately unlock higher monthly limits.'
          : isHighDemand
          ? 'The AI image rendering servers are temporarily experiencing high traffic. Please wait a moment and click "Try Again".'
          : 'Check your prompt for any restricted words or try selecting a different aspect ratio or Gemini model.'
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = (photo: GeneratedPhotoItem) => {
    try {
      const link = document.createElement('a');
      link.href = photo.imageUrl;
      link.download = `ai-generated-${photo.id}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Image downloaded successfully!');
    } catch {
      window.open(photo.imageUrl, '_blank');
    }
  };

  const handleCopyPrompt = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    showToast('Prompt copied to clipboard!');
  };

  const handleCopyBase64 = async (photo: GeneratedPhotoItem) => {
    let base64Str = photo.imageBase64 || '';
    if (!base64Str && photo.imageUrl) {
      if (photo.imageUrl.startsWith('data:image')) {
        base64Str = photo.imageUrl;
      } else {
        try {
          const res = await fetch(photo.imageUrl);
          const blob = await res.blob();
          const reader = new FileReader();
          base64Str = await new Promise<string>((resolve) => {
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(blob);
          });
        } catch {
          base64Str = photo.imageUrl;
        }
      }
    }
    if (base64Str) {
      navigator.clipboard.writeText(base64Str);
      setCopiedBase64Id(photo.id);
      setTimeout(() => setCopiedBase64Id(null), 2000);
      showToast('Base64 image string copied to clipboard!');
    }
  };

  const handleDeletePhoto = (id: string) => {
    setMyPhotos((prev) => prev.filter((p) => p.id !== id));
    if (latestGenerated?.id === id) {
      setLatestGenerated(null);
    }
    if (lightboxPhoto?.id === id) {
      setLightboxPhoto(null);
    }
    showToast('Photo removed from grid');
  };

  const handleReusePrompt = (photo: GeneratedPhotoItem) => {
    setPromptInput(photo.prompt);
    if (photo.aspectRatio) {
      setSelectedAspectRatio(photo.aspectRatio);
    }
    setActiveTab('generate');
    showToast('Prompt loaded into generator!');
  };

  const filteredPhotos = myPhotos.filter((p) =>
    p.prompt.toLowerCase().includes(gridSearch.toLowerCase().trim())
  );

  const currentSelectedModelObj =
    GEMINI_IMAGE_MODELS.find((m) => m.id === selectedModel) || GEMINI_IMAGE_MODELS[0];

  return (
    <div className="w-full max-w-6xl mx-auto space-y-4 sm:space-y-6 pb-12 px-1 sm:px-2 md:px-0">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-60 bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 px-4 py-2.5 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border border-amber-500/30 animate-in fade-in slide-in-from-top-3 duration-200">
          <Check size={15} className="text-amber-400 stroke-[3]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Banner Header with Tab Switcher & Models Dropdown */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/5 dark:from-amber-950/40 dark:via-zinc-900 dark:to-zinc-900 border border-amber-500/20 dark:border-zinc-800 rounded-2xl sm:rounded-3xl p-4 sm:p-5 md:p-6 shadow-sm">
        {/* Title Info */}
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-amber-500 via-amber-600 to-orange-500 text-zinc-950 flex items-center justify-center shrink-0 shadow-md ring-2 sm:ring-4 ring-amber-500/20">
            <Wand2 size={22} className="stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl md:text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-50 font-sans">
                Generate AI Image
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-zinc-950 text-[9px] sm:text-[10px] font-black uppercase tracking-wider shadow-2xs">
                Gemini 3.1
              </span>
              <span className="px-2 py-0.5 rounded-full bg-zinc-900 dark:bg-zinc-800 text-amber-400 border border-amber-500/30 text-[9px] sm:text-[10px] font-bold tracking-tight">
                {activeQuotaTier} Plan
              </span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">
              Transform prompts into photorealistic artworks, infographics, and concept art
            </p>
          </div>
        </div>

        {/* Action Controls: Tabs + Gemini Image Models Dropdown */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
          {/* Main Navigation Tabs */}
          <div className="inline-flex items-center p-1 rounded-2xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shadow-2xs w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab('generate')}
              className={`flex-1 sm:flex-initial justify-center px-3.5 py-2 sm:py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 touch-manipulation min-h-[38px] ${
                activeTab === 'generate'
                  ? 'bg-amber-500 text-zinc-950 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <Wand2 size={13} className="shrink-0" />
              <span>Generate</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('grid')}
              className={`flex-1 sm:flex-initial justify-center px-3.5 py-2 sm:py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 touch-manipulation min-h-[38px] ${
                activeTab === 'grid'
                  ? 'bg-amber-500 text-zinc-950 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <Grid size={13} className="shrink-0" />
              <span className="truncate">My Photo Grid</span>
              <span className="px-1.5 py-0.2 rounded-full bg-zinc-900 text-white dark:bg-zinc-700 text-[10px] font-mono font-bold shrink-0">
                {myPhotos.length}
              </span>
            </button>
          </div>

          {/* Gemini Image Models Dropdown Menu */}
          <div ref={modelDropdownRef} className="relative w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setIsModelDropdownOpen((prev) => !prev)}
              className="w-full sm:w-auto inline-flex items-center justify-between sm:justify-center gap-2 px-3.5 py-2.5 sm:py-2 rounded-2xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-amber-500 transition-all cursor-pointer shadow-2xs active:scale-98 touch-manipulation min-h-[38px]"
            >
              <div className="flex items-center gap-2 truncate">
                <Bot size={14} className="text-amber-500 shrink-0" />
                <span className="truncate max-w-[200px] sm:max-w-[160px] md:max-w-none">{currentSelectedModelObj.name}</span>
              </div>
              <ChevronDown size={13} className={`text-zinc-400 transition-transform shrink-0 ${isModelDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isModelDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 max-w-[90vw] bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95">
                <div className="px-4 py-2 border-b border-zinc-100 dark:border-zinc-800 mb-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                    Gemini Image Models
                  </span>
                </div>
                {GEMINI_IMAGE_MODELS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedModel(m.id);
                      setIsModelDropdownOpen(false);
                    }}
                    className={`w-full px-4 py-2.5 text-left flex items-start justify-between gap-2 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer ${
                      selectedModel === m.id ? 'bg-amber-50/70 dark:bg-amber-950/30' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                          {m.name}
                        </span>
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-semibold">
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
            )}
          </div>
        </div>
      </div>

      {/* Error Alert - Mobile & Tablet Responsive */}
      {errorMessage && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="text-rose-600 dark:text-rose-400 shrink-0" />
            <span className="font-semibold">{errorMessage}</span>
          </div>
          {onNavigateUpgrade && (
            <button
              type="button"
              onClick={onNavigateUpgrade}
              className="w-full sm:w-auto justify-center px-3.5 py-2 sm:py-1.5 bg-amber-500 text-zinc-950 rounded-xl text-xs font-black shrink-0 hover:bg-amber-400 cursor-pointer flex items-center gap-1 shadow-xs active:scale-95 touch-manipulation min-h-[36px]"
            >
              <span>Upgrade Plan</span>
              <ArrowUpRight size={13} />
            </button>
          )}
        </div>
      )}

      {/* TAB 1: GENERATE AI IMAGE */}
      {activeTab === 'generate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Left Column: Generator Form & Controls */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-5">
            <div className="bg-white dark:bg-zinc-900/90 rounded-3xl border border-zinc-200/90 dark:border-zinc-800 p-4 sm:p-6 shadow-xl space-y-5">
              {/* Monthly Images Quota Status Bar */}
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/70 dark:border-zinc-700/60 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-extrabold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                      <Wand2 size={13} className="text-violet-500 shrink-0" />
                      <span>Monthly Quota:</span>
                    </span>
                    <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                      {isUnlimited ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">Unlimited Image Tokens</span>
                      ) : (
                        <span className={remainingImages <= 2 ? 'text-rose-600 dark:text-rose-400 font-black' : 'text-zinc-900 dark:text-zinc-100'}>
                          {remainingImages} of {imageQuotaLimit} tokens remaining this month
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-zinc-200 dark:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold">
                      {activeQuotaTier} Tier
                    </span>
                    {!isUnlimited && onNavigateUpgrade && (
                      <button
                        type="button"
                        onClick={onNavigateUpgrade}
                        className="inline-flex items-center gap-0.5 text-[11px] font-black text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                      >
                        <span>Upgrade</span>
                        <ArrowUpRight size={12} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                {!isUnlimited && (
                  <div className="w-full bg-zinc-200 dark:bg-zinc-700 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        imageUsagePercentage > 85 ? 'bg-rose-500' : imageUsagePercentage > 60 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${imageUsagePercentage}%` }}
                    />
                  </div>
                )}
              </div>

              {/* Form Prompt Input */}
              <form onSubmit={handleGenerateImage} className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="image-prompt-input" className="text-xs font-black text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      <Sparkles size={14} className="text-amber-500" />
                      <span>Image Description Prompt</span>
                    </label>
                    <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">
                      {promptInput.length} chars
                    </span>
                  </div>

                  <textarea
                    id="image-prompt-input"
                    value={promptInput}
                    onChange={(e) => setPromptInput(e.target.value)}
                    disabled={isImageQuotaExceeded}
                    placeholder={
                      isImageQuotaExceeded
                        ? `Monthly AI image quota reached (${imageQuotaLimit}/${imageQuotaLimit}). Upgrade your plan to generate more images...`
                        : "Describe the image in rich detail (subject, environment, lighting, artistic style, camera angle, mood)..."
                    }
                    rows={4}
                    className={`w-full px-4 py-3.5 text-xs sm:text-sm rounded-2xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 placeholder:text-zinc-400 resize-none transition-all leading-relaxed ${
                      isImageQuotaExceeded
                        ? 'bg-zinc-100 dark:bg-zinc-800/40 border border-rose-300 dark:border-rose-900/60 text-zinc-400 cursor-not-allowed'
                        : 'bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900'
                    }`}
                  />
                </div>

                {/* Aspect Ratio Selector */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                    <Sliders size={13} className="text-amber-500" />
                    <span>Aspect Ratio</span>
                  </label>
                  <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 gap-1.5 sm:gap-2">
                    {ASPECT_RATIOS.map((ratio) => {
                      const isSelected = selectedAspectRatio === ratio.id;
                      return (
                        <button
                          key={ratio.id}
                          type="button"
                          onClick={() => setSelectedAspectRatio(ratio.id)}
                          className={`p-2.5 sm:p-2 rounded-xl sm:rounded-2xl border text-center transition-all cursor-pointer min-h-[46px] flex flex-col items-center justify-center touch-manipulation active:scale-95 ${
                            isSelected
                              ? 'bg-amber-500 text-zinc-950 border-amber-500 font-black shadow-xs ring-2 ring-amber-500/20'
                              : 'bg-zinc-50 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700/80 text-zinc-700 dark:text-zinc-300 hover:border-amber-400 font-semibold text-xs'
                          }`}
                        >
                          <div className="text-xs font-bold">{ratio.id}</div>
                          <div className="text-[9px] opacity-80 truncate">{ratio.label.split(' ')[1] || ''}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* GENERATE AI IMAGE BUTTON WITH QUOTA LIMITS - Mobile & Tablet Responsive */}
                {isImageQuotaExceeded ? (
                  <button
                    type="button"
                    onClick={onNavigateUpgrade}
                    className="w-full py-3.5 sm:py-4 px-3 bg-gradient-to-r from-rose-500 via-amber-600 to-orange-500 hover:from-rose-400 hover:to-orange-400 text-white font-black text-xs sm:text-sm rounded-2xl flex flex-wrap sm:flex-nowrap items-center justify-center gap-2 shadow-lg active:scale-98 transition-all cursor-pointer min-h-[48px] sm:min-h-[52px] touch-manipulation"
                    title="Monthly image quota limit reached. Click to Upgrade plan"
                  >
                    <Lock size={16} className="stroke-[2.5] shrink-0" />
                    <span className="truncate">Upgrade Plan to Generate More Images</span>
                    <span className="px-2 py-0.5 rounded-lg bg-black/25 text-[10px] sm:text-[11px] font-mono font-black border border-white/20 shrink-0">
                      0/{imageQuotaLimit} left
                    </span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!promptInput.trim() || isGenerating}
                    className="w-full py-3.5 sm:py-4 px-3 bg-gradient-to-r from-amber-500 via-amber-600 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-40 text-zinc-950 font-black text-xs sm:text-sm rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 active:scale-98 transition-all cursor-pointer disabled:cursor-not-allowed min-h-[48px] sm:min-h-[52px] touch-manipulation"
                    title={`Generate AI Image (${isUnlimited ? 'Unlimited' : `${remainingImages}/${imageQuotaLimit} Image Tokens remaining this month`})`}
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 size={18} className="animate-spin shrink-0" />
                        <span className="truncate">Generating with {currentSelectedModelObj.name.split('(')[0].trim()}...</span>
                      </>
                    ) : (
                      <>
                        <Wand2 size={18} className="stroke-[2.5] shrink-0" />
                        <span>Generate AI Image</span>
                        <span className="px-2 py-0.5 rounded-lg bg-zinc-950/20 text-[10px] sm:text-[11px] font-mono font-black text-zinc-950 border border-zinc-950/15 shrink-0">
                          {isUnlimited ? '∞' : `${remainingImages}/${imageQuotaLimit} Tokens`}
                        </span>
                      </>
                    )}
                  </button>
                )}
              </form>

              {/* Sample Prompts Suggestion Bar */}
              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
                    Try Sample Prompts:
                  </span>
                </div>
                <div className="space-y-1.5">
                  {SAMPLE_IMAGE_PROMPTS.map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPromptInput(prompt)}
                      className="w-full text-left p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-zinc-700/60 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 text-[11px] leading-relaxed transition-colors cursor-pointer hover:text-amber-600 dark:hover:text-amber-400 flex items-start gap-2"
                    >
                      <Sparkles size={12} className="text-amber-500 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{prompt}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Active Result Preview Card */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white dark:bg-zinc-900/90 rounded-3xl border border-zinc-200/90 dark:border-zinc-800 p-4 sm:p-5 shadow-xl flex flex-col items-center justify-center min-h-[420px]">
              {isGenerating ? (
                <div className="py-16 flex flex-col items-center text-center space-y-4">
                  <div className="w-16 h-16 rounded-3xl bg-amber-500/10 text-amber-500 flex items-center justify-center animate-pulse">
                    <Loader2 size={32} className="animate-spin" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-black text-zinc-900 dark:text-zinc-50">
                      Creating your masterpiece...
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-xs">
                      {currentSelectedModelObj.name} is rendering high-fidelity visuals based on your prompt.
                    </p>
                  </div>
                </div>
              ) : latestGenerated ? (
                <div className="w-full space-y-4">
                  {/* Image Display Card */}
                  <div className="relative rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-950 shadow-md group w-full flex items-center justify-center min-h-[260px] sm:min-h-[320px]">
                    <img
                      src={resolveImageSrc(latestGenerated)}
                      alt={latestGenerated.prompt || 'Generated AI Image'}
                      className="w-full h-auto object-contain max-h-[420px] mx-auto rounded-2xl transition-transform duration-300 group-hover:scale-[1.01]"
                      loading="eager"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        if (latestGenerated?.imageBase64 && !target.src.includes(latestGenerated.imageBase64.slice(0, 30))) {
                          target.src = `data:image/png;base64,${latestGenerated.imageBase64}`;
                        }
                      }}
                    />

                    {/* Floating Badges */}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-lg bg-zinc-950/80 text-white text-[10px] font-mono font-bold backdrop-blur-md shadow-xs border border-white/10">
                        {latestGenerated.aspectRatio}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-amber-500/90 text-zinc-950 text-[10px] font-black backdrop-blur-md shadow-xs flex items-center gap-1">
                        <Sparkles size={11} />
                        <span>AI Rendered</span>
                      </span>
                    </div>

                    {/* Hover Overlay Action Controls */}
                    <div className="absolute inset-0 bg-zinc-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto(latestGenerated)}
                        className="p-3 rounded-2xl bg-white text-zinc-900 font-bold shadow-xl hover:scale-110 transition-transform cursor-pointer flex items-center gap-1.5 text-xs"
                        title="View Fullscreen"
                      >
                        <Maximize2 size={16} />
                        <span>Expand</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload(latestGenerated)}
                        className="p-3 rounded-2xl bg-amber-500 text-zinc-950 font-black shadow-xl hover:scale-110 transition-transform cursor-pointer flex items-center gap-1.5 text-xs"
                        title="Download Image"
                      >
                        <Download size={16} />
                        <span>Download</span>
                      </button>
                    </div>
                  </div>

                  {/* Prompt Display Card */}
                  <div className="p-3.5 bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                        <Sparkles size={13} />
                        <span className="text-[10px] font-black uppercase tracking-wider">
                          Prompt
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleReusePrompt(latestGenerated)}
                          className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 px-2 py-0.5 rounded-md hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60 transition-colors cursor-pointer flex items-center gap-1"
                          title="Reuse this prompt"
                        >
                          <RotateCcw size={11} />
                          <span>Reuse</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyPrompt(latestGenerated.id, latestGenerated.prompt)}
                          className="text-[10px] font-bold text-amber-600 dark:text-amber-400 hover:underline px-2 py-0.5 rounded-md hover:bg-amber-100/50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer flex items-center gap-1"
                        >
                          {copiedId === latestGenerated.id ? (
                            <>
                              <Check size={11} className="text-emerald-500 stroke-[3]" />
                              <span className="text-emerald-500 font-bold">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy size={11} />
                              <span>Copy Prompt</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed font-medium">
                      "{latestGenerated.prompt}"
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-zinc-400 pt-1.5 border-t border-zinc-200/60 dark:border-zinc-700/50">
                      <span className="font-semibold">{latestGenerated.modelUsed}</span>
                      <span className="font-mono">{latestGenerated.aspectRatio}</span>
                    </div>
                  </div>

                  {/* Base64 Image Data Display Section */}
                  <div className="p-3.5 bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                          Base64 Image Data
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-[9px] font-mono">
                          {((latestGenerated.imageBase64 || latestGenerated.imageUrl).length / 1024).toFixed(1)} KB
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyBase64(latestGenerated)}
                        className="text-[10px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer flex items-center gap-1"
                      >
                        {copiedBase64Id === latestGenerated.id ? (
                          <>
                            <Check size={12} className="text-emerald-500 stroke-[3]" />
                            <span className="text-emerald-500 font-bold">Base64 Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy size={12} />
                            <span>Copy Base64</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="relative">
                      <input
                        type="text"
                        readOnly
                        value={latestGenerated.imageBase64 || latestGenerated.imageUrl}
                        onClick={() => handleCopyBase64(latestGenerated)}
                        className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl text-[10px] font-mono text-zinc-600 dark:text-zinc-300 truncate cursor-pointer hover:border-amber-500 focus:outline-hidden transition-colors shadow-2xs"
                        title="Click to copy full Base64 image data URI"
                      />
                    </div>
                  </div>

                  {/* Primary Action Buttons - Mobile & Tablet Responsive */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleDownload(latestGenerated)}
                      className="py-2.5 sm:py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-zinc-950 text-xs font-black flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer min-h-[40px] touch-manipulation"
                    >
                      <Download size={14} className="shrink-0" />
                      <span>Download</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyBase64(latestGenerated)}
                      className="py-2.5 sm:py-2 px-3 rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-xs font-bold hover:opacity-90 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-xs min-h-[40px] touch-manipulation"
                      title="Copy Base64 Data URI"
                    >
                      {copiedBase64Id === latestGenerated.id ? (
                        <Check size={14} className="text-emerald-400 stroke-[3] shrink-0" />
                      ) : (
                        <Copy size={14} className="shrink-0" />
                      )}
                      <span>Base64</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightboxPhoto(latestGenerated)}
                      className="py-2.5 sm:py-2 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5 text-xs font-bold min-h-[40px] touch-manipulation"
                      title="View Fullscreen Lightbox"
                    >
                      <Maximize2 size={14} className="shrink-0" />
                      <span>Expand</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('grid')}
                      className="py-2.5 sm:py-2 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5 text-xs font-bold min-h-[40px] touch-manipulation"
                      title="View All in My Photo Grid"
                    >
                      <Grid size={14} className="shrink-0" />
                      <span>My Grid</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-16 text-center space-y-3">
                  <div className="w-16 h-16 rounded-3xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400 flex items-center justify-center mx-auto">
                    <ImageIcon size={30} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                      No Image Generated Yet
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs mx-auto">
                      Enter a prompt on the left and click Generate AI Image to create visual art.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MY PHOTO GRID */}
      {activeTab === 'grid' && (
        <div className="space-y-3.5 sm:space-y-5 md:space-y-6">
          {/* Header Controls for My Photo Grid - Mobile & Tablet Responsive */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 md:p-5 border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <div className="flex items-center justify-between sm:justify-start gap-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                  <Grid size={17} className="stroke-[2.5]" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-zinc-900 dark:text-zinc-50 leading-none">
                    My Photo Grid
                  </h2>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">
                    Saved AI Generations
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] sm:text-xs font-bold font-mono">
                {myPhotos.length} {myPhotos.length === 1 ? 'Photo' : 'Photos'}
              </span>
            </div>

            {/* Search & Actions Bar - Mobile & Tablet Responsive */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 min-w-0 sm:min-w-[200px]">
                <input
                  type="text"
                  value={gridSearch}
                  onChange={(e) => setGridSearch(e.target.value)}
                  placeholder="Search prompts..."
                  className="w-full pl-3.5 pr-8 py-2 text-xs bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-zinc-900 dark:text-zinc-100 min-h-[38px]"
                />
                {gridSearch && (
                  <button
                    type="button"
                    onClick={() => setGridSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer p-1"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {myPhotos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Are you sure you want to delete all photos in your grid?')) {
                        setMyPhotos([]);
                        setLatestGenerated(null);
                        setLightboxPhoto(null);
                        showToast('All photos removed from grid');
                      }
                    }}
                    className="flex-1 sm:flex-initial justify-center px-3.5 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 border border-rose-200/80 dark:border-rose-900/50 active:scale-95 min-h-[38px] touch-manipulation shadow-2xs"
                    title="Delete all photos in grid"
                  >
                    <Trash2 size={13} className="shrink-0" />
                    <span>Clear Grid</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setActiveTab('generate')}
                  className="flex-1 sm:flex-initial justify-center px-4 py-2 bg-amber-500 text-zinc-950 text-xs font-black rounded-xl hover:bg-amber-400 transition-all cursor-pointer flex items-center gap-1.5 shadow-xs active:scale-95 min-h-[38px] touch-manipulation"
                >
                  <Plus size={14} className="stroke-[3] shrink-0" />
                  <span>New Image</span>
                </button>
              </div>
            </div>
          </div>

          {/* Photo Gallery Grid - Optimized for Mobile (1-2 cols), Tablet (2-3 cols), Desktop (4 cols) */}
          {filteredPhotos.length === 0 ? (
            <div className="py-16 sm:py-20 text-center bg-white dark:bg-zinc-900 rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-800 p-6 space-y-4">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-3xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
                <ImageIcon size={30} />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {gridSearch ? 'No matching photos found' : 'Your Photo Grid is empty'}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
                  {gridSearch ? 'Try a different search keyword.' : 'Generate your first AI image and it will automatically be saved here.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('generate')}
                className="px-4 py-2 sm:px-5 sm:py-2.5 bg-amber-500 text-zinc-950 text-xs font-black rounded-xl hover:bg-amber-400 transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-md"
              >
                <Wand2 size={14} />
                <span>Go to Generator</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4 md:gap-5">
              {filteredPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="group bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-xs hover:shadow-xl transition-all flex flex-col"
                >
                  {/* Photo Container */}
                  <div
                    className="relative aspect-square overflow-hidden bg-zinc-950 cursor-pointer"
                    onClick={() => setLightboxPhoto(photo)}
                  >
                    <img
                      src={resolveImageSrc(photo)}
                      alt={photo.prompt || 'Generated AI Image'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        if (photo?.imageBase64 && !target.src.includes(photo.imageBase64.slice(0, 30))) {
                          target.src = `data:image/png;base64,${photo.imageBase64}`;
                        }
                      }}
                    />

                    {/* Direct Visible Delete Image Icon Button (Top Right) - Mobile & Tablet Accessible */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePhoto(photo.id);
                      }}
                      className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-10 p-1.5 sm:p-2 rounded-xl bg-zinc-950/75 hover:bg-rose-600 text-white transition-all shadow-md backdrop-blur-xs cursor-pointer hover:scale-110 active:scale-95"
                      title="Delete image from Photo Grid"
                    >
                      <Trash2 size={13} className="stroke-[2.5]" />
                    </button>

                    {/* Overlay Action Buttons (Desktop Hover) */}
                    <div className="absolute inset-0 bg-zinc-950/50 opacity-0 group-hover:opacity-100 transition-opacity hidden md:flex items-center justify-center gap-1.5 p-2 pointer-events-none group-hover:pointer-events-auto">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLightboxPhoto(photo);
                        }}
                        className="p-2 rounded-xl bg-white text-zinc-900 font-bold hover:scale-110 transition-transform cursor-pointer shadow-lg"
                        title="View Fullscreen"
                      >
                        <Maximize2 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyBase64(photo);
                        }}
                        className="p-2 rounded-xl bg-zinc-900 text-white font-bold hover:scale-110 transition-transform cursor-pointer shadow-lg"
                        title="Copy Base64 Image String"
                      >
                        {copiedBase64Id === photo.id ? (
                          <Check size={14} className="text-emerald-400 stroke-[3]" />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownload(photo);
                        }}
                        className="p-2 rounded-xl bg-amber-500 text-zinc-950 font-black hover:scale-110 transition-transform cursor-pointer shadow-lg"
                        title="Download Image"
                      >
                        <Download size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleReusePrompt(photo);
                        }}
                        className="p-2 rounded-xl bg-zinc-800 text-white font-bold hover:scale-110 transition-transform cursor-pointer shadow-lg"
                        title="Reuse Prompt"
                      >
                        <RotateCcw size={14} />
                      </button>
                    </div>

                    <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-zinc-950/75 text-white text-[9px] font-mono font-bold backdrop-blur-xs">
                      {photo.aspectRatio}
                    </div>
                  </div>

                  {/* Caption & Metadata - Responsive Card Body */}
                  <div className="p-3 sm:p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                    <p
                      className="text-xs text-zinc-800 dark:text-zinc-200 line-clamp-2 leading-snug font-medium cursor-pointer hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                      onClick={() => setLightboxPhoto(photo)}
                      title={photo.prompt}
                    >
                      {photo.prompt}
                    </p>

                    <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-1 text-[10px] text-zinc-400">
                      <span className="truncate max-w-[90px] sm:max-w-[110px] font-medium">
                        {photo.modelUsed.split(' ')[0]}
                      </span>

                      {/* Touch-Friendly Action Toolbar on Mobile and Tablet */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleReusePrompt(photo)}
                          className="p-2 sm:p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors cursor-pointer active:scale-95 min-w-[32px] min-h-[32px] flex items-center justify-center touch-manipulation"
                          title="Reuse Prompt"
                        >
                          <RotateCcw size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownload(photo)}
                          className="p-2 sm:p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors cursor-pointer active:scale-95 min-w-[32px] min-h-[32px] flex items-center justify-center touch-manipulation"
                          title="Download Image"
                        >
                          <Download size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyBase64(photo)}
                          className="p-2 sm:p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors cursor-pointer active:scale-95 min-w-[32px] min-h-[32px] flex items-center justify-center touch-manipulation"
                          title="Copy Base64 String"
                        >
                          {copiedBase64Id === photo.id ? (
                            <Check size={13} className="text-emerald-500 stroke-[3]" />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePhoto(photo.id)}
                          className="p-2 sm:p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950/50 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer active:scale-95 min-w-[32px] min-h-[32px] flex items-center justify-center touch-manipulation"
                          title="Delete Image"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* LIGHTBOX PREVIEW MODAL - Mobile & Tablet Responsive */}
      <AnimatePresence>
        {lightboxPhoto && (
          <div className="fixed inset-0 z-60 bg-zinc-950/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 md:p-6 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.18 }}
              className="relative max-w-4xl w-full max-h-[92vh] sm:max-h-[90vh] bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-y-auto flex flex-col"
            >
              {/* Header */}
              <div className="px-4 py-3 sm:px-5 sm:py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between sticky top-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md z-10">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-amber-500" />
                  <span className="text-xs sm:text-sm font-black text-zinc-900 dark:text-zinc-50 truncate max-w-[200px] sm:max-w-md">
                    AI Image Preview &bull; {lightboxPhoto.modelUsed}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto(lightboxPhoto.id)}
                    className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                    title="Delete Image"
                  >
                    <Trash2 size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxPhoto(null)}
                    className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Image Display - Responsive Scaling for Phone & Tablet */}
              <div className="bg-zinc-950 p-2 sm:p-4 flex items-center justify-center max-h-[40vh] sm:max-h-[50vh] md:max-h-[58vh] overflow-hidden">
                <img
                  src={resolveImageSrc(lightboxPhoto)}
                  alt={lightboxPhoto.prompt || 'Generated AI Image'}
                  className="max-h-[38vh] sm:max-h-[48vh] md:max-h-[55vh] max-w-full object-contain rounded-xl shadow-2xl"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    if (lightboxPhoto?.imageBase64 && !target.src.includes(lightboxPhoto.imageBase64.slice(0, 30))) {
                      target.src = `data:image/png;base64,${lightboxPhoto.imageBase64}`;
                    }
                  }}
                />
              </div>

              {/* Caption & Actions */}
              <div className="p-3.5 sm:p-5 md:p-6 space-y-3 sm:space-y-3.5 bg-white dark:bg-zinc-900">
                {/* Prompt Card */}
                <div className="p-3 sm:p-3.5 bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                      <Sparkles size={13} />
                      <span className="text-[10px] font-black uppercase tracking-wider">
                        Prompt
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          handleReusePrompt(lightboxPhoto);
                          setLightboxPhoto(null);
                        }}
                        className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 px-2 py-0.5 rounded-md hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60 transition-colors cursor-pointer flex items-center gap-1"
                        title="Reuse this prompt in generator"
                      >
                        <RotateCcw size={11} />
                        <span>Reuse Prompt</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(lightboxPhoto.id, lightboxPhoto.prompt)}
                        className="text-[10px] font-bold text-amber-600 dark:text-amber-400 hover:underline px-2 py-0.5 rounded-md hover:bg-amber-100/50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer flex items-center gap-1"
                      >
                        {copiedId === lightboxPhoto.id ? (
                          <>
                            <Check size={11} className="text-emerald-500 stroke-[3]" />
                            <span className="text-emerald-500 font-bold">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy size={11} />
                            <span>Copy Prompt</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 leading-relaxed font-medium">
                    "{lightboxPhoto.prompt}"
                  </p>
                </div>

                {/* Base64 Image string field */}
                <div className="p-3 sm:p-3.5 bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                        Base64 Image Data (Data URI)
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-[9px] font-mono">
                        {((lightboxPhoto.imageBase64 || lightboxPhoto.imageUrl).length / 1024).toFixed(1)} KB
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyBase64(lightboxPhoto)}
                      className="text-[10px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer flex items-center gap-1"
                    >
                      {copiedBase64Id === lightboxPhoto.id ? (
                        <>
                          <Check size={12} className="text-emerald-500 stroke-[3]" />
                          <span className="text-emerald-500 font-bold">Base64 Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy size={12} />
                          <span>Copy Base64</span>
                        </>
                      )}
                    </button>
                  </div>
                  <input
                    type="text"
                    readOnly
                    value={lightboxPhoto.imageBase64 || lightboxPhoto.imageUrl}
                    onClick={() => handleCopyBase64(lightboxPhoto)}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl text-[10px] font-mono text-zinc-600 dark:text-zinc-300 truncate cursor-pointer hover:border-amber-500 focus:outline-hidden transition-colors shadow-2xs"
                    title="Click to copy full Base64 image data URI"
                  />
                </div>

                {/* Bottom Metadata & Mobile/Tablet Stacked Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                    <span>Aspect: {lightboxPhoto.aspectRatio}</span>
                    <span>&bull;</span>
                    <span className="truncate">Created: {lightboxPhoto.createdAt}</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 md:flex md:items-center gap-2 w-full md:w-auto">
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(lightboxPhoto.id)}
                      className="px-3.5 py-2.5 sm:py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 border border-rose-200 dark:border-rose-900/60 shadow-xs active:scale-95 min-h-[40px] touch-manipulation"
                      title="Delete Image"
                    >
                      <Trash2 size={13} className="shrink-0" />
                      <span>Delete</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyBase64(lightboxPhoto)}
                      className="px-3.5 py-2.5 sm:py-2 rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-xs font-bold hover:opacity-90 transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-xs active:scale-95 min-h-[40px] touch-manipulation"
                    >
                      {copiedBase64Id === lightboxPhoto.id ? (
                        <Check size={13} className="text-emerald-400 stroke-[3] shrink-0" />
                      ) : (
                        <Copy size={13} className="shrink-0" />
                      )}
                      <span>Copy Base64</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyPrompt(lightboxPhoto.id, lightboxPhoto.prompt)}
                      className="px-3.5 py-2.5 sm:py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 min-h-[40px] touch-manipulation"
                    >
                      <Copy size={13} className="shrink-0" />
                      <span>Copy Prompt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(lightboxPhoto)}
                      className="px-4 py-2.5 sm:py-2 rounded-xl bg-amber-500 text-zinc-950 text-xs font-black hover:bg-amber-400 transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5 active:scale-95 min-h-[40px] touch-manipulation"
                    >
                      <Download size={13} className="shrink-0" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* POPUP ALERT: IMAGE AI GENERATION ERROR */}
      <AnimatePresence>
        {errorPopup && (
          <div className="fixed inset-0 z-70 bg-zinc-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 15 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-w-md bg-white dark:bg-zinc-900 rounded-3xl border border-rose-300 dark:border-rose-900/60 shadow-2xl overflow-hidden flex flex-col"
            >
              {/* Top Accent Strip */}
              <div className={`h-2 w-full ${errorPopup.isQuota ? 'bg-gradient-to-r from-amber-500 to-orange-500' : 'bg-gradient-to-r from-rose-500 to-red-600'}`} />

              {/* Modal Header */}
              <div className="p-5 sm:p-6 pb-4 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-md ${
                      errorPopup.isQuota
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-2 ring-amber-500/20'
                        : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 ring-2 ring-rose-500/20'
                    }`}
                  >
                    {errorPopup.isQuota ? (
                      <Lock size={22} className="stroke-[2.5]" />
                    ) : (
                      <AlertTriangle size={22} className="stroke-[2.5]" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-black text-zinc-900 dark:text-zinc-50 leading-tight">
                      {errorPopup.title}
                    </h3>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 font-medium">
                      Gemini Image Generator Engine Notice
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setErrorPopup(null)}
                  className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  title="Close alert"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="px-5 sm:px-6 py-2 space-y-3.5">
                {/* Error message detail box */}
                <div className="p-3.5 rounded-2xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-900 dark:text-rose-300 text-xs leading-relaxed font-medium">
                  {errorPopup.message}
                </div>

                {/* Helpful Suggestion */}
                {errorPopup.suggestion && (
                  <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/70 text-[11px] text-zinc-600 dark:text-zinc-300 flex items-start gap-2.5">
                    <Sparkles size={14} className="text-amber-500 shrink-0 mt-0.5" />
                    <span className="leading-snug">{errorPopup.suggestion}</span>
                  </div>
                )}
              </div>

              {/* Modal Footer / Actions - Mobile & Tablet Responsive */}
              <div className="p-4 sm:p-6 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-2.5 bg-zinc-50/50 dark:bg-zinc-900/50 mt-2">
                <button
                  type="button"
                  onClick={() => setErrorPopup(null)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all cursor-pointer min-h-[40px] flex items-center justify-center active:scale-95 touch-manipulation"
                >
                  Dismiss
                </button>

                {errorPopup.isQuota && onNavigateUpgrade ? (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorPopup(null);
                      onNavigateUpgrade();
                    }}
                    className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 text-xs font-black rounded-xl flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer min-h-[40px] touch-manipulation"
                  >
                    <span>Upgrade Plan</span>
                    <ArrowUpRight size={14} className="stroke-[2.5]" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorPopup(null);
                      handleGenerateImage();
                    }}
                    className="w-full sm:w-auto px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black rounded-xl flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer min-h-[40px] touch-manipulation"
                  >
                    <RefreshCw size={14} className="stroke-[2.5]" />
                    <span>Try Again</span>
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
