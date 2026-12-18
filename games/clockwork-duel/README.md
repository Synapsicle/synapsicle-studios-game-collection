# Clockwork Duel

A self-contained, turn-based tactical card duel made with vanilla HTML, CSS, and JavaScript. No external assets, libraries, services, or network requests are used.

## Play

Open `index.html` in a modern browser. Read the current telegraph and choose one of the three action cards; click a card or use **1** (Strike), **2** (Guard), and **3** (Feint). The keys work when the page is focused outside an input. Defeat all five increasingly durable automatons before your 42 hull is depleted. Each intermediate win restores up to 6 hull and 1 focus; the final win ends the circuit without recovery. Restart is available after a win or loss, and the footer restart also works mid-duel.

## Tactical rules

- **Strike:** 8 damage plus 2 for each focus (up to 3), then spends all focus. Against **Windup**, it deals 5 extra damage and interrupts the attack. Against **Brace**, the automaton absorbs 4 damage.
- **Guard:** adds 8 guard, up to 12, and 1 focus. Guard absorbs incoming damage before hull and unused guard carries forward.
- **Feint:** deals 3 damage and gains 1 focus. Against **Lunge**, it evades the attack and ripostes for 3 extra damage. Against **Brace**, it ignores the armor, dealing 8 total, and gains 2 focus.
- **Windup** deals 12 damage, **Lunge** 8, and **Sweep** 6. Brace does not attack. Enemy telegraph patterns are fixed and repeat, so observe, plan, and adapt.

Field notes in the game explain the counters and action values. Health meters and round/bout status are announced with semantic labels and a live status region; all action controls are keyboard accessible.

## Tests

From this directory, run:

```sh
node test-game.js
node --check game.js
```
