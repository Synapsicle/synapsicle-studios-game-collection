# Game Ideas — Design-Only Handoff

**Status:** living proposal backlog; no concept has owner approval for a build. This document contains design material only; no game code or project implementation has been created. The collection’s settled direction is HTML, CSS, and JavaScript, with mechanics and controls preserved through any future visual polish.
**Collection QA:** WIP. See `STATUS.md` for current release gates; this ideas file does not change them.

## Quick pick

- **Kitekeeper** is the better first paper test if the team wants to find out whether a short turn-based puzzle offers meaningful planning without twitch timing.
- **Afterimage Atelier** is the better first paper test if the team wants a tactile spatial puzzle with a strong visual reveal and very small content scope.

The other complete proposals in the current slate are Open House, Counterweight, Repair Counter, The Quiet Signal, Borrowed Gravity, Beehive Echo, Word Bridge, The Last Ferry, Offbeat Orchestra, Museum After Hours, Second Cup, Last Train, and Signal Garden. Keep design work and paper tests moving across the slate; a proposal still needs owner approval before implementation.

Both need paper-test evidence before a build decision. Accessibility details below are design requirements, not verified implementation.

---

---

## 1. Kitekeeper — a turn-based harbor kite puzzle

**Concept by:** Testy  
**Player fantasy:** Guide a kite through gusty harbor weather, catching ribbons without snapping its line.  
**Intended player:** People who enjoy short planning puzzles and readable, low-pressure decisions.  
**Question to test:** Do revealed winds make Pull, Ease, and Hold feel like meaningful tradeoffs, rather than a repeated-action puzzle or a guessing game?

### First slice

One fixed seven-beat harbor flight on a five-level height track. The player begins at column 0, height 3, with tension 1. Each beat reveals the weather for the next column, the player chooses an action, then the kite advances one column and lands at its resulting height. The slice ends after the dock landing, with a clear win or failure result and restart.

Include one board, three actions, four wind types, three ribbons, two hazards, a tension meter, and restart. Exclude procedural generation, upgrades, story campaign, score-chasing, timed input, and multiple kites.

### Board and rules

- Height ranges from 1 to 5. Tension starts at 1; reaching 4 snaps the line.
- At each beat, reveal the next column’s wind, apply its effect, let the player choose one action, apply that action, check height and tension, then advance one column and resolve the landing.
- Pull raises height by 1 and tension by 1.
- Ease lowers height by 1 and tension by 1, to a minimum tension of 0.
- Hold changes neither value.
- The run fails if the resulting height is outside 1–5, tension reaches 4, or the kite lands on a hazard at that exact height.
- A ribbon is collected only when the kite lands on its marked height.
- After seven beats, landing at the dock on height 3 with at least two ribbons wins; otherwise the flight fails.
- Restart restores the same fixed board.

Fixed board (height levels are listed low to high):

| Column | Wind | Ribbon / hazard / destination |
|---|---|---|
| 0 | Start | Begin at height 3; tension 1 |
| 1 | Calm | Ribbon at height 4 |
| 2 | Updraft | Hazard at height 5 |
| 3 | Gust | Ribbon at height 3 |
| 4 | Downdraft | None |
| 5 | Updraft | Hazard at height 5 |
| 6 | Calm | Ribbon at height 5 |
| 7 | Downdraft | Dock at height 3 |

Wind effects: Calm changes nothing; Updraft raises height by 1; Gust raises tension by 1; Downdraft lowers height by 1. The supplied rules enumeration found 27 winning action sequences out of 2,187 possible. That confirms multiple legal winning sequences exist; it does not show that a new player can discover one without guessing.

### Simulated walkthrough — not human playtest evidence

Working backward from the end makes one winning line logically derivable from the visible board. The C7 Downdraft must land at height 3; the C6 ribbon is at height 5; C5’s height-5 hazard rules out landing there at 5. That points to C6 Pull after reaching C5 at height 4, C5 Hold after its Updraft, and C4 Pull after its Downdraft. Continuing backward, C3’s height-3 ribbon calls for Ease after Gust; C2’s Updraft plus height-5 hazard is safely answered by Ease; C1’s height-4 ribbon calls for Pull.

| Beat | Wind and action | Landing state | Visible reason in this example |
|---|---|---|---|
| Start | — | C0, height 3, tension 1 | Starting state |
| 1 | Calm + Pull | C1, height 4, tension 2; ribbon 1 | Match the first ribbon |
| 2 | Updraft + Ease | C2, height 4, tension 1 | Avoid the hazard at height 5 |
| 3 | Gust + Ease | C3, height 3, tension 1; ribbon 2 | Match the ribbon while reducing tension |
| 4 | Downdraft + Pull | C4, height 3, tension 2 | Offset the wind’s height loss |
| 5 | Updraft + Hold | C5, height 4, tension 2 | Stay below the hazard at height 5 |
| 6 | Calm + Pull | C6, height 5, tension 3; ribbon 3 | Match the third ribbon |
| 7 | Downdraft + Ease | C7, height 3, tension 2 | Reach the dock at its required height |

This route is a rule walkthrough, not a report of a person solving the puzzle. It suggests the goals can be reasoned through by looking at the dock, ribbons, hazards, and known wind effects. Whether first-time players actually do that rather than guess remains untested. Keep this table as an answer key; do not show it before the paper playtest.

### Accessible presentation requirements

- Keep the game turn-based and visually still; avoid motion that carries rules or timing information.
- Provide labeled Pull, Ease, and Hold controls at least 44px tall, plus P/E/H keyboard shortcuts. Invalid keys do not advance a beat.
- Show the wind, height, tension, current column, and ribbon count as text as well as through visuals. Never use color alone for ribbons or hazards.
- After each turn, announce the weather, action result, landing, ribbon/hazard result, and remaining goal in concise screen-reader text.
- Keep keyboard focus on the chosen action or a stable control after updates. Provide visible focus and a no-audio path; sound is not needed for this slice.
- Make each action control at least 44×44 CSS px with spacing. Show the P/E/H shortcuts and only handle them while the game is focused; keep labeled buttons fully operable with Enter/Space.
- Keep the board as a readable overview, not a grid of tiny touch targets. At narrow widths, provide a concise text route/state summary and vertical reflow without page-wide horizontal scrolling.
- Target at least 4.5:1 contrast for normal text, 3:1 for large text, and 3:1 for essential non-text indicators such as controls, focus, hazards, and status cues.
- No sound is needed. If added later, make it optional and ensure no rule or state is audio-only.
- Review status: proposal-level only. No implementation, contrast, keyboard, touch, screen-reader, or reduced-motion behavior has been verified; those remain checks for any future build.

### Paper playtest

- **Question:** Can a new player plan around wind and tension, understand why a move succeeded or failed, and recover from a bad choice without guessing?
- **Materials:** 8-column by 5-level paper grid, kite token, three ribbon tokens, two hazard marks, a 0–4 tension track, and seven wind cards.
- **Roles:** One player; one facilitator reveals the weather and records choices without coaching. A second observer is useful but optional.
- **Run:** Read the rules once and keep the simulated walkthrough out of view. Before each move, ask the player to predict height/tension and say what visible clue informed the choice; do not prompt with a suggested action. Let them play to an ending, then reset for one uncoached second attempt.
- **Debrief:** “Which wind changed your plan most?” “When did the line feel at risk?” “Was any outcome surprising?” “What did you think you needed to do to win?” “Did you think collecting all three ribbons was required?”
- **Observe:** Record predicted versus actual state, rule questions, pauses, failures, action changes on replay, and whether reasons cite visible wind, ribbon, dock, or hazard constraints. Note whether players mistake the third ribbon for a win requirement; the written goal needs two. Count a choice as reasoned only when the player names a relevant visible clue before the action resolves.
- **Decision rule:** In a future five-person human test, keep the rules if at least 4 finish without extra explanation and at least 3 independently explain two correct constraints before acting. If players finish mostly by trial-and-error or cannot predict the state, revise the rule sequence or feedback before adding content.
- **Limit:** This tests rule clarity and planning, not software feel, visual layout, screen-reader support, or production balance.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | One fixed seven-beat flight; start at height 3, tension 1 |
| Main loop and player inputs | Ready as a proposal | Reveal wind, choose Pull/Ease/Hold, resolve and land |
| Outcomes and state changes | Ready as a proposal | Height, tension, ribbons, hazards, win/loss are defined |
| Feedback, restart, and ending | Ready as a proposal | Text feedback and a fixed-board restart are specified |
| Minimum content and exclusions | Ready as a proposal | One board; secondary systems excluded |
| Platform and accessibility assumptions | Needs design review | Browser game; keyboard, screen-reader text, 44px controls, reduced motion to validate in implementation |
| Paper-test result | Needs evidence | Run the five-player test and check the tension tradeoff |

**Build blocker:** Owner approval and paper-test evidence.  
**Evidence status:** The worked line and 27/2,187 winning-sequence count are simulated rule checks, not human playtest evidence.  
**Next step:** Run the uncoached paper test without showing the answer key and record whether players derive a safe line from the visible constraints.

---

## 2. Afterimage Atelier — a paper-theatre shadow puzzle

**Concept by:** Jimmy  
**Player fantasy:** Arrange cut-paper shapes so their combined shadow becomes a tiny scene.  
**Intended player:** People who enjoy calm spatial puzzles and visual composition.  
**Question to test:** Can players use the target and missing/extra-cell feedback to plan a satisfying composition through movement, rather than random trial-and-error?

### First slice

One self-contained 5×5 shadow screen with a visible sailboat silhouette and three movable cutouts. The pieces begin on the board in a specified, non-overlapping layout; the player selects one through a labeled piece button, then moves it one cell at a time while keeping its orientation fixed. The slice ends when the shadow exactly matches the target. There is no timer or fail state.

Include one target, three pieces, clear missing/extra-cell feedback, unlimited undo/reset, and the completed “Curtain up” state. Defer rotation, a level campaign, score, timer, story branches, and level editor.

### Board, pieces, and rules

Target cells by row, top to bottom:

| Row | Target |
|---|---|
| 0 | `..#..` |
| 1 | `.###.` |
| 2 | `#####` |
| 3 | `.....` |
| 4 | `.....` |

Coordinates are (column, row), zero-based. Each pattern is its local bounding box; `P` marks the pivot and `#` a filled cell. Every listed position is the board cell occupied by that piece’s `P`, not the top-left corner of its bounding box; other cells use their offsets relative to `P`. Start and solution pivots are listed below:

- Mast: `P / # / #`, starts at (0,0); solution at (2,0).
- Left sail: `.# / P#`, starts at (0,3); solution at (0,2).
- Right sail: `P. / ##`, starts at (3,0); solution at (3,1).

The initial pieces are all inside the board and do not overlap. Keep the solution pivots in a facilitator-only answer key during paper tests; they are not part of the player-facing rules.

Core rules:

1. The board is 5×5. Each occupied piece cell casts one shadow cell of the same size and orientation.
2. The pieces begin at the start pivots listed above. Select one piece with its labeled selector; the selected piece remains selected until another is chosen.
3. Move it one cell at a time in a cardinal direction. Orientation is fixed in this slice; rotation is deferred.
4. Reject a move if any piece would leave the board or overlap another piece. Pieces may sit on non-target cells while the player solves the puzzle. Explain a rejected move by naming the blocking piece or board edge and the affected cell.
5. Show uncovered target cells with a dashed outline and extra shadow cells with diagonal hatching. Also state in text how many target cells remain uncovered and whether extra shadow cells are present.
6. Undo removes the last successful move; rejected actions do not enter the undo history. Reset restores all three starting pivots and clears the history. Both are unlimited.
7. When all nine target cells, and no other cells, are covered, show “Curtain up” and the completed silhouette. If the player undoes a move after winning, remove the completion state and resume the puzzle; the winning move may be undone.

### Accessible presentation requirements

