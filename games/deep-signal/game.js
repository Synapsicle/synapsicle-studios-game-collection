(() => {
  'use strict';

  const stages = [
    { name: 'Shallow Shelf', depth: 180, length: 2 },
    { name: 'Kelp Forest', depth: 640, length: 3 },
    { name: 'Twilight Zone', depth: 1200, length: 4 },
    { name: 'Blackwater Rise', depth: 2400, length: 5 },
    { name: 'Abyssal Plain', depth: 4100, length: 6 },
    { name: 'The Hadal Gate', depth: 8200, length: 7 }
  ];
  const signals = [
    { name: 'Orbit', glyph: '◎' }, { name: 'Fang', glyph: '△' },
    { name: 'Current', glyph: '≋' }, { name: 'Starfall', glyph: '✳' },
    { name: 'Trench', glyph: '⬡' }, { name: 'Pulse', glyph: '⌁' },
    { name: 'Beacon', glyph: '✦' }
  ];
  const $ = (selector) => document.querySelector(selector);
  const buttons = [...document.querySelectorAll('.signal-button')];
  const startButton = $('#start-button');
  const restartButton = $('#restart-button');
  const replayButton = $('#replay-button');
  const hintButton = $('#hint-button');
  const stageRows = [...document.querySelectorAll('.stage-item')];
  const sonar = $('#sonar-window');
  const statusLine = $('.status-line');
  const progressTrack = $('.progress-track');

  let stageIndex = 0;
  let sequence = [];
  let inputIndex = 0;
  let score = 0;
  let state = 'ready';
  let hintUsed = false;
  let runToken = 0;
  let errorFlashToken = 0;

  const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

  function announce(message) {
    $('#announcer').textContent = '';
    window.setTimeout(() => { $('#announcer').textContent = message; }, 20);
  }

  function setStatus(message, kind = '') {
    $('#status-message').textContent = message;
    statusLine.classList.toggle('is-good', kind === 'good');
    statusLine.classList.toggle('is-error', kind === 'error');
  }

  function setScore(value) {
    score = Math.max(0, value);
    $('#score').textContent = String(score).padStart(3, '0');
  }

  function updateProgress() {
    const max = stages[stageIndex]?.length ?? stages[stages.length - 1].length;
    $('#input-progress').innerHTML = `${inputIndex} <i>/ ${max}</i>`;
    $('#progress-fill').style.width = `${Math.min(100, (inputIndex / max) * 100)}%`;
    progressTrack.setAttribute('aria-valuemax', String(max));
    progressTrack.setAttribute('aria-valuenow', String(inputIndex));
  }

  function updateStageList() {
    stageRows.forEach((row, index) => {
      row.classList.toggle('current', index === stageIndex && state !== 'complete');
      row.classList.toggle('done', index < stageIndex || state === 'complete');
    });
  }

  function updateButtons() {
    const canInput = state === 'input';
    buttons.forEach((button) => { button.disabled = !canInput; });
    replayButton.disabled = !canInput;
    hintButton.disabled = !canInput || hintUsed;
    startButton.hidden = state === 'input' || state === 'playing' || state === 'transition' || state === 'complete';
    startButton.disabled = state !== 'ready';
    startButton.querySelector('span:first-child').textContent = stageIndex === 0 ? 'Begin dive' : 'Enter next depth';
  }

  function setState(nextState) {
    state = nextState;
    updateButtons();
    updateStageList();
  }

  function makeSequence(length) {
    const pool = signals.map((_, index) => index);
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, length);
  }

  function prepareStage() {
    const stage = stages[stageIndex];
    sequence = makeSequence(stage.length);
    inputIndex = 0;
    hintUsed = false;
    $('#depth-number').textContent = stage.depth.toLocaleString('en-US');
    $('#echo-readout').textContent = `DEPTH ${String(stageIndex + 1).padStart(2, '0')} · ${stage.name.toUpperCase()}`;
    $('#echo-label').textContent = 'STANDBY';
    updateProgress();
    setStatus(`${stage.name}: listen for ${stage.length} distinct signals.`);
    setState(stageIndex === 0 && state === 'ready' ? 'ready' : 'ready');
  }

  function showSignal(signalIndex, duration = 460) {
    const signal = signals[signalIndex];
    const button = buttons[signalIndex];
    $('#echo-label').textContent = signal.name.toUpperCase();
    $('#echo-readout').textContent = `INCOMING ECHO · ${signal.glyph}`;
    sonar.classList.remove('playing');
    void sonar.offsetWidth;
    sonar.classList.add('playing');
    button.classList.add('lit');
    window.setTimeout(() => button.classList.remove('lit'), duration);
    return wait(duration);
  }

  async function playSequence(mode = 'initial') {
    if (!sequence.length || state === 'complete') return;
    const token = ++runToken;
    setState('playing');
    $('#echo-label').textContent = 'RECEIVING';
    setStatus(mode === 'replay' ? 'Replaying the full transmission.' : 'Incoming transmission. Listen closely.');
    announce('Incoming signal sequence. Listen carefully.');
    await wait(500);
    for (const signalIndex of sequence) {
      if (token !== runToken) return;
      await showSignal(signalIndex, 460);
      await wait(240);
    }
    if (token !== runToken) return;
    inputIndex = 0;
    updateProgress();
    $('#echo-label').textContent = 'YOUR TURN';
    $('#echo-readout').textContent = 'TRANSMIT THE PATTERN';
    setStatus('Your turn. Repeat the signal pattern in order.', 'good');
    announce('Your turn. Repeat the pattern in order.');
    setState('input');
  }

  function startCurrentStage() {
    if (state !== 'ready') return;
    if (!sequence.length) prepareStage();
    $('#depth-number').textContent = stages[stageIndex].depth.toLocaleString('en-US');
    void playSequence('initial');
  }

  async function completeStage() {
    const finishedStage = stageIndex;
    setState('transition');
    ++runToken;
    const points = 100 + stages[finishedStage].length * 10;
    setScore(score + points);
    $('#echo-label').textContent = 'ECHO LOCKED';
    $('#echo-readout').textContent = `+${points} POINTS · PATTERN VERIFIED`;
    setStatus(`${stages[finishedStage].name} cleared. +${points} points.`, 'good');
    announce(`Depth ${finishedStage + 1} cleared. ${points} points earned.`);
    stageIndex += 1;
    updateStageList();
    if (stageIndex >= stages.length) {
      await wait(1150);
      if (state !== 'transition') return;
      setState('complete');
      $('#depth-number').textContent = '—';
      $('#echo-label').textContent = 'DIVE COMPLETE';
      $('#echo-readout').textContent = 'ALL SIX DEPTHS TRANSMITTED';
      setStatus(`Full-depth transmission complete. Final score: ${score} points.`, 'good');
      startButton.hidden = false;
      startButton.disabled = true;
      startButton.querySelector('span:first-child').textContent = 'Dive complete';
      announce(`Dive complete. Final score ${score} points.`);
      return;
    }
    await wait(1150);
    if (state !== 'transition') return;
    prepareStage();
    $('#echo-label').textContent = 'DEPTH CLEARED';
    setStatus(`${stages[stageIndex].name} is ready. Enter next depth to continue.`);
    startButton.focus();
  }

  function transmit(signalIndex) {
    if (state !== 'input') return;
    if (sequence[inputIndex] === signalIndex) {
      void showSignal(signalIndex, 230);
      inputIndex += 1;
      updateProgress();
      if (inputIndex === sequence.length) {
        void completeStage();
      } else {
        setStatus(`Correct echo. ${sequence.length - inputIndex} signal${sequence.length - inputIndex === 1 ? '' : 's'} remaining.`, 'good');
      }
      return;
    }
    setScore(score - 5);
    inputIndex = 0;
    updateProgress();
    const token = ++errorFlashToken;
    sonar.classList.add('error');
    window.setTimeout(() => { if (token === errorFlashToken) sonar.classList.remove('error'); }, 520);
    $('#echo-label').textContent = 'SIGNAL LOST';
    $('#echo-readout').textContent = '−5 POINTS · PATTERN RESET';
    setStatus('Mismatch. −5 points. Start the pattern again.', 'error');
    announce('Signal mismatch. Five points deducted. Start the pattern again.');
  }

  function useHint() {
    if (state !== 'input' || hintUsed) return;
    hintUsed = true;
    setScore(score - 10);
    const target = buttons[sequence[inputIndex]];
    target.classList.add('hint-mark');
    window.setTimeout(() => target.classList.remove('hint-mark'), 1250);
    setStatus(`Hint: the next signal is ${signals[sequence[inputIndex]].name}. −10 points.`, 'good');
    announce(`Hint: the next signal is ${signals[sequence[inputIndex]].name}. Ten points deducted.`);
    updateButtons();
  }

  function restart() {
    ++runToken;
    ++errorFlashToken;
    stageIndex = 0;
    sequence = [];
    inputIndex = 0;
    hintUsed = false;
    setScore(0);
    sonar.classList.remove('error', 'playing');
    buttons.forEach((button) => button.classList.remove('lit', 'hint-mark'));
    $('#depth-number').textContent = '—';
    $('#echo-label').textContent = 'STANDBY';
    $('#echo-readout').textContent = 'AWAITING OPERATOR';
    prepareStage();
    setState('ready');
    $('#echo-label').textContent = 'STANDBY';
    $('#echo-readout').textContent = 'AWAITING OPERATOR';
    setStatus('Press begin dive when ready.');
    startButton.focus();
  }

  buttons.forEach((button) => button.addEventListener('click', () => transmit(Number(button.dataset.signal))));
  startButton.addEventListener('click', () => {
    if (state === 'ready') startCurrentStage();
  });
  restartButton.addEventListener('click', restart);
  replayButton.addEventListener('click', () => { if (state === 'input') void playSequence('replay'); });
  hintButton.addEventListener('click', useHint);

  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (/^[1-7]$/.test(event.key) && state === 'input' && !event.repeat) {
      event.preventDefault();
      transmit(Number(event.key) - 1);
    } else if ((event.key === 'h' || event.key === 'H') && state === 'input') {
      event.preventDefault();
      useHint();
    } else if ((event.key === 'r' || event.key === 'R') && state === 'input') {
      event.preventDefault();
      void playSequence('replay');
    } else if (event.key === 'Enter' && state === 'ready' && document.activeElement !== startButton) {
      startCurrentStage();
    }
  });

  prepareStage();
  $('#depth-number').textContent = '—';
  $('#echo-label').textContent = 'STANDBY';
  $('#echo-readout').textContent = 'AWAITING OPERATOR';
  setStatus('Press begin dive when ready.');
})();
