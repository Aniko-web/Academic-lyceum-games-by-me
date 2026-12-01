import React from 'react';
import { CATEGORIES } from '../../data/portalGames';
import { GameCategory } from '../../types/portal';

interface CategoryPillsProps {
  selectedCategory: GameCategory;
  onSelectCategory: (cat: GameCategory) => void;
  gameCounts: Record<GameCategory, number>;
}

export const CategoryPills: React.FC<CategoryPillsProps> = ({
  selectedCategory,
  onSelectCategory,
  gameCounts,
}) => {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
      {CATEGORIES.map((cat) => {
        const isSelected = selectedCategory === cat.id;
        const count = gameCounts[cat.id as GameCategory] || 0;

        return (
          <button
            key={cat.id}
            onClick={() => onSelectCategory(cat.id as GameCategory)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-colors whitespace-nowrap ${
              isSelected
                ? 'bg-slate-900 text-white font-medium shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-normal'
            }`}
          >
            <span>{cat.name}</span>
            <span
              className={`text-[10px] px-1 rounded ${
                isSelected ? 'bg-slate-800 text-slate-300' : 'text-slate-400'
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
};