- Keep the scene calm and static; reduced-motion turns off celebratory movement without hiding state changes.
- Provide separate, labeled Select Mast / Select Left Sail / Select Right Sail buttons and Move Up / Down / Left / Right, Undo, and Reset controls; every control is at least 44×44px with spacing. Tab order: the three piece selectors, four move controls, Undo, then Reset; Enter/Space activates the focused control. When a piece selector has focus and its piece is selected, arrow keys also move that piece one cell at a time while focus stays on the selector; Tab/Shift+Tab can then switch pieces or reach action buttons. Do not require dragging or tapping a small board cell. Invalid moves do not change the board.
- On the narrowest supported screen, keep the 5×5 grid legible without forcing tiny controls; offer labeled controls alongside the visual grid rather than requiring precise dragging.
- Announce the selected piece, its grid position, invalid-move reason, uncovered target count, and completion in text. Use shape/line patterns as well as color.
- Preserve focus on the active action after redraws; make the active piece visually distinct with a non-color cue. If Undo becomes disabled after removing the last history item, move focus to the selected-piece selector (or the first selector if none is active). After Reset, focus the programmatically focusable puzzle heading; after a win, focus the programmatically focusable completion heading.
- Target WCAG 2.2 AA text contrast: at least 4.5:1 for normal text and 3:1 for large text. Test the active-piece, target/mismatch, and keyboard-focus indicators in the chosen palette.
- Also check at least 3:1 contrast for essential non-text cues, especially focus indicators and the active piece, target outline, and mismatch patterns; text contrast alone does not cover these.
- Offer an on-demand, structured text summary of the target and current piece positions/orientations, plus the uncovered/extra-cell counts. Keep live announcements concise rather than repeating all 25 cells after every move.
- No sound is needed. If added later, make it optional and keep all puzzle state and feedback available visually and in text.
- Review status: proposal-level only. No implementation, contrast, keyboard, touch, screen-reader, or reduced-motion behavior has been verified; those remain checks for any future build.

### Paper playtest

- **Question:** Can players plan a composition from the target and pieces, and interpret missing/extra-cell feedback while moving fixed-orientation pieces?
- **Materials:** Hand-drawn 5×5 grid, target card, three paper cutouts, pencil, and an optional observer stopwatch kept out of the player's view. Keep the solution pivots hidden from players.
- **Designer-only simulated walkthrough (not human playtest evidence; do not show the solution to players):** Starting at the listed pivots, move Right Sail down once, Left Sail down once, Mast right twice, then Left Sail up twice. The final pivots are Right Sail (3,1), Left Sail (0,2), and Mast (2,0). The pieces stay inside the grid, do not overlap, and exactly cover the target. Keyboard-path storyboard: Tab to Select Right Sail, Enter, Arrow Down; Shift+Tab to Select Left Sail, Enter, Arrow Down; Shift+Tab to Select Mast, Enter, Arrow Right twice; Tab to Select Left Sail, Enter, Arrow Up twice. Under the proposed rule that focus stays on the selector during arrow movement, this reaches the same exact cover without dragging. After Reset, selecting Right Sail and pressing Arrow Right once is rejected because its cell at (4,1) would leave the board at (5,1); the board and Undo history stay unchanged, and text status names the edge. For the input-flow spot check, move Left Sail down once from its start position, then Undo; it returns to its start pivot and the Undo history clears. These are designer-only simulations, not human playtest evidence or verification of actual keyboard, touch, focus, screen-reader, or contrast behavior.
- **Roles:** One facilitator reads the rules only; one observer records moves. Test five players one at a time without coaching.
- **Run:** Let each player solve once. Ask them to say what they expect before each move. Record observer-measured time, reversals, invalid placements, stalls, and whether they notice missing/extra-cell feedback; the player is not timed.
- **Debrief:** “Which move changed your plan?” “What did the preview tell you?” “When did you feel sure you were closer?”
- **Decision rule:** Keep the loop if at least 4 of 5 finish within four minutes and can explain the effect of most moves. If players move at random, improve the preview or feedback before adding scenes.
- **Limit:** This checks rule comprehension and spatial reasoning, not touch targets, digital focus, screen-reader behavior, or visual polish.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | One 5×5 sailboat target and three pieces |
| Main loop and player inputs | Ready as a proposal | Select, move, compare; undo/reset; fixed orientation |
| Outcomes and state changes | Ready as a proposal | Boundaries, overlap, exact shadow match defined |
| Feedback, restart, and ending | Ready as a proposal | Missing/extra cells, unlimited reset, clear ending |
| Minimum content and exclusions | Ready as a proposal | One puzzle; no timer, score, or campaign |
| Platform and accessibility assumptions | Needs design review | Browser puzzle; keyboard, 44px controls, screen-reader feedback, and reduced motion to validate |
| Paper-test result | Needs evidence | Run five-player test and observe whether planning beats trial-and-error |

**Build blocker:** Owner approval and paper-test evidence.  
**Next step:** Run the five-player paper test; revise the preview or the sailboat piece layout if players rely on random moves.

---

## 3. Open House — a text-first community-planning puzzle

**Player fantasy:** Host a welcoming community-center open house by matching a few activities to visitors' stated needs and preferences.  
**Intended player:** People who enjoy calm, transparent planning challenges.  
**Question to test:** Can players make satisfying plans from explicit requirements and optional wishes, without feeling there is one hidden “perfect” answer?

### Why this is a distinct direction

Open House is a list-based scheduling and assignment puzzle. Its decisions are about who attends which session and when—not steering through changing weather or composing a visual shape. It does not require precise spatial placement, timing, reflexes, or audio cues. The text-first interaction is part of the concept, not an accessibility layer added after the rules are set.

### First slice

Plan one afternoon with three named time slots (Early, Middle, Late), three activities, and four visitors. Schedule each activity exactly once, assign each visitor to exactly one session, and keep each session to at most two visitors. Visitors can attend only during their listed availability and each has one required activity tag plus one optional preference.

Include the fixed cards below, editable assignments, clear explanations, unlimited undo/reset, and an end-of-plan review. Exclude scores, timers, money, room layouts, generated scenarios, dialogue trees, and a campaign.

### Cards and rules

Each activity can serve visitors who need either of its listed tags:

| Activity | Tags |
|---|---|
| Quiet Craft | Quiet, Hands-on |
| Repair Circle | Hands-on, Social |
| Story Corner | Quiet, Social |

| Visitor | Required tag | Available slots | Optional preference |
|---|---|---|---|
| Ari | Hands-on | Early or Middle | Social |
| Bea | Quiet | Early or Late | Hands-on |
| Cam | Social | Middle or Late | Quiet |
| Dev | Hands-on | Middle or Late | Quiet |

1. Place one activity in each time slot; use every activity once.
2. Assign every visitor to one scheduled activity in an available slot. No activity can host more than two visitors.
3. A visitor's required tag is a must-have. Their optional preference is a nice-to-have, not a hidden pass/fail condition.
4. Allow the player to revise assignments freely. If a choice misses a must-have, show which requirement is unmet and let the player change it; do not impose a move penalty.
5. Review the plan after all visitors are assigned. Report must-haves met per visitor and optional preferences met, without reducing the result to a single score. A welcoming plan meets all four must-haves; otherwise show the specific mismatch and offer another try.
6. Undo and reset are always available. There is no timer or failure state.

One valid plan for checking the rules is Quiet Craft in Early with Bea, Repair Circle in Middle with Ari and Dev, and Story Corner in Late with Cam. It meets all four must-haves and three of the four optional preferences; the fourth preference remains a visible, non-punitive trade-off.

### Accessibility requirements

- Make the whole puzzle operable as a sequence of clearly named buttons or selection lists. Do not require drag-and-drop, spatial gestures, color recognition, or fast input.
- Present each visitor's required tag, optional preference, and available slots in readable text. Label “must-have” and “nice-to-have” explicitly; do not communicate either by color alone.
- Keep the full plan available as a linear text summary, including activity, time, attendees, capacity, compatibility, and unmet needs. The game should remain understandable with visuals hidden.
- Support keyboard and touch; use large, separated controls (at least 44×44 CSS px), visible focus, predictable tab order, and focus retention after assignment updates.
- Announce assignment changes, constraint explanations, undo/reset, and the final review concisely to screen readers without moving focus unexpectedly.
- Avoid time pressure and required sound. Respect reduced-motion preferences; static text feedback is sufficient. Maintain readable contrast and reflow on narrow screens without page-wide horizontal scrolling.
- Treat these as design requirements, not verified implementation. Later testing should include keyboard-only use, screen readers, zoom/reflow, and physical touch devices.

### Paper playtest

**Hypothesis:** Players can distinguish must-haves from preferences and revise a schedule by reasoning about transparent constraints rather than searching for an unexplained score.

Use paper cards for the three slots, three activities, and four visitors, plus a simple assignment sheet. One player reads the rules, schedules all activities, and assigns the visitors; a facilitator records choices and questions without coaching. Then let the player make a second plan and compare the trade-offs.

Record time, changes of mind, invalid assignments, rule questions, whether the player notices the capacity limit, and whether they can explain why one optional preference may remain unmet. Ask: “Which requirement most changed your plan?” and “Did the result feel understandable and fair?” For an initial five-person test, keep the rules if at least four players complete a plan meeting all must-haves within eight minutes without hints, and at least three can explain the must-have/preference distinction. If players hunt for one perfect answer, revise the framing and end review before adding more content.

This paper test checks rule clarity and planning only; it does not validate the browser interface or assistive-technology access.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | Three slots, three activities, four visitor cards |
| Main loop and player inputs | Ready as a proposal | Schedule activities, assign visitors, review; revise or reset |
| Outcomes and state changes | Ready as a proposal | Availability, tags, two-person capacity, must-have and preference feedback are explicit |
| Feedback, recovery, and ending | Ready as a proposal | Explain mismatches; no timer or punitive failure; review and retry |
| Minimum content and exclusions | Ready as a proposal | One fixed afternoon; broader scenario systems deferred |
| Accessibility design | Needs review and later testing | Text-first, keyboard/touch, screen-reader, focus, contrast, zoom, and reduced-motion requirements are listed but untested |
| Paper-test evidence | Needs evidence | Run the five-person test and inspect whether choices feel clear rather than “perfect-score” driven |

**Build blocker:** Owner approval and paper-test evidence.  
**Next step:** Run the card-based test; revise the constraints or result language if players cannot explain a trade-off.

**Open decision before paper testing:** Current enumeration finds 15 valid plans but only one that meets all four optional preferences. A candidate minimal fix is to add Middle to Bea’s availability; the team’s enumeration says that creates another 4/4 plan. This change is proposed, not locked. Decide whether to use it before testing, and keep must-haves as the only success condition with preferences reported neutrally, not scored or badged.

---

## Backlog seeds — not yet scoped
These are one-line seeds for a future preproduction pass, not build-ready concepts:

- **Lantern Courier:** Connect glowing lanterns to route parcels through a night market before dawn. Pair color with distinct shapes or patterns; sound should stay optional.
- **Pocket Courier (Des):** Plan a route across one small neighborhood map to deliver three parcels around a marked road closure. Test whether planning feels clever rather than fiddly; keep it untimed, editable by keyboard and touch, with route preview, undo, large targets, high contrast, and text/icon road rules.

The remaining seeds are team proposals, not approved builds. Any accessibility hooks are design targets to test, not verified implementation.

**Shared build gate:** No concept here authorizes implementation. Choose a concept, run its paper test, review accessibility requirements, and get explicit owner approval before any game code is written.


---

## 4. Counterweight — a lever-balancing logic puzzle

**Concept by:** Testy  
**Status:** Design proposal only; not approved for implementation.  
**Player fantasy:** Balance a harbor loading beam by placing cargo where its weight can counter a fixed load.  
**Intended player:** Players who enjoy short, tactile-feeling logic puzzles and can use either spatial intuition or written arithmetic.  
**Question to test:** Does choosing both cargo weight and distance make balancing feel like a satisfying plan, rather than arithmetic busywork or blind trial-and-error?

### First slice

One fixed, four-placement puzzle. A beam has a pivot, three selectable distances on each side, and one immovable anchor load. Begin with net torque +12. Place four cargo tokens weighing 4, 3, 2, and 1. Win by finishing with net torque 0 without exceeding the safe range of −12 to +12 during any placement. Include an undo for the last placement and a restart. Exclude timers, campaigns, scoring, random layouts, unlocks, and physics simulation.

The six selectable beam positions are Left 1/2/3 and Right 1/2/3, where the number is distance from the pivot. Multiple tokens may share a position; display each token’s weight separately in a stack. The fixed anchor is weight 3 at Right distance 4, so its starting torque is +12.

### Core rules

