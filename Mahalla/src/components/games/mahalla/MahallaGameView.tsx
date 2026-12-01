import React, { useState, useEffect } from 'react';
import { ScreenType, Stats, StatEffects, Choice, CommunityProfile, CommunityHistoryItem } from '../../../types/game';
import { StartScreen } from '../../screens/StartScreen';
import { NameScreen } from '../../screens/NameScreen';
import { GameScreen } from '../../screens/GameScreen';
import { ResultScreen } from '../../screens/ResultScreen';
import { FinalCinematic } from '../../screens/FinalCinematic';
import { api } from '../../../api/client';
import { PROFILES } from '../../../data/profiles';
import { ArrowLeft, Home, Sparkles, GraduationCap } from 'lucide-react';
import { SoundToggle } from '../../common/SoundToggle';

interface MahallaGameViewProps {
  onBackToPortal: () => void;
}

export const MahallaGameView: React.FC<MahallaGameViewProps> = ({ onBackToPortal }) => {
  const [screen, setScreen] = useState<ScreenType>('start');
  const [playerName, setPlayerName] = useState<string>('Hamshahri');
  const [sessionId, setSessionId] = useState<string>('');
  const [currentStage, setCurrentStage] = useState<number>(1);
  const [stats, setStats] = useState<Stats>({
    mehr: 50,
    hamjihatlik: 50,
    hurmat: 50,
    obodlik: 50,
    ishonch: 50,
  });
  const [recentEffects, setRecentEffects] = useState<StatEffects | null>(null);
  const [profile, setProfile] = useState<CommunityProfile>(PROFILES.mehrli);
  const [history, setHistory] = useState<CommunityHistoryItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Check backend health on mount
  useEffect(() => {
    api.checkHealth();
  }, []);

  const handleConfirmExit = () => {
    if (screen === 'game') {
      const confirmLeave = window.confirm(
        'Hozir o‘yin davom etmoqda. Litsey o‘yinlar to‘plamiga qaytishni xohlaysizmi?'
      );
      if (confirmLeave) {
        onBackToPortal();
      }
    } else {
      onBackToPortal();
    }
  };

  // Screen 1 -> Screen 2
  const handleStart = () => {
    setScreen('name');
  };

  // Screen 2 -> Screen 3 (Game)
  const handleNameSubmit = async (name: string) => {
    setPlayerName(name);
    const sessionData = await api.startSession(name);
    setSessionId(sessionData.sessionId);
    setStats(sessionData.stats);
    setCurrentStage(1);
    setScreen('game');
  };

  // Scene Choice Submit
  const handleChoiceSubmit = async (choice: Choice) => {
    setIsSubmitting(true);
    setRecentEffects(choice.effects);

    const res = await api.submitChoice(sessionId, `scene_${currentStage}`, choice.id, stats);
    setStats(res.stats);
    setIsSubmitting(false);

    // Clear effects after 2 seconds
    setTimeout(() => {
      setRecentEffects(null);
    }, 2000);
  };

  // Advance to next stage
  const handleAdvanceStage = () => {
    if (currentStage < 9) {
      setCurrentStage(prev => prev + 1);
    } else {
      handleFinishGame();
    }
  };

  // Finish Game & Calculate Profile
  const handleFinishGame = async () => {
    setIsSubmitting(true);
    const result = await api.finishSession(sessionId, stats, playerName);
    setProfile(result.profile);

    const hist = await api.getHistory();
    setHistory(hist);

    setIsSubmitting(false);
    setScreen('result');
  };

  // Replay
  const handlePlayAgain = () => {
    setStats({
      mehr: 50,
      hamjihatlik: 50,
      hurmat: 50,
      obodlik: 50,
      ishonch: 50,
    });
    setCurrentStage(1);
    setRecentEffects(null);
    setScreen('name');
  };

  // Proceed to Cinematic Final Reveal
  const handleProceedToCinematic = () => {
    setScreen('cinematic');
  };

  // Back to Mahalla from Cinematic
  const handleBackToMahalla = () => {
    setScreen('start');
  };

  return (
    <div className="relative w-full min-h-screen text-mahalla-navy font-body flex flex-col">
      {/* Universal Top Navigation Header (Lyceum Portal Navigation) */}
      <nav className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 py-2.5 flex items-center justify-between">
        <button
          onClick={handleConfirmExit}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-xs font-medium transition-colors group"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-slate-500 group-hover:-translate-x-0.5 transition-transform" />
          <span>Bosh sahifaga qaytish</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500">
            Mahalla: Bir Kun
          </span>
        </div>

        <div className="flex items-center gap-2">
          <SoundToggle />
        </div>
      </nav>

      {/* Screen Render */}
      <div className="flex-1 w-full flex flex-col">
        {screen === 'start' && <StartScreen onStart={handleStart} />}

        {screen === 'name' && <NameScreen onSubmitName={handleNameSubmit} />}

        {screen === 'game' && (
          <GameScreen
            playerName={playerName}
            stats={stats}
            currentStage={currentStage}
            onChoiceSubmit={handleChoiceSubmit}
            onFinishGame={handleFinishGame}
            onAdvanceStage={handleAdvanceStage}
            isSubmitting={isSubmitting}
            recentEffects={recentEffects}
          />
        )}

        {screen === 'result' && (
          <div className="relative">
            <ResultScreen
              playerName={playerName}
              stats={stats}
              profile={profile}
              history={history}
              onPlayAgain={handlePlayAgain}
              onProceedToCinematic={handleProceedToCinematic}
            />
            {/* Direct return to portal button on results */}
            <div className="max-w-4xl mx-auto px-4 pb-12 flex justify-center">
              <button
                onClick={onBackToPortal}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-cream-200 hover:bg-cream-300 text-mahalla-navy font-extrabold text-sm border border-mahalla-gold/40 shadow-warm-sm transition-all"
              >
                <Home className="w-4 h-4 text-mahalla-green" />
                <span>O‘yinlar To‘plami Bosh Sahifasiga Qaytish</span>
              </button>
            </div>
          </div>
        )}

        {screen === 'cinematic' && (
          <div className="relative">
            <FinalCinematic
              onRestart={handlePlayAgain}
              onBackToMahalla={handleBackToMahalla}
            />
            {/* Portal back button on cinematic */}
            <div className="fixed bottom-6 right-6 z-50">
              <button
                onClick={onBackToPortal}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white font-bold text-xs border border-white/30 shadow-lg transition-all"
              >
                <Home className="w-4 h-4" />
                <span>Portalga Qaytish</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
