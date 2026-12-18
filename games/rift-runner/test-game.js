#!/usr/bin/env node
'use strict';

// Regression harness for game.js. This is a deterministic Node VM/canvas test,
// not a real-browser test. The source is instrumented in memory (never written
// back) to expose state so the harness can disable random spawning and place
// known objects. Run starts/restarts, collisions, scoring, survival/failure,
// and result rendering still run through the game's own handlers and RAF loop.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const GAME_PATH = path.join(__dirname, 'game.js');
const HTML_PATH = path.join(__dirname, 'index.html');
const CSS_PATH = path.join(__dirname, 'styles.css');
const FRAME_MS = 40;
const FULL_RUN_FRAMES = 1600;

class FakeElement {
  constructor(id = '') {
    this.id = id;
    this.textContent = '';
    this.innerHTML = '';
    this.style = {};
    this.attributes = {};
    this.listeners = new Map();
    this.classes = new Set();
    this.classList = {
      add: name => this.classes.add(name),
      remove: name => this.classes.delete(name),
      contains: name => this.classes.has(name),
      toggle: (name, force) => {
        const add = force === undefined ? !this.classes.has(name) : Boolean(force);
        if (add) this.classes.add(name);
        else this.classes.delete(name);
        return add;
      }
    };
  }
  addEventListener(type, callback) {
    const list = this.listeners.get(type) || [];
    list.push(callback);
    this.listeners.set(type, list);
  }
  dispatch(type, event = {}) {
    for (const callback of this.listeners.get(type) || []) callback(event);
  }
  querySelector(selector) {
    assert.equal(selector, 'span');
    if (!this.span) this.span = new FakeElement(`${this.id}-span`);
    return this.span;
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  focus() {}
}

function makeCanvasContext(translations) {
  const gradient = { addColorStop() {} };
  return new Proxy({}, {
    get(target, name) {
      if (name === 'createLinearGradient' || name === 'createRadialGradient') return () => gradient;
      if (name === 'measureText') return () => ({ width: 0 });
      if (name === 'translate') return (x, y) => translations.push([x, y]);
      if (!(name in target)) target[name] = () => {};
      return target[name];
    },
    set(target, name, value) { target[name] = value; return true; }
  });
}

function makeGame({ reducedMotion = false } = {}) {
  let now = 1000;
  const translations = [];
  const motionListeners = [];
  const motionQuery = {
    matches: reducedMotion,
    addEventListener(type, callback) {
      assert.equal(type, 'change');
      motionListeners.push(callback);
    }
  };
  const window = {
    matchMedia(query) {
      assert.equal(query, '(prefers-reduced-motion: reduce)');
      return motionQuery;
    }
  };
  const elements = new Map();
  const getElement = id => {
    if (!elements.has(id)) elements.set(id, new FakeElement(id));
    return elements.get(id);
  };
  const canvas = getElement('game-canvas');
  canvas.getContext = type => {
    assert.equal(type, '2d');
    return makeCanvasContext(translations);
  };
  const pipNodes = Array.from({ length: 3 }, (_, i) => new FakeElement(`pip-${i}`));
  const documentListeners = new Map();
  const document = {
    hidden: false,
    getElementById: getElement,
    querySelectorAll(selector) {
      assert.equal(selector, '#pips i');
      return pipNodes;
    },
    addEventListener(type, callback) {
      const list = documentListeners.get(type) || [];
      list.push(callback);
      documentListeners.set(type, list);
    },
    dispatch(type, event = {}) {
      for (const callback of documentListeners.get(type) || []) callback(event);
    }
  };
  const rafQueue = [];
  const localStorageData = new Map();
  const localStorage = {
    getItem: key => localStorageData.has(key) ? localStorageData.get(key) : null,
    setItem: (key, value) => localStorageData.set(key, String(value))
  };
  const math = Object.create(Math);
  math.random = () => 0.5; // Spawn type/lane defaults are deterministic; placements are injected below.

  let source = fs.readFileSync(GAME_PATH, 'utf8');
  const hook = '  function update(dt) {';
  assert.equal(source.split(hook).length, 2, 'Expected one update() insertion point for the in-memory test hook');
  source = source.replace(hook,
    '  globalThis.__riftTest = { state, render, burst };\n' + hook);

  const sandbox = {
    document,
    window,
    localStorage,
    Math: math,
    performance: { now: () => now },
    requestAnimationFrame: callback => { rafQueue.push(callback); },
    console
  };
  vm.runInNewContext(source, sandbox, { filename: GAME_PATH });

  function frame() {
    const callback = rafQueue.shift();
    assert.equal(typeof callback, 'function', 'Expected one pending animation frame');
    now += FRAME_MS;
    callback(now);
    assert.equal(rafQueue.length, 1, 'Game should schedule exactly one next animation frame');
  }
  function click(id) { getElement(id).dispatch('click'); }
  function key(key) {
    document.dispatch('keydown', { key, preventDefault() {} });
  }
  function start() {
    click('main-action');
    sandbox.__riftTest.state.spawnIn = Infinity;
    assert.equal(sandbox.__riftTest.state.mode, 'playing');
  }
  function place(type, lane = 1) {
    sandbox.__riftTest.state.objects.push({ lane, type, z: 0.87, checked: false, spin: 0 });
  }
  function runToFinish() {
    for (let i = 0; i < FULL_RUN_FRAMES && sandbox.__riftTest.state.mode === 'playing'; i++) frame();
    assert.equal(sandbox.__riftTest.state.mode, 'finished', 'Run should finish through the RAF update loop');
  }
  function setReducedMotion(value) {
    motionQuery.matches = Boolean(value);
    for (const listener of motionListeners) listener({ matches: motionQuery.matches });
  }

  return { sandbox, document, elements, pipNodes, frame, click, key, start, place, runToFinish, setReducedMotion, translations };
}

function assertResultCopy(game, pattern, description) {
  const copy = game.elements.get('overlay-copy').textContent;
  assert.match(copy, pattern, `${description}; actual result text: ${JSON.stringify(copy)}`);
  return copy;
}

function testSuccessWithoutCaches() {
  const game = makeGame();
  game.start();
  game.runToFinish();
  assertResultCopy(game, /Rift crossed\. You collected 0 energy caches and scored 000480\./,
    'zero-cache survival result must show the actual cache count and >125 survival score');
  console.log('PASS success: zero caches, 000480 survival score');
}

function testExactSixtySecondBoundary() {
  const game = makeGame();
  game.start();
  for (let i = 0; i < 1500; i++) game.frame();
  assert.equal(game.sandbox.__riftTest.state.mode, 'finished',
    'the run must finish after exactly 1,500 fixed 40 ms updates');
  assert.equal(game.sandbox.__riftTest.state.elapsed, 60,
    'the displayed run state must clamp to exactly 60 seconds');
  console.log('PASS exact timer boundary: 1,500 × 40 ms finishes at 60 seconds');
}

function testReducedMotionCanvasAndGameplay() {
  const standardGame = makeGame();
  standardGame.start();
  const standardState = standardGame.sandbox.__riftTest.state;
  standardState.spawnIn = Infinity;
  standardGame.sandbox.__riftTest.burst(100, 100, '#fff', 2);
  standardState.shake = 8;
  standardGame.frame();
  assert.ok(standardState.ambient > 0, 'ambient scene motion should remain enabled by default');
  assert.equal(standardState.particles.length, 2, 'impact/collection particles should remain enabled by default');
  assert.ok(standardGame.translations.some(([x, y]) => Math.abs(x) <= 4 && Math.abs(y) <= 4),
    'standard mode should apply the canvas impact shake');

  const reducedGame = makeGame({ reducedMotion: true });
  reducedGame.start();
  const state = reducedGame.sandbox.__riftTest.state;
  state.spawnIn = Infinity;
  reducedGame.sandbox.__riftTest.burst(100, 100, '#fff', 2);
  assert.equal(state.particles.length, 0, 'reduced motion should suppress new particles');
  state.shake = 8;
  reducedGame.translations.length = 0;
  reducedGame.frame();
  assert.equal(state.ambient, 0, 'reduced motion should freeze ambient canvas effects');
  assert.equal(state.shake, 0, 'reduced motion should clear impact shake');
  assert.equal(reducedGame.translations.some(([x, y]) => Math.abs(x) <= 4 && Math.abs(y) <= 4), false,
    'reduced motion should not translate the canvas for shake');

  reducedGame.key('d');
  assert.equal(state.lane, 2, 'keyboard lane control must remain active under reduced motion');
  reducedGame.click('left-control');
  assert.equal(state.lane, 1, 'touch lane control must remain active under reduced motion');
  reducedGame.place('shard', 1);
  reducedGame.frame();
  assert.equal(state.integrity, 2, 'collision detection must remain active under reduced motion');
  assert.equal(state.mode, 'playing', 'nonfatal collision must preserve the active run');
  assert.equal(state.shake, 0, 'reduced-motion collision must not set shake');
  assert.equal(state.particles.length, 0, 'reduced-motion collision must not emit particles');
  console.log('PASS reduced motion: ambient/particle/shake effects suppressed; keyboard, touch, and collision gameplay retained');
}

function testLiveReducedMotionPreferenceAndExactTimer() {
  const dynamicGame = makeGame();
  dynamicGame.start();
  const dynamicState = dynamicGame.sandbox.__riftTest.state;
  dynamicState.spawnIn = Infinity;
  dynamicGame.sandbox.__riftTest.burst(100, 100, '#fff', 1);
  dynamicState.shake = 7;
  dynamicGame.setReducedMotion(true);
  assert.equal(dynamicState.shake, 0, 'enabling the preference live must clear existing shake');
  assert.equal(dynamicState.particles.length, 0, 'enabling the preference live must clear existing particles');
  const frozenAmbient = dynamicState.ambient;
  dynamicGame.frame();
  assert.equal(dynamicState.ambient, frozenAmbient, 'ambient motion must freeze when the preference changes live');
  dynamicGame.setReducedMotion(false);
  dynamicGame.frame();
  assert.ok(dynamicState.ambient > frozenAmbient, 'ambient motion should resume when the preference is disabled');

  const reducedTimerGame = makeGame({ reducedMotion: true });
  reducedTimerGame.start();
  for (let i = 0; i < 1500; i++) reducedTimerGame.frame();
  const state = reducedTimerGame.sandbox.__riftTest.state;
  assert.equal(state.mode, 'finished', 'reduced-motion run must still finish after 1,500 fixed updates');
  assert.equal(state.elapsed, 60, 'reduced-motion run must still end at exactly 60 seconds');
  console.log('PASS live preference changes and exact 60-second completion under reduced motion');
}

function testSuccessWithCacheThenRestartAndMiss() {
  const game = makeGame();
  game.start();
  game.place('energy', 1);
  game.frame();
  assert.equal(game.sandbox.__riftTest.state.cachesCollected, 1,
    'an energy object colliding in the player lane must collect one cache');
  game.runToFinish();
  assertResultCopy(game, /Rift crossed\. You collected 1 energy cache and scored 000605\./,
    'successful result must use singular wording for one actually collected cache');

  // Restart through the real R key handler. Then send an energy item through an
  // adjacent lane and prove it is missed, does not increment the cache count,
  // and is represented as zero in the next completed result screen.
  game.key('r');
  const state = game.sandbox.__riftTest.state;
  assert.equal(state.mode, 'playing');
  assert.equal(state.cachesCollected, 0, 'restart must reset cachesCollected');
  state.spawnIn = Infinity;
  game.place('energy', 0);
  game.frame();
  assert.equal(state.cachesCollected, 0, 'an energy object missed in another lane must not count');
  game.runToFinish();
  assertResultCopy(game, /Rift crossed\. You collected 0 energy caches and scored 000480\./,
    'post-restart result must report zero after a missed cache');
  console.log('PASS success/restart/miss: 1 collected cache, restart reset to 0, missed cache ignored');
}

function causeThreeImpacts(game) {
  for (let impact = 0; impact < 3; impact++) {
    if (impact > 0) {
      // Actual collision sets 1.1 seconds of invulnerability. Twenty-eight
      // 40 ms RAF updates exceed it before the next deterministic shard.
      for (let i = 0; i < 28; i++) game.frame();
      assert.equal(game.sandbox.__riftTest.state.mode, 'playing', 'run should remain active before third impact');
    }
    game.place('shard', 1);
    game.frame();
  }
  assert.equal(game.sandbox.__riftTest.state.mode, 'finished', 'third impact must end the run');
}

function testFailureCounts() {
  const noCacheGame = makeGame();
  noCacheGame.start();
  causeThreeImpacts(noCacheGame);
  assertResultCopy(noCacheGame, /Three impacts\. You scored \d{6} and collected 0 energy caches\./,
    'three-impact failure with no caches must show zero');

  const cacheGame = makeGame();
  cacheGame.start();
  cacheGame.place('energy', 1);
  cacheGame.frame();
  assert.equal(cacheGame.sandbox.__riftTest.state.cachesCollected, 1);
  causeThreeImpacts(cacheGame);
  assertResultCopy(cacheGame, /Three impacts\. You scored \d{6} and collected 1 energy cache\./,
    'three-impact failure after a real energy collision must use singular wording');
  console.log('PASS failure: three impacts report 0 caches and 1 cache in separate runs');
}

function testTouchControlsAndKeyboard() {
  const game = makeGame();
  const state = game.sandbox.__riftTest.state;
  game.start();

  game.click('left-control');
  assert.equal(state.lane, 0, 'left touch control must move one lane left');
  game.click('left-control');
  assert.equal(state.lane, 0, 'left touch control must respect the left lane boundary');
  game.click('right-control');
  assert.equal(state.lane, 1, 'right touch control must move one lane right');
  game.key('d');
  assert.equal(state.lane, 2, 'keyboard lane controls must remain available');
  game.click('right-control');
  assert.equal(state.lane, 2, 'right touch control must respect the right lane boundary');

  game.click('pause-control');
  assert.equal(state.mode, 'paused', 'pause touch control must pause an active run');
  assert.equal(game.elements.get('pause-control').attributes['aria-label'], 'Resume run',
    'paused touch control must expose its resume action to assistive technology');
  game.click('pause-control');
  assert.equal(state.mode, 'playing', 'pause touch control must resume a paused run');
  assert.equal(game.elements.get('pause-control').attributes['aria-label'], 'Pause run');
  console.log('PASS touch/keyboard controls: lane bounds, pause/resume, accessible state labels');
}

function testTouchControlMarkupAndResponsiveStyles() {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const css = fs.readFileSync(CSS_PATH, 'utf8');
  assert.match(html, /<nav class="touch-controls" aria-label="Touch game controls">/,
    'touch controls must be grouped in a labelled navigation region');
  for (const [id, label] of [
    ['left-control', 'Move one lane left'],
    ['pause-control', 'Pause run'],
    ['right-control', 'Move one lane right']
  ]) {
    assert.match(html, new RegExp(`<button class="[^\"]+" id="${id}" type="button" aria-label="${label}"`),
      `${id} must remain a native, explicitly named button`);
  }
  assert.match(css, /@media\s*\(hover\s*:\s*none\)\s*and\s*\(pointer\s*:\s*coarse\)/,
    'touch controls must be available on coarse-pointer devices beyond narrow viewports');
  assert.match(css, /min-height:\s*56px/,
    'touch controls must provide a comfortable 56px minimum target height');
  assert.match(css, /@media\s*\(orientation\s*:\s*landscape\)\s*and\s*\(max-height\s*:\s*500px\)/,
    'short landscape screens must use the compact arena layout');
  assert.match(css, /\.lane-button:focus-visible,\.pause-button:focus-visible/,
    'touch-control buttons must retain a visible keyboard focus indicator');
  console.log('PASS touch markup/styles: labelled buttons, coarse-pointer targets, short landscape and focus');
}

function main() {
  testSuccessWithoutCaches();
  testExactSixtySecondBoundary();
  testReducedMotionCanvasAndGameplay();
  testLiveReducedMotionPreferenceAndExactTimer();
  testSuccessWithCacheThenRestartAndMiss();
  testFailureCounts();
  testTouchControlsAndKeyboard();
  testTouchControlMarkupAndResponsiveStyles();
  console.log('All Rift Runner regression tests passed.');
}

main();
