import { GAME_CONFIG } from '../config/constants';
import type { System, TickContext } from '../sim/context';
import type { GameState } from '../state/game-state';
import { incidentsSystem } from './incidents';
import { operationsSystem } from './operations';
import { safetySystem } from './safety';

const clockSystem: System = (state: GameState): GameState => {
  if (state.endReason !== null) return state;
  const tick = state.tick + 1;
  return {
    ...state,
    tick,
    blocksExtractedToday: 0,
    endReason: tick >= GAME_CONFIG.campaignDays ? 'campaign_complete' : null,
  };
};

export const PIPELINE: readonly System[] = [
  incidentsSystem,
  safetySystem,
  operationsSystem,
  clockSystem,
];

export function runPipeline(state: GameState, context: TickContext): GameState {
  return PIPELINE.reduce((current, system) => system(current, context), state);
}
