import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getApiUrl } from '../utils/apiConfig';
import {
  Plus,
  Search,
  Calendar,
  Clock,
  BookOpen,
  Heart,
  Trash2,
  Pencil,
  Sparkles,
  AlertCircle,
  CheckCircle,
  X,
  Flame,
  Radio,
  Check,
  Copy,
  Layers,
  ListOrdered,
  RotateCcw,
  Send,
  Save,
  Bell,
  BellRing,
  Eye,
  Languages,
  Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  collection,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../firebase';
import { CatchNowItem, CatchNowOption, CatchNowOptionTranslation, UserProfile } from '../types';
import { User as FirebaseUser } from 'firebase/auth';

interface CatchNowViewProps {
  currentUser: FirebaseUser | null;
  currentUserProfile: UserProfile | null;
}

const CATEGORIES = [
  'All',
  'Exclusive Story',
  'Live Catch',
  'Breaking Story',
  'Behind The Scenes',
  'Community Spotlight',
  'Trending Now'
];

const PRESET_COVERS = [
  { label: 'Studio Live', url: 'https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?w=800&auto=format&fit=crop&q=80' },
  { label: 'Broadcast', url: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=800&auto=format&fit=crop&q=80' },
  { label: 'Podcast & News', url: 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=800&auto=format&fit=crop&q=80' },
  { label: 'Filming & Cinema', url: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800&auto=format&fit=crop&q=80' },
  { label: 'Concert & Stage', url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80' }
];

const DEFAULT_ITEMS: CatchNowItem[] = [
  {
    id: 'sample-catch-1',
    title: 'Grand Premiere: Behind the Stage with the All-Star Cast',
    story: `Tonight marks an unforgettable chapter in Philippine entertainment! We went exclusively backstage at the live studio rehearsal to catch up with the director, the lead artists, and the entire production crew. 

From elaborate wardrobe changes to spontaneous acoustic jams in the dressing room, the atmosphere was electrifying. Catch all the unedited clips, candid reactions, and exclusive interviews before the televised nationwide premiere tomorrow night!`,
    date: new Date().toISOString().split('T')[0],
    time: '08:00 PM',
    category: 'Exclusive Story',
    coverPhoto: 'https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?w=800&auto=format&fit=crop&q=80',
    options: [
      {
        id: 'opt-1-1',
        optionNumber: 1,
        title: 'Exclusive Backstage Footage',
        description: 'Unfiltered rehearsal recordings and dressing room live interactions with the cast.',
        translations: [
          {
            id: 'trans-1-1',
            language: 'Filipino',
            title: 'Eksklusibong Kuha sa Likod ng Entablado',
            description: 'Mga live rehearsal at panayam sa dressing room kasama ang buong cast.'
          }
        ]
      },
      {
        id: 'opt-1-2',
        optionNumber: 2,
        title: 'Director Cut Interview',
        description: 'Deep dive into the cinematic vision and unseen audition tapes.'
      }
    ],
    likes: 42,
    authorName: 'DMM Editorial Team'
  },
  {
    id: 'sample-catch-2',
    title: 'Live Countdown: Metro Acoustic Music Festival 2026',
    story: `The much-awaited weekend music festival is officially kicking off! Join over 20 top indie and OPM breakthrough artists for an all-day acoustic celebration. We have prepared an interactive soundstage where viewers can vote on encore songs in real time.`,
    date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    time: '06:30 PM',
    category: 'Live Catch',
    coverPhoto: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80',
    options: [
      {
        id: 'opt-2-1',
        optionNumber: 1,
        title: 'Main Stage Acoustic Pass',
        description: 'Live streaming on Stage A with real-time sound mixer access.'
      },
      {
        id: 'opt-2-2',
        optionNumber: 2,
        title: 'Artist Lounge Q&A Access',
        description: 'Direct interactive chat during break periods and backstage greenroom talks.'
      }
    ],
    likes: 28,
    authorName: 'Live Stage Crew'
  }
];

// GongMan keywords regex (mother and mom moved to GongMen)
const GONGMAN_KEYWORDS_REGEX = /\b(ina|nanay|mama)\b/i;
// GongMen keywords regex (mother and mom)
const GONGMEN_KEYWORDS_REGEX = /\b(mother|mom)\b/i;
// GongStrike keywords regex (stepmother)
const GONGSTRIKE_KEYWORDS_REGEX = /\b(stepmother)\b/i;
// GongHit keywords regex (stepmom)
const GONGHIT_KEYWORDS_REGEX = /\b(stepmom)\b/i;

export const checkGongManKeywords = (text: string): boolean => {
  if (!text) return false;
  return GONGMAN_KEYWORDS_REGEX.test(text);
};

export const checkGongMenKeywords = (text: string): boolean => {
  if (!text) return false;
  return GONGMEN_KEYWORDS_REGEX.test(text);
};

export const checkGongStrikeKeywords = (text: string): boolean => {
  if (!text) return false;
  return GONGSTRIKE_KEYWORDS_REGEX.test(text);
};

export const checkGongHitKeywords = (text: string): boolean => {
  if (!text) return false;
  return GONGHIT_KEYWORDS_REGEX.test(text);
};

export const TRANSLATION_LANGUAGES = [
  'Filipino',
  'English',
  'Cebuano',
  'Ilocano',
  'Pangasinan',
  'Hiligaynon',
  'Bicolano',
  'Waray',
  'Kapampangan',
  'Spanish',
  'Japanese'
];

const TRANSLATION_MAPS: Record<string, Record<string, string>> = {
  Filipino: {
    'exclusive backstage footage': 'Eksklusibong Kuha sa Likod ng Entablado',
    'unfiltered rehearsal recordings and dressing room live interactions with the cast':
      'Mga live rehearsal at panayam sa dressing room kasama ang buong cast.',
    'director cut interview': 'Panayam sa Direktor at Pinasimulang Bersyon',
    'deep dive into the cinematic vision and unseen audition tapes':
      'Malalimang pagtalakay sa direksyon at mga hindi pa naipapalabas na audition tapes.',
    'main stage acoustic pass': 'Pangunahing Pasaporte sa Tugtugang Akustik',
    'live streaming on stage a with real-time sound mixer access':
      'Live streaming sa Stage A na may real-time sound mixer access.',
    'artist lounge q&a access': 'Akses sa Q&A ng mga Artista sa Lounge',
    'direct interactive chat during break periods and backstage greenroom talks':
      'Direktang pakikipag-ugnayan habang may pahinga at mga usapan sa greenroom.'
  },
  Cebuano: {
    'exclusive backstage footage': 'Eksklusibong Kuha Luyo sa Entablado',
    'unfiltered rehearsal recordings and dressing room live interactions with the cast':
      'Dili sinala nga mga rekording sa ensayo ug live nga interaksiyon sa dressing room kauban ang mga aktor.',
    'director cut interview': 'Interbyu sa Bersyon sa Direktor',
    'deep dive into the cinematic vision and unseen audition tapes':
      'Lalom nga pagsusi sa panan-awon sa pelikula ug wala pa makita nga mga teyp sa audition.',
    'main stage acoustic pass': 'Pangunang Pas sa Akustik nga Entablado',
    'live streaming on stage a with real-time sound mixer access':
      'Live streaming sa Stage A nga adunay real-time mixer access.',
    'artist lounge q&a access': 'Akses sa Q&A sa Artist Lounge',
    'direct interactive chat during break periods and backstage greenroom talks':
      'Direkta nga interactive chat sa mga panahon sa pahulay ug panag-istoryahanay sa greenroom.'
  },
  Ilocano: {
    'exclusive backstage footage': 'Eksklusibo a Video iti Likud ti Entablado',
    'unfiltered rehearsal recordings and dressing room live interactions with the cast':
      'Saan a nasala a rekording ti ensayo ken live a panagsasarita iti dressing room kadagiti artista.',
    'director cut interview': 'Interbyu iti Direktor',
    'deep dive into the cinematic vision and unseen audition tapes':
      'Nauneg a panangmatmat iti panagpataud ken saan pay a nakita a teyp ti audition.'
  },
  Spanish: {
    'exclusive backstage footage': 'Metraje Exclusivo Detrás del Escenario',
    'unfiltered rehearsal recordings and dressing room live interactions with the cast':
      'Grabaciones de ensayos sin filtrar e interacciones en vivo en los camerinos con el elenco.',
    'director cut interview': 'Entrevista del Corte del Director',
    'deep dive into the cinematic vision and unseen audition tapes':
      'Profundización en la visión cinematográfica y cintas de audición nunca vistas.'
  },
  Japanese: {
    'exclusive backstage footage': '舞台裏の限定映像',
    'unfiltered rehearsal recordings and dressing room live interactions with the cast':
      'リハーサルの未公開録音と楽屋での出演者とのライブ交流。',
    'director cut interview': 'ディレクターズカットインタビュー',
    'deep dive into the cinematic vision and unseen audition tapes':
      '映画的ビジョンと未公開オーディションテープの深掘り。'
  }
};

export const fallbackTranslateText = (text: string, targetLang: string): string => {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase().replace(/[.,!?;:]/g, '');
  if (TRANSLATION_MAPS[targetLang] && TRANSLATION_MAPS[targetLang][lower]) {
    return TRANSLATION_MAPS[targetLang][lower];
  }
  
  if (targetLang === 'Filipino') {
    return trimmed
      .replace(/\bexclusive\b/gi, 'eksklusibong')
      .replace(/\bbackstage\b/gi, 'sa likod ng entablado')
      .replace(/\bfootage\b/gi, 'mga kuha')
      .replace(/\brecordings\b/gi, 'mga rekording')
      .replace(/\brehearsal\b/gi, 'pagsasanay/ensayo')
      .replace(/\blive\b/gi, 'kasalukuyang')
      .replace(/\binterview\b/gi, 'panayam')
      .replace(/\baccess\b/gi, 'akses')
      .replace(/\bcast\b/gi, 'mga artista')
      .replace(/\bwith the\b/gi, 'kasama ang')
      .replace(/\bwith\b/gi, 'kasama')
      .replace(/\band\b/gi, 'at')
      .replace(/\bfor\b/gi, 'para sa')
      .replace(/\bin the\b/gi, 'sa')
      .replace(/\bin\b/gi, 'sa');
  }

  if (targetLang === 'Cebuano') {
    return trimmed
      .replace(/\bexclusive\b/gi, 'eksklusibong')
      .replace(/\bbackstage\b/gi, 'luyo sa entablado')
      .replace(/\bfootage\b/gi, 'mga kuha')
      .replace(/\blive\b/gi, 'buhi/live')
      .replace(/\binterview\b/gi, 'interbyu')
      .replace(/\bwith\b/gi, 'kauban')
      .replace(/\band\b/gi, 'ug')
      .replace(/\bfor\b/gi, 'alang sa');
  }

  return `[${targetLang}] ${trimmed}`;
};

export function CatchNowView({ currentUser, currentUserProfile }: CatchNowViewProps) {
  const [items, setItems] = useState<CatchNowItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  // Active viewing/editing states
  const [editingItem, setEditingItem] = useState<CatchNowItem | null>(null);
  const [viewingStoryItem, setViewingStoryItem] = useState<CatchNowItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<CatchNowItem | null>(null);

  // Form main fields (now directly in the section)
  const [formTitle, setFormTitle] = useState('');
  const [formStory, setFormStory] = useState('');
  const [formStoryAlternateEnabled, setFormStoryAlternateEnabled] = useState(true);
  const [formDate, setFormDate] = useState(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
  const [formTime] = useState('19:00');
  const [formCategory, setFormCategory] = useState('Exclusive Story');
  const [formCoverPhoto] = useState(PRESET_COVERS[0].url);
  
  // Options state (List of Option Number + Title + Description)
  const [formOptions, setFormOptions] = useState<CatchNowOption[]>([]);
  const [translatingMap, setTranslatingMap] = useState<Record<string, boolean>>({});
  
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedDescription, setCopiedDescription] = useState(false);

  const composerRef = useRef<HTMLDivElement>(null);

  // Today's minimum date in YYYY-MM-DD format (no past dates allowed)
  const todayDateStr = useMemo(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  const localKey = currentUser ? `dmm_catch_now_${currentUser.uid}` : 'dmm_catch_now_guest';
  const draftKey = currentUser ? `dmm_catch_now_fields_${currentUser.uid}` : 'dmm_catch_now_fields_guest';

  // Helper to normalize options from existing items (handling legacy single-option format)
  const normalizeOptions = (item: CatchNowItem): CatchNowOption[] => {
    if (Array.isArray(item.options) && item.options.length > 0) {
      return item.options.map((opt) => {
        const desc = opt.description || '';
        const hasGongMenKeywords = checkGongMenKeywords(desc);
        const hasGongManKeywords = checkGongManKeywords(desc);
        const hasGongStrikeKeywords = checkGongStrikeKeywords(desc);
        const hasGongHitKeywords = checkGongHitKeywords(desc);

        let gongMan = opt.gongManEnabled;
        let gongMen = opt.gongMenEnabled;
        let gongStrike = opt.gongStrikeEnabled;
        let gongHit = opt.gongHitEnabled;

        if (gongMen === undefined) {
          gongMen = hasGongMenKeywords;
        }

        if (gongMan === undefined) {
          gongMan = hasGongManKeywords;
        } else if (hasGongMenKeywords && !hasGongManKeywords && opt.gongMenEnabled === undefined) {
          // Moved from GongMan to GongMen for keywords mother and mom
          gongMan = false;
          gongMen = true;
        }

        if (gongStrike === undefined) {
          gongStrike = hasGongStrikeKeywords;
        }

        if (gongHit === undefined) {
          gongHit = hasGongHitKeywords;
        }

        return {
          ...opt,
          translations: Array.isArray(opt.translations) ? opt.translations : [],
          gongManEnabled: Boolean(gongMan),
          gongMenEnabled: Boolean(gongMen),
          gongStrikeEnabled: Boolean(gongStrike),
          gongHitEnabled: Boolean(gongHit)
        };
      });
    }
    if (item.optionTitle || item.optionDescription) {
      const title = item.optionTitle || 'Option 1';
      const description = item.optionDescription || '';
      return [
        {
          id: `opt-${item.id || Date.now()}-1`,
          optionNumber: item.optionNumber ?? 1,
          title,
          description,
          translations: [],
          gongManEnabled: checkGongManKeywords(description),
          gongMenEnabled: checkGongMenKeywords(description),
          gongStrikeEnabled: checkGongStrikeKeywords(description),
          gongHitEnabled: checkGongHitKeywords(description)
        }
      ];
    }
    return [];
  };

  // Load saved draft fields from localStorage
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed.formTitle) setFormTitle(parsed.formTitle);
        if (parsed.formStory) setFormStory(parsed.formStory);
        if (parsed.formStoryAlternateEnabled !== undefined) setFormStoryAlternateEnabled(Boolean(parsed.formStoryAlternateEnabled));
        if (parsed.formDate && parsed.formDate >= todayDateStr) setFormDate(parsed.formDate);
        if (Array.isArray(parsed.formOptions) && parsed.formOptions.length > 0) setFormOptions(parsed.formOptions);
      }
    } catch (e) {
      console.warn('Error reading saved Catch Now fields from localStorage:', e);
    }
  }, [draftKey, todayDateStr]);

  // Save fields helper
  const saveFieldsToStorage = (
    title: string,
    story: string,
    storyAlternateEnabled: boolean,
    date: string,
    options: CatchNowOption[]
  ) => {
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          formTitle: title,
          formStory: story,
          formStoryAlternateEnabled: storyAlternateEnabled,
          formDate: date,
          formOptions: options
        })
      );
    } catch (e) {
      console.warn('Error saving fields to localStorage:', e);
    }
  };

  // Load items from Firestore with LocalStorage fallback
  useEffect(() => {
    if (!currentUser) {
      const local = localStorage.getItem(localKey);
      if (local) {
        try {
          const parsed: CatchNowItem[] = JSON.parse(local);
          setItems(parsed.map((it) => ({ ...it, options: normalizeOptions(it) })));
        } catch {
          setItems(DEFAULT_ITEMS);
        }
      } else {
        setItems(DEFAULT_ITEMS);
      }
      setLoading(false);
      return;
    }

    const colRef = collection(db, 'users', currentUser.uid, 'catch_now');
    const unsub = onSnapshot(
      colRef,
      (snap) => {
        if (!snap.empty) {
          const docs: CatchNowItem[] = snap.docs.map((d) => {
            const data = d.data() as CatchNowItem;
            return { id: d.id, ...data, options: normalizeOptions(data) };
          });
          setItems(docs.filter((it) => !it.isDeleted));
        } else {
          const local = localStorage.getItem(localKey);
          if (local) {
            try {
              const parsed: CatchNowItem[] = JSON.parse(local);
              setItems(parsed.map((it) => ({ ...it, options: normalizeOptions(it) })));
            } catch {
              setItems(DEFAULT_ITEMS);
            }
          } else {
            setItems(DEFAULT_ITEMS);
          }
        }
        setLoading(false);
      },
      (err) => {
        console.warn('Catch Now Firestore sync notice, using local cache:', err);
        const local = localStorage.getItem(localKey);
        if (local) {
          try {
            const parsed: CatchNowItem[] = JSON.parse(local);
            setItems(parsed.map((it) => ({ ...it, options: normalizeOptions(it) })));
          } catch {
            setItems(DEFAULT_ITEMS);
          }
        } else {
          setItems(DEFAULT_ITEMS);
        }
        setLoading(false);
      }
    );

    return () => unsub();
  }, [currentUser, localKey]);

  const saveLocally = (newItems: CatchNowItem[]) => {
    localStorage.setItem(localKey, JSON.stringify(newItems));
    setItems(newItems);
  };

  const resetForm = () => {
    setEditingItem(null);
    setFormTitle('');
    setFormStory('');
    setFormStoryAlternateEnabled(true);
    setFormDate(todayDateStr);
    setFormCategory('Exclusive Story');
    setFormOptions([]);
    setFormError(null);
    try {
      localStorage.removeItem(draftKey);
    } catch (e) {
      console.warn('Error clearing localStorage draft:', e);
    }
  };

  const startEditStory = (item: CatchNowItem) => {
    setEditingItem(item);
    setFormTitle(item.title);
    setFormStory(item.story);
    setFormStoryAlternateEnabled(item.storyAlternateEnabled !== false);
    setFormDate(item.date < todayDateStr ? todayDateStr : item.date);
    setFormCategory(item.category || 'Exclusive Story');
    setFormOptions(normalizeOptions(item));
    setFormError(null);

    // Scroll smoothly to composer
    composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Option addition and update handlers
  const handleAddOption = () => {
    const nextNumber = formOptions.length + 1;
    const newOption: CatchNowOption = {
      id: `opt-${Date.now()}-${nextNumber}`,
      optionNumber: nextNumber,
      title: '',
      description: '',
      gongManEnabled: false,
      gongMenEnabled: false,
      gongStrikeEnabled: false,
      gongHitEnabled: false
    };
    setFormOptions([...formOptions, newOption]);
  };

  const handleUpdateOption = (index: number, field: keyof CatchNowOption, value: any) => {
    const updated = [...formOptions];
    const currentOpt = { ...updated[index], [field]: value };

    // Automatically enable or disable toggles based on keywords in Description:
    // - GongMan for (ina, nanay, mama)
    // - GongMen for (mother, mom)
    // - GongStrike for (stepmother)
    // - GongHit for (stepmom)
    if (field === 'description') {
      currentOpt.gongManEnabled = checkGongManKeywords(value);
      currentOpt.gongMenEnabled = checkGongMenKeywords(value);
      currentOpt.gongStrikeEnabled = checkGongStrikeKeywords(value);
      currentOpt.gongHitEnabled = checkGongHitKeywords(value);
    }

    updated[index] = currentOpt;
    setFormOptions(updated);
  };

  // Option translation handlers
  const handleAddTranslation = (optionIndex: number) => {
    const updated = [...formOptions];
    const currentOpt = updated[optionIndex];
    const existingTranslations = currentOpt.translations || [];
    
    // Pick next unused language
    const usedLangs = existingTranslations.map((t) => t.language);
    const nextLang = TRANSLATION_LANGUAGES.find((lang) => !usedLangs.includes(lang)) || 'Filipino';

    const newTranslation: CatchNowOptionTranslation = {
      id: `trans-${Date.now()}-${existingTranslations.length + 1}`,
      language: nextLang,
      title: currentOpt.title ? `${currentOpt.title} (${nextLang})` : '',
      description: ''
    };

    updated[optionIndex] = {
      ...currentOpt,
      translations: [...existingTranslations, newTranslation]
    };
    setFormOptions(updated);
  };

  const handleAddTranslationTop = () => {
    if (formOptions.length === 0) {
      const newOption: CatchNowOption = {
        id: `opt-${Date.now()}-1`,
        optionNumber: 1,
        title: '',
        description: '',
        gongManEnabled: false,
        gongMenEnabled: false,
        gongStrikeEnabled: false,
        gongHitEnabled: false,
        translations: [
          {
            id: `trans-${Date.now()}-1`,
            language: 'Filipino',
            title: '',
            description: ''
          }
        ]
      };
      setFormOptions([newOption]);
    } else {
      handleAddTranslation(formOptions.length - 1);
    }
  };

  const handleUpdateTranslation = (
    optionIndex: number,
    translationIndex: number,
    field: keyof CatchNowOptionTranslation,
    value: string
  ) => {
    const updated = [...formOptions];
    const currentOpt = updated[optionIndex];
    const translations = [...(currentOpt.translations || [])];
    translations[translationIndex] = {
      ...translations[translationIndex],
      [field]: value
    };
    updated[optionIndex] = {
      ...currentOpt,
      translations
    };
    setFormOptions(updated);
  };

  const handleRemoveTranslation = (optionIndex: number, translationIndex: number) => {
    const updated = [...formOptions];
    const currentOpt = updated[optionIndex];
    const translations = (currentOpt.translations || []).filter((_, i) => i !== translationIndex);
    updated[optionIndex] = {
      ...currentOpt,
      translations
    };
    setFormOptions(updated);
  };

  const handleTranslateNow = async (optionIndex: number, translationIndex: number) => {
    const currentOpt = formOptions[optionIndex];
    if (!currentOpt) return;
    const currentTrans = currentOpt.translations?.[translationIndex];
    if (!currentTrans) return;

    const sourceText = currentOpt.description?.trim();
    if (!sourceText) {
      setFormError(`Please enter a Description for Option #${currentOpt.optionNumber || optionIndex + 1} before clicking Translate now.`);
      return;
    }

    const stateKey = `${optionIndex}-${translationIndex}`;
    setTranslatingMap((prev) => ({ ...prev, [stateKey]: true }));
    setFormError(null);

    try {
      const response = await fetch(getApiUrl('/api/gemini/translate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: sourceText,
          title: currentOpt.title?.trim() || '',
          targetLanguage: currentTrans.language || 'Filipino'
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();
      if (data.translatedText) {
        handleUpdateTranslation(optionIndex, translationIndex, 'description', data.translatedText);
        if (data.translatedTitle && (!currentTrans.title || currentTrans.title.includes('('))) {
          handleUpdateTranslation(optionIndex, translationIndex, 'title', data.translatedTitle);
        }
      } else {
        throw new Error('No translated text returned');
      }
    } catch (err) {
      console.warn('Translate API unavailable or failed, using fallback translation:', err);
      const fallbackDesc = fallbackTranslateText(sourceText, currentTrans.language || 'Filipino');
      handleUpdateTranslation(optionIndex, translationIndex, 'description', fallbackDesc);
      if (!currentTrans.title && currentOpt.title) {
        handleUpdateTranslation(
          optionIndex,
          translationIndex,
          'title',
          fallbackTranslateText(currentOpt.title, currentTrans.language || 'Filipino')
        );
      }
    } finally {
      setTranslatingMap((prev) => ({ ...prev, [stateKey]: false }));
    }
  };

  const handleQuickTranslateOption = async (optionIndex: number) => {
    const currentOpt = formOptions[optionIndex];
    if (!currentOpt) return;

    const sourceText = currentOpt.description?.trim();
    if (!sourceText) {
      setFormError(`Please enter a Description for Option #${currentOpt.optionNumber || optionIndex + 1} before clicking Translate now.`);
      return;
    }

    if (!currentOpt.translations || currentOpt.translations.length === 0) {
      const newTranslation: CatchNowOptionTranslation = {
        id: `trans-${Date.now()}-1`,
        language: 'Filipino',
        title: currentOpt.title ? `${currentOpt.title} (Filipino)` : '',
        description: 'Translating...'
      };
      const updatedOptions = [...formOptions];
      updatedOptions[optionIndex] = {
        ...currentOpt,
        translations: [newTranslation]
      };
      setFormOptions(updatedOptions);

      const stateKey = `${optionIndex}-0`;
      setTranslatingMap((prev) => ({ ...prev, [stateKey]: true }));
      try {
        const response = await fetch(getApiUrl('/api/gemini/translate'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: sourceText,
            title: currentOpt.title?.trim() || '',
            targetLanguage: 'Filipino'
          })
        });
        if (response.ok) {
          const data = await response.json();
          if (data.translatedText) {
            handleUpdateTranslation(optionIndex, 0, 'description', data.translatedText);
            if (data.translatedTitle) {
              handleUpdateTranslation(optionIndex, 0, 'title', data.translatedTitle);
            }
            return;
          }
        }
        throw new Error('API failed');
      } catch {
        const fallbackDesc = fallbackTranslateText(sourceText, 'Filipino');
        handleUpdateTranslation(optionIndex, 0, 'description', fallbackDesc);
      } finally {
        setTranslatingMap((prev) => ({ ...prev, [stateKey]: false }));
      }
    } else {
      handleTranslateNow(optionIndex, 0);
    }
  };

  const handleToggleGongMan = (index: number) => {
    const updated = [...formOptions];
    updated[index] = {
      ...updated[index],
      gongManEnabled: !updated[index].gongManEnabled
    };
    setFormOptions(updated);
  };

  const handleToggleGongMen = (index: number) => {
    const updated = [...formOptions];
    updated[index] = {
      ...updated[index],
      gongMenEnabled: !updated[index].gongMenEnabled
    };
    setFormOptions(updated);
  };

  const handleToggleGongStrike = (index: number) => {
    const updated = [...formOptions];
    updated[index] = {
      ...updated[index],
      gongStrikeEnabled: !updated[index].gongStrikeEnabled
    };
    setFormOptions(updated);
  };

  const handleToggleGongHit = (index: number) => {
    const updated = [...formOptions];
    updated[index] = {
      ...updated[index],
      gongHitEnabled: !updated[index].gongHitEnabled
    };
    setFormOptions(updated);
  };

  const handleRemoveOption = (index: number) => {
    const filtered = formOptions.filter((_, i) => i !== index);
    const reindexed = filtered.map((opt, i) => ({
      ...opt,
      optionNumber: i + 1
    }));
    setFormOptions(reindexed);
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val < todayDateStr) {
      setFormError(`Past dates are not allowed. Please choose today (${todayDateStr}) or a future date.`);
      setFormDate(todayDateStr);
    } else {
      setFormError(null);
      setFormDate(val);
    }
  };

  const handlePreview = () => {
    const cleanOptions: CatchNowOption[] = formOptions.map((opt, idx) => ({
      id: opt.id || `preview-opt-${idx + 1}`,
      optionNumber: opt.optionNumber || idx + 1,
      title: opt.title.trim() || `Option ${opt.optionNumber || idx + 1}`,
      description: opt.description.trim() || 'No description provided yet.',
      gongManEnabled: Boolean(opt.gongManEnabled),
      gongMenEnabled: Boolean(opt.gongMenEnabled),
      gongStrikeEnabled: Boolean(opt.gongStrikeEnabled),
      gongHitEnabled: Boolean(opt.gongHitEnabled),
      translations: Array.isArray(opt.translations)
        ? opt.translations
            .filter((t) => t.description.trim() || (t.title && t.title.trim()))
            .map((t) => ({
              id: t.id || `trans-${Date.now()}`,
              language: t.language || 'Filipino',
              title: t.title?.trim() || '',
              description: t.description.trim()
            }))
        : []
    }));

    const previewItem: CatchNowItem = {
      id: editingItem?.id || 'preview-draft',
      userId: currentUser?.uid,
      authorName: currentUserProfile?.fullName || currentUser?.displayName || 'Creator',
      authorEmail: currentUser?.email || undefined,
      title: formTitle.trim() || 'Untitled Catch Now Story',
      story: formStory.trim() || 'Story alternate content will appear here.',
      storyAlternateEnabled: formStoryAlternateEnabled,
      date: formDate || todayDateStr,
      time: formTime,
      category: formCategory || 'Exclusive Story',
      coverPhoto: editingItem?.coverPhoto || formCoverPhoto,
      options: cleanOptions,
      likes: editingItem?.likes || 0,
      updatedAt: new Date().toISOString()
    };

    setViewingStoryItem(previewItem);
  };

  const handleCopyDescription = (item: CatchNowItem) => {
    const options = normalizeOptions(item);
    const storyAltSection = item.storyAlternateEnabled !== false
      ? `Story Alternate:\n${item.story || 'None'}`
      : `Story Alternate: [Disabled]`;
    let text = `Title: ${item.title}\n\n${storyAltSection}\n\nDate: ${formatDateDisplay(item.date)}`;
    if (options.length > 0) {
      const formattedOptions = options
        .map((opt) => {
          let tagStr = '';
          if (opt.gongManEnabled) tagStr += ' (GongMan)';
          if (opt.gongMenEnabled) tagStr += ' (GongMen)';
          if (opt.gongStrikeEnabled) tagStr += ' (GongStrike)';
          if (opt.gongHitEnabled) tagStr += ' (GongHit)';
          let optText = `Option ${opt.optionNumber}${tagStr}: ${opt.title}\n${opt.description}`;
          if (opt.translations && opt.translations.length > 0) {
            const transTexts = opt.translations
              .map((t) => `  [${t.language}] ${t.title ? `${t.title}: ` : ''}${t.description}`)
              .join('\n');
            optText += `\nTranslations:\n${transTexts}`;
          }
          return optText;
        })
        .join('\n\n');
      text += `\n\nOptions:\n${formattedOptions}`;
    }
    navigator.clipboard.writeText(text);
    setCopiedDescription(true);
    setTimeout(() => setCopiedDescription(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validation 1: Title
    if (!formTitle.trim()) {
      setFormError('Please enter a Story Title.');
      return;
    }

    // Validation 2: Story Alternate (if enabled)
    if (formStoryAlternateEnabled && !formStory.trim()) {
      setFormError('Please enter the Story Alternate or toggle it to disabled.');
      return;
    }

    // Validation 3: Date (Strictly No Past Dates)
    if (!formDate || formDate < todayDateStr) {
      setFormError(`Date cannot be in the past. Please select today (${todayDateStr}) or any future date.`);
      return;
    }

    // Validation 4: Validate Option entries if any exist
    for (let i = 0; i < formOptions.length; i++) {
      const opt = formOptions[i];
      if (!opt.title.trim()) {
        setFormError(`Please enter a Title for Option #${opt.optionNumber || i + 1}.`);
        return;
      }
      if (!opt.description.trim()) {
        setFormError(`Please enter a Description for Option #${opt.optionNumber || i + 1}.`);
        return;
      }
    }

    const cleanOptions: CatchNowOption[] = formOptions.map((opt, idx) => ({
      id: opt.id || `opt-${Date.now()}-${idx + 1}`,
      optionNumber: opt.optionNumber || idx + 1,
      title: opt.title.trim(),
      description: opt.description.trim(),
      gongManEnabled: Boolean(opt.gongManEnabled),
      gongMenEnabled: Boolean(opt.gongMenEnabled),
      gongStrikeEnabled: Boolean(opt.gongStrikeEnabled),
      gongHitEnabled: Boolean(opt.gongHitEnabled),
      translations: Array.isArray(opt.translations)
        ? opt.translations
            .filter((t) => t.description.trim() || (t.title && t.title.trim()))
            .map((t) => ({
              id: t.id || `trans-${Date.now()}`,
              language: t.language || 'Filipino',
              title: t.title?.trim() || '',
              description: t.description.trim()
            }))
        : []
    }));

    const newItem: CatchNowItem = {
      id: editingItem?.id || `catch-${Date.now()}`,
      userId: currentUser?.uid,
      authorName: currentUserProfile?.fullName || currentUser?.displayName || 'Creator',
      authorEmail: currentUser?.email || undefined,
      title: formTitle.trim(),
      story: formStory.trim(),
      storyAlternateEnabled: formStoryAlternateEnabled,
      date: formDate,
      time: formTime,
      category: formCategory,
      coverPhoto: editingItem?.coverPhoto || formCoverPhoto,
      options: cleanOptions,
      likes: editingItem?.likes || 0,
      updatedAt: new Date().toISOString()
    };

    try {
      // Save fields to local storage
      saveFieldsToStorage(newItem.title, newItem.story, formStoryAlternateEnabled, newItem.date, cleanOptions);

      if (currentUser) {
        const docRef = doc(db, 'users', currentUser.uid, 'catch_now', newItem.id!);
        await setDoc(docRef, {
          ...newItem,
          createdAt: editingItem?.createdAt || serverTimestamp()
        }, { merge: true });
      }

      const updated = editingItem
        ? items.map((it) => (it.id === newItem.id ? newItem : it))
        : [newItem, ...items];
      saveLocally(updated);

      setFormSuccess(true);
      setTimeout(() => {
        setFormSuccess(false);
      }, 1500);
    } catch (err: any) {
      console.error('Error saving Catch Now item:', err);
      saveFieldsToStorage(newItem.title, newItem.story, formStoryAlternateEnabled, newItem.date, cleanOptions);
      const updated = editingItem
        ? items.map((it) => (it.id === newItem.id ? newItem : it))
        : [newItem, ...items];
      saveLocally(updated);
      setFormSuccess(true);
      setTimeout(() => {
        setFormSuccess(false);
      }, 1500);
    }
  };

  const handleDelete = (item: CatchNowItem) => {
    setDeletingItem(item);
  };

  const confirmDelete = async () => {
    if (!deletingItem?.id) return;
    const id = deletingItem.id;

    try {
      if (currentUser) {
        const docRef = doc(db, 'users', currentUser.uid, 'catch_now', id);
        await deleteDoc(docRef);
      }
    } catch (err) {
      console.warn('Firestore deletion error, removing locally:', err);
    }

    const filtered = items.filter((it) => it.id !== id);
    saveLocally(filtered);
    if (viewingStoryItem?.id === id) {
      setViewingStoryItem(null);
    }
    if (editingItem?.id === id) {
      resetForm();
    }
    setDeletingItem(null);
  };

  const handleLike = (id?: string) => {
    if (!id) return;
    const updated = items.map((it) => {
      if (it.id === id) {
        return { ...it, likes: (it.likes || 0) + 1 };
      }
      return it;
    });
    saveLocally(updated);
    if (viewingStoryItem?.id === id) {
      setViewingStoryItem({ ...viewingStoryItem, likes: (viewingStoryItem.likes || 0) + 1 });
    }
  };

  const handleCopyLink = (item: CatchNowItem) => {
    navigator.clipboard?.writeText(window.location.href).then(() => {
      setCopiedId(item.id || 'current');
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      const matchesSearch =
        it.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        it.story.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (it.authorName && it.authorName.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = selectedCategory === 'All' || it.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [items, searchQuery, selectedCategory]);

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const [year, month, day] = dateStr.split('-').map(Number);
      const d = new Date(year, month - 1, day);
      const isToday = dateStr === todayDateStr;
      const formatted = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      return isToday ? `Today • ${formatted}` : formatted;
    } catch {
      return dateStr;
    }
  };

  return (
    <div id="catch-now-container" className="w-full h-full max-w-7xl mx-auto space-y-8 py-2 px-1">
      {/* Inline Catch Now Section Composer (Moved from Popup) */}
      <div
        ref={composerRef}
        id="catch-now-composer-section"
        className="relative bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-6 sm:p-8 shadow-md"
      >
        <div className="flex items-center justify-between pb-5 border-b border-zinc-100 dark:border-zinc-800 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center font-bold">
              <Radio size={20} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-zinc-900 dark:text-zinc-50">
                {editingItem ? 'Edit Catch Now Story' : 'Compose Catch Now Story'}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Create your narrative story, schedule date, and add customizable options.
              </p>
            </div>
          </div>

          {editingItem && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 text-xs font-semibold cursor-pointer transition-colors"
            >
              <RotateCcw size={13} />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>

        {/* Composer Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {formError && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-400">
              <AlertCircle size={16} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {formSuccess && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 flex items-center gap-2.5 text-xs text-emerald-700 dark:text-emerald-400">
              <CheckCircle size={16} className="shrink-0" />
              <span>Story and fields saved to local storage successfully!</span>
            </div>
          )}

          {/* 1. Story Title Input */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                <span>Story Title</span>
                <span className="text-rose-500">*</span>
              </label>
              <span className="text-[10px] text-zinc-400">{formTitle.length}/100</span>
            </div>
            <input
              type="text"
              required
              maxLength={100}
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g. Grand Premiere: Behind the Stage with the All-Star Cast"
              className="w-full px-4 py-3 text-xs sm:text-sm rounded-2xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500 font-semibold"
            />
          </div>

          {/* 2. Story Alternate with Enable and Disable Toggle */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                  <BookOpen size={13} className="text-amber-500" />
                  <span>Story Alternate</span>
                  {formStoryAlternateEnabled && <span className="text-rose-500">*</span>}
                </label>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                    formStoryAlternateEnabled
                      ? 'bg-amber-500 text-zinc-950 font-bold'
                      : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {formStoryAlternateEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>

              {/* Enable / Disable Toggle Switch */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  {formStoryAlternateEnabled ? 'Enabled' : 'Disabled'}
                </span>
                <button
                  type="button"
                  id="toggle-story-alternate"
                  role="switch"
                  aria-checked={formStoryAlternateEnabled}
                  onClick={() => setFormStoryAlternateEnabled(!formStoryAlternateEnabled)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 ${
                    formStoryAlternateEnabled ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-700'
                  }`}
                  title={formStoryAlternateEnabled ? 'Story Alternate Enabled (Click to disable)' : 'Story Alternate Disabled (Click to enable)'}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      formStoryAlternateEnabled ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="relative">
              <input
                type="text"
                disabled={!formStoryAlternateEnabled}
                value={formStory}
                onChange={(e) => setFormStory(e.target.value)}
                placeholder={
                  formStoryAlternateEnabled
                    ? 'e.g. Exclusive Behind the Scenes Coverage & Preview'
                    : 'Story Alternate is disabled (Toggle switch above to enable)'
                }
                className={`w-full px-4 py-3 text-xs sm:text-sm rounded-2xl border transition-all ${
                  formStoryAlternateEnabled
                    ? 'bg-zinc-50 dark:bg-zinc-800/80 border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500 font-semibold'
                    : 'bg-zinc-100 dark:bg-zinc-800/40 border-zinc-200/70 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 cursor-not-allowed opacity-75 italic'
                }`}
              />
            </div>
            {!formStoryAlternateEnabled && (
              <p className="text-[10px] text-zinc-400 dark:text-zinc-500">
                Story Alternate is currently disabled. Toggle the switch to enable alternate story narrative.
              </p>
            )}
          </div>

          {/* 3. Date Selection (Strictly No Past Dates) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                <Calendar size={13} className="text-amber-500" />
                <span>Date (No Past Dates)</span>
                <span className="text-rose-500">*</span>
              </label>
              <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">Min: Today ({todayDateStr})</span>
            </div>
            <input
              type="date"
              required
              min={todayDateStr}
              value={formDate}
              onChange={handleDateChange}
              className="w-full px-4 py-2.5 text-xs rounded-2xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer font-medium"
            />
            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1">
              Enforced schedule: Must be today ({todayDateStr}) or any future date.
            </p>
          </div>

          {/* 4. Story Options ({formOptions.length}) */}
          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-50 dark:bg-zinc-800/40 p-4 rounded-2xl border border-zinc-200/70 dark:border-zinc-800">
              <div>
                <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <Sparkles size={14} className="text-amber-500" />
                  <span>Story Options ({formOptions.length})</span>
                </h4>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Add structured story options with sequential Option Number, Title, and Description.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  id="btn-add-translation-story-options"
                  onClick={handleAddTranslationTop}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-bold border border-zinc-200 dark:border-zinc-700 shadow-2xs active:scale-98 cursor-pointer shrink-0 transition-all"
                  title="Add Translation to Story Options"
                >
                  <Languages size={14} className="text-amber-500" />
                  <span>Add Translation</span>
                </button>

                <button
                  type="button"
                  id="btn-add-another-option"
                  onClick={handleAddOption}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black shadow-amber-500/20 shadow-xs active:scale-98 cursor-pointer shrink-0 transition-all"
                >
                  <Plus size={14} />
                  <span>{formOptions.length === 0 ? 'Add Option' : 'Add Another Option'}</span>
                </button>
              </div>
            </div>

            {/* Render Option Cards */}
            {formOptions.length > 0 && (
              <div className="space-y-3">
                {formOptions.map((opt, idx) => (
                  <motion.div
                    key={opt.id || idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-2xl bg-amber-50/40 dark:bg-zinc-800/50 border border-amber-200/70 dark:border-zinc-700/70 space-y-3 relative"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-amber-500 text-zinc-950 font-black text-xs font-mono">
                          Option {opt.optionNumber || idx + 1}
                          {opt.gongManEnabled ? ' (GongMan)' : ''}
                          {opt.gongMenEnabled ? ' (GongMen)' : ''}
                          {opt.gongStrikeEnabled ? ' (GongStrike)' : ''}
                          {opt.gongHitEnabled ? ' (GongHit)' : ''}
                        </span>
                        <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                          Option Details
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          id={`btn-add-translation-opt-${idx}`}
                          onClick={() => handleAddTranslation(idx)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-amber-200/90 dark:border-zinc-700 hover:bg-amber-50 dark:hover:bg-zinc-700 text-[11px] font-bold cursor-pointer transition-all shadow-2xs"
                          title="Add Translation for this option"
                        >
                          <Languages size={13} className="text-amber-500" />
                          <span>Add Translation</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveOption(idx)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          title="Remove this option"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                        Option Title <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={opt.title}
                        onChange={(e) => handleUpdateOption(idx, 'title', e.target.value)}
                        placeholder="e.g. VIP Soundstage Access"
                        className="w-full px-3.5 py-2 text-xs rounded-xl bg-white dark:bg-zinc-800 border border-amber-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500 font-semibold"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                          Option Description <span className="text-rose-500">*</span>
                        </label>
                        <button
                          type="button"
                          id={`btn-translate-option-description-${idx}`}
                          onClick={() => handleQuickTranslateOption(idx)}
                          disabled={Boolean(translatingMap[`${idx}-0`] || !opt.description?.trim())}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 text-[10px] font-black cursor-pointer transition-all shadow-2xs active:scale-95"
                          title="Translate this description value now"
                        >
                          <Sparkles size={11} className={translatingMap[`${idx}-0`] ? 'animate-spin' : ''} />
                          <span>{translatingMap[`${idx}-0`] ? 'Translating...' : 'Translate now'}</span>
                        </button>
                      </div>
                      <textarea
                        required
                        rows={2}
                        value={opt.description}
                        onChange={(e) => handleUpdateOption(idx, 'description', e.target.value)}
                        placeholder="Write a clear description for this option..."
                        className="w-full px-3.5 py-2 text-xs rounded-xl bg-white dark:bg-zinc-800 border border-amber-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500 resize-y"
                      />
                    </div>

                    {/* Gong Options Toggles Container */}
                    <div className="pt-2.5 border-t border-amber-200/60 dark:border-zinc-700/60 space-y-2.5">
                      {/* 1. GongMan Enable / Disable Toggle */}
                      <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/70 dark:bg-zinc-800/70 border border-amber-100 dark:border-zinc-700/60">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                              opt.gongManEnabled
                                ? 'bg-amber-500 text-zinc-950 font-black shadow-xs'
                                : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-400'
                            }`}
                          >
                            <BellRing size={14} className={opt.gongManEnabled ? 'animate-pulse' : ''} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                                GongMan
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                                  opt.gongManEnabled
                                    ? 'bg-amber-500 text-zinc-950 font-bold'
                                    : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400'
                                }`}
                              >
                                {opt.gongManEnabled ? 'Enabled' : 'Disabled'}
                              </span>
                            </div>
                            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                              {opt.gongManEnabled
                                ? 'Keywords detected in description: (ina, nanay, mama)'
                                : 'Auto-activates on description keywords: (ina, nanay, mama)'}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          id={`toggle-gongman-${idx}`}
                          role="switch"
                          aria-checked={Boolean(opt.gongManEnabled)}
                          onClick={() => handleToggleGongMan(idx)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 ${
                            opt.gongManEnabled ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-700'
                          }`}
                          title={opt.gongManEnabled ? 'GongMan Enabled (Click to disable)' : 'GongMan Disabled (Click to enable)'}
                        >
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              opt.gongManEnabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      {/* 2. GongMen Enable / Disable Toggle */}
                      <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/70 dark:bg-zinc-800/70 border border-amber-100 dark:border-zinc-700/60">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                              opt.gongMenEnabled
                                ? 'bg-amber-500 text-zinc-950 font-black shadow-xs'
                                : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-400'
                            }`}
                          >
                            <BellRing size={14} className={opt.gongMenEnabled ? 'animate-pulse' : ''} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                                GongMen
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                                  opt.gongMenEnabled
                                    ? 'bg-amber-500 text-zinc-950 font-bold'
                                    : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400'
                                }`}
                              >
                                {opt.gongMenEnabled ? 'Enabled' : 'Disabled'}
                              </span>
                            </div>
                            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                              {opt.gongMenEnabled
                                ? 'Keywords detected in description: (mother, mom)'
                                : 'Auto-activates on description keywords: (mother, mom)'}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          id={`toggle-gongmen-${idx}`}
                          role="switch"
                          aria-checked={Boolean(opt.gongMenEnabled)}
                          onClick={() => handleToggleGongMen(idx)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 ${
                            opt.gongMenEnabled ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-700'
                          }`}
                          title={opt.gongMenEnabled ? 'GongMen Enabled (Click to disable)' : 'GongMen Disabled (Click to enable)'}
                        >
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              opt.gongMenEnabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      {/* 3. GongStrike Enable / Disable Toggle */}
                      <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/70 dark:bg-zinc-800/70 border border-amber-100 dark:border-zinc-700/60">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                              opt.gongStrikeEnabled
                                ? 'bg-amber-500 text-zinc-950 font-black shadow-xs'
                                : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-400'
                            }`}
                          >
                            <BellRing size={14} className={opt.gongStrikeEnabled ? 'animate-pulse' : ''} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                                GongStrike
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                                  opt.gongStrikeEnabled
                                    ? 'bg-amber-500 text-zinc-950 font-bold'
                                    : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400'
                                }`}
                              >
                                {opt.gongStrikeEnabled ? 'Enabled' : 'Disabled'}
                              </span>
                            </div>
                            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                              {opt.gongStrikeEnabled
                                ? 'Keywords detected in description: (stepmother)'
                                : 'Auto-activates on description keywords: (stepmother)'}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          id={`toggle-gongstrike-${idx}`}
                          role="switch"
                          aria-checked={Boolean(opt.gongStrikeEnabled)}
                          onClick={() => handleToggleGongStrike(idx)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 ${
                            opt.gongStrikeEnabled ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-700'
                          }`}
                          title={opt.gongStrikeEnabled ? 'GongStrike Enabled (Click to disable)' : 'GongStrike Disabled (Click to enable)'}
                        >
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              opt.gongStrikeEnabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      {/* 4. GongHit Enable / Disable Toggle */}
                      <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/70 dark:bg-zinc-800/70 border border-amber-100 dark:border-zinc-700/60">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                              opt.gongHitEnabled
                                ? 'bg-amber-500 text-zinc-950 font-black shadow-xs'
                                : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-400'
                            }`}
                          >
                            <BellRing size={14} className={opt.gongHitEnabled ? 'animate-pulse' : ''} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                                GongHit
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                                  opt.gongHitEnabled
                                    ? 'bg-amber-500 text-zinc-950 font-bold'
                                    : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400'
                                }`}
                              >
                                {opt.gongHitEnabled ? 'Enabled' : 'Disabled'}
                              </span>
                            </div>
                            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                              {opt.gongHitEnabled
                                ? 'Keywords detected in description: (stepmom)'
                                : 'Auto-activates on description keywords: (stepmom)'}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          id={`toggle-gonghit-${idx}`}
                          role="switch"
                          aria-checked={Boolean(opt.gongHitEnabled)}
                          onClick={() => handleToggleGongHit(idx)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 ${
                            opt.gongHitEnabled ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-700'
                          }`}
                          title={opt.gongHitEnabled ? 'GongHit Enabled (Click to disable)' : 'GongHit Disabled (Click to enable)'}
                        >
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              opt.gongHitEnabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Translations Section for this Option */}
                    {opt.translations && opt.translations.length > 0 ? (
                      <div className="pt-3 border-t border-amber-200/70 dark:border-zinc-700/70 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-200">
                            <Languages size={13} className="text-amber-500" />
                            <span>Translations ({opt.translations.length})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddTranslation(idx)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                          >
                            <Plus size={12} />
                            <span>Add Translation</span>
                          </button>
                        </div>

                        <div className="space-y-3">
                          {opt.translations.map((trans, tIdx) => (
                            <div
                              key={trans.id || tIdx}
                              className="p-3 rounded-xl bg-white dark:bg-zinc-800/90 border border-amber-200/90 dark:border-zinc-700 space-y-2.5 shadow-2xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                                    Language:
                                  </label>
                                  <select
                                    value={trans.language}
                                    onChange={(e) =>
                                      handleUpdateTranslation(idx, tIdx, 'language', e.target.value)
                                    }
                                    className="px-2 py-1 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 font-bold focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
                                  >
                                    {TRANSLATION_LANGUAGES.map((lang) => (
                                      <option key={lang} value={lang}>
                                        {lang}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleRemoveTranslation(idx, tIdx)}
                                  className="p-1 rounded-md text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                  title="Remove this translation"
                                >
                                  <X size={13} />
                                </button>
                              </div>

                              <div>
                                <input
                                  type="text"
                                  value={trans.title || ''}
                                  onChange={(e) =>
                                    handleUpdateTranslation(idx, tIdx, 'title', e.target.value)
                                  }
                                  placeholder={`Translated Title (e.g. ${opt.title || 'Title'} in ${trans.language})`}
                                  className="w-full px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-amber-500 font-medium"
                                />
                              </div>

                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <label className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400">
                                    Description ({trans.language})
                                  </label>
                                  <button
                                    type="button"
                                    id={`btn-translate-now-${idx}-${tIdx}`}
                                    onClick={() => handleTranslateNow(idx, tIdx)}
                                    disabled={Boolean(translatingMap[`${idx}-${tIdx}`])}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 active:scale-95 disabled:opacity-60 text-zinc-950 text-[10px] font-black shadow-2xs cursor-pointer transition-all"
                                    title={`Translate description value into ${trans.language} now`}
                                  >
                                    <Sparkles size={11} className={translatingMap[`${idx}-${tIdx}`] ? 'animate-spin' : ''} />
                                    <span>{translatingMap[`${idx}-${tIdx}`] ? 'Translating...' : 'Translate now'}</span>
                                  </button>
                                </div>
                                <textarea
                                  rows={2}
                                  value={trans.description}
                                  onChange={(e) =>
                                    handleUpdateTranslation(idx, tIdx, 'description', e.target.value)
                                  }
                                  placeholder={`Write description in ${trans.language}... or click "Translate now"`}
                                  className="w-full px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-amber-500 resize-y"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-amber-200/50 dark:border-zinc-700/50 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleAddTranslation(idx)}
                          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 cursor-pointer"
                        >
                          <Languages size={12} />
                          <span>+ Add Translation</span>
                        </button>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={resetForm}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              id="btn-preview-catch-now"
              onClick={handlePreview}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 text-xs font-bold transition-all border border-zinc-200 dark:border-zinc-700 cursor-pointer active:scale-98"
              title="Preview Story & Options"
            >
              <Eye size={14} className="text-amber-500" />
              <span>Preview</span>
            </button>
            <button
              type="submit"
              id="btn-save-catch-now"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black transition-all shadow-md active:scale-98 cursor-pointer"
            >
              <Save size={14} />
              <span>Save</span>
            </button>
          </div>
        </form>
      </div>

      {/* Stories Feed / Catalog Section */}
      <div id="catch-now-stories-section" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-sm">
          <div>
            <h3 className="text-base sm:text-lg font-black text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <Flame size={18} className="text-amber-500" />
              <span>Catch Now Stories ({filteredItems.length})</span>
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Browse published narratives, explore alternate storylines, and review story options.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search Input */}
            <div className="relative min-w-[220px]">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search stories, alternates..."
                className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-zinc-400 hover:text-zinc-600"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500 font-semibold cursor-pointer"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Stories Grid */}
        {filteredItems.length === 0 ? (
          <div className="py-16 text-center bg-white dark:bg-zinc-900 rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-800 p-8 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center mx-auto">
              <BookOpen size={22} />
            </div>
            <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">No stories found</h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
              {searchQuery || selectedCategory !== 'All'
                ? 'Try adjusting your search or category filter to discover more Catch Now stories.'
                : 'Compose your first Catch Now story above to see it appear here.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredItems.map((item) => {
              const opts = normalizeOptions(item);
              const isAltEnabled = item.storyAlternateEnabled !== false;

              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div className="p-5 sm:p-6 space-y-4">
                    {/* Header: Date + Alternate Status Badge */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900/40">
                        <Calendar size={11} />
                        <span>{formatDateDisplay(item.date)}</span>
                      </span>

                      {/* Story Alternate Status Badge */}
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${
                          isAltEnabled
                            ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300/60 dark:border-amber-800/60'
                            : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700'
                        }`}
                        title={isAltEnabled ? 'Story Alternate is enabled' : 'Story Alternate is disabled'}
                      >
                        <BookOpen size={10} />
                        <span>Alternate: {isAltEnabled ? 'Enabled' : 'Disabled'}</span>
                      </span>
                    </div>

                    {/* Title */}
                    <div>
                      <h4 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight leading-snug line-clamp-2">
                        {item.title}
                      </h4>
                      {item.authorName && (
                        <p className="text-[11px] text-zinc-400 mt-1">
                          By {item.authorName}
                        </p>
                      )}
                    </div>

                    {/* Story Alternate Snippet */}
                    <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[9px] font-black uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                          Story Alternate
                        </span>
                        <span
                          className={`text-[9px] font-bold ${
                            isAltEnabled ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400'
                          }`}
                        >
                          {isAltEnabled ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-700 dark:text-zinc-300 line-clamp-3 leading-relaxed">
                        {isAltEnabled && item.story ? (
                          item.story
                        ) : (
                          <span className="italic text-zinc-400">Story Alternate has been disabled for this entry.</span>
                        )}
                      </p>
                    </div>

                    {/* Options Preview */}
                    {opts.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">
                            Options ({opts.length})
                          </span>
                          {opts.some((o) => o.translations && o.translations.length > 0) && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                              <Languages size={10} />
                              <span>Translations</span>
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {opts.slice(0, 3).map((o, idx) => (
                            <span
                              key={o.id || idx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300 truncate max-w-[180px]"
                            >
                              <span>#{o.optionNumber} {o.title}</span>
                              {o.gongManEnabled && (
                                <span className="px-1 rounded bg-amber-500 text-zinc-950 text-[9px] font-black">
                                  GM
                                </span>
                              )}
                              {o.gongMenEnabled && (
                                <span className="px-1 rounded bg-amber-500 text-zinc-950 text-[9px] font-black">
                                  GMen
                                </span>
                              )}
                              {o.gongStrikeEnabled && (
                                <span className="px-1 rounded bg-amber-500 text-zinc-950 text-[9px] font-black">
                                  GStrike
                                </span>
                              )}
                              {o.gongHitEnabled && (
                                <span className="px-1 rounded bg-amber-500 text-zinc-950 text-[9px] font-black">
                                  GHit
                                </span>
                              )}
                              {o.translations && o.translations.length > 0 && (
                                <span className="px-1 rounded bg-amber-200/80 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 text-[9px] font-black">
                                  {o.translations.length}
                                </span>
                              )}
                            </span>
                          ))}
                          {opts.length > 3 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] text-zinc-400">
                              +{opts.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="p-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-800/20 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setViewingStoryItem(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                    >
                      <Eye size={13} />
                      <span>Read Story</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEditStory(item)}
                        className="p-2 rounded-xl text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                        title="Edit story"
                      >
                        <Pencil size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleLike(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        title="Like story"
                      >
                        <Heart size={14} className={item.likes ? 'fill-rose-500 text-rose-500' : ''} />
                        <span>{item.likes || 0}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="p-2 rounded-xl text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        title="Delete story"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Story Detail Reader Modal (for clicking Read Story) */}
      <AnimatePresence>
        {viewingStoryItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/75 backdrop-blur-xs overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-2xl max-h-[90vh] sm:max-h-[85vh] bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-auto flex flex-col"
            >
              {/* Modal Top Close Action */}
              <div className="flex items-center justify-end px-4 sm:px-6 pt-4 pb-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setViewingStoryItem(null)}
                  className="p-2 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 transition-colors cursor-pointer"
                  title="Close preview"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-4 sm:p-6 md:p-8 pt-2 space-y-4 sm:space-y-6 overflow-y-auto min-h-0 flex-1">
                {/* Description Container containing Title, Story Alternate, and Options */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-amber-600 dark:text-amber-400">
                      <Sparkles size={14} />
                      <span>Description</span>
                    </div>

                    <button
                      type="button"
                      id="btn-copy-description"
                      onClick={() => handleCopyDescription(viewingStoryItem)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-amber-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-amber-800 dark:hover:text-amber-400 text-xs font-bold transition-all cursor-pointer shadow-2xs border border-zinc-200/80 dark:border-zinc-700/80 active:scale-95"
                      title="Copy full description content to clipboard"
                    >
                      {copiedDescription ? (
                        <>
                          <Check size={13} className="text-emerald-500 stroke-[2.5]" />
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/90 dark:border-zinc-700/80 space-y-4 sm:space-y-5 shadow-sm">
                    {/* 1. Title */}
                    <div className="space-y-1 pb-3 sm:pb-4 border-b border-zinc-200/70 dark:border-zinc-700/70">
                      <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
                        Title
                      </span>
                      <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 font-sans leading-snug">
                        {viewingStoryItem.title}
                      </h2>
                    </div>

                    {/* 2. Story Alternate */}
                    <div className="space-y-1.5 pb-3 sm:pb-4 border-b border-zinc-200/70 dark:border-zinc-700/70">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
                          Story Alternate
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                            viewingStoryItem.storyAlternateEnabled !== false
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {viewingStoryItem.storyAlternateEnabled !== false ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                      {viewingStoryItem.storyAlternateEnabled !== false ? (
                        <div className="text-xs sm:text-base text-zinc-800 dark:text-zinc-200 font-sans font-medium leading-relaxed whitespace-pre-line">
                          {viewingStoryItem.story || 'No story alternate content provided.'}
                        </div>
                      ) : (
                        <p className="text-xs text-zinc-400 dark:text-zinc-500 italic">
                          Story Alternate has been disabled for this entry.
                        </p>
                      )}
                    </div>

                    {/* 3. Date */}
                    <div className="space-y-1.5 pb-3 sm:pb-4 border-b border-zinc-200/70 dark:border-zinc-700/70">
                      <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
                        Date
                      </span>
                      <div className="inline-flex items-center px-3 py-1.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/50 text-xs font-bold text-amber-900 dark:text-amber-200">
                        <span>{formatDateDisplay(viewingStoryItem.date)}</span>
                      </div>
                    </div>

                    {/* 4. Options {number} */}
                    {normalizeOptions(viewingStoryItem).length > 0 && (
                      <div className="space-y-3 pt-1">
                        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                          <ListOrdered size={13} />
                          <span>Options ({normalizeOptions(viewingStoryItem).length})</span>
                        </div>

                        <div className="space-y-3">
                          {normalizeOptions(viewingStoryItem).map((opt) => (
                            <div
                              key={opt.id || `${opt.optionNumber}-${opt.title}`}
                              className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-white dark:bg-zinc-900/90 border border-amber-200/80 dark:border-zinc-700/80 space-y-2 shadow-2xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="px-2.5 py-0.5 rounded-lg bg-amber-500 text-zinc-950 font-black text-xs font-mono shadow-2xs">
                                    Option {opt.optionNumber}
                                    {opt.gongManEnabled ? ' (GongMan)' : ''}
                                    {opt.gongMenEnabled ? ' (GongMen)' : ''}
                                    {opt.gongStrikeEnabled ? ' (GongStrike)' : ''}
                                    {opt.gongHitEnabled ? ' (GongHit)' : ''}
                                  </span>
                                  <h4 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 font-sans tracking-tight">
                                    {opt.title}
                                  </h4>
                                </div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {opt.gongManEnabled && (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500 text-zinc-950 font-black text-[10px] tracking-wide shadow-2xs">
                                      <BellRing size={11} className="animate-pulse" />
                                      <span>GongMan Active</span>
                                    </span>
                                  )}
                                  {opt.gongMenEnabled && (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500 text-zinc-950 font-black text-[10px] tracking-wide shadow-2xs">
                                      <BellRing size={11} className="animate-pulse" />
                                      <span>GongMen Active</span>
                                    </span>
                                  )}
                                  {opt.gongStrikeEnabled && (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500 text-zinc-950 font-black text-[10px] tracking-wide shadow-2xs">
                                      <BellRing size={11} className="animate-pulse" />
                                      <span>GongStrike Active</span>
                                    </span>
                                  )}
                                  {opt.gongHitEnabled && (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500 text-zinc-950 font-black text-[10px] tracking-wide shadow-2xs">
                                      <BellRing size={11} className="animate-pulse" />
                                      <span>GongHit Active</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 font-normal leading-relaxed pl-1 pt-0.5">
                                {opt.description}
                              </p>

                              {/* Render translations if any exist */}
                              {opt.translations && opt.translations.length > 0 && (
                                <div className="mt-3 pt-2.5 border-t border-amber-100 dark:border-zinc-800 space-y-2">
                                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                                    <Languages size={13} />
                                    <span>Translations ({opt.translations.length})</span>
                                  </div>
                                  <div className="space-y-2 pl-2 border-l-2 border-amber-400/60">
                                    {opt.translations.map((trans, tIdx) => (
                                      <div key={trans.id || tIdx} className="space-y-0.5">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-bold text-[10px]">
                                            {trans.language}
                                          </span>
                                          {trans.title && (
                                            <span className="font-bold text-xs text-zinc-800 dark:text-zinc-200">
                                              {trans.title}
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed pl-0.5">
                                          {trans.description}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-4 border-t border-zinc-100 dark:border-zinc-800 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDelete(viewingStoryItem)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition-colors cursor-pointer border border-rose-200 dark:border-rose-900/50 flex items-center justify-center gap-1.5 min-h-[40px]"
                  >
                    <Trash2 size={14} />
                    <span>Delete Story</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewingStoryItem(null)}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer shadow-xs active:scale-98 min-h-[40px]"
                  >
                    Close Story
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Popup Modal */}
      {deletingItem && (
        <div className="fixed inset-0 z-60 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl border border-zinc-200 dark:border-zinc-800 space-y-4 my-auto animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shrink-0">
              <Trash2 size={24} />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                Delete Catch Now Story?
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Are you sure you want to delete <strong className="text-zinc-800 dark:text-zinc-200">&quot;{deletingItem.title || 'Untitled Story'}&quot;</strong>? This action cannot be undone.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingItem(null)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold transition cursor-pointer min-h-[40px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition cursor-pointer shadow-xs active:scale-95 min-h-[40px]"
              >
                Delete Story
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
