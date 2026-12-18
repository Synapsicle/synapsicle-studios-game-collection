# Deep Signal

A standalone sonar-memory puzzle built with plain HTML, CSS, and classic JavaScript. No build step, dependencies, external assets, network access, or server are required.

## Run

Open `index.html` in a modern browser. The game loads its stylesheet and script from files in this same folder and can be played offline.

## How to play

Choose **Begin dive** to hear a sequence of distinct sonar glyphs. Repeat the pattern in order by clicking the corresponding signal tiles. A correct pattern clears the depth and unlocks the next one. There are six handcrafted depths, with patterns growing from two to seven signals. A mismatch resets your input for that depth and costs 5 points.

**Replay signal** replays the current pattern without changing your score. **Hint** briefly marks the next correct glyph once per depth, at a cost of 10 points. Clearing a depth awards 100 points plus 10 points per signal in its pattern. Complete all six depths to see your final score. **Restart run** resets the dive, patterns, and score.

## Controls

- Click a signal tile or press **1–7** to transmit its glyph (the number is shown on each tile).
- Click **Replay signal** or press **R** during input to hear the pattern again.
- Click **Hint** or press **H** during input to reveal the next glyph.
- Activate **Begin dive** / **Enter next depth** with the mouse or keyboard. Tab and Enter/Space work with the buttons.
- Choose **Restart run** at any time to start over.

The interface uses native buttons, visible keyboard labels, focus indicators, and live status announcements for assistive technology.
