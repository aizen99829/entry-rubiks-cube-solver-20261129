# Rubik's Cube Solver

[![make.fun](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/aizen99829/entry-rubiks-cube-solver-20261129/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/aizen99829/entry-rubiks-cube-solver-01-run-20261129/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

A 3x3x3 Rubik's Cube solver in plain Node.js — no dependencies.

## How it works

Two-phase search (Kociemba-style IDA*): phase 1 orients all pieces and puts the
middle-slice edges into the middle slice; phase 2 solves the rest using only
U, D, and half turns of R, L, F, B. Pruning tables (corner twist, combined edge
flip + slice position, corner/edge permutation) are built at startup by
breadth-first search. Typical solutions are 20–25 moves and take well under a
second after the one-time table build.

## Usage

```sh
node solve.js            # smoke check: solves a built-in example, prints moves, exits 0
node solve.js cube.txt   # solve the 54-letter state in cube.txt
node solve.js <54 chars> # solve the state given directly
```

Input state: 54 letters, faces in order U R F D L B, 9 stickers each. Any six
distinct letters work — a face is identified by its centre sticker, so
`UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB` (solved) and colour
letters such as `WWWWWWWWWRRRRRRRRRGGGGGGGGGYYYYYYYYYOOOOOOOOOBBBBBBBBB`
are both accepted. The program validates the state (9 stickers per face,
corner/edge parity, twist and flip sums) and refuses states no real cube can
reach.

Output: one line of space-separated Singmaster moves, e.g. `R U R' U'`.
Applying those moves to the input state solves the cube.

## Files

- `solve.js` — the solver (entrypoint)
- `index.js`, `main.js` — thin entrypoint aliases for `solve.js`
- `test.js` — local checks: move-group identities, hand-computed single-move
  states, and 40 random scrambles solved and verified

## License

MIT — see `LICENSE`.
