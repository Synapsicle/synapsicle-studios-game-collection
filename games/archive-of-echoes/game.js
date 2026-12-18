(() => {
  "use strict";

  const SYMBOLS = [
    { id: "sun", glyph: "✦", name: "SUN", color: "#f0c878" },
    { id: "key", glyph: "⚿", name: "KEY", color: "#b7a6ff" },
    { id: "wave", glyph: "≋", name: "WAVE", color: "#8fd8ed" },
    { id: "leaf", glyph: "❋", name: "LEAF", color: "#9de8cc" },
    { id: "eye", glyph: "◉", name: "EYE", color: "#f0a8c4" },
    { id: "moon", glyph: "☾", name: "MOON", color: "#c5c9ff" }
  ];
  const CASES = [
    {
      id: "lantern",
      title: "The Lantern Room",
      description: "A night watchman's ledger, recovered from a room that was locked from the inside. The final entry is a sequence of four marks.",
      clues: ["The Sun opens the sequence.", "The Moon appears somewhere after the Key."],
      code: ["sun", "wave", "key", "moon"]
    },
    {
      id: "tide",
      title: "The Tidal Index",
      description: "A tide chart with its dates carefully scraped away. Only the symbols remain, pressed deep into the paper.",
      clues: ["The Leaf is not at either end.", "The Key appears somewhere before the Eye."],
      code: ["moon", "leaf", "key", "eye"]
    },
    {
      id: "glass",
      title: "The Glass Orchard",
      description: "An orchard map drawn on the back of a mirror. Its maker left one last route through the branches.",
      clues: ["The Wave rests at one end of the sequence.", "The Sun appears somewhere before the Leaf."],
      code: ["eye", "sun", "leaf", "wave"]
    }
  ];
  const MAX_GUESSES = 8;
  const states = CASES.map(() => ({ guesses: [], status: "open", hints: [], draft: [null, null, null, null] }));
  let activeCase = 0;
  let activeSlot = 0;

  const $ = (id) => document.getElementById(id);
  const elements = {
    caseList: $("case-list"), railCount: $("rail-count"), caseNumber: $("case-number"), caseStatus: $("case-status"),
    caseTitle: $("case-title"), caseDescription: $("case-description"), clueList: $("clue-list"),
    slots: $("guess-slots"), palette: $("symbol-palette"), submit: $("submit-guess"), hint: $("hint-button"), reveal: $("reveal-button"),
    feedback: $("feedback-box"), feedbackText: $("feedback-text"), history: $("history-list"), historyEmpty: $("history-empty"),
    counter: $("guess-counter"), summary: $("summary-panel"), summaryCopy: $("summary-copy"), summaryResults: $("summary-results")
  };

  function currentState() { return states[activeCase]; }
  function symbol(id) { return SYMBOLS.find((entry) => entry.id === id); }
  function isFinished(state) { return state.status !== "open"; }

  function buildCaseNav() {
    elements.caseList.replaceChildren();
    CASES.forEach((record, index) => {
      const state = states[index];
      const button = document.createElement("button");
      button.className = "case-choice";
      button.type = "button";
      button.setAttribute("aria-current", index === activeCase ? "page" : "false");
      button.setAttribute("aria-label", `Case ${index + 1}: ${record.title}${state.status === "solved" ? ", solved" : state.status === "revealed" ? ", revealed" : state.status === "exhausted" ? ", guess limit reached" : ""}`);
      const indexSpan = document.createElement("span");
      indexSpan.className = "case-index";
      indexSpan.textContent = String(index + 1).padStart(2, "0");
      const titleWrap = document.createElement("span");
      const title = document.createElement("span");
      title.className = "case-choice-title";
      title.textContent = record.title;
      const sub = document.createElement("span");
      sub.className = "case-choice-state";
      sub.textContent = state.status === "open" ? "Awaiting a theory" : state.status === "solved" ? `Solved · ${state.guesses.length} ${state.guesses.length === 1 ? "try" : "tries"}` : state.status === "revealed" ? "Code revealed" : "Record closed";
      titleWrap.append(title, sub);
      const done = document.createElement("span");
      done.className = "case-choice-done";
      done.setAttribute("aria-hidden", "true");
      done.textContent = state.status === "solved" ? "✓" : state.status === "open" ? "·" : "—";
      button.append(indexSpan, titleWrap, done);
      button.addEventListener("click", () => {
        activeCase = index;
        activeSlot = firstEmptySlot(currentState().draft);
        render();
      });
      elements.caseList.append(button);
    });
    const completed = states.filter(isFinished).length;
    elements.railCount.textContent = `${String(activeCase + 1).padStart(2, "0")} / 03`;
  }

  function firstEmptySlot(draft) {
    const index = draft.findIndex((value) => value === null);
    return index < 0 ? 0 : index;
  }

  function renderCase() {
    const record = CASES[activeCase];
    const state = currentState();
    elements.caseNumber.textContent = `FILE ${String(activeCase + 1).padStart(2, "0")}`;
    elements.caseTitle.textContent = record.title;
    elements.caseDescription.textContent = record.description;
    elements.clueList.replaceChildren();
    record.clues.forEach((clue, index) => {
      const card = document.createElement("div");
      card.className = "clue-card";
      const number = document.createElement("span");
      number.className = "clue-no";
      number.textContent = String(index + 1).padStart(2, "0");
      const text = document.createElement("p");
      text.textContent = clue;
      card.append(number, text);
      elements.clueList.append(card);
    });
    const statusText = state.status === "solved" ? "DECODED" : state.status === "revealed" ? "REVEALED" : state.status === "exhausted" ? "CLOSED" : "AWAITING ENTRY";
    elements.caseStatus.textContent = statusText;
    elements.caseStatus.classList.toggle("is-complete", isFinished(state));
  }

  function renderSlots() {
    const state = currentState();
    elements.slots.replaceChildren();
    state.draft.forEach((id, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "slot";
      button.setAttribute("aria-label", `Position ${index + 1}: ${id ? symbol(id).name : "empty"}${index === activeSlot ? ", selected" : ""}. Click to select; press Backspace to clear.`);
      button.setAttribute("aria-pressed", String(index === activeSlot));
      if (id) {
        const token = symbol(id);
        const glyph = document.createElement("span");
        glyph.className = "slot-symbol";
        glyph.style.setProperty("--glyph", token.color);
        glyph.textContent = token.glyph;
        button.append(glyph);
      } else {
        const empty = document.createElement("span");
        empty.className = "slot-empty";
        empty.textContent = "·";
        button.append(empty);
      }
      const position = document.createElement("span");
      position.className = "slot-number";
      position.setAttribute("aria-hidden", "true");
      position.textContent = `0${index + 1}`;
      button.append(position);
      button.disabled = isFinished(state);
      button.addEventListener("click", () => {
        if (state.draft[index] && index === activeSlot) state.draft[index] = null;
        activeSlot = index;
        renderSlots();
        renderPalette();
      });
      elements.slots.append(button);
    });
  }

  function renderPalette() {
    const state = currentState();
    elements.palette.replaceChildren();
    SYMBOLS.forEach((token, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "symbol-button";
      button.setAttribute("aria-label", `Add ${token.name} to position ${activeSlot + 1}. Keyboard shortcut ${index + 1}.`);
      button.disabled = isFinished(state);
      button.title = `${token.name} · press ${index + 1}`;
      const glyph = document.createElement("span");
      glyph.className = "symbol-glyph";
      glyph.style.setProperty("--glyph", token.color);
      glyph.textContent = token.glyph;
      const label = document.createElement("span");
      label.className = "symbol-name";
      label.textContent = token.name;
      button.append(glyph, label);
      button.addEventListener("click", () => addSymbol(token.id));
      elements.palette.append(button);
    });
  }

  function addSymbol(id) {
    const state = currentState();
    if (isFinished(state)) return;
    state.draft[activeSlot] = id;
    const next = state.draft.findIndex((value, index) => value === null && index > activeSlot);
    if (next !== -1) activeSlot = next;
    else if (state.draft.some((value) => value === null)) activeSlot = firstEmptySlot(state.draft);
    renderSlots();
    renderPalette();
    updateButtons();
  }

  function evaluate(guess, code) {
    let exact = 0;
    const guessRemainder = [];
    const codeRemainder = [];
    guess.forEach((id, index) => {
      if (id === code[index]) exact++;
      else {
        guessRemainder.push(id);
        codeRemainder.push(code[index]);
      }
    });
    let misplaced = 0;
    guessRemainder.forEach((id) => {
      const found = codeRemainder.indexOf(id);
      if (found !== -1) {
        misplaced++;
        codeRemainder.splice(found, 1);
      }
    });
    return { exact, misplaced };
  }

  function submitGuess() {
    const state = currentState();
    if (isFinished(state)) return;
    if (state.draft.some((id) => id === null)) {
      setFeedback("Fill all four positions before transmitting your theory.", "alert");
      const first = firstEmptySlot(state.draft);
      activeSlot = first;
      renderSlots();
      return;
    }
    const guess = [...state.draft];
    const result = evaluate(guess, CASES[activeCase].code);
    state.guesses.push({ guess, ...result });
    state.draft = [null, null, null, null];
    activeSlot = 0;
    if (result.exact === 4) {
      state.status = "solved";
      setFeedback(`The sequence answers. Case decoded in ${state.guesses.length} ${state.guesses.length === 1 ? "transmission" : "transmissions"}.`, "good");
    } else if (state.guesses.length >= MAX_GUESSES) {
      state.status = "exhausted";
      setFeedback(`The signal fades after eight incorrect guesses. The code was ${codeText(CASES[activeCase].code)}, and this case is now closed. Restart this case to clear its guesses, hints, and result and try again.`, "alert");
    } else {
      setFeedback(`${result.exact} exact position${result.exact === 1 ? "" : "s"} · ${result.misplaced} misplaced. The archive returns only what it knows.`, "");
    }
    render();
  }

  function codeText(code) { return code.map((id) => symbol(id).name).join(" · "); }

  function renderHistory() {
    const state = currentState();
    elements.history.replaceChildren();
    elements.historyEmpty.hidden = state.guesses.length > 0;
    state.guesses.forEach((entry, index) => {
      const row = document.createElement("div");
      row.className = "history-row";
      const turn = document.createElement("span");
      turn.className = "history-turn";
      turn.textContent = String(index + 1).padStart(2, "0");
      const symbols = document.createElement("span");
      symbols.className = "history-symbols";
      symbols.setAttribute("aria-label", entry.guess.map((id) => symbol(id).name).join(", "));
      entry.guess.forEach((id) => {
        const token = symbol(id);
        const chip = document.createElement("span");
        chip.className = "history-chip";
        chip.style.setProperty("--glyph", token.color);
        chip.textContent = token.glyph;
        chip.setAttribute("aria-hidden", "true");
        symbols.append(chip);
      });
      const result = document.createElement("span");
      result.className = "history-result";
      result.innerHTML = `<strong>${entry.exact}</strong> exact · ${entry.misplaced} misplaced`;
      row.append(turn, symbols, result);
      elements.history.append(row);
    });
    elements.counter.textContent = `${state.guesses.length} / ${MAX_GUESSES}`;
  }

  function setFeedback(message, kind) {
    elements.feedbackText.textContent = message;
    elements.feedback.classList.remove("is-good", "is-hint", "is-alert");
    if (kind) elements.feedback.classList.add(`is-${kind}`);
  }

  function requestHint() {
    const state = currentState();
    if (isFinished(state)) return;
    const code = CASES[activeCase].code;
    if (state.hints.length === code.length) {
      setFeedback("All four positions have already been revealed; no new hint is available.", "hint");
      return;
    }
    const candidates = code.map((id, index) => ({ id, index })).filter(({ id, index }) => !state.hints.includes(index) && state.draft[index] !== id);
    if (!candidates.length) {
      setFeedback("Your current transmission already matches every confirmed position.", "hint");
      return;
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    state.hints.push(chosen.index);
    setFeedback(`A whisper from the stacks: ${symbol(chosen.id).name} belongs in position ${chosen.index + 1}. This reveals one correct symbol and position without using a guess.`, "hint");
    updateButtons();
  }

  function revealCode() {
    const state = currentState();
    if (isFinished(state)) return;
    state.status = "revealed";
    state.revealedCode = true;
    setFeedback(`The sealed sequence was ${codeText(CASES[activeCase].code)}. This record is marked revealed.`, "hint");
    render();
  }

  function updateButtons() {
    const state = currentState();
    elements.submit.disabled = isFinished(state);
    elements.hint.disabled = isFinished(state);
    elements.reveal.disabled = isFinished(state);
    elements.submit.setAttribute("aria-disabled", String(isFinished(state)));
  }

  function renderSummary() {
    const finished = states.every(isFinished);
    elements.summary.hidden = !finished;
    if (!finished) return;
    const solved = states.filter((state) => state.status === "solved").length;
    const revealed = states.filter((state) => state.status === "revealed").length;
    elements.summaryCopy.textContent = `${solved} of 3 records decoded${revealed ? `, ${revealed} revealed` : ""}. Your notes are now part of the archive.`;
    elements.summaryResults.replaceChildren();
    CASES.forEach((record, index) => {
      const state = states[index];
      const card = document.createElement("div");
      card.className = "summary-card";
      const title = document.createElement("strong");
      title.textContent = record.title;
      const detail = document.createElement("span");
      detail.textContent = state.status === "solved" ? `Decoded in ${state.guesses.length} ${state.guesses.length === 1 ? "guess" : "guesses"}` : state.status === "revealed" ? "Solution revealed" : "Guess limit reached";
      const status = document.createElement("em");
      status.textContent = state.status === "solved" ? "DECODED" : state.status === "revealed" ? "REVEALED" : "UNRESOLVED";
      if (state.status !== "solved") status.classList.add("is-revealed");
      card.append(title, detail, status);
      elements.summaryResults.append(card);
    });
  }

  function render() {
    buildCaseNav();
    renderCase();
    renderSlots();
    renderPalette();
    renderHistory();
    renderSummary();
    updateButtons();
  }

  function restartCurrent() {
    states[activeCase] = { guesses: [], status: "open", hints: [], draft: [null, null, null, null] };
    activeSlot = 0;
    setFeedback("This case's guesses, hints, and result are cleared. A clean page. Select a slot and build your first transmission.", "");
    render();
  }

  function restartAll() {
    for (let index = 0; index < states.length; index++) {
      states[index] = { guesses: [], status: "open", hints: [], draft: [null, null, null, null] };
    }
    activeCase = 0;
    activeSlot = 0;
    setFeedback("All three cases' guesses, hints, and results are reset. Select a slot and build your first transmission.", "");
    render();
    $("main").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  elements.submit.addEventListener("click", submitGuess);
  elements.hint.addEventListener("click", requestHint);
  elements.reveal.addEventListener("click", revealCode);
  $("restart-current").addEventListener("click", restartCurrent);
  $("restart-all").addEventListener("click", restartAll);
  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const tag = event.target && event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (event.key === "Enter") {
      if (tag === "BUTTON" || tag === "A") return;
      if (!isFinished(currentState())) {
        event.preventDefault();
        submitGuess();
      }
      return;
    }
    if (event.key === "Backspace" || event.key === "Delete") {
      if (!isFinished(currentState())) {
        event.preventDefault();
        currentState().draft[activeSlot] = null;
        renderSlots();
        renderPalette();
        updateButtons();
      }
      return;
    }
    if (/^[1-6]$/.test(event.key) && !isFinished(currentState())) {
      event.preventDefault();
      addSymbol(SYMBOLS[Number(event.key) - 1].id);
    }
  });

  setFeedback("Select a slot and build your first transmission.", "");
  render();
})();
