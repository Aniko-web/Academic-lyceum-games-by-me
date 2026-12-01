import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Play, Clock, BarChart2, CheckCircle2 } from 'lucide-react';
import { GameItem } from '../../types/portal';

interface GameDetailsModalProps {
  game: GameItem | null;
  onClose: () => void;
  onPlay: (gameId: string) => void;
}

export const GameDetailsModal: React.FC<GameDetailsModalProps> = ({ game, onClose, onPlay }) => {
  if (!game) return null;

  const isActive = game.status === 'active';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98, y: 10 }}
          className="relative w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-10 my-8"
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-100 flex items-start justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                {game.categoryName}
              </span>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight mt-0.5">
                {game.title}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {game.subtitle}
              </p>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="p-6 space-y-5 text-xs text-slate-700 max-h-[60vh] overflow-y-auto">
            {/* Meta */}
            <div className="flex items-center gap-4 text-slate-500 text-[11px]">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Davomiyligi: {game.duration}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <BarChart2 className="w-3.5 h-3.5 text-slate-400" />
                Darajasi: {game.difficulty}
              </span>
            </div>

            {/* Description */}
            <div>
              <h4 className="text-[11px] font-semibold text-slate-900 uppercase tracking-wider mb-1.5">
                O‘yin haqida
              </h4>
              <p className="text-slate-600 leading-relaxed text-xs">
                {game.description}
              </p>
            </div>

            {/* Learning Outcomes */}
            <div>
              <h4 className="text-[11px] font-semibold text-slate-900 uppercase tracking-wider mb-2">
                Asosiy ko‘nikmalar
              </h4>
              <div className="space-y-2">
                {game.learningOutcomes.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-slate-600">
                    <CheckCircle2 className="w-3.5 h-3.5 text-slate-900 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer CTAs */}
          <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              Yopish
            </button>

            {isActive ? (
              <button
                onClick={() => {
                  onClose();
                  onPlay(game.id);
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>O‘yinni boshlash</span>
              </button>
            ) : (
              <button
                disabled
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-400 text-xs font-medium cursor-not-allowed"
              >
                Tez kunda
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
