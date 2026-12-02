import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, FolderInput, Check, Loader2 } from 'lucide-react';
import { DashboardSection } from '../types';

const TARGET_SECTIONS: DashboardSection[] = [
  'Pages',
  'Events',
  'Entertainment',
  'Replay',
  'Coding',
  'Mothers',
  'Fathers',
  'Livestream News RTMP',
  'Solo Parent'
];

export interface BulkMoveModalProps {
  selectedItems: any[];
  currentSection: DashboardSection;
  isOpen: boolean;
  onClose: () => void;
  onApplyMove: (targetSection: DashboardSection, tagToAdd?: string) => Promise<void>;
}

export default function BulkMoveModal({
  selectedItems,
  currentSection,
  isOpen,
  onClose,
  onApplyMove
}: BulkMoveModalProps) {
  const [targetSection, setTargetSection] = useState<DashboardSection>(currentSection);
  const [categoryTag, setCategoryTag] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTargetSection(currentSection);
      setCategoryTag('');
    }
  }, [isOpen, currentSection]);

  if (!isOpen) return null;

  const hasChanges = targetSection !== currentSection || categoryTag.trim().length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasChanges) return;
    setIsSubmitting(true);
    try {
      await onApplyMove(targetSection, categoryTag.trim() || undefined);
      onClose();
    } catch (err) {
      console.error('Failed to categorize selected items:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-move-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E7EB] dark:border-[#374151]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EFF6FF] dark:bg-[#2563EB]/20 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center">
              <FolderInput size={16} />
            </div>
            <div>
              <h3 id="bulk-move-modal-title" className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">
                Move or Categorize Selected
              </h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                {selectedItems.length} selected {selectedItems.length === 1 ? 'item' : 'items'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="p-1.5 rounded-xl text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#273449] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Destination Section Selector */}
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] mb-2">
              Destination Channel / Section
            </label>
            <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
              {TARGET_SECTIONS.map((sec) => {
                const isSelected = targetSection === sec;
                const isCurrent = sec === currentSection;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setTargetSection(sec)}
                    className={`px-3 py-2 rounded-xl border text-left text-xs flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EFF6FF] dark:bg-[#2563EB]/20 border-[#3B82F6] text-[#2563EB] dark:text-[#60A5FA] font-semibold'
                        : 'bg-[#F3F4F6] dark:bg-[#111827] border-[#E5E7EB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] hover:border-[#9CA3AF] dark:hover:border-[#4B5563]'
                    }`}
                  >
                    <span className="truncate">
                      {sec}
                      {isCurrent ? ' (Current)' : ''}
                    </span>
                    {isSelected && <Check size={13} className="shrink-0 text-[#3B82F6]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Category Tag */}
          <div>
            <label
              htmlFor="bulk-move-tag-input"
              className="block text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] mb-1.5"
            >
              Add Category Tag (Optional)
            </label>
            <input
              id="bulk-move-tag-input"
              type="text"
              value={categoryTag}
              onChange={(e) => setCategoryTag(e.target.value)}
              placeholder="e.g. featured, highlights, trending"
              className="w-full px-3 py-2 rounded-xl text-xs bg-[#F3F4F6] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5E7EB] dark:border-[#374151]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#273449] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !hasChanges}
              className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <span>Apply Changes</span>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
