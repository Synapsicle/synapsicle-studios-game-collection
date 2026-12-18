'use strict';
const assert = require('node:assert/strict');
const { GameEngine, FORMATIONS, MAX_MISSES, PADDLE_Y, makeTargets } = require('./game.js');

function setOrb(engine, x, y, vx, vy) {
  engine.phase = 'playing';
  engine.orb = { x, y, vx, vy };
}

// Authored boards are distinct and populated, including reinforced two-hit bubbles.
assert.equal(FORMATIONS.length, 3);
assert.ok(FORMATIONS.every((formation) => formation.rows.length >= 5));

// Orb-to-target collision awards score and removes a single-hit bubble.
{
  const game = new GameEngine();
  const target = game.targets.find((item) => item.alive && item.maxHp === 1);
  const initial = game.remainingTargets;
  setOrb(game, target.x, target.y + 20, 0, -60);
  game.step(0.05);
  assert.equal(game.score, 10, 'single-hit bubble awards 10 points');
  assert.equal(target.alive, false, 'single-hit bubble is removed');
  assert.equal(game.remainingTargets, initial - 1);
}

// Reinforced targets take two hits, award points each time, and bounce the orb.
{
  const game = new GameEngine();
  const target = game.targets.find((item) => item.alive && item.maxHp === 2);
  assert.ok(target, 'first formation has a reinforced target');
  setOrb(game, target.x, target.y + 20, 0, -60);
  game.step(0.05);
  assert.equal(game.score, 20);
  assert.equal(target.hp, 1);
  assert.equal(target.alive, true);
  assert.ok(game.orb.vy > 0, 'orb reverses direction after collision');
  game.orb.x = target.x; game.orb.y = target.y + 20; game.orb.vx = 0; game.orb.vy = -60;
  game.step(0.05);
  assert.equal(game.score, 40);
  assert.equal(target.alive, false);
}

// Final-target collisions advance to the next formation and win the final one.
{
  const game = new GameEngine();
  let target = game.targets[0];
  game.targets.forEach((item) => { item.alive = item === target; });
  setOrb(game, target.x, target.y + 20, 0, -60);
  game.step(0.05);
  assert.equal(game.level, 2);
  assert.equal(game.phase, 'ready');
  assert.ok(game.remainingTargets > 0);
  game.levelIndex = 2;
  game.targets = makeTargets(2);
  target = game.targets.find((item) => item.maxHp === 1);
  game.targets.forEach((item) => { item.alive = item === target; });
  setOrb(game, target.x, target.y + 20, 0, -60);
  game.step(0.05);
  assert.equal(game.level, 3);
  assert.equal(game.phase, 'won');
  assert.match(game.message, /all three skies are clear/i);
}

// Falling below the field spends a miss and reattaches the orb; the third miss loses.
{
  const game = new GameEngine();
  setOrb(game, 100, 527, 0, 220);
  game.step(0.05);
  assert.equal(game.misses, 1);
  assert.equal(game.phase, 'ready');
  assert.equal(game.orb.x, game.paddleX);
  assert.match(game.message, /relaunch/i);
  game.misses = MAX_MISSES - 1;
  setOrb(game, 100, 527, 0, 220);
  game.step(0.05);
  assert.equal(game.misses, MAX_MISSES);
  assert.equal(game.phase, 'lost');
  assert.equal(game.launch(), false, 'terminal game cannot launch without restart');
}

// Pause freezes movement and simulation; resume and restart restore their expected states.
{
  const game = new GameEngine();
  assert.equal(game.launch(), true);
  game.orb.x = 300; game.orb.y = 250; game.orb.vx = 70; game.orb.vy = -30;
  game.setMove(1);
  assert.equal(game.pause(), true);
  const before = { x: game.orb.x, y: game.orb.y, paddle: game.paddleX };
  game.step(0.05);
  assert.deepEqual({ x: game.orb.x, y: game.orb.y, paddle: game.paddleX }, before);
  assert.equal(game.resume(), true);
  game.step(0.05);
  assert.notEqual(game.orb.x, before.x);
  game.score = 120; game.misses = 2; game.levelIndex = 1;
  game.restart();
  assert.equal(game.score, 0);
  assert.equal(game.misses, 0);
  assert.equal(game.level, 1);
  assert.equal(game.phase, 'ready');
  assert.equal(game.paddleX, 400);
}

// Paddle collision catches the orb and returns it upward.
{
  const game = new GameEngine();
  setOrb(game, game.paddleX, PADDLE_Y - 18, 0, 150);
  game.step(0.05);
  assert.ok(game.orb.vy < 0, 'paddle reflects orb upward');
  assert.equal(game.misses, 0);
}

console.log('Bubbles at Dusk: all deterministic game tests passed.');
