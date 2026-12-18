#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (relativePath) => fs.readFileSync(path.join(__dirname, relativePath), 'utf8');

const archiveReadme = read('games/archive-of-echoes/README.md');
const archiveHtml = read('games/archive-of-echoes/index.html');
const lastLeafHtml = read('games/last-leaf/index.html');
const observatoryReadme = read('games/pocket-observatory/README.md');
const riftReadme = read('games/rift-runner/README.md');
const stonewakeReadme = read('games/stonewake/README.md');
const kitchenHtml = read('games/tiny-tidal-kitchen/index.html');

assert.match(archiveReadme, /Solve a case by placing all four symbols in their exact positions\./);
assert.match(archiveHtml, /Solve a case by placing all four symbols in their exact positions\./);
assert.match(lastLeafHtml, /reduces forecast moisture change by 55%, stress change by 60%/);
assert.doesNotMatch(lastLeafHtml, /halves weather (?:moisture|stress)/i);
assert.match(observatoryReadme, /unconnected wrong star/i);
assert.match(observatoryReadme, /Selecting any chart tab—even the active one—clears that chart’s current line/);
assert.ok(riftReadme.includes('**Esc**: pause or resume only after a run has started; it does nothing on the ready or finished screen'));
assert.match(riftReadme, /successful run shows \*\*RUN AGAIN\*\*, while a failed run shows \*\*TRY AGAIN\*\*/);
assert.match(stonewakeReadme, /starts that board fresh and discards the current board’s progress/);
assert.match(kitchenHtml, /wrong ingredient clears the plate and resets your combo/i);

console.log('PASS instruction clarity source checks: six corrected player-facing rule groups.');
