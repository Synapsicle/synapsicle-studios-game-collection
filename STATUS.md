# Bundle Status

**WORK IN PROGRESS — release gate open.**

## Current blockers

- **Rift Runner:** result screens derive energy-cache count from total score, so survival points are incorrectly counted as caches.
- **Deep Signal:** the depth display remains `—` after a dive starts; the primary button can appear active during signal input even though clicking it does not advance.
- Additional late-game paths across the collection remain to be checked. Keep this bundle marked WIP until both blockers and the remaining checks are resolved.

## Work already completed

- Moonwell Garden's end-of-night action transaction was fixed and its eight-day play-through passed: six flowers planted, six seeds spent, water spent, seeds gathered, results rendered, final score **71**.
- Pocket Observatory's completion marker now appears immediately; Deep Signal's next-depth label was also corrected in an earlier pass.
- The previous QA pass covered the collection with simulated Node DOM/event-handler harnesses. Actual rendered behavior for the new findings and untested late-game paths is still required.
