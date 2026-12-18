#!/usr/bin/env node
'use strict';

// Deterministic, dependency-free DOM/event/timer regression harness for Deep Signal.
// This exercises the game's actual game.js in a minimal DOM model; it is not a real-browser test.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = __dirname;
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const gameSource = fs.readFileSync(path.join(ROOT, 'game.js'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
const stageDepths = [180, 640, 1200, 2400, 4100, 8200];
const stageLengths = [2, 3, 4, 5, 6, 7];
let assertions = 0;
const checks = [];

function check(condition, message) {
  assertions += 1;
  assert.ok(condition, message);
}
function equal(actual, expected, message) {
  assertions += 1;
  assert.equal(actual, expected, message);
}

class ClassList {
  constructor(owner, initial = '') { this.owner = owner; this.values = new Set(initial.split(/\s+/).filter(Boolean)); }
  add(...names) { names.forEach((name) => this.values.add(name)); }
  remove(...names) { names.forEach((name) => this.values.delete(name)); }
  contains(name) { return this.values.has(name); }
  toggle(name, force) {
    const shouldAdd = force === undefined ? !this.values.has(name) : Boolean(force);
    if (shouldAdd) this.values.add(name); else this.values.delete(name);
    return shouldAdd;
  }
  toString() { return [...this.values].join(' '); }
}

class Element {
  constructor(tagName, attrs = {}) {
    this.tagName = tagName.toUpperCase();
    this.attributes = new Map(Object.entries(attrs));
    this.id = attrs.id || '';
    this.classList = new ClassList(this, attrs.class || '');
    this.dataset = {};
    for (const [key, value] of Object.entries(attrs)) {
      if (key.startsWith('data-')) this.dataset[key.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = value;
    }
    this.children = [];
    this.parentElement = null;
    this.listeners = new Map();
    this.style = {};
    this._textContent = '';
    this._innerHTML = '';
    this.disabled = Object.hasOwn(attrs, 'disabled');
    this.hidden = Object.hasOwn(attrs, 'hidden');
    this.value = '';
  }
  append(child) { child.parentElement = this; this.children.push(child); }
  set textContent(value) { this.children = []; this._textContent = String(value); this._innerHTML = ''; }
  get textContent() {
    if (this.children.length) return this.children.map((child) => child.textContent).join('');
    return this._textContent;
  }
  set innerHTML(value) { this.children = []; this._innerHTML = String(value); this._textContent = this._innerHTML.replace(/<[^>]*>/g, ''); }
  get innerHTML() { return this._innerHTML || this._textContent; }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null; }
  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(listener);
  }
  dispatchEvent(event) {
    event.target = this;
    event.currentTarget = this;
    for (const listener of this.listeners.get(event.type) || []) listener.call(this, event);
    return !event.defaultPrevented;
  }
  click() {
    if (this.disabled || this.hidden) return;
    this.dispatchEvent({ type: 'click', preventDefault() { this.defaultPrevented = true; } });
  }
  focus() { document.activeElement = this; }
  querySelector(selector) { return descendants(this).find((node) => matches(node, selector)) || null; }
}

function descendants(root) {
  const result = [];
  for (const child of root.children) { result.push(child, ...descendants(child)); }
  return result;
}
function matches(node, selector) {
  const simple = selector.trim();
  if (simple === 'span:first-child') return node.tagName === 'SPAN' && node.parentElement?.children[0] === node;
  if (simple.startsWith('#')) return node.id === simple.slice(1);
  const tag = simple.match(/^[a-zA-Z][\w-]*/)?.[0];
  if (tag && node.tagName !== tag.toUpperCase()) return false;
  const id = simple.match(/#([\w-]+)/)?.[1];
  if (id && node.id !== id) return false;
  for (const [, cls] of simple.matchAll(/\.([\w-]+)/g)) if (!node.classList.contains(cls)) return false;
  for (const [, attr] of simple.matchAll(/\[([\w-]+)(?:=["']?([^\]"']+)["']?)?\]/g)) {
    const value = attr === 'hidden' ? node.hidden : node.getAttribute(attr);
    if (value === null || value === false) return false;
  }
  return true;
}

function parseDocument(source) {
  const doc = {
    elements: [], activeElement: null, listeners: new Map(),
    querySelector(selector) {
      if (selector.includes(' ')) {
        const [parentSelector, childSelector] = selector.split(/\s+/, 2);
        const parent = this.querySelector(parentSelector);
        return parent?.querySelector(childSelector) || null;
      }
      return this.elements.find((node) => matches(node, selector)) || null;
    },
    querySelectorAll(selector) { return this.elements.filter((node) => matches(node, selector)); },
    addEventListener(type, listener) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(listener);
    },
    dispatchEvent(event) {
      for (const listener of this.listeners.get(event.type) || []) listener(event);
      return !event.defaultPrevented;
    }
  };
  const stack = [];
  const voidTags = new Set(['AREA', 'BASE', 'BR', 'COL', 'EMBED', 'HR', 'IMG', 'INPUT', 'LINK', 'META', 'PARAM', 'SOURCE', 'TRACK', 'WBR']);
  for (const token of source.match(/<!--[\s\S]*?-->|<![^>]*>|<[^>]+>|[^<]+/g) || []) {
    if (token.startsWith('<!--') || token.startsWith('<!')) continue;
    if (token.startsWith('</')) { if (stack.length) stack.pop(); continue; }
    if (token.startsWith('<')) {
      const tag = token.match(/^<([\w-]+)/)?.[1];
      if (!tag) continue;
      const attrs = {};
      const rawAttrs = token.slice(tag.length + 1, token.length - 1);
      for (const match of rawAttrs.matchAll(/([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+)))?/g)) {
        attrs[match[1]] = match[2] ?? match[3] ?? match[4] ?? '';
      }
      const element = new Element(tag, attrs);
      doc.elements.push(element);
      if (stack.length) stack[stack.length - 1].append(element);
      if (!voidTags.has(element.tagName) && !token.endsWith('/>')) stack.push(element);
      continue;
    }
    if (stack.length && token.trim()) {
      const current = stack[stack.length - 1];
      current._textContent += token.replace(/&minus;/g, '−').replace(/&amp;/g, '&');
    }
  }
  return doc;
}

