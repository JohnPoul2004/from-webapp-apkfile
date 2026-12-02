import React, { useState, useEffect, useMemo } from 'react';
import {
  Tag,
  Sparkles,
  Loader2,
  ArrowUpRight,
  X,
  Check,
  PauseCircle
} from 'lucide-react';
import { getTagStyle, cleanTagName } from '../utils/tagHelper';
import {
  fetchTagStatusMap,
  fetchRelatedItemsForTag,
  TagContentRef
} from '../utils/tagService';

interface ContentTagsSectionProps {
  tags?: string[] | null;
  currentItemId?: string;
  userId?: string;
  selectedTag?: string | null;
  fallbackItems?: any[];
  onSelectTag?: (tag: string) => void;
  onSelectRelatedItem?: (related: TagContentRef) => void;
  onNavigateToTagsPage?: (tag?: string) => void;
  className?: string;
}

export const ContentTagsSection: React.FC<ContentTagsSectionProps> = ({
  tags,
  currentItemId,
  userId,
  selectedTag: controlledSelectedTag,
  fallbackItems = [],
  onSelectTag,
  onSelectRelatedItem,
  onNavigateToTagsPage,
  className = ''
}) => {
  const [internalSelectedTag, setInternalSelectedTag] = useState<string | null>(null);
  const [tagStatusMap, setTagStatusMap] = useState<Record<string, boolean>>({});
  const [relatedItems, setRelatedItems] = useState<TagContentRef[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(false);

  const normalizedTags = useMemo(() => {
    if (!Array.isArray(tags)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    tags.forEach((raw) => {
      const cleaned = cleanTagName(String(raw || ''));
      const key = cleaned.toLowerCase();
      if (cleaned && !seen.has(key)) {
        seen.add(key);
        result.push(cleaned);
      }
    });
    return result;
  }, [tags]);

  const activeSelectedTag =
    controlledSelectedTag !== undefined ? controlledSelectedTag : internalSelectedTag;

  // Reset local selection when switching content items
  useEffect(() => {
    setInternalSelectedTag(null);
    setRelatedItems([]);
  }, [currentItemId]);

  // Sync active/inactive tag status from Firestore registry
  useEffect(() => {
    let mounted = true;
    const loadStatuses = async () => {
      const map = await fetchTagStatusMap(userId);
      if (mounted) {
        setTagStatusMap(map);
      }
    };
    loadStatuses();

    const handleRefresh = () => {
      loadStatuses();
    };
    window.addEventListener('dmm-tags-updated', handleRefresh);
    return () => {
      mounted = false;
      window.removeEventListener('dmm-tags-updated', handleRefresh);
    };
  }, [userId]);

  // Load related content when a tag is selected inside View Contents
  useEffect(() => {
    let mounted = true;
    if (!activeSelectedTag) {
      setRelatedItems([]);
      setLoadingRelated(false);
      return;
    }

    const loadRelated = async () => {
      setLoadingRelated(true);
      try {
        const items = await fetchRelatedItemsForTag(
          userId,
          activeSelectedTag,
          currentItemId,
          fallbackItems
        );
        if (mounted) {
          setRelatedItems(items.slice(0, 6));
        }
      } catch {
        if (mounted) {
          setRelatedItems([]);
        }
      } finally {
        if (mounted) {
          setLoadingRelated(false);
        }
      }
    };

    loadRelated();
    return () => {
      mounted = false;
    };
  }, [activeSelectedTag, userId, currentItemId, fallbackItems]);

  const handleTagClick = (tag: string) => {
    const isAlreadySelected =
      activeSelectedTag?.toLowerCase() === tag.toLowerCase();

    if (controlledSelectedTag === undefined) {
      setInternalSelectedTag(isAlreadySelected ? null : tag);
    } else if (onSelectTag) {
      onSelectTag(tag);
    }
  };

  return (
    <section
      aria-label="Tags"
      className={`font-['Montserrat',sans-serif] rounded-2xl border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC]/80 dark:bg-[#0F172A]/70 p-4 sm:p-5 space-y-3.5 transition-colors ${className}`}
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
            <Tag size={14} />
          </span>
          <h3 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
            Tags
          </h3>
          {normalizedTags.length > 0 && (
            <span className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              ({normalizedTags.length})
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {activeSelectedTag && (
            <button
              type="button"
              onClick={() => setInternalSelectedTag(null)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white cursor-pointer transition-colors"
            >
              <X size={12} />
              <span>Clear selection</span>
            </button>
          )}
        </div>
      </div>

      {/* Tags Chips List OR Friendly Empty State */}
      {normalizedTags.length === 0 ? (
        <div className="flex items-center gap-3 px-3.5 py-3 rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#334155] bg-white/70 dark:bg-[#0B1120]/50">
          <div className="w-8 h-8 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] text-[#94A3B8] dark:text-[#64748B] flex items-center justify-center shrink-0">
            <Tag size={14} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#334155] dark:text-[#E2E8F0]">
              No tags assigned yet
            </p>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              Assigned tags will appear here to help discover related content.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {normalizedTags.map((tag) => {
            const key = tag.toLowerCase();
            const isSelected = activeSelectedTag?.toLowerCase() === key;
            const isActive = tagStatusMap[key] !== false;
            const style = getTagStyle(tag);

            // Clear visual distinction between Selected, Active, and Inactive states
            let chipClasses = '';
            if (isSelected) {
              chipClasses =
                'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-[#2563EB] dark:border-[#60A5FA] shadow-sm ring-2 ring-[#2563EB]/25 dark:ring-[#60A5FA]/30';
            } else if (!isActive) {
              chipClasses =
                'bg-[#F1F5F9] dark:bg-[#1E293B]/50 text-[#64748B] dark:text-[#94A3B8] border-dashed border-[#CBD5E1] dark:border-[#334155] opacity-80 hover:opacity-100 hover:border-[#94A3B8] dark:hover:border-[#475569]';
            } else {
              chipClasses = `${style.bg} ${style.text} ${style.border} ${style.darkBg} ${style.darkText} ${style.darkBorder} hover:shadow-xs hover:-translate-y-0.5`;
            }

            return (
              <button
                key={tag}
                type="button"
                onClick={() => handleTagClick(tag)}
                aria-pressed={isSelected}
                title={
                  isSelected
                    ? `Selected: #${tag} (click to deselect)`
                    : !isActive
                    ? `Inactive tag: #${tag}`
                    : `Explore content tagged #${tag}`
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150 cursor-pointer active:scale-[0.98] max-w-full ${chipClasses}`}
              >
                {isSelected ? (
                  <Check size={12} className="shrink-0" />
                ) : !isActive ? (
                  <PauseCircle size={12} className="shrink-0 opacity-75" />
                ) : (
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-current opacity-70 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span className="truncate">#{tag}</span>
                {!isActive && !isSelected && (
                  <span className="text-[10px] font-medium opacity-75 shrink-0">
                    Inactive
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Tag Related Content Panel */}
      {activeSelectedTag && (
        <div className="pt-3 mt-1 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-2.5 animate-in fade-in duration-150">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              <Sparkles size={13} className="text-[#2563EB] dark:text-[#60A5FA]" />
              <span>Related to #{activeSelectedTag}</span>
            </div>

            <div className="flex items-center gap-3">
              {onSelectTag && (
                <button
                  type="button"
                  onClick={() => onSelectTag(activeSelectedTag)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  <span>Filter feed</span>
                  <ArrowUpRight size={12} />
                </button>
              )}
              {onNavigateToTagsPage && (
                <button
                  type="button"
                  onClick={() => onNavigateToTagsPage(activeSelectedTag)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] hover:text-[#2563EB] dark:hover:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  <span>Open Tags</span>
                  <ArrowUpRight size={12} />
                </button>
              )}
            </div>
          </div>

          {loadingRelated ? (
            <div className="py-3 flex items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <Loader2 size={14} className="animate-spin text-[#2563EB]" />
              <span>Finding related content...</span>
            </div>
          ) : relatedItems.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {relatedItems.map((rel) => (
                <button
                  key={`${rel.colName}-${rel.id}`}
                  type="button"
                  onClick={() => {
                    if (onSelectRelatedItem) {
                      onSelectRelatedItem(rel);
                    } else if (onSelectTag) {
                      onSelectTag(activeSelectedTag);
                    } else if (onNavigateToTagsPage) {
                      onNavigateToTagsPage(activeSelectedTag);
                    }
                  }}
                  className="group text-left p-2.5 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#2563EB]/50 dark:hover:border-[#60A5FA]/50 hover:shadow-xs transition-all flex items-center gap-2.5 cursor-pointer min-w-0"
                >
                  {rel.thumbnail ? (
                    <img
                      src={rel.thumbnail}
                      alt={rel.title}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-lg object-cover bg-[#E2E8F0] dark:bg-[#1E293B] shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                      <Tag size={15} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors">
                      {rel.title}
                    </p>
                    <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] truncate mt-0.5">
                      {rel.colLabel}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-1">
              No other items are currently assigned #{activeSelectedTag}.
            </p>
          )}
        </div>
      )}
    </section>
  );
};

export default ContentTagsSection;
