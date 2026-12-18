'use strict';

// Handler-level regression tests for game.js; no dependencies or browser required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const gameSource = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');
const windowHandlers = {};
const raf = { callback: null };
const translations = [];
let now = 0;
const context2d = new Proxy({
  createLinearGradient: () => ({ addColorStop() {} }),
  translate: (x, y) => translations.push([x, y])
}, {
  get(target, key) {
    if (key in target) return target[key];
    return () => {};
  },
  set(target, key, value) { target[key] = value; return true; }
});

function element(extra = {}) {
  const listeners = {};
  return Object.assign({
    children: [], style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} },
    addEventListener(type, handler) { listeners[type] = handler; },
    dispatch(type, event = {}) { const handler = listeners[type]; if (!handler) throw Error(`No ${type} handler`); handler({ preventDefault() {}, ...event }); },
    setAttribute() {}
  }, extra);
}

const elements = {
  game: element({ width: 900, height: 560, getContext: () => context2d }),
  score: element(), lives: element({ children: [element(), element(), element()] }),
  timer: element(), 'progress-fill': element(), 'game-status': element(),
  'pause-button': element(), 'restart-button': element()
};
const pads = ['up', 'left', 'down', 'right'].map(dir => element({
  dataset: { dir }, setPointerCapture() {}
}));
const document = {
  getElementById(id) { if (!elements[id]) throw Error(`Unexpected element: ${id}`); return elements[id]; },
  querySelectorAll(selector) { assert.equal(selector, '.pad-button'); return pads; }
};
const window = { addEventListener(type, handler) { windowHandlers[type] = handler; } };

vm.runInNewContext(gameSource, {
  document, window, Math, Set, Array, String, Object, Number,
  performance: { now: () => 0 }, requestAnimationFrame(callback) { raf.callback = callback; }
}, { filename: 'game.js' });

function key(type, code) {
  const handler = windowHandlers[type];
  assert.ok(handler, `window ${type} handler registered`);
  handler({ code, repeat: false, preventDefault() {} });
}
function tick(count = 1) {
  for (let i = 0; i < count; i++) {
    const callback = raf.callback;
    assert.equal(typeof callback, 'function', 'animation frame scheduled');
    now += 34;
    callback(now);
  }
}
function shipPosition() {
  assert.ok(translations.length, 'ship render recorded');
  return translations[translations.length - 1]; // drawShip is the final translated object in a frame
}
function assertSamePosition(before, after, message) {
  assert.ok(Math.abs(before[0] - after[0]) < 1e-9 && Math.abs(before[1] - after[1]) < 1e-9, message);
}

// Keyboard steering works during play.
key('keydown', 'ArrowRight');
tick(8);
const movedByKeyboard = shipPosition();
assert.ok(movedByKeyboard[0] > 100, 'keyboard steering moves the ship while playing');
key('keyup', 'ArrowRight');

// Restart clears motion; paused directional keydown must not survive resume.
key('keydown', 'KeyR');
tick();
key('keydown', 'KeyP');
key('keydown', 'ArrowRight'); // physically remains held across resume
key('keydown', 'KeyP');
tick(8);
assertSamePosition([100, 280], shipPosition(), 'paused keyboard input does not move the ship after resume');
key('keyup', 'ArrowRight');

// Touch steering still works while playing, and a touch started while paused cannot leak.
pads[3].dispatch('pointerdown', { pointerId: 1 });
tick(6);
assert.ok(shipPosition()[0] > 100, 'touch steering moves the ship while playing');
pads[3].dispatch('pointerup', { pointerId: 1 });
key('keydown', 'KeyR');
tick();
key('keydown', 'KeyP');
pads[3].dispatch('pointerdown', { pointerId: 2 });
key('keydown', 'KeyP');
tick(8);
assertSamePosition([100, 280], shipPosition(), 'touch input started while paused does not move the ship after resume');
pads[3].dispatch('pointerup', { pointerId: 2 });

// Restart remains functional and clears an active touch-held direction.
pads[3].dispatch('pointerdown', { pointerId: 3 });
tick(5);
assert.ok(shipPosition()[0] > 100, 'touch can move again after resuming');
key('keydown', 'KeyR');
tick(8);
assertSamePosition([100, 280], shipPosition(), 'restart resets position and clears active steering');
pads[3].dispatch('pointerup', { pointerId: 3 });

console.log('PASS: paused keyboard/touch input isolation, active steering, key release, and restart reset');
