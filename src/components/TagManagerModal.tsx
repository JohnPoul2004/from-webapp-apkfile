import React from 'react';
import TagsManagementSection from './TagsManagementSection';

interface TagManagerModalProps {
  currentUser: any;
  isOpen: boolean;
  onClose: () => void;
  onSelectTagToFilter?: (tagName: string) => void;
  onTagsUpdated?: () => void;
  initialSelectedTag?: string | null;
}

export const TagManagerModal: React.FC<TagManagerModalProps> = ({
  currentUser,
  isOpen,
  onClose,
  onSelectTagToFilter,
  onTagsUpdated,
  initialSelectedTag = null
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tags Management"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl sm:rounded-3xl w-full max-w-3xl max-h-[88vh] shadow-2xl flex flex-col overflow-hidden my-auto"
      >
        <TagsManagementSection
          currentUser={currentUser}
          variant="modal"
          initialSelectedTag={initialSelectedTag}
          onClose={onClose}
          onSelectTagToFilter={onSelectTagToFilter}
          onTagsUpdated={onTagsUpdated}
        />
      </div>
    </div>
  );
};

export default TagManagerModal;
