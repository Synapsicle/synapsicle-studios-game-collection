(function (root) {
  'use strict';

  const MAX_HEALTH = 42;
  const MAX_GUARD = 12;
  const MAX_FOCUS = 3;
  const BOUTS = [
    { name: 'The Rivet Warden', hp: 24, pattern: ['windup', 'lunge', 'brace'] },
    { name: 'The Gilt Striker', hp: 30, pattern: ['lunge', 'brace', 'windup', 'lunge'] },
    { name: 'The Furnace Hound', hp: 36, pattern: ['sweep', 'windup', 'brace', 'lunge'] },
    { name: 'The Brass Regent', hp: 42, pattern: ['brace', 'lunge', 'sweep', 'windup'] },
    { name: 'The Grand Chronarch', hp: 48, pattern: ['windup', 'sweep', 'lunge', 'brace', 'lunge'] }
  ];
  const MOVES = {
    windup: { name: 'Windup', detail: 'A crushing blow is gathering · 12 damage', damage: 12 },
    lunge: { name: 'Lunge', detail: 'A fast thrust is coming · 8 damage', damage: 8 },
    brace: { name: 'Brace', detail: 'Armor is raised · absorbs 4 strike damage', damage: 0 },
    sweep: { name: 'Sweep', detail: 'A low arc is coming · 6 damage', damage: 6 }
  };
  const ACTIONS = ['strike', 'guard', 'feint'];

  function createGame() {
    return {
      status: 'playing',
      boutIndex: 0,
      round: 1,
      playerHp: MAX_HEALTH,
      enemyHp: BOUTS[0].hp,
      guard: 0,
      focus: 0,
      lastResult: 'Read the telegraph, then play your card.',
      log: []
    };
  }

  function currentBout(game) {
    return BOUTS[game.boutIndex];
  }

  function currentMove(game) {
    const bout = currentBout(game);
    return bout.pattern[(game.round - 1) % bout.pattern.length];
  }

  function pushLog(game, message) {
    game.log.push(message);
    if (game.log.length > 8) game.log.shift();
  }

  function playAction(game, action) {
    if (game.status !== 'playing') return game;
    if (!ACTIONS.includes(action)) throw new Error('Unknown action: ' + action);

    const moveKey = currentMove(game);
    const move = MOVES[moveKey];
    let damage = 0;
    let incoming = move.damage;
    let interrupted = false;
    let evaded = false;
    let note = '';

    if (action === 'strike') {
      damage = 8 + game.focus * 2;
      if (moveKey === 'windup') {
        damage += 5;
        incoming = 0;
        interrupted = true;
        note = ' Windup interrupted!';
      }
      if (moveKey === 'brace') damage = Math.max(0, damage - 4);
      game.focus = 0;
    } else if (action === 'guard') {
      game.guard = Math.min(MAX_GUARD, game.guard + 8);
      game.focus = Math.min(MAX_FOCUS, game.focus + 1);
      note = ' +8 guard, +1 focus.';
    } else {
      damage = 3;
      if (moveKey === 'lunge') {
        damage += 3;
        incoming = 0;
        evaded = true;
        game.focus = Math.min(MAX_FOCUS, game.focus + 1);
        note = ' Lunge evaded; riposte lands.';
      } else if (moveKey === 'brace') {
        damage += 5;
        game.focus = Math.min(MAX_FOCUS, game.focus + 2);
        note = ' Feint slips past armor; +2 focus.';
      } else {
        game.focus = Math.min(MAX_FOCUS, game.focus + 1);
        note = ' +1 focus.';
      }
    }

    game.enemyHp = Math.max(0, game.enemyHp - damage);
    const dealt = damage;
    if (game.enemyHp > 0 && incoming > 0 && moveKey !== 'brace') {
      const blocked = Math.min(game.guard, incoming);
      game.guard -= blocked;
      const suffered = incoming - blocked;
      game.playerHp = Math.max(0, game.playerHp - suffered);
      if (blocked > 0) note += ' Guard absorbs ' + blocked + '.';
      if (suffered > 0) note += ' You take ' + suffered + ' damage.';
    }

    let summary = action[0].toUpperCase() + action.slice(1) + ': ' + dealt + ' damage.' + note;
    if (game.enemyHp === 0) {
      if (game.boutIndex === BOUTS.length - 1) {
        game.status = 'won';
        game.lastResult = 'The Chronarch falls. You win all five bouts!';
        summary += ' Automaton defeated — the circuit is yours!';
      } else {
        const defeatedName = currentBout(game).name;
        game.boutIndex += 1;
        const next = currentBout(game);
        game.enemyHp = next.hp;
        game.playerHp = Math.min(MAX_HEALTH, game.playerHp + 6);
        game.focus = Math.min(MAX_FOCUS, game.focus + 1);
        game.round = 1;
        game.lastResult = defeatedName + ' defeated. ' + next.name + ' enters; you recover 6 hull and 1 focus.';
        summary += ' Bout won! +6 hull, +1 focus. Next: ' + next.name + '.';
      }
    } else if (game.playerHp <= 0) {
      game.status = 'lost';
      game.lastResult = 'Your hull is breached in bout ' + (game.boutIndex + 1) + '. The circuit is lost.';
      summary += ' Your hull is breached — duel lost.';
    } else {
      game.lastResult = summary;
      game.round += 1;
    }

    pushLog(game, 'Bout ' + (game.boutIndex + 1) + ' · ' + summary);
    return game;
  }

  function restart(game) {
    const fresh = createGame();
    if (game && typeof game === 'object') {
      for (const key of Object.keys(game)) delete game[key];
      Object.assign(game, fresh);
      return game;
    }
    return fresh;
  }

  const engine = { MAX_HEALTH, MAX_GUARD, MAX_FOCUS, BOUTS, MOVES, createGame, currentBout, currentMove, playAction, restart };
  if (typeof module !== 'undefined' && module.exports) module.exports = engine;
  if (!root.document) return;

  let game = createGame();
  const el = (id) => root.document.getElementById(id);
  const actionButtons = Array.from(root.document.querySelectorAll('[data-action]'));
  const boutItems = Array.from(root.document.querySelectorAll('#bout-track li'));

  function updateMeter(meter, fill, value, max) {
    const safeValue = Math.max(0, Math.min(max, value));
    el(fill).style.width = (max === 0 ? 0 : safeValue / max * 100) + '%';
    el(meter).setAttribute('aria-valuemax', String(max));
    el(meter).setAttribute('aria-valuenow', String(safeValue));
  }

  function render() {
    const bout = currentBout(game);
    const move = MOVES[currentMove(game)];
    el('bout-name').textContent = bout.name;
    el('enemy-name').textContent = bout.name;
    el('bout-counter').innerHTML = 'BOUT <strong>' + (game.boutIndex + 1) + '</strong> <span>/ 5</span>';
    el('player-hp-text').textContent = game.playerHp + ' / ' + MAX_HEALTH;
    el('enemy-hp-text').textContent = game.enemyHp + ' / ' + bout.hp;
    el('guard-value').textContent = String(game.guard);
    el('focus-value').textContent = String(game.focus);
    updateMeter('player-hp-meter', 'player-hp-fill', game.playerHp, MAX_HEALTH);
    updateMeter('enemy-hp-meter', 'enemy-hp-fill', game.enemyHp, bout.hp);
    el('intent-name').textContent = move.name;
    el('intent-detail').textContent = move.detail;
    el('result-text').textContent = game.lastResult;
    el('round-indicator').textContent = game.status === 'playing' ? 'ROUND ' + game.round : game.status.toUpperCase();
    actionButtons.forEach((button) => { button.disabled = game.status !== 'playing'; });
    boutItems.forEach((item, index) => {
      item.classList.toggle('is-current', index === game.boutIndex && game.status === 'playing');
      item.classList.toggle('is-complete', index < game.boutIndex || (index === 4 && game.status === 'won'));
      const descriptor = index < game.boutIndex || (index === 4 && game.status === 'won') ? 'Complete' : index === game.boutIndex && game.status === 'playing' ? 'Current bout' : 'Upcoming bout';
      item.lastElementChild.textContent = descriptor;
    });
    const panel = el('end-panel');
    panel.hidden = game.status === 'playing';
    if (game.status === 'won') {
      el('end-eyebrow').textContent = 'CIRCUIT COMPLETE';
      el('end-title').textContent = 'A clean victory.';
      el('end-copy').textContent = 'Five bouts, one champion. Your hull finished at ' + game.playerHp + ' / ' + MAX_HEALTH + '.';
    } else if (game.status === 'lost') {
      el('end-eyebrow').textContent = 'CIRCUIT BREACHED';
      el('end-title').textContent = 'The machines hold the arena.';
      el('end-copy').textContent = 'You reached bout ' + (game.boutIndex + 1) + '. Read the telegraphs and try a new line.';
    }
  }

  function choose(action) {
    playAction(game, action);
    render();
  }

  actionButtons.forEach((button) => button.addEventListener('click', () => choose(button.dataset.action)));
  el('restart-button').addEventListener('click', () => { restart(game); render(); actionButtons[0].focus(); });
  el('footer-restart').addEventListener('click', () => { restart(game); render(); el('arena').scrollIntoView({ behavior: 'smooth', block: 'start' }); actionButtons[0].focus(); });
  root.document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const target = event.target;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    const keyMap = { '1': 'strike', '2': 'guard', '3': 'feint' };
    if (keyMap[event.key] && game.status === 'playing') {
      event.preventDefault();
      choose(keyMap[event.key]);
    }
  });
  render();
})(typeof window !== 'undefined' ? window : globalThis);
