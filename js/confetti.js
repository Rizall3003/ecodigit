const ConfettiManager = (() => {
  const COLORS = ['#FFD93D', '#FF6B35', '#FF6B9D', '#A855F7', '#4ECDC4', '#95E06C', '#FF4757', '#FFA502', '#00F0FF', '#BD00FF'];
  let particles = [];
  let animId = null;
  let canvas, ctx;

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  function resize() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function createParticle(x, y) {
    return {
      x: x !== undefined ? x : canvas.width / 2,
      y: y !== undefined ? y : canvas.height / 3,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 1) * 16 - 5,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      size: Math.random() * 10 + 5,
      rot: Math.random() * Math.PI * 2,
      rotV: (Math.random() - 0.5) * 0.3,
      alpha: 1,
      shape: Math.random() > 0.5 ? 'rect' : 'circle',
    };
  }

  function startCenter(count, x, y) {
    if (!canvas) return;
    if (animId) cancelAnimationFrame(animId);
    const cx = x !== undefined ? x : canvas.width / 2;
    const cy = y !== undefined ? y : canvas.height / 3;
    for (let i = 0; i < (count || 80); i++) {
      particles.push(createParticle(cx, cy));
    }
    animate();
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter(p => p.alpha > 0.02);

    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.45; // gravity
      p.vx *= 0.99;
      p.rot += p.rotV;
      p.alpha -= 0.013;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;

      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    if (particles.length > 0) {
      animId = requestAnimationFrame(animate);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      animId = null;
    }
  }

  function stop() {
    if (animId) cancelAnimationFrame(animId);
    animId = null;
    particles = [];
    if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  return { init, startCenter, stop };
})();
