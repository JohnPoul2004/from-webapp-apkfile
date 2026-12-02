import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, Trash2, AlertTriangle, Loader2 } from 'lucide-react';

export interface BulkDeleteModalProps {
  selectedItems: any[];
  isOpen: boolean;
  onClose: () => void;
  onApplyDelete: () => Promise<void>;
}

export default function BulkDeleteModal({
  selectedItems,
  isOpen,
  onClose,
  onApplyDelete
}: BulkDeleteModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      await onApplyDelete();
      onClose();
    } catch (err) {
      console.error('Failed to delete items in bulk:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={() => !isSubmitting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-delete-title"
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
            <div className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Trash2 size={16} />
            </div>
            <div>
              <h3 id="bulk-delete-title" className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB]">
                Delete Selected Content
              </h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                Move {selectedItems.length} {selectedItems.length === 1 ? 'item' : 'items'} to Trash
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close confirmation dialog"
            className="p-1.5 rounded-xl text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#273449] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200">
            <AlertTriangle size={16} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-rose-700 dark:text-rose-300">Confirm Bulk Deletion</p>
              <p className="leading-relaxed">
                Are you sure you want to delete {selectedItems.length} selected{' '}
                {selectedItems.length === 1 ? 'item' : 'items'}? They will be moved to Trash where they can be restored within 100 days.
              </p>
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] mb-1.5 tabular-nums">
              Selected items ({selectedItems.length})
            </span>
            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {selectedItems.map((item) => (
                <div
                  key={item.id}
                  className="p-2 rounded-xl bg-[#F3F4F6] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-[#111827] dark:text-[#F9FAFB] truncate flex-1">
                    {item.title || 'Untitled'}
                  </span>
                  {item.views !== undefined && (
                    <span className="text-[10px] text-[#6B7280] dark:text-[#9CA3AF] shrink-0 tabular-nums">
                      {item.views} views
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Modal Footer */}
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
              type="button"
              onClick={handleConfirm}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <span>Delete {selectedItems.length} {selectedItems.length === 1 ? 'Item' : 'Items'}</span>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
