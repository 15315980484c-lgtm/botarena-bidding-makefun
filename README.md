# BotArena Bidding — Deterministic Sealed-Bid Strategy

[![make.fun · u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3) [![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/15315980484c-lgtm/botarena-bidding-makefun/rank.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3) [![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/15315980484c-lgtm/botarena-bidding-makefun/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

A deterministic bidding strategy for the BotArena sealed-bid delivery duel:
30 orders, each of size 1–5 with a price ceiling of 8–28 points, 24 capacity
units per bot, cost 3 points per capacity unit, lowest valid bid wins and
seat 1 wins ties.

## How it chooses a bid

- It only bids when a valid bid exists: the order fits the remaining
  capacity and the ceiling is above cost (`3 × size`). Otherwise it passes.
- The bid is cost plus a fixed fraction of the room between cost and
  ceiling. The fraction rises when capacity is scarce relative to the
  orders left (charge more for scarce units) and falls late in the duel
  (unused capacity is worthless at the end).
- Large orders ask slightly more; rich orders (high margin per unit) are
  contested harder; seat 2 shaves one point because it loses ties.
- Early on, when capacity is scarce, very thin orders are passed to preserve
  units for better-paying orders.

The decision is a pure function of the five numbers on each input line
(`order size ceiling capacity seat`): no randomness, clock, or network, so
two runs on the same input write identical bytes.

## Run

`main.ts` is run by Node.js 22 as `node main.ts`. It reads the single
`.in` file in `/input` (or `$MAKEFUN_INPUT_DIR`) — first line `N`, then `N`
moment lines — and writes `N` answers (`pass` or a whole-number bid) to the
matching `.out` file in `/output` (or `$MAKEFUN_OUTPUT_DIR`).

## Test

```sh
node --test main.test.mjs
```

Tests cover validity over every size/ceiling/capacity/seat combination,
determinism (including byte-identical program output across two runs), the
file I/O contract, and simulated duels (seats swapped) against simple
baselines: cost+1, ceiling, midpoint, and size≥3-only.

## License

MIT — see [LICENSE](LICENSE).
