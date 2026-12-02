import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Heading1,
  Heading2,
  Heading3,
  Type,
  List,
  Quote,
  Underline as UnderlineIcon,
  Bold as BoldIcon,
  Italic as ItalicIcon,
  Link as LinkIcon,
  Video,
  Eye,
  Pencil,
  X,
  Check,
  Film,
  Search,
  Loader2,
  Sparkles,
  Image as ImageIcon,
  UploadCloud,
  FileText,
  Copy,
  ChevronDown,
  PlaySquare,
  Globe,
  Camera,
  AtSign,
  Clapperboard
} from 'lucide-react';
import { EmbedPlatform } from '../types';
import { auth, db } from '../firebase';
import { collection, onSnapshot, getDocs } from 'firebase/firestore';
import { getLocalItems } from '../utils/firestoreHelper';
import { readFileAsOptimizedDataUrl } from '../utils/imageHelper';
import { EmbeddedFirestoreAlbumSlideshow } from './SlideshowPlayer';
import { FirestoreSelectedPhoto } from './SelectOtherPhotoModal';
import EmbedSlideshowModal, {
  FirestorePhotoAlbum,
  SelectedSlideshowAlbum
} from './EmbedSlideshowModal';

interface DocumentEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  currentOtherPhotos?: any[];
  title?: string;
  activeSubTab?: string;
  existingSelectedPhotos?: FirestoreSelectedPhoto[];
  onUpdateSelectedPhotos?: (photos: FirestoreSelectedPhoto[]) => void;
}

const FONT_WEIGHT_OPTIONS = [
  { id: 'font-normal', label: 'Regular', weight: '400' },
  { id: 'font-medium', label: 'Medium', weight: '500' },
  { id: 'font-semibold', label: 'SemiBold', weight: '600' },
  { id: 'font-bold', label: 'Bold', weight: '700' }
] as const;

type FontWeightOption = (typeof FONT_WEIGHT_OPTIONS)[number];

const SOCIAL_VIDEO_PLATFORMS: Array<{
  id: EmbedPlatform;
  label: string;
  icon: React.ReactNode;
  iconBg: string;
}> = [
  {
    id: 'YouTube',
    label: 'YouTube',
    icon: <PlaySquare size={14} className="text-rose-600 dark:text-rose-400" />,
    iconBg: 'bg-rose-50 dark:bg-rose-950/50'
  },
  {
    id: 'Facebook',
    label: 'Facebook',
    icon: <Globe size={14} className="text-blue-600 dark:text-blue-400" />,
    iconBg: 'bg-blue-50 dark:bg-blue-950/50'
  },
  {
    id: 'Instagram',
    label: 'Instagram',
    icon: <Camera size={14} className="text-pink-600 dark:text-pink-400" />,
    iconBg: 'bg-pink-50 dark:bg-pink-950/50'
  },
  {
    id: 'Threads',
    label: 'Threads',
    icon: <AtSign size={14} className="text-zinc-700 dark:text-zinc-300" />,
    iconBg: 'bg-zinc-100 dark:bg-zinc-800'
  },
  {
    id: 'Dailymotion',
    label: 'Dailymotion',
    icon: <Clapperboard size={14} className="text-indigo-600 dark:text-indigo-400" />,
    iconBg: 'bg-indigo-50 dark:bg-indigo-950/50'
  },
  {
    id: 'Image',
    label: 'Image',
    icon: <ImageIcon size={14} className="text-emerald-600 dark:text-emerald-400" />,
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/50'
  }
];

function formatMarkdownPreviewHtml(part: string): string {
  // Process line by line for lists, headings, and blockquotes while preserving existing HTML embed blocks
  const lines = part.split('\n');
  const processedLines: string[] = [];
  let inList = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (/^[-*]\s+(.+)$/.test(trimmed)) {
      const content = trimmed.replace(/^[-*]\s+/, '');
      if (!inList) {
        processedLines.push('<ul class="list-disc pl-5 my-2 space-y-1 text-zinc-800 dark:text-zinc-200">');
        inList = true;
      }
      processedLines.push(`<li>${content}</li>`);
      continue;
    }

    if (inList) {
      processedLines.push('</ul>');
      inList = false;
    }

    if (/^###\s+(.+)$/.test(trimmed)) {
      const content = trimmed.replace(/^###\s+/, '');
      processedLines.push(`<h3 class="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-3 mb-1">${content}</h3>`);
    } else if (/^##\s+(.+)$/.test(trimmed)) {
      const content = trimmed.replace(/^##\s+/, '');
      processedLines.push(`<h2 class="text-lg font-bold text-zinc-900 dark:text-zinc-100 mt-3.5 mb-1.5">${content}</h2>`);
    } else if (/^#\s+(.+)$/.test(trimmed)) {
      const content = trimmed.replace(/^#\s+/, '');
      processedLines.push(`<h1 class="text-xl font-bold text-zinc-900 dark:text-zinc-50 mt-4 mb-2">${content}</h1>`);
    } else if (/^>\s+(.+)$/.test(trimmed)) {
      const content = trimmed.replace(/^>\s+/, '');
      processedLines.push(
        `<blockquote class="my-2.5 px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/70 italic text-zinc-600 dark:text-zinc-300">${content}</blockquote>`
      );
    } else {
      processedLines.push(line);
    }
  }

  if (inList) {
    processedLines.push('</ul>');
  }

  return processedLines
    .join('\n')
    .replace(/<u>\s*(!\[(?:.*?)\]\((?:.*?)\))\s*<\/u>/gim, '$1')
    .replace(/<u>\s*(<img[^>]*>)\s*<\/u>/gim, '$1')
    .replace(/\*\*(.*?)\*\*/gim, '<strong class="font-bold text-zinc-900 dark:text-zinc-50">$1</strong>')
    .replace(/\*(.*?)\*/gim, '<em class="italic">$1</em>')
    .replace(
      /!\[(.*?)\]\((.*?)\)/gim,
      '<div class="my-3 aspect-video w-full rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-zinc-950 not-prose no-underline flex items-center justify-center"><img src="$2" alt="$1" referrerPolicy="no-referrer" class="w-full h-full object-contain mx-auto block no-underline border-none" style="text-decoration: none;" /></div>'
    )
    .replace(
      /(^|[^!])\[([^\]]+)\]\(([^)]+)\)/gim,
      '$1<a href="$3" target="_blank" rel="noopener noreferrer" class="text-blue-600 dark:text-blue-400 underline font-medium hover:text-blue-700 dark:hover:text-blue-300">$2</a>'
    );
}

