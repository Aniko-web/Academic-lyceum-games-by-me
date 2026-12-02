import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowLeft } from 'lucide-react';
import { KOSMIK_LEVELS, KosmikEvaluation, KosmikLevel, KosmikSimState } from '../../../data/kosmikLevels';
import { kosmikAudio } from '../../../utils/kosmikAudio';
import { KosmikSimulationRenderer } from '../../../utils/kosmikRenderer';
import './kosmik.css';

interface KosmikGameViewProps {
  onBackToPortal: () => void;
}

interface ScoreBreakdown {
  total: number;
  base: number;
  precisionBonus: number;
  speedBonus: number;
  accuracy: number;
}

interface LevelResult {
  score: number;
  attempts: number;
  accuracy: number;
  breakdown: ScoreBreakdown;
}

interface LeaderboardEntry {
  id: string;
  name: string;
  group: string;
  totalScore: number;
  accuracy: number;
  completedAt: string;
}

interface TelemetryView {
  pInitial: number;
  pCurr: number;
  v1: number;
  p1: number;
  v2: number;
  p2: number;
  phaseText: string;
}

const STORAGE_KEY = 'kosmik_missiya_leaderboard_v1';

const PHASE_MAP: Record<string, string> = {
  ready: 'Start kutilmoqda',
  ejected: 'Kapsula ajraldi (Reaktiv harakat)',
  approach: 'Yaqinlashmoqda',
  docked: 'Tutashdi (Birgalikda harakat)',
  intercept: 'Uchrashuv yo‘nalishida',
  impacted: 'To‘qnashuv sodir bo‘ldi',
  rebounded: 'Elastik qaytdi',
  joined: 'Birgalikda uchmoqda',
  separated: 'Bosqichlar ajraldi',
};