class FakeClock {
  constructor() { this.now = 0; this.nextId = 1; this.tasks = []; }
  setTimeout(callback, delay = 0) {
    const task = { id: this.nextId++, at: this.now + Math.max(0, Number(delay) || 0), callback, cancelled: false };
    this.tasks.push(task);
    return task.id;
  }
  clearTimeout(id) { const task = this.tasks.find((entry) => entry.id === id); if (task) task.cancelled = true; }
  async settle() { for (let i = 0; i < 12; i += 1) await Promise.resolve(); }
  async advance(milliseconds) {
    const end = this.now + milliseconds;
    await this.settle();
    for (;;) {
      this.tasks.sort((a, b) => a.at - b.at || a.id - b.id);
      const task = this.tasks.find((entry) => !entry.cancelled && entry.at <= end);
      if (!task) break;
      this.tasks.splice(this.tasks.indexOf(task), 1);
      this.now = task.at;
      task.callback();
      await this.settle();
    }
    this.now = end;
    await this.settle();
  }
}

const document = parseDocument(html);
const clock = new FakeClock();
const deterministicMath = Object.create(Math);
deterministicMath.random = () => 0.5;
const window = { setTimeout: clock.setTimeout.bind(clock), clearTimeout: clock.clearTimeout.bind(clock) };
vm.runInNewContext(gameSource, { document, window, Math: deterministicMath, console }, { filename: 'game.js' });

