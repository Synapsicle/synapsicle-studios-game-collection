const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function fakeElement(text = '') {
  return {
    textContent: text,
    value: '',
    hidden: false,
    focused: false,
    listeners: {},
    addEventListener(type, callback) { this.listeners[type] = callback; },
    focus() { this.focused = true; },
    dispatch(type) { this.listeners[type]?.({ target: this }); }
  };
}

const input = fakeElement();
const clear = fakeElement();
const status = fakeElement();
const empty = fakeElement();
const count = fakeElement();
const cards = [
  fakeElement('01 PUZZLE PEG SOLITAIRE Stonewake Jump the stones'),
  fakeElement('02 TACTICAL DUEL Clockwork Duel Counter an automaton'),
  fakeElement('03 MERCHANT STRATEGY Velvet Market Price your stock')
];
const selectors = {
  '#game-search': input,
  '#clear-search': clear,
  '#search-status': status,
  '#no-games': empty,
  '.count': count
};
const document = {
  querySelector(selector) { return selectors[selector] ?? null; },
  querySelectorAll(selector) { return selector === '[data-game-card], .game-card' ? cards : []; }
};

vm.runInNewContext(fs.readFileSync(__dirname + '/collection.js', 'utf8'), { document });

assert.equal(cards.filter((card) => !card.hidden).length, 3, 'initial state shows every card');
assert.equal(status.textContent, 'Showing all 3 games.');
assert.equal(count.textContent, '3 GAMES');
assert.equal(clear.hidden, true);

input.value = 'sToNe';
input.dispatch('input');
assert.deepEqual(cards.map((card) => card.hidden), [false, true, true], 'title search is case-insensitive');
assert.match(status.textContent, /1 game found/);
assert.equal(count.textContent, '1 GAME');
assert.equal(empty.hidden, true);
assert.equal(clear.hidden, false);

input.value = 'merchant';
input.dispatch('input');
assert.deepEqual(cards.map((card) => card.hidden), [true, true, false], 'genre search works');

input.value = 'automaton';
input.dispatch('input');
assert.deepEqual(cards.map((card) => card.hidden), [true, false, true], 'description search works');

input.value = 'nothing-matches-this';
input.dispatch('input');
assert.equal(cards.every((card) => card.hidden), true);
assert.equal(empty.hidden, false, 'no-results message appears');
assert.equal(count.textContent, '0 GAMES');
assert.match(status.textContent, /0 games found/);

clear.dispatch('click');
assert.equal(input.value, '');
assert.equal(cards.every((card) => !card.hidden), true, 'clear restores all cards');
assert.equal(count.textContent, '3 GAMES');
assert.equal(empty.hidden, true);
assert.equal(clear.hidden, true);
assert.equal(input.focused, true, 'clear returns focus to the search field');

const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
assert.match(html, /<input[^>]+id="game-search"[^>]+type="search"/);
assert.match(html, /id="search-status"[^>]+role="status"/);
assert.match(html, /id="no-games"[^>]+hidden/);
assert.match(html, /<link[^>]+rel="icon"[^>]+href="favicon\.svg"/);
console.log('Collection search regression passed: title/style/description, case folding, no results, clear/reset, focus, and accessible markup.');
