(() => {
  'use strict';

  const INGREDIENTS = [
    { id: 'rice', name: 'Rice', icon: '🍚' },
    { id: 'nori', name: 'Nori', icon: '🌿' },
    { id: 'salmon', name: 'Salmon', icon: '🐟' },
    { id: 'cucumber', name: 'Cucumber', icon: '🥒' },
    { id: 'avocado', name: 'Avocado', icon: '🥑' },
    { id: 'shrimp', name: 'Shrimp', icon: '🍤' },
    { id: 'tofu', name: 'Tofu', icon: '🧈' },
    { id: 'mango', name: 'Mango', icon: '🥭' }
  ];
  const TICKETS = [
    { guest: 'Mina', avatar: '🧑🏻‍🦱', ask: 'Something fresh, please!', name: 'Garden roll', recipe: ['rice', 'nori', 'cucumber'], patience: 18 },
    { guest: 'Pip', avatar: '🧒🏽', ask: 'A little taste of the sea!', name: 'Sunny salmon', recipe: ['rice', 'salmon', 'avocado'], patience: 18 },
    { guest: 'Auntie Jo', avatar: '👩🏽‍🦳', ask: 'Surprise me, chef!', name: 'Mango tide', recipe: ['nori', 'shrimp', 'mango'], patience: 20 },
    { guest: 'Theo', avatar: '👨🏻‍🦰', ask: 'Keep it cozy and green.', name: 'Cozy garden', recipe: ['rice', 'tofu', 'cucumber', 'avocado'], patience: 21 },
    { guest: 'Nori', avatar: '👩🏻', ask: 'My usual, extra sunshine!', name: 'Golden crunch', recipe: ['rice', 'nori', 'shrimp', 'mango'], patience: 20 },
    { guest: 'Sol', avatar: '👨🏾', ask: 'Something mellow, please.', name: 'Sea-glass roll', recipe: ['nori', 'tofu', 'avocado'], patience: 18 },
    { guest: 'Bea', avatar: '👧🏼', ask: 'The pink fish one!', name: 'Little wave', recipe: ['rice', 'salmon', 'cucumber', 'nori'], patience: 22 },
    { guest: 'Captain Lou', avatar: '🧔🏽', ask: 'One last bite for the boat.', name: 'Harbor special', recipe: ['rice', 'shrimp', 'avocado', 'mango'], patience: 22 }
  ];
  const RUSH_SECONDS = 95;
  const el = (id) => document.getElementById(id);
  const ui = {
    score: el('scoreText'), combo: el('comboText'), served: el('servedText'), time: el('timeText'), rushFill: el('rushFill'),
    ticket: el('currentTicket'), queue: el('queueList'), ticketCount: el('ticketCount'), message: el('gameMessage'),
    recipeName: el('recipeName'), recipeSequence: el('recipeSequence'), patienceText: el('patienceText'), patienceFill: el('patienceFill'),
    ingredients: el('ingredientGrid'), selectionCount: el('selectionCount'), selectionRow: el('selectionRow'),
    start: el('startBtn'), pause: el('pauseBtn'), restart: el('restartBtn'), resume: el('resumeBtn'), clear: el('clearBtn'), serve: el('serveBtn'),
    pauseOverlay: el('pauseOverlay'), resultsOverlay: el('resultsOverlay'), resultsTitle: el('resultsTitle'), resultsEyebrow: el('resultsEyebrow'), resultsCopy: el('resultsCopy'),
    finalScore: el('finalScore'), finalServed: el('finalServed'), finalMissed: el('finalMissed'), playAgain: el('playAgainBtn')
  };
  let state = 'ready';
  let score = 0;
  let combo = 0;
  let served = 0;
  let missed = 0;
  let orderIndex = 0;
  let rushLeft = RUSH_SECONDS;
  let patienceLeft = 0;
  let selected = [];
  let lastFrame = 0;
  let timerId = null;

  const ingredient = (id) => INGREDIENTS.find((item) => item.id === id);
  const setMessage = (text, tone = '') => {
    ui.message.textContent = text;
    ui.message.className = `game-message${tone ? ` ${tone}` : ''}`;
  };
  const currentOrder = () => TICKETS[orderIndex] || null;
  const formatTime = (seconds) => {
    const safe = Math.max(0, Math.ceil(seconds));
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
  };

  function renderIngredients() {
    ui.ingredients.innerHTML = INGREDIENTS.map((item, index) => `
      <button class="ingredient-button" type="button" data-ingredient="${item.id}" aria-label="Add ${item.name}, keyboard shortcut ${index + 1}" disabled>
        <span class="food-icon" aria-hidden="true">${item.icon}</span><span><span class="food-name">${item.name}</span><span class="food-key">KEY ${index + 1}</span></span>
      </button>`).join('');
    ui.ingredients.querySelectorAll('.ingredient-button').forEach((button) => {
      button.addEventListener('click', () => addIngredient(button.dataset.ingredient));
    });
  }

  function renderTicket() {
    const order = currentOrder();
    ui.ticketCount.textContent = `${Math.max(0, TICKETS.length - orderIndex)} order${TICKETS.length - orderIndex === 1 ? '' : 's'}`;
    if (!order) {
      ui.ticket.innerHTML = '<div class="ticket-top"><div class="guest-avatar">🌊</div><div class="guest-meta"><div class="guest-name">All guests served!</div><div class="guest-ask">The window is clear.</div></div></div><div class="ticket-divider"></div><div class="ticket-recipe-name">What a lovely lunch.</div>';
      ui.recipeName.textContent = 'Window’s all clear!';
      ui.recipeSequence.innerHTML = '<span class="sequence-slot">A job well done</span>';
      ui.patienceText.textContent = 'All guests served';
      ui.patienceFill.style.width = '0%';
      renderQueue();
      return;
    }
    const avatarClass = `avatar-${orderIndex % 4}`;
    const seq = order.recipe.map((id) => `<span class="mini-ingredient" title="${ingredient(id).name}">${ingredient(id).icon}</span>`).join('<span class="seq-arrow" aria-hidden="true">›</span>');
    ui.ticket.innerHTML = `
      <div class="ticket-top"><div class="guest-avatar ${avatarClass}" aria-hidden="true">${order.avatar}</div><div class="guest-meta"><div class="guest-name">${order.guest}</div><div class="guest-ask">“${order.ask}”</div></div><span class="ticket-number">#${String(orderIndex + 1).padStart(2, '0')}</span></div>
      <div class="ticket-divider"></div><div class="ticket-recipe-row"><div><div class="ticket-recipe-name">${order.name}</div><div class="ticket-recipe-sub">${order.recipe.length} ingredients · serve in order</div></div><div class="ticket-seq-mini" aria-label="${order.recipe.map((id) => ingredient(id).name).join(', then ')}">${seq}</div></div>`;
    ui.recipeName.textContent = order.name;
    ui.recipeSequence.innerHTML = order.recipe.map((id, index) => {
      const item = ingredient(id);
      const done = index < selected.length;
      return `${index ? '<span class="sequence-arrow-large" aria-hidden="true">→</span>' : ''}<span class="sequence-slot${done ? '' : ' pending'}"${done ? ' aria-label="completed"' : ''}><span class="slot-emoji" aria-hidden="true">${item.icon}</span><span class="slot-name">${item.name}</span></span>`;
    }).join('');
    renderQueue();
  }

  function renderQueue() {
    const upcoming = TICKETS.slice(orderIndex + 1, orderIndex + 3);
    ui.queue.innerHTML = upcoming.length ? upcoming.map((order, offset) => `
      <div class="queue-item"><span class="queue-avatar" aria-hidden="true">${order.avatar}</span><span class="queue-info"><span class="queue-name">${order.guest} · ${order.name}</span><span class="queue-detail">${order.recipe.length} ingredients</span></span><span class="queue-dots" aria-hidden="true">${'●'.repeat(order.recipe.length)}</span></div>`).join('') : '<div class="empty-queue">No one waiting behind them.</div>';
  }

  function renderSelection() {
    ui.selectionCount.textContent = `${selected.length} ingredient${selected.length === 1 ? '' : 's'}`;
    ui.selectionRow.innerHTML = selected.length ? selected.map((id) => {
      const item = ingredient(id);
      return `<span class="selected-chip"><span aria-hidden="true">${item.icon}</span>${item.name}</span>`;
    }).join('') : '<span class="selection-placeholder">Your plate is waiting…</span>';
    const order = currentOrder();
    ui.serve.disabled = state !== 'playing' || !order || selected.length !== order.recipe.length;
    ui.clear.disabled = state !== 'playing' || selected.length === 0;
    document.querySelectorAll('.ingredient-button').forEach((button) => { button.disabled = state !== 'playing'; });
    renderTicket();
  }

  function updateMeters() {
    ui.time.textContent = formatTime(rushLeft);
    ui.rushFill.style.width = `${Math.max(0, rushLeft / RUSH_SECONDS * 100)}%`;
    ui.rushFill.classList.toggle('urgent', rushLeft <= 20);
    const order = currentOrder();
    if (order) {
      const pct = Math.max(0, patienceLeft / order.patience * 100);
      ui.patienceFill.style.width = `${pct}%`;
      ui.patienceFill.classList.toggle('urgent', pct <= 35);
      ui.patienceText.textContent = `${Math.ceil(patienceLeft)} sec left`;
    }
  }

  function updateScoreboard() {
    ui.score.textContent = String(score).padStart(4, '0');
    ui.combo.textContent = String(combo);
    ui.served.textContent = String(served);
  }

  function setReadyView() {
    ui.start.hidden = false;
    ui.pause.disabled = true;
    ui.pause.innerHTML = 'Ⅱ <span>Pause</span>';
    state = 'ready';
    selected = [];
    rushLeft = RUSH_SECONDS;
    patienceLeft = currentOrder().patience;
    updateScoreboard();
    updateMeters();
    renderTicket();
    renderSelection();
  }

  function startGame() {
    if (timerId) clearInterval(timerId);
    state = 'playing';
    ui.start.hidden = true;
    ui.pause.disabled = false;
    ui.pause.setAttribute('aria-label', 'Pause game');
    lastFrame = Date.now();
    setMessage('The lunch rush is on! Match the first ticket and make it perfect.');
    timerId = window.setInterval(tick, 100);
    renderSelection();
  }

  function restartGame() {
    if (timerId) clearInterval(timerId);
    ui.pauseOverlay.hidden = true;
    ui.resultsOverlay.hidden = true;
    score = 0;
    combo = 0;
    served = 0;
    missed = 0;
    orderIndex = 0;
    selected = [];
    rushLeft = RUSH_SECONDS;
    patienceLeft = TICKETS[0].patience;
    setReadyView();
    setMessage('Fresh apron, clean counter. Here we go!');
    startGame();
  }

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      ui.pause.innerHTML = '▶ <span>Resume</span>';
      ui.pause.setAttribute('aria-label', 'Resume game');
      ui.pauseOverlay.hidden = false;
      ui.resume.focus();
      renderSelection();
    } else if (state === 'paused') {
      state = 'playing';
      ui.pause.innerHTML = 'Ⅱ <span>Pause</span>';
      ui.pause.setAttribute('aria-label', 'Pause game');
      ui.pauseOverlay.hidden = true;
      lastFrame = Date.now();
      renderSelection();
      ui.pause.focus();
    }
  }

  function tick() {
    if (state !== 'playing') return;
    const now = Date.now();
    const delta = Math.min((now - lastFrame) / 1000, 0.5);
    lastFrame = now;
    rushLeft = Math.max(0, rushLeft - delta);
    patienceLeft = Math.max(0, patienceLeft - delta);
    updateMeters();
    if (rushLeft <= 0) {
      finishGame('time');
      return;
    }
    if (patienceLeft <= 0) missOrder();
  }

  function addIngredient(id) {
    if (state !== 'playing') return;
    const order = currentOrder();
    if (!order || selected.length >= order.recipe.length) return;
    const wanted = order.recipe[selected.length];
    if (id !== wanted) {
      selected = [];
      combo = 0;
      updateScoreboard();
      renderSelection();
      setMessage(`Not quite — ${ingredient(wanted).name} goes next. Plate cleared; you’ve got this!`, 'bad');
      return;
    }
    selected.push(id);
    renderSelection();
    if (selected.length === order.recipe.length) setMessage('Beautiful! Every ingredient is in place — serve it up.', 'good');
    else setMessage(`${ingredient(id).name} added. Nice — ${order.recipe.length - selected.length} to go.`);
  }

  function clearPlate() {
    if (state !== 'playing') return;
    selected = [];
    renderSelection();
    setMessage('Plate cleared. Start the recipe again from the first ingredient.');
  }

  function serveOrder() {
    const order = currentOrder();
    if (state !== 'playing' || !order || selected.length !== order.recipe.length) return;
    const patienceBonus = Math.round(patienceLeft * 8);
    const comboBonus = Math.min(combo, 5) * 25;
    const orderPoints = 100 + order.recipe.length * 35 + patienceBonus + comboBonus;
    score += orderPoints;
    served += 1;
    combo += 1;
    updateScoreboard();
    setMessage(`${order.name} served with a smile! +${orderPoints} points${combo > 1 ? ` · ${combo} in a row` : ''}.`, 'good');
    orderIndex += 1;
    selected = [];
    if (orderIndex >= TICKETS.length) {
      renderSelection();
      finishGame('complete');
      return;
    }
    patienceLeft = TICKETS[orderIndex].patience;
    renderSelection();
  }

  function missOrder() {
    const order = currentOrder();
    if (!order) return;
    missed += 1;
    combo = 0;
    orderIndex += 1;
    selected = [];
    updateScoreboard();
    if (orderIndex >= TICKETS.length) {
      renderSelection();
      finishGame('tickets');
      return;
    }
    patienceLeft = TICKETS[orderIndex].patience;
    renderSelection();
    setMessage(`${order.guest} had to dash off. Take a breath and greet the next guest.`, 'bad');
  }

  function finishGame(reason) {
    state = 'results';
    if (timerId) clearInterval(timerId);
    timerId = null;
    ui.pause.disabled = true;
    ui.start.hidden = true;
    ui.pauseOverlay.hidden = true;
    const perfect = reason === 'complete' && missed === 0;
    ui.resultsEyebrow.textContent = perfect ? 'A PERFECT LITTLE SHIFT' : reason === 'time' ? 'LUNCH RUSH OVER' : 'SHIFT COMPLETE';
    ui.resultsTitle.textContent = perfect ? 'What a lovely rush!' : reason === 'time' ? 'The lunch rush is over!' : 'The window is clear!';
    ui.resultsCopy.textContent = perfect ? 'Every guest left with a full belly and a smile.' : `You made ${served} guest${served === 1 ? '' : 's'} happy. There’s always another lovely lunch.`;
    ui.finalScore.textContent = String(score);
    ui.finalServed.textContent = `${served} / ${TICKETS.length}`;
    ui.finalMissed.textContent = String(missed);
    ui.resultsOverlay.hidden = false;
    ui.playAgain.focus();
    setMessage('Shift complete. Thanks for cooking up a little happiness!', 'good');
    renderSelection();
  }

  function handleKeys(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (/^[1-8]$/.test(event.key)) {
      if (state === 'playing') {
        event.preventDefault();
        addIngredient(INGREDIENTS[Number(event.key) - 1].id);
      }
      return;
    }
    if (event.key === 'Enter' && state === 'playing' && document.activeElement.tagName !== 'BUTTON') {
      event.preventDefault();
      serveOrder();
    }
    if ((event.key.toLowerCase() === 'p' || event.key === 'Escape') && (state === 'playing' || state === 'paused')) {
      event.preventDefault();
      togglePause();
    }
    if (event.key === 'Backspace' && state === 'playing' && document.activeElement.tagName !== 'BUTTON') {
      event.preventDefault();
      clearPlate();
    }
  }

  renderIngredients();
  setReadyView();
  ui.start.addEventListener('click', startGame);
  ui.pause.addEventListener('click', togglePause);
  ui.resume.addEventListener('click', togglePause);
  ui.restart.addEventListener('click', restartGame);
  ui.playAgain.addEventListener('click', restartGame);
  ui.serve.addEventListener('click', serveOrder);
  ui.clear.addEventListener('click', clearPlate);
  document.addEventListener('keydown', handleKeys);
})();