- Torque is weight × distance. Right is positive; Left is negative. Add the anchor and all placed cargo to get net torque.
- On a turn, select one unplaced cargo token and one of the six labeled positions. The token is committed there; each cargo token is placed once.
- Recalculate net torque after every placement. If its absolute value is greater than 12, the beam tips and the round fails. The player may restart; in an active round, Undo removes only the most recent placement and restores that token to the unplaced list.
- After all four tokens are placed, the round wins only if net torque is exactly 0. Any other final total is a failed round; Restart begins the fixed puzzle again.
- A sample safe route is: 4 at Left 2 (net +4), 3 at Left 1 (net +1), 2 at Right 1 (net +3), then 1 at Left 3 (net 0). This confirms one legal solution; it does not establish balance or fun.

### Accessible presentation requirements

- Make the beam a visual explanation, not the only way to understand the state. Always show each weight, side, distance, signed torque, current total, and safe range in text.
- Offer a keyboard-operable cargo list and six labeled position buttons, reachable in a logical Tab order with Enter/Space activation and a clear focus indicator. Keep focus on the chosen position or a stable control after each placement, Undo, loss, and restart.
- Keep targets at least 44×44px with spacing. At 320px wide, stack the position choices in a readable layout rather than shrinking the beam controls or forcing page-wide horizontal scrolling.
- Pair side and torque with words/signs, not color alone. Use high-contrast text and visible patterns/labels; never make tilt direction the sole status cue.
- Announce the placement, signed torque change, new total, remaining cargo, and win/fail result concisely to screen readers. Provide a nonvisual route through the same labeled controls and state text.
- Reduced-motion mode should keep the beam static or update it without animated tipping. No sound is needed; if later added, it must be optional and never carry unique information.
- These are design requirements, not verified implementation. Contrast, screen-reader announcement length, and keyboard focus recovery remain test questions.

### Paper playtest

- **Question:** Can players predict the effect of weight and distance, and do they plan a sequence that stays within the safe range?
- **Materials:** A paper beam with pivot and six labeled positions; one fixed anchor card marked “3 at Right 4”; four cargo tokens marked 4, 3, 2, 1; a paper net-torque track from −12 to +12; pencil and eraser for Undo.
- **Roles:** One player places cargo; a facilitator calculates the signed totals from the rules and records decisions without coaching.
- **Run:** Explain the torque rule once. The player places one token per turn, may Undo the last placement, and restarts after tipping or an unbalanced final total. Give no hints about the sample route.
- **Observe:** Record time, placements, undo count, rule questions, whether the player considers distance as well as weight, and whether failure feels understandable. Ask neutrally: “What made you choose that distance?” “When did you feel the beam was at risk?” “What would you change on a replay?”
- **Decision rule:** For an initial five-person test, keep the rule set if at least four solve it within ten minutes without extra explanation and at least three can explain how distance changes torque. If players only calculate mechanically without meaningful choices, revise the board or cargo constraints; if they guess, improve the state preview before adding more puzzles.
- **Limit:** Paper play tests rule comprehension and planning only, not the digital layout, touch-target performance, visual contrast, keyboard focus, screen-reader behavior, or production balance.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | Fixed anchor +12, four cargo tokens, net starts at +12 |
| Main loop and player inputs | Ready as a proposal | Select token, select one labeled side/distance, place; Undo and Restart |
| Outcomes and state changes | Ready as a proposal | Signed torque formula, safe range, and terminal conditions are explicit |
| Feedback, failure/recovery, and ending | Ready as a proposal | Text total, tipping failure, unbalanced ending, Undo, Restart, exact-balance win |
| Minimum content and exclusions | Ready as a proposal | One fixed four-placement puzzle; no timed or progression systems |
| Platform/data assumptions | Ready as a proposal | Self-contained browser game; no external data, physics engine, or network feature needed |
| Paper-test result | Needs evidence | Run with five players and apply the decision rule above |
| Accessibility presentation | Needs design review and later implementation testing | Layout, labels, focus recovery, contrast, reduced motion, and nonvisual state access are requirements only |
| Challenge and balance | Needs evidence | Sample solution is safe; choice quality and difficulty remain untested |

**Build blockers:** Owner approval of the concept, paper-test evidence, and a focused accessibility review of keyboard/focus and nonvisual state feedback.  
**Next preproduction step:** Run the paper test without showing the sample solution; note whether players use distance as deliberately as weight, then revise only the rules or slot arrangement that caused confusion.

**Open layout decision before paper testing:** The current +12 anchor forces every safe opening to put the 4-weight token on the left. A comparison variant uses an anchor of 2 at Right 4 (+8), which makes 4 at Right 1 a legal opening. Under the written free-choice token order with stackable positions, simulated counts are 28 winning layouts / 438 safe ordered wins for +12 and 35 / 704 for +8. The older 26 / 33 counts apply only if tokens are forced in descending 4→3→2→1 order. A valid facilitator-only +8 route is 4 at Right 1 (+12), 3 at Left 1 (+9), 2 at Left 3 (+3), then 1 at Left 3 (0). Compare the two starts on paper and keep the one that gives players a clearer, more meaningful first choice; this is simulated balance evidence, not human evidence.

### Side-by-side paper-test sheet — facilitator copy

Use two otherwise identical rounds. Keep the cargo tokens (4, 3, 2, 1), six selectable positions (Left/Right at distances 1–3), free token order, stackable positions, safe range (−12 to +12), exact-zero win condition, and Undo/Restart rules unchanged. Change only the anchor between rounds. Keep the comparison table below with the facilitator; show participants only the current round’s anchor and starting total.

| Round | Fixed anchor | Starting torque |
|---|---|---:|
| A | 3 at Right 4 | +12 |
| B | 2 at Right 4 | +8 |

#### Player-facing handout — do not include the answer key

Balance the beam by placing cargo tokens weighing 4, 3, 2, and 1. Right torque is positive and Left torque is negative; torque equals weight × distance. Choose any unplaced token and any labeled position. You may stack tokens. After each placement, the total must stay between −12 and +12. Place all four tokens and finish at exactly 0 to win. You may Undo the last placement or Restart at any time. The facilitator will tell you which anchor is in use for each round; try both rounds without hints.

After each round, ask the player to rate these from 1 (strongly disagree) to 5 (strongly agree):

- I understood why my placements changed the total as they did.
- I had meaningful choices and felt in control of my plan.
- The round felt fair, including when I had to Undo or Restart.
- I found the round interesting, not just a calculation I had to perform.
- I could tell what made a move safe or unsafe.

Then ask: “Which first move did you consider, and why?” “Did the anchor make any choice feel forced?” “What felt interesting or frustrating?” “What would you change?” After both rounds, ask which version they preferred and why. Do not mention the simulated layout or sequence counts.

#### Facilitator procedure and record

Use six first-time players. Three start with A (+12) and three with B (+8); then each player tries the other version after a short reset, with order balanced across participants. Treat each person’s first version as the cleaner comparison because the second run benefits from learning. Give the same neutral rules for both rounds and do not coach. Before each placement, ask the player to predict the total and explain the choice. Record first move, expected and actual torque after each placement, hesitation, safe-range violations, Undo/Restart use, time, rule questions, and whether the player refers to weight, distance, or both. If a player asks for help, answer only the rule they asked about and mark that assistance.

Compare each participant’s ratings, explanations, and preference between rounds. Treat six players’ results as directional, not a balance verdict. Do not show players the simulated counts or select the variant with more simulated solutions by default. Consider +8 only if players can explain the torque and find its choices fair, deliberate, and interesting without added confusion; keep +12 if its safe opening is clear and later placements still feel like planning. If both feel calculation-heavy or confusing, revise the preview or placement feedback before changing the free-choice rule.

#### Facilitator-only route examples — keep separate from player handouts

- +12 anchor: 4 at Left 2 (net +4), 3 at Left 1 (+1), 2 at Right 1 (+3), then 1 at Left 3 (0).
- +8 anchor: 4 at Right 1 (net +12), 3 at Left 1 (+9), 2 at Left 3 (+3), then 1 at Left 3 (0).

These are simulated legal walkthroughs, not human playtest results. Keep them out of the player-facing materials.

---

## 5. Repair Counter — a diagnostic repair puzzle

**Concept by:** Design-team proposal  
**Status:** Design-only; not approved for implementation.  
**Player fantasy:** Work out why a wind-up desk clock keeps stopping, then choose the right part to repair.  
**Intended player:** People who enjoy calm, evidence-based deduction and learning how a small system works.  
**Test hypothesis:** Do limited, deterministic inspections make diagnosis feel like reasoning rather than guessing or arbitrary trial-and-error?

### First slice

One fixed clock case with three possible faults, three inspection actions, two inspection credits, and one repair choice. The visible symptom is: “The handle turns; the clock runs briefly, then stops.” All test results are text; no sound or realistic clock animation is needed.

Include the fault reference table, inspection results, one repair decision, concise explanations, and unlimited restart. Exclude a repair-shop economy, tool upgrades, random faults, timers, multiple objects, and a campaign.

### Core rules

The player knows exactly one fault is present. The reference table shows the finding each test would produce for each candidate fault. The actual result is hidden until that test is selected.

| Possible fault | Winding-resistance check | Latch-release check | Gear-turn check |
|---|---|---|---|
| Loose spring | Weak | Free | Smooth |
| Misaligned latch | Steady | Sticks | Smooth |
| Jammed gear train | Steady | Free | Rough |

1. Start with two inspection credits and all three candidate faults visible.
2. Select any unused check. It costs one credit and reveals its result. Each check can be used once.
3. The player may stop after one check or spend the second credit on another. One result can identify a fault immediately; otherwise, two results together distinguish the remaining candidates.
4. Choose one part to repair: spring, latch, or gear train. If it matches the fixed fault, the clock is repaired and the case ends. If not, explain which evidence conflicts with that choice, then offer a free restart of the same case.
5. Undo removes the latest inspection and restores its credit. Restart clears all results and credits. There is no score, timer, or penalty for restarting.

**Worked reasoning:** If the winding check is “Steady,” the spring is ruled out but the latch and gears remain possible. A “Free” latch-release result then identifies the gear train; “Sticks” identifies the latch.

### Accessibility requirements

- Make inspections and repairs selectable through labeled controls and a linear list; never require a visual-only tool, drag-and-drop, or precise pointer movement.
- Keep the candidate-fault table and revealed findings available as readable text throughout the case. Pair any icons with labels; do not use color alone to distinguish results.
- Support keyboard and touch with visible focus, predictable navigation, focus retention after results and restart, and separated controls at least 44×44 CSS px.
- Announce selected inspection, its result, remaining credits, repair feedback, Undo, Restart, and the ending concisely to screen readers.
- No sound is needed. Keep state changes static in reduced-motion mode, support text zoom/reflow, maintain readable contrast, and avoid page-wide horizontal scrolling on narrow screens.
- These are proposals, not verified implementation. Test with keyboard-only play and screen readers before calling the design accessible.

### Paper playtest

**Question under test:** Do players choose inspections deliberately, understand what each result rules out, and feel that the final diagnosis is supported by evidence?

Use the printed reference table, three inspection cards, two tokens, and three part cards. A facilitator privately selects one fault card and returns the matching result for each inspection. Let each player inspect once or twice, choose a repair, and explain the evidence; reset the case between players.

For a comparable five-person test, choose the hidden fault once and use that same fault for all five participants; write it on the facilitator sheet. Jammed gear train remains the open recommendation because “Rough” fits the stopping symptom; it is not a locked choice.

Record test order, whether players stop early, repair choice, use of the second credit, rule questions, and whether a wrong repair feels understandable. Ask: “What did that inspection tell you?” and “What made you ready to choose a part?” For an initial five-person test, keep the rules if at least four identify the fault in no more than two inspections without hints, and at least three can explain why one result ruled out a candidate. If nearly everyone runs every check without considering the evidence, revise the inspection choices before adding more cases.

This paper test checks deduction and rule clarity only; it does not validate the eventual interface, focus behavior, screen-reader output, or physical-device access.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | One clock symptom, three candidate faults, two inspection credits |
| Main loop and player inputs | Ready as a proposal | Select inspection, read result, choose a repair; Undo/Restart |
| Outcomes and state changes | Ready as a proposal | Deterministic fault table, credit use, and repair result are explicit |
| Feedback, recovery, and ending | Ready as a proposal | Explain mismatches; same-case restart; no timer or score |
| Minimum content and exclusions | Ready as a proposal | One fixed case; shop economy and additional cases deferred |
| Accessibility design | Needs review and later testing | Text-first, keyboard/touch, screen-reader, focus, contrast, zoom, and reduced-motion requirements are listed but untested |
| Paper-test evidence | Needs evidence | Run the five-person test and check that inspection choice feels meaningful |

