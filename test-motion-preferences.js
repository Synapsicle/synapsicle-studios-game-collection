#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const games = [
  'archive-of-echoes',
  'bubbles-at-dusk',
  'clockwork-duel',
  'deep-signal',
  'last-leaf',
  'moonwell-garden',
  'mothlight',
  'neon-salvage',
  'pocket-observatory',
  'rift-runner',
  'starling-dispatch',
  'stonewake',
  'tideglass-studio',
  'tiny-tidal-kitchen',
  'velvet-market'
];
const formerlyMissing = [
  'bubbles-at-dusk',
  'clockwork-duel',
  'deep-signal',
  'velvet-market'
];

function reducedMotionBlocks(css, file) {
  const query = /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/ig;
  const blocks = [];
  let match;
  while ((match = query.exec(css))) {
    const open = css.indexOf('{', match.index);
    assert.notEqual(open, -1, `${file}: reduced-motion media query must have a block`);
    let depth = 0;
    let close = -1;
    for (let i = open; i < css.length; i += 1) {
      if (css[i] === '{') depth += 1;
      else if (css[i] === '}' && --depth === 0) { close = i; break; }
    }
    assert.notEqual(close, -1, `${file}: reduced-motion block must be balanced`);
    blocks.push(css.slice(open + 1, close));
  }
  return blocks;
}

const files = [
  { label: 'launcher', path: path.join(root, 'collection.css') },
  ...games.map(id => ({ label: id, path: path.join(root, 'games', id, 'styles.css') }))
];
for (const { label, path: file } of files) {
  assert.ok(fs.existsSync(file), `${label}: stylesheet must exist`);
  const css = fs.readFileSync(file, 'utf8');
  const blocks = reducedMotionBlocks(css, label);
  assert.ok(blocks.length > 0, `${label}: must define prefers-reduced-motion: reduce`);
  const preferenceRules = blocks.join('\n');
  assert.match(preferenceRules, /(?:transition-duration\s*:\s*\.01ms\s*!important|transition\s*:\s*none\s*!important)/i,
    `${label}: reduced-motion rule should shorten nonessential transitions`);
  if (/\banimation(?:-name)?\s*:/i.test(css) || /@keyframes\b/i.test(css)) {
    assert.match(preferenceRules, /animation-duration\s*:\s*\.01ms\s*!important/i,
      `${label}: CSS animations/keyframes should be reduced`);
    assert.match(preferenceRules, /animation-iteration-count\s*:\s*1\s*!important/i,
      `${label}: CSS animations should not repeat under reduced motion`);
  }
  console.log(`PASS ${label}: reduced-motion rule${blocks.length > 1 ? 's' : ''} present`);
}

for (const id of formerlyMissing) {
  const file = path.join(root, 'games', id, 'styles.css');
  assert.ok(reducedMotionBlocks(fs.readFileSync(file, 'utf8'), id).length > 0,
    `${id}: previously missing stylesheet must now be covered`);
}
console.log('PASS explicit coverage for Bubbles at Dusk, Clockwork Duel, Deep Signal, and Velvet Market');
console.log('All launcher/game stylesheet reduced-motion regressions passed.');
