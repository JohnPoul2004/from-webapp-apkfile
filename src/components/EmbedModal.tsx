import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Check,
  Video,
  Image as ImageIcon,
  FileText,
  Film,
  Plus,
  Trash2,
  Pencil,
  AlertCircle,
  Share2,
  FolderOpen,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { OtherPhotosSlideshowPlayer } from './SlideshowPlayer';
import { SelectOtherPhotoField } from './SelectOtherPhotoField';
import { SelectOtherPhotoModal, FirestoreSelectedPhoto } from './SelectOtherPhotoModal';

export type EmbedCategory = 'social' | 'photos' | 'text' | 'slideshow';

export type SocialPlatform = 'YouTube' | 'Facebook' | 'X (Twitter)' | 'Instagram' | 'Threads' | 'Dailymotion';

export interface SocialEmbedItem {
  id: string;
  platform: SocialPlatform;
  url: string;
}

export interface AdditionalPhotoAlbum {
  id: string;
  title: string;
  description: string;
  photos: FirestoreSelectedPhoto[];
  autoplay: boolean;
  transition: 'slide' | 'fade';
  duration: number;
  arrows: boolean;
  dots: boolean;
  caption: boolean;
}

export interface EmbedModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertEmbed: (embedMarkup: string, selectedPhotos?: FirestoreSelectedPhoto[]) => void;
  currentOtherPhotos?: any[];
  existingSelectedPhotos?: FirestoreSelectedPhoto[];
  onUpdateSelectedPhotos?: (photos: FirestoreSelectedPhoto[]) => void;
  existingOtherPhotoUrl?: string;
  existingOtherPhotoDocId?: string;
}

const resolveInitialSelectedPhotos = (
  existingList: FirestoreSelectedPhoto[],
  fallbackUrl: string,
  fallbackDocId: string
): FirestoreSelectedPhoto[] => {
  if (Array.isArray(existingList) && existingList.length > 0) {
    return existingList;
  }
  if (fallbackUrl) {
    return [
      {
        id: fallbackDocId || 'existing-photo',
        docId: fallbackDocId || '',
        url: fallbackUrl,
        title: 'Selected Firestore Photo'
      }
    ];
  }
  return [];
};

