# Bundle Status

**WORK IN PROGRESS — release gate open.** The 15-game bundle remains in active QA; it is not release-ready.

## Verified so far

- **Collection launcher:** all 15 games are listed. Search filters titles, genres, and descriptions; it updates the visible result count, announces changes, offers a clear action, and shows an empty state. A dependency-free regression harness covers matching, case folding, no results, clear/reset, focus restoration, count, and markup checks. A real browser check verified a matching result, the zero-result state, the visible count, and clear/reset. The launcher includes a locally served SVG favicon.
- **Rift Runner:** the cache-count fix is implemented. A real browser run ended with score 716 and correctly reported 4 caches (500 cache points plus 216 survival points). Regression tests cover success, failure, missed caches, and restart with controlled cache counts.
- **Deep Signal:** fixes for the starting depth and inactive-looking primary action are implemented. A real browser check showed 180 meters at the start, hid the primary action during transmission/input, and showed 640 meters with a working next-depth action at the second depth. A deterministic regression passed 216 assertions across all six depths, replay, hints, errors, and restart; it does not replace browser testing of every path.
- **Moonwell Garden:** the end-of-night action transaction was fixed and an eight-day play-through passed: six flowers planted, six seeds spent, water spent, seeds gathered, results rendered, final score **71**.
- **Late-game audit:** targeted repairs and regression suites now pass for Starling Dispatch, Tideglass Studio, Moonwell Garden, Neon Salvage, Archive of Echoes, Mothlight, Tiny Tidal Kitchen, and Last Leaf. The checks cover keyboard/focus trapping, terminal input, malformed forecasts, final actions, paused input/timing, hint feedback, and terminal-state behavior. Starling Dispatch and Tideglass checks also ran in headless Chromium.
- **New games:** Stonewake, Clockwork Duel, Velvet Market, and Bubbles at Dusk are included alongside the original eleven. Each standalone test passed.
- **Bundle checks:** all 16 game test files passed, all JavaScript passed `node --check`, and local HTML links/assets resolved across the 16 HTML pages.

## Still open

Rendered-browser, accessibility, device-size, and remaining edge-path coverage is incomplete across the collection. Deep Signal's full six-depth coverage is currently from the deterministic harness, while the real-browser check reached the second depth. Keep the release gate open until the remaining checks are completed.
