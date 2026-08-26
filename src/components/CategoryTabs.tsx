import React, { useRef } from 'react';
import { CategoryId } from '../types';
import { CATEGORIES } from '../data/categories';
import { sounds } from '../utils/audio';

interface CategoryTabsProps {
  activeCategory: CategoryId;
  onSelectCategory: (categoryId: CategoryId) => void;
  countsByCategory?: Record<string, number>;
}

export const CategoryTabs: React.FC<CategoryTabsProps> = ({
  activeCategory,
  onSelectCategory,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleCategoryClick = (categoryId: CategoryId, e: React.MouseEvent<HTMLButtonElement>) => {
    sounds.playDing();
    onSelectCategory(categoryId);
    // Smoothly scroll the selected tab into view
    e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  return (
    <div className="relative w-full">
      {/* Scrollable Container with smooth snapping and touch swipe optimization */}
      <div 
        ref={scrollContainerRef}
        className="w-full overflow-x-auto scroll-smooth snap-x snap-mandatory touch-pan-x no-scrollbar py-2 -mx-2 px-2 sm:mx-0 sm:px-0"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-max pb-1">
          {CATEGORIES.map((category) => {
            const isActive = activeCategory === category.id;

            return (
              <button
                key={category.id}
                id={`cat-tab-${category.id}`}
                onClick={(e) => handleCategoryClick(category.id, e)}
                className={`snap-start shrink-0 relative flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all duration-150 select-none whitespace-nowrap cursor-pointer active:scale-95 ${
                  isActive
                    ? 'border-2 border-emerald-500 bg-emerald-950/50 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.3)] ring-1 ring-emerald-400/40'
                    : 'border border-white/10 bg-[#121929]/80 text-slate-300 hover:border-white/25 hover:bg-[#182238] hover:text-white'
                }`}
              >
                <span>{category.label}</span>
                {isActive && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(16,185,129,1)]" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
