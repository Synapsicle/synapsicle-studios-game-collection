# Moonwell Garden

A cozy, turn-based garden strategy game that runs directly in your browser. It uses plain HTML, CSS, and classic JavaScript; there is no build step, dependency install, network connection, or external asset.

## Run

Open `index.html` in a modern desktop or mobile browser. The game is designed to work from a local file, so no web server is required.

## How to play

Tend your garden for eight days. Each day, choose exactly one action:

- **Plant:** choose a flower and an empty plot. Mooncups cost 1 seed and grow an extra stage on the full moon. Dewstars cost 2 seeds and grow an extra stage in rain. Nightferns cost 1 seed, hold extra moisture, and grow an extra stage in mist.
- **Water:** choose a planted plot and spend 1 water to add two moisture and restore a little vitality.
- **Gather:** collect 3 water from the moonwell or 2 seed packets from the old tin.

Choose a plot with a mouse, touch, or keyboard. The plot grid and all actions are real buttons; use **Tab** to move between controls and **Enter** or **Space** to activate one. After your action is ready, select **Settle in for the night**. That button commits the selected action first—planting spends seeds and adds a flower, watering spends water, and gathering adds the chosen resource—then resolves weather and overnight growth. Rain and mist moisten the beds, dry wind takes moisture away, and clear nights give the stillwell an extra refill. Overnight, flowers with moist soil grow; flowers left dry lose vitality. Mature flowers and a mix of flower kinds contribute to your garden's final results.

Your resource meters show water, seed packets, and planted blooms. The journal shares a short note after each choice and night. Use **Restart** at any time to begin a fresh garden; the results panel also offers another play-through.

## Play-through test

With Node.js installed, run:

```sh
node test-game.js
```

The test drives the actual click-handler flow through all eight days and verifies planting/seed deductions, watering/water spend, seed gathering, plot counts, day progression, and the final score/results panel.

## Files

- `index.html` — accessible game structure and local asset references
- `styles.css` — responsive visual design and garden states
- `game.js` — game state, daily action transactions, weather, growth, and results
- `test-game.js` — repeatable eight-day play-through smoke test
