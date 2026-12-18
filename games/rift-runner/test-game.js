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

function makeCanvasContext() {
  const gradient = { addColorStop() {} };
  return new Proxy({}, {
    get(target, name) {
      if (name === 'createLinearGradient' || name === 'createRadialGradient') return () => gradient;
      if (name === 'measureText') return () => ({ width: 0 });
      if (!(name in target)) target[name] = () => {};
      return target[name];
    },
    set(target, name, value) { target[name] = value; return true; }
  });
}

function makeGame() {
  let now = 1000;
  const elements = new Map();
  const getElement = id => {
    if (!elements.has(id)) elements.set(id, new FakeElement(id));
    return elements.get(id);
  };
  const canvas = getElement('game-canvas');
  canvas.getContext = type => {
    assert.equal(type, '2d');
    return makeCanvasContext();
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
    '  globalThis.__riftTest = { state };\n' + hook);

  const sandbox = {
    document,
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

  return { sandbox, document, elements, pipNodes, frame, click, key, start, place, runToFinish };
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

function testSuccessWithCacheThenRestartAndMiss() {
  const game = makeGame();
  game.start();
  game.place('energy', 1);
  game.frame();
  assert.equal(game.sandbox.__riftTest.state.cachesCollected, 1,
    'an energy object colliding in the player lane must collect one cache');
  game.runToFinish();
  assertResultCopy(game, /Rift crossed\. You collected 1 energy caches and scored 000605\./,
    'successful result must show one actually collected cache plus survival score');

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
  assertResultCopy(cacheGame, /Three impacts\. You scored \d{6} and collected 1 energy caches\./,
    'three-impact failure after a real energy collision must show one');
  console.log('PASS failure: three impacts report 0 caches and 1 cache in separate runs');
}

function main() {
  testSuccessWithoutCaches();
  testSuccessWithCacheThenRestartAndMiss();
  testFailureCounts();
  console.log('All Rift Runner regression tests passed.');
}

main();
