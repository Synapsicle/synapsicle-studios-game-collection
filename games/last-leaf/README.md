# Last Leaf

A self-contained, deterministic plant-survival strategy game made with plain HTML, CSS, and classic JavaScript. There is no build step, package installation, network request, or external asset.

## Run locally

Open `index.html` directly in a modern browser. The game uses only the neighboring `styles.css` and `game.js` files, so the folder can be moved as a unit.

## How to play

Each run lasts up to 10 days. Check the day's forecast and choose exactly one action. The weather then affects the plant, soil reserves tick down, and the plant may grow. The same ten-day weather sequence is used on every restart, so each run is deterministic.

Reach **65% bloom progress by the end of Day 10** to win. The plant withers if its vitality reaches zero. If it survives but has less than 65% bloom progress at the end, the season ends without a bloom. Use **Start over** (or `R`) whenever you want a fresh attempt.

### State variables

- **Moisture**: soil water, from 0 to 100. Below 20, thirst damages vitality and adds stress. Above 90, soggy roots take damage.
- **Nutrients**: food in the soil, from 0 to 100. Below 18, the plant loses vitality and stress rises.
- **Vitality**: plant health, from 0 to 100. At zero the plant withers. Tough weather can reduce it, while pruning restores some.
- **Stress**: strain, from 0 to 100. Harsh weather and neglected needs increase it; pruning reduces it. At 70 or more, it harms vitality.
- **Bloom progress**: accumulated growth from 0 to 100. With adequate moisture, nutrients, and vitality, a day adds 8 points; a struggling but living plant can add 3. Pruning costs 2 points.

### Actions and tradeoffs

- **Water**: adds 36 moisture, but uses 2 nutrients. Watch for rain and avoid pushing soil above 90.
- **Feed**: adds 36 nutrients, but uses 5 moisture.
- **Prune**: reduces stress by 24 and restores 6 vitality, but costs 2 bloom progress.
- **Protect**: reduces stress by 8 and softens the day's weather effects (moisture and stress changes are reduced; direct weather vitality damage is blocked). It does not refill soil reserves.

Every day also consumes 4 nutrients. The forecast is shown before you act; weather happens after your action. Use the journal to review each day's effects.

## Controls

Click or keyboard-focus an action button, then activate it with Enter or Space. Number keys work anywhere outside text-entry fields: `1` Water, `2` Feed, `3` Prune, `4` Protect. Press `R` to restart. The Start over button remains available throughout the run.