export function EmbedModal({
  isOpen,
  onClose,
  onInsertEmbed,
  existingSelectedPhotos = [],
  onUpdateSelectedPhotos,
  existingOtherPhotoUrl = '',
  existingOtherPhotoDocId = ''
}: EmbedModalProps) {
  const [activeCategory, setActiveCategory] = useState<EmbedCategory>('social');

  // 1. Social Media State
  const [selectedSocialPlatform, setSelectedSocialPlatform] = useState<SocialPlatform>('YouTube');
  const [socialUrlInput, setSocialUrlInput] = useState('');
  const [socialEmbedsList, setSocialEmbedsList] = useState<SocialEmbedItem[]>([]);
  const [editingSocialId, setEditingSocialId] = useState<string | null>(null);
  const [socialError, setSocialError] = useState('');

  // 2. Select Other Photo State (Firestore Database Source)
  const [selectedPhotos, setSelectedPhotos] = useState<FirestoreSelectedPhoto[]>(() =>
    resolveInitialSelectedPhotos(existingSelectedPhotos, existingOtherPhotoUrl, existingOtherPhotoDocId)
  );

  // 3. Text State
  const [textContent, setTextContent] = useState('');
  const [textAlignment, setTextAlignment] = useState<'left' | 'center' | 'right'>('left');
  const [isTextBold] = useState(false);
  const [isTextItalic] = useState(false);
  const [isTextUnderline] = useState(false);

  // 4. My Photos Album — Additional Photo Albums & Fields State
  const [additionalAlbums, setAdditionalAlbums] = useState<AdditionalPhotoAlbum[]>(() => {
    const resolved = resolveInitialSelectedPhotos(existingSelectedPhotos, existingOtherPhotoUrl, existingOtherPhotoDocId);
    if (resolved.length > 0) {
      return [
        {
          id: 'album-1',
          title: 'Additional Photo Album 1',
          description: '',
          photos: resolved,
          autoplay: true,
          transition: 'slide',
          duration: 3,
          arrows: true,
          dots: true,
          caption: true
        }
      ];
    }
    return [];
  });
  const [activeAlbumPickerId, setActiveAlbumPickerId] = useState<string | null>(null);
  const [isSlideshowPickerOpen, setIsSlideshowPickerOpen] = useState(false);
  const [brokenSlideshowIds, setBrokenSlideshowIds] = useState<Set<string>>(new Set());

  // Synchronize selected photos when existing props change or modal opens
  useEffect(() => {
    if (isOpen) {
      const resolved = resolveInitialSelectedPhotos(
        existingSelectedPhotos,
        existingOtherPhotoUrl,
        existingOtherPhotoDocId
      );
      setSelectedPhotos(resolved);
      if (resolved.length > 0 && additionalAlbums.length === 0) {
        setAdditionalAlbums([
          {
            id: 'album-1',
            title: 'Additional Photo Album 1',
            description: '',
            photos: resolved,
            autoplay: true,
            transition: 'slide',
            duration: 3,
            arrows: true,
            dots: true,
            caption: true
          }
        ]);
      }
      setBrokenSlideshowIds(new Set());
    } else {
      setIsSlideshowPickerOpen(false);
      setActiveAlbumPickerId(null);
    }
  }, [isOpen, existingSelectedPhotos, existingOtherPhotoUrl, existingOtherPhotoDocId]);



  // Early return if modal closed (ALL HOOKS CALLED BEFORE THIS LINE)
  if (!isOpen) return null;

  // Social platforms metadata
  const SOCIAL_PLATFORMS: Array<{ id: SocialPlatform; label: string; placeholder: string; iconBg: string }> = [
    { id: 'YouTube', label: 'YouTube', placeholder: 'https://www.youtube.com/watch?v=...', iconBg: 'bg-red-500 text-white' },
    { id: 'Facebook', label: 'Facebook', placeholder: 'https://www.facebook.com/watch?v=...', iconBg: 'bg-blue-600 text-white' },
    { id: 'X (Twitter)', label: 'X (Twitter)', placeholder: 'https://twitter.com/user/status/...', iconBg: 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' },
    { id: 'Instagram', label: 'Instagram', placeholder: 'https://www.instagram.com/p/...', iconBg: 'bg-pink-600 text-white' },
    { id: 'Threads', label: 'Threads', placeholder: 'https://www.threads.net/@user/post/...', iconBg: 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900' },
    { id: 'Dailymotion', label: 'Dailymotion', placeholder: 'https://www.dailymotion.com/video/...', iconBg: 'bg-sky-600 text-white' }
  ];

  // Handlers - Social
  const handleAddOrUpdateSocialEmbed = () => {
    const trimmedUrl = socialUrlInput.trim();
    if (!trimmedUrl) {
      setSocialError('Please enter a valid URL.');
      return;
    }
    if (socialEmbedsList.some((item) => item.url === trimmedUrl && item.id !== editingSocialId)) {
      setSocialError('This URL has already been added to your embeds.');
      return;
    }

    setSocialError('');
    if (editingSocialId) {
      setSocialEmbedsList((prev) =>
        prev.map((item) => (item.id === editingSocialId ? { ...item, platform: selectedSocialPlatform, url: trimmedUrl } : item))
      );
      setEditingSocialId(null);
    } else {
      const newItem: SocialEmbedItem = {
        id: Date.now().toString(),
        platform: selectedSocialPlatform,
        url: trimmedUrl
      };
      setSocialEmbedsList((prev) => [...prev, newItem]);
    }
    setSocialUrlInput('');
  };

  const handleEditSocial = (item: SocialEmbedItem) => {
    setSelectedSocialPlatform(item.platform);
    setSocialUrlInput(item.url);
    setEditingSocialId(item.id);
  };

  const handleDeleteSocial = (id: string) => {
    setSocialEmbedsList((prev) => prev.filter((item) => item.id !== id));
    if (editingSocialId === id) {
      setEditingSocialId(null);
      setSocialUrlInput('');
    }
  };

  const handleAddAdditionalAlbum = () => {
    const newId = `album-${Date.now()}`;
    const newAlbum: AdditionalPhotoAlbum = {
      id: newId,
      title: `Additional Photo Album ${additionalAlbums.length + 1}`,
      description: '',
      photos: [],
      autoplay: true,
      transition: 'slide',
      duration: 3,
      arrows: true,
      dots: true,
      caption: true
    };
    setAdditionalAlbums((prev) => [...prev, newAlbum]);
  };

  const handleUpdateAlbumField = <K extends keyof AdditionalPhotoAlbum>(
    albumId: string,
    field: K,
    value: AdditionalPhotoAlbum[K]
  ) => {
    setAdditionalAlbums((prev) =>
      prev.map((alb) => (alb.id === albumId ? { ...alb, [field]: value } : alb))
    );
  };

  const handleRemoveAlbum = (albumId: string) => {
    setAdditionalAlbums((prev) => prev.filter((alb) => alb.id !== albumId));
  };

  const moveAlbumOrder = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= additionalAlbums.length) return;
    const next = [...additionalAlbums];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setAdditionalAlbums(next);
  };

  const handleAlbumPickerSelect = (picked: FirestoreSelectedPhoto[]) => {
    if (!activeAlbumPickerId) return;
    setAdditionalAlbums((prev) =>
      prev.map((alb) => (alb.id === activeAlbumPickerId ? { ...alb, photos: picked } : alb))
    );
    setBrokenSlideshowIds(new Set());
    setActiveAlbumPickerId(null);
  };

  const moveAlbumPhoto = (albumId: string, photoIdx: number, delta: -1 | 1) => {
    setAdditionalAlbums((prev) =>
      prev.map((alb) => {
        if (alb.id !== albumId) return alb;
        const target = photoIdx + delta;
        if (target < 0 || target >= alb.photos.length) return alb;
        const nextPhotos = [...alb.photos];
        const [moved] = nextPhotos.splice(photoIdx, 1);
        nextPhotos.splice(target, 0, moved);
        return { ...alb, photos: nextPhotos };
      })
    );
  };

  const removeAlbumPhoto = (albumId: string, photoId: string) => {
    setAdditionalAlbums((prev) =>
      prev.map((alb) =>
        alb.id === albumId
          ? { ...alb, photos: alb.photos.filter((p) => p.id !== photoId) }
          : alb
      )
    );
  };

  // Insert Embed Final Handler
  const handleFinalInsert = () => {
    let markup = '';

    if (activeCategory === 'social') {
      if (socialEmbedsList.length === 0 && socialUrlInput.trim()) {
        const currentPlatform = selectedSocialPlatform;
        const currentUrl = socialUrlInput.trim();
        if (currentPlatform === 'YouTube') {
          let videoId = '';
          const match = currentUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
          if (match) videoId = match[1];
          const src = videoId ? `https://www.youtube.com/embed/${videoId}` : currentUrl;
          markup += `\n<div class="embed-youtube my-3 aspect-video w-full max-w-xl rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 shadow-xs"><iframe src="${src}" class="w-full h-full" allowfullscreen></iframe></div>\n`;
        } else if (currentPlatform === 'Dailymotion') {
          let videoId = '';
          const match = currentUrl.match(/dai\.ly\/([a-zA-Z0-9]+)|dailymotion\.com\/video\/([a-zA-Z0-9]+)/);
          if (match) videoId = match[1] || match[2];
          const src = videoId ? `https://www.dailymotion.com/embed/video/${videoId}` : currentUrl;
          markup += `\n<div class="embed-dailymotion my-3 aspect-video w-full max-w-xl rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 shadow-xs"><iframe src="${src}" class="w-full h-full" allowfullscreen></iframe></div>\n`;
        } else {
          markup += `\n<div class="embed-${currentPlatform.toLowerCase().replace(/[^a-z0-9]/g, '')} my-3 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shadow-2xs"><p class="text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-1">${currentPlatform} Post</p><a href="${currentUrl}" target="_blank" rel="noopener noreferrer" class="text-xs text-blue-600 dark:text-blue-400 underline break-all font-medium">${currentUrl}</a></div>\n`;
        }
      }

      socialEmbedsList.forEach((item) => {
        if (item.platform === 'YouTube') {
          let videoId = '';
          const match = item.url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
          if (match) videoId = match[1];
          const src = videoId ? `https://www.youtube.com/embed/${videoId}` : item.url;
          markup += `\n<div class="embed-youtube my-3 aspect-video w-full max-w-xl rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 shadow-xs"><iframe src="${src}" class="w-full h-full" allowfullscreen></iframe></div>\n`;
        } else if (item.platform === 'Dailymotion') {
          let videoId = '';
          const match = item.url.match(/dai\.ly\/([a-zA-Z0-9]+)|dailymotion\.com\/video\/([a-zA-Z0-9]+)/);
          if (match) videoId = match[1] || match[2];
          const src = videoId ? `https://www.dailymotion.com/embed/video/${videoId}` : item.url;
          markup += `\n<div class="embed-dailymotion my-3 aspect-video w-full max-w-xl rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 shadow-xs"><iframe src="${src}" class="w-full h-full" allowfullscreen></iframe></div>\n`;
        } else {
          markup += `\n<div class="embed-${item.platform.toLowerCase().replace(/[^a-z0-9]/g, '')} my-3 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shadow-2xs"><p class="text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-1">${item.platform} Post</p><a href="${item.url}" target="_blank" rel="noopener noreferrer" class="text-xs text-blue-600 dark:text-blue-400 underline break-all font-medium">${item.url}</a></div>\n`;
        }
      });
    } else if (activeCategory === 'photos') {
      if (selectedPhotos.length > 0) {
        selectedPhotos.forEach((photo) => {
          markup += `\n<div class="other-photo-embed my-4 mx-auto max-w-md rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 shadow-sm font-['Montserrat',sans-serif]">\n  <div class="aspect-square w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900">\n    <img src="${photo.url}" alt="${photo.title || 'Selected Other Photo'}" class="w-full h-full object-cover" />\n  </div>\n  ${photo.title ? `<div class="p-3 text-xs text-zinc-600 dark:text-zinc-300 font-medium text-center bg-zinc-50 dark:bg-zinc-800/80 border-t border-zinc-200 dark:border-zinc-700">${photo.title}</div>` : ''}\n</div>\n`;
        });
        onUpdateSelectedPhotos?.(selectedPhotos);
      }
    } else if (activeCategory === 'text') {
      if (textContent.trim()) {
        let classes = 'text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ';
        if (textAlignment === 'center') classes += 'text-center ';
        if (textAlignment === 'right') classes += 'text-right ';
        if (isTextBold) classes += 'font-bold ';
        if (isTextItalic) classes += 'italic ';
        if (isTextUnderline) classes += 'underline ';

        markup = `\n<div class="embed-text-block my-3 p-4 sm:p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 shadow-2xs">\n  <p class="${classes}">${textContent.trim()}</p>\n</div>\n`;
      }
    } else if (activeCategory === 'slideshow') {
      if (additionalAlbums.length > 0) {
        let combinedMarkup = '';
        const allPhotos: FirestoreSelectedPhoto[] = [];
        additionalAlbums.forEach((alb) => {
          if (alb.photos.length > 0) {
            const commonAttrs = `autoplay="${alb.autoplay}" transition="${alb.transition}" duration="${alb.duration}" arrows="${alb.arrows}" dots="${alb.dots}" caption="${alb.caption}"`;
            const idsStr = alb.photos.map((p) => p.id).join(',');
            const titleEsc = (alb.title || 'Additional Photo Album').replace(/"/g, '&quot;');
            const descEsc = (alb.description || '').replace(/"/g, '&quot;');
            combinedMarkup += `\n[embed:slideshow-photos ids="${idsStr}" title="${titleEsc}" description="${descEsc}" ${commonAttrs}]\n`;
            allPhotos.push(...alb.photos);
          }
        });
        markup = combinedMarkup;
        onUpdateSelectedPhotos?.(allPhotos);
      }
    }

    if (markup.trim()) {
      const nextPhotosForParent =
        activeCategory === 'slideshow'
          ? additionalAlbums.flatMap((a) => a.photos)
          : activeCategory === 'photos'
          ? selectedPhotos
          : undefined;
      onInsertEmbed(markup, nextPhotosForParent);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-zinc-950/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
      <div
        className={`w-full ${
          activeCategory === 'slideshow' ? 'max-w-3xl' : 'max-w-2xl'
        } bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden my-auto flex flex-col max-h-[92vh] transition-all`}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
              <Video size={18} />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
                Rich Media &amp; Social Embed Hub
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Insert social media posts, Firestore photos, formatted text callouts, or My Photos Album slideshows
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close embed modal"
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X size={18} />
          </button>
        </div>

        {/* Category Navigation Tabs */}
        <div className="px-5 sm:px-6 pt-3.5 pb-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 shrink-0 font-['Montserrat',sans-serif]">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'social', label: 'Social Media', icon: Share2 },
              { id: 'photos', label: 'Select Other Photo', icon: ImageIcon },
              { id: 'text', label: 'Text Block', icon: FileText },
              { id: 'slideshow', label: 'Slideshow Photos', icon: Film }
            ].map(({ id, label, icon: TabIcon }) => {
              const isActive = activeCategory === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveCategory(id as EmbedCategory)}
                  className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer min-h-[42px] whitespace-nowrap ${
                    isActive
                      ? 'bg-zinc-900 dark:bg-indigo-600 text-white shadow-xs'
                      : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700'
                  }`}
                >
                  <TabIcon size={15} className={isActive ? 'text-white' : 'text-zinc-500 dark:text-zinc-400'} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Body / Active Category Content */}
        <div className="p-5 sm:p-6 flex-1 overflow-y-auto space-y-5 font-['Montserrat',sans-serif]">
          {/* ============================================================ */}
          {/* CATEGORY 1: SOCIAL MEDIA EMBEDS                              */}
          {/* ============================================================ */}
          {activeCategory === 'social' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2 uppercase tracking-wider">
                  Select Social Media Platform
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {SOCIAL_PLATFORMS.map((p) => {
                    const isSelected = selectedSocialPlatform === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedSocialPlatform(p.id)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                          isSelected
                            ? 'border-zinc-900 dark:border-indigo-500 bg-zinc-900/5 dark:bg-indigo-950/40 ring-2 ring-zinc-900/10 dark:ring-indigo-500/20'
                            : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 bg-white dark:bg-zinc-800'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${p.iconBg}`}>
                          {p.label.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-xs font-bold block text-zinc-900 dark:text-zinc-100 truncate">
                            {p.label}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* URL Input */}
              <div className="space-y-1.5 pt-2">
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {selectedSocialPlatform} URL <span className="text-rose-500">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={socialUrlInput}
                    onChange={(e) => {
                      setSocialUrlInput(e.target.value);
                      setSocialError('');
                    }}
                    placeholder={SOCIAL_PLATFORMS.find((p) => p.id === selectedSocialPlatform)?.placeholder}
                    className="flex-1 px-3.5 py-2.5 text-xs bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-zinc-900 dark:focus:border-indigo-500 font-medium"
                  />
                  <button
                    type="button"
                    onClick={handleAddOrUpdateSocialEmbed}
                    className="px-4 py-2.5 bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer transition-all shadow-xs shrink-0 flex items-center gap-1.5"
                  >
                    <Plus size={14} />
                    <span>{editingSocialId ? 'Update' : 'Add Embed'}</span>
                  </button>
                </div>
                {socialError && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1 mt-1">
                    <AlertCircle size={13} />
                    <span>{socialError}</span>
                  </p>
                )}
              </div>

              {/* Added Social Embeds List */}
              {socialEmbedsList.length > 0 && (
                <div className="space-y-2.5 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Added Social Embeds ({socialEmbedsList.length})
                  </h4>
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {socialEmbedsList.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-[11px] font-bold text-zinc-600 dark:text-zinc-300 shrink-0">
                            {item.platform}
                          </span>
                          <span className="text-xs text-zinc-700 dark:text-zinc-300 truncate font-medium">
                            {item.url}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditSocial(item)}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                            title="Edit"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSocial(item.id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            title="Remove"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================ */}
          {/* CATEGORY 2: SELECT OTHER PHOTO (CLOUD FIRESTORE SOURCE)      */}
          {/* ============================================================ */}
          {activeCategory === 'photos' && (
            <SelectOtherPhotoField
              selectedPhotos={selectedPhotos}
              onChange={(nextPhotos) => {
                setSelectedPhotos(nextPhotos);
                onUpdateSelectedPhotos?.(nextPhotos);
              }}
              allowMultiple={true}
              label="Select Other Photo"
              description="Choose existing photo URLs stored in your Cloud Firestore database."
            />
          )}

          {/* ============================================================ */}
          {/* CATEGORY 3: TEXT BLOCK EMBED                                 */}
          {/* ============================================================ */}
          {activeCategory === 'text' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    Formatted Text Block Content
                  </label>
                  <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl">
                    {(['left', 'center', 'right'] as const).map((align) => (
                      <button
                        key={align}
                        type="button"
                        onClick={() => setTextAlignment(align)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize cursor-pointer ${
                          textAlignment === align
                            ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-2xs'
                            : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {align}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={5}
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  placeholder="Type or paste your callout text, quote, or highlight box content here..."
                  className="w-full p-3.5 text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 rounded-2xl focus:outline-none focus:border-zinc-900 dark:focus:border-indigo-500 leading-relaxed font-medium resize-none"
                  autoFocus
                />
              </div>

              {textContent.trim() && (
                <div className="space-y-1.5 pt-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                    Live Preview
                  </label>
                  <div
                    className={`p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 shadow-2xs text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed ${
                      textAlignment === 'center'
                        ? 'text-center'
                        : textAlignment === 'right'
                        ? 'text-right'
                        : 'text-left'
                    }`}
                  >
                    {textContent}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================ */}
          {/* CATEGORY 4: SLIDESHOW PHOTOS — ADDITIONAL PHOTO ALBUMS/FIELDS */}
          {/* ============================================================ */}
          {activeCategory === 'slideshow' && (
            <div className="space-y-5">
              {/* Header & Add Button */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div>
                  <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    Additional Photo Albums &amp; Fields
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Add, edit, and organize multiple independent additional photo albums for your slideshow
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAddAdditionalAlbum}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-xl text-xs font-bold bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 text-white cursor-pointer transition-all shadow-xs whitespace-nowrap shrink-0"
                >
                  <Plus size={15} />
                  <span>Add Additional Album</span>
                </button>
              </div>

              {/* Empty State */}
              {additionalAlbums.length === 0 ? (
                <div
                  onClick={handleAddAdditionalAlbum}
                  className="p-8 sm:p-10 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-zinc-500 dark:hover:border-zinc-500 text-center space-y-3 cursor-pointer transition-colors group"
                >
                  <div className="w-12 h-12 rounded-2xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white mx-auto shadow-2xs transition-colors">
                    <Film size={24} />
                  </div>
                  <h5 className="text-xs font-bold text-zinc-800 dark:text-zinc-100">
                    No Additional Photo Albums Added Yet
                  </h5>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
                    Click below to create your first independent Additional Photo Album or Field with custom photos, titles, and settings.
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAddAdditionalAlbum();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-bold bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 text-white shadow-xs cursor-pointer transition-all"
                  >
                    <Plus size={15} />
                    <span>Add Additional Album</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {additionalAlbums.map((album, albumIdx) => (
                    <div
                      key={album.id}
                      className="p-4 sm:p-5 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/60 dark:bg-zinc-800/50 space-y-4"
                    >
                      {/* Album Header & Reorder / Remove Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-700">
                        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                          <span className="w-7 h-7 rounded-lg bg-zinc-900 dark:bg-indigo-600 text-white text-xs font-black flex items-center justify-center shrink-0 tabular-nums">
                            #{albumIdx + 1}
                          </span>
                          <input
                            type="text"
                            value={album.title}
                            onChange={(e) => handleUpdateAlbumField(album.id, 'title', e.target.value)}
                            placeholder="Album Title (e.g., Summer Album)"
                            className="flex-1 px-3 py-2 text-xs font-bold bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-zinc-900 dark:focus:border-indigo-500"
                          />
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveAlbumOrder(albumIdx, -1)}
                            disabled={albumIdx === 0}
                            title="Move album earlier"
                            aria-label={`Move album ${album.title} earlier`}
                            className="p-2 rounded-xl bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 cursor-pointer"
                          >
                            <ChevronLeft size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveAlbumOrder(albumIdx, 1)}
                            disabled={albumIdx === additionalAlbums.length - 1}
                            title="Move album later"
                            aria-label={`Move album ${album.title} later`}
                            className="p-2 rounded-xl bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 cursor-pointer"
                          >
                            <ChevronRight size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveAlbum(album.id)}
                            title="Remove album"
                            aria-label={`Remove album ${album.title}`}
                            className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Description input */}
                      <div>
                        <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                          Album Description / Subtitle (Optional)
                        </label>
                        <input
                          type="text"
                          value={album.description}
                          onChange={(e) => handleUpdateAlbumField(album.id, 'description', e.target.value)}
                          placeholder="Provide a brief description or caption for this additional album..."
                          className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-zinc-900 dark:focus:border-indigo-500 font-medium"
                        />
                      </div>

                      {/* Photo Selection Action */}
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 tabular-nums">
                          {album.photos.length} {album.photos.length === 1 ? 'photo' : 'photos'} selected
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveAlbumPickerId(album.id);
                            setIsSlideshowPickerOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 cursor-pointer transition-all shadow-2xs"
                        >
                          <FolderOpen size={14} className="text-blue-600 dark:text-blue-400" />
                          <span>{album.photos.length > 0 ? 'Manage Album Photos' : 'Select Photos'}</span>
                        </button>
                      </div>

                      {/* Album Photos Thumbnail Grid */}
                      {album.photos.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 pt-1">
                          {album.photos.map((photo, pIdx) => {
                            const isBroken = brokenSlideshowIds.has(photo.id) || !photo.url;
                            return (
                              <div
                                key={photo.id}
                                className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 flex flex-col gap-1.5"
                              >
                                <div className="w-full aspect-video rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-950 relative">
                                  {isBroken ? (
                                    <div className="w-full h-full flex flex-col items-center justify-center text-zinc-400 text-[10px] font-semibold p-1">
                                      <ImageIcon size={14} className="mb-0.5 opacity-70" />
                                      <span>Unavailable</span>
                                    </div>
                                  ) : (
                                    <img
                                      src={photo.url}
                                      alt={photo.title || `Photo ${pIdx + 1}`}
                                      loading="lazy"
                                      referrerPolicy="no-referrer"
                                      onError={() => {
                                        setBrokenSlideshowIds((prev) => new Set(prev).add(photo.id));
                                      }}
                                      className="w-full h-full object-cover"
                                    />
                                  )}
                                  <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-zinc-900/80 text-white text-[9px] font-bold tabular-nums">
                                    #{pIdx + 1}
                                  </span>
                                </div>
                                <div className="min-w-0">
                                  <p className="text-[10px] font-bold text-zinc-800 dark:text-zinc-200 truncate">
                                    {photo.title || `Photo ${pIdx + 1}`}
                                  </p>
                                </div>
                                <div className="flex items-center justify-between gap-1 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => moveAlbumPhoto(album.id, pIdx, -1)}
                                      disabled={pIdx === 0}
                                      title="Move earlier"
                                      className="p-1 rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-30 text-zinc-700 dark:text-zinc-200 cursor-pointer"
                                    >
                                      <ChevronLeft size={11} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveAlbumPhoto(album.id, pIdx, 1)}
                                      disabled={pIdx === album.photos.length - 1}
                                      title="Move later"
                                      className="p-1 rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-30 text-zinc-700 dark:text-zinc-200 cursor-pointer"
                                    >
                                      <ChevronRight size={11} />
                                    </button>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => removeAlbumPhoto(album.id, photo.id)}
                                    title="Remove photo"
                                    className="p-1 rounded bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-300 cursor-pointer"
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Album Slideshow Preview & Settings */}
                      {album.photos.length > 0 && (
                        <div className="space-y-3 pt-2">
                          <h6 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                            Live Preview for {album.title || `Album #${albumIdx + 1}`}
                          </h6>
                          <OtherPhotosSlideshowPlayer
                            photos={album.photos.map((p) => ({
                              id: p.id,
                              photo: p.url,
                              title: p.title,
                              description: album.description || p.description || '',
                              albumTitle: album.title
                            }))}
                            isEmbedded={false}
                            albumTitle={album.title}
                            defaultAutoplay={album.autoplay}
                            transition={album.transition}
                            durationSeconds={album.duration}
                            showArrows={album.arrows}
                            showDots={album.dots}
                            showCaption={album.caption}
                          />

                          {/* Controls & Settings */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs">
                            <div>
                              <label className="block text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                                Autoplay
                              </label>
                              <select
                                value={album.autoplay ? 'on' : 'off'}
                                onChange={(e) => handleUpdateAlbumField(album.id, 'autoplay', e.target.value === 'on')}
                                className="w-full px-2.5 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs font-medium text-zinc-800 dark:text-zinc-200"
                              >
                                <option value="on">On (Auto)</option>
                                <option value="off">Off (Manual)</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                                Transition
                              </label>
                              <select
                                value={album.transition}
                                onChange={(e) => handleUpdateAlbumField(album.id, 'transition', e.target.value as 'slide' | 'fade')}
                                className="w-full px-2.5 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs font-medium text-zinc-800 dark:text-zinc-200"
                              >
                                <option value="slide">Slide</option>
                                <option value="fade">Fade</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                                Duration (s)
                              </label>
                              <select
                                value={album.duration}
                                onChange={(e) => handleUpdateAlbumField(album.id, 'duration', Number(e.target.value))}
                                className="w-full px-2.5 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs font-medium text-zinc-800 dark:text-zinc-200"
                              >
                                <option value={2}>2s</option>
                                <option value={3}>3s</option>
                                <option value={5}>5s</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                                Controls
                              </label>
                              <select
                                value={album.arrows ? 'yes' : 'no'}
                                onChange={(e) => {
                                  const val = e.target.value === 'yes';
                                  handleUpdateAlbumField(album.id, 'arrows', val);
                                  handleUpdateAlbumField(album.id, 'dots', val);
                                }}
                                className="w-full px-2.5 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs font-medium text-zinc-800 dark:text-zinc-200"
                              >
                                <option value="yes">Arrows &amp; Dots</option>
                                <option value="no">Minimal</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Firestore Photo Picker Modal for Active Album */}
              {activeAlbumPickerId && (
                <SelectOtherPhotoModal
                  isOpen={isSlideshowPickerOpen}
                  onClose={() => {
                    setIsSlideshowPickerOpen(false);
                    setActiveAlbumPickerId(null);
                  }}
                  onSelect={handleAlbumPickerSelect}
                  initialSelectedIds={
                    additionalAlbums.find((a) => a.id === activeAlbumPickerId)?.photos.map((p) => p.id) || []
                  }
                  allowMultiple={true}
                />
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 shrink-0 font-['Montserrat',sans-serif]">
          <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 tabular-nums">
            {activeCategory === 'social' && `${socialEmbedsList.length} social embed(s) queued`}
            {activeCategory === 'photos' &&
              (selectedPhotos.length > 0
                ? `${selectedPhotos.length} Firestore photo${selectedPhotos.length === 1 ? '' : 's'} selected`
                : 'No photo selected')}
            {activeCategory === 'text' && (textContent.trim() ? 'Text block ready' : 'Empty text block')}
            {activeCategory === 'slideshow' &&
              (additionalAlbums.length > 0
                ? `${additionalAlbums.length} additional album(s) configured`
                : 'Add additional photo albums to continue')}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-xl cursor-pointer transition-colors min-h-[42px]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleFinalInsert}
              disabled={
                (activeCategory === 'social' && socialEmbedsList.length === 0 && !socialUrlInput.trim()) ||
                (activeCategory === 'photos' && selectedPhotos.length === 0) ||
                (activeCategory === 'text' && !textContent.trim()) ||
                (activeCategory === 'slideshow' &&
                  (additionalAlbums.length === 0 || !additionalAlbums.some((a) => a.photos.length > 0)))
              }
              className="px-5 py-2.5 text-xs font-bold text-white bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 disabled:opacity-40 rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer transition-all min-h-[42px] whitespace-nowrap shrink-0"
            >
              <Check size={15} strokeWidth={2.5} />
              <span>Insert Embed</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
