import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Tag, Plus, Check, Loader2 } from 'lucide-react';

export interface BulkTagModalProps {
  selectedItems: any[];
  availableTags: string[];
  isOpen: boolean;
  onClose: () => void;
  onApplyTags: (tags: string[], mode: 'append' | 'replace') => Promise<void>;
}

export default function BulkTagModal({
  selectedItems,
  availableTags,
  isOpen,
  onClose,
  onApplyTags
}: BulkTagModalProps) {
  const [tagMode, setTagMode] = useState<'append' | 'replace'>('append');
  const [currentInput, setCurrentInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleAddTag = (rawTag: string) => {
    const clean = rawTag.trim().replace(/^#+/, '').replace(/\s+/g, '-').toLowerCase();
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
    }
    setCurrentInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddTag(currentInput);
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentInput.trim()) {
      handleAddTag(currentInput);
    }
    if (tags.length === 0 && tagMode === 'append') {
      return;
    }
    setIsSubmitting(true);
    try {
      await onApplyTags(tags, tagMode);
      onClose();
    } catch (err) {
      console.error('Failed to apply tags in bulk:', err);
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
        className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-white"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-[#3895CF] flex items-center justify-center">
              <Tag size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Batch Tagging</h3>
              <p className="text-xs text-zinc-400">
                Applying to {selectedItems.length} selected {selectedItems.length === 1 ? 'item' : 'items'}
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
          {/* Mode Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
              Tagging Mode
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-950/80 rounded-xl border border-zinc-800">
              <button
                type="button"
                onClick={() => setTagMode('append')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  tagMode === 'append'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Append to Existing
              </button>
              <button
                type="button"
                onClick={() => setTagMode('replace')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  tagMode === 'replace'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Replace All Tags
              </button>
            </div>
            <p className="text-[11px] text-zinc-500 mt-1.5">
              {tagMode === 'append'
                ? 'Adds new tags while preserving any tags already attached to each item.'
                : 'Replaces all existing tags on the selected items with the new tags below.'}
            </p>
          </div>

          {/* Tags Input Box */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Tags to Apply
            </label>
            <div className="flex flex-wrap items-center gap-1.5 p-2 bg-zinc-950/80 border border-zinc-800 rounded-xl min-h-[52px]">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/20 text-[#3895CF] border border-blue-500/30 text-xs font-semibold"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={tags.length === 0 ? "Type tag & press Enter or Comma..." : "Add another tag..."}
                className="flex-1 min-w-[120px] bg-transparent text-xs text-white placeholder-zinc-500 outline-none px-1 py-1"
              />
              {currentInput.trim() && (
                <button
                  type="button"
                  onClick={() => handleAddTag(currentInput)}
                  className="px-2 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-bold cursor-pointer"
                >
                  Add
                </button>
              )}
            </div>
          </div>

          {/* Suggested Existing Tags */}
          {availableTags.length > 0 && (
            <div>
              <span className="block text-[11px] font-bold text-zinc-400 mb-1.5">
                Quick Suggestions from Feed:
              </span>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {availableTags.slice(0, 12).map((t) => {
                  const isAlreadyAdded = tags.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => (isAlreadyAdded ? handleRemoveTag(t) : handleAddTag(t))}
                      className={`text-[11px] px-2 py-0.5 rounded-lg border transition-all cursor-pointer flex items-center gap-1 ${
                        isAlreadyAdded
                          ? 'bg-blue-600/30 border-blue-500/50 text-[#3895CF]'
                          : 'bg-zinc-800/80 border-zinc-700/60 text-zinc-300 hover:border-zinc-500'
                      }`}
                    >
                      <span>#{t}</span>
                      {isAlreadyAdded ? <Check size={10} /> : <Plus size={10} />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Selected Items Preview Strip */}
          <div>
            <span className="block text-[11px] font-bold text-zinc-400 mb-1.5">
              Selected Items Preview ({selectedItems.length})
            </span>
            <div className="flex items-center gap-2 overflow-x-auto pb-1 max-h-16">
              {selectedItems.map((item) => (
                <div
                  key={item.id}
                  className="shrink-0 px-2.5 py-1 rounded-lg bg-zinc-800/80 border border-zinc-700/60 text-[11px] text-zinc-300 max-w-[160px] truncate"
                  title={item.title}
                >
                  {item.title || 'Untitled Item'}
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
              type="submit"
              disabled={isSubmitting || (tags.length === 0 && tagMode === 'append')}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-md disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Applying Tags...</span>
                </>
              ) : (
                <span>
                  Apply to {selectedItems.length} {selectedItems.length === 1 ? 'Item' : 'Items'}
                </span>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
