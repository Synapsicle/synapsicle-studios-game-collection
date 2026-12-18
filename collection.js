(() => {
  'use strict';

  const input = document.querySelector('#game-search');
  const clearButton = document.querySelector('#clear-search');
  const status = document.querySelector('#search-status');
  const emptyState = document.querySelector('#no-games');
  const count = document.querySelector('.count');
  const cards = [...document.querySelectorAll('[data-game-card], .game-card')];
  const total = cards.length;

  function updateSearch() {
    const query = input.value.trim().toLocaleLowerCase();
    let visible = 0;

    cards.forEach((card) => {
      const matches = !query || card.textContent.toLocaleLowerCase().includes(query);
      card.hidden = !matches;
      if (matches) visible += 1;
    });

    clearButton.hidden = query.length === 0;
    emptyState.hidden = visible > 0;
    count.textContent = `${visible} ${visible === 1 ? 'GAME' : 'GAMES'}`;
    status.textContent = query
      ? `${visible} ${visible === 1 ? 'game' : 'games'} found for “${input.value.trim()}”.`
      : `Showing all ${total} games.`;
  }

  input.addEventListener('input', updateSearch);
  clearButton.addEventListener('click', () => {
    input.value = '';
    updateSearch();
    input.focus();
  });

  updateSearch();
})();
