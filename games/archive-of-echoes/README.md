# Archive of Echoes

A standalone, locally playable codebreaking game. Work through three short archive cases, each with a fixed four-symbol sequence, two written clues, and up to eight guesses. Feedback reports how many symbols are in the exact position and how many belong elsewhere. Symbols may be repeated in guesses; the hidden sequences in these cases use four different symbols.

## Run locally

Open `index.html` directly in a modern browser. The game uses only the neighboring `styles.css` and `game.js` files; it needs no server, build step, installation, network connection, or external assets.

## Play

Choose a dossier from the case list. Read its archive fragments, select one of the four numbered slots, then choose a symbol from the index. Transmit a guess when all four positions are filled. A solved case is recorded in the case list; switch dossiers at any time and your progress in each case is kept until you restart it or begin again.

- **Mouse or touch:** Select a slot, then choose a symbol. Selecting an occupied active slot clears it.
- **Keyboard:** `1`–`6` adds the corresponding symbol (Sun, Key, Wave, Leaf, Eye, Moon); `Enter` transmits; `Backspace` or `Delete` clears the selected slot. Use `Tab` and `Shift+Tab` to reach the visible controls and `Enter` or `Space` to activate buttons.
- **Request a hint:** Reveals one correct symbol and its position without using a guess. Hints are available until the case is completed.
- **Reveal code:** Shows the solution and closes that case as revealed.
- **Restart this case:** Clears the selected case's guesses, hints, and result. **Begin again** clears all three cases.

The archive summary appears after every case is solved, revealed, or closed by reaching the eight-guess limit. A closed case can be replayed with **Restart this case**.
