import React from 'react';
import { motion } from 'framer-motion';
import { Building2, Brain, Compass, BookOpen, Atom, ArrowRight, Clock, BarChart2, Shield, Rocket } from 'lucide-react';
import { GameItem } from '../../types/portal';

interface GameCardProps {
  game: GameItem;
  onPlay: (gameId: string) => void;
  onViewDetails: (game: GameItem) => void;
}

export const GameCard: React.FC<GameCardProps> = ({ game, onPlay, onViewDetails }) => {
  const isActive = game.status === 'active';

  // Render clean icon based on type
  const renderIcon = () => {
    switch (game.iconType) {
      case 'building':
        return <Building2 className="w-5 h-5 text-slate-800" />;
      case 'brain':
        return <Brain className="w-5 h-5 text-slate-800" />;
      case 'compass':
        return <Compass className="w-5 h-5 text-slate-800" />;
      case 'book':
        return <BookOpen className="w-5 h-5 text-slate-800" />;
      case 'atom':
        return <Atom className="w-5 h-5 text-slate-800" />;
      case 'shield':
        return <Shield className="w-5 h-5 text-slate-800" />;
      case 'rocket':
        return <Rocket className="w-5 h-5 text-slate-800" />;
      default:
        return <Compass className="w-5 h-5 text-slate-800" />;
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className="group relative flex flex-col justify-between bg-white border border-slate-200/90 rounded-2xl p-5 hover:border-slate-300 hover:shadow-sm transition-all duration-200"
    >
      <div>
        {/* Top Header: Icon & Status */}
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center transition-colors group-hover:bg-slate-100">
            {renderIcon()}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-slate-500">
              {game.categoryName}
            </span>
            {isActive ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Faol
              </span>
            ) : (
              <span className="inline-flex items-center text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200/60">
                Kutilmoqda
              </span>
            )}
          </div>
        </div>

        {/* Title & Subtitle */}
        <h3 className="text-base font-semibold text-slate-900 tracking-tight leading-snug group-hover:text-slate-800">
          {game.title}
        </h3>
        <p className="text-xs font-normal text-slate-500 mt-0.5">
          {game.subtitle}
        </p>

        {/* Description */}
        <p className="text-xs text-slate-600 mt-2.5 leading-relaxed line-clamp-2">
          {game.description}
        </p>

        {/* Meta details */}
        <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-4 pt-3 border-t border-slate-100">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {game.duration}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <BarChart2 className="w-3.5 h-3.5 text-slate-400" />
            {game.difficulty}
          </span>
        </div>
      </div>

      {/* Action Button */}
      <div className="mt-4 pt-2">
        {isActive ? (
          <button
            onClick={() => onPlay(game.id)}
            className="w-full py-2 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
          >
            <span>O‘yinni boshlash</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
          </button>
        ) : (
          <button
            onClick={() => onViewDetails(game)}
            className="w-full py-2 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
          >
            <span>Batafsil ma’lumot</span>
          </button>
        )}
      </div>
    </motion.div>
  );
};