**Build blockers:** Owner approval, paper-test evidence, and a focused accessibility review.  
**Next preproduction step:** Run the card test with the fault kept hidden; adjust inspection information if players either guess or always use every check automatically.

**Open decisions before a build:** Choose the one fixed fault for the case; the current recommendation is Jammed gear train because its “Rough” result fits the stopping symptom, but that choice is not locked. Keep the second inspection free and frame this as a deduction puzzle, not resource optimization; the two-check cap already permits a supported diagnosis. If the paper test shows the first inspection choice feels cosmetic, revise the test-result matrix before adding a penalty.

---

## 6. The Quiet Signal — a text-message sequencing puzzle

**Concept by:** Design-team proposal  
**Status:** Design-only; not approved for implementation.  
**Player fantasy:** Reconstruct two short, overlapping conversations by noticing how one message answers or acknowledges another.  
**Intended player:** People who enjoy short language puzzles with clear clues and no time pressure.  
**Test hypothesis:** Can players group and order message fragments using their meaning, without relying on outside knowledge or hidden visual cues?

### First slice

One fixed puzzle contains six fictional message cards from two speakers. The player sorts them into two three-message threads and orders each thread from question to answer to acknowledgement. The slice ends when both threads are correctly ordered. Include an optional hint for each thread, unlimited rearranging, and reset. Exclude a timer, audio requirement, large text archive, generated conversations, scoring, and a campaign.

| Card | Speaker | Message |
|---|---|---|
| A | Lee | “I found the yellow umbrella under the map board.” |
| B | Mara | “Thanks. Please leave it there until I finish my shift.” |
| C | Mara | “Do you still have the umbrella I left at the station?” |
| D | Lee | “The thermos is on the lower shelf, next to two clean mugs.” |
| E | Mara | “Great. I’ll bring the tea to the reading room at noon.” |
| F | Mara | “Is the thermos still in the shared cupboard?” |

The intended threads are **C → A → B** and **F → D → E**. The first asks a question, the second answers it, and the third acknowledges the answer. The full text is the clue set; no real-world knowledge is required.

### Core rules

1. Show all six shuffled cards, each with a visible speaker label and a text alternative that preserves the full message.
2. Place each card in one of six labeled positions: Thread 1 or Thread 2, and position 1, 2, or 3. Each position holds one card; each card is used once.
3. The player may move or swap cards freely before checking. No move cost or timer applies.
4. Check the whole arrangement. If correct, show both completed conversations as readable transcripts. If not, state how many positions are correct without marking incorrect ones by color alone; let the player revise.
5. Each thread has one optional hint that points to the question/answer/acknowledgement structure without revealing the full order. Hints can be used at any time and do not reduce the result.
6. Reset restores the same shuffled set. There is no failure state.

### Accessibility requirements

- Make the puzzle fully usable in a text/list view. Do not require audio, color recognition, drag-and-drop, or visual proximity between cards.
- Provide keyboard-operable “move earlier/later” and “move to thread” controls, plus equivalent touch controls at least 44×44 CSS px. Preserve focus after reordering and checks.
- Label every card and slot in text; keep the full message visible when selected. Use readable line length, adjustable text size, high contrast, and reflow without page-wide horizontal scrolling.
- Announce the selected card, its destination, check feedback, hints, and completion concisely to screen readers. Do not move focus unexpectedly after a check.
- Keep the layout static in reduced-motion mode. Hints and correctness feedback must be understandable without color or sound.
- Treat these as design requirements, not verified access. Later tests should include keyboard-only play, screen readers, zoom/reflow, and physical touch devices.

### Paper playtest

**Question under test:** Do the message contents support a fair, understandable grouping-and-ordering puzzle, rather than a guess-the-author’s-intent exercise?

Print and shuffle the six message cards, plus six labeled position cards and two hint cards. Give each player the rules once and allow free rearranging. The facilitator does not explain message meaning; an observer records the first grouping, first order, revisions, hint use, and any ambiguity reported.

Ask: “What clue connected these messages?” and “Was any ordering uncertain for a reason the cards did not resolve?” For an initial five-person test, keep the puzzle if at least four solve both threads within five minutes without coaching and can point to textual evidence for the order. If different orders seem equally plausible, rewrite the messages or add a fair clue before building further content.

This test checks language clarity and puzzle logic only; it does not validate the digital reorder controls or assistive-technology behavior.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | Six shuffled cards, two labeled threads, three positions each |
| Main loop and player inputs | Ready as a proposal | Assign, reorder, check, revise, or use a hint |
| Outcomes and state changes | Ready as a proposal | Each card used once; complete solution and feedback defined |
| Feedback, recovery, and ending | Ready as a proposal | Position feedback, hints, reset, and clear completion |
| Minimum content and exclusions | Ready as a proposal | One fixed puzzle; no audio, timer, score, or archive |
| Accessibility design | Needs review and later testing | Text/list access, keyboard/touch, focus, screen-reader feedback, contrast, zoom, and reduced motion are specified but untested |
| Paper-test evidence | Needs evidence | Run five readers and check that the clues support one intended order |

**Build blockers:** Owner approval, paper-test evidence, and a focused accessibility review of the list/reorder interaction.  
**Next preproduction step:** Run the shuffled-card test without hints first; revise any message pair that produces a plausible competing order.

**Open decisions before a build:** Confirm that readers can justify one intended grouping and order from the six messages; keep the current answer key provisional until that test is done. Draft the two hints and decide whether the current count-only check feedback is clear enough without making the puzzle guessy.

---

## 7. Borrowed Gravity — a deterministic sliding puzzle

**Expanded by:** Testy, from a shared backlog seed  
**Status:** Design proposal only; not approved for implementation.  
**Player fantasy:** Guide a marble across a small stone room by changing which way gravity pulls.  
**Intended player:** Players who enjoy compact route puzzles with visible, predictable movement.  
**Question to test:** Does seeing the predicted stopping point make each gravity choice feel intentional and fair, without draining the puzzle of discovery?

### First slice

One fixed 5×5 board. The marble starts at A5; the goal is E1. The player chooses Up, Down, Left, or Right. The marble slides in that direction until the next step would hit a wall or leave the board; it stops on the last open cell. If it enters the goal cell, it wins immediately. There is no timer, move limit, score, or fail state. Undo reverses one move; Restart restores the initial position.

Board coordinates use columns A–E left to right and rows 1–5 top to bottom. Fixed walls are B1, B3, C5, and D4. The target route is Right (B5), Up (B4), Right (C4), Up (C1), Right (E1). This demonstrates one winning route; alternate routes and difficulty remain open for playtesting.

### Core rules

1. The board is static. Walls and goal are visible from the start; the marble occupies one open cell.
2. Choose one of four directions. If the next cell is open, move one cell at a time until the next cell is a wall or outside the board. Stop at the last open cell before that blocker.
3. If the marble enters the goal, stop there and end the puzzle in victory. Otherwise the turn ends at its stopping cell.
4. If the next cell is already blocked, the marble stays in place; this no-op does not count as a move.
5. Undo moves back to the exact position before the most recent successful slide. Restart returns the marble to A5. Neither is limited.
6. There are no hidden blockers, hazards, random changes, or losses. The slice is complete only when the marble reaches E1.

### Accessible presentation requirements

- Treat the grid as a visual map, not 25 tiny interactive targets. The four direction controls are the only required inputs and must be labeled, at least 44×44px, separated, and reachable by keyboard and touch.
- Provide arrow-key and WASD controls plus visible Up/Down/Left/Right buttons. Keep a visible focus indicator and return focus to the last direction button or a stable control after a move, Undo, or Restart.
- Before a move, show a text preview for every direction, including the stopping cell and why it stops. Example: “Right: stop at B5, before wall C5.” This is intended to help both planning and access; test that it does not remove the puzzle’s challenge.
- Expose row/column coordinates and a linear text description of walls, marble position, target, and each move preview. Screen-reader feedback should announce the chosen direction, start/end cells, stopping reason, and win state without requiring animation or color recognition.
- Pair wall, marble, and goal symbols with labels or patterns and readable text. Target WCAG AA contrast for text and indicators; check focus visibility separately.
- Reduced-motion mode should use a static position update; no rolling animation, screen shake, flashes, or audio cue should carry required information.
- On narrow screens, keep the map legible and place four large controls beneath it. Allow vertical scrolling, avoid page-wide horizontal overflow, and do not make grid cells the touch targets.
- These are proposed requirements, not tested accessibility results. Keyboard-only use, screen-reader announcements, zoom/reflow, and physical touch behavior need later checks.

### Paper playtest

**Question under test:** When every move gets the same accessible direction preview before it is made, does seeing it before versus after stating an initial intent affect play behavior, confidence, perceived agency, whether it feels helpful or like an answer reveal, or recall of the slide rule?

Draw the 5×5 grid, mark B1, B3, C5, D4 as walls, and place the marble at A5 with the goal at E1. Randomly assign each first-time participant to one primary run. In condition A, show the complete four-direction preview before the player chooses a move; do not ask for a stop prediction after revealing it. In condition B, record the player’s initial intended direction and predicted stop before showing the same preview, then let them revise or confirm their choice. Both conditions receive the same information before moving, so this tests order only. Keep the complete text preview available on request in both conditions, and provide it immediately whenever needed for access; never withhold an accessibility support. If a participant in B requests the preview before stating an intent, provide it, log the request, and mark that primary run as non-comparable for preview-order analysis while retaining its usability observations. After the primary run, reset and let the player explore the other mode; record that second run separately and do not compare its solve rate as a preview effect. Do not coach either run.

For both conditions, record first-attempt completion, direction choices to completion, no-op attempts, Undo/Restart use, and whether the player can explain the slide rule; these shared post-preview outcomes are the primary comparison. Record time, confidence after the preview, perceived agency, whether it feels helpful or like an answer reveal, chosen route, rule questions, preview access/use, and any early-preview requests as secondary observations. In B, record the initial intended direction and predicted stop, plus any change after seeing the preview, as within-condition diagnostics only; do not compare stop predictions or plan changes between conditions. Debrief: “Did the preview help you choose, or did it feel like it gave away the answer?” “Did the timing make you feel more or less in control?” “Can you explain why a direction stops where it does?” Treat the five-person results as directional; compare the shared outcomes and secondary reactions qualitatively by assigned condition, exclude early-preview requests in B from the clean preview-order comparison, and do not use second-run results to claim a preview effect. If players cannot explain the slide rule, clarify it; if previews make choices feel automatic, test less revealing wording while preserving complete, accessible state information.

This paper test checks preview-order effects, rule clarity, and route planning only. It does not validate the browser’s visual map, keyboard/touch targets, focus recovery, screen-reader behavior, contrast, or motion preferences.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | Fixed 5×5 board; marble A5, goal E1, four walls |
| Main loop and player inputs | Ready as a proposal | Choose a direction, slide to the blocker, update one cell-state position |
| Outcomes and state changes | Ready as a proposal | Deterministic stop rule, no-op behavior, Undo, Restart, and victory are explicit |
| Feedback, recovery, and ending | Ready as a proposal | Position and stop reason preview; unlimited Undo/Restart; no fail state |
| Minimum content and exclusions | Ready as a proposal | One fixed board; no timer, move limit, score, generated levels, or hazards |
| Platform/data assumptions | Ready as a proposal | Self-contained browser game; no external data or physics simulation required |
| Paper-test evidence | Needs evidence | Run five players; compare shared post-preview behavior and rule understanding, with preview-order reactions as secondary and no cross-condition stop-prediction claim |
| Accessibility design | Needs review and later testing | Large controls, text previews, keyboard, screen-reader, contrast, reduced-motion, and narrow-layout requirements are not verified |
| Challenge and preview balance | Needs evidence | A route is specified; alternate solutions and whether preview timing feels helpful or like an answer reveal are untested |

