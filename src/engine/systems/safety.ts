import { GAMEPLAY_CONFIG } from '../config/gameplay';
import { rng } from '../core/rng';
import { computeIncidentProbability, getSafetyBudgetOption } from '../domain/safety';
import { endIfBankrupt, type GameState } from '../state/game-state';
import type { System } from '../sim/context';

/** Daily safety prevention cost and incident risk based on extraction pace. */
export const safetySystem: System = (state: GameState, context): GameState => {
  if (state.endReason !== null) return state;
  const c = GAMEPLAY_CONFIG;
  const option = getSafetyBudgetOption(state.safetyBudgetLevel);
  let next: GameState = {
    ...state,
    cashUsd: state.cashUsd - option.dailyCostUsd,
  };

  const probability = computeIncidentProbability(
    state.blocksExtractedToday,
    state.safetyBudgetLevel,
  );
  if (probability > 0 && rng(context.seed, 'safety', context.tick, 0) < probability) {
    next = {
      ...next,
      incidentCount: next.incidentCount + 1,
      cashUsd: next.cashUsd - c.incidentCostUsd,
    };
  }

  return endIfBankrupt(next);
};
