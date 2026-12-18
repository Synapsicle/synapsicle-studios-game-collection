"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class FakeClassList {
  constructor() { this.values = new Set(); }
  add(...names) { names.forEach((name) => this.values.add(name)); }
  remove(...names) { names.forEach((name) => this.values.delete(name)); }
  toggle(name, force) {
    const shouldAdd = force === undefined ? !this.values.has(name) : Boolean(force);
    if (shouldAdd) this.values.add(name);
    else this.values.delete(name);
    return shouldAdd;
  }
  contains(name) { return this.values.has(name); }
}

class FakeElement {
  constructor(tagName = "div") {
    this.tagName = tagName.toUpperCase();
    this.children = [];
    this.attributes = {};
    this.listeners = {};
    this.classList = new FakeClassList();
    this.style = { setProperty() {} };
    this.disabled = false;
    this.hidden = false;
    this.textContent = "";
    this.innerHTML = "";
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = [...children]; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  addEventListener(name, handler) {
    (this.listeners[name] ||= []).push(handler);
  }
  click() {
    if (this.disabled) return;
    for (const handler of this.listeners.click || []) handler({ target: this });
  }
  scrollIntoView() {}
}

const elements = new Map();
const document = {
  getElementById(id) {
    if (!elements.has(id)) elements.set(id, new FakeElement());
    return elements.get(id);
  },
  createElement(tagName) { return new FakeElement(tagName); },
  addEventListener() {}
};

const gamePath = path.join(__dirname, "game.js");
vm.runInNewContext(fs.readFileSync(gamePath, "utf8"), { document, Math });

const hintButton = document.getElementById("hint-button");
const feedback = document.getElementById("feedback-text");
const expected = "All four positions have already been revealed; no new hint is available.";

// Reveal all four unique positions, then request another hint with an empty draft.
for (let i = 0; i < 4; i++) hintButton.click();
hintButton.click();
assert.equal(feedback.textContent, expected, "empty draft should receive all-hints-used feedback");

// Put a known-wrong symbol in position one, then check feedback is still about
// the already-revealed hints rather than claiming the draft matches them.
document.getElementById("symbol-palette").children[1].click();
hintButton.click();
assert.equal(feedback.textContent, expected, "mismatched draft should receive all-hints-used feedback");
assert.equal(document.getElementById("guess-counter").textContent, "0 / 8", "hint requests must not consume guesses");

console.log("PASS: repeated hint requests after all four hints are revealed report accurate feedback for empty and mismatched drafts.");
