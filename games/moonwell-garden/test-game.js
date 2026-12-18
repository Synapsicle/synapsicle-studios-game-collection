const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class FakeElement {
  constructor(id = '') {
    this.id = id;
    this._textContent = '';
    this.textHistory = [];
    this._innerHTML = '';
    this.listeners = {};
    this.style = {};
    this.dataset = {};
    this.disabled = false;
    this.hidden = false;
    this.attributes = {};
    this.scrollIntoView = () => {};
    this.classList = { toggle() {}, add() {}, remove() {} };
  }
  get textContent() { return this._textContent; }
  set textContent(value) {
    this._textContent = String(value);
    this.textHistory.push(this._textContent);
  }
  get innerHTML() { return this._innerHTML; }
  set innerHTML(value) { this._innerHTML = String(value); }
  addEventListener(type, handler) {
    (this.listeners[type] ||= []).push(handler);
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  dispatch(type, event = {}) {
    for (const handler of this.listeners[type] || []) handler({ target: event.target || { closest: () => null } });
  }
  querySelector(selector) {
    const match = selector.match(/^\[data-(plot|flower|gather)="([^"]+)"\]$/);
    if (!match || !this.innerHTML.includes(selector.slice(1, -1))) return null;
    const control = new FakeElement('rendered-control');
    control.dataset = { [match[1]]: match[2] };
    control.focus = () => { document.activeElement = control; };
    return control;
  }
}

const ids = [
  'day-label','day-progress','moon-symbol','moon-label','weather-symbol','weather-label',
  'water-value','seed-value','bloom-value','garden-grid','garden-hint','journal-message',
  'action-content','turn-instruction','end-day-button','results-panel','results-title',
  'results-copy','results-stats','restart-button','play-again-button'
];
const elements = Object.fromEntries(ids.map(id => [id, new FakeElement(id)]));
const actionButtons = ['plant','water','gather'].map(action => {
  const button = new FakeElement(`action-${action}`);
  button.dataset = { action };
  return button;
});
const actionTabs = new FakeElement('action-tabs');
const document = {
  getElementById: id => elements[id],
  querySelector: selector => selector === '.action-tabs' ? actionTabs : null,
  querySelectorAll: selector => selector === '.action-tab' ? actionButtons : [],
  activeElement: null
};
const window = { scrollTo() {} };

vm.runInNewContext(fs.readFileSync(`${__dirname}/game.js`, 'utf8'), { document, window });

function clickClosest(element, selector, data, extra = {}) {
  const candidate = Object.assign(new FakeElement('candidate'), { dataset: data, disabled: Boolean(extra.disabled) });
  const target = { closest: query => query === selector ? candidate : null };
  element.dispatch('click', { target });
  return candidate;
}
function chooseAction(action) {
  clickClosest(actionTabs, '[data-action]', { action });
}
function chooseFlower(flower) {
  clickClosest(elements['action-content'], '[data-flower]', { flower });
}
function chooseGather(bundle) {
  clickClosest(elements['action-content'], '[data-gather]', { gather: bundle });
}
function choosePlot(index) {
  clickClosest(elements['garden-grid'], '[data-plot]', { plot: String(index) });
}
function settleNight() {
  assert.equal(elements['end-day-button'].disabled, false, 'night button should enable after the chosen action is ready');
  elements['end-day-button'].dispatch('click');
}
function number(element) { return Number.parseInt(element.textContent, 10); }
function plantedCount() { return (elements['garden-grid'].innerHTML.match(/class="plot planted/g) || []).length; }

assert.equal(number(elements['seed-value']), 7, 'fresh garden starts with seven seeds');
assert.equal(plantedCount(), 0, 'fresh garden begins empty');

// Day 1: the exact reported path—select a flower, select an empty plot, settle the night.
chooseFlower('mooncup');
assert.equal(document.activeElement.dataset.flower, 'mooncup', 'flower selection restores focus to its newly rendered choice');
choosePlot(0);
assert.equal(document.activeElement.dataset.plot, '0', 'valid plot selection restores focus to the newly rendered plot');
const firstNightSeeds = number(elements['seed-value']);
settleNight();
assert.equal(number(elements['seed-value']), firstNightSeeds - 1, 'day 1 planting spends one seed');
assert.equal(number(elements['bloom-value']), 1, 'day 1 planting creates a flower in the garden');
assert.equal(plantedCount(), 1, 'day 1 plot is visibly planted after night resolution');
assert.match(elements['garden-grid'].innerHTML, /class="soil-status moist" aria-hidden="true">WET</, 'moist soil has a visible non-color cue');
assert.match(elements['garden-grid'].innerHTML, /aria-label="Plot 1: Mooncup, .*moist soil,/, 'screenreader plot label still reports moist soil');
assert.match(elements['day-label'].innerHTML, /DAY 2/, 'the first night advances to day 2');

// Day 2: plant a second Mooncup and verify the next seed decrement and plot count.
chooseFlower('mooncup');
choosePlot(1);
const dayTwoSeeds = number(elements['seed-value']);
settleNight();
assert.equal(number(elements['seed-value']), dayTwoSeeds - 1, 'day 2 planting spends one seed');
assert.equal(number(elements['bloom-value']), 2, 'two flowers are now present');
assert.equal(plantedCount(), 2, 'two garden beds are visibly planted');

// Day 3: water an existing plant; inspect the intermediate render to prove the water cost is applied.
chooseAction('water');
choosePlot(0);
const waterHistoryStart = elements['water-value'].textHistory.length;
const waterBefore = number(elements['water-value']);
settleNight();
const waterDuringAction = elements['water-value'].textHistory.slice(waterHistoryStart).map(Number);
assert.ok(waterDuringAction.includes(waterBefore - 1), 'watering spends one water before overnight replenishment');
assert.equal(plantedCount(), 2, 'watering does not create or remove a plant');
assert.match(elements['day-label'].innerHTML, /DAY 4/, 'the third night advances to day 4');

// Days 4–7: plant four more Mooncups, checking each transaction and visible garden count.
for (let day = 4, plot = 2; day <= 7; day++, plot++) {
  chooseFlower('mooncup');
  choosePlot(plot);
  const before = number(elements['seed-value']);
  settleNight();
  assert.equal(number(elements['seed-value']), before - 1, `day ${day} planting spends one seed`);
  assert.equal(number(elements['bloom-value']), plot + 1, `day ${day} increases the visible flower count`);
  assert.equal(plantedCount(), plot + 1, `day ${day} leaves the selected bed planted`);
  if (day === 5) assert.match(elements['garden-grid'].innerHTML, /class="soil-status dry" aria-hidden="true">DRY</, 'dry soil has a distinct visible cue');
}

// Day 8: gather seeds and finish the complete garden, validating results and final score.
chooseAction('gather');
chooseGather('seeds');
assert.equal(document.activeElement.dataset.gather, 'seeds', 'gather selection restores focus to its newly rendered choice');
const seedsBeforeGather = number(elements['seed-value']);
settleNight();
assert.equal(number(elements['seed-value']), seedsBeforeGather + 2, 'gathering commits two seed packets');
assert.equal(plantedCount(), 6, 'all six planted flowers remain in the garden');
assert.equal(elements['results-panel'].hidden, false, 'day 8 opens the final results panel');
assert.match(elements['results-copy'].textContent, /Garden score: \d+\./, 'final score is present');
assert.match(elements['results-stats'].innerHTML, /IN BLOOM/, 'final garden stats are rendered');
assert.match(elements['day-label'].innerHTML, /DAY 8/, 'final results show the eighth day');
const finalFormula = 'Score = sum across planted flowers of (3 × growth points [0–3] + vitality [0–3]), plus 2 points per distinct flower kind.';
const html = fs.readFileSync(`${__dirname}/index.html`, 'utf8');
const source = fs.readFileSync(`${__dirname}/game.js`, 'utf8');
assert.ok(html.includes(`<p class="results-formula">${finalFormula}</p>`), 'final results explain the score formula, including growth, vitality, and flower-kind weights');
assert.match(source, /plants\.reduce\(\(sum, plant\) => sum \+ plant\.growth \* 3 \+ plant\.health, 0\) \+ diversity \* 2/, 'displayed score formula matches the implemented 3×growth + vitality + 2×diversity calculation');

const finalScore = elements['results-copy'].textContent.match(/Garden score: (\d+)\./)[1];
console.log(`Moonwell Garden full play-through passed: 8 days, 6 flowers planted with 6 seed deductions, water action spent, seed gathering committed, final score ${finalScore}, results rendered.`);
