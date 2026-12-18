#!/usr/bin/env node
'use strict';

// End-to-end smoke/regression test for the two games fixed in game.js.
// Requires Node with native WebSocket support (Node 21+) and headless Chromium.
// All pages/assets are loaded from file://; no application server or network is used.

const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const repository = __dirname;
const chromiumCandidates = [
  process.env.CHROMIUM,
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome'
].filter(Boolean);
let chromium = chromiumCandidates.find(candidate => fs.existsSync(candidate));
if (!chromium) {
  const located = spawnSync('sh', ['-lc', 'command -v chromium || command -v chromium-browser || command -v google-chrome'], { encoding: 'utf8' });
  chromium = located.status === 0 ? located.stdout.trim() : '';
}
if (!chromium) throw new Error('Headless Chromium is required to run test-browser-startup.js.');
if (typeof WebSocket !== 'function') throw new Error('Node.js native WebSocket support is required (Node 21+).');

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'game-browser-startup-'));
const browser = spawn(chromium, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run',
  '--no-default-browser-check', '--disable-background-networking',
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'
], { stdio: ['ignore', 'ignore', 'pipe'] });
let browserError = '';
browser.stderr.setEncoding('utf8').on('data', chunk => { browserError += chunk; });

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const pageErrors = [];
const requestedUrls = new Set();
let socket;
let nextId = 0;
const pending = new Map();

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

function cdp(method, params = {}, timeoutMs = 10000) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (!pending.has(id)) return;
      pending.delete(id);
      reject(new Error(`Timed out waiting for CDP ${method}`));
    }, timeoutMs);
    timer.unref?.();
    pending.set(id, { resolve, reject, timer });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const response = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (response.exceptionDetails) {
    throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
  }
  return response.result.value;
}

function checkForPageErrors(context) {
  assert.equal(pageErrors.length, 0, `${context}: uncaught page error(s): ${pageErrors.join(' | ')}`);
}

async function waitUntil(description, predicate, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    checkForPageErrors(`while waiting for ${description}`);
    if (await predicate()) return;
    await sleep(50);
  }
  throw new Error(`Timed out waiting for ${description}`);
}

async function navigateLocal(relativePath, readyExpression) {
  const url = `file://${path.join(repository, relativePath)}`;
  await cdp('Page.navigate', { url });
  await waitUntil(`${relativePath} to load`, () => evaluate(`document.readyState === 'complete' && (${readyExpression})`));
  checkForPageErrors(`after loading ${relativePath}`);
}

async function click(selector) {
  const rect = await evaluate(`(() => {
    const node = document.querySelector(${JSON.stringify(selector)});
    if (!node) throw new Error('Missing clickable control: ' + ${JSON.stringify(selector)});
    node.scrollIntoView({ block: 'center', inline: 'center' });
    const rect = node.getBoundingClientRect();
    if (!rect.width || !rect.height) throw new Error('Control is not visible: ' + ${JSON.stringify(selector)});
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  })()`);
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y });
  await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', buttons: 1, clickCount: 1 });
  await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rect.x, y: rect.y, button: 'left', buttons: 0, clickCount: 1 });
}

