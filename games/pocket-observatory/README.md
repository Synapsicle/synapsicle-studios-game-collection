# Pocket Observatory

A small, self-contained constellation-drawing puzzle with three original star maps. Find each named star in the required order and join the points to reveal the constellation.

## Run locally

Open `index.html` directly in a modern browser. No server, build step, network access, or installation is required. The game uses only the neighboring `styles.css` and `game.js` files.

## How to play

1. Read the next star name in the hint and sequence list.
2. Select that star on the chart. Continue in order until the full line is drawn.
3. If you choose an unconnected wrong star, the chart marks it and tells you which name to look for next. Choosing an already-connected star other than the current endpoint has no effect; choosing the current endpoint is treated as a wrong pick.
4. Use **Undo** to take back the last connection or **Reset** to start the current chart over. Selecting any chart tab—even the active one—clears that chart’s current line, so switch tabs only when you are ready to discard it. Finish a chart and choose **Next chart** to continue. Complete all three and you can play again.

## Controls

- **Mouse or touch:** Tap/click a star.
- **Keyboard:** Tab to a star, then press Enter or Space to connect it. Tab to the visible buttons to use them.
- **Shortcuts:** `U` undo, `R` reset the current chart.

The faint dotted line is a guide to the intended constellation. Your own connected line glows mint; the highlighted star and sequence list show what comes next.
