import type { GameState } from '../state/game-state';
import { createTickContext, type TickContext } from './context';
import { runPipeline } from '../systems/pipeline';

export { createTickContext, type TickContext };

export function applyTick(
  state: GameState,
  context: TickContext = createTickContext(state),
): GameState {
  return runPipeline(state, context);
}
