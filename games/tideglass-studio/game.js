(function (global) {
  'use strict';

  const PHASES = Object.freeze(['Low', 'Slack', 'High']);
  const PHASE_TO_SYMBOL = Object.freeze({ Low: '○', Slack: '△', High: '□' });
  const SYMBOL_TO_PHASE = Object.freeze({
    '○': 'Low',
    '△': 'Slack',
    '□': 'High',
    Low: 'Low',
    Slack: 'Slack',
    High: 'High'
  });
  const BRANCHES = Object.freeze(['upper', 'middle', 'lower']);
  const FORKS = Object.freeze(['F1', 'F2']);

  const DEFAULT_BADGES = Object.freeze({
    F1: Object.freeze({ upper: 'Low', middle: 'Slack', lower: 'High' }),
    F2: Object.freeze({ upper: 'High', middle: 'Low', lower: 'Slack' })
  });

  const ROUTE = Object.freeze([
    Object.freeze({ id: 'Dock', label: 'Dock', kind: 'start', x: 0, y: 2 }),
    Object.freeze({ id: 'F1', label: 'Fork 1', kind: 'fork', x: 1, y: 2 }),
    Object.freeze({ id: 'F1-upper', label: 'Upper 1', kind: 'branch', forkId: 'F1', branchId: 'upper', x: 2, y: 1 }),
    Object.freeze({ id: 'F1-middle', label: 'Middle 1', kind: 'branch', forkId: 'F1', branchId: 'middle', x: 2, y: 2 }),
    Object.freeze({ id: 'F1-lower', label: 'Lower 1', kind: 'branch', forkId: 'F1', branchId: 'lower', x: 2, y: 3 }),
    Object.freeze({ id: 'Merge', label: 'Merge', kind: 'merge', x: 3, y: 2 }),
    Object.freeze({ id: 'F2', label: 'Fork 2', kind: 'fork', x: 4, y: 2 }),
    Object.freeze({ id: 'F2-upper', label: 'Upper 2', kind: 'branch', forkId: 'F2', branchId: 'upper', x: 5, y: 1 }),
    Object.freeze({ id: 'F2-middle', label: 'Middle 2', kind: 'branch', forkId: 'F2', branchId: 'middle', x: 5, y: 2 }),
    Object.freeze({ id: 'F2-lower', label: 'Lower 2', kind: 'branch', forkId: 'F2', branchId: 'lower', x: 5, y: 3 }),
    Object.freeze({ id: 'Rescue', label: 'Rescue', kind: 'goal', x: 6, y: 2 })
  ]);

  const ROUTE_EDGES = Object.freeze([
    Object.freeze(['Dock', 'F1']),
    Object.freeze(['F1', 'F1-upper']),
    Object.freeze(['F1', 'F1-middle']),
    Object.freeze(['F1', 'F1-lower']),
    Object.freeze(['F1-upper', 'Merge']),
    Object.freeze(['F1-middle', 'Merge']),
    Object.freeze(['F1-lower', 'Merge']),
    Object.freeze(['Merge', 'F2']),
    Object.freeze(['F2', 'F2-upper']),
    Object.freeze(['F2', 'F2-middle']),
    Object.freeze(['F2', 'F2-lower']),
    Object.freeze(['F2-upper', 'Rescue']),
    Object.freeze(['F2-middle', 'Rescue']),
    Object.freeze(['F2-lower', 'Rescue'])
  ]);

  const FORECAST_CARDS = [];
  for (const phaseF1 of PHASES) {
    for (const phaseF2 of PHASES) {
      FORECAST_CARDS.push(Object.freeze({
        id: `F1-${phaseF1}-F2-${phaseF2}`,
        phases: Object.freeze({ F1: phaseF1, F2: phaseF2 })
      }));
    }
  }
  Object.freeze(FORECAST_CARDS);

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function normalizePhase(value) {
    return SYMBOL_TO_PHASE[value] || null;
  }

  function normalizeBadges(badges) {
    const result = {};
    for (const forkId of FORKS) {
      result[forkId] = {};
      for (const branchId of BRANCHES) {
        result[forkId][branchId] = badges[forkId][branchId];
      }
    }
    return result;
  }

  function validateBadges(badges) {
    if (!badges || typeof badges !== 'object') {
      return { valid: false, error: 'Badge layout is missing.' };
    }

    for (const forkId of FORKS) {
      if (!badges[forkId] || typeof badges[forkId] !== 'object') {
        return { valid: false, error: `${forkId} badge layout is missing.` };
      }

      const values = BRANCHES.map((branchId) => badges[forkId][branchId]);
      if (values.some((phase) => !PHASES.includes(phase))) {
        return { valid: false, error: `${forkId} must use only Low, Slack, and High badges.` };
      }
      if (new Set(values).size !== PHASES.length) {
        return { valid: false, error: `${forkId} must have exactly one Low, one Slack, and one High badge.` };
      }
    }

    return { valid: true, error: null };
  }

  function branchForPhase(forkBadges, phase) {
    return BRANCHES.find((branchId) => forkBadges[branchId] === phase) || null;
  }

  function createSession(options) {
    const settings = options || {};
    const card = FORECAST_CARDS.find((candidate) => candidate.id === settings.cardId) ||
      FORECAST_CARDS.find((candidate) => candidate.id === 'F1-Low-F2-Slack');

    return {
      phase: 'past',
      forecastCardId: card.id,
      forecast: clone(card.phases),
      messages: { F1: null, F2: null },
      badges: normalizeBadges(DEFAULT_BADGES),
      boatNode: 'Dock',
      moveCount: 0,
      result: null,
      replayEvents: []
    };
  }

  function getPastView(state) {
    if (!state) return null;
    const nextMessageFork = state.messages.F1 === null ? 'F1' :
      state.messages.F2 === null ? 'F2' : null;

    return {
      phase: state.phase,
      forecast: FORKS.map((forkId) => ({ forkId, phase: state.forecast[forkId] })),
      nextMessageFork,
      messages: { F1: state.messages.F1 ? PHASE_TO_SYMBOL[state.messages.F1] : null, F2: state.messages.F2 ? PHASE_TO_SYMBOL[state.messages.F2] : null },
      symbols: PHASES.map((phase) => ({ phase, symbol: PHASE_TO_SYMBOL[phase] }))
    };
  }

  function getFutureView(state) {
    if (!state) return null;
    return {
      phase: state.phase,
      route: clone(ROUTE),
      edges: clone(ROUTE_EDGES),
      badges: clone(state.badges),
      messages: { F1: state.messages.F1 ? PHASE_TO_SYMBOL[state.messages.F1] : null, F2: state.messages.F2 ? PHASE_TO_SYMBOL[state.messages.F2] : null },
      boatNode: state.boatNode,
      moveCount: state.moveCount,
      movesRemaining: Math.max(0, 6 - state.moveCount),
      result: state.result
    };
  }

  function errorResult(state, error) {
    return { state, error };
  }

  function sendMessage(state, symbolOrPhase) {
    if (!state || state.phase !== 'past') {
      return errorResult(state, 'Messages can only be sent during the Past phase.');
    }

    const forkId = state.messages.F1 === null ? 'F1' :
      state.messages.F2 === null ? 'F2' : null;
    if (!forkId) {
      return errorResult(state, 'Both forecast messages have already been sent.');
    }

    const phase = normalizePhase(symbolOrPhase);
    if (!phase) {
      return errorResult(state, 'Choose Low, Slack, or High.');
    }

    const next = clone(state);
    next.messages[forkId] = phase;
    next.replayEvents.push({
      type: 'message_sent',
      forkId,
      symbol: PHASE_TO_SYMBOL[phase]
    });
    return { state: next, error: null };
  }

  function beginFuture(state) {
    if (!state || state.phase !== 'past') {
      return errorResult(state, 'The Future phase has already started.');
    }
    if (state.messages.F1 === null || state.messages.F2 === null) {
      return errorResult(state, 'Send both forecast messages before starting the Future.');
    }

    const next = clone(state);
    next.phase = 'future';
    next.replayEvents.push({ type: 'era_transition', boatNode: 'Dock' });
    return { state: next, error: null };
  }

  function finishIfNeeded(state) {
    if (state.boatNode === 'Rescue') {
      state.result = 'win';
    } else if (state.moveCount >= 6) {
      state.result = 'failure';
    }

    if (state.result) {
      state.phase = 'finished';
      state.replayEvents.push({
        type: 'run_end',
        result: state.result,
        moveCount: state.moveCount
      });
    }
  }

  function moveBoat(state, branchId) {
    if (!state) {
      return errorResult(state, 'There is no run to move.');
    }
    if (state.result) {
      return errorResult(state, 'This run has ended. Reset to try again.');
    }
    if (state.phase !== 'future') {
      return errorResult(state, 'Boat moves are only available during the Future phase.');
    }

    const from = state.boatNode;
    let to = null;
    let event = null;
    let forkId = null;

    if (from === 'Dock') {
      if (branchId !== undefined && branchId !== null) {
        return errorResult(state, 'Choose a branch only when the boat is at a fork.');
      }
      to = 'F1';
      event = { type: 'move', from, to };
    } else if (from === 'F1' || from === 'F2') {
      forkId = from;
      if (!BRANCHES.includes(branchId)) {
        return errorResult(state, 'Choose upper, middle, or lower at the fork.');
      }
      const messagePhase = state.messages[forkId];
      if (!messagePhase) {
        return errorResult(state, `The ${forkId} message is missing.`);
      }

      const requiredPhase = state.badges[forkId][branchId];
      const actualForecastPhase = state.forecast[forkId];
      if (requiredPhase === actualForecastPhase) {
        to = `${forkId}-${branchId}`;
        event = {
          type: 'branch_choice',
          forkId,
          branchId,
          from,
          to,
          symbol: PHASE_TO_SYMBOL[messagePhase],
          correct: true
        };
      } else {
        to = from;
        event = {
          type: 'undertow',
          forkId,
          branchId,
          from,
          returnedTo: from,
          symbol: PHASE_TO_SYMBOL[messagePhase]
        };
      }
    } else if (from === 'F1-upper' || from === 'F1-middle' || from === 'F1-lower') {
      if (branchId !== undefined && branchId !== null) {
        return errorResult(state, 'The route continues automatically between branches and forks.');
      }
      to = 'Merge';
      event = { type: 'move', from, to };
    } else if (from === 'Merge') {
      if (branchId !== undefined && branchId !== null) {
        return errorResult(state, 'Choose a branch only when the boat is at a fork.');
      }
      to = 'F2';
      event = { type: 'move', from, to };
    } else if (from === 'F2-upper' || from === 'F2-middle' || from === 'F2-lower') {
      if (branchId !== undefined && branchId !== null) {
        return errorResult(state, 'The route continues automatically from the branch to Rescue.');
      }
      to = 'Rescue';
      event = { type: 'move', from, to };
    } else {
      return errorResult(state, 'The boat is not on a movable route tile.');
    }

    const next = clone(state);
    next.moveCount += 1;
    next.boatNode = to;
    event.moveNumber = next.moveCount;
    next.replayEvents.push(event);
    finishIfNeeded(next);
    return { state: next, error: null };
  }

  function swapBadges(state, forkId, branchA, branchB) {
    if (!state || state.phase !== 'past' || state.messages.F1 !== null ||
        state.messages.F2 !== null || state.moveCount !== 0) {
      return errorResult(state, 'Badges can only be edited before the first message of a run.');
    }
    if (!FORKS.includes(forkId)) {
      return errorResult(state, 'Choose Fork 1 or Fork 2.');
    }
    if (!BRANCHES.includes(branchA) || !BRANCHES.includes(branchB) || branchA === branchB) {
      return errorResult(state, 'Choose two different branches to swap.');
    }

    const next = clone(state);
    const temp = next.badges[forkId][branchA];
    next.badges[forkId][branchA] = next.badges[forkId][branchB];
    next.badges[forkId][branchB] = temp;

    const validation = validateBadges(next.badges);
    if (!validation.valid) {
      return errorResult(state, validation.error);
    }
    return { state: next, error: null };
  }

  function resetRun(state) {
    if (!state) return errorResult(state, 'There is no run to reset.');
    const next = clone(state);
    next.phase = 'past';
    next.messages = { F1: null, F2: null };
    next.boatNode = 'Dock';
    next.moveCount = 0;
    next.result = null;
    next.replayEvents = [];
    return { state: next, error: null };
  }

  function getReplay(state) {
    if (!state) return null;
    return {
      badges: clone(state.badges),
      events: clone(state.replayEvents),
      moveCount: state.moveCount,
      result: state.result
    };
  }

  function auditForecasts(badges) {
    const sourceLayout = badges || DEFAULT_BADGES;
    const validation = validateBadges(sourceLayout);
    if (!validation.valid) {
      return [{ passes: false, error: validation.error }];
    }
    const layout = normalizeBadges(sourceLayout);

    return FORECAST_CARDS.map((card) => {
      const safeBranches = {
        F1: branchForPhase(layout.F1, card.phases.F1),
        F2: branchForPhase(layout.F2, card.phases.F2)
      };
      const solvable = Boolean(safeBranches.F1 && safeBranches.F2);
      return {
        cardId: card.id,
        forecast: clone(card.phases),
        messages: {
          F1: PHASE_TO_SYMBOL[card.phases.F1],
          F2: PHASE_TO_SYMBOL[card.phases.F2]
        },
        safeBranches,
        movesToRescue: 6,
        missingMessageLeavesThreeChoices: { F1: true, F2: true },
        solvable,
        passes: solvable
      };
    });
  }

  function listForecastCards() {
    return FORECAST_CARDS.map((card) => ({ id: card.id, phases: clone(card.phases) }));
  }

  global.TideglassEngine = Object.freeze({
    PHASES,
    PHASE_TO_SYMBOL,
    BRANCHES,
    FORKS,
    ROUTE,
    ROUTE_EDGES,
    DEFAULT_BADGES,
    createSession,
    getPastView,
    getFutureView,
    sendMessage,
    beginFuture,
    moveBoat,
    swapBadges,
    resetRun,
    getReplay,
    validateBadges,
    auditForecasts,
    listForecastCards
  });
})(typeof window !== 'undefined' ? window : globalThis);
