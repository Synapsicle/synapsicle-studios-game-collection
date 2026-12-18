const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class FakeElement {
  constructor(id = '') {
    this.id = id;
    this.textContent = '';
    this.innerHTML = '';
    this.listeners = {};
    this.style = {};
    this.dataset = {};
    this.disabled = false;
    this.hidden = false;
    this.attributes = {};
    this.classList = { toggle() {}, add() {}, remove() {} };
    this.scrollIntoView = () => {};
  }
  addEventListener(type, handler) {
    (this.listeners[type] ||= []).push(handler);
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  dispatch(type, target = { closest: () => null }) {
    for (const handler of this.listeners[type] || []) handler({ target });
  }
  querySelector(selector) {
    return this.innerHTML.includes(selector.slice(1, -1)) ? { focus() {} } : null;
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
  querySelectorAll: selector => selector === '.action-tab' ? actionButtons : []
};
const window = { scrollTo() {} };

vm.runInNewContext(fs.readFileSync(`${__dirname}/game.js`, 'utf8'), { document, window });

function clickClosest(element, selector, data, { disabled = false } = {}) {
  const candidate = Object.assign(new FakeElement('candidate'), { dataset: data, disabled });
  element.dispatch('click', { closest: query => query === selector ? candidate : null });
}
function chooseAction(action) {
  clickClosest(actionTabs, '[data-action]', { action });
}
function chooseGather(bundle) {
  clickClosest(elements['action-content'], '[data-gather]', { gather: bundle });
}
function settleNight() {
  assert.equal(elements['end-day-button'].disabled, false, 'chosen gather action should allow settling in');
  elements['end-day-button'].dispatch('click');
}

// Finish the eighth day with Gather as that day's committed action.
for (let day = 1; day <= 8; day++) {
  chooseAction('gather');
  chooseGather('seeds');
  settleNight();
}

assert.equal(elements['results-panel'].hidden, false, 'the eighth night should finish the game');
assert.match(elements['day-label'].innerHTML, /DAY 8/, 'the finished garden should remain on day eight');
const renderedChoices = [...elements['action-content'].innerHTML.matchAll(/<button\b[^>]*data-gather="(water|seeds)"[^>]*>/g)];
assert.equal(renderedChoices.length, 2, 'both gather choices should be rendered');
for (const [markup, bundle] of renderedChoices) {
  assert.match(markup, /\sdisabled(?:\s|>)/, `${bundle} gather choice should be disabled after finishing`);
}
assert.match(elements['action-content'].innerHTML, /data-gather="seeds"[^>]*aria-pressed="true"/, 'the final selected gather choice should still be seeds');

// Simulate delegated clicks even though a browser would block disabled buttons.
// This verifies the handler guard independently of native disabled behavior.
const finalMarkup = elements['action-content'].innerHTML;
const finalJournal = elements['journal-message'].textContent;
const finalWater = elements['water-value'].textContent;
const finalSeeds = elements['seed-value'].textContent;
chooseGather('water');
chooseGather('seeds');
assert.equal(elements['action-content'].innerHTML, finalMarkup, 'post-finish gather clicks must not change the selected choice or trigger a render');
assert.equal(elements['journal-message'].textContent, finalJournal, 'post-finish gather clicks must not change the journal');
assert.equal(elements['water-value'].textContent, finalWater, 'post-finish gather clicks must not change water');
assert.equal(elements['seed-value'].textContent, finalSeeds, 'post-finish gather clicks must not change seeds');

console.log('Moonwell Garden late-game regression passed: final action Gather, both choices disabled, and post-finish handler clicks ignored.');
