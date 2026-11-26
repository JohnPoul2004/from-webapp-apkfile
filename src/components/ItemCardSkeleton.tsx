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
 * Subtle loading skeleton animation designed to mimic the ItemCard layout,
 * proportions, and typography placeholders while Firestore data is being fetched.
 */
export function ItemCardSkeleton({
  activeSubTab,
  activeTab,
  className = '',
  delayIndex = 0,
  viewMode = 'card'
}: ItemCardSkeletonProps) {
  const currentTab = activeSubTab || activeTab || 'Videos';
  const isShorts = currentTab === 'Shorts';
  const isProducts = currentTab === 'Products';

  // Stagger animation timing slightly for visual depth across cards
  const animationDelay = `${(delayIndex % 4) * 0.15}s`;

  if (viewMode === 'list') {
    return (
      <div
        style={{ animationDelay }}
        className={`relative bg-zinc-900/90 dark:bg-zinc-900/95 border border-zinc-800/80 rounded-2xl p-2.5 sm:p-3.5 shadow-md flex flex-row items-center justify-between gap-2.5 sm:gap-4 select-none ${className}`}
        aria-hidden="true"
      >
        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/[0.05] dark:via-white/[0.04] to-transparent pointer-events-none z-10" />
        
        {/* Left Thumbnail */}
        <div className="relative w-24 xs:w-28 sm:w-44 md:w-52 aspect-video sm:aspect-[16/10] bg-zinc-800/60 rounded-lg sm:rounded-xl overflow-hidden shrink-0">
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-zinc-700/50 animate-skeleton-pulse" />
          </div>
        </div>

        {/* Center Info */}
        <div className="flex-1 space-y-1.5 sm:space-y-2 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="w-12 sm:w-16 h-3 sm:h-4 rounded-md bg-zinc-700/60 animate-skeleton-pulse" />
            <div className="w-14 sm:w-20 h-2.5 sm:h-3 rounded bg-zinc-800/60 animate-skeleton-pulse" />
          </div>
          <div className="w-4/5 h-3.5 sm:h-4.5 rounded bg-zinc-700/70 animate-skeleton-pulse" />
          <div className="w-3/5 h-2.5 sm:h-3 rounded bg-zinc-800/60 animate-skeleton-pulse hidden sm:block" />
          <div className="flex gap-1 pt-0.5">
            <div className="w-10 sm:w-12 h-3.5 sm:h-4 rounded bg-zinc-800 animate-skeleton-pulse" />
            <div className="w-12 sm:w-14 h-3.5 sm:h-4 rounded bg-zinc-800 animate-skeleton-pulse" />
          </div>
        </div>

        {/* Right Stats & Action */}
        <div className="flex flex-col sm:flex-row items-end sm:items-center justify-center gap-1.5 sm:gap-2.5 shrink-0">
          <div className="hidden xs:flex items-center gap-2">
            <div className="w-8 sm:w-10 h-3 sm:h-3.5 rounded bg-zinc-800/60 animate-skeleton-pulse" />
            <div className="w-8 sm:w-10 h-3 sm:h-3.5 rounded bg-zinc-800/60 animate-skeleton-pulse" />
          </div>
          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-zinc-800/60 animate-skeleton-pulse" />
        </div>
      </div>
    );
  }

  if (viewMode === 'grid') {
    return (
      <div
        style={{ animationDelay }}
        className={`relative bg-zinc-900/90 dark:bg-zinc-900/95 border border-zinc-800/80 rounded-2xl overflow-hidden shadow-md flex flex-col justify-between select-none ${className}`}
        aria-hidden="true"
      >
        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/[0.05] dark:via-white/[0.04] to-transparent pointer-events-none z-10" />

        {/* Media Thumbnail */}
        <div className="relative aspect-video w-full bg-zinc-800/60 overflow-hidden shrink-0">
          <div className="absolute top-2 left-2 z-10">
            <div className="w-12 h-4 rounded-full bg-zinc-700/60 animate-skeleton-pulse" />
          </div>
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-7 h-7 rounded-full bg-zinc-700/50 animate-skeleton-pulse" />
          </div>
        </div>

        {/* Compact Body */}
        <div className="p-2.5 sm:p-3 space-y-2 flex-1 flex flex-col justify-between">
          <div className="space-y-1.5">
            <div className="w-full h-3.5 sm:h-4 rounded bg-zinc-700/70 animate-skeleton-pulse" />
            <div className="w-3/4 h-3 rounded bg-zinc-800/60 animate-skeleton-pulse" />
          </div>
          <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between">
            <div className="w-12 h-3 rounded bg-zinc-800/60 animate-skeleton-pulse" />
            <div className="w-4 h-4 rounded bg-zinc-800/60 animate-skeleton-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ animationDelay }}
      className={`relative bg-zinc-900/90 dark:bg-zinc-900/95 border border-zinc-800/80 rounded-3xl overflow-hidden shadow-lg flex flex-col justify-between select-none ${
        isProducts ? 'sm:flex-row' : ''
      } ${className}`}
      aria-hidden="true"
    >
      {/* Subtle shimmer gradient sweep animation */}
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/[0.05] dark:via-white/[0.04] to-transparent pointer-events-none z-10" />

      {/* Media / Thumbnail Skeleton */}
      <div
        className={`relative w-full bg-zinc-800/60 overflow-hidden shrink-0 ${
          isShorts
            ? 'aspect-[9/16]'
            : isProducts
            ? 'aspect-video sm:w-64 sm:aspect-square'
            : 'aspect-video'
        }`}
      >
        {/* Top category badge placeholder */}
        <div className="absolute top-3 left-3 z-10">
          <div className="w-16 h-5 rounded-full bg-zinc-700/60 animate-skeleton-pulse" />
        </div>

        {/* Top-right duration or price pill placeholder */}
        <div className="absolute top-3 right-3 z-10">
          {isProducts ? (
            <div className="w-16 h-5 rounded-full bg-emerald-500/30 animate-skeleton-pulse" />
          ) : (
            <div className="w-12 h-5 rounded-full bg-zinc-800/70 border border-zinc-700/40 animate-skeleton-pulse" />
          )}
        </div>

        {/* Center play icon or image placeholder */}
        <div className="w-full h-full flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-zinc-800/80 border border-zinc-700/40 flex items-center justify-center animate-skeleton-pulse">
            <div className="w-4 h-4 rounded-full bg-zinc-600/50" />
          </div>
        </div>
      </div>

      {/* Card Content Body Skeleton */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2.5">
          {/* Title Placeholder */}
          <div className="space-y-1.5">
            <div className="h-4 sm:h-5 bg-zinc-700/70 rounded-lg w-11/12 animate-skeleton-pulse" />
            <div className="h-4 sm:h-5 bg-zinc-700/70 rounded-lg w-2/3 animate-skeleton-pulse" />
          </div>

          {/* Description Placeholder */}
          <div className="space-y-1 pt-1">
            <div className="h-3 bg-zinc-800/70 rounded w-full animate-skeleton-pulse" />
            <div className="h-3 bg-zinc-800/70 rounded w-4/5 animate-skeleton-pulse" />
          </div>

          {/* Interactive Poll / Quiz preview skeleton */}
          {(currentTab === 'Polls' || currentTab === 'Quizzes') && (
            <div className="space-y-2 pt-2">
              <div className="h-2 bg-zinc-800/60 rounded-full w-full animate-skeleton-pulse" />
              <div className="h-2 bg-zinc-800/60 rounded-full w-3/4 animate-skeleton-pulse" />
            </div>
          )}

          {/* Tags Pills Skeleton */}
          <div className="flex flex-wrap gap-1.5 pt-2">
            <div className="w-14 h-5 rounded-lg bg-zinc-800/80 border border-zinc-700/50 animate-skeleton-pulse" />
            <div className="w-18 h-5 rounded-lg bg-zinc-800/80 border border-zinc-700/50 animate-skeleton-pulse" />
            <div className="w-12 h-5 rounded-lg bg-zinc-800/80 border border-zinc-700/50 animate-skeleton-pulse" />
          </div>
        </div>

        {/* Card Footer Skeleton */}
        <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Views counter skeleton */}
            <div className="w-12 h-3.5 rounded bg-zinc-800/70 animate-skeleton-pulse" />
            {/* Likes counter skeleton */}
            <div className="w-10 h-3.5 rounded bg-zinc-800/70 animate-skeleton-pulse" />
            {/* Clock & Relative Date skeleton */}
            <div className="w-16 h-3.5 rounded bg-zinc-800/60 animate-skeleton-pulse" />
          </div>

          {/* Right action button placeholders */}
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-lg bg-zinc-800/60 animate-skeleton-pulse" />
            <div className="w-6 h-6 rounded-lg bg-zinc-800/60 animate-skeleton-pulse" />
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
 * Renders a responsive grid of subtle card skeletons matching the current tab's layout
 */
export function ItemCardSkeletonGrid({
  activeSubTab,
  count,
  viewMode = 'card'
}: ItemCardSkeletonGridProps) {
  const isShorts = activeSubTab === 'Shorts';
  const isProducts = activeSubTab === 'Products';
  const defaultCount = isShorts ? 10 : isProducts ? 4 : 6;
  const skeletonCount = count || defaultCount;

  const containerClass =
    viewMode === 'list'
      ? 'flex flex-col gap-2 sm:gap-2.5 md:gap-3'
      : viewMode === 'grid'
      ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2.5 sm:gap-3.5 md:gap-4'
      : isProducts
      ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4'
      : isShorts
      ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2.5 sm:gap-3.5 md:gap-4'
      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3.5 sm:gap-4 md:gap-5';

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
