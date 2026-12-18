(() => {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const fillEl = document.getElementById('progress-fill');
  const timeEl = document.getElementById('time-left');
  const runLabel = document.getElementById('run-label');
  const overlay = document.getElementById('overlay');
  const overlayKicker = document.getElementById('overlay-kicker');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayCopy = document.getElementById('overlay-copy');
  const overlayHint = document.getElementById('overlay-hint');
  const actionButton = document.getElementById('main-action');
  const actionText = actionButton.querySelector('span');
  const restartButton = document.getElementById('restart');
  const pauseButton = document.getElementById('pause-control');
  const pips = [...document.querySelectorAll('#pips i')];

  const W = 960;
  const H = 600;
  const RUN_LENGTH = 60;
  const RUN_TIME_EPSILON = 1e-9;
  const laneBottom = [325, 480, 635];
  const laneTop = [423, 480, 537];
  const state = {
    mode: 'ready', elapsed: 0, score: 0, cachesCollected: 0, best: loadBest(), integrity: 3,
    lane: 1, playerX: laneBottom[1], objects: [], particles: [],
    spawnIn: 0.55, invulnerable: 0, shake: 0, lastFrame: 0, ambient: 0,
    stars: Array.from({ length: 76 }, (_, i) => ({
      x: ((i * 137.53) % W), y: ((i * 79.71) % H), size: 0.5 + ((i * 13) % 13) / 10,
      alpha: 0.18 + ((i * 7) % 8) / 14, drift: 5 + ((i * 11) % 18)
    }))
  };

  const reducedMotionQuery = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let prefersReducedMotion = Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  function applyMotionPreference(event) {
    prefersReducedMotion = Boolean(event.matches);
    if (prefersReducedMotion) {
      state.particles.length = 0;
      state.shake = 0;
    }
  }
  if (reducedMotionQuery) {
    if (typeof reducedMotionQuery.addEventListener === 'function') reducedMotionQuery.addEventListener('change', applyMotionPreference);
    else if (typeof reducedMotionQuery.addListener === 'function') reducedMotionQuery.addListener(applyMotionPreference);
  }

  function loadBest() {
    try { return Math.max(0, Number(localStorage.getItem('riftRunnerBest')) || 0); }
    catch (_) { return 0; }
  }
  function saveBest(value) {
    try { localStorage.setItem('riftRunnerBest', String(value)); } catch (_) { /* Local file storage may be disabled. */ }
  }
  function formatScore(value) { return String(Math.floor(value)).padStart(6, '0'); }
  function cacheSummary(count) { return `${count} energy ${count === 1 ? 'cache' : 'caches'}`; }
  function updateHud() {
    scoreEl.textContent = formatScore(state.score);
    bestEl.textContent = formatScore(state.best);
    const left = Math.max(0, Math.ceil(RUN_LENGTH - state.elapsed));
    timeEl.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    fillEl.style.width = `${Math.min(100, state.elapsed / RUN_LENGTH * 100)}%`;
    pips.forEach((pip, i) => pip.classList.toggle('off', i >= state.integrity));
  }
  function setOverlay({ kicker, title, copy, button, hint }) {
    overlayKicker.textContent = kicker;
    overlayTitle.innerHTML = title;
    overlayCopy.textContent = copy;
    actionText.textContent = button;
    overlayHint.textContent = hint;
    overlay.classList.remove('hidden');
    actionButton.focus({ preventScroll: true });
  }
  function beginRun() {
    state.mode = 'playing';
    state.elapsed = 0;
    state.score = 0;
    state.cachesCollected = 0;
    state.integrity = 3;
    state.lane = 1;
    state.playerX = laneBottom[1];
    state.objects = [];
    state.particles = [];
    state.spawnIn = 0.8;
    state.invulnerable = 0;
    state.shake = 0;
    state.lastFrame = performance.now();
    overlay.classList.add('hidden');
    runLabel.textContent = 'RIFT STABILITY: ACTIVE';
    pauseButton.setAttribute('aria-label', 'Pause run');
    updateHud();
  }
  function pauseRun() {
    if (state.mode !== 'playing') return;
    state.mode = 'paused';
    runLabel.textContent = 'RUN PAUSED';
    pauseButton.setAttribute('aria-label', 'Resume run');
    setOverlay({
      kicker: 'TIME SUSPENDED', title: 'Catch your<br><em>breath.</em>',
      copy: 'The rift will hold. Your run is paused exactly where you left it.',
      button: 'RESUME RUN', hint: 'Press SPACE or ESC to resume'
    });
  }
  function resumeRun() {
    if (state.mode !== 'paused') return;
    state.mode = 'playing';
    state.lastFrame = performance.now();
    runLabel.textContent = 'RIFT STABILITY: ACTIVE';
    pauseButton.setAttribute('aria-label', 'Pause run');
    overlay.classList.add('hidden');
  }
  function endRun(cleared) {
    state.mode = 'finished';
    state.best = Math.max(state.best, Math.floor(state.score));
    saveBest(state.best);
    updateHud();
    runLabel.textContent = cleared ? 'RIFT CROSSED' : 'SIGNAL LOST';
    pauseButton.setAttribute('aria-label', 'Pause run');
    setOverlay(cleared ? {
      kicker: 'SIGNAL ACQUIRED', title: 'You made it<br><em>through.</em>',
      copy: `Rift crossed. You collected ${cacheSummary(state.cachesCollected)} and scored ${formatScore(state.score)}. Ready for one more?`,
      button: 'RUN AGAIN', hint: 'Press R to jump straight back in'
    } : {
      kicker: 'RUN OVER', title: 'The rift<br><em>closed in.</em>',
      copy: `Three impacts. You scored ${formatScore(state.score)} and collected ${cacheSummary(state.cachesCollected)}. The signal is still out there.`,
      button: 'TRY AGAIN', hint: 'Press R to jump straight back in'
    });
  }
  function changeLane(direction) {
    if (state.mode !== 'playing') return;
    state.lane = Math.max(0, Math.min(2, state.lane + direction));
  }
  function handleAction() {
    if (state.mode === 'ready' || state.mode === 'finished') beginRun();
    else if (state.mode === 'paused') resumeRun();
  }

  actionButton.addEventListener('click', handleAction);
  restartButton.addEventListener('click', beginRun);
  document.getElementById('left-control').addEventListener('click', () => changeLane(-1));
  document.getElementById('right-control').addEventListener('click', () => changeLane(1));
  pauseButton.addEventListener('click', () => {
    if (state.mode === 'playing') pauseRun();
    else if (state.mode === 'paused') resumeRun();
    else if (state.mode === 'ready') beginRun();
  });
  document.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (['arrowleft', 'arrowright', ' ', 'arrowup', 'arrowdown'].includes(key)) event.preventDefault();
    if (key === 'arrowleft' || key === 'a') changeLane(-1);
    else if (key === 'arrowright' || key === 'd') changeLane(1);
    else if (key === ' ') {
      if (state.mode === 'playing') pauseRun();
      else if (state.mode === 'paused') resumeRun();
      else if (state.mode === 'ready') beginRun();
    } else if (key === 'escape') {
      if (state.mode === 'playing') pauseRun();
      else if (state.mode === 'paused') resumeRun();
    } else if (key === 'r') beginRun();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.mode === 'playing') pauseRun();
  });

  function project(lane, depth) {
    const t = Math.max(0, Math.min(1, depth));
    return { x: laneTop[lane] + (laneBottom[lane] - laneTop[lane]) * t, y: 146 + 452 * t, scale: 0.25 + t * 0.9 };
  }
  function spawnObject() {
    const type = Math.random() < 0.37 ? 'energy' : 'shard';
    const lane = Math.floor(Math.random() * 3);
    state.objects.push({ lane, type, z: 0, checked: false, spin: Math.random() * Math.PI * 2 });
  }
  function burst(x, y, color, amount = 12) {
    if (prefersReducedMotion) return;
    for (let i = 0; i < amount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 155;
      state.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .4 + Math.random() * .45, max: .85, color, size: 1.5 + Math.random() * 3 });
    }
  }
  function update(dt) {
    if (!prefersReducedMotion) state.ambient += dt;
    if (state.mode !== 'playing') return;
    state.elapsed += dt;
    state.score += dt * 8;
    state.invulnerable = Math.max(0, state.invulnerable - dt);
    state.shake = prefersReducedMotion ? 0 : Math.max(0, state.shake - dt * 18);
    state.playerX += (laneBottom[state.lane] - state.playerX) * Math.min(1, dt * 13);

    const difficulty = Math.min(1, state.elapsed / RUN_LENGTH);
    const speed = .34 + difficulty * .20;
    state.spawnIn -= dt;
    if (state.spawnIn <= 0) {
      spawnObject();
      state.spawnIn = Math.max(.62, .99 - difficulty * .22 + Math.random() * .24);
    }
    for (const item of state.objects) {
      item.z += speed * dt;
      if (!item.checked && item.z >= .88) {
        item.checked = true;
        if (item.lane === state.lane && item.z < 1.02) {
          const point = project(item.lane, 1);
          if (item.type === 'energy') {
            state.score += 125;
            state.cachesCollected += 1;
            burst(point.x, 500, '#55f0e0', 14);
          } else if (state.invulnerable <= 0) {
            state.integrity -= 1;
            state.invulnerable = 1.1;
            state.shake = prefersReducedMotion ? 0 : 8;
            burst(point.x, 500, '#ff557c', 18);
          }
        }
      }
    }
    state.objects = state.objects.filter(item => item.z < 1.14);
    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= Math.pow(.12, dt);
      particle.vy *= Math.pow(.12, dt);
      particle.life -= dt;
    }
    state.particles = state.particles.filter(p => p.life > 0);
    if (state.integrity <= 0) endRun(false);
    else if (state.elapsed >= RUN_LENGTH - RUN_TIME_EPSILON) {
      state.score += (RUN_LENGTH - state.elapsed) * 8;
      state.elapsed = RUN_LENGTH;
      endRun(true);
    }
    updateHud();
  }

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#090b18'); sky.addColorStop(.44, '#11112a'); sky.addColorStop(1, '#090a17');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    for (const star of state.stars) {
      const y = (star.y + state.ambient * star.drift) % H;
      ctx.globalAlpha = star.alpha * (.7 + .3 * Math.sin(state.ambient * 2 + star.x));
      ctx.fillStyle = star.size > 1.25 ? '#c9d2ff' : '#7d86b4';
      ctx.fillRect(star.x, y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    const glow = ctx.createRadialGradient(480, 151, 8, 480, 175, 245);
    glow.addColorStop(0, '#8870ff37'); glow.addColorStop(.46, '#724dca17'); glow.addColorStop(1, '#090a1700');
    ctx.fillStyle = glow; ctx.fillRect(150, 0, 660, 420);
    // Rift portal silhouette
    ctx.save();
    ctx.translate(480, 142);
    ctx.scale(1, .77);
    ctx.beginPath(); ctx.ellipse(0, 0, 101, 137, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#a58aff'; ctx.lineWidth = 3; ctx.shadowColor = '#a889ff'; ctx.shadowBlur = 28; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 84, 118, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#55f0e0'; ctx.lineWidth = 1; ctx.shadowColor = '#55f0e0'; ctx.shadowBlur = 19; ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#090b18c9'; ctx.beginPath(); ctx.ellipse(480, 150, 79, 114, 0, 0, Math.PI * 2); ctx.fill();
    const core = ctx.createRadialGradient(480, 140, 0, 480, 140, 93);
    core.addColorStop(0, '#55f0e01c'); core.addColorStop(1, '#a889ff00');
    ctx.fillStyle = core; ctx.fillRect(365, 20, 230, 250);
  }
  function drawTrack() {
    const floor = ctx.createLinearGradient(0, 140, 0, H);
    floor.addColorStop(0, '#15152d'); floor.addColorStop(1, '#101120');
    ctx.beginPath(); ctx.moveTo(414, 146); ctx.lineTo(546, 146); ctx.lineTo(793, 600); ctx.lineTo(167, 600); ctx.closePath(); ctx.fillStyle = floor; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.moveTo(414, 146); ctx.lineTo(546, 146); ctx.lineTo(793, 600); ctx.lineTo(167, 600); ctx.closePath(); ctx.clip();
    // Recurring ground chevrons give the run a strong sense of motion.
    for (let i = 0; i < 13; i++) {
      const z = (i / 12 + (state.ambient * (state.mode === 'playing' ? .34 + state.elapsed / 180 : .13)) % 1) % 1;
      const y = 147 + z * 470;
      const half = 66 + z * 247;
      ctx.globalAlpha = .09 + z * .16;
      ctx.strokeStyle = i % 3 === 0 ? '#55f0e0' : '#a889ff';
      ctx.lineWidth = 1 + z;
      ctx.beginPath(); ctx.moveTo(480 - half, y); ctx.lineTo(480, y + 9 + z * 14); ctx.lineTo(480 + half, y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    // Track edges and lane guides.
    ctx.lineWidth = 1;
    [[414, 146, 167, 600], [546, 146, 793, 600]].forEach(([x1,y1,x2,y2], i) => {
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.strokeStyle = i ? '#ff67a455' : '#55f0e066'; ctx.shadowColor = i ? '#ff557c' : '#55f0e0'; ctx.shadowBlur = 8; ctx.stroke();
    });
    ctx.shadowBlur = 0;
    for (const lane of [0, 1]) {
      const xTop = (laneTop[lane] + laneTop[lane + 1]) / 2;
      const xBottom = (laneBottom[lane] + laneBottom[lane + 1]) / 2;
      ctx.beginPath(); ctx.moveTo(xTop, 146); ctx.lineTo(xBottom, 600);
      ctx.setLineDash([5, 11]); ctx.strokeStyle = '#7773a02b'; ctx.stroke(); ctx.setLineDash([]);
    }
    // Lane labels
    ['I', 'II', 'III'].forEach((label, i) => {
      ctx.fillStyle = '#a9a6c538'; ctx.font = '700 9px ui-monospace,monospace'; ctx.textAlign = 'center';
      ctx.fillText(label, laneBottom[i], 580);
    });
  }
  function drawShard(item, pos) {
    const s = pos.scale;
    ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(item.spin + state.ambient * .55); ctx.scale(s, s);
    ctx.shadowColor = '#ff557c'; ctx.shadowBlur = 17;
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(12, -5); ctx.lineTo(9, 14); ctx.lineTo(-8, 18); ctx.lineTo(-14, -3); ctx.closePath();
    const grad = ctx.createLinearGradient(-12, -15, 12, 17); grad.addColorStop(0, '#ff8da9'); grad.addColorStop(.5, '#ff557c'); grad.addColorStop(1, '#a5225d');
    ctx.fillStyle = grad; ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = '#ffd1dd'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.restore();
  }
  function drawEnergy(item, pos) {
    const s = pos.scale;
    ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(state.ambient * .8 + item.spin); ctx.scale(s, s);
    ctx.shadowColor = '#55f0e0'; ctx.shadowBlur = 20;
    ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(14, 0); ctx.lineTo(0, 19); ctx.lineTo(-14, 0); ctx.closePath();
    const grad = ctx.createLinearGradient(-12, -15, 12, 15); grad.addColorStop(0, '#e5fff8'); grad.addColorStop(.5, '#55f0e0'); grad.addColorStop(1, '#3198c8');
    ctx.fillStyle = grad; ctx.fill(); ctx.strokeStyle = '#c4fff3'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }
  function drawPlayer() {
    const blink = !prefersReducedMotion && state.invulnerable > 0 && Math.floor(state.ambient * 18) % 2 === 0;
    if (blink) return;
    const x = state.playerX, y = 501 + (prefersReducedMotion ? 0 : Math.sin(state.ambient * 8) * 2);
    ctx.save(); ctx.translate(x, y);
    ctx.globalAlpha = .45; ctx.fillStyle = '#55f0e0'; ctx.beginPath(); ctx.ellipse(0, 22, 32, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.shadowColor = '#55f0e0'; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.moveTo(0, -29); ctx.lineTo(17, -3); ctx.lineTo(11, 17); ctx.lineTo(-11, 17); ctx.lineTo(-17, -3); ctx.closePath();
    const body = ctx.createLinearGradient(0, -28, 0, 18); body.addColorStop(0, '#ecffff'); body.addColorStop(.3, '#6ef5eb'); body.addColorStop(1, '#8e80ff');
    ctx.fillStyle = body; ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = '#edffff'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-7, -2); ctx.lineTo(0, -12); ctx.lineTo(7, -2); ctx.lineTo(0, 7); ctx.closePath(); ctx.fillStyle = '#263653'; ctx.fill();
    ctx.restore();
  }
  function drawParticles() {
    if (prefersReducedMotion) return;
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 9;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }
  function render() {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (!prefersReducedMotion && state.shake > 0) ctx.translate((Math.random() - .5) * state.shake, (Math.random() - .5) * state.shake);
    drawBackground(); drawTrack();
    const sorted = [...state.objects].sort((a, b) => a.z - b.z);
    for (const item of sorted) {
      const pos = project(item.lane, item.z);
      if (item.type === 'energy') drawEnergy(item, pos); else drawShard(item, pos);
    }
    drawParticles(); drawPlayer();
    ctx.restore();
  }
  function frame(now) {
    const dt = Math.min(.04, state.lastFrame ? (now - state.lastFrame) / 1000 : .016);
    state.lastFrame = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  updateHud();
  setOverlay({
    kicker: 'A 60-SECOND RUN', title: 'Ready to<br><em>cross over?</em>',
    copy: 'Survive all 60 seconds to cross the rift. Three shard hits end your run. Score +8 per second and +125 per energy orb/cache.',
    button: 'START RUN', hint: '← → or A / D: switch lanes · Space: start, pause, resume · Esc: pause, resume'
  });
  requestAnimationFrame(frame);
})();
