'use strict';
const assert = require('node:assert/strict');
const { BOARDS, keyOf, createState, legalMoves, applyMove, undo, restart, nextBoard } = require('./game.js');

// All three named layouts have valid cells, a unique center vacancy, and an initial legal move.
assert.equal(BOARDS.length, 3);
assert.deepEqual(BOARDS.map((board) => board.cells.length), [33, 21, 47]);
for (const [index, board] of BOARDS.entries()) {
  const state = createState(index);
  assert.equal(state.holes.size, board.cells.length - 1);
  assert.equal(state.holes.has(board.center), false);
  assert.ok(legalMoves(state).length > 0, `${board.name} should start with a legal jump`);
}

// A real legal jump into the empty center removes source and jumped pegs.
let state = createState(0);
const opening = applyMove(state, keyOf(3, 1), keyOf(3, 3));
assert.equal(opening.ok, true);
assert.equal(state.holes.size, 31);
assert.equal(state.holes.has(keyOf(3, 1)), false);
assert.equal(state.holes.has(keyOf(3, 2)), false);
assert.equal(state.holes.has(keyOf(3, 3)), true);
assert.equal(state.moves, 1);

// A diagonal / otherwise invalid jump changes no game state.
const beforeInvalid = [...state.holes].sort();
const invalid = applyMove(state, keyOf(2, 2), keyOf(3, 3));
assert.equal(invalid.ok, false);
assert.deepEqual([...state.holes].sort(), beforeInvalid);
assert.equal(state.moves, 1);

// Undo restores the exact previous position and move count.
assert.equal(undo(state), true);
assert.equal(state.holes.size, 32);
assert.equal(state.holes.has(keyOf(3, 3)), false);
assert.equal(state.moves, 0);
assert.equal(undo(state), false);

// A prepared endgame exercises the actual move/completion rule and progression.
state = createState(0);
state.holes = new Set([keyOf(3, 1), keyOf(3, 2)]);
const lastJump = applyMove(state, keyOf(3, 1), keyOf(3, 3));
assert.equal(lastJump.ok, true);
assert.equal(state.phase, 'won');
assert.equal(state.holes.size, 1);
assert.equal(state.holes.has(BOARDS[0].center), true);
assert.match(state.message, /perfect finish/i);
assert.equal(nextBoard(state), true);
assert.equal(state.boardIndex, 1);
assert.equal(state.holes.size, BOARDS[1].cells.length - 1);
assert.equal(state.phase, 'playing');
assert.equal(nextBoard(state), false, 'progression requires a completed board');

// Restart restores the current layout after a move and clears history.
const moved = legalMoves(state)[0];
assert.equal(applyMove(state, moved.from, moved.to).ok, true);
assert.ok(state.history.length > 0);
restart(state);
assert.equal(state.boardIndex, 1);
assert.equal(state.holes.size, BOARDS[1].cells.length - 1);
assert.equal(state.holes.has(BOARDS[1].center), false);
assert.equal(state.moves, 0);
assert.equal(state.history.length, 0);
assert.equal(state.phase, 'playing');

console.log('Stonewake tests passed: 3 layouts, legal/invalid jumps, undo, completion, progression, restart.');
