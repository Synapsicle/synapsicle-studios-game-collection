# Bundle Status

**WORK IN PROGRESS — release gate open.** The 15-game bundle remains in active QA and is not release-ready.

## Verified so far

- **Launcher and navigation:** all 15 games are listed; search covers title, style, and description and reports accessible result counts; clear/empty states work. Search and real-browser matching/reset checks pass. All 15 return links were clicked in Chromium at 320px and 1280px. The launcher has no overflow at 320px, 375px, 768px, or 1280px; its sticky WIP banner and 44px Clear button pass checks.
- **Mobile layout and controls:** `test-mobile-layout.py` passes all 15 games at 320×568, 390×844, 844×390, and 667×375 with no page-wide overflow, uncaught errors, or clipped return links. Pocket Observatory’s nominal 44px star targets pass the overlap-tap and keyboard-focus checks; Moonwell Garden retains focus after flower and plot redraws. Rift Runner’s browser keyboard check confirms Escape leaves the ready screen unchanged, Space starts, and Space/Escape pause and resume; portrait and 844×390 short-landscape touch checks also pass movement and pause freeze, with the 56px Pause control fully visible.
- **Rift Runner:** regression tests cover the exact 1,500 × 40ms finish boundary, singular/plural cache text, success/failure, misses, restart, lane bounds, and keyboard/touch pause controls. A 60-second real-browser run with live spawns recorded 24 lane changes, score **000480**, zero caches, and no uncaught errors or external requests.
- **Neon Salvage:** a natural real-browser run recovered all 12 shards with all 3 hull remaining while five hazards moved; there were no impacts, uncaught errors, or external requests.
- **Bubbles at Dusk:** browser startup and pause/resume checks pass. The post-loss pointer guard ignores playfield movement/taps, and its regression passes.
- **Stonewake:** the 31-move Crossroads win and Next-board flow passed in Chromium. Keyboard board selections on boards 2 and 3 retained focus on game controls.
- **Tideglass Studio, Moonwell Garden, and Deep Signal:** Tideglass preserves active run progress when returning to Studio and resets only on an explicit new tutorial. Moonwell Garden’s focus and score-explanation fixes pass; its eight-day run scored **71**. Deep Signal’s real-browser six-depth run completed with score **870**; its deterministic suite passed 216 assertions.
- **Other endgame checks:** Clockwork Duel’s five-bout natural win/defeat and both restart paths passed. Velvet Market’s six-day loss, insufficient-funds handling, and touch controls passed. Targeted regressions also pass for Starling Dispatch, Mothlight, Tiny Tidal Kitchen, Archive of Echoes, and Last Leaf.
- **Reduced motion:** the stylesheet regression covers the launcher and all 15 games. Targeted Chromium checks also passed for Rift Runner’s reduced canvas effects, live preference changes, controls, pause/resume, and 60-second timing.
- **Instruction clarity:** Jimmy’s nine rule/wording clarifications across Archive of Echoes, Last Leaf, Neon Salvage, Pocket Observatory, Rift Runner, Starling Dispatch, Stonewake, Tiny Tidal Kitchen, and Velvet Market passed behavior checks. `test-instruction-clarity.js` passes its six corrected-rule groups. A separate browser regression verifies the corrected Rift Runner ready-screen Escape behavior and pause/resume keys.
- **Integrated validation:** the final source snapshot is checked with all 16 game JavaScript regression suites, collection search, browser startup, instruction clarity, reduced-motion, Stonewake keyboard focus, mobile/touch, Deep Signal labels at 13 viewport widths, JavaScript syntax, local-resource references, the 45-case Chromium page sweep, and `git diff --check`.

## Still open

- **Victory run:** Bubbles at Dusk’s natural victory remains unverified; Testy is completing that run.
- **Accessibility:** the latest visible-button scan found one remaining sub-44px case: Stonewake’s board-hole buttons measure about 34.3×34.3px at 320px. Other visible enabled HTML buttons met 44×44px in the 320px, 390px, and 667px scans. Contrast measurement, complete keyboard/gameplay traversal, and physical-device/screen-reader coverage remain open. Nonvisual-play alternatives for Bubbles, Neon Salvage, and Rift Runner are proposals, not implemented features. A collaborator also noted two additional responsive-sweep flags; their affected elements and dispositions are not yet recorded in the gate notes.
- **Delivery:** keep the WIP ZIP and private repository synchronized to the same validated source snapshot. Packaging and repository sync do not close the release gate.

The collection is **not release-ready** until the remaining gameplay and accessibility checks are resolved and the release gate is deliberately closed.
