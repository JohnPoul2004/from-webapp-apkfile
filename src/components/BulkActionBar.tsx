import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckSquare, Square, Pencil, Tag, Eye, Trash2, X, Printer } from 'lucide-react';

export interface BulkActionBarProps {
  selectedCount: number;
  totalFilteredCount: number;
  isAllSelected: boolean;
  onToggleSelectAll: () => void;
  onClearSelection: () => void;
  onEditSelected?: () => void;
  onOpenMoveModal?: () => void;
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
  onEditSelected,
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
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.97 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="fixed bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1rem)] sm:w-[94%] max-w-4xl bg-[#111827]/95 border border-[#374151] backdrop-blur-xl rounded-2xl shadow-2xl p-2.5 sm:p-3.5 text-[#F9FAFB]"
        role="region"
        aria-label="Bulk actions toolbar"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          {/* Top / Left section: Select All + Selected Counter + Mobile/Tablet Close */}
          <div className="flex items-center justify-between lg:justify-start gap-2 sm:gap-3 min-w-0 w-full lg:w-auto">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onToggleSelectAll}
                disabled={isProcessing}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[38px] sm:min-h-[36px] rounded-xl bg-[#1F2937] hover:bg-[#273449] text-xs font-semibold text-[#F9FAFB] transition-colors cursor-pointer border border-[#374151] disabled:opacity-50 whitespace-nowrap shrink-0"
                title={isAllSelected ? 'Deselect all visible items' : 'Select all visible items'}
              >
                {isAllSelected ? (
                  <CheckSquare size={15} className="text-[#60A5FA] shrink-0" />
                ) : (
                  <Square size={15} className="text-[#9CA3AF] shrink-0" />
                )}
                <span>{isAllSelected ? 'Deselect All' : 'Select All'}</span>
              </button>

              <div className="flex items-center gap-1.5 min-w-0">
                <span className="tabular-nums font-bold text-xs sm:text-sm px-2 py-0.5 rounded-lg bg-[#2563EB]/25 text-[#60A5FA] border border-[#3B82F6]/40 shrink-0">
                  {selectedCount}
                </span>
                <span className="text-xs text-[#D1D5DB] font-medium whitespace-nowrap truncate">
                  of <span className="tabular-nums">{totalFilteredCount}</span> selected
                </span>
              </div>
            </div>

            {/* Mobile & Tablet Cancel Button */}
            <button
              type="button"
              onClick={onClearSelection}
              disabled={isProcessing}
              className="lg:hidden w-9 h-9 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-[#9CA3AF] hover:text-white hover:bg-[#1F2937] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              title="Cancel selection"
              aria-label="Cancel selection"
            >
              <X size={16} />
            </button>
          </div>

          {/* Bottom / Right section: Responsive Action Buttons */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-nowrap items-center gap-1.5 sm:gap-2 w-full lg:w-auto lg:ml-auto">
            {showTagAndVisibility && onEditSelected && (
              <button
                type="button"
                onClick={onEditSelected}
                disabled={isProcessing}
                className="flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[40px] sm:min-h-[36px] rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs disabled:opacity-50 whitespace-nowrap"
                title={selectedCount === 1 ? 'Edit selected item' : 'Edit selected items'}
              >
                <Pencil size={13} className="shrink-0" />
                <span>Edit Selected</span>
              </button>
            )}

            {showTagAndVisibility && onOpenTagModal && (
              <button
                type="button"
                onClick={onOpenTagModal}
                disabled={isProcessing}
                className="flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[40px] sm:min-h-[36px] rounded-xl bg-[#1F2937] hover:bg-[#273449] text-[#F9FAFB] text-xs font-semibold transition-colors cursor-pointer border border-[#374151] disabled:opacity-50 whitespace-nowrap"
                title="Add or update tags on selected items"
              >
                <Tag size={13} className="shrink-0 text-[#9CA3AF]" />
                <span>Tags</span>
              </button>
            )}

            {showTagAndVisibility && onOpenVisibilityModal && (
              <button
                type="button"
                onClick={onOpenVisibilityModal}
                disabled={isProcessing}
                className="flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[40px] sm:min-h-[36px] rounded-xl bg-[#1F2937] hover:bg-[#273449] text-[#F9FAFB] text-xs font-semibold transition-colors cursor-pointer border border-[#374151] disabled:opacity-50 whitespace-nowrap"
                title="Change public or private visibility"
              >
                <Eye size={13} className="shrink-0 text-[#9CA3AF]" />
                <span>Visibility</span>
              </button>
            )}

            {onPrint && (
              <button
                type="button"
                onClick={onPrint}
                disabled={isProcessing}
                className="flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[40px] sm:min-h-[36px] rounded-xl bg-[#1F2937] hover:bg-[#273449] text-[#F9FAFB] text-xs font-semibold transition-colors cursor-pointer border border-[#374151] disabled:opacity-50 whitespace-nowrap"
                title="Generate printable summary of selected items"
              >
                <Printer size={13} className="shrink-0 text-[#9CA3AF]" />
                <span>Print</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenDeleteModal}
              disabled={isProcessing}
              className={`flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[40px] sm:min-h-[36px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs disabled:opacity-50 whitespace-nowrap ${
                showTagAndVisibility ? 'col-span-2 sm:col-span-1' : 'col-span-1'
              }`}
              title="Move selected items to Trash (100 days retention)"
            >
              <Trash2 size={13} className="shrink-0" />
              <span>Delete</span>
            </button>

            <div className="hidden lg:block w-px h-5 bg-[#374151] mx-0.5 shrink-0" />

            <button
              type="button"
              onClick={onClearSelection}
              disabled={isProcessing}
              className="hidden lg:inline-flex p-1.5 min-w-[36px] min-h-[36px] items-center justify-center rounded-xl text-[#9CA3AF] hover:text-white hover:bg-[#1F2937] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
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
