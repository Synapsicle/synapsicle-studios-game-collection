(function (root) {
  'use strict';

  const keyOf = (x, y) => `${x},${y}`;
  const parseKey = (key) => key.split(',').map(Number);
  const crossCells = [];
  for (let y = 0; y < 7; y += 1) {
    for (let x = 0; x < 7; x += 1) {
      if ((x >= 2 && x <= 4) || (y >= 2 && y <= 4)) crossCells.push(keyOf(x, y));
    }
  }
  const diamondCells = [];
  for (let y = 0; y < 5; y += 1) {
    for (let x = 0; x < 5; x += 1) {
      if (Math.abs(x - 2) + Math.abs(y - 2) <= 3) diamondCells.push(keyOf(x, y));
    }
  }
  const longhouseCells = [];
  for (let y = 0; y < 7; y += 1) {
    for (let x = 0; x < 9; x += 1) {
      if (y >= 2 && y <= 4 || x >= 2 && x <= 6) longhouseCells.push(keyOf(x, y));
    }
  }

  const BOARDS = [
    { id: 'crossroads', name: 'The Crossroads', width: 7, height: 7, center: keyOf(3, 3), cells: crossCells, count: 33, note: 'A familiar four-way clearing.' },
    { id: 'tide-pool', name: 'The Tide Pool', width: 5, height: 5, center: keyOf(2, 2), cells: diamondCells, count: 21, note: 'A compact shape with a changing edge.' },
    { id: 'longhouse', name: 'The Longhouse', width: 9, height: 7, center: keyOf(4, 3), cells: longhouseCells, count: 47, note: 'A broad hall, open at its heart.' }
  ].map((board) => ({ ...board, cells: [...board.cells], cellSet: new Set(board.cells) }));

  function createState(boardIndex = 0) {
    const index = ((boardIndex % BOARDS.length) + BOARDS.length) % BOARDS.length;
    const board = BOARDS[index];
    const holes = new Set(board.cells);
    holes.delete(board.center);
    return { boardIndex: index, holes, selected: null, history: [], moves: 0, phase: 'playing', message: 'Choose a stone, then choose the empty hole to jump into.' };
  }

  function legalMoves(state) {
    const board = BOARDS[state.boardIndex];
    const moves = [];
    for (const from of state.holes) {
      const [x, y] = parseKey(from);
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const over = keyOf(x + dx, y + dy);
        const to = keyOf(x + 2 * dx, y + 2 * dy);
        if (board.cellSet.has(over) && board.cellSet.has(to) && state.holes.has(over) && !state.holes.has(to)) {
          moves.push({ from, over, to });
        }
      }
    }
    return moves;
  }

  function snapshot(state) {
    return { holes: new Set(state.holes), moves: state.moves, phase: state.phase, message: state.message };
  }

  function applyMove(state, from, to) {
    if (state.phase !== 'playing') return { ok: false, reason: 'finished' };
    const move = legalMoves(state).find((candidate) => candidate.from === from && candidate.to === to);
    if (!move) return { ok: false, reason: 'illegal' };
    state.history.push(snapshot(state));
    state.holes.delete(move.from);
    state.holes.delete(move.over);
    state.holes.add(move.to);
    state.moves += 1;
    state.selected = null;
    const remaining = state.holes.size;
    if (remaining === 1) {
      state.phase = 'won';
      state.message = move.to === BOARDS[state.boardIndex].center
        ? 'A perfect finish — one stone rests in the heart. The next board is ready when you are.'
        : 'One stone left — board cleared. Leave it in the center for the perfect finish; choose Next board when ready.';
    } else if (legalMoves(state).length === 0) {
      state.phase = 'stuck';
      state.message = `${remaining} stones remain, and no jumps are possible. Undo a move or restart this board.`;
    } else {
      state.message = `${remaining} stones remain. Find the next open landing.`;
    }
    return { ok: true, move, phase: state.phase, remaining };
  }

  function undo(state) {
    if (!state.history.length) return false;
    const previous = state.history.pop();
    state.holes = new Set(previous.holes);
    state.moves = previous.moves;
    state.phase = 'playing';
    state.message = 'Last jump undone. Choose a stone to continue.';
    state.selected = null;
    return true;
  }

  function restart(state) {
    const fresh = createState(state.boardIndex);
    Object.assign(state, fresh);
    state.message = 'Board reset. Choose a stone, then choose the empty hole to jump into.';
    return state;
  }

  function nextBoard(state) {
    if (state.phase !== 'won') return false;
    const fresh = createState((state.boardIndex + 1) % BOARDS.length);
    Object.assign(state, fresh);
    state.message = `A new study: ${BOARDS[state.boardIndex].name}. The center waits.`;
    return true;
  }

  const rules = { BOARDS, keyOf, parseKey, createState, legalMoves, applyMove, undo, restart, nextBoard };
  if (typeof module !== 'undefined' && module.exports) module.exports = rules;
  if (!root.document) return;

  const doc = root.document;
  const boardEl = doc.getElementById('board');
  const statusEl = doc.getElementById('game-status');
  const pegCountEl = doc.getElementById('peg-count');
  const boardNameEl = doc.getElementById('board-name');
  const boardKickerEl = doc.getElementById('board-kicker');
  const undoButton = doc.getElementById('undo-button');
  const restartButton = doc.getElementById('restart-button');
  const nextButton = doc.getElementById('next-button');
  const choicesEl = doc.getElementById('board-choices');
  const startDialog = doc.getElementById('start-dialog');
  const helpDialog = doc.getElementById('help-dialog');
  let state = createState();
  let startFocus = null;

  function updateBoardChoice(restoreFocus = false) {
    choicesEl.replaceChildren();
    BOARDS.forEach((board, index) => {
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'board-choice';
      button.textContent = `0${index + 1}`;
      button.setAttribute('aria-label', `Board ${index + 1}: ${board.name}`);
      if (index === state.boardIndex) button.setAttribute('aria-current', 'step');
      button.addEventListener('click', (event) => {
        const restoreFocus = event.detail === 0 || doc.activeElement === button;
        state = createState(index);
        state.message = `${board.name} selected. Choose a stone to begin.`;
        render(restoreFocus);
      });
      choicesEl.append(button);
    });
    if (restoreFocus) choicesEl.querySelector('[aria-current="step"]')?.focus({ preventScroll: true });
  }

  function render(restoreBoardChoiceFocus = false) {
    const board = BOARDS[state.boardIndex];
    boardEl.style.setProperty('--board-width', board.width);
    boardEl.style.setProperty('--board-ratio', `${board.width} / ${board.height}`);
    boardEl.setAttribute('aria-label', `${board.name} board, ${state.holes.size} stones remaining`);
    boardNameEl.textContent = board.name;
    boardKickerEl.textContent = `Board ${state.boardIndex + 1} · ${board.count} holes`;
    pegCountEl.textContent = String(state.holes.size);
    statusEl.textContent = state.message;
    undoButton.disabled = state.history.length === 0;
    restartButton.disabled = false;
    nextButton.hidden = state.phase !== 'won';
    const targets = new Set(state.selected ? legalMoves(state).filter((move) => move.from === state.selected).map((move) => move.to) : []);
    const fragment = doc.createDocumentFragment();
    for (let y = 0; y < board.height; y += 1) {
      for (let x = 0; x < board.width; x += 1) {
        const key = keyOf(x, y);
        if (!board.cellSet.has(key)) {
          const voidCell = doc.createElement('span');
          voidCell.className = 'void';
          voidCell.setAttribute('aria-hidden', 'true');
          fragment.append(voidCell);
          continue;
        }
        const occupied = state.holes.has(key);
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = `hole${occupied ? ' occupied' : ''}${state.selected === key ? ' selected' : ''}${targets.has(key) ? ' destination' : ''}`;
        button.dataset.key = key;
        button.setAttribute('aria-label', `Row ${y + 1}, column ${x + 1}, ${occupied ? 'stone' : 'empty hole'}${key === board.center ? ', center' : ''}`);
        button.setAttribute('aria-pressed', String(state.selected === key));
        button.title = `${occupied ? 'Stone' : 'Empty hole'}${key === board.center ? ' · center' : ''}`;
        button.disabled = state.phase === 'won';
        button.addEventListener('click', onHoleClick);
        button.addEventListener('keydown', onHoleKeydown);
        fragment.append(button);
      }
    }
    boardEl.replaceChildren(fragment);
    updateBoardChoice(restoreBoardChoiceFocus);
  }

  function onHoleClick(event) {
    const key = event.currentTarget.dataset.key;
    if (state.phase !== 'playing') return;
    if (state.selected && key === state.selected) {
      state.selected = null;
      state.message = 'Stone unselected. Choose another stone.';
    } else if (state.selected && !state.holes.has(key)) {
      const result = applyMove(state, state.selected, key);
      if (!result.ok) state.message = 'That is not an open straight jump. Choose a glowing nearby hole or another stone.';
    } else if (state.holes.has(key)) {
      state.selected = key;
      const available = legalMoves(state).some((move) => move.from === key);
      state.message = available ? 'Stone selected. Choose a highlighted empty hole to jump into.' : 'This stone has no jump right now. Try another one.';
    } else if (state.selected) {
      state.message = 'Choose an empty hole two spaces away in a straight line.';
    }
    render();
    const focusKey = state.selected || key;
    const next = boardEl.querySelector(`[data-key="${focusKey}"]`);
    if (next) next.focus({ preventScroll: true });
  }

  function onHoleKeydown(event) {
    const [x, y] = parseKey(event.currentTarget.dataset.key);
    const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    if (!dirs[event.key]) return;
    event.preventDefault();
    const [dx, dy] = dirs[event.key];
    const board = BOARDS[state.boardIndex];
    let nx = x + dx;
    let ny = y + dy;
    while (nx >= 0 && ny >= 0 && nx < board.width && ny < board.height) {
      const candidate = boardEl.querySelector(`[data-key="${keyOf(nx, ny)}"]`);
      if (candidate) { candidate.focus(); return; }
      nx += dx; ny += dy;
    }
  }

  undoButton.addEventListener('click', () => { undo(state); render(); });
  restartButton.addEventListener('click', () => {
    restart(state);
    render();
    const firstStone = boardEl.querySelector('.occupied');
    if (firstStone) firstStone.focus();
  });
  nextButton.addEventListener('click', () => {
    if (nextBoard(state)) {
      render();
      boardEl.querySelector('.occupied')?.focus();
    }
  });
  doc.getElementById('start-button').addEventListener('click', () => {
    startDialog.close();
    boardEl.querySelector('.occupied')?.focus();
  });
  doc.getElementById('help-button').addEventListener('click', () => {
    startFocus = doc.activeElement;
    helpDialog.showModal();
    doc.getElementById('close-help-action').focus();
  });
  const closeHelp = () => {
    helpDialog.close();
    if (startFocus?.isConnected) startFocus.focus();
  };
  doc.getElementById('close-help').addEventListener('click', closeHelp);
  doc.getElementById('close-help-action').addEventListener('click', closeHelp);
  doc.getElementById('start-help-button')?.addEventListener('click', () => {
    startDialog.close();
    helpDialog.showModal();
    doc.getElementById('close-help-action').focus();
  });
  startDialog.addEventListener('close', () => {
    if (doc.activeElement === doc.body) boardEl.querySelector('.occupied')?.focus();
  });
  render();
  if (!startDialog.open) startDialog.showModal();
})(typeof window !== 'undefined' ? window : globalThis);