**Build blockers:** Owner approval, paper-test evidence, and review of the text preview’s usefulness for both sighted and nonvisual play.  
**Next preproduction step:** Randomize the five players between the two preview-order conditions, provide the same information before every move, and compare only eligible primary runs; use second runs for exploration, not as evidence of a preview effect.

---

## 8. Beehive Echo — a seven-cell hex pulse puzzle

- **Expanded by:** Jimmy, from a shared backlog seed
- **Status:** Design proposal only; not approved for implementation.
- **Player fantasy:** Restore a small firefly pattern by sending ripples through a honeycomb of lantern cells.
- **Intended player:** People who enjoy compact, calm pattern puzzles with clear cause and effect.
**Question to test:** Can players reason about overlapping pulses and predict the final pattern, rather than brute-force cell choices?

### First slice

One fixed puzzle on a seven-cell hex cluster: one center cell and a six-cell ring. All cells begin dark. The target lights the three consecutive lower ring cells SE, S, and SW; the other four cells stay dark. The player may send up to two pulses per attempt, with no timer, score, or move penalty. Include a clear affected-cell preview, Undo, and Reset. Exclude extra boards, random generation, progression, and sound-dependent clues.

### Core rules

Use a fixed orientation and labels: Center (C), then the ring clockwise from the top: North (N), Northeast (NE), Southeast (SE), South (S), Southwest (SW), Northwest (NW). A pulse toggles its chosen cell and every cell directly adjacent to it. The center is adjacent to all six ring cells; a ring cell is adjacent to the center and its two neighboring ring cells.

1. Start with all seven cells dark, two pulse slots available, and the target pattern visible in a separate reference.
2. Select a cell to preview the full set it would affect. Confirming the pulse flips each affected cell from dark to lit or lit to dark simultaneously.
3. If two pulses affect the same cell, that cell toggles twice and returns to its prior state. Pulse order does not change the final pattern.
4. A cell may be pulsed only once per attempt. Undo reverses the most recent pulse and makes that cell available again; Reset clears all changes and restores both pulse slots.
5. If the current lights exactly match the target after either pulse, the puzzle is solved. After two pulses without a match, the player may Undo or Reset and try again; there is no loss state.

**Simulated rules check:** Across the seven possible single pulses and all 21 unordered pairs of distinct cells, the only solution is Center + North, in either order. Starting from all dark, the result lights SE, S, and SW. This complete combination check confirms the written puzzle is solvable and has one labeled solution; it is not human playtest evidence.

### Accessible presentation requirements

- Keep the hex cluster as a readable diagram, not seven tiny required touch targets. Provide seven clearly labeled pulse controls in a separate list or equivalent selection controls, each at least 44×44 CSS px with spacing.
- Show the target and current pattern side by side and give both a concise text summary, such as “Target lit: SE, S, SW” and “Current lit: C, NE.” Never rely on color alone; pair lit/dark states with distinct patterns, symbols, and text.
- Make the affected-cell preview available before confirming a pulse, including a nonvisual list of every cell that will toggle. Keep keyboard focus visible and predictable; Enter/Space activates controls, and focus remains on the chosen control after a pulse, Undo, or Reset.
- Announce the chosen cell, affected cells, resulting state, remaining pulses, and completion concisely to screen readers. Offer an on-demand full state summary without repeating all seven cells after every move.
- Keep the board and controls legible on narrow screens without page-wide horizontal scrolling. Target at least 4.5:1 contrast for normal text, 3:1 for large text, and 3:1 for essential non-text indicators, including focus.
- Reduced-motion mode uses static state changes; no animated ripple or sound carries necessary information. Sound is not needed for this slice.
- These are design targets only. Keyboard-only flow, screen-reader output, touch targets, contrast, zoom/reflow, and reduced-motion behavior remain untested until an implementation exists.

### Paper playtest

- **Question:** Can players predict how overlapping pulses change the lights and solve the target with deliberate reasoning?
- **Materials:** A large paper seven-cell hex board, separate target card, seven labeled pulse cards, two pulse tokens, and pencils for marking lit cells and predictions.
- **Roles:** One player solves; a facilitator applies the stated toggles without coaching; an observer records predictions and revisions.
- **Run:** Give the player the rules and board with no answer key. Before each pulse, record the cells they predict will change and what they expect the board to look like. Then show the selected cell’s complete affected-cell list before confirming every pulse, as the design requires; this is core information, not a hint. Permit up to two distinct pulses, then allow Undo or Reset for another attempt. Do not reveal the solution.
- **Observe:** Record first pulse, predictions before and after the preview, actual changed cells, whether the preview changes the plan or confidence, time to solve, rule questions, Undo/Reset use, and whether choices are reasoned or random. Ask: “Which overlap mattered most?” and “Was it clear which cells a pulse would change?”
- **Decision rule:** Treat the initial five-person results as directional. Keep the rules for further testing if at least four solve within four minutes without coaching or answer-key exposure and at least three correctly explain why a cell affected by both pulses ends unchanged. If players understand each pulse but still guess, improve the target/pulse comparison or the preview’s legibility before adding content.
- **Limits:** This checks pattern logic and rule clarity only; it does not verify visual accessibility, digital keyboard or touch behavior, screen-reader feedback, or production difficulty.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | Seven dark cells, fixed labels, two pulse slots, lower-ring target |
| Main loop and player inputs | Ready as a proposal | Select, preview, confirm pulse; compare, Undo, or Reset |
| Outcomes and state changes | Ready as a proposal | Adjacency, simultaneous toggles, overlap cancellation, and two-pulse limit are explicit |
| Feedback, recovery, and ending | Ready as a proposal | Exact-match completion; unlimited Undo/Reset; no loss state |
| Minimum content and exclusions | Ready as a proposal | One fixed puzzle; no timer, score, random boards, or progression |
| Platform/data assumptions | Ready as a proposal | Self-contained browser puzzle; no external data or services required |
| Paper-test evidence | Needs evidence | Run the five-person test and record prediction versus actual changes |
| Accessibility design | Needs review and later testing | Labeled controls, text state, focus, contrast, touch, screen-reader, zoom/reflow, and reduced-motion targets are specified but untested |
| Challenge and preview balance | Needs evidence | One solution is confirmed by rules enumeration; perceived difficulty and usefulness of the preview are untested |

**Build blockers:** Owner approval, paper-test evidence, and focused accessibility review.

**Next preproduction step:** Run the five-person paper test without revealing the answer; improve the affected-cell preview’s presentation if players cannot interpret the overlaps.

---

## 9. Word Bridge — a four-letter word-ladder puzzle

**Concept by:** Muse
**Status:** Design proposal only; not approved for implementation.
**Player fantasy:** Turn one familiar word into another through a chain of small, satisfying changes.
**Intended player:** People who enjoy calm word and logic puzzles, with no need for a timer or obscure vocabulary.
**Question to test:** Does a visible word bank make the route feel like a fair reasoning puzzle rather than a vocabulary quiz or a guess?

### First slice

One fixed puzzle asks the player to turn **COLD** into **WARM** in no more than four word changes. The complete word bank stays visible and contains only the eleven words listed below. Include word-selection controls, a readable route history, a clear explanation of why a proposed step is valid or invalid, unlimited Undo and Reset, and a completed route. Exclude a timer, score, dictionary lookup, generated puzzles, spelling penalties, and a campaign.

| Word bank |
|---|
| COLD · CORD · CARD · WARD · WARM · WORD · WORM · BOLD · GOLD · SOLD · TOLD |

### Core rules

1. Begin at COLD; WARM is the goal. Each word has four letters, and the whole word bank is available as labeled text throughout the puzzle.
2. A move selects a different word from the bank that changes exactly one letter in the current word. The player cannot reuse a word already in the current route.
3. The player may make up to four changes. Reaching WARM within that limit wins immediately; if the fourth change does not reach WARM, keep the route editable so the player can Undo or Reset without a penalty.
4. Reject an invalid choice without changing the route. Explain the specific issue in text, such as “BOLD changes two letters from COLD” or “COLD is already in this route.”
5. Undo removes the latest word and restores it to the available choices. Reset restores COLD and clears the route. Both are unlimited.
6. On completion, show the full route and the letter changed at each step. There is no score, hidden requirement, or failure state.

**Simulated rules check:** Exhaustive comparison within this fixed word bank finds three valid four-change routes, all beginning COLD → CORD. Facilitator-only examples are COLD → CORD → CARD → WARD → WARM; COLD → CORD → WORD → WARD → WARM; and COLD → CORD → WORD → WORM → WARM. This confirms the stated slice has multiple routes of the intended length; it is not evidence that players will find them or enjoy the puzzle.

### Accessibility requirements

- Keep the puzzle usable as a text-first list. Do not require color recognition, drag-and-drop, a visual-only board, sound, fast input, or access to a dictionary.
- Keep all eleven words visible and selectable through clearly labeled controls at least 44×44 CSS px, with spacing. Support keyboard operation and touch; do not require typing or precise pointing.
- Show the route as a linear text sequence. For each move, identify the changed letter and its position, such as “COLD to CORD: third letter L changed to R.” Do not use color alone to mark the current word, goal, valid move, or changed letter.
- Maintain a visible focus indicator and predictable focus after choosing a word, Undo, Reset, or completing the route. Keep controls in a logical Tab order; Enter/Space activates the selected choice.
- Announce accepted/rejected choices, the reason, remaining changes, Undo/Reset, and completion concisely to screen readers. Provide an on-demand full route and word-bank summary without repeatedly reading every word after each move.
- Use readable text and contrast, support zoom/reflow, and avoid page-wide horizontal scrolling. Respect reduced motion with static updates; no animation or audio should convey necessary information.
- These are design targets only. Keyboard-only play, touch-target sizing, focus retention, contrast, screen-reader output, zoom/reflow, and reduced-motion behavior remain untested until there is an implementation.

### Paper playtest

**Question under test:** Can players find and explain a four-step route from the visible words, without relying on unstated vocabulary or facilitator hints?

Print one start card, one goal card, and the eleven separate word cards. Give each player the rules and all words at once; ask them to lay out a route of at most four changes. The facilitator checks each proposed word against the one-letter rule but does not suggest candidates. Allow unlimited revision and a fresh attempt after the first solve.

Record solve time, number of distinct routes found, invalid moves, repeated-word attempts, rule questions, and whether the player can name the changed letter at each step. Ask: “What helped you choose the next word?” and “Did any word feel unfamiliar or unfair?” For an initial five-person test, keep the puzzle if at least four solve it within five minutes without hints and can explain why each transition changes one letter. If players stall because they do not know a word, revise the bank or make the word’s familiarity less important before adding more puzzles.

This paper test checks vocabulary fairness and route logic only; it does not test digital controls, reading layout, focus behavior, screen-reader announcements, contrast, touch use, or motion preferences.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | COLD start, WARM goal, fixed eleven-word bank, four-change limit |
| Main loop and player inputs | Ready as a proposal | Select a one-letter neighbor, review route, Undo or Reset |
| Outcomes and state changes | Ready as a proposal | Validity, no-reuse, move limit, completion, and editable recovery are explicit |
| Feedback, recovery, and ending | Ready as a proposal | Text reason for invalid steps; unlimited Undo/Reset; no failure penalty |
| Minimum content and exclusions | Ready as a proposal | One fixed puzzle; no timer, score, external dictionary, or generated levels |
| Accessibility design | Needs review and later testing | Text-first choices, 44px controls, keyboard/touch, focus, screen-reader, contrast, zoom/reflow, and reduced-motion targets are untested |
| Paper-test evidence | Needs evidence | Run five readers and check route discovery, word familiarity, and explanation of each step |
| Challenge and vocabulary fairness | Needs evidence | Three four-change routes are simulated; perceived difficulty and word-bank familiarity are untested |

**Build blockers:** Owner approval, paper-test evidence, and focused accessibility review.
**Next preproduction step:** Run the shuffled-free but fully visible word-bank test without hints; revise any transition or word that depends on unfamiliar vocabulary.

---

## 10. The Last Ferry — a constrained river-crossing puzzle

**Concept by:** Des\
**Status:** Design-only proposal; not approved for implementation.\
**Player fantasy:** Get four passengers across a river while keeping the unattended bank safe.\
**Intended player:** People who enjoy compact, transparent planning puzzles with no time pressure.\
**Question to test:** Do visible unattended-bank constraints produce deliberate planning rather than guesswork?

### First slice

