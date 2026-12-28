import { GAMEPLAY_CONFIG } from '../config/gameplay';
import { rng } from '../core/rng';
import { endIfBankrupt, type GameState } from '../state/game-state';
import type { System } from '../sim/context';

/** Resolves plant breakdowns before the daily processing step. */
export const incidentsSystem: System = (state: GameState, context) => {
  if (state.endReason !== null) return state;
  const c = GAMEPLAY_CONFIG;

  if (state.plantDownDays > 0) {
    return { ...state, plantDownDays: state.plantDownDays - 1 };
  }

  if (rng(context.seed, 'incidents', context.tick, 0) < c.breakdownProbabilityPerDay) {
    return endIfBankrupt({
      ...state,
      plantDownDays: c.breakdownDurationDays,
      breakdownCount: state.breakdownCount + 1,
      cashUsd: state.cashUsd - c.breakdownRepairCostUsd,
    });
  }

  return state;
};
