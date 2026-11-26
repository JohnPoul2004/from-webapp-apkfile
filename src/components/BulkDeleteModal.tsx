import React, { useState } from 'react';
import { motion } from 'framer-motion';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-white"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <Trash2 size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Batch Delete</h3>
              <p className="text-xs text-zinc-400">
                Move {selectedItems.length} {selectedItems.length === 1 ? 'item' : 'items'} to Trash
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-200">
            <AlertTriangle size={16} className="text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-rose-300">100-Day Recovery Protection</p>
              <p className="leading-relaxed opacity-90">
                These items will be moved to the Trash repository. You can review, restore, or permanently remove them from the Trash modal within 100 days before automatic deletion.
              </p>
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-bold text-zinc-400 mb-1.5">
              Items to be moved to trash ({selectedItems.length})
            </span>
            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {selectedItems.map((item) => (
                <div
                  key={item.id}
                  className="p-2 rounded-xl bg-zinc-950/70 border border-zinc-800/80 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-zinc-200 truncate flex-1">{item.title || 'Untitled'}</span>
                  {item.views !== undefined && (
                    <span className="text-[10px] text-zinc-500 shrink-0 font-mono">
                      {item.views} views
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-md disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Moving to Trash...</span>
                </>
              ) : (
                <span>Move {selectedItems.length} to Trash</span>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