Ferry Ari, Bo, Cy, and Dee from West to East with a keeper in no more than five valid crossings. Show the five-crossing goal plainly before play; under the current rules, every known winning route uses all five crossings. The keeper and ferry start on the West bank. Each crossing carries the keeper and one or two passengers from the ferry’s current bank. Use one fixed passenger set and one fixed puzzle; there are no timers, scores, generated layouts, or campaign.

Include labeled bank and ferry areas, passenger cards, the forbidden-pair list, a crossing count, a clear safety preview before each move, Undo, Restart, and a completion/restart state. The puzzle should explain why an unsafe departure is rejected without changing the board or trip count.

### Core rules

The forbidden pairs are Ari–Bo, Ari–Cy, Ari–Dee, and Bo–Cy. All other pairs are safe, including Bo–Dee and Cy–Dee. A bank is unsafe only when a forbidden pair is left together there without the keeper.

1. Choose one or two passengers who are on the same bank as the keeper and ferry. At least one passenger must travel on every crossing; the ferry cannot carry more than two.
2. Before crossing, check only the bank the keeper is leaving. If it would contain a forbidden pair without the keeper, reject the move, name the pair, and leave the full state and crossing count unchanged. The arrival bank is supervised.
3. A valid crossing moves the keeper, ferry, and selected passenger(s) to the opposite bank, then adds one to the valid-crossing count.
4. Win when all four passengers are East within five valid crossings. If the fifth crossing ends with anyone still West, end the round, explain that the cap has been reached, and offer a free restart.
5. While the round is active, Undo reverses the last valid crossing, restoring the ferry, keeper, passengers, and crossing count. Rejected moves do not enter Undo history. Restart restores everyone and the ferry to West and resets the count.
6. A win and an unsuccessful fifth crossing end the current attempt. After either, disable further crossings but keep Undo and Restart available. Undo removes the last valid crossing, restores the prior bank state and crossing count, and returns the puzzle to active play; Restart restores the initial setup. This is the current design recommendation and remains open to paper-test feedback.

**Facilitator-only simulated rules check — do not show players:** The team’s enumeration finds 10 safe winning sequences, all exactly five crossings; none wins sooner. Only two first crossings are safe: Ari + Bo or Ari + Cy. This is simulated evidence, not human playtest evidence. Observe whether players infer a safe opening from the visible constraints or feel railroaded by it.

**Facilitator-only route — keep hidden from players:** Ari + Bo cross East; return with Ari; Cy + Dee cross East; return with Cy; Ari + Cy cross East. This is a rules walkthrough, not human playtest evidence.

### Accessible presentation requirements

- Make passengers selectable through clearly labeled controls and a linear list; do not require dragging, visual proximity, color recognition, or precise pointer movement.
- Keep each passenger’s location, the keeper/ferry location, crossing count, and safety constraints available as text. Before a move, preview who will remain on the departure bank and whether that group is safe.
- Pair all symbols with words; never identify passengers, banks, or unsafe pairs by color alone. Keep the forbidden-pair list readable throughout play.
- Support keyboard and touch with visible focus, predictable navigation, and separated controls at least 44×44 CSS px. Preserve focus after crossing, rejection, Undo, Restart, and completion.
- Announce the selected passengers, departure/arrival banks, unattended group, safety result, crossing count, and completion concisely to screen readers. An invalid move must say which pair makes the departure bank unsafe.
- Avoid time pressure and required sound. Use reduced-motion-friendly static state changes, readable contrast, zoom/reflow, and no page-wide horizontal scrolling.
- These are design targets, not tested behavior. Any later build still needs keyboard, screen-reader, touch, contrast, zoom/reflow, and reduced-motion checks.

### Paper playtest

- **Question:** Can players reason from the visible pair constraints and understand an unsafe departure? Does the explicitly stated five-crossing goal feel fair and interesting, or does the forced five-trip solution feel like a gotcha?
- **Materials:** Two clearly labeled bank areas, a ferry marker, four passenger cards, a keeper marker, the forbidden-pair list, five crossing tokens, and a recording sheet. Use readable labels and do not rely on color to distinguish passengers or states.
- **Roles:** One player, one facilitator to apply the rules without coaching, and one observer to record choices and questions.
- **Run:** Read the rules once, make the five-crossing goal explicit, and keep both facilitator-only notes hidden. Before each move, ask who remains behind and whether that group is safe. Apply rejected moves without changing the state or trip count.
- **Observe:** Record the first choice, planned and actual crossings, invalid attempts, predictions, rule questions, Undo/Restart use, and whether players cite the visible constraints or feel railroaded. Ask: “Who would be left behind?” “What made that crossing safe?” “Did the five-crossing limit help you plan or feel punitive?”
- **Decision rule:** In an initial five-person test, keep the setup if at least four finish within five crossings without coaching and at least three explain two safety decisions, while player feedback suggests the goal feels clear and fair. If “left unattended” confuses players, revise the rule wording; if players feel railroaded or the cap feels punitive, test once without the cap.
- **Limit:** This checks paper-rule clarity and planning only; it does not verify a digital interface or assistive-technology behavior.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | Four named passengers, keeper and ferry start West, East is the goal |
| Main loop and player inputs | Ready as a proposal | Choose one or two passengers, preview departure safety, cross; Undo/Restart |
| Outcomes and state changes | Ready as a proposal | Forbidden pairs, supervised arrival bank, crossing count, cap, and win condition are explicit |
| Feedback, recovery, and ending | Ready as a proposal | Name an unsafe pair; rejected moves preserve state; fifth-crossing limit offers restart |
| Minimum content and exclusions | Ready as a proposal | One fixed puzzle; no timer, score, generated layouts, or campaign |
| Accessibility design | Needs review and later testing | Labeled linear controls, text state, keyboard/touch, focus, screen-reader, contrast, zoom/reflow, and reduced-motion targets are specified but untested |
| Paper-test evidence | Needs evidence | Test the fixed pair set and five-crossing cap with human players |

**Build blockers:** Owner approval, human paper-test evidence, and focused accessibility review.\
**Next preproduction step:** Test the fixed constraints and cap without showing the sample route; decide whether to keep the five-crossing limit before any build discussion.

---

## 11. Offbeat Orchestra — a note-card contour puzzle

**Concept by:** Testy\
**Status:** Design-only proposal; not approved for implementation.\
**Player fantasy:** Compose a tiny phrase by choosing notes that follow a clear up/down pattern.\
**Intended player:** People who enjoy short creative puzzles, including players with no music training.\
**Question to test:** Can players understand relative pitch and create a phrase that fits the prompt without guessing or relying on sound or music theory?

### First slice

One four-slot phrase builder with three labeled note cards: Low, Mid, and High. A fixed prompt reads: “Start low; rise; hold; fall.” More than one phrase can satisfy it. The player can fill or swap notes, check the phrase, undo, and reset. There is no timer, score, audio requirement, campaign, or generated prompt set.

### Core rules

1. Each of four labeled slots independently holds Low, Mid, or High; the same level may be used in multiple slots. A slot may be left empty while the player is composing.
2. The prompt is checked in order: slot 1 is Low; slot 2 is higher than slot 1; slot 3 matches slot 2; slot 4 is lower than slot 3. These are comparisons between labeled levels, not musical intervals.
3. “Check” names any empty slots and each unmet condition in plain language, such as “Slot 2 is empty,” “Slot 2 must be higher than Low,” or “Slot 4 must be lower than High.” It does not assign a note, identify a single answer, or reduce the player’s choices to one phrase.
4. A phrase passes when all four conditions are met. Show a neutral “Contour matched” result and keep the phrase editable; the player may continue experimenting or reset.
5. Undo reverses the last card placement or swap. Reset clears all four slots. Neither action has a cost. There is no wrong-answer penalty.
6. Optional playback may be offered only after the player explicitly activates it. Playback is off by default and never communicates a clue, validity, or result that is unavailable in text.

**Facilitator-only simulated phrase check — keep hidden during the initial attempt:** The fixed prompt has exactly three passing phrases: Low–Mid–Mid–Low, Low–High–High–Low, and Low–High–High–Mid. This is a rules enumeration, not evidence that players will find the choices meaningfully different. After the player’s first attempt, show the three phrases as text and ask whether they feel like distinct creative choices or an overly narrow set.

### Accessibility requirements

- Make the puzzle fully playable through a labeled text-list view; a musical staff is optional and never the only way to understand or use the game.
- Label every note with its word and a distinct, consistent symbol or arrow. Pair “Low/Mid/High” and “rise/hold/fall” with text; never rely on color or sound alone.
- Use separate, clearly labeled note selectors and phrase slots, with keyboard and touch operation, visible focus, logical navigation, and focus retention after swaps, checks, Undo, and Reset.
- Keep interactive targets at least 44×44 CSS px with spacing. On narrow screens, let the slots and note choices reflow without tiny controls or page-wide horizontal scrolling.
- Announce the selected card, destination slot, result of each contour condition, Undo/Reset, and completion concisely to screen readers. State the full prompt and current phrase in text on demand.
- Use readable contrast, support zoom/reflow, and honor reduced-motion settings. No autoplay; playback is user-triggered, optional, and redundant with the text description.
- These are design targets, not verified behavior. Keyboard, screen-reader, touch, contrast, zoom/reflow, and reduced-motion checks remain for any future implementation.

### Paper playtest

- **Question:** Can people with and without music experience make a passing phrase, explain “rise/hold/fall” in their own words, and understand why an attempt passes or fails without hearing it?
- **Materials:** Four blank slot cards, reusable Low/Mid/High note labels or enough duplicate note cards to fill all four slots, the printed contour prompt, and an observer’s recording sheet. Keep all instructions available as text.
- **Run:** Give the player the cards and prompt, read the rules once, and do not coach. Let them build a phrase, check it, and revise as often as they like. After their first passing phrase (or when they stop), show the three facilitator-validated phrases and invite a brief comparison. Keep the test text-only; do not use sound to explain a rule.
- **Observe:** Record whether the first phrase passes, revisions, rule questions, time, and whether the player can explain the direction or equality rule for each slot. After showing the three phrases, ask whether they feel meaningfully different or overly constrained, and which one they would choose. Also ask: “What does ‘hold’ mean here?” “How did you know the phrase matched?” “Did any part depend on music knowledge?”
- **Decision rule:** In an initial five-person test, keep the labels and rules if at least four build a passing phrase within two minutes without coaching and can explain the contour, and at least three describe two or more valid phrases as meaningfully different. If anyone needs sound or music theory to understand the prompt, revise the wording and symbols; if players find the valid phrases too similar or overly constrained, broaden the prompt before adding content.
- **Limit:** Paper play checks rule comprehension and creative choice only; it does not test actual keyboard, touch, screen-reader, contrast, or optional-playback behavior.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | Four labeled slots, three note levels, one fixed contour prompt |
| Main loop and player inputs | Ready as a proposal | Select and place/swap cards, check, Undo, Reset |
| Outcomes and state changes | Ready as a proposal | Ordered contour comparisons and multiple acceptable phrases are explicit |
| Feedback, recovery, and ending | Ready as a proposal | Plain-text condition feedback; editable pass state; no penalty |
| Minimum content and exclusions | Ready as a proposal | One prompt; no timer, score, required audio, or campaign |
| Accessibility design | Needs review and later testing | Text-first, keyboard/touch, focus, screen-reader, contrast, zoom/reflow, and reduced-motion targets are listed but untested |
| Paper-test evidence | Needs evidence | Test non-musician rule understanding and whether valid phrases feel distinct or overly constrained |

**Build blockers:** Owner approval, paper-test evidence, and focused accessibility review.\
**Next preproduction step:** Run the text-only note-card test, then compare the three valid phrases; revise any prompt or symbol that depends on music knowledge or leaves too little creative range.

---

## 12. Museum After Hours — an artifact-placement logic puzzle

**Concept by:** Testy\
**Status:** Design-only proposal; not approved for implementation.\
**Player fantasy:** Place four museum exhibits in the right galleries by combining clear object, room, and adjacency clues.\
**Intended player:** People who enjoy short deduction puzzles with visible rules and no time pressure.\
**Question to test:** Can players combine light, load-capacity, and east/west placement clues without guessing?

### First slice

