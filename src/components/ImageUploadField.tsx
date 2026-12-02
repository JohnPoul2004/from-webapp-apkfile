import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  Image as ImageIcon,
  Link2,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { uploadMediaFileToStorage } from '../utils/storageHelper';

interface ImageUploadFieldProps {
  label: string;
  description?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  userId: string;
  folder?: string;
  aspectRatio?: '16:9' | '1:1';
  required?: boolean;
  emptyTitle?: string;
  emptySubtitle?: string;
  errorText?: string;
  onRequestRemove?: () => void;
}

export default function ImageUploadField({
  label,
  description,
  value,
  onChange,
  userId,
  folder = 'content',
  aspectRatio = '16:9',
  required = false,
  emptyTitle,
  emptySubtitle,
  errorText,
  onRequestRemove
}: ImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [localError, setLocalError] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');

  const handleFile = async (file?: File) => {
    if (!file) return;
    setLocalError('');
    setUploading(true);
    setUploadProgress(5);
    try {
      const result = await uploadMediaFileToStorage({
        file,
        userId,
        folder,
        maxWidth: aspectRatio === '1:1' ? 1000 : 1280,
        maxHeight: aspectRatio === '1:1' ? 1000 : 960,
        onProgress: (pct) => setUploadProgress(pct)
      });
      onChange(result.url);
      setShowUrlInput(false);
      setUrlDraft('');
    } catch (err: any) {
      setLocalError(err?.message || 'Failed to upload image. Please try another file.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleApplyUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setLocalError('Image URL must start with http:// or https://');
        return;
      }
    } catch {
      setLocalError('Please enter a valid image URL.');
      return;
    }
    setLocalError('');
    onChange(trimmed);
    setUrlDraft('');
    setShowUrlInput(false);
  };

  const aspectClass = aspectRatio === '1:1' ? 'aspect-square max-w-[300px]' : 'aspect-video w-full';
  const dropzoneAspectClass =
    aspectRatio === '1:1'
      ? 'aspect-square max-w-[300px]'
      : 'aspect-video max-h-[260px] w-full';

  const displayError = localError || errorText;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
            {label}
            {required && <span className="text-rose-500 ml-1">*</span>}
            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 normal-case tracking-normal">
              {aspectRatio}
            </span>
          </label>
          {description && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{description}</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setShowUrlInput((prev) => !prev);
            setLocalError('');
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <Link2 size={13} />
          <span>{showUrlInput ? 'Hide URL' : 'Paste Image URL'}</span>
        </button>
      </div>

      {/* Hidden file input shared between dropzone and replace button */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {!value ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => !uploading && fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!uploading) setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (!uploading) {
              handleFile(e.dataTransfer.files?.[0]);
            }
          }}
          className={`${dropzoneAspectClass} flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-6 transition-all cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
              : displayError
              ? 'border-rose-300 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20 hover:border-rose-400'
              : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50/80 dark:bg-zinc-800/40 hover:border-zinc-500 dark:hover:border-zinc-500 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/70'
          }`}
        >
          {uploading ? (
            <div className="w-full max-w-xs flex flex-col items-center gap-3 text-center">
              <Loader2 size={28} className="animate-spin text-indigo-600 dark:text-indigo-400" />
              <div className="w-full space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                  <span>Uploading image...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-zinc-200 dark:bg-zinc-700 overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-200 rounded-full"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center max-w-xs">
              <div className="w-12 h-12 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 shadow-xs flex items-center justify-center text-zinc-600 dark:text-zinc-300 mb-3">
                <UploadCloud size={22} />
              </div>
              <p className="text-xs sm:text-sm font-bold text-zinc-800 dark:text-zinc-100">
                {emptyTitle || 'Drag & drop an image, or click to upload'}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                {emptySubtitle || `Recommended ${aspectRatio} aspect ratio · PNG, JPG, or WebP (max 15 MB)`}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/40 p-3 sm:p-4 space-y-3">
          <div className={`relative ${aspectClass} rounded-xl overflow-hidden bg-zinc-950/5 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700`}>
            <img
              src={value}
              alt={label}
              className="w-full h-full object-cover"
              onError={() => setLocalError('Unable to load image preview from this URL.')}
            />
            {uploading && (
              <div className="absolute inset-0 bg-zinc-950/60 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-white gap-2">
                <Loader2 size={24} className="animate-spin" />
                <span className="text-xs font-bold">Replacing... {uploadProgress}%</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 size={14} className="shrink-0" />
              <span>Image ready ({aspectRatio})</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold cursor-pointer transition-colors shadow-2xs disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <RefreshCw size={13} />
                <span>Replace</span>
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  if (onRequestRemove) {
                    onRequestRemove();
                  } else {
                    onChange('');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                <Trash2 size={13} />
                <span>Remove</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {showUrlInput && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700">
          <div className="relative flex-1">
            <ImageIcon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <input
              type="url"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleApplyUrl();
                }
              }}
              placeholder="https://example.com/image.jpg"
              className="w-full pl-9 pr-3 py-2 min-h-[40px] bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={handleApplyUrl}
            disabled={!urlDraft.trim()}
            className="px-4 py-2 min-h-[40px] rounded-xl bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer transition-colors shrink-0"
          >
            Apply URL
          </button>
        </div>
      )}

      {displayError && (
        <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
          <AlertCircle size={13} className="shrink-0" />
          <span>{displayError}</span>
        </p>
      )}
    </div>
  );
}
