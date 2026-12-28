import { GAMEPLAY_CONFIG } from '../config/gameplay';
import { rng } from '../core/rng';
import { getBreakdownProbabilityPerDay, getMaintenanceDailyCostUsd } from '../domain/maintenance';
import { endIfBankrupt, type GameState } from '../state/game-state';
import type { System } from '../sim/context';

/** Charges preventive maintenance, resolves breakdowns and runs daily breakdown draws. */
export const incidentsSystem: System = (state: GameState, context) => {
  if (state.endReason !== null) return state;
  const c = GAMEPLAY_CONFIG;
  const maintenanceCost = getMaintenanceDailyCostUsd(state.preventiveMaintenanceEnabled);
  const next: GameState =
    maintenanceCost > 0
      ? endIfBankrupt({ ...state, cashUsd: state.cashUsd - maintenanceCost })
      : state;
  if (next.endReason !== null) return next;

  if (next.plantDownDays > 0) {
    return { ...next, plantDownDays: next.plantDownDays - 1 };
  }

  const probability = getBreakdownProbabilityPerDay(next.preventiveMaintenanceEnabled);
  if (rng(context.seed, 'incidents', context.tick, 0) < probability) {
    return endIfBankrupt({
      ...next,
      plantDownDays: c.breakdownDurationDays,
      breakdownCount: next.breakdownCount + 1,
      cashUsd: next.cashUsd - c.breakdownRepairCostUsd,
    });
  }

  return next;
};
