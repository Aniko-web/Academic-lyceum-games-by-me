import React from 'react';
import { Shield, Building2, Rocket } from 'lucide-react';

interface PortalHeroProps {
  onStartGame: (gameId: string) => void;
  onStartMahalla?: () => void;
}

export const PortalHero: React.FC<PortalHeroProps> = ({ onStartGame, onStartMahalla }) => {
  const handleLaunchMahalla = () => {
    if (onStartMahalla) onStartMahalla();
    else onStartGame('mahalla');
  };

  return (
    <section className="pt-8 pb-6 sm:pt-10 sm:pb-8 border-b border-slate-100">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        
        {/* Left: Clear & Simple Explanation */}
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[11px] font-medium mb-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Litsey o‘quvchilari uchun ta’limiy platforma</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight font-heading">
            Akademik Litsey O‘yinlar To‘plami
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-2">
            Ushbu platforma litsey o‘quvchilari uchun darsliklardagi ma’naviyat, kiberxavfsizlik, mantiq va fan qoidalarini interaktiv o‘yinlar orqali hayotiy misollarda o‘rganishga mo‘ljallangan.
          </p>
        </div>

        {/* Right: Quick Action to start active games */}
        <div className="shrink-0">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col gap-2.5 max-w-sm">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-800">Faol o‘yinlar:</span>
              <span className="text-emerald-700 font-medium">● 3 ta o‘yin tayyor</span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => onStartGame('kosmik')}
                className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors flex items-center justify-between gap-2 shadow-xs"
              >
                <div className="flex items-center gap-2">
                  <Rocket className="w-3.5 h-3.5 text-sky-400" />
                  <span className="font-semibold">Kosmik Missiya</span>
                  <span className="text-[10px] text-sky-300 bg-sky-400/10 px-1 rounded">Yangi</span>
                </div>
                <span>→</span>
              </button>

              <button
                onClick={() => onStartGame('cyber')}
                className="w-full py-2 px-3 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-medium transition-colors flex items-center justify-between gap-2 shadow-xs"
              >
                <div className="flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5 text-amber-500" />
                  <span className="font-semibold">Kiber-Qalqon</span>
                </div>
                <span>→</span>
              </button>

              <button
                onClick={handleLaunchMahalla}
                className="w-full py-2 px-3 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-medium transition-colors flex items-center justify-between gap-2 shadow-xs"
              >
                <div className="flex items-center gap-2">
                  <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Mahalla: Bir Kun</span>
                </div>
                <span>→</span>
              </button>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
