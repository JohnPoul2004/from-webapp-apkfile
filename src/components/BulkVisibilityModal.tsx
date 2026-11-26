import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Eye, Globe, Lock, Loader2, Check } from 'lucide-react';

export interface BulkVisibilityModalProps {
  selectedItems: any[];
  isOpen: boolean;
  onClose: () => void;
  onApplyVisibility: (visibility: 'Public' | 'Private') => Promise<void>;
}

export default function BulkVisibilityModal({
  selectedItems,
  isOpen,
  onClose,
  onApplyVisibility
}: BulkVisibilityModalProps) {
  const [visibility, setVisibility] = useState<'Public' | 'Private'>('Public');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onApplyVisibility(visibility);
      onClose();
    } catch (err) {
      console.error('Failed to change visibility in bulk:', err);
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
            <div className="w-8 h-8 rounded-xl bg-zinc-800 text-zinc-300 flex items-center justify-center">
              <Eye size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Batch Visibility</h3>
              <p className="text-xs text-zinc-400">
                Updating {selectedItems.length} selected {selectedItems.length === 1 ? 'item' : 'items'}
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-2.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
              Select Visibility Status
            </label>

            {/* Public Option */}
            <div
              onClick={() => setVisibility('Public')}
              className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                visibility === 'Public'
                  ? 'bg-blue-600/10 border-blue-500/60 ring-1 ring-blue-500/40'
                  : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  visibility === 'Public' ? 'bg-blue-600 text-white' : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                <Globe size={16} />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Public</span>
                  {visibility === 'Public' && <Check size={14} className="text-blue-400" />}
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                  Visible to everyone and accessible across the public discovery feed.
                </p>
              </div>
            </div>

            {/* Private Option */}
            <div
              onClick={() => setVisibility('Private')}
              className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                visibility === 'Private'
                  ? 'bg-blue-600/10 border-blue-500/60 ring-1 ring-blue-500/40'
                  : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  visibility === 'Private' ? 'bg-blue-600 text-white' : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                <Lock size={16} />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Private</span>
                  {visibility === 'Private' && <Check size={14} className="text-blue-400" />}
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                  Only visible to you. Hidden from public listings and external feeds.
                </p>
              </div>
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
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-md disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <span>Set to {visibility}</span>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
