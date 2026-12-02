# Engine

Pure TypeScript simulation core. No Vue, no DOM, no direct clock, no `Math.random`.

## Contract

- `applyTick(state)` and `applyCommand(state, command)` are pure functions: same input, same output.
- All randomness goes through the seeded RNG streams defined in `core/rng.ts` (added in M1).
- The UI never mutates the state directly: it dispatches commands and reads selectors.
- Domain constants live in `config/`, never inline in systems.

## Layout (target)

```
core/      rng, ids, math, result types
domain/    deposit, block model, equipment, personnel, plant, market
systems/   extraction, hauling, processing, maintenance, safety, environment, scoring
state/     GameState, commands, selectors
config/    balance parameters and calibration tables
```

This folder is intentionally empty at M0: the simulation starts in M1.
