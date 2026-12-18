# Stonewake

A quiet, responsive peg-solitaire game built with vanilla HTML, CSS, and JavaScript. There are no external assets, libraries, or network requests.

## Play

Open `index.html` in a modern browser. Start from the welcome dialog, then select a stone and an empty hole two spaces away in a straight orthogonal line. The jumped stone is removed. Clear a board to one stone to unlock **Next board**; leave that stone in the marked center for the ideal finish.

The three handcrafted layouts are **The Crossroads** (33 holes), **The Tide Pool** (21 holes), and **The Longhouse** (47 holes). Use **Undo**, **Restart board**, or the numbered board selector to revisit a study. Selecting a numbered board starts that board fresh and discards the current board’s progress. If no legal moves remain, the game reports the stuck state and offers undo/restart.

Mouse and touch users can activate semantic hole buttons. Keyboard users can Tab to a hole, press Enter or Space to select/move, and use the arrow keys to navigate among existing holes. Status changes are announced through a polite live region; selected stones and valid landing holes are also shown visually and exposed through button labels/pressed states.

## Checks

```sh
node test-game.js
node --check game.js
chromium --headless --no-sandbox --disable-gpu --dump-dom "file://$PWD/test-focus.html" 2>/dev/null | grep -q 'data-test-result="passed"'
```

`game.js` exports the shared rules in Node (`createState`, `legalMoves`, `applyMove`, `undo`, `restart`, and `nextBoard`) as well as wiring those same rules to the browser UI.
