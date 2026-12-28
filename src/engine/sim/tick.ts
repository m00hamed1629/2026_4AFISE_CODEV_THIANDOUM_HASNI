import type { GameState } from '../state/game-state';
import { createTickContext, type TickContext } from './context';
import { runPipeline } from '../systems/pipeline';

export { createTickContext, type TickContext };

export function applyTick(
  state: GameState,
  context: TickContext = createTickContext(state),
): GameState {
  if (state.endReason !== null) return state;
  return runPipeline(state, context);
}
