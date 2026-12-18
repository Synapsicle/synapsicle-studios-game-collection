# Neon Salvage

A self-contained arcade space-salvage game built with plain HTML, CSS, classic JavaScript, and a canvas. No build step, dependencies, network connection, or external assets are required.

## Run locally

Open `index.html` in a modern desktop or mobile browser. The game starts immediately; the full playfield, mission instructions, and controls are included on the page.

## Objective

Pilot your ship through the debris field and collect all **12 glowing shards** to win. Each asteroid hit costs **1 hull**; **3 hits end the mission**. Use Pause / Resume whenever needed, or restart to reset the score, timer, shards, hazards, and hull.

## Controls

- **W / A / S / D** or **arrow keys** (wider screens): hold a direction to thrust; release to coast. Short taps are for fine steering. The ship has inertia, and the playfield edges keep it in the sector.
- **P** or **Escape**: pause or resume.
- **R**: restart the mission at any time.
- **Narrow screens (≤520px)**: use the directional touch pad below the playfield; hold a direction to thrust or tap briefly for fine steering.
- The visible **PAUSE** and **RESTART MISSION** buttons are keyboard-focusable and work with mouse, touch, or keyboard activation.

The HUD tracks collected shards, hull lives, and flight time. A collision grants a brief recovery window; the ship flashes while it is invulnerable. Win and loss screens explain how to continue.
