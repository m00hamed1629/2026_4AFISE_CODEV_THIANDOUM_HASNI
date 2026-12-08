import type { GameState } from '../state/game-state';

export interface TickContext {
  readonly tick: number;
  readonly seed: number;
}

export type System = (state: GameState, context: TickContext) => GameState;

export function createTickContext(state: GameState): TickContext {
  return {
    tick: state.tick,
    seed: state.seed,
  };
}
