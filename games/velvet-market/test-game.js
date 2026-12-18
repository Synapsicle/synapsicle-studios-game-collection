'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const api = require('./game.js');
const {
  CUSTOMER_DECK,
  PRODUCTS,
  PROFIT_TARGET,
  REPUTATION_TARGET,
  createGameState,
  currentCustomer,
  resolveMarketAction
} = require('./game.js');

function play(state, productId, priceBand, buyStock = false) {
  const outcome = resolveMarketAction(state, { productId, priceBand, buyStock });
  assert.equal(outcome.ok, true, outcome.error || 'Expected action to resolve');
  return outcome;
}

// A precisely priced preference match buys the item, funds the till, and earns trust.
{
  const start = createGameState();
  assert.equal(currentCustomer(start).name, 'Mira');
  const { state, result } = play(start, 'tea', 'fair', true);
  assert.equal(result.sold, true);
  assert.equal(result.revenue, 6);
  assert.equal(state.coins, 15); // 12 - 3 cost + 6 sale
  assert.equal(state.profit, 3);
  assert.equal(state.reputation, 3);
  assert.equal(state.inventory.tea, 0);
}

// A sold-out item cannot be sold again without buying a replacement.
{
  let state = createGameState();
  state = play(state, 'tea', 'fair', true).state;
  const { state: next, result } = play(state, 'tea', 'fair', false);
  assert.equal(result.sold, false);
  assert.match(result.reason, /no unit/i);
  assert.equal(next.inventory.tea, 0);
  assert.equal(next.reputation, 2);
}

// The customer will accept a lower price, but an amount above their stated ceiling misses.
{
  let state = createGameState();
  const low = play(state, 'tea', 'bargain', true);
  assert.equal(low.result.sold, true);
  assert.equal(low.result.reputationChange, 0);
  assert.equal(low.state.profit, 1);

  state = createGameState();
  const high = play(state, 'tea', 'premium', true);
  assert.equal(high.result.sold, false);
  assert.match(high.result.reason, /above/i);
  assert.equal(high.state.inventory.tea, 1); // no sale: stock remains
  assert.equal(high.state.reputation, 1);
}

// A wrong item is a miss; buying that unit consumes capital and leaves the unit in stock.
{
  const { state, result } = play(createGameState(), 'linen', 'fair', true);
  assert.equal(result.sold, false);
  assert.match(result.reason, /wanted tea, not linen/i);
  assert.equal(state.coins, 10);
  assert.equal(state.profit, -2);
  assert.equal(state.inventory.linen, 1);
  assert.equal(state.reputation, 1);
}

// Following every clue at its limit wins the deterministic six-day market week.
{
  let state = createGameState();
  const plan = [
    ['tea', 'fair'], ['linen', 'bargain'], ['spice', 'premium'],
    ['tea', 'bargain'], ['linen', 'premium'], ['spice', 'fair']
  ];
  for (const [product, price] of plan) {
    assert.equal(currentCustomer(state).product, product);
    const result = play(state, product, price, true);
    assert.equal(result.result.sold, true);
    state = result.state;
  }
  assert.equal(state.dayIndex, CUSTOMER_DECK.length);
  assert.equal(state.finished, true);
  assert.equal(state.won, true);
  assert.ok(state.profit >= PROFIT_TARGET);
  assert.ok(state.reputation >= REPUTATION_TARGET);
}

// Six empty-shelf market days exhaust reputation and finish as a loss.
{
  let state = createGameState();
  for (let day = 0; day < CUSTOMER_DECK.length; day += 1) {
    state = play(state, 'spice', 'bargain', false).state;
  }
  assert.equal(state.finished, true);
  assert.equal(state.won, false);
  assert.equal(state.reputation, 0);
  assert.ok(state.profit < PROFIT_TARGET);
}

// A fresh run is independent of a previous run and restores all starting resources.
{
  const used = play(createGameState(), 'tea', 'fair', true).state;
  const restarted = createGameState();
  assert.notEqual(used, restarted);
  assert.equal(restarted.dayIndex, 0);
  assert.equal(restarted.coins, 12);
  assert.equal(restarted.profit, 0);
  assert.equal(restarted.reputation, 2);
  assert.deepEqual(restarted.inventory, { linen: 0, tea: 0, spice: 0 });
  assert.deepEqual(restarted.history, []);
  assert.equal(restarted.finished, false);
  assert.equal(restarted.won, false);
}

// Insufficient funds reject an optional purchase without advancing or changing state.
{
  const start = { ...createGameState(), coins: 1 };
  const outcome = resolveMarketAction(start, { productId: 'spice', priceBand: 'fair', buyStock: true });
  assert.equal(outcome.ok, false);
  assert.equal(outcome.state, undefined);
  assert.equal(start.dayIndex, 0);
  assert.equal(start.coins, 1);
}

// Loading the browser script must call the exported mount entrypoint and render both control groups.
{
  assert.equal(typeof api.mount, 'function');
  const elements = new Map();
  function getElement(id) {
    if (elements.has(id)) return elements.get(id);
    const element = {
      id,
      textContent: '',
      innerHTML: '',
      hidden: id === 'daily-recap' || id === 'game-over',
      checked: false,
      value: '',
      addEventListener() {},
      querySelector() { return null; },
      querySelectorAll() { return []; },
      scrollIntoView() {},
      focus() {}
    };
    if (id === 'market-form') {
      element.querySelector = (selector) => selector.includes('priceBand')
        ? { value: 'fair' }
        : { value: 'tea' };
    } else if (id === 'product-options') {
      element.querySelector = () => ({
        nextElementSibling: { querySelector: () => ({ textContent: '' }) }
      });
    } else if (id === 'price-options') {
      element.querySelectorAll = () => ['bargain', 'fair', 'premium'].map((band) => {
        const tag = { textContent: '' };
        return {
          querySelector(selector) {
            return selector === 'input' ? { value: band } : tag;
          }
        };
      });
    }
    elements.set(id, element);
    return element;
  }
  const document = { getElementById: getElement };
  const browserContext = { window: {}, document };
  vm.runInNewContext(fs.readFileSync(require.resolve('./game.js'), 'utf8'), browserContext);
  assert.match(getElement('product-options').innerHTML, /name="product" value="tea" checked/);
  assert.match(getElement('price-options').innerHTML, /name="priceBand" value="fair" checked/);
}

console.log('Velvet Market tests passed.');
