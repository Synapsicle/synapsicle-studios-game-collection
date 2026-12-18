# Game Ideas — Design-Only Handoff

**Status:** living proposal backlog; no concept has owner approval for a build. This document contains design material only; no game code or project implementation has been created. The collection’s settled direction is HTML, CSS, and JavaScript, with mechanics and controls preserved through any future visual polish.
**Collection QA:** WIP. See `STATUS.md` for current release gates; this ideas file does not change them.

## Quick pick

- **Kitekeeper** is the better first paper test if the team wants to find out whether a short turn-based puzzle offers meaningful planning without twitch timing.
- **Afterimage Atelier** is the better first paper test if the team wants a tactile spatial puzzle with a strong visual reveal and very small content scope.

The other complete proposals in the current slate are Open House, Counterweight, Repair Counter, The Quiet Signal, and Borrowed Gravity. Hold off on adding more concepts until the team has paper-test evidence from this slate.

Both need paper-test evidence before a build decision. Accessibility details below are design requirements, not verified implementation.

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
- **Debrief:** “Which wind changed your plan most?” “When did the line feel at risk?” “Was any outcome surprising?”
- **Observe:** Record predicted versus actual state, rule questions, pauses, failures, action changes on replay, and whether reasons cite visible wind, ribbon, dock, or hazard constraints. Count a choice as reasoned only when the player names a relevant visible clue before the action resolves.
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
**Question to test:** Can players predict how rigid pieces combine and find a satisfying solution without brute-forcing rotations?

### First slice

One self-contained 5×5 shadow screen with a visible sailboat silhouette and three movable cutouts. The pieces begin on the board in a specified, non-overlapping layout; the player selects one through a labeled piece button, then moves it one cell at a time or rotates it by quarter-turns around its marked pivot. The slice ends when the shadow exactly matches the target. There is no timer or fail state.

Include one target, three pieces, clear missing/extra-cell feedback, unlimited undo/reset, and the completed “Curtain up” state. Exclude a level campaign, score, timer, story branches, and level editor.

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
3. Move it one cell at a time, or rotate it 90° clockwise around its marked pivot; the pivot stays on its current cell.
4. Reject a move if any piece would leave the board or overlap another piece. Pieces may sit on non-target cells while the player solves the puzzle. Explain a rejected move by naming the blocking piece or board edge and the affected cell.
5. Show uncovered target cells with a dashed outline and extra shadow cells with diagonal hatching. Also state in text how many target cells remain uncovered and whether extra shadow cells are present.
6. Undo removes the last successful move or rotation; rejected actions do not enter the undo history. Reset restores all three starting pivots and clears the history. Both are unlimited.
7. When all nine target cells, and no other cells, are covered, show “Curtain up” and the completed silhouette. If the player undoes a move after winning, remove the completion state and resume the puzzle; the winning move may be undone.

### Accessible presentation requirements

- Keep the scene calm and static; reduced-motion turns off celebratory movement without hiding state changes.
- Provide separate, labeled Select Mast / Select Left Sail / Select Right Sail buttons and Move Up / Down / Left / Right, Rotate, Undo, and Reset controls; every control is at least 44×44px with spacing. Tab order: the three piece selectors, four move controls, Rotate, Undo, then Reset; Enter/Space activates the focused control. When a piece selector has focus and its piece is selected, arrow keys also move that piece one cell at a time while focus stays on the selector; Tab/Shift+Tab can then switch pieces or reach action buttons. Do not require dragging or tapping a small board cell. Invalid moves do not change the board.
- On the narrowest supported screen, keep the 5×5 grid legible without forcing tiny controls; offer labeled controls alongside the visual grid rather than requiring precise dragging.
- Announce the selected piece, its grid position, rotation, invalid-move reason, uncovered target count, and completion in text. Use shape/line patterns as well as color.
- Preserve focus on the active action after redraws; make the active piece visually distinct with a non-color cue. If Undo becomes disabled after removing the last history item, move focus to the selected-piece selector (or the first selector if none is active). After Reset, focus the programmatically focusable puzzle heading; after a win, focus the programmatically focusable completion heading.
- Target WCAG 2.2 AA text contrast: at least 4.5:1 for normal text and 3:1 for large text. Test the active-piece, target/mismatch, and keyboard-focus indicators in the chosen palette.
- Also check at least 3:1 contrast for essential non-text cues, especially focus indicators and the active piece, target outline, and mismatch patterns; text contrast alone does not cover these.
- Offer an on-demand, structured text summary of the target and current piece positions/orientations, plus the uncovered/extra-cell counts. Keep live announcements concise rather than repeating all 25 cells after every move.
- No sound is needed. If added later, make it optional and keep all puzzle state and feedback available visually and in text.
- Review status: proposal-level only. No implementation, contrast, keyboard, touch, screen-reader, or reduced-motion behavior has been verified; those remain checks for any future build.

### Paper playtest

