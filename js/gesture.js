const GestureEngine = (() => {

  let hands = null;
  let camera = null;
  let onHandDetected = null;
  let onHandLost = null;
  let onResults = null;
  let handPresent = false;
  let onLastDotHit = null;
  let onDotHit = null;

  let currentNumberIdx = 0;
  let showGuideDots = false;

  let isTracking = false;
  let trackingStarted = false;
  let trackedPath = [];
  let nextDotIdx = 0;
  let lastIndexTip = null;
  const MIN_MOVE_DIST = 0.015;

  let hitDots = new Set();

  function init(videoEl, canvasEl, callbacks, options = {}) {
    onHandDetected = callbacks.onHandDetected || (() => { });
    onHandLost = callbacks.onHandLost || (() => { });
    onResults = callbacks.onResults || (() => { });
    showGuideDots = options.showGuideDots || false;

    canvasEl.width = canvasEl.offsetWidth || 640;
    canvasEl.height = canvasEl.offsetHeight || 480;

    hands = new Hands({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.6,
    });

    hands.onResults((results) => _handleResults(results, canvasEl));

    camera = new Camera(videoEl, {
      onFrame: async () => { await hands.send({ image: videoEl }); },
      width: 640, height: 480,
    });
    camera.start();
  }

  function stop() {
    if (camera) camera.stop();
    if (hands) hands.close();
  }

  function setCurrentNumber(idx) {
    currentNumberIdx = idx;
    hitDots = new Set();
    nextDotIdx = 0;
    trackingStarted = false;
    trackedPath = [];
    lastIndexTip = null;
  }

  function _handleResults(results, canvasEl) {
    const ctx = canvasEl.getContext('2d');
    ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);

    const detected = results.multiHandLandmarks && results.multiHandLandmarks.length > 0;

    if (detected !== handPresent) {
      handPresent = detected;
      if (detected) onHandDetected();
      else onHandLost();
    }

    if (!detected) {
      onResults({ detected: false });
      return;
    }

    const landmarks = results.multiHandLandmarks[0];
    const w = canvasEl.width;
    const h = canvasEl.height;

    if (showGuideDots) {
      _drawGuideDots(ctx, currentNumberIdx, landmarks[8], w, h);
    }

    _drawGuidePoints(ctx, landmarks, w, h);
    _drawSkeleton(ctx, landmarks, w, h);

    const tip = landmarks[8];
    _updatePath(tip);
    _drawTrace(ctx, w, h);

    onResults({
      detected: true,
      landmarks,
      indexTip: tip,
      path: [...trackedPath],
      hitDots: hitDots.size,
    });
  }

  function _drawGuideDots(ctx, numIdx, tip, w, h) {
    if (typeof NumberData === 'undefined') return;
    const guides = NumberData.getGuidePoints(numIdx);
    const tipScreenX = (1 - tip.x) * w;
    const tipScreenY = tip.y * h;
    const HIT_RADIUS = 60;

    guides.forEach((pt, i) => {
      const px = (1 - pt[0]) * w;
      const py = pt[1] * h;
      const isFirst = i === 0;
      const isLast = i === guides.length - 1;
      const wasHit = hitDots.has(i);
      const isNext = i === nextDotIdx;

      if (isTracking && i === nextDotIdx && !wasHit) {
        const dist = Math.hypot(tipScreenX - px, tipScreenY - py);
        if (dist < HIT_RADIUS) {
          hitDots.add(i);
          nextDotIdx++;

          if (typeof onDotHit === 'function') {
            onDotHit(hitDots.size);
          }

          if (isFirst) {
            trackingStarted = true;
            trackedPath = [];
            lastIndexTip = null;
          }

          if (isLast && typeof onLastDotHit === 'function') {
            setTimeout(() => onLastDotHit(), 100);
          }
        }
      }

      const outerR = isFirst ? 28 : (isLast ? 24 : 20);
      const innerR = isFirst ? 22 : (isLast ? 18 : 15);

      let strokeColor, fillColor;
      if (wasHit) {
        strokeColor = 'rgba(57,255,20,0.9)';
        fillColor = 'rgba(57,255,20,0.6)';
      } else if (isNext) {
        strokeColor = isFirst ? 'rgba(255,80,80,0.95)' : 'rgba(255,215,61,0.95)';
        fillColor = isFirst ? 'rgba(255,60,60,0.85)' : 'rgba(255,180,0,0.7)';
      } else {
        strokeColor = 'rgba(255,255,255,0.3)';
        fillColor = 'rgba(255,255,255,0.1)';
      }

      // Outer glow ring for next dot
      if (isNext && !wasHit) {
        ctx.beginPath();
        ctx.arc(px, py, outerR + 10, 0, Math.PI * 2);
        ctx.strokeStyle = strokeColor.replace('0.95', '0.25');
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(px, py, outerR, 0, Math.PI * 2);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = isNext ? 3 : 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px, py, innerR, 0, Math.PI * 2);
      ctx.fillStyle = fillColor;
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.font = isFirst ? 'bold 13px sans-serif' : 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(i + 1, px, py);

      if (isFirst && !wasHit) {
        ctx.fillStyle = 'rgba(255,80,80,0.95)';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText('MULAI', px, py - outerR - 8);
      }
      if (isLast && !wasHit && trackingStarted) {
        ctx.fillStyle = 'rgba(255,215,61,0.95)';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText('SELESAI', px, py - outerR - 8);
      }
    });
  }

  function _drawGuidePoints(ctx, landmarks, w, h) {
    ctx.save();
    landmarks.forEach((lm, i) => {
      const x = (1 - lm.x) * w;
      const y = lm.y * h;

      if (i === 8) {
        // Index fingertip — bright neon glow
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,240,255,0.15)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,240,255,0.9)';
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,210,200,0.75)';
        ctx.fill();
      }
    });
    ctx.restore();
  }

  const CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [5, 9], [9, 10], [10, 11], [11, 12],
    [9, 13], [13, 14], [14, 15], [15, 16],
    [13, 17], [17, 18], [18, 19], [19, 20],
    [0, 17], [0, 5]
  ];

  function _drawSkeleton(ctx, landmarks, w, h) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0,240,255,0.6)';
    ctx.lineWidth = 3;
    CONNECTIONS.forEach(([a, b]) => {
      ctx.beginPath();
      ctx.moveTo((1 - landmarks[a].x) * w, landmarks[a].y * h);
      ctx.lineTo((1 - landmarks[b].x) * w, landmarks[b].y * h);
      ctx.stroke();
    });
    ctx.restore();
  }

  function _updatePath(tip) {
    if (!isTracking || !trackingStarted) return;
    if (!lastIndexTip) {
      lastIndexTip = tip;
      trackedPath.push({ x: tip.x, y: tip.y });
      return;
    }
    const dx = tip.x - lastIndexTip.x;
    const dy = tip.y - lastIndexTip.y;
    if (Math.sqrt(dx * dx + dy * dy) > MIN_MOVE_DIST) {
      trackedPath.push({ x: tip.x, y: tip.y });
      lastIndexTip = tip;
    }
  }

  function _drawTrace(ctx, w, h) {
    if (trackedPath.length < 2) return;

    // Glowing trail effect
    ctx.save();
    ctx.strokeStyle = 'rgba(255,215,61,0.25)';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo((1 - trackedPath[0].x) * w, trackedPath[0].y * h);
    for (let i = 1; i < trackedPath.length; i++) {
      ctx.lineTo((1 - trackedPath[i].x) * w, trackedPath[i].y * h);
    }
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo((1 - trackedPath[0].x) * w, trackedPath[0].y * h);
    for (let i = 1; i < trackedPath.length; i++) {
      ctx.lineTo((1 - trackedPath[i].x) * w, trackedPath[i].y * h);
    }
    ctx.strokeStyle = 'rgba(255,215,61,0.9)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function startTracking() {
    isTracking = true;
    trackingStarted = false;
    trackedPath = [];
    lastIndexTip = null;
    hitDots = new Set();
    nextDotIdx = 0;
  }

  function stopTracking() { isTracking = false; }

  function clearPath() {
    trackedPath = [];
    lastIndexTip = null;
    hitDots = new Set();
    trackingStarted = false;
    nextDotIdx = 0;
  }

  function analyzePath(numberIdx) {
    const guides = NumberData.getGuidePoints(numberIdx);
    const totalDots = guides.length;
    const dotScore = totalDots > 0 ? hitDots.size / totalDots : 0;

    if (trackedPath.length < 8) return dotScore * 0.6;

    const path = trackedPath;
    const xs = path.map(p => p.x);
    const ys = path.map(p => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const rangeX = maxX - minX || 0.001;
    const rangeY = maxY - minY || 0.001;
    const norm = path.map(p => ({
      x: (p.x - minX) / rangeX,
      y: (p.y - minY) / rangeY,
    }));

    if (rangeX < 0.08 && rangeY < 0.08) return Math.max(0.1, dotScore * 0.6);

    let geoScore = 0;
    switch (numberIdx) {
      case 0: geoScore = _scoreOval(norm); break;
      case 1: geoScore = _scoreLine(norm); break;
      case 2: geoScore = _scoreTwo(norm); break;
      case 3: geoScore = _scoreThree(norm); break;
      case 4: geoScore = _scoreFour(norm); break;
      case 5: geoScore = _scoreFive(norm); break;
      case 6: geoScore = _scoreSix(norm); break;
      case 7: geoScore = _scoreSeven(norm); break;
      case 8: geoScore = _scoreEight(norm); break;
      case 9: geoScore = _scoreNine(norm); break;
      default: geoScore = 0.5;
    }

    const final = dotScore * 0.6 + geoScore * 0.4;
    return Math.min(final, 1);
  }

  function _pathLength(pts) {
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      len += Math.sqrt(dx * dx + dy * dy);
    }
    return len;
  }
  function _centroid(pts) {
    return {
      cx: pts.reduce((s, p) => s + p.x, 0) / pts.length,
      cy: pts.reduce((s, p) => s + p.y, 0) / pts.length,
    };
  }
  function _isCircular(norm) {
    const s = norm[0], e = norm[norm.length - 1];
    return Math.sqrt((s.x - e.x) ** 2 + (s.y - e.y) ** 2) < 0.3;
  }
  function _overallVertical(norm) {
    const fq = norm.slice(0, Math.floor(norm.length * 0.25));
    const lq = norm.slice(Math.floor(norm.length * 0.75));
    return (lq.reduce((s, p) => s + p.y, 0) / lq.length) - (fq.reduce((s, p) => s + p.y, 0) / fq.length);
  }
  function _overallHorizontal(norm) {
    const fq = norm.slice(0, Math.floor(norm.length * 0.25));
    const lq = norm.slice(Math.floor(norm.length * 0.75));
    return (lq.reduce((s, p) => s + p.x, 0) / lq.length) - (fq.reduce((s, p) => s + p.x, 0) / fq.length);
  }
  function _scoreOval(norm) {
    let score = 0;
    if (_isCircular(norm)) score += 0.5;
    const { cx, cy } = _centroid(norm);
    const avg = norm.reduce((s, p) => s + Math.sqrt((p.x - cx) ** 2 + (p.y - cy) ** 2), 0) / norm.length;
    if (avg > 0.2 && avg < 0.55) score += 0.35;
    if (norm.length > 10) score += 0.15;
    if (_pathLength(norm) < 0.8) score *= 0.5;
    return Math.min(score, 1);
  }
  function _scoreLine(norm) {
    const xs = norm.map(p => p.x);
    const xr = Math.max(...xs) - Math.min(...xs);
    let score = 0;
    if (xr < 0.4) score += 0.4;
    if (_overallVertical(norm) > 0.3) score += 0.5;
    if (norm.length > 5) score += 0.1;
    if (xr > 0.6) score -= 0.3;
    return Math.max(0, Math.min(score, 1));
  }
  function _scoreTwo(norm) {
    let score = 0;
    const start = norm[0], end = norm[norm.length - 1];
    if (_overallVertical(norm) > 0.2) score += 0.3;
    if (end.x > start.x - 0.2) score += 0.35;
    if (end.y > start.y) score += 0.2;
    if (norm.length > 10) score += 0.15;
    if (Math.abs(_overallHorizontal(norm)) < 0.05) score -= 0.2;
    return Math.max(0, Math.min(score, 1));
  }
  function _scoreThree(norm) {
    let score = 0;
    const xs = norm.map(p => p.x);
    if (Math.max(...xs) > 0.6) score += 0.4;
    if (xs.reduce((a, b) => a + b, 0) / xs.length > 0.4) score += 0.3;
    if (_overallVertical(norm) > 0.3) score += 0.3;
    if (_isCircular(norm)) score -= 0.3;
    return Math.max(0, Math.min(score, 1));
  }
  function _scoreFour(norm) {
    let score = 0;
    if (_overallVertical(norm) > 0.4) score += 0.4;
    const mid = Math.floor(norm.length / 2);
    const h0 = _overallHorizontal(norm.slice(0, mid));
    const h1 = _overallHorizontal(norm.slice(mid));
    if (Math.abs(h0) > 0.1 && Math.abs(h1) < Math.abs(h0)) score += 0.4;
    if (norm.length > 8) score += 0.2;
    return Math.min(score, 1);
  }
  function _scoreFive(norm) {
    let score = 0;
    const start = norm[0], end = norm[norm.length - 1];
    if (start.x > 0.3) score += 0.2;
    if (_overallVertical(norm) > 0.3) score += 0.4;
    if (end.x < start.x + 0.3) score += 0.3;
    if (norm.length > 8) score += 0.1;
    return Math.min(score, 1);
  }
  function _scoreSix(norm) {
    let score = 0;
    if (_isCircular(norm)) score += 0.5;
    if (_overallVertical(norm) > 0.2) score += 0.3;
    if (norm.length > 15) score += 0.2;
    if (_pathLength(norm) < 1.0) score *= 0.6;
    return Math.min(score, 1);
  }
  function _scoreSeven(norm) {
    let score = 0;
    const first = norm.slice(0, Math.floor(norm.length * 0.3));
    const rest = norm.slice(Math.floor(norm.length * 0.3));
    const h0 = _overallHorizontal(first);
    if (h0 > 0.3) score += 0.35;
    if (_overallVertical(rest) > 0.4) score += 0.35;
    if (_overallHorizontal(rest) < 0) score += 0.2;
    if (norm.length > 6) score += 0.1;
    if (h0 < 0.1) score -= 0.25;
    return Math.max(0, Math.min(score, 1));
  }
  function _scoreEight(norm) {
    let score = 0;
    if (_pathLength(norm) > 1.5) score += 0.4;
    if (_isCircular(norm)) score += 0.3;
    if (norm.length > 20) score += 0.3;
    return Math.min(score, 1);
  }
  function _scoreNine(norm) {
    let score = 0;
    const loopEnd = norm[Math.floor(norm.length * 0.65)];
    const loopStart = norm[0];
    if (Math.hypot(loopEnd.x - loopStart.x, loopEnd.y - loopStart.y) < 0.35) score += 0.4;
    const lastQ = norm.slice(Math.floor(norm.length * 0.6));
    if (_overallVertical(lastQ) > 0.3) score += 0.4;
    if (norm.length > 15) score += 0.2;
    return Math.min(score, 1);
  }

  return {
    init,
    stop,
    setCurrentNumber,
    startTracking,
    stopTracking,
    clearPath,
    analyzePath,
    getPath: () => [...trackedPath],
    getHitCount: () => hitDots.size,
    setOnLastDotHit: (fn) => { onLastDotHit = fn; },
    setOnDotHit: (fn) => { onDotHit = fn; },
  };
})();
