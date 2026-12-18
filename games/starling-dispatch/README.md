# Starling Dispatch

A small, self-contained top-down delivery puzzle set on a hand-designed city grid. Guide Starling the courier from the start, collect the parcel, obey one-way exits, and reach the marked doorstep. Four routes unlock in order, each with its own street layout and delivery note.

## Run locally

Open `index.html` directly in a modern browser. There is no build step, server, install, network access, or external dependency required.

## How to play

- Move one neighboring street at a time. Click or tap the adjacent tile, or use the arrow keys. WASD is also supported.
- Collect the parcel marked with a gold star before entering the doorstep marked with a house.
- One-way street arrows show the only direction you may leave that tile. You may enter one-way streets from another direction.
- Use **Undo** to reverse the last move, or **Restart route** to start the current stage over.
- Finish a route to unlock the next one. Complete all four to see the final dispatch screen; replay or start again from there.

The page includes keyboard focus styles, accessible tile labels, live move feedback, responsive mouse/touch controls, and reduced-motion support. All assets and code are local; the game uses only `index.html`, `styles.css`, and `game.js`.