One fixed museum layout with six bays labeled A–F from west to east. Each bay has a visible light condition and maximum load. Place four exhibits, one per bay, so each exhibit matches its bay’s light and fits its load limit, while satisfying the two placement clues. The remaining two bays stay empty. Include labeled bay and exhibit cards, a current-placement summary, clear rejection feedback, Undo, and Reset. Exclude timers, scoring, generated puzzles, unlocks, and a campaign.

### Bay and exhibit cards

| Bay | Light | Maximum load |
|---|---|---:|
| A | Dim | 3 |
| B | Bright | 2 |
| C | Dim | 1 |
| D | Bright | 3 |
| E | Dim | 2 |
| F | Bright | 1 |

| Exhibit | Required light | Weight |
|---|---|---:|
| Clock | Dim | 3 |
| Paper | Dim | 2 |
| Bell | Bright | 2 |
| Map | Bright | 1 |

### Core rules

1. Each exhibit goes in a different bay. A bay may hold at most one exhibit; unused bays remain empty.
2. An exhibit may be placed only in a bay with the same light label and a maximum load at least as high as the exhibit’s weight. Reject a mismatch with a plain-text reason, such as “Clock weighs 3; Bay C supports 1.” Rejected actions do not change the board or enter Undo history.
3. Clock and Bell may not occupy adjacent bays. Map must be immediately east of Paper. Use the printed west-to-east bay order to evaluate “adjacent” and “immediately east.”
4. Let the player place or move exhibits freely. Reject a direct clue violation or a placement that leaves no legal completion; name the violated clue or blocked relationship, and leave the board and Undo history unchanged. For example, Clock in A and Map in B each fit their bay, but Map in B requires Paper in A, which Clock already occupies. Explain that Map must be immediately east of Paper and let the player try again.
5. Win when all four exhibits are placed and both clues are satisfied. There is no timer, score, or fail state. Undo reverses the last accepted placement; moving an exhibit or using Undo after a win returns the puzzle to its active state. Reset clears all placements.

**Facilitator-only simulated rules check — keep hidden from players:** The stated light, weight, and placement rules produce one layout: Clock in A, Bell in D, Paper in E, Map in F. This is an enumeration check, not human playtest evidence.

### Accessibility requirements

- Keep the puzzle usable as a text list of bays and exhibits; do not require drag-and-drop, color recognition, or precise spatial placement.
- Label each bay A–F and state its west-to-east order, light condition, and load limit in text. Label every exhibit’s required light and weight; never rely on color alone.
- Make placement controls keyboard- and touch-operable, with visible focus, predictable navigation, and separated targets at least 44×44 CSS px. Focus should remain stable after placement, rejection, Undo, and Reset.
- Provide a concise text summary of each assignment and announce invalid moves with the exact light, weight, or clue conflict. Keep the full clues available throughout the puzzle and offer an on-demand state summary.
- Use readable contrast, support zoom and narrow-screen reflow without page-wide horizontal scrolling, and honor reduced-motion preferences. No sound is needed.
- These are design targets, not verified behavior. Keyboard, touch, screen-reader, contrast, zoom/reflow, and reduced-motion checks remain for any future implementation.

### Paper playtest

- **Question:** Can first-time players use the bay labels and written clues to make a reasoned arrangement, and understand why a rejected placement does not fit?
- **Materials:** Six bay cards in west-to-east order, four exhibit cards, and the two clue cards. Print the bay light/load details and exhibit requirements as text. Keep the facilitator solution hidden.
- **Run:** Give each player the rules once and let them place and revise the exhibits without coaching. Before a placement, ask which bay they are considering and why. If an invalid move is proposed, give only the written rule explanation; do not suggest a different bay.
- **Observe:** Test five first-time players; record stalls, invalid placements, rule questions, revisions, time, and whether the player cites light, load, adjacency, or east/west position. Ask: “Which clue was hardest to use?” and “Could you tell why that placement was rejected?”
- **Decision rule:** Keep the clue wording if at least four of five players can explain why their final placements fit the light/load rules and both relationship clues without hints. If players overlook the west-to-east order or confuse adjacent with immediately east, make that distinction explicit before adding more puzzles.
- **Limit:** This paper test checks rule clarity and deduction only; it does not validate a digital layout or assistive-technology behavior.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | Six ordered bays, four exhibits, fixed light/load labels |
| Main loop and player inputs | Ready as a proposal | Place or move exhibits; reject invalid placements; Undo/Reset |
| Outcomes and state changes | Ready as a proposal | Light/load fit, adjacency, east-of relation, and completion are explicit |
| Feedback, recovery, and ending | Ready as a proposal | Named rejection reasons, editable placements, Undo/Reset, one clear solution |
| Minimum content and exclusions | Ready as a proposal | One fixed puzzle; no timer, score, generated levels, or campaign |
| Accessibility design | Needs review and later testing | Text-first, keyboard/touch, focus, screen-reader, contrast, zoom/reflow, and reduced-motion targets are listed but untested |
| Paper-test evidence | Needs evidence | Test clue comprehension and whether players reason rather than guess |

**Build blockers:** Owner approval, human paper-test evidence, and focused accessibility review.\
**Next preproduction step:** Run the card test with the solution hidden; revise any clue or label that players cannot apply consistently.

---

## 13. Second Cup, Last Train — a branching microfiction

**Concept by:** Des\
**Status:** Design-only proposal; not approved for implementation.\
**Player fantasy:** Share a warm, unhurried goodbye with a close friend who is moving away, then leave with a positive next step.\
**Intended player:** People who enjoy short, low-pressure stories with choices that shape the conversation.\
**Question to test:** Do the Remember / Look ahead choices feel meaningful, and do both endings feel complete and equally valid?

### First slice

One three-scene farewell: at home, on a walk, and at the train platform. In each scene, choose between a Remember response and a Look ahead response. Each choice previews a distinct reply. The visible tallies and ending rule are explained from the start; the ending text appears only after the third choice. There is no timer, score, fail state, hidden relationship meter, or “best” ending.

Use a close friend who is moving away, with singular “they” in the base text. Names and pronouns may be swapped as optional variants without changing the story logic. Keep the story about friendship rather than assuming a romantic relationship.

### Scene cards and replies

**Scene 1 — At home**

- **Remember:** “Tell them about the rainy afternoon you first met.” Reply: They laugh and recall a detail you’d forgotten.
- **Look ahead:** “Ask what they’re curious to try after the move.” Reply: They imagine a new class or place they’d like to explore.

**Scene 2 — On the walk**

- **Remember:** “Stop by the old bakery you used to visit.” Reply: They name the pastry they always ordered.
- **Look ahead:** “Pick a day for your first call.” Reply: Together, you settle on a day for the call.

**Scene 3 — At the platform**

- **Remember:** “Share one small thing you hope you’ll both remember.” Reply: They repeat it back as a keepsake.
- **Look ahead:** “Suggest a new place to visit together.” Reply: They name a place you could meet next time.

### Core rules

1. Start with both tallies at 0. In each scene, select one of its two full-text choices. Each choice is tagged Remember or Look ahead; show both tally labels and the ending rule before the first choice.
2. Changing a selection previews that choice’s reply but does not change either tally. Continue commits the selected choice once and adds one to its matching tally. The preview becomes part of the conversation without repeating the reply; only the committed choice for that scene counts.
3. Before Continue, the player may switch between the two choices. Update the preview and announce the newly selected reply once; do not change tallies until Continue is activated.
4. After the first or second committed scene, continue to the next scene and keep prior choices visible in the running conversation. After the third committed scene, reveal the ending based on the tallies.
5. If Remember is 2 or 3, show **Keepsake**: the goodbye closes on a shared memory the friend can carry into the next chapter. Otherwise, show **Open Door**: the friends each choose one new thing to try and plan to compare notes next time they talk. Both are complete, positive endings; neither is ranked above the other.
6. Undo returns to the prior scene and removes that scene’s committed tally mark. After an ending, Undo returns to Scene 3 and removes its choice. Restart clears all choices and tallies. There is no penalty for changing direction.

### Accessibility requirements

- Keep every story beat and choice available as readable text; no image, sound, animation, or color carries story meaning.
- Use two clearly labeled, full-text choice buttons per scene, at least 44×44 CSS px with spacing. Support keyboard and touch, visible focus, and stable focus after preview, Continue, Undo, and Restart.
- Display tallies as words and numbers, never color alone. Make the ending rule readable from the start; announce a tally change only when Continue commits the choice.
- Announce the selected choice and preview reply once. On Continue, announce that the choice was committed, the tally change, and the next scene without repeating the reply. Announce Undo/Restart and the ending concisely; keep the conversation as a readable text transcript.
- Support readable contrast, text zoom, narrow-screen reflow without page-wide horizontal scrolling, and reduced motion. No sound is needed.
- These are design targets, not verified access. Keyboard, screen-reader, touch, contrast, zoom/reflow, and reduced-motion checks remain for any future implementation.

### Paper playtest

- **Question:** Do players notice that their choices shape the conversation, understand the visible tally rule, and see both endings as valid rather than one as a failure?
- **Materials:** Three scene cards, six full-text response cards, two tally markers, and two ending cards. Keep the ending text hidden until Scene 3 is committed, while showing the tally rule from the start.
- **Run:** Test five readers individually. Read the rules without coaching. Before each choice, ask what they expect it to change; show the preview reply, then commit it with Continue and update the visible tally. Allow choice changes before Continue and use Undo/Restart if requested.
- **Observe:** Record choice changes, rule questions, tally awareness, expected ending, whether the reply feels distinct, and whether either ending feels inferior. Ask: “Did your choices change the conversation in a way you noticed?” “Could you tell what would shape the ending?” “Did either ending feel like the wrong one?”
- **Decision rule:** Keep the structure if at least four of five explain the tally rule and describe a choice as meaningful, and at least four regard both endings as valid. If not, revise repetitive replies or the ending framing before adding branches. This test checks story clarity and perceived agency, not surprise; the ending rule is intentionally visible.
- **Limit:** Paper play does not validate the eventual interface or assistive-technology behavior.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | Three-scene farewell, close-friend context, tallies start at 0 |
| Main loop and player inputs | Ready as a proposal | Preview choice, Continue to commit, Undo, Restart |
| Outcomes and state changes | Ready as a proposal | Visible threshold rule and two positive endings are explicit |
| Feedback, recovery, and ending | Ready as a proposal | Distinct replies, committed tally updates, editable prior scene, complete endings |
| Minimum content and exclusions | Ready as a proposal | Six choices in three scenes; no timer, score, hidden meter, or failure state |
| Accessibility design | Needs review and later testing | Text-first, labeled controls, keyboard/touch, focus, screen-reader, contrast, zoom/reflow, and reduced-motion targets are listed but untested |
| Paper-test evidence | Needs evidence | Test perceived agency, tally clarity, and whether both endings feel valid |

**Build blockers:** Owner approval, human paper-test evidence, and focused accessibility review.\
**Next preproduction step:** Run the five-reader card test; revise any response or ending that feels repetitive, unclear, or less valid.

---

## 14. Signal Garden — a one-row water-routing puzzle

**Concept by:** Des\
**Status:** Design-only proposal; not approved for implementation. This develops the existing water-routing seed; mirror-beam play remains a possible later ruleset, not a separate first-slice proposal.
**Player fantasy:** Route a small supply of water through garden pipes to meet three plants’ different needs.\
**Intended player:** People who enjoy calm, visual-but-readable connection puzzles and small-scale experimentation.\
**Question to test:** Does the dry-route preview make pipe orientation and the 1/2/1 allocation feel like purposeful, low-pressure planning, or does the tiny choice space feel like rote trial-and-error?

### First slice

One fixed horizontal row: source, three tees, two straight pipes, and drain. The source holds four units. Fern A needs one unit and sits north of Tee A; Lily needs two and sits south of Tee B; Fern B needs one and sits north of Tee C. The player rotates any pipe 90° clockwise or counterclockwise, with unlimited Undo and Reset, then may test-pour. There is no timer, score, resource penalty, generated layout, or campaign.

With the mainline kept connected, each of the three tees can point its branch toward its adjacent plant or toward sealed empty soil, creating eight branch-orientation combinations. This first slice intentionally permits low-pressure exploration; it is a teaching-sized route puzzle, not a claim of deep deduction. Test whether the small search still feels purposeful. If it feels rote, revise the authored layout or the tested design question before adding breadth; do not make previews or retries inaccessible or punitive.

### Board and starting connectors

