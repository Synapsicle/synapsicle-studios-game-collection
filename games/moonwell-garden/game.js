(() => {
  'use strict';

  const DAYS = [
    { moon: 'Waxing', moonMark: '☾', sky: 'Soft mist', skyMark: '☁', weather: 'mist' },
    { moon: 'Waxing', moonMark: '☾', sky: 'Clear', skyMark: '☼', weather: 'clear' },
    { moon: 'Gibbous', moonMark: '◔', sky: 'Gentle rain', skyMark: '☂', weather: 'rain' },
    { moon: 'Full moon', moonMark: '●', sky: 'Clear', skyMark: '☼', weather: 'clear' },
    { moon: 'Waning', moonMark: '◕', sky: 'Dry breeze', skyMark: '≈', weather: 'breeze' },
    { moon: 'Waning', moonMark: '◕', sky: 'Gentle rain', skyMark: '☂', weather: 'rain' },
    { moon: 'New moon', moonMark: '●', sky: 'Soft mist', skyMark: '☁', weather: 'mist' },
    { moon: 'Crescent', moonMark: '☽', sky: 'Clear', skyMark: '☼', weather: 'clear' }
  ];

  const FLOWERS = {
    mooncup: { name: 'Mooncup', emoji: '✿', cost: 1, note: 'Grows twice in the full moon', color: 'lilac' },
    dewstar: { name: 'Dewstar', emoji: '✧', cost: 2, note: 'Loves rain · grows twice in rain', color: 'gold' },
    nightfern: { name: 'Nightfern', emoji: '❧', cost: 1, note: 'Hardy · keeps a little extra dew', color: 'mint' }
  };

  const els = {
    dayLabel: document.getElementById('day-label'), dayProgress: document.getElementById('day-progress'),
    moonSymbol: document.getElementById('moon-symbol'), moonLabel: document.getElementById('moon-label'),
    weatherSymbol: document.getElementById('weather-symbol'), weatherLabel: document.getElementById('weather-label'),
    waterValue: document.getElementById('water-value'), seedValue: document.getElementById('seed-value'), bloomValue: document.getElementById('bloom-value'),
    grid: document.getElementById('garden-grid'), hint: document.getElementById('garden-hint'), journal: document.getElementById('journal-message'),
    actionContent: document.getElementById('action-content'), turnInstruction: document.getElementById('turn-instruction'),
    endDay: document.getElementById('end-day-button'), results: document.getElementById('results-panel'), resultsTitle: document.getElementById('results-title'),
    resultsCopy: document.getElementById('results-copy'), resultsStats: document.getElementById('results-stats'), restart: document.getElementById('restart-button'), playAgain: document.getElementById('play-again-button')
  };

  let state;

  function freshState() {
    return { day: 1, water: 7, seeds: 7, plots: Array(12).fill(null), action: 'plant', flower: 'mooncup', gather: 'water', selectedPlot: null, ready: false, finished: false, journal: 'A soft mist settles over the empty beds. Your first seeds are waiting.' };
  }

  function say(message) {
    state.journal = message;
    els.journal.textContent = message;
  }

  function flowerCount() {
    return state.plots.filter(Boolean).length;
  }

  function render() {
    const index = Math.min(state.day - 1, DAYS.length - 1);
    const day = DAYS[index];
    els.dayLabel.innerHTML = `DAY ${Math.min(state.day, 8)} <small>OF 8</small>`;
    els.dayProgress.style.width = `${Math.min(state.day, 8) / 8 * 100}%`;
    els.moonSymbol.textContent = day.moonMark;
    els.moonLabel.textContent = day.moon;
    els.weatherSymbol.textContent = day.skyMark;
    els.weatherLabel.textContent = day.sky;
    els.waterValue.textContent = state.water;
    els.seedValue.textContent = state.seeds;
    els.bloomValue.textContent = flowerCount();
    els.journal.textContent = state.journal;
    els.results.hidden = !state.finished;
    els.endDay.disabled = !state.ready || state.finished;
    els.restart.disabled = state.finished;
    document.querySelectorAll('.action-tab').forEach(button => {
      const selected = button.dataset.action === state.action;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
      button.disabled = state.finished;
    });
    drawGrid();
    drawActionContent();
    updateInstruction();
  }

  function focusNewControl(container, selector) {
    const control = container.querySelector(selector);
    if (control) control.focus();
  }

  function drawGrid() {
    els.grid.innerHTML = state.plots.map((plant, i) => {
      const selected = state.selectedPlot === i;
      const classes = ['plot', plant ? 'planted' : 'empty', selected ? 'selected' : '', plant && plant.health <= 1 ? 'withered' : '', plant && plant.growth >= 3 ? 'ripe' : ''].filter(Boolean).join(' ');
      let label;
      let contents;
      if (plant) {
        const flower = FLOWERS[plant.type];
        const stage = plant.growth >= 3 ? 'Bloom' : `Stage ${plant.growth + 1} of 3`;
        const moisture = plant.moisture > 0 ? 'moist' : 'dry';
        label = `Plot ${i + 1}: ${flower.name}, ${stage}, ${moisture} soil, ${plant.health} of 3 vitality`;
        contents = `<i class="plot-moisture ${plant.moisture ? '' : 'dry-dot'}" aria-hidden="true"></i><span class="soil-status ${moisture}" aria-hidden="true">${moisture === 'moist' ? 'WET' : 'DRY'}</span><span class="plot-plant" aria-hidden="true">${flower.emoji}</span><span class="plot-name">${flower.name}</span><span class="plot-meta">${plant.growth >= 3 ? '✦ BLOOM' : `${stage} · ${plant.health}♥`}</span>`;
      } else {
        label = `Plot ${i + 1}: empty`;
        contents = `<span class="plot-plant" aria-hidden="true">·</span><span class="plot-name">Open soil</span><span class="plot-meta">EMPTY BED</span>`;
      }
      return `<button type="button" class="${classes}" data-plot="${i}" aria-label="${label}" aria-pressed="${selected}" ${state.finished ? 'disabled' : ''}>${contents}</button>`;
    }).join('');
  }

  function drawActionContent() {
    if (state.action === 'plant') {
      const details = {
        mooncup: 'A silver cup · brightens at full moon',
        dewstar: 'A tiny star · drinks in the rain',
        nightfern: 'A velvet frond · holds extra dew'
      };
      els.actionContent.innerHTML = `<p class="action-copy">Sow one flower in an empty bed. Every bloom is a little lantern for the night.</p><div class="flower-list">${Object.entries(FLOWERS).map(([key, flower]) => `<button type="button" class="choice-card ${state.flower === key ? 'chosen' : ''}" data-flower="${key}" aria-pressed="${state.flower === key}" ${state.seeds < flower.cost || state.finished ? 'disabled' : ''}><span class="flower-emoji" aria-hidden="true">${flower.emoji}</span><span class="flower-info"><b>${flower.name}</b><small>${details[key]}</small></span><span class="flower-cost">✿ ${flower.cost}</span></button>`).join('')}</div>`;
    } else if (state.action === 'water') {
      els.actionContent.innerHTML = '<p class="action-copy">Give one planted bed a deep drink. Water restores soil moisture and can nurse a tired flower back.</p><div class="gather-options"><div class="gather-choice" aria-hidden="true"><span class="gather-symbol">◈</span><span><b>Deep drink</b><small>Spend 1 water · add 2 moisture · restore vitality</small></span></div></div>';
    } else {
      els.actionContent.innerHTML = `<p class="action-copy">Gather from the quiet edges of the garden. Choose one bundle to bring back.</p><div class="gather-options"><button type="button" class="gather-choice ${state.gather === 'water' ? 'chosen' : ''}" data-gather="water" aria-pressed="${state.gather === 'water'}" ${state.finished ? 'disabled' : ''}><span class="gather-symbol" aria-hidden="true">◈</span><span><b>Collect water · +3</b><small>Fill a little from the moonwell</small></span></button><button type="button" class="gather-choice ${state.gather === 'seeds' ? 'chosen' : ''}" data-gather="seeds" aria-pressed="${state.gather === 'seeds'}" ${state.finished ? 'disabled' : ''}><span class="gather-symbol" aria-hidden="true">✿</span><span><b>Collect seeds · +2</b><small>Gather from the old seed tin</small></span></button></div>`;
    }
  }

  function updateInstruction() {
    if (state.finished) {
      els.turnInstruction.textContent = 'The garden is resting. Start again whenever you like.';
      els.hint.textContent = 'Your eight-day garden is complete. The plots are here to remember your little story.';
      return;
    }
    if (state.action === 'plant') {
      els.turnInstruction.textContent = state.selectedPlot !== null ? `Plot ${state.selectedPlot + 1} selected. Ready to plant ${FLOWERS[state.flower].name}.` : 'Choose a flower, then tap an empty plot.';
      els.hint.textContent = 'Choose an action, then select a plot. Your flowers grow overnight when their soil is moist.';
    } else if (state.action === 'water') {
      els.turnInstruction.textContent = state.selectedPlot !== null ? `Plot ${state.selectedPlot + 1} selected. Ready for a deep drink.` : 'Select a planted plot to water.';
      els.hint.textContent = 'Choose a flower, then select a plot to water. A dry flower cannot grow overnight.';
    } else {
      els.turnInstruction.textContent = 'Choose a bundle, then settle in for the night.';
      els.hint.textContent = 'Gather water or seeds to prepare for the changing weather ahead.';
    }
    els.endDay.textContent = state.ready ? 'Settle in for the night →' : 'Choose today’s garden action';
  }

  function selectAction(action) {
    if (state.finished) return;
    state.action = action;
    state.selectedPlot = null;
    state.ready = false;
    say(action === 'plant' ? 'Which flower would you like to invite into the garden?' : action === 'water' ? 'Choose a thirsty bed for a gentle drink.' : 'Take a moment to gather what the garden needs.');
    render();
  }

  function selectPlot(index) {
    if (state.finished || state.ready) return;
    const plant = state.plots[index];
    if (state.action === 'plant' && plant) {
      say('That bed already has a flower. Pick an open plot or choose another garden action.');
      return;
    }
    if (state.action === 'water' && !plant) {
      say('That bed is empty. Choose a planted flower to give it a drink.');
      return;
    }
    if (state.action === 'water' && state.water < 1) {
      say('The stillwell is empty. Gather water or wait for overnight dew before watering.');
      return;
    }
    state.selectedPlot = index;
    state.ready = state.action === 'plant' ? state.seeds >= FLOWERS[state.flower].cost : true;
    say(state.action === 'plant' ? `A lovely spot. ${FLOWERS[state.flower].name} is ready to take root.` : `${FLOWERS[plant.type].name} is ready for a drink.`);
    render();
    focusNewControl(els.grid, `[data-plot="${index}"]`);
  }

  function commitAction() {
    if (!state.ready || state.finished) return false;
    if (state.action === 'plant') {
      const flower = FLOWERS[state.flower];
      if (state.plots[state.selectedPlot] || state.seeds < flower.cost) return false;
      state.seeds -= flower.cost;
      state.plots[state.selectedPlot] = { type: state.flower, growth: 0, moisture: state.flower === 'nightfern' ? 3 : 2, health: 3 };
      say(`${flower.name} settles into the soil. May the moon be kind tonight.`);
    } else if (state.action === 'water') {
      const plant = state.plots[state.selectedPlot];
      if (!plant || state.water < 1) return false;
      state.water -= 1;
      plant.moisture = Math.min(3, plant.moisture + 2);
      plant.health = Math.min(3, plant.health + 1);
      say(`A cool drink for the ${FLOWERS[plant.type].name}. Its leaves lift toward the moon.`);
    } else if (state.gather === 'water') {
      const gained = Math.min(3, 12 - state.water);
      state.water += gained;
      say(gained ? `You draw ${gained} clear water from the moonwell. The stillwell feels lighter.` : 'The stillwell is already full. The quiet edges can wait for another night.');
    } else {
      state.seeds += 2;
      say('Two little seed packets tucked away. There is always room for another bloom.');
    }
    state.ready = false;
    render();
    return true;
  }

  function resolveNight() {
    if (!commitAction()) return;
    const today = DAYS[state.day - 1];
    const newlyPlanted = state.journal.includes('settles into the soil');
    if (today.weather === 'rain' || today.weather === 'mist') {
      const amount = today.weather === 'rain' ? 2 : 1;
      state.plots.forEach(plant => { if (plant) plant.moisture = Math.min(3, plant.moisture + amount); });
    }
    if (today.weather === 'breeze') state.plots.forEach(plant => { if (plant) plant.moisture = Math.max(0, plant.moisture - 1); });
    state.water = Math.min(12, state.water + 1 + (today.weather === 'clear' ? 1 : 0));

    let growing = 0;
    let dry = 0;
    state.plots.forEach(plant => {
      if (!plant) return;
      let bonus = 0;
      if (plant.type === 'mooncup' && today.moon === 'Full moon') bonus = 1;
      if (plant.type === 'dewstar' && today.weather === 'rain') bonus = 1;
      if (plant.type === 'nightfern' && today.weather === 'mist') bonus = 1;
      if (plant.moisture > 0) {
        plant.moisture -= 1;
        if (plant.growth < 3) {
          plant.growth = Math.min(3, plant.growth + 1 + bonus);
          growing++;
        }
        plant.health = Math.min(3, plant.health + 1);
      } else {
        plant.health = Math.max(0, plant.health - 1);
        dry++;
      }
    });
    if (state.day === 8) {
      finishGame();
      return;
    }
    const notes = [];
    if (growing) notes.push(`${growing} flower${growing === 1 ? '' : 's'} grew a little taller`);
    if (dry) notes.push(`${dry} flower${dry === 1 ? ' was' : 's were'} thirsty`);
    if (today.weather === 'rain') notes.push('rain filled the beds with dew');
    else if (today.weather === 'breeze') notes.push('a dry breeze crossed the garden');
    else if (today.weather === 'mist') notes.push('mist gathered on the leaves');
    if (!notes.length) notes.push('the garden rested beneath the moon');
    if (newlyPlanted && !growing) notes.unshift('your new seed is sleeping');
    state.day++;
    state.action = 'plant';
    state.flower = state.seeds >= 2 ? 'dewstar' : 'mooncup';
    state.gather = 'water';
    state.selectedPlot = null;
    state.ready = false;
    say(`${notes.join('; ')}. A little overnight dew replenished the stillwell.`);
    render();
  }

  function finishGame() {
    state.finished = true;
    const plants = state.plots.filter(Boolean);
    const living = plants.filter(plant => plant.health > 0);
    const mature = plants.filter(plant => plant.growth >= 3 && plant.health > 0);
    const diversity = new Set(plants.map(plant => plant.type)).size;
    const score = plants.reduce((sum, plant) => sum + plant.growth * 3 + plant.health, 0) + diversity * 2;
    let title;
    let copy;
    if (score >= 48) {
      title = 'Your garden is a small wonder.';
      copy = 'A bright, thriving patch of moonlight. The flowers know they belong here, and the night feels a little warmer for it.';
    } else if (score >= 27) {
      title = 'A lovely little moon garden.';
      copy = 'Your patient tending brought real beauty into the night. Every bloom has its own quiet story.';
    } else {
      title = 'A gentle beginning.';
      copy = 'Every garden teaches us something. The moon will come around again, and now you know what your flowers need.';
    }
    els.resultsTitle.textContent = title;
    els.resultsCopy.textContent = `${copy} Garden score: ${score}.`;
    els.resultsStats.innerHTML = `<div class="result-stat"><b>${living.length}/${plants.length}</b><small>HEALTHY</small></div><div class="result-stat"><b>${mature.length}</b><small>IN BLOOM</small></div><div class="result-stat"><b>${diversity}</b><small>FLOWER KINDS</small></div>`;
    state.journal = 'Eight nights, many small choices, and a garden that is yours.';
    render();
    els.results.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function restart() {
    state = freshState();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  els.grid.addEventListener('click', event => {
    const plot = event.target.closest('[data-plot]');
    if (plot) selectPlot(Number(plot.dataset.plot));
  });
  document.querySelector('.action-tabs').addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (button) selectAction(button.dataset.action);
  });
  els.actionContent.addEventListener('click', event => {
    const flower = event.target.closest('[data-flower]');
    const gather = event.target.closest('[data-gather]');
    if (flower && !flower.disabled) {
      state.flower = flower.dataset.flower;
      state.selectedPlot = null;
      state.ready = false;
      say(`${FLOWERS[state.flower].name} selected. Find an open bed for it.`);
      render();
      focusNewControl(els.actionContent, `[data-flower="${state.flower}"]`);
    } else if (gather && !gather.disabled && !state.finished) {
      state.gather = gather.dataset.gather;
      state.ready = true;
      say(state.gather === 'water' ? 'A small refill from the moonwell. Ready to gather.' : 'Two more seed packets for the garden. Ready to gather.');
      render();
      focusNewControl(els.actionContent, `[data-gather="${state.gather}"]`);
    }
  });
  els.endDay.addEventListener('click', () => state.ready && !state.finished && resolveNight());
  els.restart.addEventListener('click', restart);
  els.playAgain.addEventListener('click', restart);

  state = freshState();
  render();
})();
