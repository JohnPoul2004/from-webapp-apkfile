import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Plus,
  Search,
  Calendar,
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
  ListOrdered,
  RotateCcw,
  Send,
  Save,
  Bell,
  BellRing,
  Eye,
  Languages,
  Clock,
  FileText,
  CalendarClock,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import { auth, db } from '../firebase';
import {
  CatchNowItem,
  CatchNowOption,
  CatchNowOptionTranslation,
  CatchNowStoryStatus,
  CatchNowStoryTranslation,
  UserProfile
} from '../types';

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

const STATUS_FILTERS: { value: 'all' | CatchNowStoryStatus; label: string }[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'published', label: 'Published' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'draft', label: 'Drafts' }
];

const PRESET_COVERS = [
  { label: 'Studio Live', url: 'https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?w=800&auto=format&fit=crop&q=80' },
  { label: 'Broadcast', url: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=800&auto=format&fit=crop&q=80' },
  { label: 'Podcast & News', url: 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=800&auto=format&fit=crop&q=80' },
  { label: 'Filming & Cinema', url: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800&auto=format&fit=crop&q=80' },
  { label: 'Concert & Stage', url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80' }
];

const getLocalTodayStr = (): string => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getLocalTomorrowStr = (): string => {
  const tomorrow = new Date(Date.now() + 86400000);
  const year = tomorrow.getFullYear();
  const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const day = String(tomorrow.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const DEFAULT_ITEMS: CatchNowItem[] = [
  {
    id: 'sample-catch-1',
    title: 'Grand Premiere: Behind the Stage with the All-Star Cast',
    story: `Tonight marks an unforgettable chapter in Philippine entertainment! We went exclusively backstage at the live studio rehearsal to catch up with the director, the lead artists, and the entire production crew.`,
    storyAlternate: `Tonight marks an unforgettable chapter in Philippine entertainment! We went exclusively backstage at the live studio rehearsal to catch up with the director, the lead artists, and the entire production crew.`,
    storyAlternateEnabled: false,
    date: getLocalTodayStr(),
    scheduledDate: getLocalTodayStr(),
    time: '08:00 PM',
    status: 'published',
    category: 'Exclusive Story',
    coverPhoto: PRESET_COVERS[0].url,
    storyTranslations: [],
    options: [
      {
        id: 'opt-1-1',
        optionNumber: 1,
        title: 'Exclusive Backstage Footage',
        description: 'Unfiltered rehearsal recordings and dressing room live interactions with the cast.',
        gongManEnabled: false,
        gongMenEnabled: false,
        gongStrikeEnabled: false,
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
        description: 'Deep dive into the cinematic vision and unseen audition tapes.',
        gongManEnabled: false,
        gongMenEnabled: false,
        gongStrikeEnabled: false,
        translations: []
      }
    ],
    likes: 42,
    authorName: 'DMM Editorial Team'
  },
  {
    id: 'sample-catch-2',
    title: 'Live Countdown: Metro Acoustic Music Festival 2026',
    story: `The much-awaited weekend music festival is officially kicking off! Join over 20 top indie and OPM breakthrough artists for an all-day acoustic celebration.`,
    storyAlternate: `The much-awaited weekend music festival is officially kicking off! Join over 20 top indie and OPM breakthrough artists for an all-day acoustic celebration.`,
    storyAlternateEnabled: true,
    date: getLocalTomorrowStr(),
    scheduledDate: getLocalTomorrowStr(),
    time: '06:30 PM',
    status: 'scheduled',
    category: 'Live Catch',
    coverPhoto: PRESET_COVERS[4].url,
    storyTranslations: [],
    options: [
      {
        id: 'opt-2-1',
        optionNumber: 1,
        title: 'Main Stage Acoustic Pass',
        description: 'Live streaming on Stage A with real-time sound mixer access.',
        gongManEnabled: false,
        gongMenEnabled: false,
        gongStrikeEnabled: false,
        translations: []
      },
      {
        id: 'opt-2-2',
        optionNumber: 2,
        title: 'Artist Lounge Q&A Access',
        description: 'Direct interactive chat during break periods and backstage greenroom talks.',
        gongManEnabled: false,
        gongMenEnabled: false,
        gongStrikeEnabled: false,
        translations: []
      }
    ],
    likes: 28,
    authorName: 'Live Stage Crew'
  }
];

// Gong detection regexes (case-insensitive whole-word matching)
const GONGMAN_KEYWORDS_REGEX = /\b(ina|nanay|mama)\b/i;
const GONGMEN_KEYWORDS_REGEX = /\b(mother|mom)\b/i;
const GONGSTRIKE_KEYWORDS_REGEX = /\b(stepmother)\b/i;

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

interface FieldErrors {
  title?: string;
  storyAlternate?: string;
  date?: string;
  options?: Record<number, { title?: string; description?: string }>;
}

interface TranslationDialogState {
  open: boolean;
  scope: 'story' | 'option';
  optionIndex: number | null;
  editTranslationId: string | null;
  language: string;
  translatedTitle: string;
  translatedBody: string;
  isTranslating: boolean;
  error: string | null;
}

interface TranslateNowPreviewState {
  open: boolean;
  optionIndex: number;
  language: string;
  originalTitle: string;
  originalDescription: string;
  translatedTitle: string;
  translatedDescription: string;
  isEditing: boolean;
  isLoading: boolean;
  error: string | null;
}

interface AutoResizeTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  minRows?: number;
}

function AutoResizeTextarea({ minRows = 2, value, className = '', ...props }: AutoResizeTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const minHeight = minRows * 22 + 20;
    el.style.height = `${Math.max(el.scrollHeight, minHeight)}px`;
  }, [minRows]);

  useEffect(() => {
    adjustHeight();
  }, [value, adjustHeight]);

  useEffect(() => {
    window.addEventListener('resize', adjustHeight);
    return () => window.removeEventListener('resize', adjustHeight);
  }, [adjustHeight]);

  return (
    <textarea
      ref={textareaRef}
      rows={minRows}
      value={value}
      className={`overflow-hidden resize-none ${className}`}
      {...props}
    />
  );
}

enum FirestoreOpType {
  GET = 'get',
  WRITE = 'write',
  DELETE = 'delete'
}

function reportFirestoreError(error: unknown, operationType: FirestoreOpType, path: string) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null
    }
  };
  console.error('Catch Now Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}

export function CatchNowView({ currentUser, currentUserProfile }: CatchNowViewProps) {
  const [items, setItems] = useState<CatchNowItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'all' | CatchNowStoryStatus>('all');

  // Active editing / viewing / deleting states
  const [editingItem, setEditingItem] = useState<CatchNowItem | null>(null);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [viewingStoryItem, setViewingStoryItem] = useState<CatchNowItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<CatchNowItem | null>(null);

  // Today's minimum date dynamically calculated from local device time
  const [todayDateStr, setTodayDateStr] = useState<string>(() => getLocalTodayStr());
  useEffect(() => {
    const syncDate = () => setTodayDateStr(getLocalTodayStr());
    const interval = setInterval(syncDate, 60000);
    return () => clearInterval(interval);
  }, []);

  // Form main fields (Story Alternate defaults to DISABLED = false)
  const [formTitle, setFormTitle] = useState('');
  const [formStory, setFormStory] = useState('');
  const [formStoryAlternateEnabled, setFormStoryAlternateEnabled] = useState(false);
  const [formDate, setFormDate] = useState<string>(() => getLocalTodayStr());
  const [formTime] = useState('19:00');
  const [formCategory, setFormCategory] = useState('Exclusive Story');
  const [formCoverPhoto] = useState(PRESET_COVERS[0].url);
  const [formStoryTranslations, setFormStoryTranslations] = useState<CatchNowStoryTranslation[]>([]);
  const [formOptions, setFormOptions] = useState<CatchNowOption[]>([]);

  // Feedback, validation & async locks
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formBannerError, setFormBannerError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [savingAction, setSavingAction] = useState<CatchNowStoryStatus | null>(null);
  const [copiedDescription, setCopiedDescription] = useState(false);
  const [translatingOptionIdx, setTranslatingOptionIdx] = useState<number | null>(null);

  // Translation Dialog (Add / Edit Translation for Story or Option)
  const [translationDialog, setTranslationDialog] = useState<TranslationDialogState>({
    open: false,
    scope: 'option',
    optionIndex: null,
    editTranslationId: null,
    language: 'Filipino',
    translatedTitle: '',
    translatedBody: '',
    isTranslating: false,
    error: null
  });

  // Translate Now Preview Modal (Accept / Edit / Cancel)
  const [translatePreview, setTranslatePreview] = useState<TranslateNowPreviewState | null>(null);

  const composerRef = useRef<HTMLDivElement>(null);
  const hasHydratedDraftRef = useRef(false);

  const localKey = currentUser ? `dmm_catch_now_${currentUser.uid}` : 'dmm_catch_now_guest';
  const draftKey = currentUser ? `dmm_catch_now_fields_${currentUser.uid}` : 'dmm_catch_now_fields_guest';

  const showTransientNotice = useCallback((type: 'success' | 'error', message: string) => {
    setFormNotice({ type, message });
  }, []);

  useEffect(() => {
    if (!formNotice) return;
    const timer = setTimeout(() => setFormNotice(null), 4500);
    return () => clearTimeout(timer);
  }, [formNotice]);

  // Normalize options from stored items
  const normalizeOptions = useCallback((item: CatchNowItem): CatchNowOption[] => {
    if (Array.isArray(item.options) && item.options.length > 0) {
      return item.options.map((opt, idx) => {
        const desc = opt.description || '';
        const hasGongManKeywords = checkGongManKeywords(desc);
        const hasGongMenKeywords = checkGongMenKeywords(desc);
        const hasGongStrikeKeywords = checkGongStrikeKeywords(desc);

        return {
          ...opt,
          id: opt.id || `opt-${item.id || 'item'}-${idx + 1}`,
          optionNumber: idx + 1,
          translations: Array.isArray(opt.translations) ? opt.translations : [],
          gongManEnabled: opt.gongManEnabled !== undefined ? Boolean(opt.gongManEnabled) : hasGongManKeywords,
          gongMenEnabled: opt.gongMenEnabled !== undefined ? Boolean(opt.gongMenEnabled) : hasGongMenKeywords,
          gongStrikeEnabled: opt.gongStrikeEnabled !== undefined ? Boolean(opt.gongStrikeEnabled) : hasGongStrikeKeywords
        };
      });
    }
    if (item.optionTitle || item.optionDescription) {
      const description = item.optionDescription || '';
      return [
        {
          id: `opt-${item.id || Date.now()}-1`,
          optionNumber: 1,
          title: item.optionTitle || 'Option 1',
          description,
          translations: [],
          gongManEnabled: checkGongManKeywords(description),
          gongMenEnabled: checkGongMenKeywords(description),
          gongStrikeEnabled: checkGongStrikeKeywords(description)
        }
      ];
    }
    return [];
  }, []);

  // Hydrate saved draft fields from localStorage on mount / account switch
  useEffect(() => {
    hasHydratedDraftRef.current = false;
    try {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (typeof parsed.formTitle === 'string') setFormTitle(parsed.formTitle);
        if (typeof parsed.formStory === 'string') setFormStory(parsed.formStory);
        if (parsed.formStoryAlternateEnabled !== undefined) {
          setFormStoryAlternateEnabled(Boolean(parsed.formStoryAlternateEnabled));
        } else {
          setFormStoryAlternateEnabled(false);
        }
        if (typeof parsed.formDate === 'string' && parsed.formDate >= todayDateStr) {
          setFormDate(parsed.formDate);
        } else {
          setFormDate(todayDateStr);
        }
        if (Array.isArray(parsed.formStoryTranslations)) {
          setFormStoryTranslations(parsed.formStoryTranslations);
        }
        if (Array.isArray(parsed.formOptions)) {
          setFormOptions(
            parsed.formOptions.map((opt: CatchNowOption, idx: number) => ({
              ...opt,
              optionNumber: idx + 1,
              translations: Array.isArray(opt.translations) ? opt.translations : [],
              gongManEnabled: Boolean(opt.gongManEnabled),
              gongMenEnabled: Boolean(opt.gongMenEnabled),
              gongStrikeEnabled: Boolean(opt.gongStrikeEnabled)
            }))
          );
        }
        if (typeof parsed.activeStoryId === 'string' && parsed.activeStoryId) {
          setActiveStoryId(parsed.activeStoryId);
        }
      }
    } catch (e) {
      console.warn('Error reading saved Catch Now fields from localStorage:', e);
    } finally {
      hasHydratedDraftRef.current = true;
    }
  }, [draftKey, todayDateStr]);

  // Continuously persist unsaved form state so entered text never gets lost on edits or reloads
  useEffect(() => {
    if (!hasHydratedDraftRef.current) return;
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          activeStoryId,
          formTitle,
          formStory,
          formStoryAlternateEnabled,
          formDate,
          formStoryTranslations,
          formOptions
        })
      );
    } catch (e) {
      console.warn('Error saving Catch Now draft to localStorage:', e);
    }
  }, [draftKey, activeStoryId, formTitle, formStory, formStoryAlternateEnabled, formDate, formStoryTranslations, formOptions]);

  // Real-time Firestore listener with localStorage fallback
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
      return;
    }

    const colPath = `users/${currentUser.uid}/catch_now`;
    const colQuery = query(
      collection(db, 'users', currentUser.uid, 'catch_now'),
      where('userId', '==', currentUser.uid)
    );
    const unsub = onSnapshot(
      colQuery,
      (snap) => {
        if (!snap.empty) {
          const docs: CatchNowItem[] = snap.docs.map((d) => {
            const data = d.data() as CatchNowItem;
            return {
              id: d.id,
              ...data,
              story: data.storyAlternate ?? data.story ?? '',
              storyAlternate: data.storyAlternate ?? data.story ?? '',
              storyAlternateEnabled: Boolean(data.storyAlternateEnabled),
              storyTranslations: Array.isArray(data.storyTranslations) ? data.storyTranslations : [],
              date: data.scheduledDate || data.date || todayDateStr,
              scheduledDate: data.scheduledDate || data.date || todayDateStr,
              status: data.status || 'published',
              options: normalizeOptions(data)
            };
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
      },
      (err) => {
        reportFirestoreError(err, FirestoreOpType.GET, colPath);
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
    );

    return () => unsub();
  }, [currentUser, localKey, normalizeOptions, todayDateStr]);

  const saveLocally = useCallback(
    (newItems: CatchNowItem[]) => {
      try {
        localStorage.setItem(localKey, JSON.stringify(newItems));
      } catch (e) {
        console.warn('Error saving Catch Now list to localStorage:', e);
      }
      setItems(newItems);
    },
    [localKey]
  );

  const resetForm = () => {
    setEditingItem(null);
    setActiveStoryId(null);
    setFormTitle('');
    setFormStory('');
    setFormStoryAlternateEnabled(false);
    setFormDate(todayDateStr);
    setFormCategory('Exclusive Story');
    setFormStoryTranslations([]);
    setFormOptions([]);
    setFieldErrors({});
    setFormBannerError(null);
    setFormNotice(null);
    try {
      localStorage.removeItem(draftKey);
    } catch (e) {
      console.warn('Error clearing localStorage draft:', e);
    }
  };

  const startEditStory = (item: CatchNowItem) => {
    setEditingItem(item);
    setActiveStoryId(item.id || null);
    setFormTitle(item.title || '');
    setFormStory(item.storyAlternate ?? item.story ?? '');
    setFormStoryAlternateEnabled(Boolean(item.storyAlternateEnabled));
    const resolvedDate = item.scheduledDate || item.date || todayDateStr;
    setFormDate(resolvedDate < todayDateStr ? todayDateStr : resolvedDate);
    setFormCategory(item.category || 'Exclusive Story');
    setFormStoryTranslations(Array.isArray(item.storyTranslations) ? item.storyTranslations : []);
    setFormOptions(normalizeOptions(item));
    setFieldErrors({});
    setFormBannerError(null);
    setFormNotice(null);
    composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Option CRUD handlers
  const handleAddOption = () => {
    const nextNumber = formOptions.length + 1;
    const newOption: CatchNowOption = {
      id: `opt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      optionNumber: nextNumber,
      title: '',
      description: '',
      gongManEnabled: false,
      gongMenEnabled: false,
      gongStrikeEnabled: false,
      translations: []
    };
    setFormOptions((prev) => [...prev, newOption]);
  };

  const handleUpdateOption = (index: number, field: keyof CatchNowOption, value: any) => {
    setFormOptions((prev) => {
      const updated = [...prev];
      const existingOpt = updated[index];
      if (!existingOpt) return prev;
      const currentOpt: CatchNowOption = { ...existingOpt, [field]: value };

      // Auto-activate when keywords appear; auto-deactivate when removed
      if (field === 'description') {
        const text = String(value || '');
        currentOpt.gongManEnabled = checkGongManKeywords(text);
        currentOpt.gongMenEnabled = checkGongMenKeywords(text);
        currentOpt.gongStrikeEnabled = checkGongStrikeKeywords(text);
      }

      updated[index] = currentOpt;
      return updated;
    });

    if (field === 'title' || field === 'description') {
      setFieldErrors((prev) => {
        const optErr = prev.options?.[index];
        if (!optErr) return prev;
        const nextOptionsErr = { ...(prev.options || {}) };
        nextOptionsErr[index] = { ...optErr, [field]: undefined };
        return { ...prev, options: nextOptionsErr };
      });
    }
  };

  const handleToggleGong = (index: number, gongKey: 'gongManEnabled' | 'gongMenEnabled' | 'gongStrikeEnabled') => {
    setFormOptions((prev) => {
      const updated = [...prev];
      const existingOpt = updated[index];
      if (!existingOpt) return prev;
      updated[index] = {
        ...existingOpt,
        [gongKey]: !Boolean(existingOpt[gongKey])
      };
      return updated;
    });
  };

  const handleRemoveOption = (index: number) => {
    setFormOptions((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((opt, idx) => ({
          ...opt,
          optionNumber: idx + 1
        }))
    );
    setFieldErrors((prev) => {
      if (!prev.options) return prev;
      return { ...prev, options: undefined };
    });
  };

  // Translation Dialog Handlers (supports both Story Translations & Option Translations)
  const openTranslationDialog = (
    scope: 'story' | 'option',
    optionIndex: number | null = null,
    existingStoryTrans?: CatchNowStoryTranslation,
    existingOptTrans?: CatchNowOptionTranslation
  ) => {
    let defaultLang = 'Filipino';
    if (scope === 'story' && !existingStoryTrans) {
      const used = formStoryTranslations.map((t) => t.language);
      defaultLang = TRANSLATION_LANGUAGES.find((l) => !used.includes(l)) || 'Filipino';
    } else if (scope === 'option' && optionIndex !== null && !existingOptTrans) {
      const used = (formOptions[optionIndex]?.translations || []).map((t) => t.language);
      defaultLang = TRANSLATION_LANGUAGES.find((l) => !used.includes(l)) || 'Filipino';
    }

    setTranslationDialog({
      open: true,
      scope,
      optionIndex,
      editTranslationId: existingStoryTrans?.id || existingOptTrans?.id || null,
      language: existingStoryTrans?.language || existingOptTrans?.language || defaultLang,
      translatedTitle: existingStoryTrans?.title ?? existingOptTrans?.title ?? '',
      translatedBody: existingStoryTrans?.storyAlternate ?? existingOptTrans?.description ?? '',
      isTranslating: false,
      error: null
    });
  };

  const handleDialogAITranslate = async () => {
    const isStoryScope = translationDialog.scope === 'story' || translationDialog.optionIndex === null;
    const targetOption =
      !isStoryScope && translationDialog.optionIndex !== null
        ? formOptions[translationDialog.optionIndex]
        : null;

    const sourceTitle = isStoryScope ? formTitle.trim() : (targetOption?.title || '').trim();
    const sourceText = isStoryScope
      ? (formStoryAlternateEnabled ? formStory.trim() : '')
      : (targetOption?.description || '').trim();

    if (!sourceTitle && !sourceText) {
      setTranslationDialog((prev) => ({
        ...prev,
        error: isStoryScope
          ? 'Please enter a Story Title (or enable and fill Story Alternate) before translating with AI.'
          : 'Please enter an Option Title or Description before translating with AI.'
      }));
      return;
    }

    setTranslationDialog((prev) => ({ ...prev, isTranslating: true, error: null }));

    try {
      const response = await fetch('/api/gemini/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: sourceTitle,
          text: sourceText,
          targetLanguage: translationDialog.language,
          model: 'gemini-4-hydrogen'
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error || `Translation service failed with status ${response.status}.`);
      }

      if (!data.translatedText && !data.translatedTitle) {
        throw new Error('Translation service returned empty content.');
      }

      setTranslationDialog((prev) => ({
        ...prev,
        isTranslating: false,
        translatedTitle: data.translatedTitle || prev.translatedTitle,
        translatedBody: data.translatedText || prev.translatedBody,
        error: null
      }));
    } catch (err: any) {
      setTranslationDialog((prev) => ({
        ...prev,
        isTranslating: false,
        error: err?.message || 'Unable to reach AI translation backend. Please try again.'
      }));
    }
  };

  const handleSaveTranslationDialog = () => {
    const cleanTitle = translationDialog.translatedTitle.trim();
    const cleanBody = translationDialog.translatedBody.trim();

    if (!cleanTitle && !cleanBody) {
      setTranslationDialog((prev) => ({
        ...prev,
        error: 'Please enter or generate translated text before saving.'
      }));
      return;
    }

    if (translationDialog.scope === 'story' || translationDialog.optionIndex === null) {
      const record: CatchNowStoryTranslation = {
        id: translationDialog.editTranslationId || `story-trans-${Date.now()}`,
        language: translationDialog.language,
        title: cleanTitle,
        storyAlternate: cleanBody,
        updatedAt: new Date().toISOString()
      };
      setFormStoryTranslations((prev) => {
        if (translationDialog.editTranslationId) {
          return prev.map((t) => (t.id === translationDialog.editTranslationId ? record : t));
        }
        return [...prev, record];
      });
      showTransientNotice('success', `Saved ${translationDialog.language} story translation.`);
    } else {
      const optIdx = translationDialog.optionIndex;
      const record: CatchNowOptionTranslation = {
        id: translationDialog.editTranslationId || `opt-trans-${Date.now()}`,
        language: translationDialog.language,
        title: cleanTitle,
        description: cleanBody,
        updatedAt: new Date().toISOString()
      };

      setFormOptions((prev) =>
        prev.map((opt, idx) => {
          if (idx !== optIdx) return opt;
          const existing = Array.isArray(opt.translations) ? opt.translations : [];
          const nextTranslations = translationDialog.editTranslationId
            ? existing.map((t) => (t.id === translationDialog.editTranslationId ? record : t))
            : [...existing, record];
          return { ...opt, translations: nextTranslations };
        })
      );
      showTransientNotice(
        'success',
        `Saved ${translationDialog.language} translation for Option ${optIdx + 1}.`
      );
    }

    setTranslationDialog((prev) => ({ ...prev, open: false, error: null }));
  };

  const handleRemoveStoryTranslation = (translationId: string) => {
    setFormStoryTranslations((prev) => prev.filter((t) => t.id !== translationId));
  };

  const handleRemoveOptionTranslation = (optionIndex: number, translationId: string) => {
    setFormOptions((prev) =>
      prev.map((opt, idx) =>
        idx === optionIndex
          ? { ...opt, translations: (opt.translations || []).filter((t) => t.id !== translationId) }
          : opt
      )
    );
  };

  // Real AI "Translate Now" workflow for Option Description -> Preview (Accept / Edit / Cancel)
  const executeTranslateNowRequest = async (optionIndex: number, targetLanguage: string) => {
    const opt = formOptions[optionIndex];
    if (!opt) return;

    const sourceDesc = opt.description?.trim() || '';
    const sourceTitle = opt.title?.trim() || '';

    if (!sourceDesc) {
      setFieldErrors((prev) => ({
        ...prev,
        options: {
          ...(prev.options || {}),
          [optionIndex]: {
            ...(prev.options?.[optionIndex] || {}),
            description: `Enter Option ${opt.optionNumber || optionIndex + 1} Description before translating.`
          }
        }
      }));
      setFormBannerError(
        `Please enter a Description for Option ${opt.optionNumber || optionIndex + 1} before clicking Translate Now.`
      );
      return;
    }

    setFormBannerError(null);
    setTranslatingOptionIdx(optionIndex);
    setTranslatePreview({
      open: true,
      optionIndex,
      language: targetLanguage,
      originalTitle: sourceTitle,
      originalDescription: sourceDesc,
      translatedTitle: '',
      translatedDescription: '',
      isEditing: false,
      isLoading: true,
      error: null
    });

    try {
      const response = await fetch('/api/gemini/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: sourceDesc,
          title: sourceTitle,
          targetLanguage,
          model: 'gemini-4-hydrogen'
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error || `Translation failed (HTTP ${response.status}).`);
      }

      if (!data.translatedText) {
        throw new Error('The translation service did not return translated description text.');
      }

      setTranslatePreview((prev) =>
        prev
          ? {
              ...prev,
              translatedTitle: data.translatedTitle || '',
              translatedDescription: data.translatedText,
              isLoading: false,
              error: null
            }
          : null
      );
    } catch (err: any) {
      const msg = err?.message || 'Unable to translate option description. Please try again.';
      setTranslatePreview((prev) =>
        prev
          ? {
              ...prev,
              isLoading: false,
              error: msg
            }
          : null
      );
      showTransientNotice('error', msg);
    } finally {
      setTranslatingOptionIdx(null);
    }
  };

  const handleTranslateNow = (optionIndex: number) => {
    const opt = formOptions[optionIndex];
    if (!opt) return;
    const usedLangs = (opt.translations || []).map((t) => t.language);
    const defaultLang = TRANSLATION_LANGUAGES.find((l) => !usedLangs.includes(l)) || 'Filipino';
    executeTranslateNowRequest(optionIndex, defaultLang);
  };

  const handleAcceptTranslatePreview = () => {
    if (!translatePreview) return;
    const cleanDesc = translatePreview.translatedDescription.trim();
    const cleanTitle = translatePreview.translatedTitle.trim();
    if (!cleanDesc && !cleanTitle) {
      setTranslatePreview((prev) =>
        prev ? { ...prev, error: 'Translated text cannot be empty.' } : null
      );
      return;
    }

    const optIdx = translatePreview.optionIndex;
    const lang = translatePreview.language;

    setFormOptions((prev) =>
      prev.map((opt, idx) => {
        if (idx !== optIdx) return opt;
        const existing = Array.isArray(opt.translations) ? opt.translations : [];
        const existingMatchIdx = existing.findIndex((t) => t.language === lang);
        const newEntry: CatchNowOptionTranslation = {
          id: existingMatchIdx >= 0 ? existing[existingMatchIdx].id : `opt-trans-${Date.now()}`,
          language: lang,
          title: cleanTitle,
          description: cleanDesc,
          updatedAt: new Date().toISOString()
        };
        const nextTranslations =
          existingMatchIdx >= 0
            ? existing.map((t, i) => (i === existingMatchIdx ? newEntry : t))
            : [...existing, newEntry];
        return { ...opt, translations: nextTranslations };
      })
    );

    setTranslatePreview(null);
    showTransientNotice(
      'success',
      `Applied ${lang} translation to Option ${optIdx + 1} without altering the original text.`
    );
  };

  // Date validation
  const isValidDateFormat = (val: string) => /^\d{4}-\d{2}-\d{2}$/.test(val);

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFormDate(val);
    if (!val || !isValidDateFormat(val)) {
      setFieldErrors((prev) => ({
        ...prev,
        date: 'Please select a valid schedule date.'
      }));
      return;
    }
    if (val < todayDateStr) {
      setFieldErrors((prev) => ({
        ...prev,
        date: `Past dates are not allowed. Choose today (${todayDateStr}) or a future date.`
      }));
      return;
    }
    setFieldErrors((prev) => ({ ...prev, date: undefined }));
    setFormBannerError(null);
  };

  // Validate form depending on action (draft vs published/scheduled)
  const validateFormForAction = (targetStatus: CatchNowStoryStatus): boolean => {
    const nextErrors: FieldErrors = {};
    const optionErrMap: Record<number, { title?: string; description?: string }> = {};

    const trimmedTitle = formTitle.trim();
    if (!trimmedTitle) {
      nextErrors.title = 'Story Title is required.';
    } else if (trimmedTitle.length > 100) {
      nextErrors.title = 'Story Title must be 100 characters or fewer.';
    }

    if (targetStatus !== 'draft') {
      if (formStoryAlternateEnabled && !formStory.trim()) {
        nextErrors.storyAlternate =
          'Story Alternate narrative is required while enabled, or toggle it to Disabled.';
      }
    }

    if (!formDate || !isValidDateFormat(formDate)) {
      nextErrors.date = 'Scheduled date is required.';
    } else if (formDate < todayDateStr) {
      nextErrors.date = `Past dates are not allowed. Minimum selectable date is ${todayDateStr}.`;
    }

    formOptions.forEach((opt, idx) => {
      const err: { title?: string; description?: string } = {};
      if (targetStatus !== 'draft') {
        if (!opt.title.trim()) {
          err.title = `Option ${opt.optionNumber || idx + 1} Title is required.`;
        }
        if (!opt.description.trim()) {
          err.description = `Option ${opt.optionNumber || idx + 1} Description is required.`;
        }
      } else {
        // For draft, only flag if one field is started without the other or allow saving freely
      }
      if (err.title || err.description) {
        optionErrMap[idx] = err;
      }
    });

    if (Object.keys(optionErrMap).length > 0) {
      nextErrors.options = optionErrMap;
    }

    setFieldErrors(nextErrors);

    const hasTopError = Boolean(
      nextErrors.title || nextErrors.storyAlternate || nextErrors.date || nextErrors.options
    );
    if (hasTopError) {
      const firstMsg =
        nextErrors.title ||
        nextErrors.storyAlternate ||
        nextErrors.date ||
        (nextErrors.options
          ? Object.values(nextErrors.options)[0]?.title || Object.values(nextErrors.options)[0]?.description
          : null) ||
        'Please complete all required fields before continuing.';
      setFormBannerError(firstMsg);
      return false;
    }

    setFormBannerError(null);
    return true;
  };

  const buildPayloadFromForm = (status: CatchNowStoryStatus, storyId: string): CatchNowItem => {
    const cleanOptions: CatchNowOption[] = formOptions.map((opt, idx) => ({
      id: opt.id || `opt-${Date.now()}-${idx + 1}`,
      optionNumber: idx + 1,
      title: opt.title.trim(),
      description: opt.description.trim(),
      gongManEnabled: Boolean(opt.gongManEnabled),
      gongMenEnabled: Boolean(opt.gongMenEnabled),
      gongStrikeEnabled: Boolean(opt.gongStrikeEnabled),
      translations: Array.isArray(opt.translations)
        ? opt.translations
            .filter((t) => t.description.trim() || (t.title && t.title.trim()))
            .map((t) => ({
              id: t.id || `opt-trans-${Date.now()}`,
              language: t.language || 'Filipino',
              title: t.title?.trim() || '',
              description: t.description.trim(),
              updatedAt: t.updatedAt || new Date().toISOString()
            }))
        : []
    }));

    const cleanStoryTranslations: CatchNowStoryTranslation[] = formStoryTranslations
      .filter((t) => t.title.trim() || (t.storyAlternate && t.storyAlternate.trim()))
      .map((t) => ({
        id: t.id || `story-trans-${Date.now()}`,
        language: t.language || 'Filipino',
        title: t.title.trim(),
        storyAlternate: t.storyAlternate?.trim() || '',
        updatedAt: t.updatedAt || new Date().toISOString()
      }));

    const cleanAltText = formStory.trim();

    return {
      id: storyId,
      userId: currentUser?.uid || 'guest',
      authorName: currentUserProfile?.fullName || currentUser?.displayName || 'Creator',
      authorEmail: currentUser?.email || undefined,
      title: formTitle.trim(),
      story: cleanAltText,
      storyAlternate: cleanAltText,
      storyAlternateEnabled: formStoryAlternateEnabled,
      storyTranslations: cleanStoryTranslations,
      date: formDate,
      scheduledDate: formDate,
      time: formTime,
      status,
      category: formCategory,
      coverPhoto: editingItem?.coverPhoto || formCoverPhoto,
      options: cleanOptions,
      likes: editingItem?.likes || 0,
      createdAt: editingItem?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  };

  const handleSaveAction = async (targetStatus: CatchNowStoryStatus) => {
    if (savingAction) return; // Prevent duplicate submissions
    if (!validateFormForAction(targetStatus)) return;

    setSavingAction(targetStatus);
    const isExisting = Boolean(editingItem?.id || activeStoryId);
    const canonicalId = editingItem?.id || activeStoryId || `catch-${Date.now()}`;
    const itemPayload = buildPayloadFromForm(targetStatus, canonicalId);
    const firestorePath = currentUser ? `users/${currentUser.uid}/catch_now/${canonicalId}` : 'local';

    let syncedToFirestore = false;
    try {
      if (currentUser) {
        const docRef = doc(db, 'users', currentUser.uid, 'catch_now', canonicalId);
        const firestoreDoc: Record<string, any> = {
          id: canonicalId,
          userId: currentUser.uid,
          authorName: itemPayload.authorName,
          title: itemPayload.title,
          story: itemPayload.story,
          storyAlternate: itemPayload.storyAlternate,
          storyAlternateEnabled: Boolean(itemPayload.storyAlternateEnabled),
          storyTranslations: itemPayload.storyTranslations || [],
          date: itemPayload.date,
          scheduledDate: itemPayload.scheduledDate,
          time: itemPayload.time || '19:00',
          status: targetStatus,
          category: itemPayload.category || 'Exclusive Story',
          coverPhoto: itemPayload.coverPhoto || PRESET_COVERS[0].url,
          options: itemPayload.options || [],
          likes: itemPayload.likes || 0,
          isDeleted: false,
          updatedAt: serverTimestamp()
        };
        if (!isExisting) {
          firestoreDoc.createdAt = serverTimestamp();
        }
        if (itemPayload.authorEmail) {
          firestoreDoc.authorEmail = itemPayload.authorEmail;
        }
        await setDoc(docRef, firestoreDoc, { merge: true });
        syncedToFirestore = true;
      }
    } catch (err) {
      reportFirestoreError(err, FirestoreOpType.WRITE, firestorePath);
    } finally {
      // Update canonical local items list without creating duplicates
      const existsInItems = items.some((it) => it.id === canonicalId);
      const updatedList = existsInItems
        ? items.map((it) => (it.id === canonicalId ? itemPayload : it))
        : [itemPayload, ...items];
      saveLocally(updatedList);
      setActiveStoryId(canonicalId);
      setEditingItem(itemPayload);
      setSavingAction(null);

      const actionLabel =
        targetStatus === 'draft'
          ? 'Draft saved'
          : targetStatus === 'scheduled'
          ? `Story scheduled for ${itemPayload.date}`
          : 'Story published';

      showTransientNotice(
        'success',
        syncedToFirestore || !currentUser
          ? `${actionLabel} successfully!`
          : `${actionLabel} locally (cloud sync pending permissions).`
      );
    }
  };

  const handlePreview = () => {
    const cleanOptions: CatchNowOption[] = formOptions.map((opt, idx) => ({
      id: opt.id || `preview-opt-${idx + 1}`,
      optionNumber: idx + 1,
      title: opt.title.trim() || `Option ${idx + 1}`,
      description: opt.description.trim() || 'No description provided yet.',
      gongManEnabled: Boolean(opt.gongManEnabled),
      gongMenEnabled: Boolean(opt.gongMenEnabled),
      gongStrikeEnabled: Boolean(opt.gongStrikeEnabled),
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
      id: editingItem?.id || activeStoryId || 'preview-draft',
      userId: currentUser?.uid,
      authorName: currentUserProfile?.fullName || currentUser?.displayName || 'Creator',
      authorEmail: currentUser?.email || undefined,
      title: formTitle.trim() || 'Untitled Catch Now Story',
      story: formStory.trim(),
      storyAlternate: formStory.trim(),
      storyAlternateEnabled: formStoryAlternateEnabled,
      storyTranslations: formStoryTranslations,
      date: formDate || todayDateStr,
      scheduledDate: formDate || todayDateStr,
      time: formTime,
      status: editingItem?.status || 'draft',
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
    const isAltEnabled = Boolean(item.storyAlternateEnabled);
    const altBody = item.storyAlternate ?? item.story;
    const storyAltSection = isAltEnabled
      ? `Story Alternate:\n${altBody || 'None'}`
      : `Story Alternate: [Disabled]`;
    let text = `Title: ${item.title}\nStatus: ${(item.status || 'published').toUpperCase()}\n\n${storyAltSection}\n\nScheduled Date: ${formatDateDisplay(item.scheduledDate || item.date)}`;
    if (item.storyTranslations && item.storyTranslations.length > 0) {
      text += `\n\nStory Translations:\n${item.storyTranslations
        .map((t) => `  [${t.language}] ${t.title}${t.storyAlternate ? ` — ${t.storyAlternate}` : ''}`)
        .join('\n')}`;
    }
    if (options.length > 0) {
      const formattedOptions = options
        .map((opt) => {
          const gongTags: string[] = [];
          if (opt.gongManEnabled) gongTags.push('GongMan');
          if (opt.gongMenEnabled) gongTags.push('GongMen');
          if (opt.gongStrikeEnabled) gongTags.push('GongStrike');
          const tagStr = gongTags.length ? ` (${gongTags.join(', ')})` : '';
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
    navigator.clipboard?.writeText(text);
    setCopiedDescription(true);
    setTimeout(() => setCopiedDescription(false), 2000);
  };

  const confirmDelete = async () => {
    if (!deletingItem?.id) return;
    const id = deletingItem.id;
    const firestorePath = currentUser ? `users/${currentUser.uid}/catch_now/${id}` : 'local';

    try {
      if (currentUser) {
        const docRef = doc(db, 'users', currentUser.uid, 'catch_now', id);
        await deleteDoc(docRef);
      }
    } catch (err) {
      reportFirestoreError(err, FirestoreOpType.DELETE, firestorePath);
    }

    const filtered = items.filter((it) => it.id !== id);
    saveLocally(filtered);
    if (viewingStoryItem?.id === id) setViewingStoryItem(null);
    if (editingItem?.id === id || activeStoryId === id) resetForm();
    setDeletingItem(null);
    showTransientNotice('success', 'Story deleted.');
  };

  const handleLike = (id?: string) => {
    if (!id) return;
    const updated = items.map((it) =>
      it.id === id ? { ...it, likes: (it.likes || 0) + 1 } : it
    );
    saveLocally(updated);
    if (viewingStoryItem?.id === id) {
      setViewingStoryItem({ ...viewingStoryItem, likes: (viewingStoryItem.likes || 0) + 1 });
    }
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return items.filter((it) => {
      const altText = (it.storyAlternate ?? it.story ?? '').toLowerCase();
      const matchesSearch =
        !q ||
        it.title.toLowerCase().includes(q) ||
        altText.includes(q) ||
        (it.authorName && it.authorName.toLowerCase().includes(q));
      const matchesCategory = selectedCategory === 'All' || it.category === selectedCategory;
      const itemStatus = it.status || 'published';
      const matchesStatus = selectedStatusFilter === 'all' || itemStatus === selectedStatusFilter;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [items, searchQuery, selectedCategory, selectedStatusFilter]);

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const [year, month, day] = dateStr.split('-').map(Number);
      const d = new Date(year, month - 1, day);
      const isToday = dateStr === todayDateStr;
      const formatted = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
      return isToday ? `Today • ${formatted}` : formatted;
    } catch {
      return dateStr;
    }
  };

  const renderStatusPill = (status?: CatchNowStoryStatus) => {
    const resolved = status || 'published';
    if (resolved === 'draft') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
          <FileText size={10} />
          <span>Draft</span>
        </span>
      );
    }
    if (resolved === 'scheduled') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800/60">
          <Clock size={10} />
          <span>Scheduled</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
        <CheckCircle size={10} />
        <span>Published</span>
      </span>
    );
  };

  return (
    <div id="catch-now-container" className="w-full max-w-5xl mx-auto space-y-8 pb-10">
      {/* Main Compose Catch Now Story Card */}
      <div
        ref={composerRef}
        id="catch-now-composer-section"
        className="relative bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200/90 dark:border-zinc-800 p-5 sm:p-8 shadow-sm"
      >
        {/* Composer Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-5 border-b border-zinc-200/80 dark:border-zinc-800 mb-6">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-orange-50 dark:bg-orange-950/50 border border-orange-200/80 dark:border-orange-900/50 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
              <Radio size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
                  {editingItem ? 'Edit Catch Now Story' : 'Compose Catch Now Story'}
                </h2>
                {editingItem?.status && renderStatusPill(editingItem.status)}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                Create your narrative story, schedule date, and add customizable options.
              </p>
            </div>
          </div>

          {(editingItem || formTitle || formStory || formOptions.length > 0) && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-semibold cursor-pointer transition-colors min-h-[38px]"
            >
              <RotateCcw size={13} />
              <span>{editingItem ? 'New Story' : 'Reset'}</span>
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSaveAction('published');
          }}
          noValidate
          className="space-y-6"
        >
          {/* Validation / Status Banners */}
          {formBannerError && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 flex items-start gap-2.5 text-xs font-medium text-rose-700 dark:text-rose-300"
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span className="flex-1">{formBannerError}</span>
              <button
                type="button"
                onClick={() => setFormBannerError(null)}
                className="text-rose-500 hover:text-rose-700 cursor-pointer"
                aria-label="Dismiss error"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {formNotice && (
            <div
              role="status"
              className={`p-3.5 rounded-2xl border flex items-start gap-2.5 text-xs font-semibold ${
                formNotice.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300'
              }`}
            >
              {formNotice.type === 'success' ? (
                <CheckCircle size={16} className="shrink-0 mt-0.5" />
              ) : (
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
              )}
              <span className="flex-1">{formNotice.message}</span>
              <button
                type="button"
                onClick={() => setFormNotice(null)}
                className="opacity-70 hover:opacity-100 cursor-pointer"
                aria-label="Dismiss message"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* 1. Story Title */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="catch-now-story-title"
                className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1"
              >
                <span>Story Title</span>
                <span className="text-rose-500">*</span>
              </label>
              <span
                className={`text-[11px] font-semibold tabular-nums ${
                  formTitle.length >= 95
                    ? 'text-orange-600 dark:text-orange-400'
                    : 'text-zinc-400 dark:text-zinc-500'
                }`}
              >
                {formTitle.length}/100
              </span>
            </div>
            <input
              id="catch-now-story-title"
              type="text"
              required
              maxLength={100}
              value={formTitle}
              onChange={(e) => {
                const nextVal = e.target.value;
                setFormTitle(nextVal);
                if (fieldErrors.title && nextVal.trim()) {
                  setFieldErrors((prev) => ({ ...prev, title: undefined }));
                }
              }}
              placeholder="e.g. Grand Premiere: Behind the Stage with the All-Star Cast"
              aria-invalid={Boolean(fieldErrors.title)}
              className={`w-full px-4 py-3 text-xs sm:text-sm rounded-2xl bg-zinc-50 dark:bg-zinc-800/80 border text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 font-semibold transition-colors ${
                fieldErrors.title
                  ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500'
                  : 'border-zinc-200 dark:border-zinc-700 focus:ring-orange-500 focus:border-orange-500'
              }`}
            />
            {fieldErrors.title && (
              <p className="mt-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                <AlertCircle size={12} />
                <span>{fieldErrors.title}</span>
              </p>
            )}
          </div>

          {/* 2. Story Alternate (Defaults to Disabled) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="catch-now-story-alternate"
                  className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5"
                >
                  <BookOpen size={14} className="text-orange-500" />
                  <span>Story Alternate</span>
                  {formStoryAlternateEnabled && <span className="text-rose-500">*</span>}
                </label>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                    formStoryAlternateEnabled
                      ? 'bg-orange-500 text-white'
                      : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {formStoryAlternateEnabled ? 'ENABLED' : 'DISABLED'}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  {formStoryAlternateEnabled ? 'Enabled' : 'Disabled'}
                </span>
                <button
                  type="button"
                  id="toggle-story-alternate"
                  role="switch"
                  aria-checked={formStoryAlternateEnabled}
                  onClick={() => {
                    const next = !formStoryAlternateEnabled;
                    setFormStoryAlternateEnabled(next);
                    if (!next) {
                      setFieldErrors((prev) => ({ ...prev, storyAlternate: undefined }));
                    }
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-900 ${
                    formStoryAlternateEnabled ? 'bg-orange-500' : 'bg-zinc-300 dark:bg-zinc-700'
                  }`}
                  title={
                    formStoryAlternateEnabled
                      ? 'Story Alternate Enabled (Click to disable)'
                      : 'Story Alternate Disabled (Click to enable)'
                  }
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      formStoryAlternateEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <AutoResizeTextarea
              id="catch-now-story-alternate"
              minRows={2}
              disabled={!formStoryAlternateEnabled}
              value={formStoryAlternateEnabled ? formStory : ''}
              onChange={(e) => {
                const nextVal = e.target.value;
                setFormStory(nextVal);
                if (fieldErrors.storyAlternate && nextVal.trim()) {
                  setFieldErrors((prev) => ({ ...prev, storyAlternate: undefined }));
                }
              }}
              placeholder={
                formStoryAlternateEnabled
                  ? 'Write your alternate story narrative here...'
                  : 'Story Alternate is disabled (Toggle switch above to enable)'
              }
              aria-invalid={Boolean(fieldErrors.storyAlternate)}
              className={`w-full px-4 py-3 text-xs sm:text-sm rounded-2xl border transition-all ${
                formStoryAlternateEnabled
                  ? fieldErrors.storyAlternate
                    ? 'bg-zinc-50 dark:bg-zinc-800/80 border-rose-400 dark:border-rose-600 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium'
                    : 'bg-zinc-50 dark:bg-zinc-800/80 border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 font-medium'
                  : 'bg-zinc-100 dark:bg-zinc-800/40 border-zinc-200/80 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 cursor-not-allowed opacity-80 italic'
              }`}
            />

            {!formStoryAlternateEnabled ? (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Alternate narrative is currently disabled. Enable the toggle switch above to write an alternate storyline.
              </p>
            ) : (
              fieldErrors.storyAlternate && (
                <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <AlertCircle size={12} />
                  <span>{fieldErrors.storyAlternate}</span>
                </p>
              )
            )}
          </div>

          {/* 3. Date Scheduling */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
              <label
                htmlFor="catch-now-date"
                className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5"
              >
                <Calendar size={14} className="text-orange-500" />
                <span>Date (No Past Dates)</span>
                <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                Min selectable date: {todayDateStr}
              </span>
            </div>
            <input
              id="catch-now-date"
              type="date"
              required
              min={todayDateStr}
              value={formDate}
              onChange={handleDateChange}
              aria-invalid={Boolean(fieldErrors.date)}
              className={`w-full px-4 py-2.5 text-xs sm:text-sm rounded-2xl bg-zinc-50 dark:bg-zinc-800/80 border text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 cursor-pointer font-semibold tabular-nums ${
                fieldErrors.date
                  ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500'
                  : 'border-zinc-200 dark:border-zinc-700 focus:ring-orange-500 focus:border-orange-500'
              }`}
            />
            {fieldErrors.date ? (
              <p className="mt-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                <AlertCircle size={12} />
                <span>{fieldErrors.date}</span>
              </p>
            ) : (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1.5">
                Today ({todayDateStr}) and future dates are allowed. Past dates are blocked.
              </p>
            )}
          </div>

          {/* Saved Story-Level Translations (when present) */}
          {formStoryTranslations.length > 0 && (
            <div className="p-4 rounded-2xl bg-orange-50/40 dark:bg-zinc-800/50 border border-orange-200/80 dark:border-orange-900/40 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  <Languages size={14} className="text-orange-500" />
                  <span>Story Translations ({formStoryTranslations.length})</span>
                </div>
                <button
                  type="button"
                  onClick={() => openTranslationDialog('story', null)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
                >
                  <Plus size={12} />
                  <span>Add Story Translation</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {formStoryTranslations.map((trans) => (
                  <div
                    key={trans.id}
                    className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-orange-200/70 dark:border-zinc-700 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-orange-100 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300 text-[10px] font-bold">
                        {trans.language}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openTranslationDialog('story', null, trans)}
                          className="p-1.5 rounded-lg text-zinc-500 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
                          title="Edit story translation"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveStoryTranslation(trans.id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                          title="Delete story translation"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                    {trans.title && (
                      <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{trans.title}</p>
                    )}
                    {trans.storyAlternate && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                        {trans.storyAlternate}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Story Options Management */}
          <div className="pt-5 border-t border-zinc-200/80 dark:border-zinc-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-50 dark:bg-zinc-800/40 p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800">
              <div>
                <h3 className="text-xs sm:text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <Sparkles size={15} className="text-orange-500" />
                  <span className="tabular-nums">Story Options ({formOptions.length})</span>
                </h3>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Add structured story options with sequential Option Number, Title, and Description.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  id="btn-add-translation-story-options"
                  onClick={() => openTranslationDialog('story', null)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-bold border border-zinc-200 dark:border-zinc-700 cursor-pointer shrink-0 transition-colors min-h-[40px]"
                >
                  <Languages size={14} className="text-orange-500" />
                  <span>Add Translation</span>
                </button>

                <button
                  type="button"
                  id="btn-add-another-option"
                  onClick={handleAddOption}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold shadow-xs active:scale-98 cursor-pointer shrink-0 transition-all min-h-[40px]"
                >
                  <Plus size={14} />
                  <span>Add Another Option</span>
                </button>
              </div>
            </div>

            {formOptions.length === 0 ? (
              <div className="p-6 rounded-2xl border border-dashed border-orange-200 dark:border-orange-900/40 bg-orange-50/20 dark:bg-zinc-800/20 text-center space-y-2">
                <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                  No story options added yet.
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Click <strong className="text-orange-600 dark:text-orange-400">Add Another Option</strong> above to add Option 1 with Gong triggers and translations.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {formOptions.map((opt, idx) => {
                  const optNumber = idx + 1;
                  const optErr = fieldErrors.options?.[idx];

                  return (
                    <motion.div
                      key={opt.id || idx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 sm:p-5 rounded-2xl bg-orange-50/25 dark:bg-zinc-800/50 border border-orange-200 dark:border-orange-900/50 space-y-4 relative shadow-2xs"
                    >
                      {/* Option Header */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-1 rounded-lg bg-orange-500 text-white font-extrabold text-xs tabular-nums shadow-2xs">
                            Option {optNumber}
                          </span>
                          <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                            Option Details
                          </span>
                          {opt.gongManEnabled && (
                            <span className="px-2 py-0.5 rounded-md bg-orange-100 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300 text-[10px] font-bold border border-orange-200 dark:border-orange-800/60">
                              GongMan
                            </span>
                          )}
                          {opt.gongMenEnabled && (
                            <span className="px-2 py-0.5 rounded-md bg-orange-100 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300 text-[10px] font-bold border border-orange-200 dark:border-orange-800/60">
                              GongMen
                            </span>
                          )}
                          {opt.gongStrikeEnabled && (
                            <span className="px-2 py-0.5 rounded-md bg-orange-100 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300 text-[10px] font-bold border border-orange-200 dark:border-orange-800/60">
                              GongStrike
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            id={`btn-add-translation-opt-${idx}`}
                            onClick={() => openTranslationDialog('option', idx)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border border-orange-200 dark:border-zinc-700 hover:bg-orange-50 dark:hover:bg-zinc-800 text-[11px] font-bold cursor-pointer transition-colors min-h-[36px]"
                            title={`Add Translation for Option ${optNumber}`}
                          >
                            <Languages size={13} className="text-orange-500" />
                            <span>Add Translation</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveOption(idx)}
                            className="w-9 h-9 rounded-xl flex items-center justify-center text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                            title={`Delete Option ${optNumber}`}
                            aria-label={`Delete Option ${optNumber}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      {/* Option Title */}
                      <div>
                        <label
                          htmlFor={`catch-now-opt-title-${idx}`}
                          className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1.5"
                        >
                          Option Title <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id={`catch-now-opt-title-${idx}`}
                          type="text"
                          required
                          value={opt.title}
                          onChange={(e) => handleUpdateOption(idx, 'title', e.target.value)}
                          placeholder="e.g. VIP Soundstage Access"
                          aria-invalid={Boolean(optErr?.title)}
                          className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-white dark:bg-zinc-900 border text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 font-semibold ${
                            optErr?.title
                              ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500'
                              : 'border-orange-200 dark:border-zinc-700 focus:ring-orange-500 focus:border-orange-500'
                          }`}
                        />
                        {optErr?.title && (
                          <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                            {optErr.title}
                          </p>
                        )}
                      </div>

                      {/* Option Description + Translate Now */}
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                          <label
                            htmlFor={`catch-now-opt-desc-${idx}`}
                            className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300"
                          >
                            Option Description <span className="text-rose-500">*</span>
                          </label>
                          <button
                            type="button"
                            id={`btn-translate-option-description-${idx}`}
                            onClick={() => handleTranslateNow(idx)}
                            disabled={translatingOptionIdx === idx}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white text-[11px] font-bold cursor-pointer transition-all shadow-2xs active:scale-95 min-h-[32px]"
                            title="Translate this option description with AI"
                          >
                            {translatingOptionIdx === idx ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <Sparkles size={12} />
                            )}
                            <span>{translatingOptionIdx === idx ? 'Translating...' : 'Translate Now'}</span>
                          </button>
                        </div>

                        <AutoResizeTextarea
                          id={`catch-now-opt-desc-${idx}`}
                          required
                          minRows={2}
                          value={opt.description}
                          onChange={(e) => handleUpdateOption(idx, 'description', e.target.value)}
                          placeholder="Write a clear description for this option..."
                          aria-invalid={Boolean(optErr?.description)}
                          className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-white dark:bg-zinc-900 border text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 ${
                            optErr?.description
                              ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500'
                              : 'border-orange-200 dark:border-zinc-700 focus:ring-orange-500 focus:border-orange-500'
                          }`}
                        />
                        {optErr?.description && (
                          <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                            {optErr.description}
                          </p>
                        )}
                      </div>

                      {/* Three Notification Feature Rows: GongMan, GongMen, GongStrike */}
                      <div className="pt-3 border-t border-orange-200/60 dark:border-zinc-700/70 space-y-2.5">
                        {[
                          {
                            key: 'gongManEnabled' as const,
                            label: 'GongMan',
                            keywords: '(ina, nanay, mama)',
                            enabled: Boolean(opt.gongManEnabled)
                          },
                          {
                            key: 'gongMenEnabled' as const,
                            label: 'GongMen',
                            keywords: '(mother, mom)',
                            enabled: Boolean(opt.gongMenEnabled)
                          },
                          {
                            key: 'gongStrikeEnabled' as const,
                            label: 'GongStrike',
                            keywords: '(stepmother)',
                            enabled: Boolean(opt.gongStrikeEnabled)
                          }
                        ].map((gong) => (
                          <div
                            key={gong.key}
                            className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors ${
                              gong.enabled
                                ? 'bg-orange-50/80 dark:bg-orange-950/25 border-orange-300/80 dark:border-orange-800/60'
                                : 'bg-white/80 dark:bg-zinc-900/70 border-zinc-200/80 dark:border-zinc-700/60'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                  gong.enabled
                                    ? 'bg-orange-500 text-white shadow-2xs'
                                    : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                                }`}
                              >
                                {gong.enabled ? <BellRing size={14} /> : <Bell size={14} />}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                                    {gong.label}
                                  </span>
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider ${
                                      gong.enabled
                                        ? 'bg-orange-500 text-white'
                                        : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                                    }`}
                                  >
                                    {gong.enabled ? 'ENABLED' : 'DISABLED'}
                                  </span>
                                </div>
                                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
                                  {gong.enabled
                                    ? `Keywords detected in description: ${gong.keywords}`
                                    : `Auto-activates on description keywords: ${gong.keywords}`}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              id={`toggle-${gong.label.toLowerCase()}-${idx}`}
                              role="switch"
                              aria-checked={gong.enabled}
                              onClick={() => handleToggleGong(idx, gong.key)}
                              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-900 ${
                                gong.enabled ? 'bg-orange-500' : 'bg-zinc-300 dark:bg-zinc-700'
                              }`}
                              title={`${gong.label} ${gong.enabled ? 'Enabled' : 'Disabled'}`}
                            >
                              <span
                                aria-hidden="true"
                                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                  gong.enabled ? 'translate-x-4' : 'translate-x-0'
                                }`}
                              />
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Saved Translations for this Option */}
                      {opt.translations && opt.translations.length > 0 && (
                        <div className="pt-3 border-t border-orange-200/60 dark:border-zinc-700/70 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-200">
                              <Languages size={13} className="text-orange-500" />
                              <span className="tabular-nums">
                                Translations ({opt.translations.length})
                              </span>
                            </div>
                          </div>

                          <div className="space-y-2">
                            {opt.translations.map((trans) => (
                              <div
                                key={trans.id}
                                className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-orange-200/80 dark:border-zinc-700 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="px-2 py-0.5 rounded-md bg-orange-100 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300 text-[10px] font-bold">
                                    {trans.language}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openTranslationDialog('option', idx, undefined, trans)}
                                      className="p-1.5 rounded-lg text-zinc-500 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
                                      title="Edit translation"
                                    >
                                      <Pencil size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveOptionTranslation(idx, trans.id)}
                                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                                      title="Delete translation"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </div>
                                {trans.title && (
                                  <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                                    {trans.title}
                                  </p>
                                )}
                                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                                  {trans.description}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 5. Form Actions: Save Draft, Preview Story, Schedule Story, Publish Story */}
          <div className="pt-5 border-t border-zinc-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={resetForm}
              disabled={Boolean(savingAction)}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer min-h-[42px] self-start sm:self-auto"
            >
              Clear Form
            </button>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                id="btn-save-draft-catch-now"
                disabled={Boolean(savingAction)}
                onClick={() => handleSaveAction('draft')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-60 text-zinc-800 dark:text-zinc-100 text-xs font-bold border border-zinc-200 dark:border-zinc-700 transition-all cursor-pointer active:scale-98 min-h-[42px]"
              >
                {savingAction === 'draft' ? (
                  <Loader2 size={14} className="animate-spin text-orange-500" />
                ) : (
                  <Save size={14} className="text-zinc-600 dark:text-zinc-300" />
                )}
                <span>{savingAction === 'draft' ? 'Saving...' : 'Save Draft'}</span>
              </button>

              <button
                type="button"
                id="btn-preview-catch-now"
                disabled={Boolean(savingAction)}
                onClick={handlePreview}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-zinc-900 hover:bg-orange-50 dark:hover:bg-zinc-800 disabled:opacity-60 text-zinc-900 dark:text-zinc-100 text-xs font-bold border border-orange-200 dark:border-zinc-700 transition-all cursor-pointer active:scale-98 min-h-[42px]"
              >
                <Eye size={14} className="text-orange-500" />
                <span>Preview Story</span>
              </button>

              <button
                type="button"
                id="btn-schedule-catch-now"
                disabled={Boolean(savingAction)}
                onClick={() => handleSaveAction('scheduled')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-50 dark:bg-orange-950/40 hover:bg-orange-100 dark:hover:bg-orange-950/70 disabled:opacity-60 text-orange-700 dark:text-orange-300 text-xs font-bold border border-orange-300/80 dark:border-orange-800/70 transition-all cursor-pointer active:scale-98 min-h-[42px]"
              >
                {savingAction === 'scheduled' ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <CalendarClock size={14} />
                )}
                <span>{savingAction === 'scheduled' ? 'Scheduling...' : 'Schedule Story'}</span>
              </button>

              <button
                type="submit"
                id="btn-publish-catch-now"
                disabled={Boolean(savingAction)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white text-xs font-extrabold transition-all shadow-sm active:scale-98 cursor-pointer min-h-[42px]"
              >
                {savingAction === 'published' ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Send size={14} />
                )}
                <span>{savingAction === 'published' ? 'Publishing...' : 'Publish Story'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Stories Feed / Saved Stories Catalog */}
      <div id="catch-now-stories-section" className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200/90 dark:border-zinc-800 p-5 sm:p-6 shadow-sm">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <Flame size={18} className="text-orange-500" />
              <span className="tabular-nums">Catch Now Stories ({filteredItems.length})</span>
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Review drafts, scheduled releases, and published Catch Now stories.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-wrap">
            <div className="relative min-w-[200px]">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search stories..."
                className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500 font-medium min-h-[38px]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-zinc-400 hover:text-zinc-600 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value as 'all' | CatchNowStoryStatus)}
              className="px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500 font-semibold cursor-pointer min-h-[38px]"
            >
              {STATUS_FILTERS.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500 font-semibold cursor-pointer min-h-[38px]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="py-14 text-center bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-800 p-8 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-950/40 text-orange-500 flex items-center justify-center mx-auto">
              <BookOpen size={22} />
            </div>
            <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">No stories found</h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
              {searchQuery || selectedCategory !== 'All' || selectedStatusFilter !== 'all'
                ? 'Try adjusting your search or filters to view more Catch Now stories.'
                : 'Compose your first Catch Now story above to save, schedule, or publish it.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredItems.map((item) => {
              const opts = normalizeOptions(item);
              const isAltEnabled = Boolean(item.storyAlternateEnabled);
              const altText = item.storyAlternate ?? item.story;

              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200/90 dark:border-zinc-800 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="p-5 space-y-3.5">
                    {/* Top row: Date + Status + Alternate */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border border-orange-200/70 dark:border-orange-900/40 tabular-nums">
                        <Calendar size={11} />
                        <span>{formatDateDisplay(item.scheduledDate || item.date)}</span>
                      </span>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {renderStatusPill(item.status)}
                      </div>
                    </div>

                    {/* Title */}
                    <div>
                      <h4 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight leading-snug line-clamp-2">
                        {item.title}
                      </h4>
                      {item.authorName && (
                        <p className="text-[11px] text-zinc-400 mt-1">By {item.authorName}</p>
                      )}
                    </div>

                    {/* Story Alternate Snippet */}
                    <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-800">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[9px] font-extrabold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                          Story Alternate
                        </span>
                        <span
                          className={`text-[9px] font-bold uppercase ${
                            isAltEnabled ? 'text-orange-600 dark:text-orange-400' : 'text-zinc-400'
                          }`}
                        >
                          {isAltEnabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-700 dark:text-zinc-300 line-clamp-2 leading-relaxed">
                        {isAltEnabled && altText ? (
                          altText
                        ) : (
                          <span className="italic text-zinc-400">
                            Story Alternate is disabled for this story.
                          </span>
                        )}
                      </p>
                    </div>

                    {/* Options & Translations Badges */}
                    <div className="space-y-1.5 pt-0.5">
                      <div className="flex items-center justify-between text-[10px] font-bold text-zinc-500 dark:text-zinc-400">
                        <span className="uppercase tracking-wider tabular-nums">
                          Options ({opts.length})
                        </span>
                        {(Boolean(item.storyTranslations?.length) ||
                          opts.some((o) => o.translations && o.translations.length > 0)) && (
                          <span className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400">
                            <Languages size={11} />
                            <span>Translated</span>
                          </span>
                        )}
                      </div>
                      {opts.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {opts.slice(0, 3).map((o, idx) => (
                            <span
                              key={o.id || idx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300 truncate max-w-[190px]"
                            >
                              <span>
                                #{o.optionNumber} {o.title || 'Untitled'}
                              </span>
                              {o.gongManEnabled && (
                                <span className="px-1 rounded bg-orange-500 text-white text-[9px] font-extrabold">
                                  GM
                                </span>
                              )}
                              {o.gongMenEnabled && (
                                <span className="px-1 rounded bg-orange-500 text-white text-[9px] font-extrabold">
                                  GMen
                                </span>
                              )}
                              {o.gongStrikeEnabled && (
                                <span className="px-1 rounded bg-orange-500 text-white text-[9px] font-extrabold">
                                  GStrike
                                </span>
                              )}
                            </span>
                          ))}
                          {opts.length > 3 && (
                            <span className="px-1.5 py-0.5 text-[10px] text-zinc-400">
                              +{opts.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="p-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-800/20 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setViewingStoryItem(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition-all shadow-2xs cursor-pointer active:scale-95 min-h-[36px]"
                    >
                      <Eye size={13} />
                      <span>Read Story</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEditStory(item)}
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                        title="Edit story"
                        aria-label="Edit story"
                      >
                        <Pencil size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleLike(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 h-9 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer tabular-nums"
                        title="Like story"
                      >
                        <Heart size={14} className={item.likes ? 'fill-rose-500 text-rose-500' : ''} />
                        <span>{item.likes || 0}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeletingItem(item)}
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        title="Delete story"
                        aria-label="Delete story"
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

      {/* Add / Edit Translation Dialog */}
      <AnimatePresence>
        {translationDialog.open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-xs overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative w-full max-w-lg bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl p-5 sm:p-6 space-y-4 my-auto"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-zinc-200/80 dark:border-zinc-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                    <Languages size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                      {translationDialog.editTranslationId ? 'Edit Translation' : 'Add Translation'}
                    </h3>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Original text stays unchanged. Save independent translated versions.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTranslationDialog((prev) => ({ ...prev, open: false, error: null }))}
                  className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 cursor-pointer"
                  aria-label="Close translation dialog"
                >
                  <X size={16} />
                </button>
              </div>

              {translationDialog.error && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{translationDialog.error}</span>
                </div>
              )}

              {/* Target Scope Selector (when adding from top Story Options bar) */}
              {!translationDialog.editTranslationId && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                      Target Content
                    </label>
                    <select
                      value={
                        translationDialog.scope === 'story' || translationDialog.optionIndex === null
                          ? 'story'
                          : String(translationDialog.optionIndex)
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === 'story') {
                          setTranslationDialog((prev) => ({
                            ...prev,
                            scope: 'story',
                            optionIndex: null,
                            error: null
                          }));
                        } else {
                          setTranslationDialog((prev) => ({
                            ...prev,
                            scope: 'option',
                            optionIndex: Number(val),
                            error: null
                          }));
                        }
                      }}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500 cursor-pointer"
                    >
                      <option value="story">Story Title & Alternate</option>
                      {formOptions.map((opt, idx) => (
                        <option key={opt.id || idx} value={String(idx)}>
                          Option {idx + 1}: {opt.title || 'Untitled'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                      Language
                    </label>
                    <select
                      value={translationDialog.language}
                      onChange={(e) =>
                        setTranslationDialog((prev) => ({ ...prev, language: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500 cursor-pointer"
                    >
                      {TRANSLATION_LANGUAGES.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {translationDialog.editTranslationId && (
                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    Language
                  </label>
                  <select
                    value={translationDialog.language}
                    onChange={(e) =>
                      setTranslationDialog((prev) => ({ ...prev, language: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500 cursor-pointer"
                  >
                    {TRANSLATION_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Read-only Source Text Reference */}
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/70 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                    Original Text (Unchanged)
                  </span>
                  <button
                    type="button"
                    onClick={handleDialogAITranslate}
                    disabled={translationDialog.isTranslating}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white text-[10px] font-bold cursor-pointer transition-colors"
                  >
                    {translationDialog.isTranslating ? (
                      <Loader2 size={11} className="animate-spin" />
                    ) : (
                      <Sparkles size={11} />
                    )}
                    <span>{translationDialog.isTranslating ? 'Translating...' : 'AI Translate'}</span>
                  </button>
                </div>
                {translationDialog.scope === 'story' || translationDialog.optionIndex === null ? (
                  <>
                    <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                      {formTitle.trim() || 'No Story Title entered yet'}
                    </p>
                    {formStoryAlternateEnabled && formStory.trim() && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-3">
                        {formStory}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                      {formOptions[translationDialog.optionIndex]?.title || 'No Option Title entered yet'}
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-3">
                      {formOptions[translationDialog.optionIndex]?.description ||
                        'No Option Description entered yet'}
                    </p>
                  </>
                )}
              </div>

              {/* Translated Fields */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    Translated Title ({translationDialog.language})
                  </label>
                  <input
                    type="text"
                    value={translationDialog.translatedTitle}
                    onChange={(e) =>
                      setTranslationDialog((prev) => ({
                        ...prev,
                        translatedTitle: e.target.value,
                        error: null
                      }))
                    }
                    placeholder={`Enter title in ${translationDialog.language}...`}
                    className="w-full px-3.5 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    {translationDialog.scope === 'story' || translationDialog.optionIndex === null
                      ? `Translated Alternate Narrative (${translationDialog.language})`
                      : `Translated Description (${translationDialog.language})`}
                  </label>
                  <AutoResizeTextarea
                    minRows={3}
                    value={translationDialog.translatedBody}
                    onChange={(e) =>
                      setTranslationDialog((prev) => ({
                        ...prev,
                        translatedBody: e.target.value,
                        error: null
                      }))
                    }
                    placeholder={`Write translation in ${translationDialog.language} or click AI Translate...`}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setTranslationDialog((prev) => ({ ...prev, open: false, error: null }))}
                  className="px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold cursor-pointer min-h-[38px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveTranslationDialog}
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold cursor-pointer shadow-xs min-h-[38px]"
                >
                  Save Translation
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Translate Now Preview Modal (Accept, Edit, Cancel) */}
      <AnimatePresence>
        {translatePreview?.open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-xs overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative w-full max-w-xl bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl p-5 sm:p-6 space-y-4 my-auto"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-zinc-200/80 dark:border-zinc-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                      AI Translation Preview • Option {translatePreview.optionIndex + 1}
                    </h3>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Review or edit the translated result before saving it to this option.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setTranslatePreview(null)}
                  className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 cursor-pointer"
                  aria-label="Close translation preview"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Language Switcher + Retranslate */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Target Language:
                  </label>
                  <select
                    value={translatePreview.language}
                    disabled={translatePreview.isLoading}
                    onChange={(e) =>
                      executeTranslateNowRequest(translatePreview.optionIndex, e.target.value)
                    }
                    className="px-3 py-1.5 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 font-bold focus:outline-none focus:ring-2 focus:ring-orange-500 cursor-pointer"
                  >
                    {TRANSLATION_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>

                {!translatePreview.isLoading && (
                  <button
                    type="button"
                    onClick={() => setTranslatePreview((p) => (p ? { ...p, isEditing: !p.isEditing } : null))}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      translatePreview.isEditing
                        ? 'bg-orange-50 dark:bg-orange-950/50 border-orange-300 text-orange-700 dark:text-orange-300'
                        : 'bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200'
                    }`}
                  >
                    <Pencil size={12} />
                    <span>{translatePreview.isEditing ? 'Done Editing' : 'Edit Translation'}</span>
                  </button>
                )}
              </div>

              {/* Original Source */}
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/70 space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                  Original (Unchanged)
                </span>
                {translatePreview.originalTitle && (
                  <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                    {translatePreview.originalTitle}
                  </p>
                )}
                <p className="text-xs text-zinc-600 dark:text-zinc-300 whitespace-pre-line">
                  {translatePreview.originalDescription}
                </p>
              </div>

              {/* Preview Body: Loading / Error / Translation Result */}
              {translatePreview.isLoading ? (
                <div className="py-8 flex flex-col items-center justify-center gap-2 text-center bg-orange-50/40 dark:bg-zinc-800/40 rounded-2xl border border-orange-200/60 dark:border-zinc-700">
                  <Loader2 size={22} className="animate-spin text-orange-500" />
                  <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Translating into {translatePreview.language}...
                  </p>
                </div>
              ) : translatePreview.error ? (
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 space-y-2.5">
                  <div className="flex items-start gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{translatePreview.error}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      executeTranslateNowRequest(
                        translatePreview.optionIndex,
                        translatePreview.language
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw size={12} />
                    <span>Retry Translation</span>
                  </button>
                </div>
              ) : translatePreview.isEditing ? (
                <div className="space-y-3 p-3.5 rounded-2xl bg-orange-50/30 dark:bg-zinc-800/50 border border-orange-200 dark:border-orange-900/40">
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                      Translated Title ({translatePreview.language})
                    </label>
                    <input
                      type="text"
                      value={translatePreview.translatedTitle}
                      onChange={(e) =>
                        setTranslatePreview((p) =>
                          p ? { ...p, translatedTitle: e.target.value } : null
                        )
                      }
                      className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-zinc-900 border border-orange-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                      Translated Description ({translatePreview.language})
                    </label>
                    <AutoResizeTextarea
                      minRows={3}
                      value={translatePreview.translatedDescription}
                      onChange={(e) =>
                        setTranslatePreview((p) =>
                          p ? { ...p, translatedDescription: e.target.value } : null
                        )
                      }
                      className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-zinc-900 border border-orange-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-orange-50/40 dark:bg-zinc-800/60 border border-orange-200 dark:border-orange-900/50 space-y-1.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                    {translatePreview.language} Translation Preview
                  </span>
                  {translatePreview.translatedTitle && (
                    <p className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      {translatePreview.translatedTitle}
                    </p>
                  )}
                  <p className="text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed whitespace-pre-line">
                    {translatePreview.translatedDescription}
                  </p>
                </div>
              )}

              {/* Accept / Cancel Footer */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setTranslatePreview(null)}
                  className="px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold cursor-pointer min-h-[38px]"
                >
                  Cancel
                </button>
                {!translatePreview.isLoading && !translatePreview.error && (
                  <button
                    type="button"
                    onClick={handleAcceptTranslatePreview}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold cursor-pointer shadow-xs min-h-[38px]"
                  >
                    <Check size={14} />
                    <span>Accept Translation</span>
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Story Detail Reader / Preview Modal */}
      <AnimatePresence>
        {viewingStoryItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/75 backdrop-blur-xs overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative w-full max-w-2xl max-h-[90vh] bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-auto flex flex-col"
            >
              <div className="flex items-center justify-between px-5 sm:px-6 pt-4 pb-2 border-b border-zinc-100 dark:border-zinc-800 shrink-0">
                <div className="flex items-center gap-2">
                  <Sparkles size={15} className="text-orange-500" />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                    Catch Now Story Preview
                  </span>
                  {renderStatusPill(viewingStoryItem.status)}
                </div>
                <button
                  type="button"
                  onClick={() => setViewingStoryItem(null)}
                  className="p-2 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 transition-colors cursor-pointer"
                  aria-label="Close preview"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-5 sm:p-7 space-y-5 overflow-y-auto min-h-0 flex-1">
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    id="btn-copy-description"
                    onClick={() => handleCopyDescription(viewingStoryItem)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-orange-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-orange-700 dark:hover:text-orange-400 text-xs font-bold transition-colors cursor-pointer border border-zinc-200/80 dark:border-zinc-700"
                  >
                    {copiedDescription ? (
                      <>
                        <Check size={13} className="text-emerald-500" />
                        <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} />
                        <span>Copy Summary</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="p-4 sm:p-6 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/90 dark:border-zinc-700/80 space-y-5">
                  <div className="space-y-1 pb-4 border-b border-zinc-200/70 dark:border-zinc-700/70">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 block">
                      Story Title
                    </span>
                    <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 leading-snug">
                      {viewingStoryItem.title}
                    </h2>
                  </div>

                  <div className="space-y-1.5 pb-4 border-b border-zinc-200/70 dark:border-zinc-700/70">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                        Story Alternate
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider ${
                          viewingStoryItem.storyAlternateEnabled
                            ? 'bg-orange-500 text-white'
                            : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {viewingStoryItem.storyAlternateEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                    {viewingStoryItem.storyAlternateEnabled ? (
                      <p className="text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 font-medium leading-relaxed whitespace-pre-line">
                        {(viewingStoryItem.storyAlternate ?? viewingStoryItem.story) ||
                          'No story alternate content provided.'}
                      </p>
                    ) : (
                      <p className="text-xs text-zinc-400 italic">
                        Story Alternate has been disabled for this entry.
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5 pb-4 border-b border-zinc-200/70 dark:border-zinc-700/70">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 block">
                      Scheduled Date
                    </span>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200/70 dark:border-orange-800/50 text-xs font-bold text-orange-800 dark:text-orange-200 tabular-nums">
                      <Calendar size={13} />
                      <span>{formatDateDisplay(viewingStoryItem.scheduledDate || viewingStoryItem.date)}</span>
                    </div>
                  </div>

                  {viewingStoryItem.storyTranslations &&
                    viewingStoryItem.storyTranslations.length > 0 && (
                      <div className="space-y-2 pb-4 border-b border-zinc-200/70 dark:border-zinc-700/70">
                        <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                          <Languages size={13} />
                          <span>Story Translations ({viewingStoryItem.storyTranslations.length})</span>
                        </div>
                        <div className="space-y-2">
                          {viewingStoryItem.storyTranslations.map((t) => (
                            <div
                              key={t.id}
                              className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-orange-200/70 dark:border-zinc-700 space-y-1"
                            >
                              <span className="px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300 font-bold text-[10px]">
                                {t.language}
                              </span>
                              {t.title && (
                                <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                                  {t.title}
                                </p>
                              )}
                              {t.storyAlternate && (
                                <p className="text-xs text-zinc-600 dark:text-zinc-300 whitespace-pre-line">
                                  {t.storyAlternate}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {normalizeOptions(viewingStoryItem).length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                        <ListOrdered size={13} />
                        <span>Options ({normalizeOptions(viewingStoryItem).length})</span>
                      </div>

                      <div className="space-y-3">
                        {normalizeOptions(viewingStoryItem).map((opt) => (
                          <div
                            key={opt.id || `${opt.optionNumber}-${opt.title}`}
                            className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-orange-200/80 dark:border-zinc-700/80 space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-lg bg-orange-500 text-white font-extrabold text-xs tabular-nums">
                                  Option {opt.optionNumber}
                                </span>
                                <h4 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
                                  {opt.title}
                                </h4>
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {opt.gongManEnabled && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-500 text-white font-bold text-[10px]">
                                    <BellRing size={10} />
                                    <span>GongMan</span>
                                  </span>
                                )}
                                {opt.gongMenEnabled && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-500 text-white font-bold text-[10px]">
                                    <BellRing size={10} />
                                    <span>GongMen</span>
                                  </span>
                                )}
                                {opt.gongStrikeEnabled && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-500 text-white font-bold text-[10px]">
                                    <BellRing size={10} />
                                    <span>GongStrike</span>
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                              {opt.description}
                            </p>

                            {opt.translations && opt.translations.length > 0 && (
                              <div className="mt-2 pt-2 border-t border-orange-100 dark:border-zinc-800 space-y-2">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-orange-600 dark:text-orange-400">
                                  <Languages size={12} />
                                  <span>Translations ({opt.translations.length})</span>
                                </div>
                                <div className="space-y-2 pl-2.5 border-l-2 border-orange-400/70">
                                  {opt.translations.map((trans, tIdx) => (
                                    <div key={trans.id || tIdx} className="space-y-0.5">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-950/70 text-orange-800 dark:text-orange-300 font-bold text-[10px]">
                                          {trans.language}
                                        </span>
                                        {trans.title && (
                                          <span className="font-bold text-xs text-zinc-800 dark:text-zinc-200">
                                            {trans.title}
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed whitespace-pre-line">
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

              <div className="px-5 sm:px-7 py-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
                {viewingStoryItem.id && viewingStoryItem.id !== 'preview-draft' ? (
                  <button
                    type="button"
                    onClick={() => setDeletingItem(viewingStoryItem)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition-colors cursor-pointer border border-rose-200 dark:border-rose-900/50 flex items-center justify-center gap-1.5 min-h-[40px]"
                  >
                    <Trash2 size={14} />
                    <span>Delete Story</span>
                  </button>
                ) : (
                  <div />
                )}

                <button
                  type="button"
                  onClick={() => setViewingStoryItem(null)}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer min-h-[40px]"
                >
                  Close Preview
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Popup Modal */}
      {deletingItem && (
        <div className="fixed inset-0 z-60 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl border border-zinc-200 dark:border-zinc-800 space-y-4 my-auto">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shrink-0">
              <Trash2 size={24} />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                Delete Catch Now Story?
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Are you sure you want to delete{' '}
                <strong className="text-zinc-800 dark:text-zinc-200">
                  &quot;{deletingItem.title || 'Untitled Story'}&quot;
                </strong>
                ? This action cannot be undone.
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
