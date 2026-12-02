import React from 'react';
import { SubTab } from '../types';

export interface ItemCardSkeletonProps {
  activeSubTab?: SubTab;
  activeTab?: SubTab;
  className?: string;
  delayIndex?: number;
  viewMode?: 'card' | 'grid' | 'list';
}

/**
 * ItemCardSkeleton
 * Light & dark mode loading skeleton matching the modern 16:9 Card, Grid, and List layouts.
 */
export function ItemCardSkeleton({
  activeSubTab,
  activeTab,
  className = '',
  delayIndex = 0,
  viewMode = 'card'
}: ItemCardSkeletonProps) {
  const currentTab = activeSubTab || activeTab || 'Videos';
  const isVideo = currentTab === 'Videos' || currentTab === 'Shorts';
  const animationDelay = `${(delayIndex % 4) * 0.15}s`;

  if (viewMode === 'list') {
    return (
      <div
        style={{ animationDelay }}
        className={`relative bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] rounded-2xl p-2.5 sm:p-3.5 shadow-sm flex flex-row items-center justify-between gap-2.5 sm:gap-4 overflow-hidden select-none ${className}`}
        aria-hidden="true"
      >
        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-[#111827]/[0.04] dark:via-white/[0.04] to-transparent pointer-events-none z-10" />

        {/* Left 16:9 Thumbnail */}
        <div className="relative w-28 sm:w-44 md:w-52 aspect-video bg-[#E5E7EB] dark:bg-[#111827] rounded-xl overflow-hidden shrink-0">
          {isVideo && (
            <div className="w-full h-full flex items-center justify-center">
              <div className="w-8 h-8 rounded-full bg-[#D1D5DB] dark:bg-[#374151] animate-skeleton-pulse" />
            </div>
          )}
        </div>

        {/* Center Info */}
        <div className="flex-1 space-y-2 min-w-0">
          <div className="w-16 h-4 rounded-md bg-[#E5E7EB] dark:bg-[#374151] animate-skeleton-pulse" />
          <div className="w-4/5 h-4 rounded bg-[#E5E7EB] dark:bg-[#374151] animate-skeleton-pulse" />
          <div className="w-36 h-3 rounded bg-[#F3F4F6] dark:bg-[#111827] animate-skeleton-pulse" />
        </div>

        {/* Right Stats & More Options Placeholder */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="hidden sm:block w-10 h-3.5 rounded bg-[#F3F4F6] dark:bg-[#111827] animate-skeleton-pulse" />
          <div className="hidden sm:block w-8 h-3.5 rounded bg-[#F3F4F6] dark:bg-[#111827] animate-skeleton-pulse" />
          <div className="w-8 h-8 rounded-lg bg-[#F3F4F6] dark:bg-[#111827] animate-skeleton-pulse" />
        </div>
      </div>
    );
  }

  if (viewMode === 'grid') {
    return (
      <div
        style={{ animationDelay }}
        className={`relative bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between select-none ${className}`}
        aria-hidden="true"
      >
        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-[#111827]/[0.04] dark:via-white/[0.04] to-transparent pointer-events-none z-10" />

        <div className="relative aspect-video w-full bg-[#E5E7EB] dark:bg-[#111827] overflow-hidden shrink-0">
          <div className="absolute top-2.5 right-2.5 z-10">
            <div className="w-8 h-8 rounded-full bg-[#D1D5DB] dark:bg-[#374151] animate-skeleton-pulse" />
          </div>
          {isVideo && (
            <div className="w-full h-full flex items-center justify-center">
              <div className="w-10 h-10 rounded-full bg-[#D1D5DB] dark:bg-[#374151] animate-skeleton-pulse" />
            </div>
          )}
        </div>

        <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
          <div className="space-y-1.5">
            <div className="w-14 h-4 rounded-md bg-[#E5E7EB] dark:bg-[#374151] animate-skeleton-pulse" />
            <div className="w-full h-3.5 rounded bg-[#E5E7EB] dark:bg-[#374151] animate-skeleton-pulse" />
            <div className="w-3/4 h-3.5 rounded bg-[#E5E7EB] dark:bg-[#374151] animate-skeleton-pulse" />
            <div className="w-28 h-3 rounded bg-[#F3F4F6] dark:bg-[#111827] animate-skeleton-pulse mt-1" />
          </div>
          <div className="pt-2 border-t border-[#E5E7EB]/80 dark:border-[#374151]/80 flex items-center gap-3">
            <div className="w-10 h-3 rounded bg-[#F3F4F6] dark:bg-[#111827] animate-skeleton-pulse" />
            <div className="w-10 h-3 rounded bg-[#F3F4F6] dark:bg-[#111827] animate-skeleton-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ animationDelay }}
      className={`relative bg-white dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#374151] rounded-2xl overflow-hidden shadow-sm flex flex-col select-none ${className}`}
      aria-hidden="true"
    >
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-[#111827]/[0.04] dark:via-white/[0.04] to-transparent pointer-events-none z-10" />

      {/* 16:9 Thumbnail Skeleton */}
      <div className="relative aspect-video w-full bg-[#E5E7EB] dark:bg-[#111827] overflow-hidden shrink-0 rounded-t-2xl">
        {/* Upper-right More Options button placeholder */}
        <div className="absolute top-2.5 right-2.5 z-10">
          <div className="w-8 h-8 rounded-full bg-[#D1D5DB] dark:bg-[#374151] animate-skeleton-pulse" />
        </div>

        {/* Center play button placeholder for videos */}
        {isVideo && (
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-11 h-11 rounded-full bg-[#D1D5DB] dark:bg-[#374151] animate-skeleton-pulse" />
          </div>
        )}

        {/* Bottom-right duration badge placeholder for videos */}
        {isVideo && (
          <div className="absolute bottom-2.5 right-2.5 z-10">
            <div className="w-11 h-5 rounded-md bg-[#D1D5DB] dark:bg-[#374151] animate-skeleton-pulse" />
          </div>
        )}
      </div>

      {/* Card Body Skeleton */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-2.5">
          {/* Content Type Badge Placeholder */}
          <div className="w-16 h-4 rounded-md bg-[#E5E7EB] dark:bg-[#374151] animate-skeleton-pulse" />

          {/* 2-line Title */}
          <div className="space-y-1.5">
            <div className="h-4 bg-[#E5E7EB] dark:bg-[#374151] rounded w-11/12 animate-skeleton-pulse" />
            <div className="h-4 bg-[#E5E7EB] dark:bg-[#374151] rounded w-2/3 animate-skeleton-pulse" />
          </div>

          {/* Date & Time Row */}
          <div className="flex items-center gap-1.5 pt-0.5">
            <div className="w-3.5 h-3.5 rounded bg-[#E5E7EB] dark:bg-[#374151] animate-skeleton-pulse shrink-0" />
            <div className="w-36 h-3 rounded bg-[#F3F4F6] dark:bg-[#111827] animate-skeleton-pulse" />
          </div>

          {/* Optional Poll / Quiz Preview Placeholder */}
          {(currentTab === 'Polls' || currentTab === 'Quizzes') && (
            <div className="space-y-1.5 pt-1">
              <div className="h-1.5 bg-[#E5E7EB] dark:bg-[#111827] rounded-full w-full animate-skeleton-pulse" />
              <div className="h-1.5 bg-[#E5E7EB] dark:bg-[#111827] rounded-full w-3/4 animate-skeleton-pulse" />
            </div>
          )}

          {/* Tags Row */}
          <div className="flex flex-wrap gap-1 pt-0.5">
            <div className="w-14 h-5 rounded-md bg-[#F3F4F6] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] animate-skeleton-pulse" />
            <div className="w-16 h-5 rounded-md bg-[#F3F4F6] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] animate-skeleton-pulse" />
          </div>
        </div>

        {/* Footer Metadata */}
        <div className="pt-2.5 border-t border-[#E5E7EB]/80 dark:border-[#374151]/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-3.5 rounded bg-[#F3F4F6] dark:bg-[#111827] animate-skeleton-pulse" />
            <div className="w-9 h-3.5 rounded bg-[#F3F4F6] dark:bg-[#111827] animate-skeleton-pulse" />
            <div className="hidden sm:block w-14 h-3 rounded bg-[#F3F4F6] dark:bg-[#111827] animate-skeleton-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}

export interface ItemCardSkeletonGridProps {
  activeSubTab?: SubTab;
  activeSection?: string;
  count?: number;
  viewMode?: 'card' | 'grid' | 'list';
}

/**
 * ItemCardSkeletonGrid
 * Renders a responsive grid of loading skeletons matching Desktop (3-4), Tablet (2-3), and Mobile (1-2) layouts.
 */
export function ItemCardSkeletonGrid({
  activeSubTab,
  count,
  viewMode = 'card'
}: ItemCardSkeletonGridProps) {
  const skeletonCount = count || (viewMode === 'grid' ? 8 : viewMode === 'list' ? 5 : 8);

  const containerClass =
    viewMode === 'list'
      ? 'flex flex-col gap-2.5 sm:gap-3'
      : viewMode === 'grid'
      ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4 items-stretch'
      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 items-stretch';

  return (
    <div className={containerClass} aria-label="Loading content items">
      {Array.from({ length: skeletonCount }).map((_, index) => (
        <ItemCardSkeleton
          key={`item-skeleton-${index}`}
          activeSubTab={activeSubTab}
          delayIndex={index}
          viewMode={viewMode}
        />
      ))}
    </div>
  );
}

export default ItemCardSkeleton;
