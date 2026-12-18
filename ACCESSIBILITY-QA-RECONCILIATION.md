# Accessibility & Mobile QA Reconciliation — WIP

**Release gate remains open.** These checks cover specific browser regressions and responsive behavior; they are not a complete accessibility-conformance audit. Testing used headless Chromium with touch/mobile emulation, not physical devices or assistive technology.

## PASS — verified checks

- **Mobile layout and navigation:** all 15 game pages pass `test-mobile-layout.py` at 320×568, 390×844, 844×390, and 667×375 with no page-wide horizontal overflow, uncaught errors, or clipped return links. A separate three-viewport Chromium sweep found no overflow, page errors, or external requests. Tideglass Studio’s route diagram remains intentionally horizontally scrollable inside its own container; the document itself fits the viewport.
- **Responsive text:** targeted type-size overrides and narrow-layout adjustments address crowding found in Archive of Echoes, Clockwork Duel, Pocket Observatory, Tideglass Studio, and Tiny Tidal Kitchen. A targeted Chromium regression confirms all seven Deep Signal labels fit at 13 viewport widths from 320–1280px. The measured browser checks found no page-width overflow or button-text clipping; this does not certify every dynamic message or user-zoom state.
- **Pocket Observatory:** star hit circles are nominally 44 CSS px at 390px; Chromium can report about 43.99999px from subpixel rounding. The 0.1px-tolerant regression passes. A 320px overlap tap selects the nearest star, and keyboard activation retains focus while progress advances to 1/8.
- **Moonwell Garden:** Soil moisture has visible WET/DRY text cues in addition to color; regression assertions cover both states. Real-browser flower and plot selections retain keyboard focus after redraw.
- **Mothlight:** thorn hazards use a ✣ glyph and dashed outline as well as color; a later-level thorn-markup assertion passes.
- **Rift Runner touch, keyboard, and landscape UI:** portrait touch controls work for start, lane changes, pause freeze, and resume. At 844×390, the Start action and the 56px Pause/lane controls are fully visible; the browser test passes start/pause/resume. Real keyboard input confirms Escape does not start a ready run, Space starts, and Space/Escape pause and resume. Exact 60-second timing also passes regression checks.
- **Reduced motion:** `test-motion-preferences.js` verifies a reduced-motion rule on the launcher and all 15 game stylesheets. Targeted Chromium checks pass for Rift Runner’s decorative canvas effects, live preference changes, controls, pause/resume, and 60-second timing.
- **Keyboard focus spot checks:** visible first-Tab focus indicators were checked on the launcher and 14 game pages. Stonewake’s dedicated Chromium regression passes Enter/Space board selection on boards 2 and 3 with focus retained on game controls.
- **Instruction and regression checks:** Jimmy’s nine rule/wording revisions passed behavior checks. `test-instruction-clarity.js`, all 16 game JavaScript regression suites, collection search, browser startup, JavaScript syntax checks, and `git diff --check` pass on the final snapshot.

## OPEN — release checks still required

- **44px touch targets:** a visible, enabled HTML-button scan across the 15 games at 320×568, 390×844, and 667×375 found one remaining game-level exception: Stonewake’s board-hole buttons measure about 34.3×34.3 CSS px at 320px. Other scanned visible enabled buttons meet 44×44px. This scan does not cover every SVG or canvas interaction; the Stonewake board-target exception remains under review. A collaborator also noted two additional responsive-sweep flags, but the affected elements and dispositions are not identified in the current notes.
- **Contrast:** no complete contrast measurement has covered text, controls, focus indicators, overlays, and changing game states.
- **Full keyboard/gameplay traversal:** spot checks and targeted regressions pass, but all game paths, dialogs, dynamic updates, completion, and restart flows have not been audited end to end by keyboard.
- **Screen readers and physical devices:** no complete screen-reader playthrough or physical phone/tablet test has been performed. Mobile emulation and targeted accessible-name assertions do not establish complete assistive-technology support.
- **Nonvisual play:** the proposals below are recommendations only; no nonvisual-play feature was implemented in this pass.

## Smallest useful nonvisual alternatives — proposals only

- **Bubbles at Dusk:** add opt-in spoken or directional audio cues for the orb’s position/approach relative to the paddle, with brief hit, miss, life, level, and pause announcements. A playable nonvisual mode needs deeper redesign for trajectory prediction, timing, and accessible aiming; cues alone are insufficient.
- **Neon Salvage:** add opt-in on-demand speech for the nearest shard’s bearing/distance, an early collision warning, and brief collection/hull/pause announcements. Full nonvisual play needs deeper navigation and moving-hazard tracking, an accessible timing model, and player testing.
- **Rift Runner:** add distinct early left/center/right audio cues for hazards and energy, plus current-lane, integrity, and pause announcements. Full nonvisual play needs deeper pacing and event-priority redesign for overlapping cues and player testing.

## WIP status

`STATUS.md` remains **WORK IN PROGRESS — release gate open**. Stonewake’s victory and Jimmy’s nine instruction checks are complete; reduced-motion checks pass. Bubbles at Dusk’s natural victory, Stonewake’s 320px board-hole target size, contrast, full keyboard/gameplay traversal, physical-device/screen-reader coverage, and nonvisual-play support remain open.
