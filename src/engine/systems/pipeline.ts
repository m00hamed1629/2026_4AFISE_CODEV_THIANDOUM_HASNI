import type { GameState } from '../state/game-state';
import type { System, TickContext } from '../sim/context';

const clockSystem: System = (state: GameState): GameState => ({
  ...state,
  tick: state.tick + 1,
});

// M1 no-op placeholders. They keep a stable pipeline shape for M2+ systems.
const noop: System = (state: GameState): GameState => state;

export const economySystem: System = noop;
export const eventsSystem: System = noop;

export const PIPELINE: readonly System[] = [economySystem, eventsSystem, clockSystem];

export function runPipeline(state: GameState, context: TickContext): GameState {
  return PIPELINE.reduce((current, system) => system(current, context), state);
}
