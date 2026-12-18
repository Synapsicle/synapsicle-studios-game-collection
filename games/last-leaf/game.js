(() => {
  'use strict';

  const TOTAL_DAYS = 10;
  const BLOOM_TARGET = 65;
  const weather = [
    { name: 'Bright sun', icon: '☀', moisture: -15, stress: 6, health: 0, note: 'Bright sun dried the topsoil.' },
    { name: 'Cool rain', icon: '☂', moisture: 22, stress: -4, health: 0, note: 'Cool rain soaked the soil.' },
    { name: 'Warm breeze', icon: '⌁', moisture: -10, stress: 3, health: 0, note: 'A warm breeze carried moisture away.' },
    { name: 'Dry heat', icon: '☼', moisture: -22, stress: 10, health: -2, note: 'Dry heat pressed hard on the leaves.' },
    { name: 'Soft clouds', icon: '☁', moisture: -7, stress: -2, health: 0, note: 'Soft clouds gave the plant a gentler day.' },
    { name: 'Strong wind', icon: '≋', moisture: -13, stress: 12, health: -3, note: 'Strong wind tugged at the fragile stem.' },
    { name: 'Gentle rain', icon: '☂', moisture: 18, stress: -5, health: 0, note: 'Gentle rain refreshed the garden.' },
    { name: 'Bright sun', icon: '☀', moisture: -17, stress: 7, health: 0, note: 'Bright sun warmed the leaves and dried the soil.' },
    { name: 'Dry heat', icon: '☼', moisture: -22, stress: 10, health: -2, note: 'Dry heat pushed the little plant to its limit.' },
    { name: 'Clear morning', icon: '✧', moisture: -12, stress: 2, health: 0, note: 'A clear morning opened over the garden.' }
  ];

  const initialState = () => ({ day: 1, moisture: 52, nutrients: 48, health: 80, stress: 12, growth: 0, ended: false, won: false });
  let state = initialState();
  const $ = (id) => document.getElementById(id);
  const buttons = Array.from(document.querySelectorAll('.action-button'));

  const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
  const setMeter = (key, value) => {
    const valueEl = $(`${key}-value`);
    const fillEl = $(`${key}-fill`);
    const barEl = $(`${key}-bar`);
    valueEl.textContent = String(value);
    fillEl.style.width = `${value}%`;
    barEl.setAttribute('aria-valuenow', String(value));
    const low = (key === 'moisture' && value < 20) || (key === 'nutrients' && value < 18) || (key === 'health' && value < 35) || (key === 'stress' && value >= 65);
    barEl.closest('.meter').classList.toggle('is-low', low);
  };

  function render() {
    const today = weather[Math.min(state.day - 1, TOTAL_DAYS - 1)];
    $('day-count').innerHTML = state.ended
      ? `DAY ${Math.min(state.day, TOTAL_DAYS)} <span>/ ${TOTAL_DAYS}</span>`
      : `DAY ${state.day} <span>/ ${TOTAL_DAYS}</span>`;
    $('weather-icon').textContent = today.icon;
    $('weather-name').textContent = today.name;
    setMeter('moisture', state.moisture);
    setMeter('nutrients', state.nutrients);
    setMeter('health', state.health);
    setMeter('stress', state.stress);
    $('growth-value').textContent = `${state.growth}%`;
    $('growth-fill').style.width = `${state.growth}%`;
    $('growth-progress').setAttribute('aria-valuenow', String(state.growth));

    const dot = $('condition-dot');
    dot.style.background = state.health < 35 ? '#c7795c' : state.stress >= 65 ? '#d0a05e' : '#92b56e';
    dot.style.boxShadow = state.health < 35 ? '0 0 0 5px #f7eae2' : state.stress >= 65 ? '0 0 0 5px #f6f0e2' : '0 0 0 5px #eff4e7';
    const stage = $('plant-stage');
    stage.classList.toggle('withered', state.ended && state.health <= 0);
    stage.classList.toggle('bloomed', state.won);
    $('plant-caption').textContent = state.won ? 'A bloom, earned one day at a time.' : state.health < 30 ? 'The leaves are drooping. Hold on.' : state.growth >= 45 ? 'New growth is reaching for the light.' : state.day === 1 ? 'A new day, a little hope.' : 'Still here. Still growing.';
    buttons.forEach((button) => { button.disabled = state.ended; });
    const outcome = $('outcome');
    outcome.hidden = !state.ended;
    outcome.classList.toggle('loss', state.ended && !state.won);
    if (state.ended) {
      outcome.textContent = state.won
        ? `You did it: the plant bloomed with ${state.growth}% progress and ${state.health} vitality. Your steady care carried it through all ten days.`
        : state.health <= 0
          ? `The plant withered on Day ${Math.min(state.day, TOTAL_DAYS)}. Its vitality ran out before it could bloom. Try balancing the soil and sheltering it on rough-weather days.`
          : `Day 10 is over, but the plant reached only ${state.growth}% bloom progress. It needed ${BLOOM_TARGET}% to flower. A steadier balance can bring it through next time.`;
    }
  }

  function addJournal(dayNumber, actionName, details, status) {
    const list = $('journal-list');
    const empty = list.querySelector('.journal-empty');
    if (empty) empty.remove();
    const entry = document.createElement('li');
    entry.className = 'journal-entry';
    const day = document.createElement('span');
    day.className = 'journal-day';
    day.textContent = `DAY ${String(dayNumber).padStart(2, '0')}`;
    const copy = document.createElement('span');
    copy.className = 'journal-copy';
    const strong = document.createElement('strong');
    strong.textContent = `${actionName}. `;
    copy.append(strong, document.createTextNode(details));
    if (status) copy.append(document.createTextNode(` ${status}`));
    entry.append(day, copy);
    list.prepend(entry);
  }

  function act(choice) {
    if (state.ended) return;
    const dayIndex = state.day - 1;
    const forecast = weather[dayIndex];
    const dayNumber = state.day;
    let actionText = '';
    let notes = [];
    let protectedToday = false;

    if (choice === 'water') {
      state.moisture = clamp(state.moisture + 36);
      state.nutrients = clamp(state.nutrients - 2);
      actionText = 'Watered';
      notes.push('Moisture rose by 36; a little nutrient washed away.');
    } else if (choice === 'feed') {
      state.nutrients = clamp(state.nutrients + 36);
      state.moisture = clamp(state.moisture - 5);
      actionText = 'Fed';
      notes.push('Nutrients rose by 36; the soil used a little moisture.');
    } else if (choice === 'prune') {
      state.stress = clamp(state.stress - 24);
      state.health = clamp(state.health + 6);
      state.growth = clamp(state.growth - 2);
      actionText = 'Pruned';
      notes.push('Stress eased by 24 and vitality recovered by 6; trimming cost 2 growth.');
    } else if (choice === 'protect') {
      state.stress = clamp(state.stress - 8);
      protectedToday = true;
      actionText = 'Protected';
      notes.push('A shelter softened today’s weather and eased stress by 8.');
    } else {
      return;
    }

    // Every day uses the same weather sequence. Protection halves its moisture and
    // stress effects and blocks any direct weather damage to vitality.
    const moistureChange = protectedToday ? Math.round(forecast.moisture * 0.45) : forecast.moisture;
    const stressChange = protectedToday ? Math.round(forecast.stress * 0.4) : forecast.stress;
    state.moisture = clamp(state.moisture + moistureChange);
    state.stress = clamp(state.stress + stressChange);
    if (!protectedToday) state.health = clamp(state.health + forecast.health);
    state.nutrients = clamp(state.nutrients - 4);
    notes.push(protectedToday ? `${forecast.name} was softened by your shelter.` : forecast.note);

    if (state.moisture > 90) {
      state.health = clamp(state.health - 4);
      state.stress = clamp(state.stress + 6);
      notes.push('The soil stayed soggy; the roots took a small hit.');
    }
    if (state.moisture < 20) {
      state.health = clamp(state.health - 10);
      state.stress = clamp(state.stress + 14);
      notes.push('Thirst took 10 vitality and raised stress.');
    }
    if (state.nutrients < 18) {
      state.health = clamp(state.health - 7);
      state.stress = clamp(state.stress + 8);
      notes.push('Low nutrients weakened the plant.');
    }
    if (state.stress >= 70) {
      state.health = clamp(state.health - 5);
      notes.push('High stress cost 5 vitality.');
    }

    const goodMoisture = state.moisture >= 20 && state.moisture <= 88;
    const fedEnough = state.nutrients >= 18;
    if (goodMoisture && fedEnough && state.health >= 35) {
      state.growth = clamp(state.growth + 8);
      notes.push('Balanced soil and steady vitality added 8 bloom progress.');
    } else if (state.health >= 20 && (goodMoisture || fedEnough)) {
      state.growth = clamp(state.growth + 3);
      notes.push('The plant managed 3 growth, but one need is still holding it back.');
    } else {
      notes.push('Growth stalled while the plant struggled.');
    }

    if (state.health <= 0) {
      state.health = 0;
      state.ended = true;
      state.won = false;
    } else if (dayNumber === TOTAL_DAYS) {
      state.ended = true;
      state.won = state.growth >= BLOOM_TARGET;
    } else {
      state.day += 1;
    }
    const terminalStatus = state.won
      ? 'The plant bloomed!'
      : state.health <= 0
        ? 'The plant withered.'
        : 'The plant survived the season without blooming.';
    addJournal(dayNumber, actionText, notes.join(' '), state.ended ? terminalStatus : '');
    render();
    if (state.ended) $('outcome').focus?.();
  }

  function restart() {
    state = initialState();
    $('journal-list').innerHTML = '<li class="journal-empty">Your first entry is waiting. Pick an action to begin.</li>';
    render();
    $('action-tip').textContent = 'Choose with care — the weather acts after your choice.';
  }

  buttons.forEach((button) => button.addEventListener('click', () => act(button.dataset.action)));
  $('restart-button').addEventListener('click', restart);
  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const keyMap = { '1': 'water', '2': 'feed', '3': 'prune', '4': 'protect' };
    if (keyMap[event.key]) {
      event.preventDefault();
      act(keyMap[event.key]);
    } else if (event.key.toLowerCase() === 'r') {
      event.preventDefault();
      restart();
    }
  });

  render();
})();
