'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

require('./game.js');
const engine = globalThis.TideglassEngine;
assert.ok(engine, 'TideglassEngine should be exported globally');

// Malformed layouts must return the established controlled failure shape, not throw.
for (const malformed of [{}, { F1: {} }, { F1: null, F2: {} }]) {
  const result = engine.auditForecasts(malformed);
  assert.equal(result.length, 1);
  assert.equal(result[0].passes, false);
  assert.equal(typeof result[0].error, 'string');
  assert.ok(result[0].error.length > 0);
}
assert.equal(engine.auditForecasts().length, 9, 'omitting a layout still audits the defaults');
console.log('PASS malformed forecast layouts return controlled invalid results');

const root = __dirname;
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
for (const label of ['Studio', 'Run tutorial', 'Replay']) {
  assert.match(html, new RegExp(`aria-label="${label}"`), `${label} navigation control has an explicit name`);
}
assert.match(html, /<span class="side-icon" aria-hidden="true">/);
assert.match(css, /@media \(max-width: 900px\)[\s\S]*?\.sidebar-label, \.side-link span:not\(\.side-icon\)[\s\S]*?display: none/);
console.log('PASS sidebar navigation names are present alongside hidden icon labels');

// When Chromium is available, run the actual page at a narrow viewport and assert
// computed text visibility plus the accessible-name attributes in the live DOM.
const chromium = ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']
  .map((name) => spawnSync('which', [name], { encoding: 'utf8' }))
  .find((result) => result.status === 0);
if (chromium) {
  const browserPath = chromium.stdout.trim();
  const tempHtml = path.join(root, `.test-late-game-${process.pid}.html`);
  const browserChecks = `
    <pre id="late-game-browser-result"></pre>
    <script>
      window.addEventListener('load', function () {
        try {
          if (!window.matchMedia('(max-width: 900px)').matches) throw new Error('test viewport is not <=900px');
          var expected = ['Studio', 'Run tutorial', 'Replay'];
          var controls = Array.from(document.querySelectorAll('.side-link'));
          if (controls.length !== expected.length) throw new Error('unexpected sidebar button count');
          controls.forEach(function (button, index) {
            if (button.getAttribute('aria-label') !== expected[index]) throw new Error('missing or wrong aria-label: ' + expected[index]);
            var text = button.querySelector('span:not(.side-icon)');
            if (!text || getComputedStyle(text).display !== 'none') throw new Error('sidebar text was not hidden at the narrow breakpoint');
            if (button.querySelector('.side-icon').getAttribute('aria-hidden') !== 'true') throw new Error('icon should remain decorative');
          });

          document.querySelector('[data-action="start-tutorial"]').click();
          document.querySelector('[data-action="send-symbol"]').click();
          var sentSymbol = document.querySelector('.message-slot .slot-symbol').textContent.trim();
          if (!sentSymbol || sentSymbol === '·') throw new Error('test did not create active run progress');
          document.querySelector('.side-link[data-action="show-studio"]').click();
          document.querySelector('[data-action="select-badge"][data-fork="F1"][data-branch="upper"]').click();
          document.querySelector('[data-action="select-badge"][data-fork="F1"][data-branch="middle"]').click();
          var editNotice = document.getElementById('toast').textContent;
          if (!/before the first message/i.test(editNotice)) {
            throw new Error('Studio navigation discarded active run progress; badge edit result was: ' + editNotice);
          }

          document.querySelector('[data-action="start-tutorial"]').click();
          var emptySlots = Array.from(document.querySelectorAll('.message-slot .slot-symbol'));
          if (emptySlots.length !== 2 || emptySlots.some(function (slot) { return slot.textContent.trim() !== '·'; }) ||
              !document.querySelector('.page-count').textContent.includes('1 OF 2 SIGNALS')) {
            throw new Error('explicit tutorial start did not reset the previous run');
          }
          document.getElementById('late-game-browser-result').textContent = 'PASS: Studio navigation preserves active run progress; explicit tutorial start resets it';
        } catch (error) {
          document.getElementById('late-game-browser-result').textContent = 'FAIL: ' + error.message;
        }
      });
    </script>`;
  try {
    fs.writeFileSync(tempHtml, html.replace('</body>', `${browserChecks}</body>`));
    const run = spawnSync(browserPath, [
      '--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
      '--no-first-run', '--no-default-browser-check', '--window-size=800,700',
      '--dump-dom', pathToFileURL(tempHtml).href
    ], { encoding: 'utf8', timeout: 30000, maxBuffer: 4 * 1024 * 1024 });
    assert.equal(run.error, undefined, run.error && run.error.message);
    assert.equal(run.status, 0, `Chromium exited unsuccessfully: ${run.stderr}`);
    assert.match(run.stdout, /<pre id="late-game-browser-result">PASS: Studio navigation preserves active run progress; explicit tutorial start resets it<\/pre>/, 'responsive DOM/style and run-state navigation regression');
    console.log(`PASS Chromium responsive DOM/style check at 800px (${browserPath})`);
    console.log('PASS Studio navigation preserves active run progress; explicit tutorial start resets it');
  } finally {
    fs.rmSync(tempHtml, { force: true });
  }
} else {
  console.log('SKIP headless Chromium check (browser not installed); static DOM/CSS assertions ran');
}