const byId = (id) => document.querySelector(`#${id}`);
const depth = () => byId('depth-number').textContent;
const score = () => byId('score').textContent;
const start = () => byId('start-button');
const signalButtons = document.querySelectorAll('.signal-button');
const expectedSequence = (length) => {
  const pool = [0, 1, 2, 3, 4, 5, 6];
  // Match game.js's Fisher–Yates shuffle with Math.random fixed at 0.5.
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(0.5 * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, length);
};
const stateShape = (state, context) => {
  if (state === 'ready') {
    check(!start().hidden, `${context}: primary start button is visible in ready`);
    check(!start().disabled, `${context}: primary start button is enabled in ready`);
    check(signalButtons.every((button) => button.disabled), `${context}: signal input is disabled in ready`);
    check(byId('replay-button').disabled && byId('hint-button').disabled, `${context}: replay and hint disabled in ready`);
  } else if (state === 'playing' || state === 'input' || state === 'transition') {
    check(start().hidden, `${context}: primary start button is hidden in ${state}`);
    check(start().disabled, `${context}: primary start button is disabled in ${state}`);
  }
};
const beginAndReachInput = async (stageIndex, expectedBeforeStart = stageIndex === 0 ? '—' : stageDepths[stageIndex].toLocaleString('en-US')) => {
  if (stageIndex === 0 && expectedBeforeStart === '—') equal(depth(), '—', 'first stage remains blank before first start');
  else equal(depth(), stageDepths[stageIndex].toLocaleString('en-US'), `stage ${stageIndex + 1} shows the correct depth before start`);
  stateShape('ready', `stage ${stageIndex + 1} ready`);
  start().click();
  equal(depth(), stageDepths[stageIndex].toLocaleString('en-US'), `stage ${stageIndex + 1} start restores its depth`);
  stateShape('playing', `stage ${stageIndex + 1} initial playback`);
  check(signalButtons.every((button) => button.disabled), `stage ${stageIndex + 1}: input remains disabled while playback runs`);
  await clock.advance(500 + stageLengths[stageIndex] * 700);
  stateShape('input', `stage ${stageIndex + 1} input`);
  check(signalButtons.every((button) => !button.disabled), `stage ${stageIndex + 1}: signal input enabled after playback`);
  check(!byId('replay-button').disabled && !byId('hint-button').disabled, `stage ${stageIndex + 1}: replay and hint enabled on input`);
};
const finishInput = (stageIndex) => {
  for (const signal of expectedSequence(stageLengths[stageIndex])) signalButtons[signal].click();
};
const clearStage = async (stageIndex) => {
  finishInput(stageIndex);
  stateShape('transition', `stage ${stageIndex + 1} completion transition`);
  check(signalButtons.every((button) => button.disabled), `stage ${stageIndex + 1}: input disabled during transition`);
  const cumulativePoints = stageLengths.slice(0, stageIndex + 1).reduce((total, length) => total + 100 + length * 10, 0);
  equal(score(), String(cumulativePoints).padStart(3, '0'), `stage ${stageIndex + 1} completion adds the correct cumulative points`);
  await clock.advance(1150);
  if (stageIndex < 5) {
    equal(depth(), stageDepths[stageIndex + 1].toLocaleString('en-US'), `stage ${stageIndex + 2} depth restored after transition`);
    stateShape('ready', `stage ${stageIndex + 2} ready after stage ${stageIndex + 1}`);
  } else {
    equal(depth(), '—', 'final completion clears depth readout');
    check(!start().hidden && start().disabled, 'final completion shows primary button disabled');
    equal(start().querySelector('span:first-child').textContent, 'Dive complete', 'final button label reports completion');
    check(signalButtons.every((button) => button.disabled), 'final completion disables all signal input');
    check(byId('status-message').textContent.includes('Full-depth transmission complete'), 'final status announces full-depth completion');
  }
};

