import React, { useState } from 'react';
import {
  Image as ImageIcon,
  FolderOpen,
  Trash2,
  RefreshCw,
  Plus,
  CheckCircle2
} from 'lucide-react';
import { SelectOtherPhotoModal, FirestoreSelectedPhoto } from './SelectOtherPhotoModal';
import { getCompactDateTime } from '../utils/dateHelper';

export interface SelectOtherPhotoFieldProps {
  selectedPhotos: FirestoreSelectedPhoto[];
  onChange: (photos: FirestoreSelectedPhoto[]) => void;
  allowMultiple?: boolean;
  label?: string;
  description?: string;
}

export function SelectOtherPhotoField({
  selectedPhotos,
  onChange,
  allowMultiple = true,
  label = 'Select Other Photo',
  description = 'Select existing photos already saved in your Cloud Firestore database.'
}: SelectOtherPhotoFieldProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [replacingIndex, setReplacingIndex] = useState<number | null>(null);
  const [brokenIds, setBrokenIds] = useState<Set<string>>(new Set());

  const handleOpenPicker = (indexToReplace?: number) => {
    if (typeof indexToReplace === 'number') {
      setReplacingIndex(indexToReplace);
    } else {
      setReplacingIndex(null);
    }
    setIsModalOpen(true);
  };

  const handlePhotosSelected = (newSelected: FirestoreSelectedPhoto[]) => {
    if (typeof replacingIndex === 'number' && replacingIndex >= 0 && replacingIndex < selectedPhotos.length) {
      if (newSelected.length > 0) {
        const replacement = newSelected[0];
        const updated = [...selectedPhotos];
        updated[replacingIndex] = replacement;
        onChange(updated);
      }
    } else {
      if (allowMultiple) {
        const existingMap = new Map<string, FirestoreSelectedPhoto>();
        selectedPhotos.forEach((p) => existingMap.set(p.id, p));
        newSelected.forEach((p) => existingMap.set(p.id, p));
        onChange(Array.from(existingMap.values()));
      } else {
        onChange(newSelected.slice(0, 1));
      }
    }
    setReplacingIndex(null);
  };

  const handleRemovePhoto = (idToRemove: string) => {
    onChange(selectedPhotos.filter((p) => p.id !== idToRemove));
  };

  return (
    <div className="space-y-3 font-['Montserrat',sans-serif]">
      {/* Field Label and Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <label className="block text-xs font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
            {label}
          </label>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenPicker()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 text-white cursor-pointer transition-all shadow-xs min-h-[44px]"
        >
          <FolderOpen size={15} />
          <span>Choose Photo</span>
        </button>
      </div>

      {/* Selected Photos Display */}
      {selectedPhotos.length === 0 ? (
        <div
          onClick={() => handleOpenPicker()}
          className="border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-zinc-500 dark:hover:border-zinc-500 rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center text-center cursor-pointer bg-zinc-50 dark:bg-zinc-800/40 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-all group"
        >
          <div className="w-14 h-14 rounded-2xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white mb-3 shadow-2xs transition-colors">
            <ImageIcon size={26} />
          </div>
          <h5 className="text-xs font-bold text-zinc-800 dark:text-zinc-100 mb-1">
            No Photo Selected from Firestore
          </h5>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 max-w-sm mb-4 leading-relaxed">
            Click &quot;Choose Photo&quot; to browse and pick existing photo records saved in your Cloud Firestore database.
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenPicker();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-zinc-900 dark:bg-indigo-600 hover:bg-zinc-800 dark:hover:bg-indigo-500 text-white shadow-xs cursor-pointer transition-all min-h-[44px]"
          >
            <FolderOpen size={15} />
            <span>Choose Photo</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {selectedPhotos.map((photo, idx) => {
              const isBroken = brokenIds.has(photo.id) || !photo.url;
              const dateLabel = photo.createdAt ? getCompactDateTime(photo.createdAt) : '';
              return (
                <div
                  key={photo.id}
                  className="p-3 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800/80 shadow-xs flex flex-col gap-2.5 relative group"
                >
                  {/* 1:1 Aspect Ratio Thumbnail */}
                  <div className="aspect-square w-full rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 relative">
                    {isBroken ? (
                      <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center text-zinc-400">
                        <ImageIcon size={24} className="mb-1 opacity-70" />
                        <span className="text-[10px] font-semibold">Preview unavailable</span>
                      </div>
                    ) : (
                      <img
                        src={photo.url}
                        alt={photo.title}
                        onError={() => setBrokenIds((prev) => new Set(prev).add(photo.id))}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-zinc-900/80 backdrop-blur-xs text-white text-[10px] font-bold flex items-center gap-1 shadow-xs">
                      <CheckCircle2 size={11} className="text-emerald-400" />
                      <span>{photo.source || 'Firestore Photo'}</span>
                    </div>
                  </div>

                  {/* Metadata & Actions */}
                  <div className="space-y-0.5">
                    <h6 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate" title={photo.title}>
                      {photo.title}
                    </h6>
                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                      Doc ID: {photo.docId || 'N/A'}
                      {dateLabel ? ` • ${dateLabel}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1.5 border-t border-zinc-100 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => handleOpenPicker(idx)}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors min-h-[38px]"
                      title="Replace this photo"
                    >
                      <RefreshCw size={13} />
                      <span>Replace</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(photo.id)}
                      className="py-1.5 px-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-300 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors min-h-[38px]"
                      title="Remove this photo"
                    >
                      <Trash2 size={13} />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {allowMultiple && (
            <button
              type="button"
              onClick={() => handleOpenPicker()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 cursor-pointer transition-colors border border-zinc-200 dark:border-zinc-700 min-h-[44px]"
            >
              <Plus size={14} />
              <span>Select More Photos</span>
            </button>
          )}
        </div>
      )}

      {/* Photo Picker Dialog */}
      <SelectOtherPhotoModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setReplacingIndex(null);
        }}
        onSelect={handlePhotosSelected}
        initialSelectedIds={
          typeof replacingIndex === 'number' && selectedPhotos[replacingIndex]
            ? [selectedPhotos[replacingIndex].id]
            : selectedPhotos.map((p) => p.id)
        }
        allowMultiple={typeof replacingIndex === 'number' ? false : allowMultiple}
      />
    </div>
  );
}
