import React from 'react';
import { Search, GraduationCap, X, Shield, Rocket } from 'lucide-react';

interface PortalHeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onStartMahalla: () => void;
  onStartCyber?: () => void;
  onStartKosmik?: () => void;
}

export const PortalHeader: React.FC<PortalHeaderProps> = ({
  searchQuery,
  onSearchChange,
  onStartMahalla,
  onStartCyber,
  onStartKosmik,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200/80 transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-3 cursor-pointer select-none" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm shadow-sm">
              <GraduationCap className="w-5 h-5 text-slate-100" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-slate-900 tracking-tight leading-tight">
                Akademik Litsey
              </span>
              <span className="text-[11px] font-medium text-slate-500 tracking-normal">
                O‘quv o‘yinlari portali
              </span>
            </div>
          </div>

          {/* Search bar */}
          <div className="flex-1 max-w-sm hidden sm:block">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="O‘yin nomini qidirish..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full pl-9 pr-8 py-1.5 text-xs bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Action button */}
          <div className="flex items-center gap-2">
            {onStartKosmik && (
              <button
                onClick={onStartKosmik}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-xs flex items-center gap-1.5"
              >
                <Rocket className="w-3.5 h-3.5 text-sky-400" />
                <span>Kosmik Missiya</span>
              </button>
            )}
            {onStartCyber && (
              <button
                onClick={onStartCyber}
                className="hidden md:flex px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors border border-slate-200 items-center gap-1.5"
              >
                <Shield className="w-3.5 h-3.5 text-amber-500" />
                <span>Kiber-Qalqon</span>
              </button>
            )}
            <button
              onClick={onStartMahalla}
              className="hidden lg:flex px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors border border-slate-200 items-center gap-1.5"
            >
              <span>Mahalla</span>
            </button>
          </div>

        </div>

        {/* Mobile Search Input */}
        <div className="sm:hidden pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Qidirish..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-9 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
        </div>

      </div>
    </header>
  );
};
