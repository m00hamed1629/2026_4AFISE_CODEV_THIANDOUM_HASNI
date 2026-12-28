import { GAME_CONFIG } from '../config/constants';
import { GAMEPLAY_CONFIG } from '../config/gameplay';
import { columnIndex, getBlockGradePct, getSurfaceBlock, isOreGrade } from '../domain/deposit';
import { quoteConcentrateSale } from '../domain/market';
import { applyTick, createTickContext } from '../sim/tick';
import { endIfBankrupt, type GameState } from './game-state';

export type Command =
  | { readonly type: 'ADVANCE_DAYS'; readonly days: number }
  | { readonly type: 'EXTRACT_BLOCK'; readonly x: number; readonly y: number }
  | { readonly type: 'SELL_CONCENTRATE' }
  | { readonly type: 'SET_CUTOFF'; readonly cutoffGradePct: number }
  | { readonly type: 'SET_SAFETY_BUDGET'; readonly level: 0 | 1 | 2 }
  | { readonly type: 'SET_PREVENTIVE_MAINTENANCE'; readonly enabled: boolean };

export type CommandErrorCode =
  | 'INVALID_COMMAND'
  | 'INVALID_DAYS'
  | 'UNKNOWN_COMMAND'
  | 'GAME_OVER'
  | 'INVALID_COORDINATES'
  | 'COLUMN_EXHAUSTED'
  | 'EXTRACTION_LIMIT_REACHED'
  | 'NO_CONCENTRATE'
  | 'INVALID_CUTOFF'
  | 'INVALID_SAFETY_BUDGET'
  | 'INVALID_MAINTENANCE';

export interface CommandSuccess {
  readonly ok: true;
  readonly state: GameState;
}

export interface CommandFailure {
  readonly ok: false;
  readonly state: GameState;
  readonly error: string;
  readonly code: CommandErrorCode;
}

export type CommandResult = CommandSuccess | CommandFailure;

function fail(state: GameState, code: CommandErrorCode, error: string): CommandFailure {
  return { ok: false, state, code, error };
}

function applyAdvanceDays(state: GameState, days: number): CommandResult {
  if (!Number.isInteger(days) || days < 1 || days > GAME_CONFIG.maxAdvanceDays) {
    return fail(
      state,
      'INVALID_DAYS',
      `ADVANCE_DAYS.days must be an integer between 1 and ${GAME_CONFIG.maxAdvanceDays}`,
    );
  }

  let next = state;
  for (let i = 0; i < days && next.endReason === null; i += 1) {
    next = applyTick(next, createTickContext(next));
  }
  return { ok: true, state: next };
}

function applyExtractBlock(state: GameState, x: number, y: number): CommandResult {
  if (!Number.isInteger(x) || !Number.isInteger(y)) {
    return fail(state, 'INVALID_COORDINATES', 'Block coordinates must be integers');
  }
  let index: number;
  try {
    index = columnIndex(x, y);
  } catch {
    return fail(state, 'INVALID_COORDINATES', 'Block coordinates are outside the mine grid');
  }

  const c = GAMEPLAY_CONFIG;
  const surface = getSurfaceBlock(state.seed, state.extractedByColumn, x, y, state.cutoffGradePct);
  if (surface === null) {
    return fail(state, 'COLUMN_EXHAUSTED', 'All benches in this column have been extracted');
  }
  if (state.blocksExtractedToday >= c.maxBlocksExtractedPerDay) {
    return fail(
      state,
      'EXTRACTION_LIMIT_REACHED',
      `Daily extraction limit reached (${c.maxBlocksExtractedPerDay} blocks/day)`,
    );
  }

  const cost = c.blockTonnes * (c.extractionCostUsdPerTonne + c.haulingCostUsdPerTonne);
  const gradePct = getBlockGradePct(state.seed, x, y, surface.bench);
  const extractedByColumn = [...state.extractedByColumn];
  extractedByColumn[index] = surface.extractedCount + 1;

  const isOre = isOreGrade(gradePct, state.cutoffGradePct);
  const copperTonnes = isOre ? (c.blockTonnes * gradePct) / 100 : 0;
  const next: GameState = {
    ...state,
    cashUsd: state.cashUsd - cost,
    extractedByColumn,
    blocksExtractedToday: state.blocksExtractedToday + 1,
    wasteTonnes: state.wasteTonnes + (isOre ? 0 : c.blockTonnes),
    oreStockTonnes: state.oreStockTonnes + (isOre ? c.blockTonnes : 0),
    oreStockCuTonnes: state.oreStockCuTonnes + copperTonnes,
    copperMinedTonnes: state.copperMinedTonnes + copperTonnes,
  };

  return { ok: true, state: endIfBankrupt(next) };
}

