import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckSquare, Square, Tag, Eye, Archive, Trash2, X, AlertCircle, Printer } from 'lucide-react';

export interface BulkActionBarProps {
  selectedCount: number;
  totalFilteredCount: number;
  isAllSelected: boolean;
  onToggleSelectAll: () => void;
  onClearSelection: () => void;
  onOpenTagModal?: () => void;
  onOpenVisibilityModal?: () => void;
  onOpenDeleteModal: () => void;
  onPrint?: () => void;
  isProcessing?: boolean;
  showTagAndVisibility?: boolean;
}

export default function BulkActionBar({
  selectedCount,
  totalFilteredCount,
  isAllSelected,
  onToggleSelectAll,
  onClearSelection,
  onOpenTagModal,
  onOpenVisibilityModal,
  onOpenDeleteModal,
  onPrint,
  isProcessing = false,
  showTagAndVisibility = true
}: BulkActionBarProps) {
  if (selectedCount === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 32, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 32, scale: 0.96 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-3xl bg-zinc-900/95 dark:bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 rounded-2xl shadow-2xl p-2.5 sm:p-3 text-white"
        role="region"
        aria-label="Bulk actions toolbar"
      >
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5">
          {/* Left section: Counter and Select/Deselect All */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleSelectAll}
              disabled={isProcessing}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700/80 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer border border-zinc-700/50 disabled:opacity-50"
              title={isAllSelected ? 'Deselect all visible items' : 'Select all visible items'}
            >
              {isAllSelected ? (
                <CheckSquare size={15} className="text-[#3895CF]" />
              ) : (
                <Square size={15} className="text-zinc-400" />
              )}
              <span className="hidden xs:inline">
                {isAllSelected ? 'Deselect All' : 'Select All'}
              </span>
            </button>

            <div className="flex items-center gap-1.5 pl-1">
              <span className="font-mono tabular-nums font-extrabold text-xs sm:text-sm px-2 py-0.5 rounded-lg bg-[#3895CF]/20 text-[#3895CF] border border-[#3895CF]/40">
                {selectedCount}
              </span>
              <span className="text-xs text-zinc-300 font-medium whitespace-nowrap">
                of <span className="font-mono tabular-nums">{totalFilteredCount}</span> selected
              </span>
            </div>
          </div>

          {/* Right section: Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto py-0.5 scrollbar-none shrink-0 ml-auto">
            {showTagAndVisibility && onOpenTagModal && (
              <button
                type="button"
                onClick={onOpenTagModal}
                disabled={isProcessing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600/90 hover:bg-blue-600 active:bg-blue-700 text-white text-xs font-bold transition-all cursor-pointer shadow-xs disabled:opacity-50 active:scale-95"
                title="Add or update tags on selected items"
              >
                <Tag size={13} className="shrink-0" />
                <span>Tag</span>
              </button>
            )}

            {showTagAndVisibility && onOpenVisibilityModal && (
              <button
                type="button"
                onClick={onOpenVisibilityModal}
                disabled={isProcessing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-650 text-zinc-100 text-xs font-bold transition-all cursor-pointer border border-zinc-700/60 shadow-xs disabled:opacity-50 active:scale-95"
                title="Change public or private visibility"
              >
                <Eye size={13} className="shrink-0 text-zinc-300" />
                <span>Visibility</span>
              </button>
            )}

            {/* Print Summary Button */}
            {onPrint && (
              <button
                type="button"
                onClick={onPrint}
                disabled={isProcessing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-650 text-zinc-100 text-xs font-bold transition-all cursor-pointer border border-zinc-700/60 shadow-xs disabled:opacity-50 active:scale-95"
                title="Generate printable summary of selected items in a print-optimized grid layout"
              >
                <Printer size={13} className="shrink-0 text-zinc-300" />
                <span>Print</span>
              </button>
            )}


            {/* Delete Button */}
            <button
              type="button"
              onClick={onOpenDeleteModal}
              disabled={isProcessing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600/90 hover:bg-rose-600 active:bg-rose-700 text-white text-xs font-bold transition-all cursor-pointer shadow-xs disabled:opacity-50 active:scale-95"
              title="Move selected items to Trash (100 days retention)"
            >
              <Trash2 size={13} className="shrink-0" />
              <span>Delete</span>
            </button>

            <div className="w-px h-5 bg-zinc-800 mx-0.5" />

            {/* Close/Deselect button */}
            <button
              type="button"
              onClick={onClearSelection}
              disabled={isProcessing}
              className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
              title="Cancel selection"
              aria-label="Cancel selection"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
