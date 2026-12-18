(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined' && typeof document !== 'undefined') api.mount(document);
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PRODUCTS = [
    { id: 'linen', name: 'Linen', description: 'Soft woven cloth', cost: 2, prices: { bargain: 3, fair: 5, premium: 7 } },
    { id: 'tea', name: 'Tea', description: 'A fragrant leaf blend', cost: 3, prices: { bargain: 4, fair: 6, premium: 8 } },
    { id: 'spice', name: 'Spice', description: 'A warming market mix', cost: 4, prices: { bargain: 6, fair: 8, premium: 10 } }
  ];
  const PRICE_BANDS = [
    { id: 'bargain', name: 'Bargain' },
    { id: 'fair', name: 'Fair' },
    { id: 'premium', name: 'Premium' }
  ];
  // Fixed order and exact limits make every run reproducible and every clue actionable.
  const CUSTOMER_DECK = [
    { name: 'Mira', product: 'tea', maxPrice: 'fair', clue: '“I came for tea, and I’ll pay a fair price.”' },
    { name: 'Sol', product: 'linen', maxPrice: 'bargain', clue: '“I need linen, but my purse is a little light.”' },
    { name: 'Noor', product: 'spice', maxPrice: 'premium', clue: '“I’m searching for a fine spice mix; quality matters more than cost.”' },
    { name: 'Ivo', product: 'tea', maxPrice: 'bargain', clue: '“Tea, please—and only if it’s a bargain.”' },
    { name: 'Aya', product: 'linen', maxPrice: 'premium', clue: '“I want lovely linen and can pay a premium for it.”' },
    { name: 'Jun', product: 'spice', maxPrice: 'fair', clue: '“I’d love some spice, at a fair price.”' }
  ];
  const STARTING_COINS = 12;
  const STARTING_REPUTATION = 2;
  const PROFIT_TARGET = 8;
  const REPUTATION_TARGET = 3;

  function createGameState() {
    return {
      dayIndex: 0,
      coins: STARTING_COINS,
      profit: 0,
      reputation: STARTING_REPUTATION,
      inventory: Object.fromEntries(PRODUCTS.map((product) => [product.id, 0])),
      history: [],
      finished: false,
      won: false
    };
  }

  function currentCustomer(state) {
    return CUSTOMER_DECK[state.dayIndex] || null;
  }

  function productById(id) {
    return PRODUCTS.find((product) => product.id === id) || null;
  }

  function resolveMarketAction(state, action) {
    if (state.finished || state.dayIndex >= CUSTOMER_DECK.length) {
      return { ok: false, error: 'This market week is already over.' };
    }
    const customer = currentCustomer(state);
    const product = productById(action.productId);
    const priceBand = PRICE_BANDS.find((band) => band.id === action.priceBand);
    if (!product || !priceBand) return { ok: false, error: 'Choose an item and a price before opening.' };

    const stock = { ...state.inventory };
    let coins = state.coins;
    let profit = state.profit;
    let purchased = false;
    if (action.buyStock) {
      if (coins < product.cost) return { ok: false, error: `You need ${product.cost} coins to buy ${product.name}; you have ${coins}.` };
      coins -= product.cost;
      profit -= product.cost;
      stock[product.id] += 1;
      purchased = true;
    }

    let sold = false;
    let reason;
    let reputationChange = 0;
    let revenue = 0;
    const unitsSold = stock[product.id] > 0;
    const isPreferredProduct = customer.product === product.id;
    const isWithinBudget = PRICE_BANDS.findIndex((band) => band.id === priceBand.id) <= PRICE_BANDS.findIndex((band) => band.id === customer.maxPrice);

    if (unitsSold && isPreferredProduct && isWithinBudget) {
      sold = true;
      stock[product.id] -= 1;
      revenue = product.prices[priceBand.id];
      coins += revenue;
      profit += revenue;
      if (priceBand.id === customer.maxPrice) reputationChange = 1;
      reason = priceBand.id === customer.maxPrice
        ? 'A perfect match: the customer bought it at their ideal limit, and you earned +1 reputation.'
        : 'The customer bought it at your lower price, earning coins but no reputation.';
    } else {
      reputationChange = -1;
      if (!unitsSold) reason = 'You had no unit of that item to offer. The customer left disappointed.';
      else if (!isPreferredProduct) reason = `The customer wanted ${productById(customer.product).name.toLowerCase()}, not ${product.name.toLowerCase()}.`;
      else reason = `That price was above the customer’s ${customer.maxPrice} limit.`;
    }

    const reputation = Math.max(0, state.reputation + reputationChange);
    const record = {
      day: state.dayIndex + 1,
      customer: customer.name,
      product: product.id,
      priceBand: priceBand.id,
      sold,
      purchased,
      revenue,
      profitChange: (purchased ? -product.cost : 0) + revenue,
      reputationChange,
      reason
    };
    const next = {
      ...state,
      dayIndex: state.dayIndex + 1,
      coins,
      profit,
      reputation,
      inventory: stock,
      history: [...state.history, record]
    };
    if (next.dayIndex >= CUSTOMER_DECK.length) {
      next.finished = true;
      next.won = next.profit >= PROFIT_TARGET && next.reputation >= REPUTATION_TARGET;
    }
    return { ok: true, state: next, result: record };
  }

  function mount(document) {
    const byId = (id) => document.getElementById(id);
    const form = byId('market-form');
    if (!form) return;
    let state = createGameState();

    function selectedValue(name) {
      const selected = form.querySelector(`input[name="${name}"]:checked`);
      return selected ? selected.value : '';
    }

    function updateRestockLabel() {
      const product = productById(selectedValue('product')) || PRODUCTS[0];
      byId('restock-cost').textContent = `Costs ${product.cost} coins. Unsold stock stays on your shelves.`;
    }

    function render() {
      const customer = currentCustomer(state);
      const ended = state.finished;
      byId('day-label').textContent = ended ? 'Market week complete' : `Market day ${state.dayIndex + 1} of ${CUSTOMER_DECK.length}`;
      byId('day-seal').textContent = String(Math.min(state.dayIndex + 1, CUSTOMER_DECK.length)).padStart(2, '0');
      byId('coins-stat').textContent = state.coins;
      byId('profit-stat').textContent = `${state.profit >= 0 ? '+' : ''}${state.profit}`;
      byId('rep-stat').textContent = state.reputation;
      byId('progress-stat').textContent = `${Math.min(state.dayIndex + 1, CUSTOMER_DECK.length)} / ${CUSTOMER_DECK.length}`;
      byId('inventory-list').innerHTML = PRODUCTS.map((product) => `<li><span>${product.name}</span><span class="stock-count">${state.inventory[product.id]} ${state.inventory[product.id] === 1 ? 'unit' : 'units'}</span></li>`).join('');

      if (customer) {
        byId('customer-name').textContent = customer.name;
        byId('customer-avatar').textContent = customer.name.charAt(0);
        byId('customer-clue').textContent = customer.clue;
        byId('clue-detail').textContent = `Preference: ${productById(customer.product).name.toLowerCase()} · Willingness: up to ${customer.maxPrice}`;
        byId('product-options').innerHTML = PRODUCTS.map((product) => `
          <label class="product-choice">
            <input type="radio" name="product" value="${product.id}" ${product.id === customer.product ? 'checked' : ''}>
            <span class="product-tile"><span class="product-name">${product.name}</span><span class="product-desc">${product.description}</span><span class="product-stock">${state.inventory[product.id]} in stock · cost ${product.cost}</span></span>
          </label>`).join('');
        byId('price-options').innerHTML = PRICE_BANDS.map((band) => `
          <label class="price-choice">
            <input type="radio" name="priceBand" value="${band.id}" ${band.id === customer.maxPrice ? 'checked' : ''}>
            <span class="price-tile"><span class="price-name">${band.name}</span><span class="price-tag">${productById(customer.product).prices[band.id]} coins*</span></span>
          </label>`).join('');
        // Each tile's price preview follows the selected product, not just the clue's preferred good.
        function refreshPrices() {
          const product = productById(selectedValue('product')) || productById(customer.product);
          byId('price-options').querySelectorAll('.price-choice').forEach((label) => {
            const bandId = label.querySelector('input').value;
            label.querySelector('.price-tag').textContent = `${product.prices[bandId]} coins`;
          });
          PRODUCTS.forEach((item) => {
            const tile = byId('product-options').querySelector(`input[value="${item.id}"]`).nextElementSibling;
            tile.querySelector('.product-stock').textContent = `${state.inventory[item.id]} in stock · cost ${item.cost}`;
          });
          updateRestockLabel();
        }
        byId('product-options').onchange = refreshPrices;
        refreshPrices();
      }

      const history = byId('history-list');
      history.innerHTML = state.history.length
        ? state.history.map((item) => `<li>Day ${item.day}: ${item.sold ? 'sale' : 'no sale'} · ${item.customer} · ${item.profitChange >= 0 ? '+' : ''}${item.profitChange} coins</li>`).join('')
        : '<li class="empty-history">Your first customer is on the way.</li>';

      byId('market-form').hidden = ended || byId('daily-recap').hidden === false;
      byId('daily-recap').hidden = true;
      byId('game-over').hidden = !ended;
      byId('customer-card').hidden = ended;
      if (ended) {
        byId('ending-title').textContent = state.won ? 'Your little shop is thriving.' : 'The market week is over.';
        byId('ending-message').textContent = state.won
          ? `You finished with ${state.profit} net profit and ${state.reputation} reputation. The neighborhood will remember your stall.`
          : `You finished with ${state.profit} net profit and ${state.reputation} reputation. To win, reach ${PROFIT_TARGET} profit and ${REPUTATION_TARGET} reputation; try a new week and follow each clue.`;
      }
    }

    form.addEventListener('change', (event) => {
      if (event.target.name === 'product') updateRestockLabel();
      byId('form-error').hidden = true;
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const answer = resolveMarketAction(state, {
        productId: selectedValue('product'),
        priceBand: selectedValue('priceBand'),
        buyStock: byId('buy-stock').checked
      });
      if (!answer.ok) {
        byId('form-error').textContent = answer.error;
        byId('form-error').hidden = false;
        return;
      }
      state = answer.state;
      const result = answer.result;
      byId('market-form').hidden = true;
      byId('customer-card').hidden = true;
      byId('daily-recap').hidden = false;
      byId('recap-title').textContent = result.sold ? 'A sale for the ledger' : 'A customer passed by';
      byId('recap-message').textContent = result.reason;
      byId('recap-numbers').innerHTML = `<span class="recap-pill">${result.sold ? `Sale +${result.revenue} coins` : 'No sale'}</span><span class="recap-pill">Net ${result.profitChange >= 0 ? '+' : ''}${result.profitChange} coins</span><span class="recap-pill">Reputation ${result.reputationChange >= 0 ? '+' : ''}${result.reputationChange}</span>`;
      byId('next-day').textContent = state.dayIndex >= CUSTOMER_DECK.length ? 'See the week’s result' : 'Welcome the next customer';
      renderStatsAndShelf();
    });

    function renderStatsAndShelf() {
      byId('day-label').textContent = state.finished ? 'Market week complete' : `Market day ${state.dayIndex + 1} of ${CUSTOMER_DECK.length}`;
      byId('day-seal').textContent = String(Math.min(state.dayIndex + 1, CUSTOMER_DECK.length)).padStart(2, '0');
      byId('coins-stat').textContent = state.coins;
      byId('profit-stat').textContent = `${state.profit >= 0 ? '+' : ''}${state.profit}`;
      byId('rep-stat').textContent = state.reputation;
      byId('progress-stat').textContent = `${Math.min(state.dayIndex + 1, CUSTOMER_DECK.length)} / ${CUSTOMER_DECK.length}`;
      byId('inventory-list').innerHTML = PRODUCTS.map((product) => `<li><span>${product.name}</span><span class="stock-count">${state.inventory[product.id]} ${state.inventory[product.id] === 1 ? 'unit' : 'units'}</span></li>`).join('');
      byId('history-list').innerHTML = state.history.map((item) => `<li>Day ${item.day}: ${item.sold ? 'sale' : 'no sale'} · ${item.customer} · ${item.profitChange >= 0 ? '+' : ''}${item.profitChange} coins</li>`).join('');
    }

    byId('next-day').addEventListener('click', () => {
      if (state.finished) {
        byId('daily-recap').hidden = true;
        render();
        byId('game-over').scrollIntoView({ block: 'nearest' });
      } else {
        byId('daily-recap').hidden = true;
        byId('market-form').hidden = false;
        byId('customer-card').hidden = false;
        byId('buy-stock').checked = false;
        render();
        byId('market-heading').focus?.();
      }
    });

    byId('restart').addEventListener('click', () => {
      state = createGameState();
      byId('market-form').reset();
      byId('daily-recap').hidden = true;
      byId('form-error').hidden = true;
      render();
      byId('market-heading').scrollIntoView({ block: 'nearest' });
    });

    render();
  }

  return {
    PRODUCTS,
    PRICE_BANDS,
    CUSTOMER_DECK,
    STARTING_COINS,
    STARTING_REPUTATION,
    PROFIT_TARGET,
    REPUTATION_TARGET,
    createGameState,
    currentCustomer,
    resolveMarketAction,
    mount
  };
});