export default function DocumentEditor({
  value,
  onChange,
  placeholder,
  currentOtherPhotos,
  title = '',
  activeSubTab = ''
}: DocumentEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const embedBtnRef = useRef<HTMLButtonElement>(null);
  const embedMenuRef = useRef<HTMLDivElement>(null);
  const weightBtnRef = useRef<HTMLButtonElement>(null);
  const weightMenuRef = useRef<HTMLDivElement>(null);

  const [viewMode, setViewMode] = useState<'write' | 'preview'>('write');
  const [selectedWeight, setSelectedWeight] = useState<FontWeightOption>(FONT_WEIGHT_OPTIONS[2]); // SemiBold default
  const [showWeightMenu, setShowWeightMenu] = useState(false);

  // AI Generation State
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiError, setAiError] = useState('');
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiPromptInput, setAiPromptInput] = useState('');
  const [selectedModel, setSelectedModel] = useState('gemini-3.8-flash');

  const MODELS = [
    { name: 'Gemini 3.8 Flash', id: 'gemini-3.8-flash' },
    { name: 'Gemini 3.7 Flash', id: 'gemini-3.7-flash' },
    { name: 'Gemini 3.6 Flash', id: 'gemini-3.6-flash' },
    { name: 'Gemini 3.5 Flash', id: 'gemini-3.5-flash' },
    { name: 'Gemini 3.5 Flash Lite', id: 'gemini-3.5-flash-lite' },
    { name: 'Gemini 3.1 Flash Lite', id: 'gemini-3.1-flash-lite' },
    { name: 'Gemini 3 Flash Preview', id: 'gemini-3-flash-preview' },
    { name: 'Gemini Flash Latest', id: 'gemini-flash-latest' },
    { name: 'Gemini Flash-Lite Latest', id: 'gemini-flash-lite-latest' }
  ];

  // Link Modal
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');

  // Embed Modal & Sidebar
  const [embedModalPlatform, setEmbedModalPlatform] = useState<EmbedPlatform | null>(null);
  const [embedUrl, setEmbedUrl] = useState('');
  const [embedTextContent, setEmbedTextContent] = useState('');
  const [previewCopied, setPreviewCopied] = useState(false);
  const [showEmbedSidebar, setShowEmbedSidebar] = useState(false);
  const [embedMenuPos, setEmbedMenuPos] = useState<{ top: number; left: number; openUp: boolean } | null>(null);
  const [imageUploadLoading, setImageUploadLoading] = useState(false);

  // My Photos from Firestore state
  const [firestoreAlbums, setFirestoreAlbums] = useState<FirestorePhotoAlbum[]>([]);
  const [loadingFirestoreAlbums, setLoadingFirestoreAlbums] = useState(false);
  const [albumLoadError, setAlbumLoadError] = useState<string | null>(null);

  // Fetch My Photos from Firestore
  const refreshFirestoreAlbums = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) {
      setFirestoreAlbums([]);
      setAlbumLoadError(null);
      return;
    }

    setLoadingFirestoreAlbums(true);
    setAlbumLoadError(null);
    try {
      const colRef = collection(db, 'users', user.uid, 'photos');
      const snap = await getDocs(colRef);
      const firestoreDocs = snap.docs.map((d) => ({ id: d.id, ...d.data() } as FirestorePhotoAlbum));
      const localDocs = getLocalItems(user.uid, 'photos') as FirestorePhotoAlbum[];
      const map = new Map<string, FirestorePhotoAlbum>();
      localDocs.forEach((it) => map.set(it.id, it));
      firestoreDocs.forEach((it) => map.set(it.id, it));
      setFirestoreAlbums(Array.from(map.values()));
    } catch (err: any) {
      console.warn('Firestore fetch error on photos:', err);
      const localDocs = getLocalItems(user.uid, 'photos') as FirestorePhotoAlbum[];
      setFirestoreAlbums(localDocs);
      if (localDocs.length === 0) {
        setAlbumLoadError(err?.message || 'Unable to connect to Firestore photo albums.');
      }
    } finally {
      setLoadingFirestoreAlbums(false);
    }
  }, []);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      setFirestoreAlbums([]);
      setAlbumLoadError(null);
      return;
    }

    setLoadingFirestoreAlbums(true);
    setAlbumLoadError(null);
    const colRef = collection(db, 'users', user.uid, 'photos');

    const unsub = onSnapshot(
      colRef,
      (snap) => {
        const firestoreDocs = snap.docs.map((d) => ({ id: d.id, ...d.data() } as FirestorePhotoAlbum));
        const localDocs = getLocalItems(user.uid, 'photos') as FirestorePhotoAlbum[];
        const map = new Map<string, FirestorePhotoAlbum>();
        localDocs.forEach((it) => map.set(it.id, it));
        firestoreDocs.forEach((it) => map.set(it.id, it));
        setFirestoreAlbums(Array.from(map.values()));
        setAlbumLoadError(null);
        setLoadingFirestoreAlbums(false);
      },
      (err) => {
        console.warn('Firestore snapshot error on photos:', err);
        const localDocs = getLocalItems(user.uid, 'photos') as FirestorePhotoAlbum[];
        setFirestoreAlbums(localDocs);
        if (localDocs.length === 0) {
          setAlbumLoadError(err?.message || 'Unable to load photo albums from Firestore.');
        }
        setLoadingFirestoreAlbums(false);
      }
    );

    return () => unsub();
  }, []);

  // Compute Embed Sidebar position & handle outside click / Escape
  const updateEmbedMenuPosition = useCallback(() => {
    const anchor = embedBtnRef.current;
    if (!anchor || typeof window === 'undefined') return;
    const rect = anchor.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const menuWidth = Math.min(264, vw - 24);
    const estimatedHeight = 420;
    const openUp = rect.bottom + estimatedHeight > vh - 12 && rect.top > estimatedHeight * 0.65;
    const top = openUp ? Math.max(12, rect.top - 8) : Math.min(vh - 12, rect.bottom + 8);
    const idealLeft = rect.left;
    const left = Math.max(12, Math.min(idealLeft, vw - menuWidth - 12));
    setEmbedMenuPos({ top, left, openUp });
  }, []);

  useEffect(() => {
    if (!showEmbedSidebar) return;
    updateEmbedMenuPosition();

    const handleDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!embedMenuRef.current?.contains(target) && !embedBtnRef.current?.contains(target)) {
        setShowEmbedSidebar(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowEmbedSidebar(false);
        embedBtnRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleDown);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', updateEmbedMenuPosition);
    window.addEventListener('scroll', updateEmbedMenuPosition, true);
    return () => {
      document.removeEventListener('mousedown', handleDown);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', updateEmbedMenuPosition);
      window.removeEventListener('scroll', updateEmbedMenuPosition, true);
    };
  }, [showEmbedSidebar, updateEmbedMenuPosition]);

  // Weight dropdown outside click / Escape
  useEffect(() => {
    if (!showWeightMenu) return;
    const handleDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!weightMenuRef.current?.contains(target) && !weightBtnRef.current?.contains(target)) {
        setShowWeightMenu(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowWeightMenu(false);
        weightBtnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [showWeightMenu]);

  const handleGenerateAI = async () => {
    if (!aiPromptInput.trim()) return;
    setIsGeneratingAI(true);
    setAiError('');
    try {
      const cleanContext = (value || '')
        .replace(/data:image\/[^;]+;base64,[A-Za-z0-9+/=]+/g, '[Image]')
        .slice(0, 15000);

      const response = await fetch('/api/gemini/generate-description', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: title || '',
          contentType: activeSubTab || 'post',
          contextText: cleanContext,
          aiPromptInput: aiPromptInput.trim(),
          model: selectedModel
        })
      });

      let data: any = null;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        try {
          data = await response.json();
        } catch {
          data = null;
        }
      } else {
        const text = await response.text();
        console.warn('AI endpoint returned non-JSON response:', text.slice(0, 80));
      }

      if (!response.ok || !data) {
        if (
          response.status === 413 ||
          data?.error?.includes('entity too large') ||
          data?.error?.includes('Payload too large')
        ) {
          throw new Error(
            'The document content is too large. Please remove large embedded images before generating AI description.'
          );
        }
        throw new Error(data?.error || 'AI service is temporarily busy. Please retry in a few moments.');
      }

      if (data && data.text) {
        const textarea = textareaRef.current;
        if (textarea) {
          const start = textarea.selectionStart;
          const end = textarea.selectionEnd;
          const before = value.substring(0, start);
          const after = value.substring(end);
          const spacing = before && !before.endsWith('\n') ? '\n\n' : '';
          const newContent = `${before}${spacing}${data.text}${after}`;
          onChange(newContent);
          setTimeout(() => {
            textarea.focus();
            const newCursorPos = start + spacing.length + data.text.length;
            textarea.setSelectionRange(newCursorPos, newCursorPos);
          }, 10);
        } else {
          const spacing = value && !value.endsWith('\n') ? '\n\n' : '';
          onChange(value + spacing + data.text);
        }
        setShowAIModal(false);
        setAiPromptInput('');
      } else if (data?.error) {
        throw new Error(data.error);
      }
    } catch (err: any) {
      console.error('AI Generation Error:', err);
      let errMsg = err?.message || 'Error generating AI description';
      if (
        errMsg.includes('PayloadTooLargeError') ||
        errMsg.includes('entity too large') ||
        errMsg.includes('413')
      ) {
        errMsg =
          'The document content is too large. Please remove large embedded images before generating AI description.';
      } else if (
        errMsg.includes('Unexpected token') ||
        errMsg.includes('is not valid JSON') ||
        errMsg.includes('<!doctype')
      ) {
        errMsg = 'The AI service is experiencing high traffic. Please retry in a few moments.';
      }
      setAiError(errMsg);
    } finally {
      setIsGeneratingAI(false);
    }
  };

  // Helper to wrap or insert text in the textarea (auto-switches to write mode if preview is active)
  const insertFormatting = (prefix: string, suffix = '', placeholderText = 'text') => {
    if (viewMode !== 'write') {
      setViewMode('write');
    }
    const textarea = textareaRef.current;
    if (!textarea) {
      onChange(value + prefix + placeholderText + suffix);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end) || placeholderText;

    const before = value.substring(0, start);
    const after = value.substring(end);

    const newContent = `${before}${prefix}${selectedText}${suffix}${after}`;
    onChange(newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selectedText.length);
    }, 10);
  };

  const handleOpenLinkModal = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      const selected = value.substring(textarea.selectionStart, textarea.selectionEnd);
      setLinkTitle(selected || '');
    } else {
      setLinkTitle('');
    }
    setLinkUrl('');
    setShowLinkModal(true);
  };

  const handleSaveLink = () => {
    if (!linkUrl.trim()) return;
    const titleVal = linkTitle.trim() || linkUrl.trim();
    const linkMarkdown = `[${titleVal}](${linkUrl.trim()})`;

    const textarea = textareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const before = value.substring(0, start);
      const after = value.substring(end);
      onChange(`${before}${linkMarkdown}${after}`);
    } else {
      onChange(value + ' ' + linkMarkdown);
    }

    setShowLinkModal(false);
    setLinkTitle('');
    setLinkUrl('');
  };

  const handleInsertMultipleSlideshows = async (selectedAlbums: SelectedSlideshowAlbum[]) => {
    if (selectedAlbums.length === 0) return;

    const tags = selectedAlbums
      .map((album) =>
        album.id
          ? `[embed:slideshow-photos id="${album.id}" title="${(album.title || 'Photos Album').replace(/"/g, "'")}"]`
          : `[embed:slideshow-photos]`
      )
      .join('\n');

    const embedBlock = `\n${tags}\n`;

    const textarea = textareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const before = value.substring(0, start);
      const after = value.substring(end);
      onChange(`${before}${embedBlock}${after}`);
    } else {
      onChange(value + embedBlock);
    }

    await new Promise((resolve) => setTimeout(resolve, 160));
    setShowEmbedSidebar(false);
    setEmbedModalPlatform(null);
  };

  const handleCopyPreviewText = async () => {
    if (!embedTextContent.trim()) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(embedTextContent);
      } else {
        const el = document.createElement('textarea');
        el.value = embedTextContent;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setPreviewCopied(true);
      setTimeout(() => setPreviewCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const handleSaveEmbed = () => {
    if (embedModalPlatform === 'Text') {
      if (!embedTextContent.trim()) return;
      const cleanText = embedTextContent.trim();
      const embedTag = `\n<div class="embed-text my-3 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 shadow-2xs"><p class="text-xs sm:text-sm font-medium leading-relaxed whitespace-pre-wrap">${cleanText}</p></div>\n`;

      const textarea = textareaRef.current;
      if (textarea) {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const before = value.substring(0, start);
        const after = value.substring(end);
        onChange(`${before}${embedTag}${after}`);
      } else {
        onChange(value + embedTag);
      }

      setEmbedModalPlatform(null);
      setEmbedTextContent('');
      setPreviewCopied(false);
      return;
    }

    if (!embedUrl.trim() || !embedModalPlatform) return;
    const url = embedUrl.trim();
    let embedTag = '';

    if (embedModalPlatform === 'YouTube') {
      let videoId = '';
      const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
      if (match) videoId = match[1];
      const embedSrc = videoId ? `https://www.youtube.com/embed/${videoId}` : url;
      embedTag = `\n<div class="embed-youtube my-3 aspect-video w-full max-w-xl rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700"><iframe src="${embedSrc}" class="w-full h-full" allowfullscreen></iframe></div>\n`;
    } else if (embedModalPlatform === 'Dailymotion') {
      let videoId = '';
      const match = url.match(/dai\.ly\/([a-zA-Z0-9]+)|dailymotion\.com\/video\/([a-zA-Z0-9]+)/);
      if (match) videoId = match[1] || match[2];
      const embedSrc = videoId ? `https://www.dailymotion.com/embed/video/${videoId}` : url;
      embedTag = `\n<div class="embed-dailymotion my-3 aspect-video w-full max-w-xl rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700"><iframe src="${embedSrc}" class="w-full h-full" allowfullscreen></iframe></div>\n`;
    } else if (embedModalPlatform === 'Image') {
      embedTag = `\n![Image](${url})\n`;
    } else {
      embedTag = `\n<div class="embed-${embedModalPlatform.toLowerCase()} my-3 p-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700"><p class="text-xs font-semibold text-zinc-700 dark:text-zinc-200 mb-1">${embedModalPlatform} Post</p><a href="${url}" target="_blank" rel="noopener noreferrer" class="text-xs text-blue-600 dark:text-blue-400 underline break-all">${url}</a></div>\n`;
    }

    const textarea = textareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const before = value.substring(0, start);
      const after = value.substring(end);
      onChange(`${before}${embedTag}${after}`);
    } else {
      onChange(value + embedTag);
    }

    setEmbedModalPlatform(null);
    setEmbedUrl('');
  };

  // Preview chunks split by slideshow embed tags
  const previewChunks = useMemo(() => {
    if (!value.trim()) return [];
    return value.split(
      /(\[embed:slideshow-photos(?:\s+id="[^"]*")?(?:\s+title="[^"]*")?\]|\[embed:slideshow-photos:[^\]]+\]|\[slideshow-photos\])/gi
    );
  }, [value]);

  const toolbarBtnClass =
    'inline-flex items-center justify-center gap-1.5 px-2.5 min-h-[38px] sm:min-h-[34px] rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-zinc-700/80 active:bg-zinc-200 dark:active:bg-zinc-700 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';

  return (
    <div className="border border-zinc-200/90 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-900 shadow-2xs focus-within:border-blue-500/70 dark:focus-within:border-blue-500/70 focus-within:ring-2 focus-within:ring-blue-500/10 transition-all overflow-hidden">
      {aiError && (
        <div className="bg-rose-50 dark:bg-rose-950/40 border-b border-rose-100 dark:border-rose-900/60 px-4 py-2 flex items-center justify-between gap-2 text-rose-800 dark:text-rose-200 text-xs font-semibold">
          <span>{aiError}</span>
          <button
            type="button"
            onClick={() => setAiError('')}
            className="text-rose-600 dark:text-rose-300 hover:text-rose-800 dark:hover:text-rose-100 font-bold cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* MULTI-ROW RICH TEXT EDITOR TOOLBAR */}
      <div
        role="toolbar"
        aria-label="Rich text formatting toolbar"
        className="bg-zinc-50/85 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 px-3 py-2.5 sm:px-4 sm:py-2.5 space-y-2 select-none"
      >
        {/* ROW 1: Headings, Paragraph, List, Quote + Write/Preview Mode Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1 min-w-0">
            <button
              type="button"
              title="Heading 1"
              aria-label="Heading 1"
              onClick={() => insertFormatting('# ', '\n', 'Heading 1')}
              className={toolbarBtnClass}
            >
              <Heading1 size={15} className="text-zinc-600 dark:text-zinc-300 shrink-0" />
              <span className="font-semibold">H1</span>
            </button>

            <button
              type="button"
              title="Heading 2"
              aria-label="Heading 2"
              onClick={() => insertFormatting('## ', '\n', 'Heading 2')}
              className={toolbarBtnClass}
            >
              <Heading2 size={15} className="text-zinc-600 dark:text-zinc-300 shrink-0" />
              <span className="font-semibold">H2</span>
            </button>

            <button
              type="button"
              title="Heading 3"
              aria-label="Heading 3"
              onClick={() => insertFormatting('### ', '\n', 'Heading 3')}
              className={toolbarBtnClass}
            >
              <Heading3 size={15} className="text-zinc-600 dark:text-zinc-300 shrink-0" />
              <span className="font-semibold">H3</span>
            </button>

            <button
              type="button"
              title="Paragraph text"
              aria-label="Paragraph text"
              onClick={() => insertFormatting('\n', '\n', 'Regular text')}
              className={toolbarBtnClass}
            >
              <Type size={15} className="text-zinc-600 dark:text-zinc-300 shrink-0" />
              <span>Text</span>
            </button>

            <span className="hidden sm:inline-block h-4 w-px bg-zinc-200 dark:bg-zinc-700 mx-1" aria-hidden="true" />

            <button
              type="button"
              title="Bulleted List"
              aria-label="Bulleted List"
              onClick={() => insertFormatting('- ', '\n', 'List item')}
              className={toolbarBtnClass}
            >
              <List size={15} className="text-zinc-600 dark:text-zinc-300 shrink-0" />
              <span className="hidden xs:inline sm:inline">List</span>
            </button>

            <button
              type="button"
              title="Blockquote"
              aria-label="Blockquote"
              onClick={() => insertFormatting('> ', '\n', 'Quote text')}
              className={toolbarBtnClass}
            >
              <Quote size={15} className="text-zinc-600 dark:text-zinc-300 shrink-0" />
              <span className="hidden xs:inline sm:inline">Quote</span>
            </button>
          </div>

          {/* Write / Preview Mode Segmented Switch */}
          <div
            role="tablist"
            aria-label="Editor mode"
            className="inline-flex items-center gap-1 bg-zinc-200/75 dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200/70 dark:border-zinc-700/70 shrink-0 ml-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'write'}
              onClick={() => setViewMode('write')}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[34px] sm:min-h-[30px] rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                viewMode === 'write'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Pencil size={13} />
              <span>Write</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'preview'}
              onClick={() => setViewMode('preview')}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[34px] sm:min-h-[30px] rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                viewMode === 'preview'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Eye size={13} />
              <span>Preview</span>
            </button>
          </div>
        </div>

        {/* ROW 2: Inline Styles, Font Weight Selector, Link, Generate AI, Embed */}
        <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-700/50 flex flex-wrap items-center gap-1.5">
          {/* Inline Formatting Group */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              title="Underline"
              aria-label="Underline"
              onClick={() => insertFormatting('<u>', '</u>', 'underlined')}
              className={toolbarBtnClass}
            >
              <UnderlineIcon size={15} className="text-zinc-600 dark:text-zinc-300 shrink-0" />
              <span className="hidden md:inline">Underline</span>
            </button>

            <button
              type="button"
              title="Bold"
              aria-label="Bold"
              onClick={() => insertFormatting('**', '**', 'bold text')}
              className={toolbarBtnClass}
            >
              <BoldIcon size={15} className="text-zinc-700 dark:text-zinc-200 shrink-0" />
              <span className="hidden md:inline font-bold">Bold</span>
            </button>

            <button
              type="button"
              title="Italic"
              aria-label="Italic"
              onClick={() => insertFormatting('*', '*', 'italic text')}
              className={toolbarBtnClass}
            >
              <ItalicIcon size={15} className="text-zinc-600 dark:text-zinc-300 shrink-0" />
              <span className="hidden md:inline italic">Italic</span>
            </button>

            {/* Font Weight Selector (defaults to SemiBold) */}
            <div className="relative inline-flex items-center rounded-lg border border-zinc-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-800/90 overflow-hidden shrink-0">
              <button
                type="button"
                title={`Apply ${selectedWeight.label} weight`}
                onClick={() =>
                  insertFormatting(
                    `<span class="${selectedWeight.id}">`,
                    '</span>',
                    `${selectedWeight.label.toLowerCase()} text`
                  )
                }
                className="px-2.5 min-h-[36px] sm:min-h-[32px] text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-700/80 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                {selectedWeight.label}
              </button>
              <button
                ref={weightBtnRef}
                type="button"
                aria-label="Choose font weight"
                aria-haspopup="menu"
                aria-expanded={showWeightMenu}
                onClick={() => setShowWeightMenu((prev) => !prev)}
                className="px-1.5 min-h-[36px] sm:min-h-[32px] border-l border-zinc-200/80 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700/80 hover:text-zinc-800 dark:hover:text-zinc-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-150 ${showWeightMenu ? 'rotate-180' : ''}`}
                />
              </button>

              {showWeightMenu && (
                <div
                  ref={weightMenuRef}
                  role="menu"
                  aria-label="Font weight options"
                  className="absolute left-0 top-full mt-1.5 z-40 w-40 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-xl p-1 text-xs"
                >
                  {FONT_WEIGHT_OPTIONS.map((opt) => {
                    const active = selectedWeight.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        onClick={() => {
                          setSelectedWeight(opt);
                          setShowWeightMenu(false);
                          insertFormatting(
                            `<span class="${opt.id}">`,
                            '</span>',
                            `${opt.label.toLowerCase()} text`
                          );
                        }}
                        className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold'
                            : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <span className={opt.id}>{opt.label}</span>
                        <span className="text-[10px] text-zinc-400 tabular-nums">{opt.weight}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <span className="hidden sm:inline-block h-4 w-px bg-zinc-200 dark:bg-zinc-700 mx-1" aria-hidden="true" />

          {/* Action Accents Group: Link (Blue), Generate AI (Orange/Yellow), Embed (Purple) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Link Button (Blue Accent) */}
            <button
              type="button"
              title="Insert Hyperlink"
              onClick={handleOpenLinkModal}
              className="inline-flex items-center gap-1.5 px-3 min-h-[38px] sm:min-h-[34px] rounded-xl text-xs font-semibold bg-blue-50/90 dark:bg-blue-950/40 hover:bg-blue-100/90 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <LinkIcon size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Link</span>
            </button>

            {/* Generate AI Button (Orange / Yellow Accent) */}
            <button
              type="button"
              title="Generate content using AI"
              onClick={() => {
                setAiPromptInput('');
                setAiError('');
                setShowAIModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 min-h-[38px] sm:min-h-[34px] rounded-xl text-xs font-bold bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-200/90 dark:border-amber-800/70 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <Sparkles size={14} className="text-amber-500 dark:text-amber-400 fill-amber-500 shrink-0" />
              <span>Generate AI</span>
            </button>

            {/* Embed Button (Purple Accent) */}
            <button
              ref={embedBtnRef}
              type="button"
              title="Embed media, text block, or slideshow photos"
              aria-haspopup="menu"
              aria-expanded={showEmbedSidebar}
              onClick={() => setShowEmbedSidebar((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] sm:min-h-[34px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                showEmbedSidebar
                  ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                  : 'bg-purple-50/90 dark:bg-purple-950/40 hover:bg-purple-100/90 dark:hover:bg-purple-900/50 text-purple-700 dark:text-purple-300 border-purple-200/80 dark:border-purple-800/60'
              }`}
            >
              <Video
                size={14}
                className={`shrink-0 ${showEmbedSidebar ? 'text-white' : 'text-purple-600 dark:text-purple-400'}`}
              />
              <span>Embed</span>
              <ChevronDown
                size={13}
                className={`shrink-0 transition-transform duration-150 ${showEmbedSidebar ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* PORTAL: EMBED MEDIA SIDEBAR MENU */}
      {showEmbedSidebar &&
        embedMenuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={embedMenuRef}
            role="menu"
            aria-label="Embed media sidebar"
            style={{
              position: 'fixed',
              top: embedMenuPos.top,
              left: embedMenuPos.left,
              transform: embedMenuPos.openUp ? 'translateY(-100%)' : undefined,
              zIndex: 75
            }}
            className="w-[264px] max-w-[calc(100vw-24px)] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-2 text-xs overflow-y-auto max-h-[80vh]"
          >
            {/* Category: SOCIAL & VIDEO */}
            <div className="px-2.5 pt-1 pb-1.5 text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
              SOCIAL &amp; VIDEO
            </div>
            <div className="space-y-0.5">
              {SOCIAL_VIDEO_PLATFORMS.map((platform) => {
                const isSelected = embedModalPlatform === platform.id;
                return (
                  <button
                    key={platform.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setEmbedModalPlatform(platform.id);
                      setShowEmbedSidebar(false);
                      setEmbedUrl('');
                    }}
                    className={`w-full text-left px-2.5 py-2 min-h-[38px] rounded-xl font-semibold transition-colors cursor-pointer flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                      isSelected
                        ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300'
                        : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100/80 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${platform.iconBg}`}
                    >
                      {platform.icon}
                    </span>
                    <span className="truncate">{platform.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="my-2 border-t border-zinc-100 dark:border-zinc-800" role="separator" />

            {/* Category: TEXT & CONTENT */}
            <div className="px-2.5 pt-0.5 pb-1.5 text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
              TEXT &amp; CONTENT
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setEmbedModalPlatform('Text');
                setShowEmbedSidebar(false);
                setEmbedTextContent('');
                setPreviewCopied(false);
              }}
              className="w-full text-left px-2.5 py-2 min-h-[40px] rounded-xl font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100/80 dark:hover:bg-zinc-800 transition-colors cursor-pointer flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center shrink-0">
                  <FileText size={14} className="text-blue-600 dark:text-blue-400" />
                </span>
                <span className="font-bold text-zinc-900 dark:text-zinc-100">Text</span>
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60 shrink-0">
                Block
              </span>
            </button>

            <div className="my-2 border-t border-zinc-100 dark:border-zinc-800" role="separator" />

            {/* Category: PHOTOS */}
            <div className="px-2.5 pt-0.5 pb-1.5 text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
              PHOTOS
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setEmbedModalPlatform('Slideshow Photos');
                setShowEmbedSidebar(false);
              }}
              className="w-full text-left px-2.5 py-2.5 rounded-xl bg-orange-50/90 dark:bg-orange-950/40 hover:bg-orange-100/90 dark:hover:bg-orange-900/50 border border-orange-200/70 dark:border-orange-800/50 text-orange-700 dark:text-orange-300 transition-colors cursor-pointer flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <span className="w-7 h-7 rounded-lg bg-orange-100 dark:bg-orange-900/60 flex items-center justify-center shrink-0">
                <Film size={15} className="text-orange-600 dark:text-orange-400" />
              </span>
              <span className="min-w-0">
                <span className="block font-bold text-xs text-orange-700 dark:text-orange-200">
                  Slideshow Photos
                </span>
                <span className="block text-[10px] text-orange-600/80 dark:text-orange-300/75 font-medium mt-0.5">
                  Other Photos field only
                </span>
              </span>
            </button>
          </div>,
          document.body
        )}

      {/* EDITOR WRITING AREA / PREVIEW AREA */}
      {viewMode === 'write' ? (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            placeholder ||
            'Compose your video content... Use headings, lists, links, or media embeds.'
          }
          rows={9}
          aria-label="Document content editor"
          className="w-full p-4 sm:p-5 text-xs sm:text-sm bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none resize-y min-h-[220px] sm:min-h-[250px] leading-relaxed"
        />
      ) : (
        <div className="p-4 sm:p-5 min-h-[220px] sm:min-h-[250px] text-xs sm:text-sm leading-relaxed text-zinc-800 dark:text-zinc-200 overflow-y-auto max-h-[560px] bg-zinc-50/40 dark:bg-zinc-900/60">
          {value.trim() ? (
            <div className="space-y-3">
              {previewChunks.map((part, pIdx) => {
                const isSlideshow =
                  part.startsWith('[embed:slideshow-photos') ||
                  part.startsWith('[slideshow-photos]');

                if (isSlideshow) {
                  const idMatch =
                    part.match(/id="([^"]+)"/) || part.match(/\[embed:slideshow-photos:([^\]]+)\]/);
                  const titleMatch = part.match(/title="([^"]+)"/);
                  const albumId = idMatch ? idMatch[1] : null;
                  const albumTitle = titleMatch ? titleMatch[1] : null;

                  const targetAlbum = albumId ? firestoreAlbums.find((a) => a.id === albumId) : null;
                  const displayTitle =
                    albumTitle ||
                    targetAlbum?.title ||
                    (albumId ? 'Firestore Photo Album' : 'Current Document Photos');

                  return (
                    <EmbeddedFirestoreAlbumSlideshow
                      key={pIdx}
                      albumId={albumId}
                      albumTitle={displayTitle}
                      fallbackPhotos={currentOtherPhotos || []}
                    />
                  );
                }

                return (
                  <div
                    key={pIdx}
                    className="prose prose-sm max-w-none space-y-2 whitespace-pre-wrap [&_img]:no-underline [&_img]:border-none [&_a:has(img)]:no-underline [&_u:has(img)]:no-underline"
                    dangerouslySetInnerHTML={{
                      __html: formatMarkdownPreviewHtml(part)
                    }}
                  />
                );
              })}
            </div>
          ) : (
            <div className="h-[180px] flex flex-col items-center justify-center text-center text-zinc-400 dark:text-zinc-500 gap-1.5">
              <Eye size={20} className="opacity-60" />
              <p className="text-xs sm:text-sm italic">
                Document is empty. Switch to &ldquo;Write&rdquo; to add content.
              </p>
            </div>
          )}
        </div>
      )}

      {/* EMBED SLIDESHOW PHOTOS MODAL */}
      <EmbedSlideshowModal
        isOpen={embedModalPlatform === 'Slideshow Photos'}
        onClose={() => setEmbedModalPlatform(null)}
        albums={firestoreAlbums}
        loading={loadingFirestoreAlbums}
        error={albumLoadError}
        onRetry={refreshFirestoreAlbums}
        currentOtherPhotos={currentOtherPhotos}
        onInsert={handleInsertMultipleSlideshows}
      />

      {/* LINK MODAL POPUP */}
      {showLinkModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] bg-zinc-950/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="insert-link-modal-title"
          >
            <div className="w-full max-w-sm bg-white dark:bg-zinc-900 rounded-2xl p-5 shadow-2xl border border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <LinkIcon size={16} />
                  </div>
                  <h4 id="insert-link-modal-title" className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    Insert Link
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLinkModal(false)}
                  aria-label="Close link modal"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                    Title with Text Value
                  </label>
                  <input
                    type="text"
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                    placeholder="e.g. Read full announcement"
                    className="w-full px-3 py-2 min-h-[40px] text-xs bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                    Link (URL)
                  </label>
                  <input
                    type="url"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 min-h-[40px] text-xs bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowLinkModal(false)}
                    className="px-3.5 py-2 min-h-[38px] text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveLink}
                    disabled={!linkUrl.trim()}
                    className="px-4 py-2 min-h-[38px] text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check size={14} />
                    <span>Save</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* EMBED MODAL POPUP: YouTube, Facebook, Instagram, Threads, Dailymotion, Image, or Text */}
      {embedModalPlatform &&
        embedModalPlatform !== 'Slideshow Photos' &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] bg-zinc-950/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
            role="dialog"
            aria-modal="true"
          >
            <div
              className={`w-full ${
                embedModalPlatform === 'Text' ? 'max-w-xl' : 'max-w-sm'
              } bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-[20px] p-5 sm:p-6 shadow-2xl border border-zinc-200 dark:border-zinc-800 max-h-[90vh] flex flex-col`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800 mb-3 shrink-0">
                <div className="flex items-center gap-2.5">
                  {embedModalPlatform === 'Text' ? (
                    <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                      <FileText size={18} />
                    </div>
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                      <Video size={18} />
                    </div>
                  )}
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      {embedModalPlatform === 'Text' ? 'Embed Text' : `Embed ${embedModalPlatform}`}
                    </h4>
                    {embedModalPlatform === 'Text' && (
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                        Insert styled callout boxes, quotes, key highlights, or formatted text cards
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEmbedModalPlatform(null)}
                  aria-label="Close embed modal"
                  className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {embedModalPlatform === 'Image' ? (
                <div className="space-y-4">
                  <div className="space-y-3">
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                      Upload Image or Paste URL
                    </label>

                    <label
                      className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-6 transition-all cursor-pointer group ${
                        embedUrl.startsWith('data:image/')
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
                          : 'border-zinc-300 dark:border-zinc-700 hover:border-zinc-500 bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            setImageUploadLoading(true);
                            const dataUrl = await readFileAsOptimizedDataUrl(file);
                            setEmbedUrl(dataUrl);
                          } catch (err: any) {
                            setAiError(err.message || 'Failed to process image');
                          } finally {
                            setImageUploadLoading(false);
                          }
                        }}
                      />
                      {imageUploadLoading ? (
                        <Loader2 size={32} className="animate-spin text-zinc-400 mb-2" />
                      ) : embedUrl.startsWith('data:image/') ? (
                        <div className="relative w-full aspect-video max-h-[120px] rounded-lg overflow-hidden border border-emerald-200 dark:border-emerald-800 mb-2">
                          <img src={embedUrl} alt="Upload preview" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-emerald-500/10 flex items-center justify-center">
                            <Check size={24} className="text-emerald-600 bg-white rounded-full p-1 shadow-sm" />
                          </div>
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white mb-2 transition-colors">
                          <UploadCloud size={24} />
                        </div>
                      )}
                      <p className="text-xs font-bold text-zinc-800 dark:text-zinc-100">
                        {embedUrl.startsWith('data:image/') ? 'Image Ready' : 'Choose an image to upload'}
                      </p>
                      <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1">
                        PNG, JPG or WebP (max 1MB)
                      </p>
                    </label>

                    <div className="flex items-center gap-3">
                      <div className="h-px bg-zinc-200 dark:bg-zinc-700 flex-1" />
                      <span className="text-[10px] font-bold text-zinc-400 uppercase">OR</span>
                      <div className="h-px bg-zinc-200 dark:bg-zinc-700 flex-1" />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-zinc-500 dark:text-zinc-400 mb-1.5 uppercase">
                        Image URL
                      </label>
                      <div className="relative">
                        <ImageIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                        <input
                          type="url"
                          value={embedUrl.startsWith('data:image/') ? '' : embedUrl}
                          onChange={(e) => setEmbedUrl(e.target.value)}
                          placeholder="https://example.com/photo.jpg"
                          className="w-full pl-9 pr-3 py-2 min-h-[40px] text-xs bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEmbedModalPlatform(null);
                        setEmbedUrl('');
                      }}
                      className="px-4 py-2 min-h-[38px] text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveEmbed}
                      disabled={!embedUrl.trim() || imageUploadLoading}
                      className="px-5 py-2 min-h-[38px] text-xs font-bold text-white bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 disabled:opacity-50 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
                    >
                      <Check size={14} />
                      <span>Insert Image</span>
                    </button>
                  </div>
                </div>
              ) : embedModalPlatform === 'Text' ? (
                <div className="space-y-4 flex-1 overflow-y-auto pr-1">
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                      Text Content <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={4}
                      value={embedTextContent}
                      onChange={(e) => setEmbedTextContent(e.target.value)}
                      placeholder="Type or paste the text content you want to embed in your document..."
                      className="w-full px-3 py-2.5 text-xs sm:text-sm bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 resize-none font-medium leading-relaxed"
                      autoFocus
                    />
                  </div>

                  {embedTextContent.trim() && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          Live Preview
                        </label>
                        <button
                          type="button"
                          onClick={handleCopyPreviewText}
                          title="Copy preview text"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer shadow-2xs"
                        >
                          {previewCopied ? (
                            <>
                              <Check size={13} className="text-emerald-600 dark:text-emerald-400" />
                              <span className="text-emerald-700 dark:text-emerald-300 font-bold">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy size={13} className="text-zinc-500 dark:text-zinc-400" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="p-3 bg-zinc-50/70 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 rounded-xl">
                        <div className="p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 shadow-2xs">
                          <p className="text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed font-medium">
                            {embedTextContent}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => {
                        setEmbedModalPlatform(null);
                        setEmbedTextContent('');
                        setPreviewCopied(false);
                      }}
                      className="px-3.5 py-2 min-h-[38px] text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl cursor-pointer transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveEmbed}
                      disabled={!embedTextContent.trim()}
                      className="px-4 py-2 min-h-[38px] text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
                    >
                      <Check size={14} />
                      <span>Insert Text Embed</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                      {embedModalPlatform} URL
                    </label>
                    <input
                      type="url"
                      value={embedUrl}
                      onChange={(e) => setEmbedUrl(e.target.value)}
                      placeholder={`https://${embedModalPlatform.toLowerCase()}.com/...`}
                      className="w-full px-3 py-2 min-h-[40px] text-xs bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/15"
                      autoFocus
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEmbedModalPlatform(null)}
                      className="px-3.5 py-2 min-h-[38px] text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveEmbed}
                      disabled={!embedUrl.trim()}
                      className="px-4 py-2 min-h-[38px] text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check size={14} />
                      <span>Insert Embed</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* AI PROMPT MODAL POPUP */}
      {showAIModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] bg-zinc-950/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-generate-modal-title"
          >
            <div className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-2xl p-5 sm:p-6 shadow-2xl border border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-700 dark:text-amber-300">
                    <Sparkles size={16} className="fill-amber-500" />
                  </div>
                  <h4 id="ai-generate-modal-title" className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    Generate AI Description
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAIModal(false)}
                  aria-label="Close AI generator"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  disabled={isGeneratingAI}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1.5">
                    Select Model
                  </label>
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="w-full px-3 py-2 min-h-[40px] text-xs bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-amber-500"
                    disabled={isGeneratingAI}
                  >
                    {MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1.5">
                    Description / Prompt Instructions
                  </label>
                  <textarea
                    value={aiPromptInput}
                    onChange={(e) => setAiPromptInput(e.target.value)}
                    placeholder="Describe what the AI should write about (e.g. 'Write a detailed summary of local music events' or 'An introduction to movie news')"
                    rows={4}
                    className="w-full px-3 py-2.5 text-xs bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-amber-500 placeholder:text-zinc-400"
                    autoFocus
                    disabled={isGeneratingAI}
                  />
                </div>

                {aiError && (
                  <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/60 p-2.5 rounded-xl text-rose-800 dark:text-rose-200 text-[11px] font-semibold flex items-center justify-between gap-2">
                    <span>{aiError}</span>
                    <button
                      type="button"
                      onClick={() => setAiError('')}
                      className="text-rose-500 dark:text-rose-300 hover:text-rose-700 font-bold shrink-0 cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAIModal(false)}
                    className="px-3.5 py-2 min-h-[38px] text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl cursor-pointer"
                    disabled={isGeneratingAI}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateAI}
                    disabled={!aiPromptInput.trim() || isGeneratingAI}
                    className="px-4 py-2 min-h-[38px] text-xs font-bold text-zinc-950 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer transition-all"
                  >
                    {isGeneratingAI ? (
                      <>
                        <Loader2 size={14} className="animate-spin text-amber-800" />
                        <span>Generating...</span>
                      </>
                    ) : (
                      <>
                        <Check size={14} strokeWidth={2.5} />
                        <span>Insert</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
