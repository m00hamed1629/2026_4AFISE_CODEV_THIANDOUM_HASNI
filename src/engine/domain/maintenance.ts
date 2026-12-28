/** Preventive maintenance helpers (pure). Provisional game calibration. */
import { GAMEPLAY_CONFIG } from '../config/gameplay';

export function getMaintenanceDailyCostUsd(enabled: boolean): number {
  return enabled ? GAMEPLAY_CONFIG.preventiveMaintenanceCostUsdPerDay : 0;
}

export function getBreakdownProbabilityPerDay(enabled: boolean): number {
  const c = GAMEPLAY_CONFIG;
  const multiplier = enabled ? 1 - c.preventiveMaintenanceBreakdownReduction : 1;
  return c.breakdownProbabilityPerDay * multiplier;
}
