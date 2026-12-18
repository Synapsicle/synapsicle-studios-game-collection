(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.BubblesAtDusk = api;
  if (typeof document !== 'undefined') api.mount(document);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  const WIDTH = 800;
  const HEIGHT = 520;
  const BALL_RADIUS = 7;
  const PADDLE_WIDTH = 106;
  const PADDLE_HEIGHT = 12;
  const PADDLE_Y = 475;
  const MAX_MISSES = 3;
  const PADDLE_SPEED = 520;
  const BALL_SPEED = 330;
  const TARGET_RADIUS = 15;

  function centerRow(row) {
    const text = row.replace(/\s/g, '');
    const left = Math.floor((12 - text.length) / 2);
    return '.'.repeat(left) + text + '.'.repeat(12 - text.length - left);
  }

  const FORMATIONS = [
    {
      name: 'Crescent tide',
      rows: ['..11111111..', '.1221111221.', '112......211', '.11......11.', '..1......1..']
    },
    {
      name: 'Lantern garden',
      rows: ['...111111...', '..12111211..', '.1111211111.', '111..22..111', '.11..11..11.', '..1......1..']
    },
    {
      name: 'Last light',
      rows: ['.....22.....', '....2112....', '...111111...', '..12211221..', '.1111111111.', '11.111111.11', '...11..11...']
    }
  ].map((formation) => ({
    name: formation.name,
    rows: formation.rows.map(centerRow)
  }));

  function makeTargets(levelIndex) {
    const rows = FORMATIONS[levelIndex].rows;
    const targets = [];
    const spacing = 50;
    const originX = (WIDTH - 11 * spacing) / 2;
    rows.forEach((row, r) => {
      Array.from(row).forEach((cell, c) => {
        if (cell !== '.') targets.push({
          x: originX + c * spacing,
          y: 84 + r * 48,
          radius: TARGET_RADIUS,
          hp: Number(cell),
          maxHp: Number(cell),
          alive: true
        });
      });
    });
    return targets;
  }

  class GameEngine {
    constructor() { this.restart(); }

    restart() {
      this.score = 0;
      this.levelIndex = 0;
      this.misses = 0;
      this.phase = 'ready';
      this.paddleX = WIDTH / 2;
      this.moveDirection = 0;
      this.targets = makeTargets(0);
      this.orb = { x: this.paddleX, y: PADDLE_Y - 20, vx: 0, vy: 0 };
      this.message = 'Ready when you are. Press Space or tap the playfield to launch.';
      return this;
    }

    get level() { return this.levelIndex + 1; }
    get remainingTargets() { return this.targets.filter((target) => target.alive).length; }

    movePaddle(x) {
      this.paddleX = Math.max(PADDLE_WIDTH / 2 + 8, Math.min(WIDTH - PADDLE_WIDTH / 2 - 8, x));
      if (this.phase === 'ready') this.orb.x = this.paddleX;
    }

    setMove(direction) { this.moveDirection = Math.max(-1, Math.min(1, direction)); }

    launch() {
      if (this.phase === 'ready') {
        this.phase = 'playing';
        this.orb.vx = (this.levelIndex % 2 ? -1 : 1) * 115;
        this.orb.vy = -Math.sqrt(BALL_SPEED * BALL_SPEED - this.orb.vx * this.orb.vx);
        this.message = 'Orb away. Guide it back to the paddle!';
        return true;
      }
      if (this.phase === 'paused') return this.resume();
      return false;
    }

    pause() {
      if (this.phase === 'playing' || this.phase === 'ready') {
        this.phaseBeforePause = this.phase;
        this.phase = 'paused';
        this.message = 'Paused. Press P or Resume to continue.';
        return true;
      }
      return false;
    }

    resume() {
      if (this.phase === 'paused') {
        this.phase = this.phaseBeforePause || 'ready';
        this.message = this.phase === 'ready' ? 'Ready when you are. Press Space or tap the playfield to launch.' : 'Back in orbit.';
        return true;
      }
      return false;
    }

    togglePause() { return this.phase === 'paused' ? this.resume() : this.pause(); }

    step(seconds) {
      if (this.phase !== 'playing' || !(seconds > 0)) return;
      const slices = Math.max(1, Math.ceil(seconds / (1 / 120)));
      const dt = Math.min(seconds, 0.1) / slices;
      for (let i = 0; i < slices && this.phase === 'playing'; i += 1) this._stepSlice(dt);
    }

    _stepSlice(dt) {
      if (this.moveDirection) this.movePaddle(this.paddleX + this.moveDirection * PADDLE_SPEED * dt);
      const ball = this.orb;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (ball.x - BALL_RADIUS < 0) { ball.x = BALL_RADIUS; ball.vx = Math.abs(ball.vx); }
      if (ball.x + BALL_RADIUS > WIDTH) { ball.x = WIDTH - BALL_RADIUS; ball.vx = -Math.abs(ball.vx); }
      if (ball.y - BALL_RADIUS < 0) { ball.y = BALL_RADIUS; ball.vy = Math.abs(ball.vy); }

      this._collideTargets();
      if (this.phase !== 'playing') return;

      const paddleLeft = this.paddleX - PADDLE_WIDTH / 2;
      const paddleRight = this.paddleX + PADDLE_WIDTH / 2;
      const paddleTop = PADDLE_Y - PADDLE_HEIGHT / 2;
      if (ball.vy > 0 && ball.y + BALL_RADIUS >= paddleTop && ball.y - BALL_RADIUS <= PADDLE_Y + PADDLE_HEIGHT && ball.x >= paddleLeft - BALL_RADIUS && ball.x <= paddleRight + BALL_RADIUS) {
        ball.y = paddleTop - BALL_RADIUS;
        const offset = Math.max(-1, Math.min(1, (ball.x - this.paddleX) / (PADDLE_WIDTH / 2)));
        const angle = offset * 1.05;
        ball.vx = BALL_SPEED * Math.sin(angle);
        ball.vy = -BALL_SPEED * Math.cos(angle);
      } else if (ball.y - BALL_RADIUS > HEIGHT) {
        this._miss();
      }
    }

    _collideTargets() {
      const ball = this.orb;
      for (const target of this.targets) {
        if (!target.alive) continue;
        const dx = ball.x - target.x;
        const dy = ball.y - target.y;
        const distance = Math.hypot(dx, dy);
        const reach = BALL_RADIUS + target.radius;
        if (distance < reach) {
          const nx = distance ? dx / distance : 0;
          const ny = distance ? dy / distance : 1;
          const overlap = reach - distance;
          ball.x += nx * overlap;
          ball.y += ny * overlap;
          if (Math.abs(nx) > Math.abs(ny)) ball.vx = Math.abs(ball.vx) * Math.sign(nx || 1);
          else ball.vy = Math.abs(ball.vy) * Math.sign(ny || 1);
          target.hp -= 1;
          this.score += target.maxHp > 1 ? 20 : 10;
          if (target.hp <= 0) target.alive = false;
          if (this.remainingTargets === 0) this._clearLevel();
          return;
        }
      }
    }

    _clearLevel() {
      if (this.levelIndex === FORMATIONS.length - 1) {
        this.phase = 'won';
        this.message = `All three skies are clear. Final score: ${this.score}. Press R or Restart game to play again.`;
      } else {
        const clearedName = FORMATIONS[this.levelIndex].name;
        this.levelIndex += 1;
        this.targets = makeTargets(this.levelIndex);
        this.phase = 'ready';
        this.orb = { x: this.paddleX, y: PADDLE_Y - 20, vx: 0, vy: 0 };
        this.message = `${clearedName} cleared! ${FORMATIONS[this.levelIndex].name} is next. Press Space to launch.`;
      }
    }

    _miss() {
      this.misses += 1;
      if (this.misses >= MAX_MISSES) {
        this.phase = 'lost';
        this.message = `The orb drifted away. Final score: ${this.score}. Press R or Restart game to try again.`;
      } else {
        this.phase = 'ready';
        this.orb = { x: this.paddleX, y: PADDLE_Y - 20, vx: 0, vy: 0 };
        this.message = `Miss ${this.misses} of ${MAX_MISSES}. The orb is back on your paddle; press Space to relaunch.`;
      }
    }
  }

  function mount(doc) {
    const canvas = doc.getElementById('game-canvas');
    if (!canvas || canvas.dataset.mounted) return;
    canvas.dataset.mounted = 'true';
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const engine = new GameEngine();
    const scoreNode = doc.getElementById('score');
    const levelNode = doc.getElementById('level');
    const missesNode = doc.getElementById('misses');
    const statusNode = doc.getElementById('game-status');
    const pauseButton = doc.getElementById('pause-button');
    const restartButton = doc.getElementById('restart-button');
    const stars = Array.from({ length: 48 }, (_, i) => ({
      x: (i * 173 + 29) % WIDTH,
      y: 30 + ((i * 83 + 17) % 430),
      radius: 0.6 + (i % 4) * 0.36,
      alpha: 0.2 + (i % 5) * 0.1
    }));
    let previousTime = 0;
    let lastMessage = '';
    const keys = new Set();

    function drawBubble(target) {
      const glow = ctx.createRadialGradient(target.x - 5, target.y - 7, 2, target.x, target.y, target.radius + 12);
      glow.addColorStop(0, target.maxHp > 1 ? '#fff2d7' : '#f3e6ff');
      glow.addColorStop(0.35, target.maxHp > 1 ? '#ffb89b' : '#b8a7ff');
      glow.addColorStop(0.78, target.maxHp > 1 ? '#c9788c' : '#70699f');
      glow.addColorStop(1, '#70699f00');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(target.x, target.y, target.radius + 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = target.hp > 1 ? '#f6aa95' : '#b9aaff';
      ctx.beginPath(); ctx.arc(target.x, target.y, target.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff8ff';
      ctx.beginPath(); ctx.arc(target.x - 5, target.y - 6, 3, 0, Math.PI * 2); ctx.fill();
      if (target.hp > 1) {
        ctx.strokeStyle = '#fff0c9'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(target.x, target.y, target.radius - 5, -0.8, 1.4); ctx.stroke();
      }
    }

    function drawOverlay() {
      let title = '';
      let subtitle = '';
      if (engine.phase === 'ready') {
        title = engine.misses ? 'One more orbit' : (engine.levelIndex ? 'A new sky' : 'Catch the glow');
        subtitle = 'Press Space or tap to launch';
      } else if (engine.phase === 'paused') { title = 'Taking a breather'; subtitle = 'Press P or Resume to return'; }
      else if (engine.phase === 'won') { title = 'Dusk, complete'; subtitle = `All three formations cleared · ${engine.score} points`; }
      else if (engine.phase === 'lost') { title = 'Out of orbit'; subtitle = `${engine.score} points · restart for another try`; }
      if (!title) return;
      ctx.fillStyle = 'rgba(13, 17, 32, .68)';
      ctx.fillRect(0, 190, WIDTH, 148);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff8f5'; ctx.font = '600 31px Georgia, serif'; ctx.fillText(title, WIDTH / 2, 250);
      ctx.fillStyle = '#d4c9f4'; ctx.font = '14px system-ui, sans-serif'; ctx.fillText(subtitle, WIDTH / 2, 280);
    }

    function render() {
      const background = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      background.addColorStop(0, '#1b1c35'); background.addColorStop(0.57, '#29223f'); background.addColorStop(1, '#142035');
      ctx.fillStyle = background; ctx.fillRect(0, 0, WIDTH, HEIGHT);
      stars.forEach((star) => { ctx.globalAlpha = star.alpha; ctx.fillStyle = '#e5defe'; ctx.beginPath(); ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2); ctx.fill(); });
      ctx.globalAlpha = 1;
      const horizon = ctx.createLinearGradient(0, 340, 0, HEIGHT);
      horizon.addColorStop(0, '#de9c9c18'); horizon.addColorStop(1, '#eea3a300');
      ctx.fillStyle = horizon; ctx.fillRect(0, 340, WIDTH, HEIGHT - 340);
      ctx.strokeStyle = '#ffffff12'; ctx.setLineDash([3, 8]); ctx.beginPath(); ctx.moveTo(0, 440); ctx.lineTo(WIDTH, 440); ctx.stroke(); ctx.setLineDash([]);
      engine.targets.forEach((target) => { if (target.alive) drawBubble(target); });
      const paddleGlow = ctx.createRadialGradient(engine.paddleX, PADDLE_Y, 3, engine.paddleX, PADDLE_Y, 80);
      paddleGlow.addColorStop(0, '#ffc19a55'); paddleGlow.addColorStop(1, '#ffc19a00');
      ctx.fillStyle = paddleGlow; ctx.fillRect(engine.paddleX - 85, PADDLE_Y - 45, 170, 90);
      const left = engine.paddleX - PADDLE_WIDTH / 2;
      const paddle = ctx.createLinearGradient(left, PADDLE_Y - 10, left, PADDLE_Y + 8);
      paddle.addColorStop(0, '#ffe2bf'); paddle.addColorStop(0.45, '#ffb69f'); paddle.addColorStop(1, '#ce718d');
      ctx.fillStyle = paddle; ctx.beginPath(); ctx.roundRect(left, PADDLE_Y - PADDLE_HEIGHT / 2, PADDLE_WIDTH, PADDLE_HEIGHT, 7); ctx.fill();
      const orbGlow = ctx.createRadialGradient(engine.orb.x - 2, engine.orb.y - 3, 1, engine.orb.x, engine.orb.y, 22);
      orbGlow.addColorStop(0, '#ffffff'); orbGlow.addColorStop(0.25, '#fff3d7'); orbGlow.addColorStop(0.6, '#ffb596'); orbGlow.addColorStop(1, '#ffb59600');
      ctx.fillStyle = orbGlow; ctx.beginPath(); ctx.arc(engine.orb.x, engine.orb.y, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff9e9'; ctx.beginPath(); ctx.arc(engine.orb.x, engine.orb.y, BALL_RADIUS, 0, Math.PI * 2); ctx.fill();
      drawOverlay();
    }

    function updateHud() {
      scoreNode.textContent = String(engine.score).padStart(5, '0');
      levelNode.innerHTML = `${String(engine.level).padStart(2, '0')} <span>/ 03</span>`;
      missesNode.textContent = `${'● '.repeat(engine.misses)}${'○ '.repeat(MAX_MISSES - engine.misses)}`.trim();
      missesNode.setAttribute('aria-label', `${engine.misses} of ${MAX_MISSES} misses`);
      if (engine.message !== lastMessage) { statusNode.textContent = engine.message; lastMessage = engine.message; }
      pauseButton.textContent = engine.phase === 'paused' ? 'Resume' : 'Pause';
      pauseButton.setAttribute('aria-pressed', String(engine.phase === 'paused'));
      pauseButton.disabled = engine.phase === 'won' || engine.phase === 'lost';
    }

    function syncMovement() { engine.setMove((keys.has('ArrowRight') || keys.has('d') || keys.has('D') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') || keys.has('A') ? 1 : 0)); }
    function pointerX(event) {
      if (engine.phase !== 'ready' && engine.phase !== 'playing') return;
      const rect = canvas.getBoundingClientRect();
      engine.movePaddle((event.clientX - rect.left) * WIDTH / rect.width);
    }

    canvas.addEventListener('pointermove', pointerX);
    canvas.addEventListener('pointerdown', (event) => {
      pointerX(event);
      if (engine.phase === 'ready') engine.launch();
      canvas.focus({ preventScroll: true });
      updateHud();
    });
    doc.addEventListener('keydown', (event) => {
      if (event.target && /INPUT|TEXTAREA|BUTTON/.test(event.target.tagName)) return;
      if (['ArrowLeft', 'ArrowRight', ' ', 'Enter', 'a', 'A', 'd', 'D', 'p', 'P', 'r', 'R'].includes(event.key)) event.preventDefault();
      if (event.key === ' ' || event.key === 'Enter') engine.launch();
      else if (event.key === 'p' || event.key === 'P') engine.togglePause();
      else if (event.key === 'r' || event.key === 'R') engine.restart();
      else { keys.add(event.key); syncMovement(); }
      updateHud();
    });
    doc.addEventListener('keyup', (event) => { keys.delete(event.key); syncMovement(); });
    pauseButton.addEventListener('click', () => { engine.togglePause(); updateHud(); canvas.focus({ preventScroll: true }); });
    restartButton.addEventListener('click', () => { engine.restart(); keys.clear(); updateHud(); canvas.focus({ preventScroll: true }); });

    function frame(now) {
      const delta = previousTime ? Math.min((now - previousTime) / 1000, 0.05) : 0;
      previousTime = now;
      engine.step(delta);
      render(); updateHud();
      root.requestAnimationFrame(frame);
    }
    updateHud(); render();
    root.requestAnimationFrame(frame);
    return engine;
  }

  return { WIDTH, HEIGHT, MAX_MISSES, BALL_RADIUS, PADDLE_WIDTH, PADDLE_Y, FORMATIONS, GameEngine, makeTargets, mount };
});
