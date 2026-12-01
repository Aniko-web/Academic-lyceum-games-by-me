/**
 * Kosmik Missiya: Impuls Manevri — Asosiy o‘yin boshqaruvi, ball tizimi va reyting jadvali
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'kosmik_missiya_leaderboard_v1';
  const LEVELS = global.KosmikLevels;
  const AudioFX = global.KosmikAudio;

  // DOM References
  const canvas = document.getElementById('sim-canvas');
  const renderer = new global.KosmikRenderer(canvas);

  const levelStepsEl = document.getElementById('level-steps');
  const hudStudentName = document.getElementById('hud-student-name');
  const hudStudentGroup = document.getElementById('hud-student-group');
  const hudScore = document.getElementById('hud-score');
  const btnSound = document.getElementById('btn-sound');
  const soundIcon = document.getElementById('sound-icon');
  const soundLabel = document.getElementById('sound-label');
  const btnLeaderboard = document.getElementById('btn-leaderboard');

  const stageLevelTag = document.getElementById('stage-level-tag');
  const stageTitle = document.getElementById('stage-title');
  const stagePanel = document.querySelector('.stage-panel');
  const screenVignette = document.getElementById('screen-vignette');
  const scorePill = document.querySelector('.score-pill');
  const telemetryCompare = document.querySelector('.telemetry-compare');
  const toggleVectors = document.getElementById('toggle-vectors');
  const simStatusPill = document.getElementById('sim-status-pill');
  const canvasHint = document.getElementById('canvas-hint');

  const attemptBadge = document.getElementById('attempt-badge');
  const scenarioDescription = document.getElementById('scenario-description');
  const givensGrid = document.getElementById('givens-grid');
  const formulaBox = document.getElementById('formula-box');
  const formulaNote = document.getElementById('formula-note');

  const missionForm = document.getElementById('mission-form');
  const inputsContainer = document.getElementById('inputs-container');
  const btnLaunch = document.getElementById('btn-launch');
  const btnRetry = document.getElementById('btn-retry');
  const btnNext = document.getElementById('btn-next');

  const telPInitial = document.getElementById('tel-p-initial');
  const telPFinal = document.getElementById('tel-p-final');
  const telObj1 = document.getElementById('tel-obj1');
  const telObj2 = document.getElementById('tel-obj2');
  const telPhase = document.getElementById('tel-phase');

  // Modals
  const registerDialog = document.getElementById('register-dialog');
  const registerForm = document.getElementById('register-form');
  const playerNameInput = document.getElementById('player-name');
  const playerGroupInput = document.getElementById('player-group');

  const analysisDialog = document.getElementById('analysis-dialog');
  const analysisKicker = document.getElementById('analysis-kicker');
  const analysisTitle = document.getElementById('analysis-title');
  const analysisBanner = document.getElementById('analysis-banner');
  const analysisVerdict = document.getElementById('analysis-verdict');
  const analysisScoreSummary = document.getElementById('analysis-score-summary');
  const analysisBody = document.getElementById('analysis-body');
  const btnCloseAnalysis = document.getElementById('btn-close-analysis');
  const analysisRetryBtn = document.getElementById('analysis-retry-btn');
  const analysisNextBtn = document.getElementById('analysis-next-btn');

  const leaderboardDialog = document.getElementById('leaderboard-dialog');
  const leaderboardTbody = document.getElementById('leaderboard-tbody');
  const leaderboardEmpty = document.getElementById('leaderboard-empty');
  const btnCloseLeaderboard = document.getElementById('btn-close-leaderboard');
  const btnCloseLeaderboardFooter = document.getElementById('btn-close-leaderboard-footer');
  const btnClearLeaderboard = document.getElementById('btn-clear-leaderboard');
  const confirmResetDialog = document.getElementById('confirm-reset-dialog');

  const finishDialog = document.getElementById('finish-dialog');
  const finishSummaryGrid = document.getElementById('finish-summary-grid');
  const finishBreakdown = document.getElementById('finish-breakdown');
  const btnCloseFinish = document.getElementById('btn-close-finish');
  const btnNewStudent = document.getElementById('btn-new-student');
  const btnFinishLeaderboard = document.getElementById('btn-finish-leaderboard');

  // Application State
  const appState = {
    student: { name: '', group: '' },
    currentLevelIdx: 0,
    unlockedUpToIdx: 0,
    levelResults: new Array(LEVELS.length).fill(null), // { score, attempts, accuracy, breakdown }
    attemptsOnCurrent: 0,
    levelStartTime: Date.now(),
    simRunning: false,
    simFinished: false,
    simState: null,
    rafId: null,
    ambientRafId: null,
    finishTimerId: null,
    lastFrameTs: 0,
    lastRunId: null,
    runSaved: false
  };

  /* --------------------------------------------------------------------------
   * Polyfill / Progressive Enhancement for <dialog closedby="any">
   * -------------------------------------------------------------------------- */
  function setupLightDismissFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const isOutside = (e, dlg) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dlg) => {
      let pressedOutside = false;
      dlg.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e, dlg);
      });
      dlg.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e, dlg)) {
          dlg.close();
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
   * Form Validation Sync (:user-invalid + fallback + aria-describedby)
   * -------------------------------------------------------------------------- */
  function setupRegistrationValidation() {
    const fields = [playerNameInput, playerGroupInput];

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const validateTrimmed = (el) => {
      const minLen = Number(el.getAttribute('minlength')) || 2;
      if (el.value.trim().length < minLen) {
        el.setCustomValidity('Maydonni to‘g‘ri to‘ldiring.');
      } else {
        el.setCustomValidity('');
      }
    };

    const syncField = (el, interacted) => {
      validateTrimmed(el);
      const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
      const invalid = supportsUserInvalid
        ? el.matches(':user-invalid')
        : interacted && !el.validity.valid;

      if (!supportsUserInvalid && interacted) {
        el.classList.toggle('user-invalid-fallback', !el.validity.valid);
        el.classList.toggle('user-valid-fallback', el.validity.valid);
      }
      el.setAttribute('aria-invalid', invalid ? 'true' : 'false');
      linkError(el, invalid);
    };

    fields.forEach((el) => {
      el.setAttribute('aria-invalid', 'false');
      el.addEventListener('blur', () => syncField(el, true));
      el.addEventListener('input', () => {
        validateTrimmed(el);
        if (el.getAttribute('aria-invalid') === 'true' || el.classList.contains('user-invalid-fallback')) {
          syncField(el, true);
        }
      });
    });

    // Prevent Esc from closing registration modal before student enters details
    registerDialog.addEventListener('cancel', (e) => {
      if (!appState.student.name) {
        e.preventDefault();
      }
    });

    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      fields.forEach((el) => validateTrimmed(el));

      const firstInvalid = fields.find((el) => !el.validity.valid);
      if (firstInvalid) {
        fields.forEach((el) => {
          el.classList.add('user-invalid-fallback');
          syncField(el, true);
        });
        firstInvalid.focus();
        return;
      }

      appState.student = {
        name: playerNameInput.value.trim(),
        group: playerGroupInput.value.trim()
      };
      hudStudentName.textContent = appState.student.name;
      hudStudentGroup.textContent = appState.student.group;
      registerDialog.close();
      AudioFX.ensureContext();
      appState.levelStartTime = Date.now();
    });
  }

  /* --------------------------------------------------------------------------
   * Leaderboard Storage & Rendering
   * -------------------------------------------------------------------------- */
  function loadLeaderboard() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveLeaderboard(entries) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  function recordCompletedRun() {
    if (appState.runSaved) return;
    const totalScore = getTotalScore();
    const avgAccuracy = getAverageAccuracy();
    const runId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const entries = loadLeaderboard();
    entries.push({
      id: runId,
      name: appState.student.name,
      group: appState.student.group,
      totalScore,
      accuracy: avgAccuracy,
      completedAt: new Date().toISOString()
    });

    entries.sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      return new Date(a.completedAt) - new Date(b.completedAt);
    });

    saveLeaderboard(entries);
    appState.lastRunId = runId;
    appState.runSaved = true;
  }

  function renderLeaderboard() {
    const entries = loadLeaderboard();
    leaderboardTbody.innerHTML = '';

    if (entries.length === 0) {
      leaderboardEmpty.hidden = false;
      btnClearLeaderboard.disabled = true;
      return;
    }

    leaderboardEmpty.hidden = true;
    btnClearLeaderboard.disabled = false;

    entries.forEach((entry, idx) => {
      const tr = document.createElement('tr');
      if (entry.id === appState.lastRunId) {
        tr.classList.add('is-current-run');
      }

      const rankCell = document.createElement('th');
      rankCell.scope = 'row';
      const medal = idx === 0 ? '🥇 ' : idx === 1 ? '🥈 ' : idx === 2 ? '🥉 ' : '';
      rankCell.textContent = `${medal}#${idx + 1}`;

      const nameCell = document.createElement('td');
      nameCell.textContent = entry.name;

      const groupCell = document.createElement('td');
      groupCell.textContent = entry.group;

      const scoreCell = document.createElement('td');
      scoreCell.textContent = `${entry.totalScore} ball`;

      const accCell = document.createElement('td');
      accCell.textContent = `${entry.accuracy}%`;

      tr.append(rankCell, nameCell, groupCell, scoreCell, accCell);
      leaderboardTbody.appendChild(tr);
    });
  }

  /* --------------------------------------------------------------------------
   * Scoring Helpers
   * -------------------------------------------------------------------------- */
  function getTotalScore() {
    return appState.levelResults.reduce((sum, res) => sum + (res ? res.score : 0), 0);
  }

  function getAverageAccuracy() {
    const completed = appState.levelResults.filter(Boolean);
    if (completed.length === 0) return 0;
    const sumAcc = completed.reduce((sum, res) => sum + res.accuracy, 0);
    return Math.round(sumAcc / completed.length);
  }

  function computeLevelScore(failedAttempts, error, elapsedSec) {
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

    return {
      total,
      base,
      precisionBonus,
      speedBonus,
      accuracy
    };
  }

  /* --------------------------------------------------------------------------
   * Level Setup & Inputs
   * -------------------------------------------------------------------------- */
  function renderStepper() {
    levelStepsEl.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-step-btn';
      btn.textContent = lvl.shortName;

      if (idx === appState.currentLevelIdx) {
        btn.classList.add('is-active');
        btn.setAttribute('aria-current', 'step');
      }
      if (appState.levelResults[idx]) {
        btn.classList.add('is-done');
      }
      if (idx > appState.unlockedUpToIdx) {
        btn.disabled = true;
      }

      btn.addEventListener('click', () => {
        if (idx <= appState.unlockedUpToIdx && !appState.simRunning) {
          loadLevel(idx);
        }
      });

      li.appendChild(btn);
      levelStepsEl.appendChild(li);
    });
  }

  function getCurrentParams() {
    const lvl = LEVELS[appState.currentLevelIdx];
    const params = {};
    lvl.inputs.forEach((cfg) => {
      const numEl = document.getElementById(`num-${cfg.id}`);
      const parsed = parseFloat(numEl.value);
      params[cfg.id] = Number.isFinite(parsed) ? parsed : cfg.defaultValue;
    });
    return params;
  }

  function renderInputs(lvl) {
    inputsContainer.innerHTML = '';

    lvl.inputs.forEach((cfg) => {
      const group = document.createElement('div');
      group.className = 'param-group';

      const labelRow = document.createElement('div');
      labelRow.className = 'param-label-row';

      const label = document.createElement('label');
      label.className = 'param-label';
      label.htmlFor = `num-${cfg.id}`;
      label.textContent = `${cfg.label} (${cfg.unit})`;

      const hint = document.createElement('span');
      hint.className = 'param-hint';
      hint.textContent = cfg.hint;

      labelRow.append(label, hint);
      group.appendChild(labelRow);

      const controlsRow = document.createElement('div');
      controlsRow.className = cfg.hasSlider
        ? 'param-controls-row'
        : 'param-controls-row single-input';

      const numInput = document.createElement('input');
      numInput.type = 'number';
      numInput.id = `num-${cfg.id}`;
      numInput.name = cfg.id;
      numInput.min = String(cfg.min);
      numInput.max = String(cfg.max);
      numInput.step = String(cfg.step);
      numInput.value = String(cfg.defaultValue);
      numInput.required = true;

      if (cfg.hasSlider) {
        const rangeInput = document.createElement('input');
        rangeInput.type = 'range';
        rangeInput.id = `range-${cfg.id}`;
        rangeInput.min = String(cfg.min);
        rangeInput.max = String(cfg.max);
        rangeInput.step = String(cfg.step);
        rangeInput.value = String(cfg.defaultValue);
        rangeInput.setAttribute('aria-label', `${cfg.label} slayderi`);

        rangeInput.addEventListener('input', () => {
          numInput.value = rangeInput.value;
          onParamsPreviewChange();
        });

        numInput.addEventListener('input', () => {
          const v = parseFloat(numInput.value);
          if (Number.isFinite(v)) {
            rangeInput.value = String(Math.max(cfg.min, Math.min(cfg.max, v)));
            onParamsPreviewChange();
          }
        });

        controlsRow.append(rangeInput, numInput);
      } else {
        numInput.addEventListener('input', onParamsPreviewChange);
        controlsRow.appendChild(numInput);
      }

      group.appendChild(controlsRow);
      inputsContainer.appendChild(group);
    });
  }

  function onParamsPreviewChange() {
    if (appState.simRunning || appState.simFinished) return;
    const lvl = LEVELS[appState.currentLevelIdx];
    lvl.prepareRun(appState.simState, getCurrentParams());
    updateTelemetryUI(appState.simState);
    renderer.render(appState.simState, lvl);
  }

  function setStatusPill(stateKey, text) {
    simStatusPill.dataset.state = stateKey;
    simStatusPill.textContent = text;
  }

  function updateTelemetryUI(state) {
    const p1 = state.obj1.mass * state.obj1.v;
    const p2 = state.obj2.mass * state.obj2.v;
    const pCurr = p1 + p2;

    telPInitial.textContent = `${Math.round(state.pInitial)} kg·m/s`;
    telPFinal.textContent = `${Math.round(pCurr)} kg·m/s`;
    telObj1.textContent = `${state.obj1.v.toFixed(2)} m/s · ${Math.round(p1)} kg·m/s`;
    telObj2.textContent = `${state.obj2.v.toFixed(2)} m/s · ${Math.round(p2)} kg·m/s`;

    const phaseMap = {
      ready: 'Start kutilmoqda',
      ejected: 'Kapsula ajraldi (Reaktiv harakat)',
      approach: 'Yaqinlashmoqda',
      docked: 'Tutashdi (Birgalikda harakat)',
      intercept: 'Uchrashuv yo‘nalishida',
      impacted: 'To‘qnashuv sodir bo‘ldi',
      rebounded: 'Elastik qaytdi',
      joined: 'Birgalikda uchmoqda',
      separated: 'Bosqichlar ajraldi'
    };
    telPhase.textContent = phaseMap[state.phase] || 'Jarayonda';
  }

  function loadLevel(idx) {
    stopAllAnimations();
    appState.currentLevelIdx = idx;
    appState.simRunning = false;
    appState.simFinished = false;
    appState.attemptsOnCurrent = appState.levelResults[idx]
      ? appState.levelResults[idx].attempts
      : 0;
    appState.levelStartTime = Date.now();

    const lvl = LEVELS[idx];
    appState.simState = lvl.createInitialState();

    stageLevelTag.textContent = `${lvl.id}-bosqich`;
    stageTitle.textContent = lvl.title;
    scenarioDescription.textContent = lvl.scenario;
    formulaBox.innerHTML = lvl.formulaHtml;
    formulaNote.textContent = lvl.formulaNote;

    givensGrid.innerHTML = '';
    lvl.givens.forEach((g) => {
      const chip = document.createElement('div');
      chip.className = 'given-chip';
      const lbl = document.createElement('span');
      lbl.className = 'given-label';
      lbl.textContent = g.label;
      const val = document.createElement('span');
      val.className = 'given-value';
      val.textContent = g.value;
      chip.append(lbl, val);
      givensGrid.appendChild(chip);
    });

    renderInputs(lvl);
    lvl.prepareRun(appState.simState, getCurrentParams());

    setInputsDisabled(false);
    btnLaunch.disabled = false;
    btnNext.hidden = !appState.levelResults[idx];
    btnNext.textContent =
      idx === LEVELS.length - 1 ? 'Yakuniy natijani ko‘rish →' : 'Keyingi bosqich →';

    attemptBadge.textContent = `${appState.attemptsOnCurrent + 1}-urinish`;
    setStatusPill('ready', 'Tayyor');
    canvasHint.textContent = 'Parametrlarni kiriting va «Ishga tushirish» tugmasini bosing';

    renderer.clearEffects();
    clearVisualFeedback();
    updateTelemetryUI(appState.simState);
    renderer.render(appState.simState, lvl);
    startAmbientLoop();
    renderStepper();
    hudScore.textContent = String(getTotalScore());
  }

  function setInputsDisabled(disabled) {
    inputsContainer.querySelectorAll('input').forEach((el) => {
      el.disabled = disabled;
    });
  }

  /* --------------------------------------------------------------------------
   * Visual Feedback & Simulation Loop
   * -------------------------------------------------------------------------- */
  function triggerAnimClass(el, className) {
    if (!el) return;
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
  }

  function triggerVignette(kind) {
    if (!screenVignette) return;
    screenVignette.classList.remove('is-fail', 'is-success', 'is-impact');
    void screenVignette.offsetWidth;
    screenVignette.classList.add(
      kind === 'fail' ? 'is-fail' : kind === 'success' ? 'is-success' : 'is-impact'
    );
  }

  function clearVisualFeedback() {
    if (stagePanel) stagePanel.classList.remove('is-fail', 'is-success');
    if (screenVignette) screenVignette.classList.remove('is-fail', 'is-success', 'is-impact');
  }

  function stopLoop() {
    if (appState.rafId !== null) {
      global.cancelAnimationFrame(appState.rafId);
      appState.rafId = null;
    }
  }

  function stopAmbientLoop() {
    if (appState.ambientRafId !== null) {
      global.cancelAnimationFrame(appState.ambientRafId);
      appState.ambientRafId = null;
    }
  }

  function stopAllAnimations() {
    stopLoop();
    stopAmbientLoop();
    if (appState.finishTimerId !== null) {
      global.clearTimeout(appState.finishTimerId);
      appState.finishTimerId = null;
    }
  }

  function startAmbientLoop() {
    stopAmbientLoop();
    let prev = global.performance.now();
    const ambientTick = (now) => {
      if (appState.simRunning) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      renderer.updateEffects(dt);
      if (appState.simState) {
        renderer.render(appState.simState, LEVELS[appState.currentLevelIdx]);
      }
      appState.ambientRafId = global.requestAnimationFrame(ambientTick);
    };
    appState.ambientRafId = global.requestAnimationFrame(ambientTick);
  }

  function resetCurrentSimulation() {
    stopAllAnimations();
    const lvl = LEVELS[appState.currentLevelIdx];
    appState.simRunning = false;
    appState.simFinished = false;
    appState.simState = lvl.createInitialState();
    lvl.prepareRun(appState.simState, getCurrentParams());

    setInputsDisabled(false);
    btnLaunch.disabled = false;
    setStatusPill('ready', 'Tayyor');
    canvasHint.textContent = 'Parametrlarni sozlang va qayta ishga tushiring';
    renderer.clearEffects();
    clearVisualFeedback();
    updateTelemetryUI(appState.simState);
    renderer.render(appState.simState, lvl);
    startAmbientLoop();
  }

  function startSimulation() {
    if (appState.simRunning || appState.finishTimerId !== null) return;
    const lvl = LEVELS[appState.currentLevelIdx];
    const params = getCurrentParams();

    // Validate bounds
    for (const cfg of lvl.inputs) {
      const val = params[cfg.id];
      if (!Number.isFinite(val) || val < cfg.min || val > cfg.max) {
        const el = document.getElementById(`num-${cfg.id}`);
        el.focus();
        return;
      }
    }

    stopAmbientLoop();
    appState.simState = lvl.createInitialState();
    lvl.prepareRun(appState.simState, params);
    appState.simRunning = true;
    appState.simFinished = false;

    setInputsDisabled(true);
    btnLaunch.disabled = true;
    clearVisualFeedback();
    setStatusPill('running', 'Simulyatsiya jarayonida');
    canvasHint.textContent = 'Impuls vektorlari jonli kuzatilmoqda...';

    renderer.clearEffects();
    AudioFX.playLaunch();

    appState.lastFrameTs = global.performance.now();
    const tick = (now) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - appState.lastFrameTs) / 1000));
      appState.lastFrameTs = now;

      const dt = rawDt * appState.simState.timeScale;
      const result = lvl.step(appState.simState, dt, {
        onEvent(type, worldX) {
          AudioFX.playCollision(type);
          renderer.triggerBurst(worldX, type);
          triggerVignette('impact');
          triggerAnimClass(telemetryCompare, 'is-flash');
        },
        emitExhaust(worldX, worldY, dir) {
          renderer.emitExhaust(worldX, worldY, dir);
        }
      });

      renderer.recordTrails(appState.simState, rawDt);
      renderer.updateEffects(rawDt);
      renderer.render(appState.simState, lvl);
      updateTelemetryUI(appState.simState);

      if (result.done) {
        finishSimulation(params);
        return;
      }
      appState.rafId = global.requestAnimationFrame(tick);
    };

    appState.rafId = global.requestAnimationFrame(tick);
  }

  function finishSimulation(params) {
    stopLoop();
    appState.simRunning = false;
    appState.simFinished = true;

    const idx = appState.currentLevelIdx;
    const lvl = LEVELS[idx];
    const evaluation = lvl.evaluate(appState.simState, params);

    const focusX =
      typeof evaluation.focusX === 'number'
        ? evaluation.focusX
        : appState.simState.stationX !== null && appState.simState.stationX !== undefined
          ? appState.simState.stationX
          : appState.simState.obj2.x;

    renderer.triggerOutcome(focusX, evaluation.success, evaluation.canvasCallout);
    startAmbientLoop();

    if (evaluation.success) {
      AudioFX.playSuccess();
      triggerVignette('success');
      triggerAnimClass(stagePanel, 'is-success');
      setStatusPill('success', 'Muvaffaqiyatli');
      canvasHint.textContent = evaluation.verdict;

      const failedAttempts = appState.attemptsOnCurrent;
      const elapsedSec = (Date.now() - appState.levelStartTime) / 1000;
      const breakdown = computeLevelScore(failedAttempts, evaluation.error, elapsedSec);

      if (!appState.levelResults[idx]) {
        appState.levelResults[idx] = {
          score: breakdown.total,
          attempts: failedAttempts + 1,
          accuracy: breakdown.accuracy,
          breakdown
        };
      }

      if (idx + 1 < LEVELS.length && appState.unlockedUpToIdx < idx + 1) {
        appState.unlockedUpToIdx = idx + 1;
      }

      if (appState.levelResults.every(Boolean)) {
        recordCompletedRun();
      }

      hudScore.textContent = String(getTotalScore());
      triggerAnimClass(scorePill, 'is-pop');
      btnNext.hidden = false;
      renderStepper();

      appState.finishTimerId = global.setTimeout(() => {
        appState.finishTimerId = null;
        openAnalysisDialog(lvl, evaluation, breakdown);
      }, 950);
    } else {
      AudioFX.playFail();
      triggerVignette('fail');
      triggerAnimClass(stagePanel, 'is-fail');
      appState.attemptsOnCurrent += 1;
      attemptBadge.textContent = `${appState.attemptsOnCurrent + 1}-urinish`;
      setStatusPill('fail', evaluation.canvasCallout || 'Aniqlik yetarli emas');
      canvasHint.textContent = evaluation.verdict;

      appState.finishTimerId = global.setTimeout(() => {
        appState.finishTimerId = null;
        openAnalysisDialog(lvl, evaluation, null);
      }, 1050);
    }
  }

  /* --------------------------------------------------------------------------
   * "Fizik Tahlil" Popup
   * -------------------------------------------------------------------------- */
  function openAnalysisDialog(lvl, evaluation, breakdown) {
    analysisKicker.textContent = `${lvl.id}-bosqich · Fizik Tahlil`;
    analysisTitle.textContent = lvl.title;

    analysisBanner.classList.remove('is-success', 'is-fail');
    analysisBanner.classList.add(evaluation.success ? 'is-success' : 'is-fail');
    analysisVerdict.textContent = evaluation.verdict;

    if (evaluation.success && breakdown) {
      analysisScoreSummary.textContent = `+${breakdown.total} ball`;
    } else {
      analysisScoreSummary.textContent = `Urinish #${appState.attemptsOnCurrent}`;
    }

    analysisBody.innerHTML = '';

    if (evaluation.success && breakdown) {
      const scoreCard = document.createElement('div');
      scoreCard.className = 'analysis-step';
      const h = document.createElement('h2');
      h.textContent = 'Ballar taqsimoti';
      const p = document.createElement('p');
      p.textContent = `Asosiy: ${breakdown.base} ball · Aniqlik bonusi: +${breakdown.precisionBonus} · Tezkorlik bonusi: +${breakdown.speedBonus} · Aniqlik: ${breakdown.accuracy}%`;
      scoreCard.append(h, p);
      analysisBody.appendChild(scoreCard);
    }

    evaluation.steps.forEach((step) => {
      const card = document.createElement('div');
      card.className = 'analysis-step';

      const h = document.createElement('h2');
      h.textContent = step.title;

      const p = document.createElement('p');
      p.textContent = step.text;

      card.append(h, p);

      if (step.math) {
        const mathEl = document.createElement('div');
        mathEl.className = 'analysis-math';
        mathEl.textContent = step.math;
        card.appendChild(mathEl);
      }

      analysisBody.appendChild(card);
    });

    const isPassed = Boolean(appState.levelResults[appState.currentLevelIdx]);
    analysisNextBtn.hidden = !isPassed;
    analysisNextBtn.textContent =
      appState.currentLevelIdx === LEVELS.length - 1
        ? 'Yakuniy natijani ko‘rish →'
        : 'Keyingi bosqich →';

    analysisDialog.showModal();
  }

  function advanceOrFinish() {
    if (appState.currentLevelIdx < LEVELS.length - 1) {
      loadLevel(appState.currentLevelIdx + 1);
    } else {
      showFinishSummary();
    }
  }

  function showFinishSummary() {
    recordCompletedRun();
    const totalScore = getTotalScore();
    const avgAccuracy = getAverageAccuracy();
    const totalAttempts = appState.levelResults.reduce((s, r) => s + (r ? r.attempts : 0), 0);

    finishSummaryGrid.innerHTML = '';
    const stats = [
      { label: 'Jami ball', value: `${totalScore}` },
      { label: 'O‘rtacha aniqlik', value: `${avgAccuracy}%` },
      { label: 'Umumiy urinishlar', value: `${totalAttempts} ta` }
    ];

    stats.forEach((st) => {
      const card = document.createElement('div');
      card.className = 'finish-stat-card';
      const lbl = document.createElement('span');
      lbl.className = 'finish-stat-label';
      lbl.textContent = st.label;
      const val = document.createElement('strong');
      val.className = 'finish-stat-value';
      val.textContent = st.value;
      card.append(lbl, val);
      finishSummaryGrid.appendChild(card);
    });

    finishBreakdown.innerHTML = '';
    LEVELS.forEach((lvl, i) => {
      const res = appState.levelResults[i];
      const row = document.createElement('div');
      row.className = 'finish-row';

      const name = document.createElement('span');
      name.textContent = `${lvl.id}-bosqich: ${lvl.title}`;

      const score = document.createElement('strong');
      score.textContent = res ? `${res.score} ball (${res.attempts} urinish)` : '—';

      row.append(name, score);
      finishBreakdown.appendChild(row);
    });

    finishDialog.showModal();
  }

  function startNewStudentSession() {
    finishDialog.close();
    appState.student = { name: '', group: '' };
    appState.currentLevelIdx = 0;
    appState.unlockedUpToIdx = 0;
    appState.levelResults = new Array(LEVELS.length).fill(null);
    appState.runSaved = false;
    appState.lastRunId = null;

    hudStudentName.textContent = 'Talaba kutilmoqda';
    hudStudentGroup.textContent = '—';
    hudScore.textContent = '0';

    registerForm.reset();
    playerNameInput.classList.remove('user-invalid-fallback', 'user-valid-fallback');
    playerGroupInput.classList.remove('user-invalid-fallback', 'user-valid-fallback');
    playerNameInput.setAttribute('aria-invalid', 'false');
    playerGroupInput.setAttribute('aria-invalid', 'false');

    loadLevel(0);
    registerDialog.showModal();
  }

  /* --------------------------------------------------------------------------
   * Event Wiring & Initialization
   * -------------------------------------------------------------------------- */
  function bindEvents() {
    missionForm.addEventListener('submit', (e) => {
      e.preventDefault();
      startSimulation();
    });

    btnRetry.addEventListener('click', () => {
      resetCurrentSimulation();
    });

    btnNext.addEventListener('click', () => {
      advanceOrFinish();
    });

    toggleVectors.addEventListener('change', () => {
      renderer.setShowVectors(toggleVectors.checked);
      renderer.render(appState.simState, LEVELS[appState.currentLevelIdx]);
    });

    btnSound.addEventListener('click', () => {
      const nextMuted = !AudioFX.isMuted();
      AudioFX.setMuted(nextMuted);
      btnSound.setAttribute('aria-pressed', String(!nextMuted));
      soundIcon.textContent = nextMuted ? '🔇' : '🔊';
      soundLabel.textContent = nextMuted ? 'Ovoz: O‘chirilgan' : 'Ovoz: Yoqilgan';
    });

    // Analysis Dialog Controls
    btnCloseAnalysis.addEventListener('click', () => analysisDialog.close());
    analysisRetryBtn.addEventListener('click', () => {
      analysisDialog.close();
      resetCurrentSimulation();
    });
    analysisNextBtn.addEventListener('click', () => {
      analysisDialog.close();
      advanceOrFinish();
    });

    // Leaderboard Dialog Controls
    btnLeaderboard.addEventListener('click', () => {
      renderLeaderboard();
      leaderboardDialog.showModal();
    });
    btnCloseLeaderboard.addEventListener('click', () => leaderboardDialog.close());
    btnCloseLeaderboardFooter.addEventListener('click', () => leaderboardDialog.close());

    btnClearLeaderboard.addEventListener('click', () => {
      confirmResetDialog.showModal();
    });

    confirmResetDialog.addEventListener('close', () => {
      const choice = confirmResetDialog.returnValue;
      confirmResetDialog.returnValue = '';
      if (choice === 'confirm') {
        saveLeaderboard([]);
        appState.lastRunId = null;
        renderLeaderboard();
      }
    });

    // Finish Dialog Controls
    btnCloseFinish.addEventListener('click', () => finishDialog.close());
    btnNewStudent.addEventListener('click', startNewStudentSession);
    btnFinishLeaderboard.addEventListener('click', () => {
      finishDialog.close();
      renderLeaderboard();
      leaderboardDialog.showModal();
    });

    // ResizeObserver for crisp high-DPI canvas on projectors/windows
    if ('ResizeObserver' in global) {
      const ro = new ResizeObserver(() => {
        renderer.resize();
        if (appState.simState) {
          renderer.render(appState.simState, LEVELS[appState.currentLevelIdx]);
        }
      });
      ro.observe(document.getElementById('canvas-frame'));
    } else {
      global.addEventListener('resize', () => {
        renderer.resize();
        if (appState.simState) {
          renderer.render(appState.simState, LEVELS[appState.currentLevelIdx]);
        }
      });
    }
  }

  function init() {
    setupLightDismissFallback();
    setupRegistrationValidation();
    bindEvents();
    loadLevel(0);
    registerDialog.showModal();
  }

  init();
})(window);
