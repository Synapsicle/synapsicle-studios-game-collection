# Mothlight

A self-contained, turn-based maze puzzle about guiding a tiny moth through three moonlit gardens. The game uses only local HTML, CSS, and classic JavaScript—no build step, external assets, network requests, or dependencies.

## Run it

Open `index.html` directly in a modern desktop or mobile browser. There is no server or installation step. Keep `index.html`, `styles.css`, and `game.js` together in this folder.

## How to play

Guide the moth from the starting path (◇) to the moonflower (✿) before your lantern runs out. Each legal step spends one spark. Deep shade costs one additional spark, and thornbushes cost two additional sparks. A glowbloom (✧) restores five sparks once when you touch it. The night owl patrols its marked route after each legal step; landing in its path costs three extra sparks. Walking into a wall is safe and does not advance the owl.

Reach the flower with at least one spark to win the chapter. Running out of energy is a loss; restart and try a different route. The next chapter unlocks after a win, and completed chapters remain replayable. Each of the three chapters has its own handcrafted maze, energy budget, and patrol route.

### Controls

- Use the on-screen directional buttons, the arrow keys, or **W A S D** to move one tile per turn.
- Press **R** or select **Restart** to reset the current chapter.
- Select an unlocked chapter in **Night paths** to play it again or continue.

The energy meter and message panel report the remaining sparks and explain hazard encounters. The tile legend and short in-game tutorial are always visible alongside the maze.
