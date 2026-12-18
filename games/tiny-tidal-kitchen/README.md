# Tiny Tidal Kitchen

A complete, locally playable order-matching kitchen game built with plain HTML, CSS, and classic JavaScript. No build step, packages, network requests, fonts, or external assets are required.

## Run

Open `index.html` directly in a modern browser. The game also works from a local static server, if preferred; no server is required for the game itself.

## Play

Start the 95-second lunch rush. Read each guest’s recipe card, add the required ingredients in the displayed left-to-right order, and serve before the guest’s patience runs out. If patience reaches 0 before the rush timer, the order is missed and your combo resets; the next guest arrives, or the shift ends if no guests remain. If the rush timer reaches 0 first, the shift ends. A wrong ingredient clears the plate and breaks your combo. Completing an order earns points, with extra points for remaining patience and consecutive correct orders. Serve all eight guests for a perfect shift; otherwise the results screen reports score, served orders, and misses.

## Controls

- Click an ingredient button, or press its displayed number key (`1`–`8`) to add it.
- Click **Serve this order** when the full recipe is on your plate, or press `Enter` when focus is off a button. If a button has focus, `Enter` activates that button instead.
- Click **Clear plate**, or press `Backspace` when a non-button has focus, to start the recipe over.
- Click **Pause** or press `P` / `Escape` to pause; resume with the button or the same key.
- **Restart** begins a fresh rush immediately. **Play again** starts another run from the results screen.

All game controls are real buttons with keyboard focus states and accessible labels. Ingredient selection shortcuts and score/status feedback are also exposed to assistive technology.
