(() => {
  'use strict';

  const maps = [
    {
      title: 'The Driftwing', region: 'NORTHERN SKY', goal: 'A wing caught<br>in a night breeze.', description: 'A bright little traveler crossing the northern dark.',
      stars: [
        { name: 'Aster', x: 105, y: 130 }, { name: 'Boreal', x: 213, y: 88 }, { name: 'Cinder', x: 325, y: 158 },
        { name: 'Dew', x: 447, y: 93 }, { name: 'Echo', x: 575, y: 150 }, { name: 'Fable', x: 525, y: 284 },
        { name: 'Glimmer', x: 375, y: 337 }, { name: 'Hush', x: 220, y: 287 }
      ], order: ['Aster', 'Boreal', 'Cinder', 'Dew', 'Echo', 'Fable', 'Glimmer', 'Hush']
    },
    {
      title: 'The Tideglass', region: 'WESTERN REACH', goal: 'A tide held still<br>inside a glass.', description: 'A looping current, anchored by one faraway star.',
      stars: [
        { name: 'Nix', x: 110, y: 200 }, { name: 'Oriole', x: 196, y: 113 }, { name: 'Peregrine', x: 320, y: 86 },
        { name: 'Quasar', x: 445, y: 161 }, { name: 'Rill', x: 590, y: 116 }, { name: 'Solace', x: 552, y: 292 },
        { name: 'Tern', x: 405, y: 328 }, { name: 'Umbra', x: 255, y: 286 }, { name: 'Vesper', x: 124, y: 342 }
      ], order: ['Nix', 'Oriole', 'Peregrine', 'Quasar', 'Rill', 'Solace', 'Tern', 'Umbra', 'Vesper']
    },
    {
      title: 'The Far Lantern', region: 'OUTER QUIET', goal: 'A lantern left<br>for the lost.', description: 'A beacon with a halo of drifting sparks.',
      stars: [
        { name: 'Beacon', x: 95, y: 245 }, { name: 'Crown', x: 185, y: 110 }, { name: 'Dusk', x: 310, y: 190 },
        { name: 'Ember', x: 400, y: 82 }, { name: 'Frost', x: 520, y: 124 }, { name: 'Gale', x: 657, y: 222 },
        { name: 'Halo', x: 535, y: 326 }, { name: 'Iris', x: 385, y: 292 }, { name: 'Juniper', x: 223, y: 341 }
      ], order: ['Beacon', 'Crown', 'Dusk', 'Ember', 'Frost', 'Gale', 'Halo', 'Iris', 'Juniper']
    }
  ];

  const $ = (selector) => document.querySelector(selector);
  const svgNS = 'http://www.w3.org/2000/svg';
  const dom = {
    svg: $('#star-map'), target: $('#target-lines'), lines: $('#drawn-lines'), stars: $('#star-points'),
    title: $('#map-title'), kicker: $('#map-kicker'), goalTitle: $('#goal-title'), goalCopy: $('#goal-copy'),
    count: $('#progress-count'), routeProgress: $('#route-progress'), route: $('#route-list'),
    nextStar: $('#next-star'), hint: $('#board-hint'), feedback: $('#feedback'), undo: $('#undo-button'),
    reset: $('#reset-button'), next: $('#next-button'), board: $('#sky-board'), tabs: [...document.querySelectorAll('.map-tab')]
  };

  let mapIndex = 0;
  let path = [];
  let completed = new Set();
  let finished = false;
  let errorTimer;

  function svgElement(name, attrs = {}) {
    const el = document.createElementNS(svgNS, name);
    Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
    return el;
  }

  function currentMap() { return maps[mapIndex]; }
  function starFor(name) { return currentMap().stars.find((star) => star.name === name); }

  function updateStarHitTargets() {
    const rect = dom.svg.getBoundingClientRect();
    const viewBox = dom.svg.viewBox.baseVal;
    if (!rect.width || !rect.height || !viewBox.width || !viewBox.height) return;
    const scale = Math.min(rect.width / viewBox.width, rect.height / viewBox.height);
    const hitRadius = 22 / scale;
    const labelSize = Math.max(11, 12 / scale);
    const labelOffsetX = 12 / scale;
    const labelOffsetY = 10 / scale;
    dom.stars.querySelectorAll('.star-hit-area').forEach((hit) => hit.setAttribute('r', String(hitRadius)));
    dom.stars.querySelectorAll('.star-label').forEach((label) => {
      const node = label.parentElement;
      const star = starFor(node.dataset.star);
      label.style.fontSize = `${labelSize}px`;
      label.setAttribute('x', String(star.x + labelOffsetX));
      label.setAttribute('y', String(star.y - labelOffsetY));
    });
  }

  function renderMap() {
    const map = currentMap();
    path = [];
    finished = false;
    dom.title.textContent = map.title;
    dom.kicker.textContent = `CHART 0${mapIndex + 1} / ${map.region}`;
    dom.goalTitle.innerHTML = map.goal;
    dom.goalCopy.textContent = map.description + ' Connect every named star in order to reveal the figure.';
    dom.svg.setAttribute('aria-label', `${map.title}: choose the named stars in order`);
    dom.target.replaceChildren();
    dom.lines.replaceChildren();
    dom.stars.replaceChildren();

    const guidePoints = map.order.map((name) => {
      const star = starFor(name);
      return `${star.x},${star.y}`;
    }).join(' ');
    dom.target.append(svgElement('polyline', { points: guidePoints }));

    map.stars.forEach((star) => {
      const group = svgElement('g', {
        class: 'star-node', tabindex: '0', role: 'button', 'data-star': star.name,
        'aria-label': `${star.name}, star ${map.order.indexOf(star.name) + 1} of ${map.order.length}`
      });
      group.append(svgElement('circle', { class: 'star-hit-area', cx: star.x, cy: star.y, r: 22, 'aria-hidden': 'true' }));
      group.append(svgElement('circle', { class: 'star-halo', cx: star.x, cy: star.y, r: 12 }));
      group.append(svgElement('circle', { class: 'star-core', cx: star.x, cy: star.y, r: 4.5 }));
      group.append(svgElement('circle', { class: 'star-glint', cx: star.x - 1.2, cy: star.y - 1.5, r: 1.1 }));
      const label = svgElement('text', { class: 'star-label', x: star.x + 10, y: star.y - 9 });
      label.textContent = star.name;
      group.append(label);
      dom.stars.append(group);
    });
    updateStarHitTargets();
    dom.tabs.forEach((tab, index) => {
      tab.classList.toggle('is-active', index === mapIndex);
      tab.classList.toggle('is-complete', completed.has(index));
      if (index === mapIndex) tab.setAttribute('aria-current', 'step');
      else tab.removeAttribute('aria-current');
    });
    dom.feedback.classList.remove('is-error', 'is-success');
    dom.feedback.innerHTML = `Select <strong>${map.order[0]}</strong> on the chart to begin.`;
    dom.hint.hidden = false;
    dom.next.hidden = true;
    dom.board.classList.remove('celebrate');
    updateProgress();
    updateNextStar();
  }

  function updateProgress() {
    const count = path.length;
    const total = currentMap().order.length;
    dom.count.textContent = `${count} / ${total}`;
    dom.routeProgress.textContent = `${count} OF ${total}`;
    dom.route.replaceChildren();
    currentMap().order.forEach((name, index) => {
      const li = document.createElement('li');
      if (index < count) li.classList.add('is-done');
      if (index === count && !finished) li.classList.add('is-current');
      const number = document.createElement('span');
      number.className = 'route-number';
      number.textContent = String(index + 1).padStart(2, '0');
      const label = document.createElement('span');
      label.textContent = name;
      li.append(number, label);
      dom.route.append(li);
    });
    dom.stars.querySelectorAll('.star-node').forEach((node) => {
      const name = node.dataset.star;
      node.classList.toggle('is-connected', path.includes(name));
      node.classList.toggle('is-next', !finished && currentMap().order[count] === name);
      node.setAttribute('aria-pressed', path.includes(name) ? 'true' : 'false');
    });
    const coords = path.map((name) => {
      const star = starFor(name);
      return `${star.x},${star.y}`;
    }).join(' ');
    dom.lines.replaceChildren();
    if (path.length > 1) dom.lines.append(svgElement('polyline', { points: coords }));
    updateNextStar();
    dom.undo.disabled = count === 0 || finished;
    dom.undo.style.opacity = dom.undo.disabled ? '.48' : '1';
  }

  function updateNextStar() {
    const name = currentMap().order[path.length];
    if (name) {
      dom.nextStar.textContent = name;
      dom.hint.hidden = false;
    } else {
      dom.hint.hidden = true;
    }
  }

  function sayWrong(name, expected) {
    dom.feedback.classList.add('is-error');
    dom.feedback.innerHTML = `Not quite — look for <strong>${expected}</strong> next.`;
    const node = dom.stars.querySelector(`[data-star="${CSS.escape(name)}"]`);
    if (node) {
      node.classList.add('is-wrong');
      window.setTimeout(() => node.classList.remove('is-wrong'), 480);
    }
    dom.board.classList.remove('shake');
    void dom.board.offsetWidth;
    dom.board.classList.add('shake');
    window.clearTimeout(errorTimer);
    errorTimer = window.setTimeout(() => dom.feedback.classList.remove('is-error'), 1300);
  }

  function chooseStar(name) {
    if (finished) return;
    const map = currentMap();
    if (path.includes(name)) {
      if (path[path.length - 1] === name) sayWrong(name, map.order[path.length]);
      return;
    }
    const expected = map.order[path.length];
    if (name !== expected) {
      sayWrong(name, expected);
      return;
    }
    path.push(name);
    dom.feedback.classList.remove('is-error');
    if (path.length === map.order.length) {
      finished = true;
      completed.add(mapIndex);
      dom.tabs[mapIndex].classList.add('is-complete');
      dom.feedback.classList.add('is-success');
      if (mapIndex === maps.length - 1 && completed.size === maps.length) {
        dom.feedback.textContent = 'All three charts are yours. The quiet sky looks different now.';
        dom.next.textContent = 'Play again';
      } else {
        dom.feedback.textContent = 'Beautifully found. Constellation complete.';
        dom.next.innerHTML = 'Next chart <span aria-hidden="true">→</span>';
      }
      dom.next.hidden = false;
      dom.board.classList.add('celebrate');
    } else {
      const next = map.order[path.length];
      dom.feedback.innerHTML = `Good. Now connect <strong>${next}</strong>.`;
    }
    updateProgress();
  }

  dom.stars.addEventListener('click', (event) => {
    const node = event.target.closest('.star-node');
    if (!node) return;
    // On very narrow screens two 44px hit circles can overlap. Resolve a
    // pointer in that overlap to the nearest star, rather than the last SVG
    // element painted. Keyboard and assistive-technology clicks keep their
    // explicitly focused target.
    if (event.detail > 0) {
      const matrix = dom.svg.getScreenCTM();
      if (matrix) {
        let nearest = null;
        let nearestDistance = Infinity;
        for (const star of currentMap().stars) {
          const point = new DOMPoint(star.x, star.y).matrixTransform(matrix);
          const distance = Math.hypot(event.clientX - point.x, event.clientY - point.y);
          if (distance < nearestDistance) { nearest = star; nearestDistance = distance; }
        }
        if (nearest && nearestDistance <= 22) return chooseStar(nearest.name);
      }
    }
    chooseStar(node.dataset.star);
  });
  dom.stars.addEventListener('keydown', (event) => {
    const node = event.target.closest('.star-node');
    if (!node || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    chooseStar(node.dataset.star);
  });
  dom.tabs.forEach((tab) => tab.addEventListener('click', () => {
    mapIndex = Number(tab.dataset.map);
    renderMap();
  }));
  dom.undo.addEventListener('click', () => {
    if (!path.length || finished) return;
    path.pop();
    dom.feedback.classList.remove('is-error');
    const expected = currentMap().order[path.length];
    dom.feedback.innerHTML = `Back one step. Connect <strong>${expected}</strong> next.`;
    updateProgress();
  });
  dom.reset.addEventListener('click', () => renderMap());
  dom.next.addEventListener('click', () => {
    if (completed.size === maps.length) {
      completed.clear();
      mapIndex = 0;
    } else {
      mapIndex = (mapIndex + 1) % maps.length;
    }
    renderMap();
    dom.svg.focus();
  });
  window.addEventListener('resize', updateStarHitTargets);
  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key.toLowerCase() === 'u' && !event.repeat) {
      event.preventDefault();
      dom.undo.click();
    }
    if (event.key.toLowerCase() === 'r' && !event.repeat) {
      event.preventDefault();
      renderMap();
    }
  });

  renderMap();
})();
