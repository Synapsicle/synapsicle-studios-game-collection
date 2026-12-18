(() => {
  'use strict';

  const makeLevel = (name, title, mission, description, route, arrows, extras = [], parkAt = [], parcelAt = null) => {
    const roads = new Set(route.map(([x, y]) => `${x},${y}`));
    extras.forEach(([x, y]) => roads.add(`${x},${y}`));
    const arrowMap = {};
    arrows.forEach(([x, y, dir]) => { arrowMap[`${x},${y}`] = dir; });
    return {
      name, title, mission, description, route, arrows: arrowMap, roads,
      start: route[0], parcel: parcelAt || route[Math.floor(route.length / 2) - 1],
      goal: route[route.length - 1], parks: new Set(parkAt.map(([x, y]) => `${x},${y}`))
    };
  };

  const levels = [
    makeLevel('01', 'The Corner Shop', 'A sweet little parcel', 'The bakery has packed a box of honey buns. Pick it up, then deliver it to the blue door on Maple Lane.',
      [[0,3],[1,3],[2,3],[2,2],[3,2],[4,2],[4,3],[4,4],[5,4],[6,4]],
      [[2,3,'up'],[4,2,'down'],[4,4,'right']],
      [[2,4],[3,4],[5,2],[5,3],[1,2],[1,1]], [[3,5]]),
    makeLevel('02', 'The Garden Gate', 'A note for the gardener', 'A folded note is waiting by the little flower stall. Take the dogleg through Cedar Square to the green garden gate.',
      [[0,5],[1,5],[2,5],[3,5],[3,4],[3,3],[2,3],[2,2],[3,2],[4,2],[4,3],[4,4],[5,4],[6,4]],
      [[3,5,'up'],[2,3,'up'],[4,2,'down'],[4,4,'right']],
      [[1,4],[1,3],[3,1],[4,1],[5,2],[5,3],[6,3]], [[1,2]]),
    makeLevel('03', 'The Clockmaker', 'A tiny brass key', 'The clockmaker needs a tiny brass key before the noon chime. Collect it at the workshop and follow the lane around the clock tower.',
      [[0,1],[1,1],[2,1],[2,2],[2,3],[3,3],[4,3],[4,2],[5,2],[5,3],[5,4],[5,5],[6,5]],
      [[2,1,'down'],[4,3,'up'],[5,2,'down'],[5,5,'right']],
      [[1,2],[1,3],[3,1],[4,1],[3,4],[4,4],[6,2]], [[0,4]], [4,3]),
    makeLevel('04', 'Home by Starlight', 'A star for the doorstep', 'One last delivery: a paper star for the little house at the end of Winding Way. Mind the turns and trust the arrows.',
      [[0,6],[1,6],[2,6],[2,5],[2,4],[3,4],[4,4],[4,3],[4,2],[3,2],[2,2],[2,1],[3,1],[4,1],[5,1],[5,2],[5,3],[5,4],[5,5],[6,5]],
      [[2,6,'up'],[4,4,'up'],[4,2,'left'],[2,2,'up'],[5,1,'down'],[5,5,'right']],
      [[1,5],[1,4],[3,5],[3,3],[6,1],[6,2],[6,3],[4,5]], [[0,2],[1,0]], [4,4])
  ];

  const directions = {
    up: { dx: 0, dy: -1, key: '↑' }, down: { dx: 0, dy: 1, key: '↓' },
    left: { dx: -1, dy: 0, key: '←' }, right: { dx: 1, dy: 0, key: '→' }
  };
  const keyToDirection = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
  const board = document.getElementById('game-board');
  const feedback = document.getElementById('feedback');
  const feedbackIcon = document.getElementById('feedback-icon');
  const moveCount = document.getElementById('move-count');
  const overlay = document.getElementById('win-overlay');
  const appShell = document.querySelector('.app-shell');
  const undoButton = document.getElementById('undo-button');
  let stage = 0;
  let player = [...levels[0].start];
  let hasParcel = false;
  let moves = 0;
  let history = [];
  let completed = new Set();
  let stageComplete = false;
  let message = 'A new route is waiting.';
  let alertMessage = false;

  const keyOf = (x, y) => `${x},${y}`;
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const level = () => levels[stage];

  function setMessage(text, isAlert = false, icon = '✦') {
    message = text;
    alertMessage = isAlert;
    feedbackIcon.textContent = icon;
    feedback.textContent = text;
    feedback.parentElement.classList.toggle('is-alert', isAlert);
  }

  function render() {
    const current = level();
    board.replaceChildren();
    board.setAttribute('aria-label', `${current.title} map. ${hasParcel ? 'Parcel collected.' : 'Parcel not collected.'}`);
    document.getElementById('stage-title').textContent = current.title;
    document.getElementById('ticket-number').textContent = `NO. ${current.name}`;
    document.getElementById('mission-title').textContent = current.mission;
    document.getElementById('mission-description').textContent = current.description;
    document.getElementById('move-count').textContent = String(moves);
    document.getElementById('mission-icon').textContent = stage === 2 ? '⚿' : stage === 3 ? '✦' : stage === 1 ? '✉' : '▣';
    document.getElementById('feedback').textContent = message;
    document.getElementById('feedback-icon').textContent = alertMessage ? '!' : hasParcel ? '✓' : '✦';
    feedback.parentElement.classList.toggle('is-alert', alertMessage);
    undoButton.disabled = stageComplete || history.length === 0;
    const progress = hasParcel ? 100 : (moves > 0 ? 25 : 0);
    document.getElementById('progress-fill').style.width = `${progress}%`;
    document.getElementById('progress-label').textContent = hasParcel ? 'PICKUP COMPLETE — DELIVERY STILL REQUIRED' : moves ? 'ON THE WAY' : 'NOT STARTED';
    document.getElementById('pickup-stop').classList.toggle('done', hasParcel);
    document.getElementById('drop-stop').classList.toggle('done', hasParcel);

    const nav = document.getElementById('stage-nav');
    nav.replaceChildren();
    levels.forEach((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `stage-button${index === stage ? ' active' : ''}${completed.has(index) ? ' completed' : ''}`;
      button.textContent = item.name;
      button.setAttribute('aria-label', `Route ${item.name}: ${item.title}${completed.has(index) ? ', delivered' : ''}`);
      button.setAttribute('aria-current', index === stage ? 'step' : 'false');
      const unlockedThrough = completed.size ? Math.min(levels.length - 1, Math.max(...completed) + 1) : 0;
      button.disabled = index > unlockedThrough;
      button.addEventListener('click', () => loadStage(index));
      nav.append(button);
    });

    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const cellKey = keyOf(x, y);
        const isRoad = current.roads.has(cellKey);
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = `tile ${isRoad ? 'road' : 'block'}${current.parks.has(cellKey) ? ' park' : ''}`;
        tile.dataset.x = String(x);
        tile.dataset.y = String(y);
        tile.setAttribute('role', 'gridcell');
        if (!isRoad) {
          tile.disabled = true;
          tile.tabIndex = -1;
          tile.setAttribute('aria-label', current.parks.has(cellKey) ? 'Pocket park' : 'City block');
        } else {
          const isStart = same([x, y], current.start);
          const isGoal = same([x, y], current.goal);
          const isParcel = same([x, y], current.parcel);
          const isPlayer = same([x, y], player);
          tile.classList.toggle('current-tile', isPlayer);
          tile.classList.toggle('goal-waiting', isGoal && !hasParcel);
          tile.classList.toggle('goal-ready', isGoal && hasParcel);
          let label = `Street at column ${x + 1}, row ${y + 1}`;
          if (isStart) label += ', courier starts here';
          if (isParcel && !hasParcel) label += ', parcel pickup';
          if (isGoal) label += hasParcel ? ', delivery doorstep' : ', doorstep, parcel required first';
          if (current.arrows[cellKey]) label += `, one-way exit ${current.arrows[cellKey]}`;
          if (isPlayer) label += ', courier is here';
          tile.setAttribute('aria-label', label);
          tile.title = label;
          tile.setAttribute('aria-disabled', isPlayer ? 'true' : 'false');
          const arrow = current.arrows[cellKey];
          if (arrow) {
            const oneWay = document.createElement('span');
            oneWay.className = 'one-way';
            oneWay.setAttribute('aria-hidden', 'true');
            oneWay.textContent = directions[arrow].key;
            tile.append(oneWay);
          }
          if (isStart && !isPlayer) {
            const startMark = document.createElement('span');
            startMark.className = 'marker';
            startMark.textContent = 'S';
            startMark.setAttribute('aria-hidden', 'true');
            tile.append(startMark);
          }
          if (isGoal) {
            const goal = document.createElement('span');
            goal.className = 'marker doorstep';
            goal.textContent = '⌂';
            goal.setAttribute('aria-hidden', 'true');
            tile.append(goal);
          }
          if (isParcel && !hasParcel) {
            const parcel = document.createElement('span');
            parcel.className = 'marker parcel';
            parcel.textContent = '✦';
            parcel.setAttribute('aria-hidden', 'true');
            tile.append(parcel);
          } else if (isParcel && hasParcel) {
            const picked = document.createElement('span');
            picked.className = 'picked-mark';
            picked.textContent = '✓';
            picked.setAttribute('aria-hidden', 'true');
            tile.append(picked);
          }
          if (isPlayer) {
            const courier = document.createElement('span');
            courier.className = 'marker player';
            courier.textContent = '✦';
            courier.setAttribute('aria-hidden', 'true');
            const here = document.createElement('span');
            here.className = 'here-label';
            here.textContent = 'YOU';
            here.setAttribute('aria-hidden', 'true');
            tile.append(courier, here);
          }
          tile.addEventListener('click', onTileClick);
        }
        board.append(tile);
      }
    }
  }

  function onTileClick(event) {
    if (stageComplete) return;
    const x = Number(event.currentTarget.dataset.x);
    const y = Number(event.currentTarget.dataset.y);
    const dx = x - player[0];
    const dy = y - player[1];
    if (Math.abs(dx) + Math.abs(dy) !== 1) {
      setMessage('Choose a neighboring street to take your next step.', true, '↔');
      render();
      return;
    }
    const direction = Object.entries(directions).find(([, value]) => value.dx === dx && value.dy === dy)?.[0];
    if (direction) move(direction);
  }

  function move(direction) {
    if (stageComplete) return;
    const current = level();
    const arrowHere = current.arrows[keyOf(...player)];
    if (arrowHere && arrowHere !== direction) {
      setMessage(`This is a one-way street. Head ${arrowHere} to keep going.`, true, '↗');
      render();
      return;
    }
    const vector = directions[direction];
    const destination = [player[0] + vector.dx, player[1] + vector.dy];
    if (destination[0] < 0 || destination[0] > 6 || destination[1] < 0 || destination[1] > 6 || !current.roads.has(keyOf(...destination))) {
      setMessage('That block has no street through it. Try another way around.', true, '↶');
      render();
      return;
    }
    if (!hasParcel && same(destination, current.goal)) {
      setMessage('The doorstep is right there, but first stop by for the parcel.', true, '✦');
      render();
      return;
    }
    history.push({ player: [...player], hasParcel, moves });
    player = destination;
    moves++;
    if (!hasParcel && same(player, current.parcel)) {
      hasParcel = true;
      setMessage('Parcel picked up! Now find the marked doorstep.', false, '✉');
    } else if (same(player, current.goal) && hasParcel) {
      setMessage('Delivered! The whole block is smiling.', false, '♥');
      render();
      completeLevel();
      return;
    } else {
      setMessage(`One step ${direction}. Nice route planning.`, false, '✦');
    }
    render();
  }

  function undo() {
    if (stageComplete || !history.length) return;
    const previous = history.pop();
    player = previous.player;
    hasParcel = previous.hasParcel;
    moves = previous.moves;
    stageComplete = false;
    setOverlayVisible(false);
    setMessage('Last step undone. Your route is back in your hands.', false, '↶');
    render();
  }

  function reset() {
    stageComplete = false;
    player = [...level().start];
    hasParcel = false;
    moves = 0;
    history = [];
    setOverlayVisible(false);
    setMessage('Route reset. Take a fresh look at the map.', false, '⟲');
    render();
    board.querySelector('.current-tile')?.focus({ preventScroll: true });
  }

  function loadStage(index) {
    const unlockedThrough = completed.size ? Math.min(levels.length - 1, Math.max(...completed) + 1) : 0;
    if (index < 0 || index >= levels.length || index > unlockedThrough) return;
    stage = index;
    stageComplete = false;
    player = [...level().start];
    hasParcel = false;
    moves = 0;
    history = [];
    setOverlayVisible(false);
    setMessage(`Route ${level().name} is ready. Find the parcel first.`, false, '✦');
    render();
  }

  function completeLevel() {
    stageComplete = true;
    completed.add(stage);
    const final = stage === levels.length - 1;
    document.getElementById('final-moves').textContent = String(moves);
    document.getElementById('stage-complete-label').textContent = `ROUTE ${level().name}`;
    document.getElementById('win-title').textContent = final ? 'The city is in good hands.' : 'Right on the doorstep.';
    document.getElementById('win-copy').textContent = final ? 'Every little delivery made it home. You are a true Starling.' : `${level().mission} — safely home in ${moves} steps.`;
    const nextButton = document.getElementById('next-button');
    nextButton.innerHTML = final ? 'Play from the beginning <span aria-hidden="true">↻</span>' : 'Next route <span aria-hidden="true">→</span>';
    render();
    setOverlayVisible(true);
    nextButton.focus();
  }

  function setOverlayVisible(visible) {
    overlay.hidden = !visible;
    appShell.inert = visible;
  }

  document.getElementById('undo-button').addEventListener('click', undo);
  document.getElementById('reset-button').addEventListener('click', reset);
  document.getElementById('replay-button').addEventListener('click', reset);
  document.getElementById('next-button').addEventListener('click', () => {
    if (stage === levels.length - 1) {
      completed.clear();
      loadStage(0);
    } else loadStage(stage + 1);
  });
  document.addEventListener('keydown', event => {
    if (overlay.hidden === false) {
      if (event.key === 'Escape') {
        setOverlayVisible(false);
        board.querySelector('.current-tile')?.focus({ preventScroll: true });
      } else if (event.key === 'Tab') {
        const focusable = [...overlay.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first) {
          event.preventDefault();
        } else if (event.shiftKey && (document.activeElement === first || !overlay.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !overlay.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
      return;
    }
    const direction = keyToDirection[event.key];
    if (!direction) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) return;
    event.preventDefault();
    if (stageComplete) return;
    move(direction);
  });

  render();
})();