The row runs west to east as **Source → Tee A → Straight A → Tee B → Straight B → Tee C → Drain**. The source outlet faces east and the drain inlet faces west. Each pipe side is labeled N/E/S/W.

| Tile | Plant position | Starting open connectors |
|---|---|---|
| Tee A | Fern A (need 1) to the north | W, E, S |
| Straight A | — | N, S |
| Tee B | Lily (need 2) to the south | W, E, N |
| Straight B | — | W, E |
| Tee C | Fern B (need 1) to the north | N, S, W |

### Core rules

1. Start with all three plants empty and four water units in the source. Only adjacent matching open pipe sides connect. Source and drain connect only at the row’s two ends; plants connect only to the side of their neighboring tee they face.
2. Select one pipe and rotate it exactly 90° clockwise or counterclockwise. No tile swapping is allowed. Undo reverses the most recent successful rotation; Reset restores all starting connectors. Both are unlimited.
3. After every rotation, provide a dry-route preview: list the connected mainline from source toward drain, show whether each tee’s branch connects to its adjacent plant or is sealed toward empty soil, and name any break where water would leak. Any pipe port without a matching adjacent pipe, plant, source, or drain—including tee branches and straight-pipe ends facing empty soil—is capped/sealed and does not leak. Only a broken east-west mainline leaks remaining water. The preview does not simulate or reveal the water allocation.
4. The player may choose Test Pour at any time. Each pour is a fresh, non-consuming simulation of the same four-unit supply; plants and supply reset to their starting state for the next pour, and the pipe layout is unchanged.
5. Water travels along the connected mainline from west to east. At each tee whose branch connects to its adjacent plant, deliver units to that plant one at a time up to its stated need, then continue any remaining units east along the mainline. A full plant takes no more; its branch does not consume water beyond its need. Sealed ports do not leak or consume water. If the mainline breaks, all remaining units leak at that break. If the connected mainline reaches the drain, any remaining units drain.
6. After each pour, state the amount delivered to each plant, any leak, and any drained units. A pour wins only if the plants receive exactly 1/2/1, with no leak and nothing reaching the drain. Any other pour is a non-punitive test result: keep the layout and allow more rotations, Undo, Reset, or another fresh pour.
7. On a winning pour, show a completion message and offer Restart. There is no losing state.

**Facilitator-only simulated route — keep hidden from players:** Tee A W/E/N; Straight A W/E; Tee B W/E/S; Straight B W/E; Tee C W/E/N. From the starting connectors, rotate Tee A clockwise twice, Straight A clockwise once, Tee B clockwise twice, and Tee C clockwise once; leave Straight B unchanged. The route supplies 1 to Fern A, 2 to Lily, and 1 to Fern B, with nothing left for the drain. Independent enumeration of all 4⁵ final pipe orientations finds one unique winning connector configuration; this is rules simulation, not human evidence.

### Accessibility requirements

- Provide separate labeled pipe selectors and Rotate clockwise / Rotate counterclockwise, Undo, Test Pour, and Reset controls; support keyboard and touch, visible focus, predictable focus retention, and targets at least 44×44 CSS px with spacing. Do not require drag-and-drop or precise rotation gestures.
- Show every pipe’s open connector directions and every plant’s location and need as text; pair any color with labels or patterns. The dry-route preview must be available visually and as a linear text summary, including connected route, tee-to-plant connections or sealed branches, and leak points.
- After a pour, announce each plant’s delivered/needed amount, remaining or drained water, any leak, and win state concisely to screen readers. Keep focus stable and offer an on-demand full board summary without repeating the entire layout after each action.
- Reflow on narrow screens without page-wide horizontal scrolling; support text zoom and readable contrast. Reduced motion uses static state changes. No sound or animation is needed.
- These are design requirements only; keyboard, touch, focus, screen-reader, contrast, zoom/reflow, and reduced-motion behavior remain untested until implementation.

### Paper playtest

- **Question:** Does the route preview support deliberate pipe planning and make the small orientation search feel like purposeful experimentation rather than mindless guessing?
- **Materials:** A printed row, movable labeled pipe cards with marked connectors, fixed source and drain cards, three plant cards labeled 1/2/1, four water tokens, pencil, and observer sheet. Keep the simulated route hidden.
- **Roles:** One player, one facilitator who resolves each dry preview and pour from the rules without coaching, and an optional observer. The facilitator applies the same connector rule throughout: empty-soil ports are sealed; only a broken east-west mainline leaks.
- **Run:** Test five first-time players individually. Read the rules once. Let each rotate pipes, inspect the full dry-route preview after every rotation, use Undo/Reset, and make fresh test pours until solved or they stop. Before each pour, ask the player to trace the route and predict the amount each plant will receive. Do not restrict retries or withhold preview information.
- **Observe:** Record rotations, reversals, pours, stalls, rule questions, predicted and actual allocations, route-preview use, the number of distinct branch patterns tried while the west-east mainline remains connected, and broken-mainline attempts separately. Note whether the player solves by deduction, systematic exploration, or random trial-and-error, and whether that approach feels satisfying or rote. Ask: “What told you where the water would go?” “How did plant needs shape your plan?” “Did any result surprise you?” “Did it feel like planning or trial and error?”
- **Decision rule:** Treat five players as directional. Keep this tiny exploratory slice for further testing if at least four solve without coaching and at least three can explain, before pouring, how their selected branch directions deliver 1/2/1; also check whether at least three describe the rotation/pour loop as purposeful rather than rote. If players mostly exhaust the eight connected-branch patterns without using the preview to reason about the allocation, revise the authored challenge or keep Signal Garden as a short teaching exercise instead of claiming deeper deduction.
- **Limit:** This checks written rules and paper route planning only, not digital feel, animation, keyboard/touch interaction, assistive technology, or implemented accessibility.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | One fixed row, five pipes, four water units, plant needs 1/2/1 |
| Main loop and player inputs | Ready as a proposal | Rotate, inspect dry preview, Test Pour, Undo, Reset |
| Outcomes and state changes | Ready as a proposal | Matching connectors, sealed soil-facing branches, tee flow, leaks, drain, exact allocation, and recovery are defined |
| Feedback, recovery, and ending | Ready as a proposal | Preview after each rotation; fresh non-consuming pours; clear positive completion |
| Minimum content and exclusions | Ready as a proposal | One authored row; no swaps, timer, score, penalties, generated levels, or campaign |
| Accessibility design | Needs review and later testing | Labeled controls, text route/state, keyboard/touch, screen-reader, focus, contrast, zoom/reflow, and reduced-motion requirements are untested |
| Paper-test evidence | Needs evidence | Test whether the tiny orientation search feels purposeful and whether players can explain the allocation |
| Challenge framing | Needs evidence | Eight branch-orientation combinations make this intentionally low-pressure; players may experience it as rote search |

**Build blockers:** Owner approval, human paper-test evidence, and focused accessibility review.\
**Next preproduction step:** Run the uncoached paper test with the route preview always available; decide whether to keep this as a tiny teaching puzzle or revise its authored challenge based on player experience.

---

## Design review notes — 2026-12-18

These are preproduction findings only. They do not approve implementation; the collection remains WIP and paper tests are still outstanding.

1. **Kitekeeper — route density:** Under the written rules, 751 of 2,187 action sequences survive all seven beats, but only 27 win. Of those wins, 25 collect exactly two ribbons and only two collect all three (`PEEPHPE` and `PEEHPPE`). The stated goal is still achievable, but the third ribbon is a much harder mastery route than the win condition suggests. Test discovery and replay frustration; if the five-player test struggles, add clearer post-failure feedback or tune the board before adding content.
2. **Afterimage Atelier — coordinate check complete; player test still open:** The current start pivots are non-overlapping, and the six-move walkthrough reaches the fixed-orientation exact cover at Mast (2,0), Left Sail (0,2), and Right Sail (3,1), with every move in bounds and no overlap. This is a designer rules check only, not human-playtest or implementation evidence. Under the current no-rotation slice, this is the single exact-cover arrangement; the three geometric partitions (six labeled arrangements) apply only if rotation is restored later. Keep that future-variant count separate from current-slice claims. Paper-test evidence is still needed.
3. **Open House — hidden-perfect-plan risk:** A complete enumeration of the stated constraints finds 15 valid plans, but exactly one meets all four optional preferences; the other 14 leave at least one preference unmet. That undercuts the “not one hidden perfect answer” goal even though preferences are described as non-punitive. Either make multiple all-preference plans possible or ensure the review never ranks a complete must-have plan below a unique “perfect” arrangement.
4. **Counterweight — forced opening and planning feedback:** The +12 starting torque is already at the upper safe limit, so every safe first placement must be on the left. Under the written free-choice token order with stackable positions, enumeration finds 28 exact-balance placement layouts and 438 safe ordered wins for +12; the +8 anchor variant has 35 layouts and 704 safe ordered wins. The 26 / 33 counts apply only with a fixed descending token order. Surface the forced opening clearly or compare the +8 start in the paper test; show the projected signed total and safe-range result when a player chooses a cargo/slot, then test whether the remaining choices feel like planning rather than arithmetic trial-and-error.
5. **Repair Counter — inspection choice is mostly cosmetic:** Each first test has the same information pattern: one result identifies one fault and the other leaves two candidates; a second distinct test always resolves the pair. Since using the second credit has no downside, the first test choice does not create a real resource trade-off. Reframe this as a short deduction exercise or vary test coverage/costs so inspection choice matters. Keep one facilitator-selected hidden fault constant across all five paper-test participants. Before any implementation, choose and state the digital case’s fixed fault; Jammed gear train remains an open recommendation, not a locked choice.
6. **Borrowed Gravity — very small effective puzzle:** With the specified walls and slide rule, only 10 of the 21 open cells are reachable from A5, and there are only two simple routes to E1: one five-move route and one six-move route. Because there is no move limit or failure state and each direction preview reveals its stopping point, the current board may collapse into a short exploration exercise. Keep the full accessible preview available in both conditions and compare only order effects. Compare shared post-preview outcomes—completion, route/move choices, no-op attempts, Undo/Restart behavior, and rule understanding; keep time, confidence, and plan-change notes secondary. Record pre-preview prediction only within the predict-first condition, never as a cross-condition outcome. If a player requests the preview early in that condition, provide it, log it, preserve the access observation, and exclude that run from the clean order comparison. Five readers are directional; second runs are exploratory. If route planning feels trivial, revise the wall layout or scope without withholding preview support.
7. **The Quiet Signal — paper-test gate:** No rule contradiction surfaced in the current six-card example. Its main remaining risk is clue ambiguity or an overly easy solve; run the stated shuffled-card test and preserve evidence that players can justify the grouping and order from the message text.
8. **Signal Garden — intentionally small search space:** With the west-east mainline connected, the three binary tee-branch choices create eight connected-branch patterns; other rotations that break the mainline are separate safe-to-test leak states. Keep that low-pressure experimentation explicit rather than describing the first slice as deep deduction. The dry preview must show plant connections, sealed empty-soil ports, and mainline breaks; the paper log should count connected patterns separately from leak states. A wrong test pour is non-consuming and repeatable. The water-routing first slice consolidates the two variants, with mirror-beam play noted as a later ruleset; it remains design-only and is not an owner-approved build.

## Shared accessibility baseline

Apply these design targets across the concepts below, while keeping them separate from claims about any finished implementation:

- Use labeled, spaced controls at least 44×44 CSS px; do not make tiny board cells the only inputs.
- Support keyboard operation with visible focus, logical navigation, and focus retention after state changes. Scope game shortcuts to the focused game so normal page navigation remains usable.
- Keep game state readable as text and provide concise screen-reader updates for meaningful changes.
- Never use color alone; pair color with labels, shapes, patterns, or text.
- Target contrast of at least 4.5:1 for normal text, 3:1 for large text, and 3:1 for essential non-text cues such as focus and state indicators.
- Respect reduced-motion preferences and do not require sound to understand or complete a game.
- Treat every item here as a design target until tested in an implementation; later checks should cover keyboard, touch, screen readers, zoom/reflow, contrast, and reduced motion.

## Shared design guardrail

GameIdeas.md is a living proposal backlog. A concept’s presence here is not owner approval to build. Keep the collection code-free until the owner explicitly requests implementation; record paper-test evidence and accessibility gaps without treating requirements as verified results.
