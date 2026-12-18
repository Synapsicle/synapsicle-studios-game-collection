(() => {
  'use strict';

  const levels = [
    {
      title: 'The Fern Gate', energy: 22,
      map: [
        '#########',
        '#S..#...#',
        '#.#.#.#.#',
        '#.#...#.#',
        '#.###.#.#',
        '#...~...#',
        '###.###.#',
        '#....+F.#',
        '#########'
      ],
      owl: [[5, 3], [5, 4], [5, 5], [5, 6]]
    },
    {
      title: 'The Bramble Bend', energy: 24,
      map: [
        '#########',
        '#S..#...#',
        '#.#.#.#.#',
        '#.#...#.#',
        '#.#.###.#',
        '#...#...#',
        '###.#.#.#',
        '#....!F.#',
        '#########'
      ],
      owl: [[3, 1], [4, 1], [5, 1], [5, 2], [5, 3], [6, 3], [7, 3], [7, 4]]
    },
    {
      title: 'The Violet Hollow', energy: 27,
      map: [
        '#########',
        '#S...#..#',
        '###.#.#.#',
        '#...#.#.#',
        '#.###...#',
        '#...~...#',
        '###.#.#.#',
        '#....+F.#',
        '#########'
      ],
      owl: [[5, 1], [5, 2], [5, 3], [5, 4], [5, 5], [5, 6]]
    }
  ];

  const $ = (id) => document.getElementById(id);
  const board = $('board');
  const energyValue = $('energy-value');
  const energyFill = $('energy-fill');
  const energyBar = $('energy-bar');
  const messageCard = document.querySelector('.message-card');
  const dirs = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
  let levelIndex = 0;
  let maxUnlocked = 0;
  let state;

  function beginLevel(index) {
    levelIndex = index;
    const level = levels[index];
    let start = [1, 1];
    level.map.forEach((row, r) => {
      const c = row.indexOf('S');
      if (c !== -1) start = [r, c];
    });
    state = {
      row: start[0], col: start[1], energy: level.energy,
      maxEnergy: level.energy, owlIndex: 0, turns: 0,
      collectedGlow: new Set(), ended: false
    };
    $('level-kicker').textContent = `CHAPTER 0${index + 1}`;
    $('level-title').textContent = level.title;
    $('progress-label').textContent = `${index + 1} OF 3`;
    $('energy-bar').setAttribute('aria-valuemax', String(level.energy));
    setMessage('☾', 'A soft beginning', index === 0 ? 'The flower is waiting in the dark.' : 'The garden grows quieter. Keep your light close.', '');
    render();
    renderChapters();
  }

  function setMessage(icon, title, text, mood) {
    $('message-icon').textContent = icon;
    $('message-title').textContent = title;
    $('message-text').textContent = text;
    messageCard.classList.remove('won', 'lost');
    if (mood) messageCard.classList.add(mood);
  }

  function cellAt(row, col) {
    return levels[levelIndex].map[row][col];
  }

  function render() {
    const level = levels[levelIndex];
    const owl = level.owl[state.owlIndex];
    const cells = [];
    level.map.forEach((line, row) => {
      for (let col = 0; col < line.length; col += 1) {
        const type = line[col];
        const isPlayer = state.row === row && state.col === col;
        const isOwl = owl[0] === row && owl[1] === col;
        const classes = ['cell'];
        if (type === '#') classes.push('wall');
        else if (type === '~') classes.push('shade');
        else if (type === '+') classes.push('glow');
        else if (type === '!') classes.push('thorn');
        else if (type === 'F') classes.push('goal');
        else if (type === 'S') classes.push('start');
        else classes.push('floor');
        const names = { '#': 'wall', '.': 'path', '~': 'deep shade', '+': 'glowbloom', '!': 'thornbush', F: 'moonflower', S: 'starting path' };
        let content = '';
        if (type === 'S' && !isPlayer) content += '<span class="start-mark" aria-hidden="true">◇</span>';
        if (type === '+' && !state.collectedGlow.has(`${row},${col}`)) content += '<span class="glow-mark" aria-hidden="true">✧</span>';
        if (type === '!') content += '<span class="thorn-mark" aria-hidden="true">✣</span>';
        if (type === 'F') content += '<span class="flower-mark" aria-hidden="true">✿</span>';
        if (isOwl) content += '<span class="owl" aria-hidden="true">◉</span>';
        if (isPlayer) content += '<span class="moth" aria-hidden="true">✦</span>';
        const occupied = isPlayer ? ', moth here' : '';
        const hazard = type === '!' ? ', costs two extra sparks' : '';
        cells.push(`<div class="${classes.join(' ')}" role="gridcell" aria-label="${names[type]}${hazard}${occupied}">${content}</div>`);
      }
    });
    board.innerHTML = cells.join('');
    const pct = Math.max(0, (state.energy / state.maxEnergy) * 100);
    energyValue.innerHTML = `${state.energy} <small>${state.energy === 1 ? 'spark' : 'sparks'}</small>`;
    energyFill.style.width = `${pct}%`;
    energyFill.classList.toggle('low', pct <= 28);
    energyBar.setAttribute('aria-valuenow', String(state.energy));
    energyBar.setAttribute('aria-valuetext', `${state.energy} of ${state.maxEnergy} lantern sparks remain`);
  }

  function renderChapters() {
    const list = $('chapter-list');
    list.innerHTML = '';
    levels.forEach((level, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `chapter-button${i === levelIndex ? ' active' : ''}`;
      button.disabled = i > maxUnlocked;
      button.setAttribute('aria-current', i === levelIndex ? 'step' : 'false');
      button.innerHTML = `<b>0${i + 1} ${i > maxUnlocked ? '· LOCKED' : ''}</b><span>${level.title.replace('The ', '')}</span>`;
      button.addEventListener('click', () => beginLevel(i));
      list.appendChild(button);
    });
  }

  function finishLost(reason) {
    state.ended = true;
    state.energy = Math.max(0, state.energy);
    render();
    setMessage('☁', 'Your light has gone out', reason || 'The garden will wait. Restart and try another path.', 'lost');
  }

  function winLevel() {
    state.ended = true;
    maxUnlocked = Math.max(maxUnlocked, Math.min(levelIndex + 1, levels.length - 1));
    const final = levelIndex === levels.length - 1;
    setMessage('✿', final ? 'The garden is awake' : 'Moonflower found!', final ? 'All three night paths are yours. Wander again whenever you like.' : 'A little more light blooms ahead. Choose the next night path below.', 'won');
    renderChapters();
  }

  function move(direction) {
    if (state.ended || !dirs[direction]) return;
    const [dr, dc] = dirs[direction];
    const nr = state.row + dr;
    const nc = state.col + dc;
    if (cellAt(nr, nc) === '#') {
      setMessage('☾', 'A quiet wall', 'No spark spent. Try another way around.', '');
      return;
    }

    state.row = nr;
    state.col = nc;
    state.turns += 1;
    const tile = cellAt(nr, nc);
    let cost = 1;
    if (tile === '~') cost += 1;
    if (tile === '!') cost += 2;
    state.energy -= cost;

    let collectedGlowNow = false;
    if (tile === '+') {
      const key = `${nr},${nc}`;
      if (!state.collectedGlow.has(key)) {
        state.collectedGlow.add(key);
        collectedGlowNow = true;
        state.energy = Math.min(state.maxEnergy, state.energy + 5);
      }
    }
    if (tile === 'F') {
      if (state.energy <= 0) {
        render();
        finishLost('The flower was close, but the last spark slipped away. Try a shorter route.');
        return;
      }
      render();
      winLevel();
      return;
    }

    const level = levels[levelIndex];
    state.owlIndex = (state.owlIndex + 1) % level.owl.length;
    const owl = level.owl[state.owlIndex];
    let owlHit = owl[0] === state.row && owl[1] === state.col;
    if (owlHit) state.energy -= 3;
    render();
    if (state.energy <= 0) {
      finishLost(owlHit ? 'The owl scattered your final sparks. Restart and slip past its patrol.' : 'Your lantern ran dry. Restart and look for a glowbloom.');
      return;
    }
    if (owlHit) setMessage('☄', 'The owl brushed past!', `It cost 3 extra sparks. ${state.energy} remain — watch its patrol.`, '');
    else if (tile === '~') setMessage('☾', 'The shade is deep', `Two sparks spent on that step. ${state.energy} remain.`, '');
    else if (tile === '!') setMessage('✧', 'Mind the brambles', `Thorns cost two extra sparks. ${state.energy} remain.`, '');
    else if (collectedGlowNow) setMessage('✧', 'A little glow returned', `The bloom lent you 5 sparks. ${state.energy} remain.`, '');
    else setMessage('☾', 'The night is still', `${state.energy} sparks remain. Listen for the owl.`, '');
  }

  document.querySelectorAll('.move-button').forEach((button) => {
    button.addEventListener('click', () => move(button.dataset.dir));
  });
  $('restart').addEventListener('click', () => beginLevel(levelIndex));
  document.addEventListener('keydown', (event) => {
    const target = event.target;
    if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
    const key = event.key.toLowerCase();
    const map = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
    if (map[key]) {
      event.preventDefault();
      move(map[key]);
    } else if (key === 'r') {
      event.preventDefault();
      beginLevel(levelIndex);
    }
  });

  beginLevel(0);
})();
