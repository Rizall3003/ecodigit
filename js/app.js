(function () {
  'use strict';

  // ── Constants ──────────────────────────────────────────────────────────
  const TOTAL_NUMBERS = 10;
  const FEEDBACK_DURATION = 500;
  const TRACKING_WINDOW = 20000;

  // ── State ──────────────────────────────────────────────────────────────
  let currentNumber = 0;
  let score = 0;
  let phase = 'idle';
  let trackingTimer = null;
  let currentAnimId = null;
  let completedNumbers = [];

  // ── DOM refs ────────────────────────────────────────────────────────────
  const screens = {
    welcome: document.getElementById('screen-welcome'),
    setup: document.getElementById('screen-setup'),
    learn: document.getElementById('screen-learn'),
    finish: document.getElementById('screen-finish'),
  };

  const els = {
    btnStart: document.getElementById('btn-start'),
    btnReady: document.getElementById('btn-ready'),
    btnReplay: document.getElementById('btn-replay'),
    setupVideo: document.getElementById('setup-video'),
    setupCanvas: document.getElementById('setup-canvas'),
    setupStatus: document.getElementById('setup-status'),
    learnVideo: document.getElementById('learn-video'),
    learnCanvas: document.getElementById('learn-canvas'),
    progressBar: document.getElementById('progress-bar'),
    progressText: document.getElementById('progress-text'),
    scoreBadge: document.getElementById('score-badge'),
    bigNumber: document.getElementById('big-number'),
    numberLabel: document.getElementById('number-label'),
    animCanvas: document.getElementById('anim-canvas'),
    flashRed: document.getElementById('flash-red'),
    flashGreen: document.getElementById('flash-green'),
    accValue: document.getElementById('acc-value'),
    feedbackOverlay: document.getElementById('feedback-overlay'),
    feedbackEmoji: document.getElementById('feedback-emoji'),
    feedbackText: document.getElementById('feedback-text'),
    confettiCanvas: document.getElementById('confetti-canvas'),
    finishConfetti: document.getElementById('finish-confetti'),
    finishScore: document.getElementById('finish-score'),
    btnPrev: document.getElementById('btn-prev'),
    btnNext: document.getElementById('btn-next'),
    directionHint: document.getElementById('direction-hint'),
  };

  // ── Screen transitions ──────────────────────────────────────────────────
  function showScreen(name) {
    Object.entries(screens).forEach(([k, el]) => {
      el.classList.remove('active');
      el.style.display = 'none';
    });
    screens[name].style.display = 'flex';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        screens[name].classList.add('active');
        screens[name].style.opacity = '1';
      });
    });
  }

  // ── Welcome Screen ──────────────────────────────────────────────────────
  els.btnStart.addEventListener('click', () => {
    AudioManager.getCtx();
    showScreen('setup');
    initSetupCamera();
  });

  // ── Setup Screen ────────────────────────────────────────────────────────
  function initSetupCamera() {
    GestureEngine.init(els.setupVideo, els.setupCanvas, {
      onHandDetected: () => {
        els.setupStatus.textContent = '✅ Tangan terdeteksi!';
        els.setupStatus.classList.add('detected');
        els.btnReady.disabled = false;
        els.btnReady.classList.add('pulse-ready');
      },
      onHandLost: () => {
        els.setupStatus.textContent = '⏳ Mencari tangan...';
        els.setupStatus.classList.remove('detected');
        els.btnReady.disabled = true;
        els.btnReady.classList.remove('pulse-ready');
      },
      onResults: () => { },
    });
  }

  els.btnReady.addEventListener('click', () => {
    AudioManager.startBgMusic();
    currentNumber = 0;
    score = 0;
    completedNumbers = [];
    GestureEngine.stop();
    setTimeout(() => startLearnScreen(), 500);
  });

  // ── Learn Screen ─────────────────────────────────────────────────────────
  function startLearnScreen() {
    showScreen('learn');
    ConfettiManager.init(els.confettiCanvas);

    GestureEngine.init(els.learnVideo, els.learnCanvas, {
      onHandDetected: () => { },
      onHandLost: () => { },
      onResults: (res) => {
        if (phase === 'tracking' && res.detected) { }
      },
    }, { showGuideDots: true });

    GestureEngine.setOnLastDotHit(() => {
      if (phase === 'tracking') {
        clearTimeout(trackingTimer);
        finishAttempt();
      }
    });

    GestureEngine.setOnDotHit((hitCount) => {
      const total = NumberData.getGuidePoints(currentNumber).length;
      const pct = Math.round((hitCount / total) * 100);
      els.accValue.textContent = pct + '%';
      els.accValue.style.color = pct >= 50 ? '#39FF14' : '#FFD93D';
      // Subtle dot hit sound
      try { AudioManager.playDotHit(); } catch (e) { }
    });

    loadNumber(currentNumber);
  }

  // ── Load Number ───────────────────────────────────────────────────────────
  function loadNumber(n) {
    const data = NumberData.list[n];
    phase = 'tutorial';

    els.btnPrev.disabled = (n === 0);
    els.btnNext.disabled = (n === TOTAL_NUMBERS - 1);

    GestureEngine.setCurrentNumber(n);

    const pct = ((n + 1) / TOTAL_NUMBERS) * 100;
    els.progressBar.style.width = pct + '%';
    els.progressText.textContent = `${n + 1}/${TOTAL_NUMBERS}`;
    els.scoreBadge.textContent = '⭐ ' + score;

    els.bigNumber.textContent = String(n);
    els.bigNumber.style.color = data.color;
    els.bigNumber.style.textShadow = `0 0 40px ${data.color}88, 0 0 80px ${data.color}44`;
    els.bigNumber.style.animation = 'none';
    requestAnimationFrame(() => els.bigNumber.style.animation = '');
    els.numberLabel.textContent = data.name;

    if (els.directionHint) {
      els.directionHint.textContent = data.direction;
    }

    els.accValue.textContent = '-';
    els.accValue.style.color = '';

    setTimeout(() => drawNumberAnimation(n), 100);
    setTimeout(() => { AudioManager.announceNumber(n); }, 300);
    setTimeout(() => {
      phase = 'waiting';
      startAttempt();
    }, 2500);
  }

  // ── Animasi Canvas ────────────────────────────────────────────────────────
  function drawNumberAnimation(n) {
    const canvas = els.animCanvas;
    const ctx = canvas.getContext('2d');

    canvas.width = canvas.offsetWidth || 200;
    canvas.height = canvas.offsetHeight || 200;

    const W = canvas.width;
    const H = canvas.height;
    const data = NumberData.list[n];
    const pts = data.strokes[0];

    if (!pts || pts.length < 2) return;

    if (currentAnimId) {
      cancelAnimationFrame(currentAnimId);
      clearTimeout(currentAnimId);
      currentAnimId = null;
    }

    let ptIdx = 0;

    function drawFrame() {
      ctx.clearRect(0, 0, W, H);

      // Ghost full path
      ctx.beginPath();
      ctx.moveTo((1 - pts[0][0]) * W, pts[0][1] * H);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo((1 - pts[i][0]) * W, pts[i][1] * H);
      }
      ctx.strokeStyle = data.color;
      ctx.globalAlpha = 0.12;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Drawn portion with glow
      if (ptIdx > 0) {
        // Glow layer
        ctx.beginPath();
        ctx.moveTo((1 - pts[0][0]) * W, pts[0][1] * H);
        for (let i = 1; i <= ptIdx && i < pts.length; i++) {
          ctx.lineTo((1 - pts[i][0]) * W, pts[i][1] * H);
        }
        ctx.strokeStyle = data.color;
        ctx.globalAlpha = 0.3;
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Core line
        ctx.beginPath();
        ctx.moveTo((1 - pts[0][0]) * W, pts[0][1] * H);
        for (let i = 1; i <= ptIdx && i < pts.length; i++) {
          ctx.lineTo((1 - pts[i][0]) * W, pts[i][1] * H);
        }
        ctx.strokeStyle = data.color;
        ctx.globalAlpha = 1;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }

      // Start dot (green)
      ctx.beginPath();
      ctx.arc((1 - pts[0][0]) * W, pts[0][1] * H, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#39FF14';
      ctx.globalAlpha = 1;
      ctx.fill();

      // Arrow at current position
      if (ptIdx > 0 && ptIdx < pts.length) {
        const p1 = pts[ptIdx - 1];
        const p2 = pts[ptIdx];
        drawArrow(
          ctx,
          (1 - p1[0]) * W, p1[1] * H,
          (1 - p2[0]) * W, p2[1] * H,
          data.color
        );
      }

      // Moving dot
      if (ptIdx < pts.length) {
        ctx.beginPath();
        ctx.arc((1 - pts[ptIdx][0]) * W, pts[ptIdx][1] * H, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.95;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ptIdx++;

      if (ptIdx < pts.length) {
        currentAnimId = setTimeout(() => { currentAnimId = requestAnimationFrame(drawFrame); }, 60);
      } else {
        currentAnimId = setTimeout(() => {
          ptIdx = 0;
          currentAnimId = requestAnimationFrame(drawFrame);
        }, 1000);
      }
    }

    drawFrame();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const len = 12;
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - len * Math.cos(angle - 0.5), y2 - len * Math.sin(angle - 0.5));
    ctx.lineTo(x2 - len * Math.cos(angle + 0.5), y2 - len * Math.sin(angle + 0.5));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ── Attempt ───────────────────────────────────────────────────────────────
  function startAttempt() {
    if (phase !== 'waiting') return;
    phase = 'tracking';
    GestureEngine.startTracking();

    trackingTimer = setTimeout(() => {
      finishAttempt();
    }, TRACKING_WINDOW);
  }

  function finishAttempt() {
    clearTimeout(trackingTimer);
    GestureEngine.stopTracking();
    phase = 'feedback';

    const total = NumberData.getGuidePoints(currentNumber).length;
    const hitCount = GestureEngine.getHitCount();
    const dotPct = total > 0 ? hitCount / total : 0;
    const correct = dotPct >= 1.0;

    els.accValue.textContent = Math.round(dotPct * 100) + '%';
    els.accValue.style.color = correct ? '#39FF14' : '#FF4757';

    if (correct) {
      if (!completedNumbers.includes(currentNumber)) {
        completedNumbers.push(currentNumber);
        score += 10;
      }
      els.scoreBadge.textContent = '⭐ ' + score;
      showCorrectFeedback();
      setTimeout(() => {
        hideOverlay();
        if (currentNumber < TOTAL_NUMBERS - 1) {
          currentNumber++;
          loadNumber(currentNumber);
        } else {
          showFinish();
        }
      }, FEEDBACK_DURATION + 500);
    } else {
      showWrongFeedback();
      setTimeout(() => {
        hideOverlay();
        GestureEngine.clearPath();
        phase = 'waiting';
        setTimeout(startAttempt, 600);
      }, FEEDBACK_DURATION);
    }
  }

  // ── Feedback ──────────────────────────────────────────────────────────────
  function showCorrectFeedback() {
    els.flashGreen.classList.add('show');
    setTimeout(() => els.flashGreen.classList.remove('show'), 400);
    AudioManager.playSuccess();
    AudioManager.announceCorrect(currentNumber);
    ConfettiManager.startCenter(120);
    els.feedbackEmoji.textContent = '🎉';
    els.feedbackText.textContent = `Hebat! Angka ${currentNumber}!`;
    els.feedbackOverlay.classList.remove('hidden');
  }

  function showWrongFeedback() {
    els.flashRed.classList.add('show');
    setTimeout(() => els.flashRed.classList.remove('show'), 600);
    AudioManager.playWrong();
    AudioManager.announceWrong();
    els.feedbackEmoji.textContent = '❌';
    els.feedbackText.textContent = 'Coba lagi!';
    els.feedbackOverlay.classList.remove('hidden');
  }

  function hideOverlay() {
    els.feedbackOverlay.classList.add('hidden');
  }

  // ── Finish screen ─────────────────────────────────────────────────────────
  function showFinish() {
    AudioManager.stopBgMusic();
    AudioManager.playFinish();
    setTimeout(() => AudioManager.announceCongrats(), 500);
    els.finishScore.textContent = `Skor kamu: ${score} poin! 🌟`;

    const finishNumbers = document.querySelector('.finish-numbers');
    if (finishNumbers) {
      finishNumbers.innerHTML = '';
      const sorted = [...completedNumbers].sort((a, b) => a - b);
      sorted.forEach((n, idx) => {
        const span = document.createElement('span');
        span.textContent = String(n);
        span.style.color = NumberData.list[n].color;
        span.style.borderColor = NumberData.list[n].color + '66';
        span.style.boxShadow = `0 0 12px ${NumberData.list[n].color}55`;
        span.style.animationDelay = `${idx * 0.1}s`;
        finishNumbers.appendChild(span);
      });
    }

    showScreen('finish');
    ConfettiManager.init(els.finishConfetti);
    setTimeout(() => ConfettiManager.startCenter(200), 300);
  }

  // ── Replay ────────────────────────────────────────────────────────────────
  els.btnReplay.addEventListener('click', () => {
    try { ConfettiManager.stop(); } catch (e) { }

    currentNumber = 0;
    score = 0;
    phase = 'idle';
    completedNumbers = [];

    try { AudioManager.stopBgMusic(); } catch (e) { }
    try { GestureEngine.stop(); } catch (e) { }

    setTimeout(() => {
      try { AudioManager.startBgMusic(); } catch (e) { }
      startLearnScreen();
    }, 500);
  });

  // ── Nav buttons ───────────────────────────────────────────────────────────
  els.btnNext.addEventListener('click', () => {
    if (currentNumber >= TOTAL_NUMBERS - 1) return;
    clearTimeout(trackingTimer);
    GestureEngine.stopTracking();
    GestureEngine.clearPath();
    hideOverlay();
    phase = 'waiting';
    currentNumber++;
    loadNumber(currentNumber);
  });

  els.btnPrev && els.btnPrev.addEventListener('click', () => {
    if (currentNumber <= 0) return;
    clearTimeout(trackingTimer);
    GestureEngine.stopTracking();
    GestureEngine.clearPath();
    hideOverlay();
    phase = 'waiting';
    currentNumber--;
    loadNumber(currentNumber);
  });

})();
