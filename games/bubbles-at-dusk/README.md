# Bubbles at Dusk

A standalone paddle-and-orb arcade game. Open `index.html` in a modern browser; no build step, external assets, libraries, or network connection is required.

## How to play

Press **Space** or **Enter** (or tap/click the playfield) to launch the orb. Move the paddle with **A/D**, the **left/right arrow keys**, a mouse, or touch. Bounce the orb into every glowing bubble, then clear all three handcrafted formations. Each hit scores 10 points on a one-hit bubble or 20 points on a two-hit bubble. You can miss the paddle three times before the game ends. A cleared formation advances to the next one; clearing the third wins.

Press **P** or use the Pause button to pause/resume. Press **R** or use Restart game to start over. After a miss, the orb rests on the paddle; launch it again when ready.

## Tests

Run `node test-game.js` for deterministic tests of collisions, score and target durability, level advancement/victory, misses/loss, pause, restart, and game-over input handling. Run `node --check game.js` for a JavaScript syntax check. The game engine is exposed as `BubblesAtDusk` in browsers and via CommonJS for Node tests.
