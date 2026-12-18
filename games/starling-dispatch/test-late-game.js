#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const candidates = [process.env.CHROMIUM, '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']
  .filter(Boolean);
let chromium = candidates.find(candidate => fs.existsSync(candidate));
if (!chromium) {
  const located = spawnSync('sh', ['-lc', 'command -v chromium || command -v chromium-browser || command -v google-chrome'], { encoding: 'utf8' });
  chromium = located.status === 0 ? located.stdout.trim() : '';
}
if (!chromium) throw new Error('Headless Chromium is required to run test-late-game.js.');
if (typeof WebSocket !== 'function') throw new Error('Node.js WebSocket support is required (Node 21+).');

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'starling-dispatch-test-'));
const browser = spawn(chromium, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run',
  '--no-default-browser-check', '--remote-debugging-port=0',
  `--user-data-dir=${profile}`, 'about:blank'
], { stdio: ['ignore', 'ignore', 'pipe'] });
let browserError = '';
browser.stderr.setEncoding('utf8').on('data', chunk => { browserError += chunk; });

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let socket;

async function waitForPortFile() {
  const file = path.join(profile, 'DevToolsActivePort');
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (browser.exitCode !== null) throw new Error(`Chromium exited (${browser.exitCode}): ${browserError}`);
    if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8').trim().split('\n')[0];
    await sleep(50);
  }
  throw new Error(`Chromium did not expose its DevTools port: ${browserError}`);
}

(async () => {
  try {
    const port = await waitForPortFile();
    const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then(response => response.json());
    const target = targets.find(item => item.type === 'page');
    assert.ok(target, 'Chromium exposes a page target');
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', reject, { once: true });
    });

    let nextId = 0;
    const pending = new Map();
    socket.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (!message.id || !pending.has(message.id)) return;
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    });
    function cdp(method, params = {}) {
      const id = ++nextId;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
        setTimeout(() => {
          if (pending.has(id)) {
            pending.delete(id);
            reject(new Error(`Timed out waiting for ${method}`));
          }
        }, 10000).unref?.();
      });
    }
    async function evaluate(expression) {
      const response = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
      return response.result.value;
    }

    await cdp('Page.enable');
    await cdp('Runtime.enable');
    await cdp('Page.navigate', { url: `file://${path.join(__dirname, 'index.html')}` });
    const readyDeadline = Date.now() + 10000;
    while (Date.now() < readyDeadline) {
      if (await evaluate("document.readyState === 'complete' && !!document.getElementById('game-board').children.length")) break;
      await sleep(50);
    }
    assert.equal(await evaluate("document.readyState === 'complete' && !!document.getElementById('game-board').children.length"), true, 'game loads in Chromium');

    const checks = await evaluate(`(() => {
      const assert = (condition, message) => { if (!condition) throw new Error(message); };
      const key = (name, shiftKey = false) => document.dispatchEvent(new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true }));
      const moves = () => Number(document.getElementById('move-count').textContent);
      const position = () => {
        const tile = document.querySelector('#game-board .current-tile');
        return [Number(tile.dataset.x), Number(tile.dataset.y)];
      };
      const deliverFromStart = () => {
        for (const direction of ['ArrowRight', 'ArrowRight', 'ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowRight']) key(direction);
      };

      deliverFromStart();
      assert(moves() === 9 && String(position()) === '6,4', 'route 01 delivery completes at the doorstep');
      const overlay = document.getElementById('win-overlay');
      const app = document.querySelector('.app-shell');
      const undo = document.getElementById('undo-button');
      assert(!overlay.hidden && app.inert, 'delivery opens a modal and makes the background inert');
      assert(document.activeElement.id === 'next-button', 'dialog receives initial focus');
      assert(undo.disabled, 'undo is disabled after delivery');

      document.getElementById('replay-button').focus();
      key('Tab');
      assert(document.activeElement.id === 'next-button', 'Tab wraps from the last dialog action to the first');
      key('Tab', true);
      assert(document.activeElement.id === 'replay-button', 'Shift+Tab wraps from the first dialog action to the last');
      document.querySelector('#stage-nav button').focus();
      assert(document.activeElement.id === 'replay-button', 'the inert background cannot receive focus while the dialog is open');

      document.getElementById('replay-button').click();
      assert(overlay.hidden && !app.inert && moves() === 0 && String(position()) === '0,3', 'replay resets the completed route and closes the dialog');
      key('ArrowRight');
      assert(moves() === 1 && String(position()) === '1,3', 'movement works after retry');
      assert(!undo.disabled, 'undo becomes available after a retry move');
      document.getElementById('reset-button').click();
      assert(moves() === 0 && String(position()) === '0,3' && undo.disabled, 'restart route resets progress and terminal state');

      deliverFromStart();
      assert(!overlay.hidden && undo.disabled, 'second delivery reaches terminal state');
      key('Escape');
      assert(overlay.hidden && !app.inert, 'Escape closes the dialog and restores the page');
      assert(document.activeElement.classList.contains('current-tile'), 'Escape returns focus to the courier tile');
      assert(undo.disabled && moves() === 9 && String(position()) === '6,4', 'delivered route remains terminal after Escape');
      key('ArrowLeft');
      document.querySelector('#game-board [data-x="5"][data-y="4"]').click();
      undo.click();
      assert(moves() === 9 && String(position()) === '6,4', 'keyboard, tile click, and undo cannot reverse delivery');
      assert(document.querySelector('#stage-nav button').classList.contains('completed'), 'delivered route remains marked completed');

      const nextStage = document.querySelector('#stage-nav button:nth-child(2)');
      assert(!nextStage.disabled, 'the next valid route is unlocked');
      nextStage.click();
      assert(document.getElementById('stage-title').textContent === 'The Garden Gate', 'stage navigation works after delivery');
      assert(overlay.hidden && !app.inert && moves() === 0 && String(position()) === '0,5', 'stage change resets terminal state');
      key('ArrowRight');
      assert(moves() === 1 && String(position()) === '1,5', 'movement is enabled on the newly selected route');
      document.getElementById('reset-button').click();
      assert(moves() === 0 && String(position()) === '0,5', 'retry works on the newly selected route');
      return { deliveredMoves: 9, escapeLockedMovementAndUndo: true, focusTrap: true, replay: true, stageNavigation: true, retry: true };
    })()`);

    console.log('PASS: real game loaded in headless Chromium');
    console.log('PASS: win dialog Tab/Shift+Tab focus containment and background inertness');
    console.log('PASS: delivery remains terminal after Escape (keyboard, tile click, undo)');
    console.log('PASS: replay/restart and unlocked next-stage navigation remain functional');
    console.log(`DETAILS: ${JSON.stringify(checks)}`);
  } finally {
    if (socket && socket.readyState === WebSocket.OPEN) socket.close();
    browser.kill('SIGTERM');
    await new Promise(resolve => {
      if (browser.exitCode !== null) return resolve();
      browser.once('exit', resolve);
      setTimeout(resolve, 2000).unref?.();
    });
    fs.rmSync(profile, { recursive: true, force: true });
  }
})().catch(error => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
