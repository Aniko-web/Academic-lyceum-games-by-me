import React, { useState, useMemo } from 'react';
import { PortalHeader } from './PortalHeader';
import { PortalHero } from './PortalHero';
import { CategoryPills } from './CategoryPills';
import { GameCard } from './GameCard';
import { GameDetailsModal } from './GameDetailsModal';
import { LyceumValuesSection } from './LyceumValuesSection';
import { PortalFooter } from './PortalFooter';
import { PORTAL_GAMES } from '../../data/portalGames';
import { GameCategory, GameItem } from '../../types/portal';

interface LyceumPortalViewProps {
  onStartGame: (gameId: string) => void;
}

export const LyceumPortalView: React.FC<LyceumPortalViewProps> = ({ onStartGame }) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<GameCategory>('all');
  const [selectedGameForModal, setSelectedGameForModal] = useState<GameItem | null>(null);

  // Filter games based on search and category
  const filteredGames = useMemo(() => {
    return PORTAL_GAMES.filter((game) => {
      const matchesCategory =
        selectedCategory === 'all' || game.category === selectedCategory;

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        game.title.toLowerCase().includes(q) ||
        game.subtitle.toLowerCase().includes(q) ||
        game.description.toLowerCase().includes(q) ||
        game.categoryName.toLowerCase().includes(q) ||
        game.tags.some((t) => t.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  // Counts per category
  const gameCounts = useMemo(() => {
    const counts: Record<GameCategory, number> = {
      all: PORTAL_GAMES.length,
      values: 0,
      cyber: 0,
      logic: 0,
      literature: 0,
      history: 0,
      stem: 0,
    };
    PORTAL_GAMES.forEach((g) => {
      if (counts[g.category] !== undefined) {
        counts[g.category]++;
      }
    });
    return counts;
  }, []);

  return (
    <div className="min-h-screen bg-[#FBFBFA] text-slate-900 font-body flex flex-col antialiased selection:bg-slate-900 selection:text-white">
      {/* Minimal Header */}
      <PortalHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onStartMahalla={() => onStartGame('mahalla')}
        onStartCyber={() => onStartGame('cyber')}
        onStartKosmik={() => onStartGame('kosmik')}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6">
        {/* Simple & Clear Hero */}
        <PortalHero
          onStartGame={onStartGame}
          onStartMahalla={() => onStartGame('mahalla')}
        />

        {/* Catalog Section */}
        <section className="py-6 sm:py-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                O‘yinlar ro‘yxati
              </h2>
              <p className="text-xs text-slate-500">
                O‘zingiz qiziqqan yo‘nalishni tanlab, o‘yin haqida bilib oling yoki boshlang.
              </p>
            </div>

            <CategoryPills
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              gameCounts={gameCounts}
            />
          </div>

          {/* Games Grid */}
          {filteredGames.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {filteredGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  onPlay={onStartGame}
                  onViewDetails={setSelectedGameForModal}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 px-4 bg-white rounded-2xl border border-slate-200">
              <h3 className="text-sm font-semibold text-slate-800">
                Mos keluvchi o‘yin topilmadi
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                “{searchQuery}” so‘rovi bo‘yicha natija yo‘q.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="mt-3 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors"
              >
                Filtrni tozalash
              </button>
            </div>
          )}
        </section>

        {/* Simple & Intuitive Guide: How it works & Purpose */}
        <LyceumValuesSection />
      </main>

      {/* Details Modal */}
      <GameDetailsModal
        game={selectedGameForModal}
        onClose={() => setSelectedGameForModal(null)}
        onPlay={onStartGame}
      />

      {/* Minimal Footer */}
      <PortalFooter />
    </div>
  );
};
