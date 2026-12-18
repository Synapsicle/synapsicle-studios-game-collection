# Velvet Market

A standalone, non-timed merchant strategy game built with vanilla HTML, CSS, and JavaScript. It uses no external libraries, remote assets, or network services.

## Play

Open `index.html` in a modern browser. The six customers arrive in a fixed order on every run. Read the clue, choose a product and price band, and optionally check **Buy one extra unit before opening**. Buying costs coins immediately; unsold inventory stays on the shelf. Then open the stall to see whether the customer buys.

Each customer names a preferred good and an affordable price ceiling. A sale happens only when you have stock of that good and charge at or below the ceiling. Matching the customer's exact ceiling earns one reputation; a sale below the ceiling earns no reputation. A missed sale costs one reputation. The market prices are:

| Good | Unit cost | Bargain | Fair | Premium |
| --- | ---: | ---: | ---: | ---: |
| Linen | 2 | 3 | 5 | 7 |
| Tea | 3 | 4 | 6 | 8 |
| Spice | 4 | 6 | 8 | 10 |

Start with 12 coins, no stock, and 2 reputation. Your net profit is sale revenue minus all stock purchases made during the week. To win, finish all six days with at least **8 net profit** and **3 reputation**. Otherwise the week ends in defeat. Use the recap to review each day's result; the restart button begins a clean, identical week.

The customer deck is fixed and exposed in `game.js` so runs are reproducible. A keyboard can operate all controls; product, price, and restock controls have visible labels and focus styles.

## Checks

Run these commands from this directory:

```sh
node test-game.js
node --check game.js
```
