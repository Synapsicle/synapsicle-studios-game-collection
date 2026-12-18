'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const gamePath = path.join(__dirname, 'game.js');
const gameSource = fs.readFileSync(gamePath, 'utf8');

class FakeElement {
  constructor(id = '') {
    this.id = id;
    this.textContent = '';
    this.innerHTML = '';
    this.style = {};
    this.dataset = {};
    this.attributes = {};
    this.listeners = {};
    this.children = [];
    this.classList = {
      values: new Set(),
      add: (...names) => names.forEach((name) => this.classList.values.add(name)),
      remove: (...names) => names.forEach((name) => this.classList.values.delete(name)),
      toggle: (name, force) => {
        const shouldAdd = force === undefined ? !this.classList.values.has(name) : force;
        if (shouldAdd) this.classList.values.add(name);
        else this.classList.values.delete(name);
        return shouldAdd;
      }
    };
  }

  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  addEventListener(name, handler) { this.listeners[name] = handler; }
  appendChild(child) { this.children.push(child); }
}

function createGame() {
  const ids = [
    'board', 'energy-value', 'energy-fill', 'energy-bar', 'level-kicker',
    'level-title', 'progress-label', 'message-icon', 'message-title',
    'message-text', 'chapter-list', 'restart'
  ];
  const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
  elements.get('energy-bar').setAttribute('aria-valuemin', '0');
  const messageCard = new FakeElement('message-card');
  const moveButtons = ['up', 'down', 'left', 'right'].map((dir) => {
    const button = new FakeElement(`move-${dir}`);
    button.dataset.dir = dir;
    return button;
  });
  const documentListeners = {};
  const document = {
    getElementById: (id) => elements.get(id),
    querySelector: (selector) => selector === '.message-card' ? messageCard : null,
    querySelectorAll: (selector) => selector === '.move-button' ? moveButtons : [],
    createElement: () => new FakeElement(),
    addEventListener: (name, handler) => { documentListeners[name] = handler; }
  };

  const marker = '  beginLevel(0);\n})();';
  assert.ok(gameSource.includes(marker), 'test hook insertion point must remain present');
  const instrumentedSource = gameSource.replace(
    marker,
    '  beginLevel(0);\n  globalThis.__testHooks = { getState: () => state, move, beginLevel };\n})();'
  );
  const context = vm.createContext({ document });
  vm.runInContext(instrumentedSource, context, { filename: gamePath });
  return { elements, messageCard, hooks: context.__testHooks };
}

function movePath(move, directions) {
  for (const direction of directions) move(direction);
}

{
  const { elements, hooks } = createGame();
  hooks.beginLevel(1);
  assert.match(elements.get('board').innerHTML, /class="cell thorn" role="gridcell" aria-label="thornbush, costs two extra sparks"><span class="thorn-mark" aria-hidden="true">✣<\/span>/, 'thorn tiles use a non-color glyph and explain their hazard to assistive technology');
}

{
  const { elements, hooks } = createGame();
  const routeToGlowbloom = [
    'down', 'down', 'down', 'down',
    'right', 'right', 'down', 'down', 'right', 'right'
  ];
  movePath(hooks.move, routeToGlowbloom);
  assert.equal(hooks.getState().collectedGlow.size, 1, 'first bloom visit should collect it');
  assert.match(elements.get('message-text').textContent, /lent you 5 sparks/);

  movePath(hooks.move, ['left']);
  const energyBeforeRevisit = hooks.getState().energy;
  hooks.move('right');
  assert.equal(hooks.getState().energy, energyBeforeRevisit - 1, 'revisiting costs only the step and restores no energy');
  assert.doesNotMatch(elements.get('message-text').textContent, /lent you 5 sparks/);
}

{
  const { elements, hooks } = createGame();
  hooks.getState().energy = 0;
  hooks.move('down'); // A legal ordinary step takes energy to -1 before the loss handler.
  assert.equal(hooks.getState().ended, true, 'the zero-energy step should end the game');
  assert.equal(hooks.getState().energy, 0, 'terminal loss state must be clamped to the valid floor');
  assert.equal(elements.get('energy-bar').getAttribute('aria-valuemin'), '0');
  assert.equal(elements.get('energy-bar').getAttribute('aria-valuenow'), '0');
  assert.equal(Number(elements.get('energy-bar').getAttribute('aria-valuenow')) >= Number(elements.get('energy-bar').getAttribute('aria-valuemin')), true);
  assert.match(elements.get('energy-value').innerHTML, /^0 /, 'visible energy should also display the clamped value');
}

console.log('PASS: glowbloom revisit messaging and energy preservation');
console.log('PASS: terminal loss clamps state, visible value, and aria-valuenow to zero');
