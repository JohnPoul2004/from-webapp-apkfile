import React, { useState } from 'react';
import { ShortsView } from './ShortsView';
import { ProductsView } from './ProductsView';
import { Film, Package } from 'lucide-react';

export const ShortsProductsSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'shorts' | 'products'>('shorts');

  return (
    <div className="p-3 sm:p-5 lg:p-6 space-y-4">
      {/* Responsive Segmented Tabs Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-zinc-200/80 dark:border-zinc-800">
        <div
          role="tablist"
          aria-label="Shorts and Products"
          className="flex items-center gap-1 p-1 bg-zinc-200/70 dark:bg-zinc-800 rounded-xl sm:rounded-2xl w-full sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'shorts'}
            onClick={() => setActiveTab('shorts')}
            className={`flex-1 sm:flex-initial py-2 px-4 sm:px-5 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer min-h-[40px] flex items-center justify-center gap-1.5 touch-manipulation select-none ${
              activeTab === 'shorts'
                ? 'bg-white dark:bg-zinc-700 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
            }`}
          >
            <Film size={15} />
            <span>Shorts</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'products'}
            onClick={() => setActiveTab('products')}
            className={`flex-1 sm:flex-initial py-2 px-4 sm:px-5 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer min-h-[40px] flex items-center justify-center gap-1.5 touch-manipulation select-none ${
              activeTab === 'products'
                ? 'bg-white dark:bg-zinc-700 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
            }`}
          >
            <Package size={15} />
            <span>Products</span>
          </button>
        </div>
      </div>

      <div>
        {activeTab === 'shorts' ? <ShortsView /> : <ProductsView />}
      </div>
    </div>
  );
};
