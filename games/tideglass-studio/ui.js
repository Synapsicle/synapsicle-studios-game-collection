(function () {
  'use strict';

  const engine = window.TideglassEngine;
  const mount = document.getElementById('view-mount');
  const toast = document.getElementById('toast');
  const engineWarning = document.getElementById('engine-warning');
  const replayNav = document.getElementById('nav-replay');

  const PHASES = ['Low', 'Slack', 'High'];
  const PHASE_SYMBOL = { Low: '○', Slack: '△', High: '□' };
  const BRANCHES = ['upper', 'middle', 'lower'];
  const BRANCH_TITLE = { upper: 'Upper', middle: 'Middle', lower: 'Lower' };
  const NODE_POSITION = {
    Dock: [60, 150],
    F1: [175, 150],
    'F1-upper': [300, 85],
    'F1-middle': [300, 150],
    'F1-lower': [300, 215],
    Merge: [425, 150],
    F2: [540, 150],
    'F2-upper': [665, 85],
    'F2-middle': [665, 150],
    'F2-lower': [665, 215],
    Rescue: [790, 150]
  };

  if (!engine) {
    engineWarning.hidden = false;
    return;
  }

  let state = engine.createSession({});
  let screen = 'studio';
  let selectedBadges = { F1: null, F2: null };
  let lastReplay = null;
  let replayIndex = 0;
  let toastTimer = null;
  let runNotice = '';
  let selectedCardId = state.forecastCardId;
  let activeCardId = selectedCardId;

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function phaseClass(phase) {
    if (phase === 'Low') return 'low';
    if (phase === 'Slack') return 'slack';
    return 'high';
  }

  function badgeMarkup(phase, compact) {
    const glyph = PHASE_SYMBOL[phase] || '';
    return `<span class="phase-badge ${phaseClass(phase)}${compact ? ' compact' : ''}"><span class="phase-glyph" aria-hidden="true">${glyph}</span>${escapeHtml(phase)}</span>`;
  }

  function branchLabel(forkId, branchId) {
    return `${BRANCH_TITLE[branchId]} ${forkId === 'F1' ? '1' : '2'}`;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toast.hidden = true; }, 2800);
  }

  function apply(result) {
    if (!result) {
      showToast('The game action returned no result.');
      return false;
    }
    if (result.error) {
      showToast(result.error);
      return false;
    }
    state = result.state;
    runNotice = '';
    const latestEvent = state && Array.isArray(state.replayEvents)
      ? state.replayEvents[state.replayEvents.length - 1]
      : null;
    if (latestEvent && latestEvent.type === 'undertow') {
      const forkName = latestEvent.forkId === 'F1' ? 'Fork 1' : 'Fork 2';
      runNotice = `Undertow! The boat returned to ${forkName}. Move ${latestEvent.moveNumber} of 6 used.`;
    }
    if (state && state.result) {
      lastReplay = captureReplay();
      replayIndex = Math.max(0, (lastReplay.events || []).length - 1);
    }
    render();
    return true;
  }

  function captureReplay() {
    const replay = engine.getReplay(state);
    return replay ? {
      ...replay,
      authoringMetadata: { forecastCardId: activeCardId }
    } : null;
  }

  function createSessionForCard(cardId, preserveBadges) {
    const oldBadges = preserveBadges && state ? state.badges : null;
    let next = engine.createSession({ cardId });
    if (!oldBadges) return next;

    for (const forkId of ['F1', 'F2']) {
      for (const branchId of BRANCHES) {
        const desiredPhase = oldBadges[forkId][branchId];
        if (next.badges[forkId][branchId] === desiredPhase) continue;
        const otherBranch = BRANCHES.find((candidate) => next.badges[forkId][candidate] === desiredPhase);
        if (otherBranch) {
          const swapped = engine.swapBadges(next, forkId, branchId, otherBranch);
          if (swapped && !swapped.error) next = swapped.state;
        }
      }
    }
    return next;
  }

  function startTutorial() {
    const reset = engine.resetRun(state);
    if (reset && !reset.error) state = reset.state;
    activeCardId = selectedCardId;
    lastReplay = null;
    replayIndex = 0;
    selectedBadges = { F1: null, F2: null };
    runNotice = '';
    screen = 'past';
    render();
  }

  function exitRun() {
    const reset = engine.resetRun(state);
    if (reset && !reset.error) state = reset.state;
    selectedBadges = { F1: null, F2: null };
    runNotice = '';
    screen = 'studio';
    render();
  }

  function showStudio() {
    if (screen !== 'studio') {
      const reset = engine.resetRun(state);
      if (reset && !reset.error) state = reset.state;
    }
    screen = 'studio';
    selectedBadges = { F1: null, F2: null };
    runNotice = '';
    render();
  }

  function selectBadge(forkId, branchId) {
    const first = selectedBadges[forkId];
    if (!first) {
      selectedBadges[forkId] = branchId;
      render();
      return;
    }
    if (first === branchId) {
      selectedBadges[forkId] = null;
      render();
      return;
    }
    const result = engine.swapBadges(state, forkId, first, branchId);
    if (result && !result.error) {
      state = result.state;
      selectedBadges[forkId] = null;
      showToast(`${forkId === 'F1' ? 'Fork 1' : 'Fork 2'} badges swapped.`);
      render();
    } else if (result && result.error) {
      showToast(result.error);
    }
  }

  function routeSvg(route, edges, badges, currentNode) {
    const edgeMarkup = (edges || []).map(([from, to]) => {
      const start = NODE_POSITION[from];
      const end = NODE_POSITION[to];
      if (!start || !end) return '';
      return `<line class="route-edge ${currentNode === to ? 'completed' : ''}" x1="${start[0]}" y1="${start[1]}" x2="${end[0]}" y2="${end[1]}" />`;
    }).join('');

    const nodeMarkup = (route || []).map((node) => {
      const point = NODE_POSITION[node.id];
      if (!point) return '';
      const [x, y] = point;
      const isBranch = node.kind === 'branch';
      const phase = isBranch && badges && badges[node.forkId] ? badges[node.forkId][node.branchId] : null;
      const selected = isBranch && selectedBadges[node.forkId] === node.branchId;
      const current = currentNode === node.id;
      const radius = isBranch ? 15 : 18;
      const labelY = isBranch ? y + 31 : y + 34;
      const badgeLine = isBranch && phase
        ? `<text class="route-badge-label" x="${x}" y="${y - 24}">${escapeHtml(PHASE_SYMBOL[phase])} ${escapeHtml(phase)}</text>`
        : '';
      const boat = current
        ? `<circle class="route-boat" cx="${x}" cy="${y}" r="6" aria-label="Boat location" />`
        : '';
      return `<g class="route-stop ${selected ? 'is-selected' : ''}">
        <circle class="route-node ${current ? 'current' : ''} ${node.kind === 'goal' ? 'goal' : ''}" cx="${x}" cy="${y}" r="${radius}" />
        ${boat}
        ${badgeLine}
        <text class="route-node-label" x="${x}" y="${labelY}">${escapeHtml(node.label)}</text>
      </g>`;
    }).join('');

    return `<div class="route-map-wrap"><svg class="route-map" viewBox="0 0 850 285" role="img" aria-label="Fixed harbor route with two forks and phase badges">
      <title>Harbor route diagram</title>
      ${edgeMarkup}${nodeMarkup}
    </svg></div>`;
  }

  function badgeEditorFork(forkId, badges) {
    const branches = BRANCHES.map((branchId) => {
      const selected = selectedBadges[forkId] === branchId;
      return `<button class="branch-card ${selected ? 'is-selected' : ''}" type="button"
        data-action="select-badge" data-fork="${forkId}" data-branch="${branchId}"
        aria-pressed="${selected}" aria-label="${selected ? 'Selected ' : ''}${escapeHtml(branchLabel(forkId, branchId))}, ${escapeHtml(badges[forkId][branchId])} badge. Select another branch to swap.">
        <span class="branch-label">${escapeHtml(branchLabel(forkId, branchId))}</span>
        ${badgeMarkup(badges[forkId][branchId])}
      </button>`;
    }).join('');
    return `<section class="fork-card" aria-label="Edit ${forkId === 'F1' ? 'Fork 1' : 'Fork 2'} badges">
      <div class="fork-card-head"><div class="fork-name"><span class="fork-index">${forkId === 'F1' ? '01' : '02'}</span>${forkId === 'F1' ? 'Fork 1' : 'Fork 2'}</div><span class="tag muted">3 phases</span></div>
      <div class="branch-list">${branches}</div>
    </section>`;
  }

  function renderStudio() {
    const futureView = engine.getFutureView(state);
    const badges = futureView.badges;
    const forecastCards = engine.listForecastCards();
    const forecastOptions = forecastCards.map((card) => `<option value="${escapeHtml(card.id)}" ${card.id === selectedCardId ? 'selected' : ''}>F1 ${escapeHtml(card.phases.F1)} · F2 ${escapeHtml(card.phases.F2)}</option>`).join('');
    mount.innerHTML = `
      <div class="page-header">
        <div><p class="eyebrow">LEVEL WORKSPACE · FIRST SLICE</p><h1>Harbor signal test</h1><p>Rearrange the phase badges, then hand a two-symbol forecast from the Past to a Future player navigating the route.</p></div>
        <span class="page-count">ONE FIXED ROUTE · TWO FORKS</span>
      </div>
      <div class="layout-grid">
        <div class="stack">
          <section class="panel">
            <div class="panel-head"><div><h2 class="panel-title">Route preview</h2><p class="panel-subtitle">Fixed geometry · all three phase badges stay assigned at each fork</p></div><span class="tag teal">AUTHORING VIEW</span></div>
            <div class="panel-body">
              ${routeSvg(futureView.route, futureView.edges, badges, null)}
              <div class="route-map-legend"><span class="legend-item"><span class="legend-dot"></span> Phase badge on a route</span><span class="legend-item">○ Low</span><span class="legend-item">△ Slack</span><span class="legend-item">□ High</span></div>
            </div>
          </section>
          <section class="panel">
            <div class="panel-head"><div><h2 class="panel-title">Arrange the route chart</h2><p class="panel-subtitle">Choose two branches at the same fork to swap their badges.</p></div><span class="tag gold">SWAP ONLY</span></div>
            <div class="panel-body">
              <div class="fork-grid">${badgeEditorFork('F1', badges)}${badgeEditorFork('F2', badges)}</div>
              <p class="swap-hint"><span class="swap-hint-icon" aria-hidden="true">✳</span><span>Each fork always keeps one Low, one Slack, and one High. The route stays solvable; the badge layout changes which branch the Future player should choose.</span></p>
            </div>
          </section>
        </div>
        <aside class="stack">
          <section class="info-card">
            <span class="tag teal">WHAT THIS SLICE TESTS</span>
            <h2>A signal, then a route.</h2>
            <p>The Past player sends two forecast symbols. The Future player combines them with this route chart to choose the matching branch at each fork.</p>
            <div class="stat-row"><div class="stat"><strong>3</strong><span>Signal symbols</span></div><div class="stat"><strong>2</strong><span>Fork choices</span></div><div class="stat"><strong>6</strong><span>Moves to rescue</span></div></div>
          </section>
          <section class="panel">
            <div class="panel-head"><div><h2 class="panel-title">Run the tutorial</h2><p class="panel-subtitle">One player sends; the other reads and steers.</p></div></div>
            <div class="panel-body">
              <div class="note-box"><span class="note-mark" aria-hidden="true">◉</span><span>This build is session-only. Badge edits and runs reset when you close the page.</span></div>
              <div class="forecast-picker"><label for="forecast-card-select">Test forecast case <span class="tag gold">AUTHORING ONLY</span></label><select id="forecast-card-select" data-action="select-forecast-card">${forecastOptions}</select><p>The Future player never sees this selection or its card ID.</p></div>
              <div class="action-row"><button class="btn primary" type="button" data-action="start-tutorial">Start a run <span aria-hidden="true">→</span></button><button class="btn secondary" type="button" data-action="reset-layout">Reset badges</button></div>
              <p class="footer-note">The Future screen hides the forecast phases and card details. Only the two sent symbols cross the handoff.</p>
            </div>
          </section>
        </aside>
      </div>`;
    updateNav();
  }

  function renderPast() {
    const view = engine.getPastView(state);
    const nextFork = view.nextMessageFork;
    const slots = ['F1', 'F2'].map((forkId) => {
      const symbol = view.messages[forkId];
      const forkName = forkId === 'F1' ? 'Fork 1' : 'Fork 2';
      return `<div class="message-slot"><span>${forkName}</span><span class="slot-symbol" aria-label="${symbol ? `Sent ${symbol}` : 'Empty'}">${symbol || '·'}</span></div>`;
    }).join('');
    const forecastRows = view.forecast.map(({ forkId, phase }) => `<div class="forecast-row"><strong>${forkId === 'F1' ? 'Fork 1' : 'Fork 2'}</strong><span class="forecast-value">${escapeHtml(phase)}</span></div>`).join('');
    const sentAll = !nextFork;
    const symbolButtons = view.symbols.map(({ phase, symbol }) => `<button class="symbol-button" type="button" data-action="send-symbol" data-phase="${escapeHtml(phase)}" ${sentAll ? 'disabled' : ''} aria-label="Send ${escapeHtml(phase)} signal ${escapeHtml(symbol)} for ${nextFork === 'F2' ? 'Fork 2' : 'Fork 1'}"><span class="symbol" aria-hidden="true">${escapeHtml(symbol)}</span><span class="symbol-name">${escapeHtml(phase)}</span></button>`).join('');

    mount.innerHTML = `
      <div class="page-header"><div><p class="eyebrow">PAST PLAYER · PRIVATE FORECAST</p><h1>Send the signal</h1><p>You can see the current forecast. Send one symbol for each fork; the Future player will only see the symbols you choose.</p></div><span class="page-count">${sentAll ? 'SIGNALS READY' : `${nextFork === 'F1' ? '1' : '2'} OF 2 SIGNALS`}</span></div>
      <div class="layout-grid">
        <div class="stack">
          <section class="role-banner"><span class="role-orb" aria-hidden="true">◉</span><div><h2>Past view</h2><p>Keep the forecast private. Your two symbols are the only information passed to the Future player.</p></div></section>
          <section class="panel"><div class="panel-head"><div><h2 class="panel-title">Your forecast</h2><p class="panel-subtitle">Choose the matching symbol for each labeled fork.</p></div><span class="tag gold">PAST ONLY</span></div><div class="panel-body"><div class="forecast-list">${forecastRows}</div></div></section>
          <section class="panel"><div class="panel-head"><div><h2 class="panel-title">Signal channel</h2><p class="panel-subtitle">${sentAll ? 'Both signals are ready to hand off.' : `Select a symbol for ${nextFork === 'F1' ? 'Fork 1' : 'Fork 2'}.`}</p></div><span class="tag teal">3 SYMBOLS</span></div><div class="panel-body"><div class="symbol-grid">${symbolButtons}</div></div></section>
        </div>
        <aside class="stack">
          <section class="panel"><div class="panel-head"><div><h2 class="panel-title">Messages in order</h2><p class="panel-subtitle">These are the only clues crossing eras.</p></div></div><div class="panel-body"><div class="message-slots">${slots}</div>
            <div class="action-row">${sentAll ? '<button class="btn primary" type="button" data-action="begin-future">Deliver messages <span aria-hidden="true">→</span></button>' : ''}<button class="btn ghost" type="button" data-action="exit-run">Exit to Studio</button></div>
            <p class="footer-note">The symbols are delivered in Fork 1, then Fork 2 order. No spoken or written hints in the pair test.</p>
          </div></section>
        </aside>
      </div>`;
    updateNav();
  }

  function renderHandoff() {
    const view = engine.getFutureView(state);
    mount.innerHTML = `
      <section class="handoff-card">
        <div class="handoff-glyph" aria-hidden="true">⌁</div>
        <p class="eyebrow" style="justify-content:center">ERA TRANSITION · FUTURE PLAYER NEXT</p>
        <h1>Messages delivered.</h1>
        <p>The forecast is hidden now. Pass the screen to the Future player, who will see the route chart and only these two signals.</p>
        <div class="handoff-messages" aria-label="Delivered forecast messages"><span class="handoff-token">${escapeHtml(view.messages.F1 || '·')}</span><span class="handoff-token">${escapeHtml(view.messages.F2 || '·')}</span></div>
        <div class="action-row" style="justify-content:center"><button class="btn primary" type="button" data-action="enter-future">Continue as Future player <span aria-hidden="true">→</span></button><button class="btn ghost" type="button" data-action="exit-run">Exit to Studio</button></div>
      </section>`;
    updateNav();
  }

  function nodeDisplayName(nodeId) {
    const map = {
      Dock: 'Dock', F1: 'Fork 1', 'F1-upper': 'Upper 1', 'F1-middle': 'Middle 1', 'F1-lower': 'Lower 1',
      Merge: 'Merge', F2: 'Fork 2', 'F2-upper': 'Upper 2', 'F2-middle': 'Middle 2', 'F2-lower': 'Lower 2', Rescue: 'Rescue'
    };
    return map[nodeId] || nodeId;
  }

  function branchControls(view) {
    const forkId = view.boatNode;
    return `<div class="branch-choice-grid">${BRANCHES.map((branchId) => {
      const phase = view.badges[forkId][branchId];
      return `<button class="branch-choice" type="button" data-action="move-branch" data-branch="${branchId}" aria-label="Choose ${branchLabel(forkId, branchId)}, marked ${escapeHtml(phase)}"><span>${escapeHtml(branchLabel(forkId, branchId))}</span>${badgeMarkup(phase)}</button>`;
    }).join('')}</div>`;
  }

  function nextMoveDescription(nodeId) {
    const map = {
      Dock: 'Move from the Dock to Fork 1.',
      'F1-upper': 'The branch rejoins the route at Merge.',
      'F1-middle': 'The branch rejoins the route at Merge.',
      'F1-lower': 'The branch rejoins the route at Merge.',
      Merge: 'Move from Merge to Fork 2.',
      'F2-upper': 'This branch leads to Rescue.',
      'F2-middle': 'This branch leads to Rescue.',
      'F2-lower': 'This branch leads to Rescue.'
    };
    return map[nodeId] || 'Continue along the route.';
  }

  function moveControl(view) {
    const atFork = view.boatNode === 'F1' || view.boatNode === 'F2';
    if (view.result) return '';
    if (atFork) {
      const slot = view.messages[view.boatNode];
      return `<p class="move-help">Use the ${view.boatNode === 'F1' ? 'Fork 1' : 'Fork 2'} signal <strong>${escapeHtml(slot || '·')}</strong> with the phase badge to choose one branch.</p>${branchControls(view)}`;
    }
    return `<p class="move-help">${escapeHtml(nextMoveDescription(view.boatNode))}</p><button class="btn primary" type="button" data-action="advance">Move boat <span aria-hidden="true">→</span></button>`;
  }

  function resultMarkup(view) {
    if (!view.result) return '';
    const won = view.result === 'win';
    return `<div class="result-banner ${won ? '' : 'failure'}"><h2>${won ? 'Rescue reached.' : 'Run ended.'}</h2><p>${won ? `The boat reached Rescue in ${view.moveCount} moves.` : `The six-move limit is up. The boat stopped at ${escapeHtml(nodeDisplayName(view.boatNode))}. Retry with the same card and badge layout.`}</p></div>
      <div class="action-row"><button class="btn primary" type="button" data-action="retry">Retry same card</button><button class="btn secondary" type="button" data-action="show-replay">Review replay</button><button class="btn ghost" type="button" data-action="exit-run">Back to Studio</button></div>`;
  }

  function renderFuture() {
    const view = engine.getFutureView(state);
    const chart = ['F1', 'F2'].map((forkId) => `<div class="preview-fork"><strong>${forkId === 'F1' ? 'Fork 1 chart' : 'Fork 2 chart'}</strong><div class="preview-badges">${BRANCHES.map((branchId) => `<span class="phase-badge ${phaseClass(view.badges[forkId][branchId])}"><span class="phase-glyph">${PHASE_SYMBOL[view.badges[forkId][branchId]]}</span>${BRANCH_TITLE[branchId]}</span>`).join('')}</div></div>`).join('');
    const routeMap = routeSvg(view.route, view.edges, view.badges, view.boatNode);
    const result = resultMarkup(view);
    const slotMarkup = ['F1', 'F2'].map((forkId) => `<div class="message-slot"><span>${forkId === 'F1' ? 'Fork 1 signal' : 'Fork 2 signal'}</span><span class="slot-symbol">${escapeHtml(view.messages[forkId] || '·')}</span></div>`).join('');

    mount.innerHTML = `
      <div class="page-header"><div><p class="eyebrow">FUTURE PLAYER · ROUTE VIEW</p><h1>Find the safe path</h1><p>Read each received symbol with the route chart. A wrong branch returns the boat to the fork and spends that move.</p></div><span class="page-count">${view.movesRemaining} MOVES LEFT</span></div>
      <div class="layout-grid">
        <div class="stack">
          <section class="role-banner"><span class="role-orb" aria-hidden="true">△</span><div><h2>Future view</h2><p>No forecast phases or card details are shown here—only the two signals and the route chart.</p></div></section>
          <section class="panel"><div class="panel-head"><div><h2 class="panel-title">Harbor route</h2><p class="panel-subtitle">Boat position is highlighted. The fixed route takes six moves when both branches are correct.</p></div><span class="tag teal">PLAYER VIEW</span></div><div class="panel-body">${routeMap}${runNotice ? `<div class="undertow-notice" role="alert" aria-live="assertive"><span class="undertow-icon" aria-hidden="true">↶</span><span>${escapeHtml(runNotice)}</span></div>` : ''}<div class="route-map-legend"><span class="legend-item"><span class="legend-dot"></span> Boat position</span><span class="legend-item">○ Low</span><span class="legend-item">△ Slack</span><span class="legend-item">□ High</span></div></div></section>
        </div>
        <aside class="stack">
          <section class="panel"><div class="panel-head"><div><h2 class="panel-title">Your two signals</h2><p class="panel-subtitle">Use each with the matching fork’s chart.</p></div><span class="tag gold">RECEIVED</span></div><div class="panel-body"><div class="message-slots">${slotMarkup}</div><div class="preview-strip">${chart}</div></div></section>
          <section class="panel"><div class="panel-head"><div><h2 class="panel-title">Boat movement</h2><p class="panel-subtitle">Current tile: ${escapeHtml(nodeDisplayName(view.boatNode))}</p></div></div><div class="panel-body"><div class="move-panel"><div class="move-stat"><strong>${view.moveCount} / 6</strong><span>Moves used</span></div>${result || moveControl(view)}</div><div class="action-row">${view.result ? '' : '<button class="btn ghost" type="button" data-action="exit-run">Exit to Studio</button>'}</div></div></section>
        </aside>
      </div>`;
    updateNav();
  }

  function eventDescription(event) {
    if (!event || typeof event !== 'object') return 'Unknown event';
    if (event.type === 'message_sent') return `${event.forkId === 'F1' ? 'Fork 1' : 'Fork 2'} signal sent: ${event.symbol}.`;
    if (event.type === 'era_transition') return 'Messages delivered; the Future route begins at the Dock.';
    if (event.type === 'move') return `Move ${event.moveNumber}: ${nodeDisplayName(event.from)} → ${nodeDisplayName(event.to)}.`;
    if (event.type === 'branch_choice') return `Move ${event.moveNumber}: chose ${branchLabel(event.forkId, event.branchId)} for signal ${event.symbol}; the route continues.`;
    if (event.type === 'undertow') return `Move ${event.moveNumber}: chose ${branchLabel(event.forkId, event.branchId)} for signal ${event.symbol}; undertow returned the boat to ${event.forkId === 'F1' ? 'Fork 1' : 'Fork 2'}.`;
    if (event.type === 'run_end') return event.result === 'win' ? `Rescue reached in ${event.moveCount} moves.` : `Run ended after ${event.moveCount} moves.`;
    return 'A route event occurred.';
  }

  function replayEventMarkup(event, index) {
    const current = index === replayIndex;
    return `<li class="event-item ${current ? 'is-current' : ''}" data-replay-row="${index}"><span class="event-number">${String(index + 1).padStart(2, '0')}</span><span>${escapeHtml(eventDescription(event))}</span></li>`;
  }

  function renderReplay() {
    if (!lastReplay) {
      mount.innerHTML = `<div class="page-header"><div><p class="eyebrow">RUN REVIEW</p><h1>No replay yet</h1><p>Finish a tutorial run to see the ordered messages, route choices, and result.</p></div></div><div class="empty-state">Run the tutorial first. The replay records symbols and public actions, not the hidden forecast.</div><div class="action-row"><button class="btn secondary" type="button" data-action="show-studio">Back to Studio</button></div>`;
      updateNav();
      return;
    }
    const events = Array.isArray(lastReplay.events) ? lastReplay.events : [];
    if (replayIndex >= events.length) replayIndex = Math.max(0, events.length - 1);
    const current = events[replayIndex];
    const isWin = lastReplay.result === 'win';
    const resultLabel = lastReplay.result === 'win' ? 'RESCUE REACHED' : lastReplay.result === 'failure' ? 'RUN FAILED' : 'IN PROGRESS';
    const forecastCardId = lastReplay.authoringMetadata ? lastReplay.authoringMetadata.forecastCardId : null;
    const forkBadges = ['F1', 'F2'].map((forkId) => `<div class="preview-fork"><strong>${forkId === 'F1' ? 'Fork 1' : 'Fork 2'} badge layout</strong><div class="preview-badges">${BRANCHES.map((branchId) => `<span class="phase-badge ${phaseClass(lastReplay.badges[forkId][branchId])}"><span class="phase-glyph">${PHASE_SYMBOL[lastReplay.badges[forkId][branchId]]}</span>${BRANCH_TITLE[branchId]}</span>`).join('')}</div></div>`).join('');

    mount.innerHTML = `
      <div class="page-header"><div><p class="eyebrow">AUTHORING DIAGNOSTICS · PUBLIC RUN LOG</p><h1>Replay the run</h1><p>Step through the signals and boat moves. The forecast phases stay hidden; the card ID appears only in this authoring record.</p></div><span class="page-count">${escapeHtml(resultLabel)}</span></div>
      <div class="layout-grid">
        <div class="stack">
          <section class="panel"><div class="panel-head"><div><h2 class="panel-title">Replay step</h2><p class="panel-subtitle">${events.length ? `${events.length} recorded events · ${lastReplay.moveCount} boat moves` : 'No events recorded.'}</p></div><span class="tag ${isWin ? 'teal' : 'gold'}">${escapeHtml(resultLabel)}</span></div><div class="panel-body">
            <div class="replay-step">${current ? `<strong>Step ${replayIndex + 1}.</strong> ${escapeHtml(eventDescription(current))}` : 'This run has no replay events.'}</div>
            <div class="replay-controls"><button class="btn secondary small" type="button" data-action="replay-prev" ${replayIndex <= 0 ? 'disabled' : ''}>← Previous</button><span class="replay-index">${events.length ? `${replayIndex + 1} / ${events.length}` : '0 / 0'}</span><button class="btn secondary small" type="button" data-action="replay-next" ${replayIndex >= events.length - 1 ? 'disabled' : ''}>Next →</button></div>
          </div></section>
          <section class="panel"><div class="panel-head"><div><h2 class="panel-title">Event log</h2><p class="panel-subtitle">Only the sent symbols and public route actions appear.</p></div></div><div class="panel-body"><ol class="event-list">${events.map(replayEventMarkup).join('')}</ol></div></section>
        </div>
        <aside class="stack">
          <section class="panel"><div class="panel-head"><div><h2 class="panel-title">Badge layout used</h2><p class="panel-subtitle">Recorded so this run can be compared after edits.</p></div></div><div class="panel-body"><div class="stack">${forkBadges}</div></div></section>
          <section class="panel"><div class="panel-head"><div><h2 class="panel-title">Test case metadata</h2><p class="panel-subtitle">Authoring/replay only; hidden from the Future player.</p></div><span class="tag gold">DIAGNOSTICS</span></div><div class="panel-body"><span class="metadata-code">${escapeHtml(forecastCardId || 'Unknown card')}</span></div></section>
          <section class="info-card"><span class="tag gold">RUN RESULT</span><h2>${isWin ? 'Rescue reached.' : lastReplay.result === 'failure' ? 'The move limit ran out.' : 'Run in progress.'}</h2><p>The run used ${lastReplay.moveCount} boat moves. A retry with the same card, badge layout, and inputs should produce the same result.</p><div class="action-row"><button class="btn primary" type="button" data-action="retry">Retry same card</button><button class="btn ghost" type="button" data-action="show-studio">Back to Studio</button></div></section>
        </aside>
      </div>`;
    updateNav();
  }

  function updateNav() {
    const navStudio = document.querySelector('[data-action="show-studio"].side-link');
    const navTutorial = document.querySelector('[data-action="start-tutorial"].side-link');
    if (navStudio) navStudio.classList.toggle('is-active', screen === 'studio');
    if (navTutorial) navTutorial.classList.toggle('is-active', ['past', 'handoff', 'future'].includes(screen));
    replayNav.disabled = !lastReplay;
    replayNav.classList.toggle('is-active', screen === 'replay');
    if (screen !== 'replay' && screen !== 'studio') {
      document.querySelectorAll('.side-link').forEach((button) => {
        if (button.id !== 'nav-replay') button.disabled = false;
      });
    }
  }

  function render() {
    if (screen === 'studio') renderStudio();
    else if (screen === 'past') renderPast();
    else if (screen === 'handoff') renderHandoff();
    else if (screen === 'future') renderFuture();
    else if (screen === 'replay') renderReplay();
    else renderStudio();
  }

  document.addEventListener('change', (event) => {
    const selector = event.target.closest('[data-action="select-forecast-card"]');
    if (!selector) return;
    const selectedCard = engine.listForecastCards().find((card) => card.id === selector.value);
    if (!selectedCard) {
      showToast('Choose one of the listed forecast cases.');
      renderStudio();
      return;
    }
    selectedCardId = selectedCard.id;
    activeCardId = selectedCard.id;
    state = createSessionForCard(selectedCard.id, true);
    selectedBadges = { F1: null, F2: null };
    lastReplay = null;
    replayIndex = 0;
    runNotice = '';
    screen = 'studio';
    render();
    showToast(`Test case selected: Fork 1 ${selectedCard.phases.F1}, Fork 2 ${selectedCard.phases.F2}.`);
  });

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target || target.disabled) return;
    const action = target.dataset.action;

    if (action === 'show-studio') {
      event.preventDefault();
      showStudio();
    } else if (action === 'start-tutorial') {
      startTutorial();
    } else if (action === 'select-badge') {
      selectBadge(target.dataset.fork, target.dataset.branch);
    } else if (action === 'reset-layout') {
      state = createSessionForCard(selectedCardId, false);
      activeCardId = selectedCardId;
      selectedBadges = { F1: null, F2: null };
      lastReplay = null;
      replayIndex = 0;
      runNotice = '';
      screen = 'studio';
      render();
      showToast('Badge layout restored to the default.');
    } else if (action === 'send-symbol') {
      apply(engine.sendMessage(state, target.dataset.phase));
    } else if (action === 'begin-future') {
      if (apply(engine.beginFuture(state))) screen = 'handoff';
      render();
    } else if (action === 'enter-future') {
      screen = 'future';
      render();
    } else if (action === 'advance') {
      apply(engine.moveBoat(state));
    } else if (action === 'move-branch') {
      apply(engine.moveBoat(state, target.dataset.branch));
    } else if (action === 'retry') {
      apply(engine.resetRun(state));
      screen = 'past';
      selectedBadges = { F1: null, F2: null };
      runNotice = '';
      render();
    } else if (action === 'exit-run') {
      exitRun();
    } else if (action === 'show-replay') {
      if (state && state.result) lastReplay = captureReplay();
      if (lastReplay) {
        replayIndex = Math.max(0, (lastReplay.events || []).length - 1);
        screen = 'replay';
        render();
      } else {
        showToast('Finish a run before opening its replay.');
      }
    } else if (action === 'replay-prev') {
      replayIndex = Math.max(0, replayIndex - 1);
      render();
    } else if (action === 'replay-next') {
      replayIndex = Math.min((lastReplay.events || []).length - 1, replayIndex + 1);
      render();
    }
  });

  render();
})();
