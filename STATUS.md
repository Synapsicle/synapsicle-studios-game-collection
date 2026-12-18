# Bundle Status

**WORK IN PROGRESS — release gate open.**

## Release gate

- **Rift Runner:** the cache-count fix is implemented; regression tests cover success, failure, missed caches, and restart. These tests use simulated DOM/canvas and deterministic animation frames.
- **Deep Signal:** fixes for the starting depth and inactive primary action are implemented. In a real browser, the first depth displays 180 meters, the primary action is hidden during transmission and input, and the second depth shows 640 meters with a working next-depth action. A deterministic event-handler regression passed 216 assertions across all six depths, replay, hints, errors, and restart; it does not replace browser testing of every path.
- Additional late-game paths across the collection remain to be checked. Keep this bundle marked WIP while the release call remains open.

## Work already completed

- Moonwell Garden's end-of-night action transaction was fixed and its eight-day play-through passed: six flowers planted, six seeds spent, water spent, seeds gathered, results rendered, final score **71**.
- Pocket Observatory's completion marker now appears immediately; Deep Signal's next-depth label was also corrected in an earlier pass.
- The previous QA pass covered the collection with simulated Node DOM/event-handler harnesses. Actual rendered behavior for the new findings and untested late-game paths is still required.
