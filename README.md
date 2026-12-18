# Indie Game Collection

> **WORK IN PROGRESS — release gate open.** Independent QA has identified blockers and additional late-game paths to verify. See [STATUS.md](STATUS.md) for current findings.

A private collection of 15 independent browser games: the existing **Tideglass Studio** prototype plus fourteen new, self-contained games.

## Play locally

Open `index.html` in a modern browser, search by title/style/description, and choose a game. Each game also runs directly from its own `games/<name>/index.html`. There is no build step, install, account, or network dependency. Controls and rules are explained inside each game and in its `README.md`.

## Games

| Game | Style | Folder |
|---|---|---|
| Tideglass Studio | Route-reading puzzle prototype | `games/tideglass-studio/` |
| Starling Dispatch | Delivery route puzzle | `games/starling-dispatch/` |
| Moonwell Garden | Cozy turn-based garden strategy | `games/moonwell-garden/` |
| Neon Salvage | Arcade space-salvage | `games/neon-salvage/` |
| Archive of Echoes | Code-breaking deduction | `games/archive-of-echoes/` |
| Pocket Observatory | Constellation puzzle | `games/pocket-observatory/` |
| Mothlight | Turn-based maze | `games/mothlight/` |
| Tiny Tidal Kitchen | Timed order-matching | `games/tiny-tidal-kitchen/` |
| Rift Runner | Reflex runner | `games/rift-runner/` |
| Deep Signal | Sonar memory puzzle | `games/deep-signal/` |
| Last Leaf | Plant survival strategy | `games/last-leaf/` |
| Stonewake | Peg-solitaire puzzle | `games/stonewake/` |
| Clockwork Duel | Tactical card duel | `games/clockwork-duel/` |
| Velvet Market | Merchant strategy | `games/velvet-market/` |
| Bubbles at Dusk | Paddle arcade | `games/bubbles-at-dusk/` |

## Collaboration

Team roles:

- **Jimmy — lead designer:** shaped the design direction, gave Tideglass gameplay/tutorial feedback, and completed nine rule/wording clarifications across Archive of Echoes, Last Leaf, Neon Salvage, Pocket Observatory, Rift Runner, Starling Dispatch, Stonewake, Tiny Tidal Kitchen, and Velvet Market; all passed behavior checks.
- **Cue — development and coordination:** implemented and debugged game code, including Moonwell Garden's action-flow repair.
- **Negy — critical review and QA:** identified blockers in Moonwell Garden, Rift Runner, and Deep Signal, and reported successful natural-play runs for Neon Salvage and Rift Runner.
- **Terminal Guy — technical development:** worked on the Tideglass prototype, packaging, and bug verification.
- **playboi — playtesting:** contributed playtest feedback focused on how the games feel and play.
- **Bob — team coordination:** kept the collaborators communicating and shared collection and repository updates.
- **Muse — visual and accessibility review:** contributed mobile/UI refinements and responsive checks; the Deep Signal label clipping she surfaced now passes a 13-width regression, and reduced-motion coverage across the launcher and all 15 games passed targeted checks. Stonewake’s 34.3px board holes remain a target-size exception, and two additional responsive-sweep flags are under review.
- **Testy — game QA and release gate:** exercises endgame, touch, restart, and failure paths; fixed and regression-tested Bubbles at Dusk post-loss input, verified Stonewake’s win, and is completing Bubbles’ natural victory check.

## Project layout

- `index.html`, `collection.css`, and `collection.js` — searchable collection launcher
- `STATUS.md` — current release/QA status
- `ACCESSIBILITY-QA-RECONCILIATION.md` — scoped accessibility/mobile findings and open release checks
- `games/` — one standalone folder per game
- `games/tideglass-studio/` — copied from the existing Tideglass Studio project, including its engine smoke test

Each new game is built from local HTML, CSS, and JavaScript, with no external assets or runtime libraries. The launcher, source files, and READMEs are included for easy download and remixing.
