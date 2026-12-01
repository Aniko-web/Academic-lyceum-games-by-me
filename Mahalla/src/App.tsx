import React, { useState, useEffect } from 'react';
import { LyceumPortalView } from './components/portal/LyceumPortalView';
import { MahallaGameView } from './components/games/mahalla/MahallaGameView';
import { CyberGameView } from './components/games/cyber/CyberGameView';
import { KosmikGameView } from './components/games/kosmik/KosmikGameView';

export type AppView = 'portal' | 'mahalla' | 'cyber' | 'kosmik';

export const App: React.FC = () => {
  // Initialize view from URL search param if present (?game=mahalla, ?game=cyber, or ?game=kosmik)
  const [activeView, setActiveView] = useState<AppView>(() => {
    const params = new URLSearchParams(window.location.search);
    const game = params.get('game');
    if (game === 'mahalla') return 'mahalla';
    if (game === 'cyber' || game === 'kiber-xavfsizlik') return 'cyber';
    if (game === 'kosmik' || game === 'kosmik-missiya') return 'kosmik';
    return 'portal';
  });

  // Handle browser back / forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const game = params.get('game');
      if (game === 'mahalla') {
        setActiveView('mahalla');
      } else if (game === 'cyber' || game === 'kiber-xavfsizlik') {
        setActiveView('cyber');
      } else if (game === 'kosmik' || game === 'kosmik-missiya') {
        setActiveView('kosmik');
      } else {
        setActiveView('portal');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleStartGame = (gameId: string) => {
    if (gameId === 'mahalla') {
      setActiveView('mahalla');
      const url = new URL(window.location.href);
      url.searchParams.set('game', 'mahalla');
      window.history.pushState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (gameId === 'cyber' || gameId === 'kiber-xavfsizlik') {
      setActiveView('cyber');
      const url = new URL(window.location.href);
      url.searchParams.set('game', 'cyber');
      window.history.pushState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (gameId === 'kosmik' || gameId === 'kosmik-missiya') {
      setActiveView('kosmik');
      const url = new URL(window.location.href);
      url.searchParams.set('game', 'kosmik');
      window.history.pushState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBackToPortal = () => {
    setActiveView('portal');
    const url = new URL(window.location.href);
    url.searchParams.delete('game');
    window.history.pushState({}, '', url.pathname + (url.search ? url.search : ''));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="w-full min-h-screen bg-cream-50 text-mahalla-navy font-body antialiased selection:bg-mahalla-green selection:text-white">
      {activeView === 'portal' && (
        <LyceumPortalView onStartGame={handleStartGame} />
      )}
      {activeView === 'mahalla' && (
        <MahallaGameView onBackToPortal={handleBackToPortal} />
      )}
      {activeView === 'cyber' && (
        <CyberGameView onBackToPortal={handleBackToPortal} />
      )}
      {activeView === 'kosmik' && (
        <KosmikGameView onBackToPortal={handleBackToPortal} />
      )}
    </div>
  );
};

export default App;
