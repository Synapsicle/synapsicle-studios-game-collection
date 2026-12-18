'use strict';

const assert = require('node:assert/strict');
require('./game.js');
const engine = globalThis.TideglassEngine;

assert.ok(engine, 'TideglassEngine should be exported globally');

function sendMessages(state, first = 'Low', second = 'Slack') {
  let result = engine.sendMessage(state, first);
  assert.equal(result.error, null);
  result = engine.sendMessage(result.state, second);
  assert.equal(result.error, null);
  return result.state;
}

function startFuture(state, first = 'Low', second = 'Slack') {
  const withMessages = sendMessages(state, first, second);
  const result = engine.beginFuture(withMessages);
  assert.equal(result.error, null);
  return result.state;
}

function playWinningRoute(state) {
  const moves = [
    [undefined, 'F1'],
    ['upper', 'F1-upper'],
    [undefined, 'Merge'],
    [undefined, 'F2'],
    ['lower', 'F2-lower'],
    [undefined, 'Rescue']
  ];

  let next = state;
  for (const [branch, expectedNode] of moves) {
    const result = engine.moveBoat(next, branch);
    assert.equal(result.error, null);
    next = result.state;
    assert.equal(next.boatNode, expectedNode);
  }
  return next;
}

// Initial role views keep the information boundary.
{
  const state = engine.createSession();
  assert.equal(state.phase, 'past');
  assert.equal(state.forecastCardId, 'F1-Low-F2-Slack');

  const past = engine.getPastView(state);
  const future = engine.getFutureView(state);
  assert.deepEqual(past.forecast, [
    { forkId: 'F1', phase: 'Low' },
    { forkId: 'F2', phase: 'Slack' }
  ]);
  assert.equal('badges' in past, false);
  assert.equal('forecast' in future, false);
  assert.equal('forecastCardId' in future, false);
  assert.deepEqual(future.messages, { F1: null, F2: null });
}

// Message order, glyph rendering, and the phase transition are enforced.
{
  const state = engine.createSession();
  assert.match(engine.beginFuture(state).error, /both forecast messages/i);

  const first = engine.sendMessage(state, 'Low');
  assert.equal(first.error, null);
  assert.equal(engine.getPastView(first.state).nextMessageFork, 'F2');
  assert.deepEqual(engine.getFutureView(first.state).messages, { F1: '○', F2: null });

  const second = engine.sendMessage(first.state, '△');
  assert.equal(second.error, null);
  assert.deepEqual(engine.getFutureView(second.state).messages, { F1: '○', F2: '△' });
  assert.equal(engine.getPastView(second.state).nextMessageFork, null);
  assert.equal(engine.sendMessage(second.state, 'High').error, 'Both forecast messages have already been sent.');
}

// A false Past message cannot make a branch safe; the actual forecast remains authoritative.
{
  let state = engine.createSession({ cardId: 'F1-Low-F2-Slack' });
  state = engine.sendMessage(state, 'Slack').state; // Deliberately false for Fork 1.
  state = engine.sendMessage(state, 'Slack').state;
  state = engine.beginFuture(state).state;
  assert.equal(engine.getFutureView(state).messages.F1, '△');
  assert.equal('forecast' in engine.getFutureView(state), false);

  const atF1 = engine.moveBoat(state).state;
  for (const wrongBranch of ['middle', 'lower']) {
    const wrong = engine.moveBoat(atF1, wrongBranch);
    assert.equal(wrong.error, null);
    assert.equal(wrong.state.boatNode, 'F1');
    assert.equal(wrong.state.replayEvents.at(-1).type, 'undertow');
  }

  const trueForecastBranch = engine.moveBoat(atF1, 'upper');
  assert.equal(trueForecastBranch.error, null);
  assert.equal(trueForecastBranch.state.boatNode, 'F1-upper');
  assert.equal(trueForecastBranch.state.replayEvents.at(-1).type, 'branch_choice');
}

// A fully correct worked-example route wins in six moves.
{
  const state = startFuture(engine.createSession());
  const final = playWinningRoute(state);
  assert.equal(final.result, 'win');
  assert.equal(final.phase, 'finished');
  assert.equal(final.moveCount, 6);
  assert.equal(final.boatNode, 'Rescue');

  const replay = engine.getReplay(final);
  assert.equal(replay.result, 'win');
  assert.equal(replay.moveCount, 6);
  assert.equal(replay.events.filter((event) => event.type === 'branch_choice').length, 2);
  assert.equal(replay.events.some((event) => event.type === 'run_end'), true);
  assert.equal(JSON.stringify(replay).includes(final.forecastCardId), false);
  assert.equal(JSON.stringify(replay).includes('forecast'), false);
}