function applySellConcentrate(state: GameState): CommandResult {
  if (state.concentrateTonnes <= 0) {
    return fail(state, 'NO_CONCENTRATE', 'No concentrate available for sale');
  }
  const quote = quoteConcentrateSale(state);
  const next: GameState = {
    ...state,
    cashUsd: state.cashUsd + quote.proceedsUsd,
    concentrateTonnes: 0,
    concentrateCuTonnes: 0,
    copperSoldTonnes: state.copperSoldTonnes + state.concentrateCuTonnes,
  };
  return { ok: true, state: endIfBankrupt(next) };
}

function isOnCutoffStep(value: number): boolean {
  const c = GAMEPLAY_CONFIG;
  const ratio = (value - c.cutoffMinPct) / c.cutoffStepPct;
  return Math.abs(ratio - Math.round(ratio)) < 1e-9;
}

function applySetCutoff(state: GameState, cutoffGradePct: number): CommandResult {
  const c = GAMEPLAY_CONFIG;
  if (
    !Number.isFinite(cutoffGradePct) ||
    cutoffGradePct < c.cutoffMinPct ||
    cutoffGradePct > c.cutoffMaxPct ||
    !isOnCutoffStep(cutoffGradePct)
  ) {
    return fail(
      state,
      'INVALID_CUTOFF',
      `Cutoff must be between ${c.cutoffMinPct}% and ${c.cutoffMaxPct}% in ${c.cutoffStepPct}% steps`,
    );
  }
  return { ok: true, state: { ...state, cutoffGradePct } };
}

function applySetSafetyBudget(state: GameState, level: number): CommandResult {
  if (level !== 0 && level !== 1 && level !== 2) {
    return fail(state, 'INVALID_SAFETY_BUDGET', 'Safety budget level must be 0, 1, or 2');
  }
  return { ok: true, state: { ...state, safetyBudgetLevel: level } };
}

function applySetPreventiveMaintenance(state: GameState, enabled: unknown): CommandResult {
  if (typeof enabled !== 'boolean') {
    return fail(state, 'INVALID_MAINTENANCE', 'Preventive maintenance flag must be a boolean');
  }
  return { ok: true, state: { ...state, preventiveMaintenanceEnabled: enabled } };
}

export function applyCommand(state: GameState, command: Command): CommandResult {
  if (state.endReason !== null) {
    return fail(state, 'GAME_OVER', 'The game has ended');
  }

  switch (command.type) {
    case 'ADVANCE_DAYS':
      return applyAdvanceDays(state, command.days);
    case 'EXTRACT_BLOCK':
      return applyExtractBlock(state, command.x, command.y);
    case 'SELL_CONCENTRATE':
      return applySellConcentrate(state);
    case 'SET_CUTOFF':
      return applySetCutoff(state, command.cutoffGradePct);
    case 'SET_SAFETY_BUDGET':
      return applySetSafetyBudget(state, command.level);
    case 'SET_PREVENTIVE_MAINTENANCE':
      return applySetPreventiveMaintenance(state, command.enabled);
    default:
      return fail(
        state,
        'UNKNOWN_COMMAND',
        `Unknown command type: ${String((command as { type?: unknown }).type)}`,
      );
  }
}