async function key(key, code, virtualKeyCode) {
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: virtualKeyCode });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: virtualKeyCode });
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
    socket.addEventListener('message', event => {
      const message = JSON.parse(String(event.data));
      if (message.method === 'Runtime.exceptionThrown') {
        const details = message.params.exceptionDetails;
        pageErrors.push(details.exception?.description || details.text || 'Uncaught JavaScript exception');
      }
      if (message.method === 'Network.requestWillBeSent') requestedUrls.add(message.params.request.url);
      if (!message.id || !pending.has(message.id)) return;
      const request = pending.get(message.id);
      pending.delete(message.id);
      clearTimeout(request.timer);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    });

    await cdp('Page.enable');
    await cdp('Runtime.enable');
    await cdp('Network.enable');

    // Velvet Market: controls are rendered and work through real pointer input.
    await navigateLocal('games/velvet-market/index.html', "!!document.querySelector('#market-form') && !!document.querySelector('#product-options input')");
    const marketControls = await evaluate(`(() => ({
      title: document.querySelector('h1')?.textContent.trim(),
      products: [...document.querySelectorAll('#product-options input[type=radio]')].map(input => input.value),
      prices: [...document.querySelectorAll('#price-options input[type=radio]')].map(input => input.value),
      priceLabels: [...document.querySelectorAll('#price-options .price-tag')].map(node => node.textContent.trim()),
      customer: document.querySelector('#customer-name')?.textContent.trim()
    }))()`);
    assert.equal(marketControls.title, 'Velvet Market');
    assert.deepEqual(marketControls.products, ['linen', 'tea', 'spice'], 'all real product radio controls render');
    assert.deepEqual(marketControls.prices, ['bargain', 'fair', 'premium'], 'all real price radio controls render');
    assert.deepEqual(marketControls.priceLabels, ['4 coins', '6 coins', '8 coins'], 'visible price controls show the selected product prices');
    assert.equal(marketControls.customer, 'Mira');

    await click('#product-options label:nth-child(2)'); // Tea, the actual radio and tile.
    await click('#price-options label:nth-child(2)'); // Fair, the actual radio and tile.
    await click('#buy-stock');
    assert.equal(await evaluate("document.querySelector('#product-options input:checked')?.value"), 'tea', 'tea can be selected');
    assert.equal(await evaluate("document.querySelector('#price-options input:checked')?.value"), 'fair', 'fair price can be selected');
    assert.equal(await evaluate("document.querySelector('#buy-stock').checked"), true, 'restock checkbox responds to browser click');
    await click('#open-stall');
    await waitUntil('the first customer sale to render', () => evaluate("!document.querySelector('#daily-recap').hidden && document.querySelector('#recap-title').textContent.includes('sale')"));

    const firstSale = await evaluate(`(() => ({
      recap: document.querySelector('#recap-message').textContent,
      pills: [...document.querySelectorAll('#recap-numbers .recap-pill')].map(node => node.textContent.trim()),
      coins: document.querySelector('#coins-stat').textContent.trim(),
      profit: document.querySelector('#profit-stat').textContent.trim(),
      reputation: document.querySelector('#rep-stat').textContent.trim(),
      teaStock: document.querySelector('#inventory-list li:nth-child(2) .stock-count').textContent.trim(),
      history: document.querySelector('#history-list').textContent.trim()
    }))()`);
    assert.match(firstSale.recap, /customer bought/i, 'sale outcome is visible in the recap');
    assert.deepEqual(firstSale.pills, ['Sale +6 coins', 'Net +3 coins', 'Reputation +1']);
    assert.equal(firstSale.coins, '15', 'restock cost and sale revenue update coins');
    assert.equal(firstSale.profit, '+3', 'restock cost and sale revenue update net profit');
    assert.equal(firstSale.reputation, '3', 'perfect match updates reputation');
    assert.equal(firstSale.teaStock, '0 units', 'the bought unit is sold');
    assert.match(firstSale.history, /Day 1: sale · Mira · \+3 coins/);
    await click('#next-day');
    const nextCustomer = await evaluate(`(() => ({
      name: document.querySelector('#customer-name').textContent.trim(),
      day: document.querySelector('#day-label').textContent.trim(),
      coins: document.querySelector('#coins-stat').textContent.trim(),
      profit: document.querySelector('#profit-stat').textContent.trim(),
      reputation: document.querySelector('#rep-stat').textContent.trim(),
      progress: document.querySelector('#progress-stat').textContent.trim(),
      history: document.querySelector('#history-list').textContent.trim(),
      formVisible: !document.querySelector('#market-form').hidden
    }))()`);
    assert.equal(nextCustomer.name, 'Sol', 'the next customer arrives');
    assert.equal(nextCustomer.day, 'Market day 2 of 6');
    assert.equal(nextCustomer.progress, '2 / 6');
    assert.equal(nextCustomer.formVisible, true, 'next-day market controls are available');
    assert.equal(nextCustomer.coins, '15', 'coins persist into the next customer');
    assert.equal(nextCustomer.profit, '+3', 'net profit persists into the next customer');
    assert.equal(nextCustomer.reputation, '3', 'reputation persists into the next customer');
    assert.match(nextCustomer.history, /Day 1: sale · Mira · \+3 coins/, 'sale history persists into the next customer');
    checkForPageErrors('after Velvet Market interactions');
    console.log('PASS: Velvet Market renders product/price controls and sells restocked tea at the selected price');
    console.log('PASS: Velvet Market ledger, stock, sale history, and next-customer progress persist');

    // Bubbles at Dusk: catch errors from startup/animation (including the former
    // out-of-scope root.requestAnimationFrame failure), then use native CDP input.
    await navigateLocal('games/bubbles-at-dusk/index.html', "!!document.querySelector('#game-canvas') && !!document.querySelector('#pause-button')");
    assert.equal(await evaluate("document.querySelector('#score').textContent.trim()"), '00000');
    assert.match(await evaluate("document.querySelector('#game-status').textContent"), /press space|tap the playfield/i);
    await key(' ', 'Space', 32); // Browser key input launches the orb.
    await waitUntil('orb launch and visible gameplay progress (score or miss)', () => evaluate(`
      Number(document.querySelector('#score').textContent) > 0 ||
      Number(document.querySelector('#misses').getAttribute('aria-label').match(/^(\\d+)/)?.[1] || 0) > 0
    `), 10000);
    checkForPageErrors('after Bubbles at Dusk animation starts');

    const beforePause = await evaluate(`({
      score: document.querySelector('#score').textContent.trim(),
      misses: document.querySelector('#misses').getAttribute('aria-label'),
      status: document.querySelector('#game-status').textContent.trim()
    })`);
    await click('#pause-button');
    assert.equal(await evaluate("document.querySelector('#pause-button').getAttribute('aria-pressed')"), 'true', 'pause button enters paused state');
    assert.equal(await evaluate("document.querySelector('#pause-button').textContent.trim()"), 'Resume', 'pause control offers resume');
    assert.match(await evaluate("document.querySelector('#game-status').textContent"), /paused/i, 'paused state is announced');
    await sleep(650);
    const duringPause = await evaluate(`({
      score: document.querySelector('#score').textContent.trim(),
      misses: document.querySelector('#misses').getAttribute('aria-label')
    })`);
    assert.equal(duringPause.score, beforePause.score, 'score is frozen while paused');
    assert.equal(duringPause.misses, beforePause.misses, 'misses are frozen while paused');

    await click('#pause-button');
    assert.equal(await evaluate("document.querySelector('#pause-button').getAttribute('aria-pressed')"), 'false', 'resume returns to active state');
    assert.equal(await evaluate("document.querySelector('#pause-button').textContent.trim()"), 'Pause');
    assert.match(await evaluate("document.querySelector('#game-status').textContent"), /back in orbit/i, 'resume is announced');
    await waitUntil('gameplay to progress after resume', () => evaluate(`
      document.querySelector('#score').textContent.trim() !== ${JSON.stringify(duringPause.score)} ||
      document.querySelector('#misses').getAttribute('aria-label') !== ${JSON.stringify(duringPause.misses)}
    `), 10000);
    checkForPageErrors('after Bubbles at Dusk resume');
    console.log(`PASS: Bubbles at Dusk launches through browser keyboard input and progresses (score ${beforePause.score}, ${beforePause.misses})`);
    console.log(`PASS: Bubbles at Dusk pause freezes visible progress and resume advances it`);

    const nonFileRequests = [...requestedUrls].filter(url => !url.startsWith('file://') && !url.startsWith('data:'));
    assert.deepEqual(nonFileRequests, [], `test must not depend on network requests: ${nonFileRequests.join(', ')}`);
    checkForPageErrors('at test completion');
    console.log('PASS: no uncaught page errors in either game; all page assets loaded locally without network requests');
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
