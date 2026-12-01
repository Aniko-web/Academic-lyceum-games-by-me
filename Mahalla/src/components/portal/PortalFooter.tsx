import React from 'react';

export const PortalFooter: React.FC = () => {
  return (
    <footer className="py-6 border-t border-slate-200/80 bg-white text-xs text-slate-500">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p>© {new Date().getFullYear()} Akademik litsey ta’limiy gamifikatsiya platformasi.</p>
        <span className="text-[11px] text-slate-400">
          O‘zbekiston Respublikasi akademik litseylari uchun
        </span>
      </div>
    </footer>
  );
};
