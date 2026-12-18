'use strict';

// Deterministic regression coverage for active-time accounting in game.js.
// Run from this directory with: node test-late-game.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');

class ElementStub {
  constructor(id) {
    this.id = id;
    this.textContent = '';
    this.innerHTML = '';
    this.className = '';
    this.style = {};
    this.hidden = false;
    this.disabled = false;
    this.attributes = {};
    this.handlers = {};
  }
  addEventListener(type, callback) { this.handlers[type] = callback; }
  setAttribute(name, value) { this.attributes[name] = value; }
  focus() {}
  querySelectorAll() { return []; }
  click() { if (this.handlers.click) this.handlers.click(); }
  classList = { toggle() {} };
}

function makeGame(startTime = 1000) {
  let now = startTime;
  let intervalCallback = null;
  const ids = [
    'scoreText', 'comboText', 'servedText', 'timeText', 'rushFill', 'currentTicket', 'queueList', 'ticketCount',
    'gameMessage', 'recipeName', 'recipeSequence', 'patienceText', 'patienceFill', 'ingredientGrid',
    'selectionCount', 'selectionRow', 'startBtn', 'pauseBtn', 'restartBtn', 'resumeBtn', 'clearBtn', 'serveBtn',
    'pauseOverlay', 'resultsOverlay', 'resultsTitle', 'resultsEyebrow', 'resultsCopy', 'finalScore',
    'finalServed', 'finalMissed', 'playAgainBtn'
  ];
  const elements = Object.fromEntries(ids.map((id) => [id, new ElementStub(id)]));
  const document = {
    getElementById(id) { return elements[id]; },
    querySelectorAll() { return []; },
    addEventListener() {},
    activeElement: { tagName: 'BODY' }
  };
  class ControlledDate extends Date {
    static now() { return now; }
  }
  const context = {
    document,
    Date: ControlledDate,
    clearInterval() { intervalCallback = null; },
    window: {
      setInterval(callback) { intervalCallback = callback; return 1; },
      clearInterval() { intervalCallback = null; }
    }
  };
  vm.runInNewContext(source, context, { filename: 'game.js' });
  return {
    elements,
    setTime(value) { now = value; },
    advance(milliseconds) { now += milliseconds; },
    start() { elements.startBtn.click(); },
    pauseOrResume() { elements.pauseBtn.click(); },
    tick() { assert.ok(intervalCallback, 'expected an active game interval'); intervalCallback(); }
  };
}

// Delayed intervals deduct all elapsed active time, not just the first 0.5 seconds.
{
  const game = makeGame();
  game.start();
  game.advance(5000);
  game.tick();
  assert.equal(game.elements.timeText.textContent, '01:30');
  assert.equal(game.elements.patienceText.textContent, '13 sec left');
}

// Time spent paused is excluded; resumed ticks count from the resume timestamp.
{
  const game = makeGame();
  game.start();
  game.advance(5000);
  game.tick();
  game.pauseOrResume();
  game.advance(10_000);
  game.tick();
  assert.equal(game.elements.timeText.textContent, '01:30');
  assert.equal(game.elements.patienceText.textContent, '13 sec left');
  game.pauseOrResume();
  game.advance(1000);
  game.tick();
  assert.equal(game.elements.timeText.textContent, '01:29');
  assert.equal(game.elements.patienceText.textContent, '12 sec left');
}

// Crossing patience expiry on a delayed tick misses the guest and advances the queue.
{
  const game = makeGame();
  game.start();
  game.advance(18_000);
  game.tick();
  assert.match(game.elements.currentTicket.innerHTML, /Pip/);
  game.advance(100);
  game.tick();
  assert.equal(game.elements.patienceText.textContent, '18 sec left');
  assert.equal(game.elements.timeText.textContent, '01:17');
}

// A large tick that expires the rush ends the game before patience can also miss a guest.
{
  const game = makeGame();
  game.start();
  game.advance(120_000);
  game.tick();
  assert.equal(game.elements.timeText.textContent, '00:00');
  assert.equal(game.elements.resultsOverlay.hidden, false);
  assert.equal(game.elements.resultsEyebrow.textContent, 'LUNCH RUSH OVER');
  assert.equal(game.elements.finalMissed.textContent, '0');
}

console.log('PASS: delayed active tick deducts full elapsed time');
console.log('PASS: paused time is excluded on resume');
console.log('PASS: patience expiry advances the order');
console.log('PASS: large rush-expiry delta finishes before patience miss');
