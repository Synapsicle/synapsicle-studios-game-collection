'use strict';

const assert = require('node:assert/strict');
const { createGame, playAction, restart, currentMove, BOUTS, MAX_HEALTH } = require('./game.js');

function testCounterplay() {
  const game = createGame();
  assert.equal(currentMove(game), 'windup');
  playAction(game, 'strike');
  assert.equal(game.enemyHp, BOUTS[0].hp - 13, 'Strike should hit harder and interrupt Windup');
  assert.equal(game.playerHp, MAX_HEALTH, 'An interrupted Windup should deal no damage');
  assert.match(game.lastResult, /Windup interrupted/);

  const lunge = createGame();
  lunge.round = 2;
  playAction(lunge, 'feint');
  assert.equal(lunge.playerHp, MAX_HEALTH, 'Feint should evade Lunge');
  assert.equal(lunge.enemyHp, BOUTS[0].hp - 6, 'Feint should riposte against Lunge');
  assert.equal(lunge.focus, 1);

  const brace = createGame();
  brace.round = 3;
  playAction(brace, 'feint');
  assert.equal(brace.enemyHp, BOUTS[0].hp - 8, 'Feint should bypass Brace armor');
  assert.equal(brace.focus, 2, 'Feint against Brace should build two focus');
}

function testGuard() {
  const game = createGame();
  game.round = 2; // Lunge
  playAction(game, 'guard');
  assert.equal(game.guard, 0, 'An 8-point guard should absorb the 8-point Lunge');
  assert.equal(game.playerHp, MAX_HEALTH);
  assert.equal(game.focus, 1, 'Guard should generate focus');

  const carry = createGame();
  carry.round = 3; // Brace deals no damage, so the guard should remain
  playAction(carry, 'guard');
  assert.equal(carry.guard, 8, 'Unused guard should carry over');
  carry.round = 2;
  playAction(carry, 'strike'); // use the carried shield against Lunge
  assert.equal(carry.playerHp, MAX_HEALTH);
  assert.equal(carry.guard, 0);
}

function testFullVictory() {
  const game = createGame();
  let actions = 0;
  while (game.status === 'playing' && actions < 100) {
    const move = currentMove(game);
    const action = move === 'windup' ? 'strike' : move === 'lunge' || move === 'brace' ? 'feint' : 'guard';
    playAction(game, action);
    actions += 1;
  }
  assert.equal(game.status, 'won', 'A telegraph-aware strategy should win the circuit');
  assert.equal(game.boutIndex, 4);
  assert.equal(game.enemyHp, 0);
  assert.ok(game.playerHp > 0);
  assert.ok(actions < 100);
}

function testLossAndRestart() {
  const game = createGame();
  let actions = 0;
  while (game.status === 'playing' && actions < 30) {
    // Repeatedly strike into Lunges and Sweeps rather than defend.
    playAction(game, 'strike');
    actions += 1;
  }
  assert.equal(game.status, 'lost', 'Ignoring telegraphs should eventually lose');
  assert.equal(game.playerHp, 0);
  playAction(game, 'guard');
  assert.equal(game.status, 'lost', 'Actions after game over should not alter the terminal state');

  const returned = restart(game);
  assert.equal(returned, game, 'Restart should reset the existing game object');
  assert.equal(game.status, 'playing');
  assert.equal(game.boutIndex, 0);
  assert.equal(game.round, 1);
  assert.equal(game.playerHp, MAX_HEALTH);
  assert.equal(game.enemyHp, BOUTS[0].hp);
  assert.equal(game.guard, 0);
  assert.equal(game.focus, 0);
  assert.deepEqual(game.log, []);
}

testCounterplay();
testGuard();
testFullVictory();
testLossAndRestart();
console.log('Clockwork Duel: all counterplay, guard, full victory, loss, and restart tests passed.');
