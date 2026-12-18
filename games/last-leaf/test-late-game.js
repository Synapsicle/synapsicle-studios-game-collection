#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const gameSource = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');

class FakeClassList {
  constructor() { this.values = new Set(); }
  toggle(name, force) {
    const enabled = force === undefined ? !this.values.has(name) : Boolean(force);
    if (enabled) this.values.add(name);
    else this.values.delete(name);
    return enabled;
  }
  contains(name) { return this.values.has(name); }
}

class FakeElement {
  constructor(id = '') {
    this.id = id;
    this.dataset = {};
    this.style = {};
    this.classList = new FakeClassList();
    this.attributes = {};
    this.listeners = {};
    this.children = [];
    this.disabled = false;
    this.hidden = false;
    this._text = '';
    this._html = '';
    this.emptyJournalEntry = false;
  }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() {
    return this._text + this.children.map((child) => child.textContent ?? child.nodeValue ?? '').join('');
  }
  set innerHTML(value) {
    this._html = String(value);
    this.children = [];
    this.emptyJournalEntry = this._html.includes('journal-empty');
    this._text = this._html.replace(/<[^>]*>/g, '');
  }
  get innerHTML() { return this._html; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name]; }
  closest(selector) {
    if (selector === '.meter') return this.meter;
    return null;
  }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  click() {
    if (!this.disabled && this.listeners.click) this.listeners.click({ target: this });
  }
  focus() {}
  append(...items) { this.children.push(...items); }
  prepend(item) { this.children.unshift(item); this.emptyJournalEntry = false; }
  remove() { this.removed = true; }
  querySelector(selector) {
    return selector === '.journal-empty' && this.emptyJournalEntry
      ? { remove: () => { this.emptyJournalEntry = false; this._text = ''; } }
      : null;
  }
}

function createGameHarness() {
  const elements = new Map();
  const getElementById = (id) => {
    if (!elements.has(id)) elements.set(id, new FakeElement(id));
    return elements.get(id);
  };
  const actionButtons = ['water', 'feed', 'prune', 'protect'].map((action) => {
    const button = new FakeElement(`action-${action}`);
    button.dataset.action = action;
    return button;
  });
  const meters = ['moisture', 'nutrients', 'health', 'stress'];
  for (const key of meters) getElementById(`${key}-bar`).meter = new FakeElement(`${key}-meter`);
  getElementById('journal-list').innerHTML = '<li class="journal-empty">Your first entry is waiting. Pick an action to begin.</li>';

  const document = {
    getElementById,
    querySelectorAll: (selector) => selector === '.action-button' ? actionButtons : [],
    createElement: (tag) => new FakeElement(tag),
    createTextNode: (text) => ({ nodeValue: String(text), get textContent() { return this.nodeValue; } }),
    addEventListener(name, callback) { this.listeners[name] = callback; },
    listeners: {}
  };
  vm.runInNewContext(gameSource, { document }, { filename: 'game.js' });

  return {
    elements,
    actionButtons,
    clickAction(action) {
      const button = actionButtons.find((item) => item.dataset.action === action);
      assert.ok(button, `unknown action: ${action}`);
      button.click();
    },
    play(sequence) { for (const action of sequence) this.clickAction(action); }
  };
}

const actions = (letters) => [...letters].map((letter) => ({ w: 'water', f: 'feed', p: 'prune', s: 'protect' })[letter]);

// Protection applies the documented 55% moisture and 60% stress reductions after its action cost.
{
  const game = createGameHarness();
  game.clickAction('protect');
  assert.equal(game.elements.get('moisture-value').textContent, '45', 'Bright sun moisture change is reduced by 55%');
  assert.equal(game.elements.get('stress-value').textContent, '6', 'Protect removes 8 stress, then 40% of forecast stress remains');
  assert.equal(game.elements.get('health-value').textContent, '80', 'Protect blocks direct weather vitality damage');
  assert.match(game.elements.get('journal-list').textContent, /Bright sun was softened by your shelter/);
}

// This balanced route reaches at least the 65% bloom target on Day 10.
{
  const game = createGameHarness();
  game.play(actions('wwwwwffwww'));
  assert.match(game.elements.get('outcome').textContent, /You did it/);
  assert.match(game.elements.get('journal-list').textContent, /The plant bloomed!/);
  assert.equal(game.elements.get('plant-stage').classList.contains('bloomed'), true);
  assert.equal(game.elements.get('plant-stage').classList.contains('withered'), false);
  assert.equal(game.actionButtons.every((button) => button.disabled), true);
}

// This route reproduces the reported Day 10 ending: 11 vitality and 34% bloom.
{
  const game = createGameHarness();
  game.play(actions('wwwwwwwwww'));
  assert.match(game.elements.get('outcome').textContent, /only 34% bloom progress.*needed 65%/);
  assert.match(game.elements.get('journal-list').textContent, /survived the season without blooming/i);
  assert.doesNotMatch(game.elements.get('journal-list').textContent, /withered/i);
  assert.equal(game.elements.get('health-value').textContent, '11');
  assert.equal(game.elements.get('plant-stage').classList.contains('withered'), false);
  assert.equal(game.elements.get('plant-stage').classList.contains('bloomed'), false);
}

// This route reaches zero vitality before the season target and must wither.
{
  const game = createGameHarness();
  game.play(actions('ffffffwfff'));
  assert.match(game.elements.get('outcome').textContent, /plant withered/);
  assert.match(game.elements.get('journal-list').textContent, /The plant withered\./);
  assert.equal(game.elements.get('health-value').textContent, '0');
  assert.equal(game.elements.get('plant-stage').classList.contains('withered'), true);
  assert.equal(game.actionButtons.every((button) => button.disabled), true);
}

// Restart after a terminal result clears the journal and restores the initial board.
{
  const game = createGameHarness();
  game.play(actions('wwwwwwwwww'));
  game.elements.get('restart-button').click();
  assert.match(game.elements.get('day-count').textContent, /^DAY 1\s*\/ 10$/);
  assert.equal(game.elements.get('health-value').textContent, '80');
  assert.equal(game.elements.get('growth-value').textContent, '0%');
  assert.equal(game.elements.get('outcome').hidden, true);
  assert.equal(game.elements.get('plant-stage').classList.contains('withered'), false);
  assert.equal(game.elements.get('plant-stage').classList.contains('bloomed'), false);
  assert.equal(game.actionButtons.every((button) => !button.disabled), true);
  assert.equal(game.elements.get('journal-list').emptyJournalEntry, true);
  assert.doesNotMatch(game.elements.get('journal-list').textContent, /survived|withered|bloomed/);
}

console.log('PASS: Protect weather factors, win, living Day 10 loss, zero-vitality wither, and restart');