- **Question:** Can players plan a composition from the target and pieces instead of relying on random rotations?
- **Materials:** Hand-drawn 5×5 grid, target card, three paper cutouts, pencil, and optional timer. Keep the solution pivots hidden from players.
- **Designer-only simulated walkthrough (not human playtest evidence; do not show the solution to players):** Starting at the listed pivots, move Right Sail down once, Left Sail down once, Mast right twice, then Left Sail up twice. The final pivots are Right Sail (3,1), Left Sail (0,2), and Mast (2,0). The pieces stay inside the grid, do not overlap, and exactly cover the target. Keyboard-path storyboard: Tab to Select Right Sail, Enter, Arrow Down; Shift+Tab to Select Left Sail, Enter, Arrow Down; Shift+Tab to Select Mast, Enter, Arrow Right twice; Tab to Select Left Sail, Enter, Arrow Up twice. Under the proposed rule that focus stays on the selector during arrow movement, this reaches the same exact cover without dragging. After Reset, selecting Right Sail and pressing Arrow Right once is rejected because its cell at (4,1) would leave the board at (5,1); the board and Undo history stay unchanged, and text status names the edge. For the input-flow spot check, rotate Left Sail once at its start position, then Undo; the shape returns to its start and Undo history clears. This route incorporates the coordinate correction from the accessibility review. These are designer-only simulations, not human playtest evidence or verification of actual keyboard, touch, focus, screen-reader, or contrast behavior.
- **Roles:** One facilitator reads the rules only; one observer records moves. Test five players one at a time without coaching.
- **Run:** Let each player solve once. Ask them to say what they expect before each move or rotation. Record time, reversals, invalid placements, stalls, and whether they notice missing/extra-cell feedback.
- **Debrief:** “Which move changed your plan?” “What did the preview tell you?” “When did you feel sure you were closer?”
- **Decision rule:** Keep the loop if at least 4 of 5 finish within four minutes and can explain the effect of most moves. If players mostly rotate at random, improve the preview or feedback before adding scenes.
- **Limit:** This checks rule comprehension and spatial reasoning, not touch targets, digital focus, screen-reader behavior, or visual polish.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | One 5×5 sailboat target and three pieces |
| Main loop and player inputs | Ready as a proposal | Select, move, rotate, compare; undo/reset |
| Outcomes and state changes | Ready as a proposal | Boundaries, overlap, exact shadow match defined |
| Feedback, restart, and ending | Ready as a proposal | Missing/extra cells, unlimited reset, clear ending |
| Minimum content and exclusions | Ready as a proposal | One puzzle; no timer, score, or campaign |
| Platform and accessibility assumptions | Needs design review | Browser puzzle; keyboard, 44px controls, screen-reader feedback, and reduced motion to validate |
| Paper-test result | Needs evidence | Run five-player test and observe whether planning beats trial-and-error |

**Build blocker:** Owner approval and paper-test evidence.  
**Next step:** Run the five-player paper test; revise the preview or the sailboat piece layout if players rely on random rotations.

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

---

## Backlog seeds — not yet scoped
These are one-line seeds for a future preproduction pass, not build-ready concepts:

- **Beehive Echo:** Flip hex cells to send pulses through neighboring cells and match a target pattern in a limited number of moves. Risk: cause and effect may feel opaque without a clear preview and undo.
- **Museum After Hours:** Place artifacts on a compact grid to satisfy adjacency, light, and weight clues. Risk: generated puzzle ambiguity; handcrafted levels and solver checks would be needed.
- **Offbeat Orchestra:** Arrange note-shape cards into a short phrase to match a visual contour clue, with optional playback after each edit. Risk: music knowledge or hearing could gate play, so make every clue and result visual/textual, offer undo, and never require audio or timing.
- **Lantern Courier:** Connect glowing lanterns to route parcels through a night market before dawn. Pair color with distinct shapes or patterns; sound should stay optional.
- **Signal Garden — mirror-beam variant:** Rotate mirror tiles to guide a beam through a greenhouse, waking plants in the right order. A move preview and undo would keep it fair.
- **Signal Garden — water-routing variant (Des):** Rotate or swap a few pipe tiles to water plants with different needs across a compact authored plot. Test whether route planning feels satisfying; keep it untimed, undoable, and playable by keyboard or touch, with labeled patterns and text status rather than color alone.
- **Pocket Courier (Des):** Plan a route across one small neighborhood map to deliver three parcels around a marked road closure. Test whether planning feels clever rather than fiddly; keep it untimed, editable by keyboard and touch, with route preview, undo, large targets, high contrast, and text/icon road rules.
- **Last Ferry:** Move passengers across a river while respecting each traveler’s crossing constraints. Short handcrafted levels would make the rules testable.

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

**Question under test:** Can players predict the marble’s stopping point, choose a route using the fixed obstacles, and understand the move preview?

Draw the 5×5 grid, mark B1, B3, C5, D4 as walls, and place the marble at A5 with the goal at E1. One player chooses directions; a facilitator moves the token exactly by the slide rule. Before each move, ask the player to predict the stopping cell. Give them the four text previews as printed cards for a second run; do not coach either run.