function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLeaderboard(entries: LeaderboardEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

function computeLevelScore(
  failedAttempts: number,
  error: number,
  elapsedSec: number
): ScoreBreakdown {
  const base = Math.max(20, 100 - failedAttempts * 20);
  let precisionBonus = 0;
  if (error <= 0.01) precisionBonus = 15;
  else if (error <= 0.05) precisionBonus = 10;
  else if (error <= 0.15) precisionBonus = 5;

  let speedBonus = 0;
  if (elapsedSec <= 25) speedBonus = 10;
  else if (elapsedSec <= 50) speedBonus = 5;

  const total = base + precisionBonus + speedBonus;
  const accuracy = Math.max(
    35,
    Math.round(100 - failedAttempts * 15 - Math.min(20, error * 25))
  );

  return { total, base, precisionBonus, speedBonus, accuracy };
}

function buildDefaultParams(lvl: KosmikLevel): Record<string, number> {
  const params: Record<string, number> = {};
  lvl.inputs.forEach((cfg) => {
    params[cfg.id] = cfg.defaultValue;
  });
  return params;
}

function readTelemetry(state: KosmikSimState): TelemetryView {
  const p1 = state.obj1.mass * state.obj1.v;
  const p2 = state.obj2.mass * state.obj2.v;
  return {
    pInitial: Math.round(state.pInitial),
    pCurr: Math.round(p1 + p2),
    v1: state.obj1.v,
    p1: Math.round(p1),
    v2: state.obj2.v,
    p2: Math.round(p2),
    phaseText: PHASE_MAP[state.phase] || 'Jarayonda',
  };
}

export const KosmikGameView: React.FC<KosmikGameViewProps> = ({ onBackToPortal }) => {
  // Student & Progression State
  const [student, setStudent] = useState<{ name: string; group: string }>({ name: '', group: '' });
  const [currentLevelIdx, setCurrentLevelIdx] = useState<number>(0);
  const [levelResults, setLevelResults] = useState<(LevelResult | null)[]>(
    () => Array.from({ length: KOSMIK_LEVELS.length }, () => null)
  );
  const [attemptsByLevel, setAttemptsByLevel] = useState<number[]>(
    () => Array.from({ length: KOSMIK_LEVELS.length }, () => 0)
  );
  const attemptsOnCurrent = attemptsByLevel[currentLevelIdx] ?? 0;

  // Simulation & Input UI State
  const [paramValues, setParamValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    KOSMIK_LEVELS[0].inputs.forEach((cfg) => {
      init[cfg.id] = String(cfg.defaultValue);
    });
    return init;
  });
  const [simRunning, setSimRunning] = useState<boolean>(false);
  const [simFinished, setSimFinished] = useState<boolean>(false);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(() => kosmikAudio.isMuted());
  const [statusPill, setStatusPill] = useState<{ state: string; text: string }>({
    state: 'ready',
    text: 'Tayyor',
  });
  const [canvasHint, setCanvasHint] = useState<string>(
    'Parametrlarni kiriting va «Ishga tushirish» tugmasini bosing'
  );
  const [telemetry, setTelemetry] = useState<TelemetryView>(() =>
    readTelemetry(KOSMIK_LEVELS[0].createInitialState())
  );

  // Visual Feedback State
  const [vignetteState, setVignetteState] = useState<{ kind: 'fail' | 'success' | 'impact'; key: number } | null>(null);
  const [stageState, setStageState] = useState<'fail' | 'success' | null>(null);
  const [scorePopKey, setScorePopKey] = useState<number>(0);
  const [telemetryFlashKey, setTelemetryFlashKey] = useState<number>(0);

  // Registration Form State
  const [nameInput, setNameInput] = useState<string>('');
  const [groupInput, setGroupInput] = useState<string>('');
  const [nameTouched, setNameTouched] = useState<boolean>(false);
  const [groupTouched, setGroupTouched] = useState<boolean>(false);

  // Analysis & Leaderboard State
  const [analysisData, setAnalysisData] = useState<{
    lvl: KosmikLevel;
    evaluation: KosmikEvaluation;
    breakdown: ScoreBreakdown | null;
    attemptNumber: number;
  } | null>(null);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>(() =>
    loadLeaderboard()
  );
  const [lastRunId, setLastRunId] = useState<string | null>(null);

  // Mutable Simulation Refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasFrameRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<KosmikSimulationRenderer | null>(null);
  const simStateRef = useRef<KosmikSimState>(KOSMIK_LEVELS[0].createInitialState());
  const rafIdRef = useRef<number | null>(null);
  const ambientRafIdRef = useRef<number | null>(null);
  const finishTimerIdRef = useRef<number | null>(null);
  const levelStartTimeRef = useRef<number>(Date.now());
  const lastFrameTsRef = useRef<number>(0);
  const lastRunIdRef = useRef<string | null>(null);

  // Latest state mirrors for callbacks
  const currentLevelIdxRef = useRef<number>(currentLevelIdx);
  currentLevelIdxRef.current = currentLevelIdx;
  const simRunningRef = useRef<boolean>(simRunning);
  simRunningRef.current = simRunning;
  const simFinishedRef = useRef<boolean>(simFinished);
  simFinishedRef.current = simFinished;
  const attemptsByLevelRef = useRef<number[]>(attemptsByLevel);
  attemptsByLevelRef.current = attemptsByLevel;
  const levelResultsRef = useRef<(LevelResult | null)[]>(levelResults);
  levelResultsRef.current = levelResults;
  const studentRef = useRef<{ name: string; group: string }>(student);
  studentRef.current = student;

  // Dialog Refs
  const registerDialogRef = useRef<HTMLDialogElement | null>(null);
  const analysisDialogRef = useRef<HTMLDialogElement | null>(null);
  const leaderboardDialogRef = useRef<HTMLDialogElement | null>(null);
  const confirmResetDialogRef = useRef<HTMLDialogElement | null>(null);
  const finishDialogRef = useRef<HTMLDialogElement | null>(null);

  const currentLevel = KOSMIK_LEVELS[currentLevelIdx];
  const totalScore = levelResults.reduce((sum, res) => sum + (res ? res.score : 0), 0);

  const getAverageAccuracy = useCallback((results: (LevelResult | null)[]): number => {
    const sumAcc = results.reduce((sum, res) => sum + (res ? res.accuracy : 0), 0);
    return Math.round(sumAcc / KOSMIK_LEVELS.length);
  }, []);

  const stopLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const stopAmbientLoop = useCallback(() => {
    if (ambientRafIdRef.current !== null) {
      window.cancelAnimationFrame(ambientRafIdRef.current);
      ambientRafIdRef.current = null;
    }
  }, []);

  const stopAllAnimations = useCallback(() => {
    stopLoop();
    stopAmbientLoop();
    if (finishTimerIdRef.current !== null) {
      window.clearTimeout(finishTimerIdRef.current);
      finishTimerIdRef.current = null;
    }
  }, [stopLoop, stopAmbientLoop]);

  const startAmbientLoop = useCallback(() => {
    stopAmbientLoop();
    let prev = window.performance.now();
    const ambientTick = (now: number) => {
      if (simRunningRef.current) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      if (rendererRef.current && simStateRef.current) {
        rendererRef.current.updateEffects(dt);
        rendererRef.current.render(
          simStateRef.current,
          KOSMIK_LEVELS[currentLevelIdxRef.current]
        );
      }
      ambientRafIdRef.current = window.requestAnimationFrame(ambientTick);
    };
    ambientRafIdRef.current = window.requestAnimationFrame(ambientTick);
  }, [stopAmbientLoop]);

  const recordCompletedRun = useCallback(
    (resultsSnapshot: (LevelResult | null)[]) => {
      if (!studentRef.current.name) return;
      const score = resultsSnapshot.reduce((sum, res) => sum + (res ? res.score : 0), 0);
      const avgAccuracy = getAverageAccuracy(resultsSnapshot);
      const entries = loadLeaderboard();

      const existingId = lastRunIdRef.current;
      const existingIdx = existingId ? entries.findIndex((e) => e.id === existingId) : -1;
      const runId = existingIdx >= 0 && existingId
        ? existingId
        : `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      const entryData: LeaderboardEntry = {
        id: runId,
        name: studentRef.current.name,
        group: studentRef.current.group,
        totalScore: score,
        accuracy: avgAccuracy,
        completedAt: new Date().toISOString(),
      };

      if (existingIdx >= 0) {
        entries[existingIdx] = entryData;
      } else {
        entries.push(entryData);
      }

      entries.sort((a, b) => {
        if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
        if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
        return new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime();
      });

      saveLeaderboard(entries);
      setLeaderboardEntries(entries);
      lastRunIdRef.current = runId;
      setLastRunId(runId);
    },
    [getAverageAccuracy]
  );

  const loadLevel = useCallback(
    (idx: number) => {
      stopAllAnimations();
      const lvl = KOSMIK_LEVELS[idx];

      setCurrentLevelIdx(idx);
      currentLevelIdxRef.current = idx;
      setSimRunning(false);
      simRunningRef.current = false;
      setSimFinished(false);
      simFinishedRef.current = false;

      levelStartTimeRef.current = Date.now();

      const defaults = buildDefaultParams(lvl);
      const nextParamStrings: Record<string, string> = {};
      lvl.inputs.forEach((cfg) => {
        nextParamStrings[cfg.id] = String(cfg.defaultValue);
      });
      setParamValues(nextParamStrings);

      const initialState = lvl.createInitialState();
      lvl.prepareRun(initialState, defaults);
      simStateRef.current = initialState;

      setStatusPill({ state: 'ready', text: 'Tayyor' });
      setCanvasHint('Parametrlarni kiriting va «Ishga tushirish» tugmasini bosing');
      setStageState(null);
      setVignetteState(null);
      setTelemetry(readTelemetry(initialState));

      if (rendererRef.current) {
        rendererRef.current.clearEffects();
        rendererRef.current.render(initialState, lvl);
      }
      startAmbientLoop();
    },
    [startAmbientLoop, stopAllAnimations]
  );

  // Initialize Canvas Renderer, ResizeObserver, and Registration Modal
  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = canvasFrameRef.current;
    if (!canvas || !frame) return;

    const renderer = new KosmikSimulationRenderer(canvas);
    rendererRef.current = renderer;

    const initialState = KOSMIK_LEVELS[0].createInitialState();
    KOSMIK_LEVELS[0].prepareRun(initialState, buildDefaultParams(KOSMIK_LEVELS[0]));
    simStateRef.current = initialState;
    renderer.render(initialState, KOSMIK_LEVELS[0]);
    startAmbientLoop();

    // Open registration modal on mount
    if (registerDialogRef.current && !registerDialogRef.current.open) {
      registerDialogRef.current.showModal();
    }

    let ro: ResizeObserver | null = null;
    const handleResize = () => {
      renderer.resize();
      if (simStateRef.current) {
        renderer.render(simStateRef.current, KOSMIK_LEVELS[currentLevelIdxRef.current]);
      }
    };

    if (typeof window.ResizeObserver !== 'undefined') {
      ro = new window.ResizeObserver(handleResize);
      ro.observe(frame);
    } else {
      window.addEventListener('resize', handleResize);
    }

    return () => {
      stopAllAnimations();
      if (ro) {
        ro.disconnect();
      } else {
        window.removeEventListener('resize', handleResize);
      }
    };
  }, [startAmbientLoop, stopAllAnimations]);

  // Light-dismiss support for <dialog> backdrop clicks
  const handleBackdropClick = (
    e: React.MouseEvent<HTMLDialogElement>,
    dialogRef: React.RefObject<HTMLDialogElement | null>
  ) => {
    const dlg = dialogRef.current;
    if (!dlg || e.target !== dlg) return;
    const rect = dlg.getBoundingClientRect();
    const clickedOutside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (clickedOutside) {
      dlg.close();
    }
  };

  const handleConfirmExit = () => {
    if (simRunning || (student.name && !levelResults.every(Boolean))) {
      const confirmLeave = window.confirm(
        'Hozir Kosmik Missiya simulyatsiyasi davom etmoqda. Litsey o‘yinlar to‘plamiga qaytishni xohlaysizmi?'
      );
      if (confirmLeave) {
        stopAllAnimations();
        onBackToPortal();
      }
    } else {
      stopAllAnimations();
      onBackToPortal();
    }
  };

  // Parameter parsing & live preview
  const getParsedParams = useCallback(
    (lvl: KosmikLevel, valuesMap: Record<string, string>): Record<string, number> => {
      const params: Record<string, number> = {};
      lvl.inputs.forEach((cfg) => {
        const parsed = parseFloat(valuesMap[cfg.id] ?? '');
        params[cfg.id] = Number.isFinite(parsed) ? parsed : cfg.defaultValue;
      });
      return params;
    },
    []
  );

  const handleParamChange = (id: string, rawVal: string, min: number, max: number, isSlider: boolean) => {
    let nextStr = rawVal;
    if (isSlider) {
      const num = parseFloat(rawVal);
      if (Number.isFinite(num)) {
        nextStr = String(Math.max(min, Math.min(max, num)));
      }
    }
    const updated = { ...paramValues, [id]: nextStr };
    setParamValues(updated);

    if (!simRunningRef.current && !simFinishedRef.current) {
      const lvl = KOSMIK_LEVELS[currentLevelIdxRef.current];
      const parsedParams = getParsedParams(lvl, updated);
      lvl.prepareRun(simStateRef.current, parsedParams);
      setTelemetry(readTelemetry(simStateRef.current));
      rendererRef.current?.render(simStateRef.current, lvl);
    }
  };

  const resetCurrentSimulation = useCallback(() => {
    stopAllAnimations();
    const lvl = KOSMIK_LEVELS[currentLevelIdxRef.current];
    setSimRunning(false);
    simRunningRef.current = false;
    setSimFinished(false);
    simFinishedRef.current = false;

    const freshState = lvl.createInitialState();
    lvl.prepareRun(freshState, getParsedParams(lvl, paramValues));
    simStateRef.current = freshState;

    setStatusPill({ state: 'ready', text: 'Tayyor' });
    setCanvasHint('Parametrlarni sozlang va qayta ishga tushiring');
    setStageState(null);
    setVignetteState(null);
    setTelemetry(readTelemetry(freshState));

    if (rendererRef.current) {
      rendererRef.current.clearEffects();
      rendererRef.current.render(freshState, lvl);
    }
    startAmbientLoop();
  }, [getParsedParams, paramValues, startAmbientLoop, stopAllAnimations]);

  const finishSimulation = useCallback(
    (params: Record<string, number>) => {
      stopLoop();
      setSimRunning(false);
      simRunningRef.current = false;
      setSimFinished(true);
      simFinishedRef.current = true;

      const idx = currentLevelIdxRef.current;
      const lvl = KOSMIK_LEVELS[idx];
      const state = simStateRef.current;
      const evaluation = lvl.evaluate(state, params);

      const focusX =
        typeof evaluation.focusX === 'number'
          ? evaluation.focusX
          : state.stationX !== null && state.stationX !== undefined
            ? state.stationX
            : state.obj2.x;

      rendererRef.current?.triggerOutcome(focusX, evaluation.success, evaluation.canvasCallout);
      startAmbientLoop();

      if (evaluation.success) {
        kosmikAudio.playSuccess();
        setVignetteState({ kind: 'success', key: Date.now() });
        setStageState('success');
        setStatusPill({ state: 'success', text: 'Muvaffaqiyatli' });
        setCanvasHint(evaluation.verdict);

        const failedAttempts = attemptsByLevelRef.current[idx] ?? 0;
        const elapsedSec = (Date.now() - levelStartTimeRef.current) / 1000;
        const breakdown = computeLevelScore(failedAttempts, evaluation.error, elapsedSec);

        const nextResults = [...levelResultsRef.current];
        if (!nextResults[idx]) {
          nextResults[idx] = {
            score: breakdown.total,
            attempts: failedAttempts + 1,
            accuracy: breakdown.accuracy,
            breakdown,
          };
          setLevelResults(nextResults);
          levelResultsRef.current = nextResults;
        }

        if (nextResults.every(Boolean)) {
          recordCompletedRun(nextResults);
        }

        setScorePopKey((k) => k + 1);

        finishTimerIdRef.current = window.setTimeout(() => {
          finishTimerIdRef.current = null;
          setAnalysisData({
            lvl,
            evaluation,
            breakdown,
            attemptNumber: failedAttempts + 1,
          });
          analysisDialogRef.current?.showModal();
        }, 950);
      } else {
        kosmikAudio.playFail();
        setVignetteState({ kind: 'fail', key: Date.now() });
        setStageState('fail');
        const nextAttempts = (attemptsByLevelRef.current[idx] ?? 0) + 1;
        const nextAttemptsArr = [...attemptsByLevelRef.current];
        nextAttemptsArr[idx] = nextAttempts;
        setAttemptsByLevel(nextAttemptsArr);
        attemptsByLevelRef.current = nextAttemptsArr;

        setStatusPill({ state: 'fail', text: evaluation.canvasCallout || 'Aniqlik yetarli emas' });
        setCanvasHint(evaluation.verdict);

        finishTimerIdRef.current = window.setTimeout(() => {
          finishTimerIdRef.current = null;
          setAnalysisData({
            lvl,
            evaluation,
            breakdown: null,
            attemptNumber: nextAttempts,
          });
          analysisDialogRef.current?.showModal();
        }, 1050);
      }
    },
    [recordCompletedRun, startAmbientLoop, stopLoop]
  );

  const startSimulation = (e: React.FormEvent) => {
    e.preventDefault();
    if (simRunningRef.current || finishTimerIdRef.current !== null) return;

    const lvl = KOSMIK_LEVELS[currentLevelIdx];
    const params: Record<string, number> = {};
    for (const cfg of lvl.inputs) {
      const val = parseFloat(paramValues[cfg.id] ?? '');
      if (!Number.isFinite(val) || val < cfg.min || val > cfg.max) {
        const el = document.getElementById(`kosmik-num-${cfg.id}`);
        el?.focus();
        return;
      }
      params[cfg.id] = val;
    }

    stopAmbientLoop();
    const freshState = lvl.createInitialState();
    lvl.prepareRun(freshState, params);
    simStateRef.current = freshState;

    setSimRunning(true);
    simRunningRef.current = true;
    setSimFinished(false);
    simFinishedRef.current = false;
    setStageState(null);
    setVignetteState(null);
    setStatusPill({ state: 'running', text: 'Simulyatsiya jarayonida' });
    setCanvasHint('Impuls vektorlari jonli kuzatilmoqda...');

    rendererRef.current?.clearEffects();
    kosmikAudio.playLaunch();

    lastFrameTsRef.current = window.performance.now();
    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastFrameTsRef.current) / 1000));
      lastFrameTsRef.current = now;

      const state = simStateRef.current;
      const dt = rawDt * state.timeScale;
      const result = lvl.step(state, dt, {
        onEvent(type, worldX) {
          kosmikAudio.playCollision(type);
          rendererRef.current?.triggerBurst(worldX, type);
          setVignetteState({ kind: 'impact', key: Date.now() });
          setTelemetryFlashKey((k) => k + 1);
        },
        emitExhaust(worldX, worldY, dir) {
          rendererRef.current?.emitExhaust(worldX, worldY, dir);
        },
      });

      if (rendererRef.current) {
        rendererRef.current.recordTrails(state, rawDt);
        rendererRef.current.updateEffects(rawDt);
        rendererRef.current.render(state, lvl);
      }
      setTelemetry(readTelemetry(state));

      if (result.done) {
        finishSimulation(params);
        return;
      }
      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  };

  const advanceOrFinish = () => {
    if (currentLevelIdx < KOSMIK_LEVELS.length - 1) {
      loadLevel(currentLevelIdx + 1);
    } else {
      recordCompletedRun(levelResultsRef.current);
      finishDialogRef.current?.showModal();
    }
  };

  const startNewStudentSession = () => {
    finishDialogRef.current?.close();
    const emptyResults = Array.from({ length: KOSMIK_LEVELS.length }, () => null);
    const emptyAttempts = Array.from({ length: KOSMIK_LEVELS.length }, () => 0);
    setStudent({ name: '', group: '' });
    studentRef.current = { name: '', group: '' };
    setCurrentLevelIdx(0);
    setLevelResults(emptyResults);
    levelResultsRef.current = emptyResults;
    setAttemptsByLevel(emptyAttempts);
    attemptsByLevelRef.current = emptyAttempts;
    lastRunIdRef.current = null;
    setLastRunId(null);

    setNameInput('');
    setGroupInput('');
    setNameTouched(false);
    setGroupTouched(false);

    loadLevel(0);
    registerDialogRef.current?.showModal();
  };

  // Registration submission
  const isNameValid = nameInput.trim().length >= 3;
  const isGroupValid = groupInput.trim().length >= 2;

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNameTouched(true);
    setGroupTouched(true);

    if (!isNameValid) {
      document.getElementById('kosmik-player-name')?.focus();
      return;
    }
    if (!isGroupValid) {
      document.getElementById('kosmik-player-group')?.focus();
      return;
    }

    const nextStudent = {
      name: nameInput.trim(),
      group: groupInput.trim(),
    };
    setStudent(nextStudent);
    studentRef.current = nextStudent;
    registerDialogRef.current?.close();
    kosmikAudio.ensureContext();
    levelStartTimeRef.current = Date.now();
  };

  const handleToggleSound = () => {
    const nextMuted = !isMuted;
    kosmikAudio.setMuted(nextMuted);
    setIsMuted(nextMuted);
  };

  const handleToggleVectors = (checked: boolean) => {
    setShowVectors(checked);
    rendererRef.current?.setShowVectors(checked);
    rendererRef.current?.render(simStateRef.current, currentLevel);
  };

  const handleOpenLeaderboard = () => {
    setLeaderboardEntries(loadLeaderboard());
    leaderboardDialogRef.current?.showModal();
  };

  const handleClearLeaderboard = () => {
    saveLeaderboard([]);
    setLastRunId(null);
    setLeaderboardEntries([]);
    confirmResetDialogRef.current?.close();
  };

  const avgAccuracy = getAverageAccuracy(levelResults);
  const totalAttempts = levelResults.reduce((s, r) => s + (r ? r.attempts : 0), 0);

  return (
    <div className="kosmik-root">
      <div
        key={vignetteState ? `${vignetteState.kind}-${vignetteState.key}` : 'idle'}
        className={`screen-vignette ${
          vignetteState
            ? vignetteState.kind === 'fail'
              ? 'is-fail'
              : vignetteState.kind === 'success'
                ? 'is-success'
                : 'is-impact'
            : ''
        }`}
        aria-hidden="true"
      />

      <div className="app-shell">
        <header className="topbar">
          <div className="brand-cluster">
            <button
              type="button"
              onClick={handleConfirmExit}
              className="btn btn-ghost btn-sm"
              title="Akademik Litsey portaliga qaytish"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Portalga qaytish</span>
            </button>

            <div className="brand">
              <span className="brand-mark" aria-hidden="true">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8L12 2Z" />
                </svg>
              </span>
              <div>
                <h1 className="brand-title">Kosmik Missiya: Impuls Manevri</h1>
                <p className="brand-subtitle">
                  Impulsning saqlanish qonuni · Akademik litsey ochiq darsi
                </p>
              </div>
            </div>
          </div>

          <nav className="level-nav" aria-label="Bosqichlar ro‘yxati">
            <ol className="level-steps">
              {KOSMIK_LEVELS.map((lvl, idx) => {
                const isActive = idx === currentLevelIdx;
                const isDone = Boolean(levelResults[idx]);
                return (
                  <li key={lvl.id}>
                    <button
                      type="button"
                      className={`level-step-btn ${isDone ? 'is-done' : 'is-incomplete'} ${
                        isActive ? 'is-active' : ''
                      }`}
                      disabled={simRunning}
                      aria-current={isActive ? 'step' : undefined}
                      title={
                        isDone
                          ? `${lvl.shortName} — Bajarilgan`
                          : `${lvl.shortName} — Bajarilmagan`
                      }
                      onClick={() => {
                        if (!simRunning) {
                          loadLevel(idx);
                        }
                      }}
                    >
                      <span aria-hidden="true">{isDone ? '✓' : '✕'}</span>
                      <span>{lvl.shortName}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="topbar-actions">
            <div className="student-badge" aria-live="polite">
              <span className="student-name">{student.name || 'Talaba kutilmoqda'}</span>
              <span className="student-group">{student.group || '—'}</span>
            </div>

            <div
              key={scorePopKey}
              className={`score-pill ${scorePopKey > 0 ? 'is-pop' : ''}`}
              title="Joriy umumiy ball"
            >
              <span className="score-label">Ball</span>
              <strong className="score-value">{totalScore}</strong>
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-pressed={!isMuted}
              onClick={handleToggleSound}
            >
              <span className="btn-icon" aria-hidden="true">
                {isMuted ? '🔇' : '🔊'}
              </span>
              <span>{isMuted ? 'Ovoz: O‘chirilgan' : 'Ovoz: Yoqilgan'}</span>
            </button>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleOpenLeaderboard}
            >
              <span aria-hidden="true">🏆</span>
              <span>Reyting jadvali</span>
            </button>
          </div>
        </header>

        <main className="workspace">
          {/* Left / Center 70%: Simulation Stage */}
          <section
            className={`stage-panel ${
              stageState === 'fail' ? 'is-fail' : stageState === 'success' ? 'is-success' : ''
            }`}
            aria-label="Simulyatsiya maydoni"
          >
            <div className="stage-header">
              <div className="stage-meta">
                <span className="stage-tag">{currentLevel.id}-bosqich</span>
                <h2 className="stage-title">{currentLevel.title}</h2>
              </div>

              <div className="stage-controls">
                <label className="toggle-chip" htmlFor="kosmik-toggle-vectors">
                  <input
                    type="checkbox"
                    id="kosmik-toggle-vectors"
                    checked={showVectors}
                    onChange={(e) => handleToggleVectors(e.target.checked)}
                  />
                  <span>
                    Impuls vektorlari (<span className="vec">p</span>)
                  </span>
                </label>
                <span className="sim-status-pill" data-state={statusPill.state}>
                  {statusPill.text}
                </span>
              </div>
            </div>

            <div className="canvas-frame" ref={canvasFrameRef}>
              <canvas
                ref={canvasRef}
                id="sim-canvas"
                aria-label="Kosmik kema impuls simulyatsiyasi"
              />
            </div>

            <footer className="stage-legend" aria-label="Vektorlar izohi">
              <div className="legend-items">
                <span className="legend-item">
                  <span className="swatch swatch-p1" aria-hidden="true" />
                  <span>
                    <strong>p₁</strong> — 1-jism impulsi
                  </span>
                </span>
                <span className="legend-item">
                  <span className="swatch swatch-p2" aria-hidden="true" />
                  <span>
                    <strong>p₂</strong> — 2-jism impulsi
                  </span>
                </span>
                <span className="legend-item">
                  <span className="swatch swatch-ptotal" aria-hidden="true" />
                  <span>
                    <strong>
                      P<sub>umumiy</sub>
                    </strong>{' '}
                    — To‘liq sistema impulsi
                  </span>
                </span>
              </div>
              <div className="legend-note">{canvasHint}</div>
            </footer>
          </section>

          {/* Right 30%: Control & Telemetry Sidebar */}
          <aside className="control-sidebar" aria-label="Boshqaruv va telemetriya paneli">
            <section className="panel-card">
              <div className="card-heading-row">
                <h3 className="card-title">Missiya sharti</h3>
                <span className="attempt-badge">{attemptsOnCurrent + 1}-urinish</span>
              </div>
              <p className="scenario-text">{currentLevel.scenario}</p>
              <div className="givens-grid">
                {currentLevel.givens.map((g) => (
                  <div key={g.label} className="given-chip">
                    <span className="given-label">{g.label}</span>
                    <span className="given-value">{g.value}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel-card formula-card">
              <h3 className="card-title">Asosiy formula</h3>
              <div
                className="formula-box"
                dangerouslySetInnerHTML={{ __html: currentLevel.formulaHtml }}
              />
              <p className="formula-note">{currentLevel.formulaNote}</p>
            </section>

            <section className="panel-card">
              <h3 className="card-title">Boshqaruv parametrlari</h3>
              <form onSubmit={startSimulation} noValidate>
                <div className="inputs-stack">
                  {currentLevel.inputs.map((cfg) => {
                    const strVal = paramValues[cfg.id] ?? String(cfg.defaultValue);
                    const numericVal = parseFloat(strVal);
                    const clampedSliderVal = Number.isFinite(numericVal)
                      ? Math.max(cfg.min, Math.min(cfg.max, numericVal))
                      : cfg.defaultValue;

                    return (
                      <div key={cfg.id} className="param-group">
                        <div className="param-label-row">
                          <label className="param-label" htmlFor={`kosmik-num-${cfg.id}`}>
                            {cfg.label} ({cfg.unit})
                          </label>
                          <span className="param-hint">{cfg.hint}</span>
                        </div>
                        <div
                          className={`param-controls-row ${
                            cfg.hasSlider ? '' : 'single-input'
                          }`}
                        >
                          {cfg.hasSlider && (
                            <input
                              type="range"
                              id={`kosmik-range-${cfg.id}`}
                              min={cfg.min}
                              max={cfg.max}
                              step={cfg.step}
                              value={clampedSliderVal}
                              disabled={simRunning}
                              aria-label={`${cfg.label} slayderi`}
                              onChange={(e) =>
                                handleParamChange(cfg.id, e.target.value, cfg.min, cfg.max, true)
                              }
                            />
                          )}
                          <input
                            type="number"
                            id={`kosmik-num-${cfg.id}`}
                            name={cfg.id}
                            min={cfg.min}
                            max={cfg.max}
                            step={cfg.step}
                            value={strVal}
                            disabled={simRunning}
                            required
                            onChange={(e) =>
                              handleParamChange(cfg.id, e.target.value, cfg.min, cfg.max, false)
                            }
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="action-buttons">
                  <button
                    type="submit"
                    className="btn btn-primary btn-launch-full"
                    disabled={simRunning}
                  >
                    <span>Ishga tushirish</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={simRunning}
                    onClick={resetCurrentSimulation}
                  >
                    <span>Qayta urinish</span>
                  </button>
                  <button
                    type="button"
                    className={`btn ${
                      levelResults[currentLevelIdx] ? 'btn-success' : 'btn-outline'
                    }`}
                    disabled={simRunning}
                    onClick={advanceOrFinish}
                  >
                    <span>
                      {currentLevelIdx === KOSMIK_LEVELS.length - 1
                        ? 'Yakuniy natija →'
                        : 'Keyingi bosqich →'}
                    </span>
                  </button>
                </div>
              </form>
            </section>

            <section className="panel-card telemetry-card" aria-live="polite">
              <div className="card-heading-row">
                <h3 className="card-title">Jonli telemetriya</h3>
                <span className="conservation-chip">
                  P<sub>bosh</sub> = P<sub>yak</sub>
                </span>
              </div>

              <div
                key={telemetryFlashKey}
                className={`telemetry-compare ${telemetryFlashKey > 0 ? 'is-flash' : ''}`}
              >
                <div className="telemetry-metric">
                  <span className="metric-label">
                    P<sub>boshlang‘ich</sub>
                  </span>
                  <strong className="metric-value">{telemetry.pInitial} kg·m/s</strong>
                </div>
                <div className="telemetry-equals" aria-hidden="true">
                  =
                </div>
                <div className="telemetry-metric">
                  <span className="metric-label">
                    P<sub>yakuniy</sub>
                  </span>
                  <strong className="metric-value">{telemetry.pCurr} kg·m/s</strong>
                </div>
              </div>

              <dl className="telemetry-details">
                <div className="tel-row">
                  <dt>1-jism (v₁ / p₁)</dt>
                  <dd>
                    {telemetry.v1.toFixed(2)} m/s · {telemetry.p1} kg·m/s
                  </dd>
                </div>
                <div className="tel-row">
                  <dt>2-jism (v₂ / p₂)</dt>
                  <dd>
                    {telemetry.v2.toFixed(2)} m/s · {telemetry.p2} kg·m/s
                  </dd>
                </div>
                <div className="tel-row">
                  <dt>Sistema holati</dt>
                  <dd>{telemetry.phaseText}</dd>
                </div>
              </dl>
            </section>
          </aside>
        </main>
      </div>

      {/* 1. Player Registration Dialog */}
      <dialog
        ref={registerDialogRef}
        className="modal-dialog"
        aria-labelledby="kosmik-register-title"
        onCancel={(e) => {
          if (!student.name) {
            e.preventDefault();
          }
        }}
      >
        <div className="modal-content">
          <div className="modal-header">
            <span className="modal-kicker">Kosmik Missiya · Ochiq Dars</span>
            <h1 id="kosmik-register-title" className="modal-title">
              Talabani ro‘yxatdan o‘tkazish
            </h1>
            <p className="modal-subtitle">
              Missiyani boshlash va reyting jadvaliga natijalarni yozish uchun ma’lumotlaringizni
              kiriting.
            </p>
          </div>

          <form onSubmit={handleRegisterSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="kosmik-player-name">
                Ism va Familiya <span className="req-star" aria-hidden="true">*</span>
              </label>
              <input
                type="text"
                id="kosmik-player-name"
                name="playerName"
                required
                minLength={3}
                maxLength={60}
                autoComplete="name"
                enterKeyHint="next"
                placeholder="Masalan: Azizbek Karimov"
                value={nameInput}
                className={
                  nameTouched ? (isNameValid ? 'is-field-valid' : 'is-field-invalid') : ''
                }
                aria-invalid={nameTouched && !isNameValid ? 'true' : 'false'}
                onBlur={() => setNameTouched(true)}
                onChange={(e) => setNameInput(e.target.value)}
                autoFocus
              />
              <div className="error-msg">
                <span role="img" aria-label="Xato">
                  ⚠
                </span>{' '}
                Iltimos, kamida 3 ta harfdan iborat ism va familiyangizni kiriting.
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="kosmik-player-group">
                Guruh <span className="req-star" aria-hidden="true">*</span>
              </label>
              <input
                type="text"
                id="kosmik-player-group"
                name="playerGroup"
                required
                minLength={2}
                maxLength={24}
                enterKeyHint="done"
                placeholder="Masalan: 101-AT yoki Fizika-2"
                value={groupInput}
                className={
                  groupTouched ? (isGroupValid ? 'is-field-valid' : 'is-field-invalid') : ''
                }
                aria-invalid={groupTouched && !isGroupValid ? 'true' : 'false'}
                onBlur={() => setGroupTouched(true)}
                onChange={(e) => setGroupInput(e.target.value)}
              />
              <div className="error-msg">
                <span role="img" aria-label="Xato">
                  ⚠
                </span>{' '}
                Iltimos, guruh nomini kiriting (masalan: 101-AT).
              </div>
            </div>

            <div className="modal-actions modal-actions-split">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  registerDialogRef.current?.close();
                  stopAllAnimations();
                  onBackToPortal();
                }}
              >
                ← Portalga qaytish
              </button>
              <button type="submit" className="btn btn-primary">
                Missiyani boshlash →
              </button>
            </div>
          </form>
        </div>
      </dialog>

      {/* 2. Physics Analysis ("Fizik Tahlil") Dialog */}
      <dialog
        ref={analysisDialogRef}
        className="modal-dialog modal-wide"
        aria-labelledby="kosmik-analysis-title"
        onClick={(e) => handleBackdropClick(e, analysisDialogRef)}
      >
        {analysisData && (
          <div className="modal-content">
            <div className="modal-header modal-header-split">
              <div>
                <span className="modal-kicker">
                  {analysisData.lvl.id}-bosqich · Fizik Tahlil
                </span>
                <h1 id="kosmik-analysis-title" className="modal-title">
                  {analysisData.lvl.title}
                </h1>
              </div>
              <button
                type="button"
                className="btn-close"
                aria-label="Oynani yopish"
                onClick={() => analysisDialogRef.current?.close()}
              >
                ✕
              </button>
            </div>

            <div
              className={`analysis-status-banner ${
                analysisData.evaluation.success ? 'is-success' : 'is-fail'
              }`}
            >
              <strong>{analysisData.evaluation.verdict}</strong>
              <span>
                {analysisData.evaluation.success && analysisData.breakdown
                  ? `+${analysisData.breakdown.total} ball`
                  : `Urinish #${analysisData.attemptNumber}`}
              </span>
            </div>

            <div className="analysis-body">
              {analysisData.evaluation.success && analysisData.breakdown && (
                <div className="analysis-step">
                  <h2>Ballar taqsimoti</h2>
                  <p>
                    Asosiy: {analysisData.breakdown.base} ball · Aniqlik bonusi: +
                    {analysisData.breakdown.precisionBonus} · Tezkorlik bonusi: +
                    {analysisData.breakdown.speedBonus} · Aniqlik:{' '}
                    {analysisData.breakdown.accuracy}%
                  </p>
                </div>
              )}

              {analysisData.evaluation.steps.map((step) => (
                <div key={step.title} className="analysis-step">
                  <h2>{step.title}</h2>
                  <p>{step.text}</p>
                  {step.math && <div className="analysis-math">{step.math}</div>}
                </div>
              ))}
            </div>

            <div className="modal-actions modal-actions-row">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  analysisDialogRef.current?.close();
                  resetCurrentSimulation();
                }}
              >
                Qayta urinish
              </button>
              <button
                type="button"
                className={`btn ${
                  analysisData.evaluation.success ? 'btn-primary' : 'btn-outline'
                }`}
                autoFocus={analysisData.evaluation.success}
                onClick={() => {
                  analysisDialogRef.current?.close();
                  advanceOrFinish();
                }}
              >
                {currentLevelIdx === KOSMIK_LEVELS.length - 1
                  ? 'Yakuniy natijani ko‘rish →'
                  : 'Keyingi bosqich →'}
              </button>
            </div>
          </div>
        )}
      </dialog>

      {/* 3. Leaderboard Dialog */}
      <dialog
        ref={leaderboardDialogRef}
        className="modal-dialog modal-wide"
        aria-labelledby="kosmik-leaderboard-title"
        onClick={(e) => handleBackdropClick(e, leaderboardDialogRef)}
      >
        <div className="modal-content">
          <div className="modal-header modal-header-split">
            <div>
              <span className="modal-kicker">Statistika va Natijalar</span>
              <h1 id="kosmik-leaderboard-title" className="modal-title">
                Reyting jadvali (Top Talabalar)
              </h1>
            </div>
            <button
              type="button"
              className="btn-close"
              aria-label="Reyting jadvalini yopish"
              onClick={() => leaderboardDialogRef.current?.close()}
            >
              ✕
            </button>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="kosmik-leaderboard-caption"
            className="table-wrapper"
          >
            <table className="leaderboard-table">
              <caption id="kosmik-leaderboard-caption" className="visually-hidden">
                Yakunlangan barcha talabalar natijalari jami ball bo‘yicha kamayish tartibida
              </caption>
              <thead>
                <tr>
                  <th scope="col">O‘rin</th>
                  <th scope="col">Ism va Familiya</th>
                  <th scope="col">Guruh</th>
                  <th scope="col">Jami ball</th>
                  <th scope="col">Aniqlik</th>
                </tr>
              </thead>
              <tbody>
                {leaderboardEntries.map((entry, idx) => {
                  const medal =
                    idx === 0 ? '🥇 ' : idx === 1 ? '🥈 ' : idx === 2 ? '🥉 ' : '';
                  return (
                    <tr
                      key={entry.id}
                      className={entry.id === lastRunId ? 'is-current-run' : ''}
                    >
                      <th scope="row">
                        {medal}#{idx + 1}
                      </th>
                      <td>{entry.name}</td>
                      <td>{entry.group}</td>
                      <td>{entry.totalScore} ball</td>
                      <td>{entry.accuracy}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {leaderboardEntries.length === 0 && (
            <p className="empty-state">
              Hozircha yakunlangan missiyalar mavjud emas. Barcha 5 bosqichni tugatgan talabalar
              natijalari shu yerda saqlanadi.
            </p>
          )}

          <div className="modal-actions modal-actions-split">
            <button
              type="button"
              className="btn btn-danger-outline"
              disabled={leaderboardEntries.length === 0}
              onClick={() => confirmResetDialogRef.current?.showModal()}
            >
              Jadvalni tozalash
            </button>
            <button
              type="button"
              className="btn btn-primary"
              autoFocus
              onClick={() => leaderboardDialogRef.current?.close()}
            >
              Yopish
            </button>
          </div>
        </div>
      </dialog>

      {/* 4. Confirm Leaderboard Reset Dialog */}
      <dialog
        ref={confirmResetDialogRef}
        className="modal-dialog modal-compact"
        aria-labelledby="kosmik-confirm-reset-title"
      >
        <div className="modal-content">
          <div className="modal-header">
            <span className="modal-kicker">Tasdiqlash</span>
            <h1 id="kosmik-confirm-reset-title" className="modal-title">
              Reyting jadvali tozalansinmi?
            </h1>
            <p className="modal-subtitle">
              Barcha saqlangan talaba natijalari brauzer xotirasidan butunlay o‘chiriladi. Bu
              amalni ortga qaytarib bo‘lmaydi.
            </p>
          </div>
          <div className="modal-actions modal-actions-row">
            <button
              type="button"
              className="btn btn-secondary"
              autoFocus
              onClick={() => confirmResetDialogRef.current?.close()}
            >
              Bekor qilish
            </button>
            <button type="button" className="btn btn-danger" onClick={handleClearLeaderboard}>
              Ha, tozalash
            </button>
          </div>
        </div>
      </dialog>

      {/* 5. Mission Complete Summary Dialog */}
      <dialog
        ref={finishDialogRef}
        className="modal-dialog modal-wide"
        aria-labelledby="kosmik-finish-title"
        onClick={(e) => handleBackdropClick(e, finishDialogRef)}
      >
        <div className="modal-content">
          <div className="modal-header modal-header-split">
            <div>
              <span className="modal-kicker">
                {levelResults.every(Boolean)
                  ? 'Tabriklaymiz!'
                  : `${levelResults.filter(Boolean).length} / ${KOSMIK_LEVELS.length} bosqich bajarildi`}
              </span>
              <h1 id="kosmik-finish-title" className="modal-title">
                {levelResults.every(Boolean)
                  ? 'Barcha bosqichlar muvaffaqiyatli yakunlandi!'
                  : 'Missiya natijalari'}
              </h1>
            </div>
            <button
              type="button"
              className="btn-close"
              aria-label="Yopish"
              onClick={() => finishDialogRef.current?.close()}
            >
              ✕
            </button>
          </div>

          <div className="finish-summary-grid">
            <div className="finish-stat-card">
              <span className="finish-stat-label">Jami ball</span>
              <strong className="finish-stat-value">{totalScore}</strong>
            </div>
            <div className="finish-stat-card">
              <span className="finish-stat-label">O‘rtacha aniqlik</span>
              <strong className="finish-stat-value">{avgAccuracy}%</strong>
            </div>
            <div className="finish-stat-card">
              <span className="finish-stat-label">Umumiy urinishlar</span>
              <strong className="finish-stat-value">{totalAttempts} ta</strong>
            </div>
          </div>

          <div className="finish-breakdown">
            {KOSMIK_LEVELS.map((lvl, i) => {
              const res = levelResults[i];
              return (
                <div key={lvl.id} className="finish-row">
                  <span>
                    {lvl.id}-bosqich: {lvl.title}
                  </span>
                  <strong className={res ? 'text-emerald-400' : 'text-rose-400'}>
                    {res ? `✓ ${res.score} ball (${res.attempts} urinish)` : '✕ Bajarilmadi (0 ball)'}
                  </strong>
                </div>
              );
            })}
          </div>

          <div className="modal-actions modal-actions-split">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={startNewStudentSession}
            >
              Yangi talaba / Qayta boshlash
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  finishDialogRef.current?.close();
                  stopAllAnimations();
                  onBackToPortal();
                }}
              >
                Portalga qaytish
              </button>
              <button
                type="button"
                className="btn btn-primary"
                autoFocus
                onClick={() => {
                  finishDialogRef.current?.close();
                  handleOpenLeaderboard();
                }}
              >
                Reyting jadvalini ko‘rish 🏆
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );
};