async function main() {
  checks.push('Initial DOM ready state and exact CSS cascade/specificity');
  equal(stageDepths.length, document.querySelectorAll('.stage-item').length, 'fixture contains six stage rows');
  equal(depth(), '—', 'initial depth remains a dash before diving');
  stateShape('ready', 'initial ready');
  const baseRule = css.match(/\.primary-button\s*\{([^}]*)\}/)?.[1];
  const hiddenRule = css.match(/\.primary-button\[hidden\]\s*\{([^}]*)\}/)?.[1];
  check(Boolean(baseRule && hiddenRule), 'CSS contains base primary button and hidden override rules');
  check(/display\s*:\s*flex\s*;?/.test(baseRule), 'base .primary-button rule sets display:flex');
  check(/display\s*:\s*none\s*;?/.test(hiddenRule), '.primary-button[hidden] rule sets display:none');
  const specificity = (selector) => {
    const ids = (selector.match(/#[\w-]+/g) || []).length;
    const classesAndAttrs = (selector.match(/\.[\w-]+|\[[^\]]+\]/g) || []).length;
    const types = (selector.replace(/\[[^\]]+\]/g, '').match(/(?:^|\s)[a-zA-Z][\w-]*/g) || []).length;
    return [ids, classesAndAttrs, types];
  };
  const baseSpec = specificity('.primary-button');
  const hiddenSpec = specificity('.primary-button[hidden]');
  check(baseSpec.join(',') === '0,1,0', 'base selector specificity is (0,1,0)');
  check(hiddenSpec.join(',') === '0,2,0', 'hidden selector specificity is (0,2,0)');
  check(hiddenSpec[1] > baseSpec[1], 'hidden rule wins over display:flex by specificity independent of source order');
  check(matches(start(), '.primary-button[hidden]') === false, 'selector matcher recognizes an initially visible start button');
  checks.push('Start depth restoration, play/input/transition gating, stage progression and score');

  await beginAndReachInput(0);
  // Wrong input resets progress, applies the five-point penalty, then hint marks the expected next symbol.
  const firstExpected = expectedSequence(2)[0];
  signalButtons[(firstExpected + 1) % 7].click();
  equal(score(), '000', 'wrong input deducts five points without going below zero');
  equal(byId('input-progress').textContent.trim(), '0 / 2', 'wrong input resets progress to signal zero');
  check(byId('sonar-window').classList.contains('error'), 'wrong input starts error feedback');
  check(byId('status-message').textContent.includes('Mismatch'), 'wrong input reports mismatch');
  byId('hint-button').click();
  equal(score(), '000', 'hint penalty cannot make score negative');
  check(byId('hint-button').disabled, 'hint becomes disabled after first use in a stage');
  check(signalButtons[firstExpected].classList.contains('hint-mark'), 'hint marks the next expected signal');
  byId('hint-button').click();
  equal(score(), '000', 'repeated hint click does not apply another penalty');
  byId('replay-button').click();
  stateShape('playing', 'replay playback');
  check(byId('replay-button').disabled && byId('hint-button').disabled, 'replay/hint disabled during replay');
  await clock.advance(500 + stageLengths[0] * 700);
  stateShape('input', 'replay returned to input');
  check(byId('hint-button').disabled, 'used hint remains disabled after replay');
  finishInput(0);
  await clock.advance(1150);
  equal(depth(), '640', 'first completed stage advances to 640 meters');
  stateShape('ready', 'second stage ready');

  // Restart mid-run, while input is live, invalidates the prior run and resets all progress.
  await beginAndReachInput(1);
  signalButtons[expectedSequence(3)[0]].click();
  equal(byId('input-progress').textContent.trim(), '1 / 3', 'correct partial input advances progress');
  byId('restart-button').click();
  equal(depth(), '180', 'restart before final completion prepares first-stage depth');
  equal(score(), '000', 'restart before final completion resets score');
  equal(byId('input-progress').textContent.trim(), '0 / 2', 'restart returns to first-stage progress');
  stateShape('ready', 'restart before final completion');
  await clock.advance(5000);
  equal(depth(), '180', 'cancelled playback callbacks do not change restarted depth');
  checks.push('Wrong input, hint one-shot behavior, full replay, restart-before-completion cancellation');

  // Complete the six stages in sequence and verify each depth before start and after transition.
  for (let stage = 0; stage < stageDepths.length; stage += 1) {
    await beginAndReachInput(stage, stage === 0 ? '180' : stageDepths[stage].toLocaleString('en-US'));
    await clearStage(stage);
  }
  const finalScore = stageLengths.reduce((total, length) => total + 100 + length * 10, 0);
  equal(score(), String(finalScore).padStart(3, '0'), 'full-run final score sums all six stage awards');
  check(document.querySelectorAll('.stage-item.done').length === 6, 'all six stage rows are marked complete');

  // Restart from the completed state, verify reset and a fresh first-stage start works again.
  byId('restart-button').click();
  equal(score(), '000', 'restart after final completion resets score');
  equal(depth(), '180', 'restart after final completion prepares first-stage depth');
  stateShape('ready', 'restart after final completion');
  start().click();
  equal(depth(), '180', 'post-completion restart can start first stage and restores 180 meters');
  stateShape('playing', 'post-completion replay start');
  await clock.advance(500 + stageLengths[0] * 700);
  stateShape('input', 'post-completion restart reaches input');
  byId('restart-button').click();
  stateShape('ready', 'cleanup restart');
  checks.push('Six-stage successful completion, score/progress, disabled completion state and post-completion restart');

  console.log(`PASS: ${assertions} assertions; ${checks.length} coverage groups.`);
  for (const item of checks) console.log(`  - ${item}`);
  console.log('No real-browser rendering, layout, accessibility tree, or native event behavior is claimed.');
}

main().catch((error) => {
  console.error(`FAIL after ${assertions} assertions: ${error.stack || error}`);
  process.exitCode = 1;
});