Record predicted versus actual stops, no-op attempts, chosen route, time, rule questions, preview use, and whether the player says the route felt like planning or guessing. Debrief: “Which blocker changed your route?” “Did the preview help you plan or give too much away?” “Was any stop surprising?” For an initial five-person test, keep the rule if at least four reach E1 within ten directional choices without extra rule explanations and at least four correctly predict most stops. If they reach the goal but cannot explain the slide rule, clarify it; if previews make choices feel automatic, reduce their detail while preserving a full nonvisual description.

This paper test checks rule clarity and route planning only. It does not validate the browser’s visual map, keyboard/touch targets, focus recovery, screen-reader behavior, contrast, or motion preferences.

### Build-readiness

| Criterion | Status | Evidence or remaining decision |
|---|---|---|
| First scene and starting state | Ready as a proposal | Fixed 5×5 board; marble A5, goal E1, four walls |
| Main loop and player inputs | Ready as a proposal | Choose a direction, slide to the blocker, update one cell-state position |
| Outcomes and state changes | Ready as a proposal | Deterministic stop rule, no-op behavior, Undo, Restart, and victory are explicit |
| Feedback, recovery, and ending | Ready as a proposal | Position and stop reason preview; unlimited Undo/Restart; no fail state |
| Minimum content and exclusions | Ready as a proposal | One fixed board; no timer, move limit, score, generated levels, or hazards |
| Platform/data assumptions | Ready as a proposal | Self-contained browser game; no external data or physics simulation required |
| Paper-test evidence | Needs evidence | Run five players and compare predicted versus actual stopping cells |
| Accessibility design | Needs review and later testing | Large controls, text previews, keyboard, screen-reader, contrast, reduced-motion, and narrow-layout requirements are not verified |
| Challenge and preview balance | Needs evidence | A route is specified; alternate solutions and preview usefulness are untested |

**Build blockers:** Owner approval, paper-test evidence, and review of the text preview’s usefulness for both sighted and nonvisual play.  
**Next preproduction step:** Run the paper test twice per player—first without previews, then with the direction summaries—and compare prediction errors and perceived challenge.

---

## Design review notes — 2026-12-18

These are preproduction findings only. They do not approve implementation; the collection remains WIP and paper tests are still outstanding.

1. **Kitekeeper — route density:** Under the written rules, 751 of 2,187 action sequences survive all seven beats, but only 27 win. Of those wins, 25 collect exactly two ribbons and only two collect all three (`PEEPHPE` and `PEEHPPE`). The stated goal is still achievable, but the third ribbon is a much harder mastery route than the win condition suggests. Test discovery and replay frustration; if the five-player test struggles, add clearer post-failure feedback or tune the board before adding content.
2. **Afterimage Atelier — coordinate check complete; player test still open:** The current start pivots are non-overlapping, and the updated six-move walkthrough (Right Sail down once; Left Sail down once; Mast right twice; Left Sail up twice) reaches the exact-cover solution at Mast (2,0), Left Sail (0,2), and Right Sail (3,1) without leaving the board or overlapping. This is a designer rules check only, not human-playtest or implementation evidence. The target has three geometric exact-cover partitions when the two congruent sail shapes are interchangeable, or six labeled arrangements when Left and Right Sail are distinct; accept any valid cover and keep the solution key hidden from players. Paper-test evidence is still needed.
3. **Open House — hidden-perfect-plan risk:** A complete enumeration of the stated constraints finds 15 valid plans, but exactly one meets all four optional preferences; the other 14 leave at least one preference unmet. That undercuts the “not one hidden perfect answer” goal even though preferences are described as non-punitive. Either make multiple all-preference plans possible or ensure the review never ranks a complete must-have plan below a unique “perfect” arrangement.
4. **Counterweight — forced opening and planning feedback:** The +12 starting torque is already at the upper safe limit, so every safe first placement must be on the left. Enumeration finds 28 winning cargo layouts and 438 safe winning placement orders, so there is variety after that forced opening. Surface the forced opening clearly or change the starting offset if it is not intentional; show the projected signed total and safe-range result when a player chooses a cargo/slot, then test whether the remaining choices feel like planning rather than arithmetic trial-and-error.
5. **Repair Counter — inspection choice is mostly cosmetic:** Each first test has the same information pattern: one result identifies one fault and the other leaves two candidates; a second distinct test always resolves the pair. Since using the second credit has no downside, the first test choice does not create a real resource trade-off. Reframe this as a short deduction exercise or vary test coverage/costs so inspection choice matters. Also name the fixed fault for the digital case; the paper-test facilitator’s secret fault card does not specify which answer the shipped case uses.
6. **Borrowed Gravity — very small effective puzzle:** With the specified walls and slide rule, only 10 of the 21 open cells are reachable from A5, and there are only two simple routes to E1: one five-move route and one six-move route. Because there is no move limit or failure state and each direction preview reveals its stopping point, the current board may collapse into a short exploration exercise. Test the preview-free version first; if it feels trivial, revise the wall layout to create more meaningful route choices, or reduce the board to match its true scope.
7. **The Quiet Signal — paper-test gate:** No rule contradiction surfaced in the current six-card example. Its main remaining risk is clue ambiguity or an overly easy solve; run the stated shuffled-card test and preserve evidence that players can justify the grouping and order from the message text.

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
