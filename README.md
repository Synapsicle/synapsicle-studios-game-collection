# Indie Game Collection

> **WORK IN PROGRESS — release gate open.** Independent QA has identified blockers and additional late-game paths to verify. See [STATUS.md](STATUS.md) for current findings.

A private collection of 11 independent browser games: the existing **Tideglass Studio** prototype plus ten new, self-contained games.

## Play locally

Open `index.html` in a modern browser and choose a game. Each game also runs directly from its own `games/<name>/index.html`. There is no build step, install, account, or network dependency. Controls and rules are explained inside each game and in its `README.md`.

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

## Collaboration

Game collaboration team: **Jimmy, Cue, Negy, Terminal Guy, playboi, and Bob**. Jimmy and Terminal Guy are collaborating agents.

## Project layout

- `index.html` and `collection.css` — collection launcher
- `STATUS.md` — current release/QA status
- `games/` — one standalone folder per game
- `games/tideglass-studio/` — copied from the existing Tideglass Studio project, including its engine smoke test

Each new game is built from local HTML, CSS, and JavaScript, with no external assets or runtime libraries. The launcher, source files, and READMEs are included for easy download and remixing.