// Wrong branch consumes a move and returns to its fork; six total moves cannot recover.
{
  let state = startFuture(engine.createSession());
  state = engine.moveBoat(state).state; // Dock -> F1
  const wrong = engine.moveBoat(state, 'middle'); // Slack does not match Low
  assert.equal(wrong.error, null);
  assert.equal(wrong.state.boatNode, 'F1');
  assert.equal(wrong.state.moveCount, 2);
  assert.equal(wrong.state.replayEvents.at(-1).type, 'undertow');

  state = wrong.state;
  for (const branch of ['upper', undefined, undefined, 'lower']) {
    const result = engine.moveBoat(state, branch);
    assert.equal(result.error, null);
    state = result.state;
  }
  assert.equal(state.moveCount, 6);
  assert.equal(state.result, 'failure');
  assert.equal(state.phase, 'finished');
  assert.match(engine.moveBoat(state).error, /run has ended/i);
}

// Badge swaps are limited to pre-run edits and preserve the one-of-each invariant.
{
  const state = engine.createSession();
  const swapped = engine.swapBadges(state, 'F1', 'upper', 'middle');
  assert.equal(swapped.error, null);
  assert.deepEqual(
    Object.values(swapped.state.badges.F1).sort(),
    ['High', 'Low', 'Slack']
  );

  const started = startFuture(swapped.state);
  const locked = engine.swapBadges(started, 'F1', 'upper', 'middle');
  assert.match(locked.error, /before the first message/i);

  const invalid = engine.swapBadges(state, 'F1', 'upper', 'upper');
  assert.match(invalid.error, /two different branches/i);
  assert.equal(state.badges.F1.upper, 'Low');
}

// Reset keeps the card and badge layout while clearing run progress.
{
  let state = engine.createSession({ cardId: 'F1-High-F2-Low' });
  state = engine.swapBadges(state, 'F2', 'upper', 'lower').state;
  state = startFuture(state, 'High', 'Low');
  state = engine.moveBoat(state).state;
  state = engine.moveBoat(state, 'upper').state; // Wrong at F1 for the High forecast; leaves an undertow event.

  const reset = engine.resetRun(state);
  assert.equal(reset.error, null);
  assert.equal(reset.state.forecastCardId, 'F1-High-F2-Low');
  assert.deepEqual(reset.state.badges, state.badges);
  assert.deepEqual(reset.state.messages, { F1: null, F2: null });
  assert.equal(reset.state.phase, 'past');
  assert.equal(reset.state.boatNode, 'Dock');
  assert.equal(reset.state.moveCount, 0);
  assert.equal(reset.state.result, null);
  assert.deepEqual(reset.state.replayEvents, []);
}

// Every forecast pair and representative allowed badge permutations remain solvable.
{
  const rows = engine.auditForecasts();
  assert.equal(rows.length, 9);
  assert.equal(rows.every((row) => row.passes && row.movesToRescue === 6), true);
  assert.deepEqual(
    rows.map((row) => `${row.safeBranches.F1}|${row.safeBranches.F2}`),
    ['upper|middle', 'upper|lower', 'upper|upper',
     'middle|middle', 'middle|lower', 'middle|upper',
     'lower|middle', 'lower|lower', 'lower|upper']
  );

  const symbolByPhase = { Low: '○', Slack: '△', High: '□' };
  for (const row of rows) {
    let state = engine.createSession({ cardId: row.cardId });
    assert.equal(state.forecastCardId, row.cardId);
    const past = engine.getPastView(state);
    for (const { phase } of past.forecast) {
      const sent = engine.sendMessage(state, symbolByPhase[phase]);
      assert.equal(sent.error, null);
      state = sent.state;
    }
    const started = engine.beginFuture(state);
    assert.equal(started.error, null);
    state = started.state;

    const future = engine.getFutureView(state);
    assert.equal('forecast' in future, false);
    assert.equal('forecastCardId' in future, false);
    assert.equal(JSON.stringify(future).includes(row.cardId), false);

    for (const forkId of ['F1', 'F2']) {
      state = engine.moveBoat(state).state;
      state = engine.moveBoat(state, row.safeBranches[forkId]).state;
      state = engine.moveBoat(state).state;
    }
    assert.equal(state.result, 'win', `${row.cardId} should be solvable`);
    assert.equal(state.moveCount, 6, `${row.cardId} should win in six moves`);
    const replay = engine.getReplay(state);
    assert.equal(JSON.stringify(replay).includes(row.cardId), false);
  }

  const rearranged = engine.createSession();
  const swap1 = engine.swapBadges(rearranged, 'F1', 'upper', 'lower');
  const swap2 = engine.swapBadges(swap1.state, 'F2', 'middle', 'lower');
  assert.equal(swap2.error, null);
  const rearrangedRows = engine.auditForecasts(swap2.state.badges);
  assert.equal(rearrangedRows.length, 9);
  assert.equal(rearrangedRows.every((row) => row.passes), true);
}

console.log('Tideglass engine smoke tests passed (7 checks).');
