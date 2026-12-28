import { GAME_CONFIG } from '../config/constants';
import { GAMEPLAY_CONFIG } from '../config/gameplay';
import { canonicalStringify } from '../core/hash';
import { ENGINE_VERSION } from '../core/version';
import { columnCount } from '../domain/deposit';
import { createInitialState, type EndReason, type GameState } from './game-state';

export interface SaveEnvelope {
  readonly schemaVersion: number;
  readonly engineVersion: string;
  readonly geologyVersion: number;
  readonly seed: number;
  readonly tick: number;
  readonly state: GameState;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && Number.isFinite(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNonNegativeNumber(value: unknown): value is number {
  return isFiniteNumber(value) && value >= 0;
}

function isEndReason(value: unknown): value is EndReason | null {
  return value === null || value === 'campaign_complete' || value === 'bankrupt';
}

function isOnCutoffStep(value: number): boolean {
  const c = GAMEPLAY_CONFIG;
  const ratio = (value - c.cutoffMinPct) / c.cutoffStepPct;
  return Math.abs(ratio - Math.round(ratio)) < 1e-9;
}

interface LegacyV1State {
  readonly schemaVersion: number;
  readonly seed: number;
  readonly tick: number;
  readonly cashUsd: number;
  readonly companyName: string;
}

function isLegacyV1State(value: unknown): value is LegacyV1State {
  if (!isRecord(value)) return false;
  return (
    isFiniteInteger(value.schemaVersion) &&
    isFiniteInteger(value.seed) &&
    value.seed >= 0 &&
    isFiniteInteger(value.tick) &&
    value.tick >= 0 &&
    isFiniteNumber(value.cashUsd) &&
    typeof value.companyName === 'string' &&
    value.companyName.trim().length > 0
  );
}

function validateStateFields(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error('Invalid save: malformed game state');
  }
  const s = value;
  if (
    !isFiniteInteger(s.schemaVersion) ||
    !isFiniteInteger(s.seed) ||
    s.seed < 0 ||
    !isFiniteInteger(s.tick) ||
    s.tick < 0 ||
    !isFiniteNumber(s.cashUsd) ||
    typeof s.companyName !== 'string' ||
    s.companyName.trim().length === 0
  ) {
    throw new Error('Invalid save: malformed game state');
  }
  if (!isEndReason(s.endReason)) {
    throw new Error('Invalid save: malformed endReason');
  }
  if (!Array.isArray(s.extractedByColumn) || s.extractedByColumn.length !== columnCount()) {
    throw new Error('Invalid save: malformed extractedByColumn');
  }
  for (const count of s.extractedByColumn) {
    if (!isFiniteInteger(count) || count < 0 || count > GAMEPLAY_CONFIG.benchCount) {
      throw new Error('Invalid save: malformed extractedByColumn');
    }
  }
  if (
    !isFiniteInteger(s.blocksExtractedToday) ||
    s.blocksExtractedToday < 0 ||
    s.blocksExtractedToday > GAMEPLAY_CONFIG.maxBlocksExtractedPerDay
  ) {
    throw new Error('Invalid save: malformed blocksExtractedToday');
  }
  const c = GAMEPLAY_CONFIG;
  if (
    !isFiniteNumber(s.cutoffGradePct) ||
    (s.cutoffGradePct as number) < c.cutoffMinPct ||
    (s.cutoffGradePct as number) > c.cutoffMaxPct ||
    !isOnCutoffStep(s.cutoffGradePct as number)
  ) {
    throw new Error('Invalid save: malformed cutoffGradePct');
  }
  const numericFields = [
    s.wasteTonnes,
    s.tailingsTonnes,
    s.oreStockTonnes,
    s.oreStockCuTonnes,
    s.concentrateTonnes,
    s.concentrateCuTonnes,
    s.copperMinedTonnes,
    s.copperSoldTonnes,
  ];
  if (!numericFields.every(isNonNegativeNumber)) {
    throw new Error('Invalid save: malformed stock or metric fields');
  }
  if (
    !isFiniteInteger(s.plantDownDays) ||
    s.plantDownDays < 0 ||
    s.plantDownDays > GAMEPLAY_CONFIG.breakdownDurationDays ||
    !isFiniteInteger(s.breakdownCount) ||
    s.breakdownCount < 0 ||
    !isFiniteInteger(s.incidentCount) ||
    s.incidentCount < 0 ||
    (s.safetyBudgetLevel !== 0 && s.safetyBudgetLevel !== 1 && s.safetyBudgetLevel !== 2)
  ) {
    throw new Error('Invalid save: malformed plant or safety state');
  }
  if (typeof s.preventiveMaintenanceEnabled !== 'boolean') {
    throw new Error('Invalid save: malformed preventiveMaintenanceEnabled');
  }
  return s;
}

function rebuildState(s: Record<string, unknown>): GameState {
  const base = createInitialState({
    seed: s.seed as number,
    tick: s.tick as number,
    cashUsd: s.cashUsd as number,
    companyName: s.companyName as string,
  });
  return {
    ...base,
    endReason: s.endReason as EndReason | null,
    extractedByColumn: [...(s.extractedByColumn as number[])],
    blocksExtractedToday: s.blocksExtractedToday as number,
    cutoffGradePct: s.cutoffGradePct as number,
    wasteTonnes: s.wasteTonnes as number,
    tailingsTonnes: s.tailingsTonnes as number,
    oreStockTonnes: s.oreStockTonnes as number,
    oreStockCuTonnes: s.oreStockCuTonnes as number,
    concentrateTonnes: s.concentrateTonnes as number,
    concentrateCuTonnes: s.concentrateCuTonnes as number,
    copperMinedTonnes: s.copperMinedTonnes as number,
    copperSoldTonnes: s.copperSoldTonnes as number,
    plantDownDays: s.plantDownDays as number,
    breakdownCount: s.breakdownCount as number,
    incidentCount: s.incidentCount as number,
    safetyBudgetLevel: s.safetyBudgetLevel as 0 | 1 | 2,
    preventiveMaintenanceEnabled: s.preventiveMaintenanceEnabled === true,
  };
}

function migrateV1ToV2(value: Record<string, unknown>): SaveEnvelope {
  const { seed, tick, state } = value;
  if (!isLegacyV1State(state)) {
    throw new Error('Invalid save: malformed game state');
  }
  if (!isFiniteInteger(seed) || seed < 0 || !isFiniteInteger(tick) || tick < 0) {
    throw new Error('Invalid save: malformed envelope metadata');
  }
  if (seed !== state.seed) throw new Error('Invalid save: seed does not match state.seed');
  if (tick !== state.tick) throw new Error('Invalid save: tick does not match state.tick');

  // A v1 save contains no mining progress: keep time and treasury, start with a virgin mine.
  const migrated = createInitialState({
    seed: state.seed,
    tick: state.tick,
    cashUsd: state.cashUsd,
    companyName: state.companyName,
  });
  return createSave(migrated);
}

function migrateV2ToV3(value: Record<string, unknown>): SaveEnvelope {
  const { seed, tick, state } = value;
  if (!isRecord(state)) throw new Error('Invalid save: malformed game state');
  if (!isFiniteInteger(seed) || seed < 0 || !isFiniteInteger(tick) || tick < 0) {
    throw new Error('Invalid save: malformed envelope metadata');
  }
  // v2 states have no cutoff; default preserves previous fixed routing behavior.
  const migrated = rebuildState({
    ...state,
    schemaVersion: GAME_CONFIG.schemaVersion,
    cutoffGradePct: GAMEPLAY_CONFIG.defaultCutoffGradePct,
    wasteTonnes: 0,
    tailingsTonnes: 0,
    incidentCount: 0,
    safetyBudgetLevel: 0,
  });
  if (seed !== migrated.seed) throw new Error('Invalid save: seed does not match state.seed');
  if (tick !== migrated.tick) throw new Error('Invalid save: tick does not match state.tick');
  return createSave(migrated);
}

function migrateV3ToV4(value: Record<string, unknown>): SaveEnvelope {
  const { seed, tick, state } = value;
  if (!isRecord(state)) throw new Error('Invalid save: malformed game state');
  if (!isFiniteInteger(seed) || seed < 0 || !isFiniteInteger(tick) || tick < 0) {
    throw new Error('Invalid save: malformed envelope metadata');
  }
  // v3 had no waste/tailings/safety history; zero is documented as a conservative default.
  const migrated = rebuildState({
    ...state,
    schemaVersion: GAME_CONFIG.schemaVersion,
    wasteTonnes: 0,
    tailingsTonnes: 0,
    incidentCount: 0,
    safetyBudgetLevel: 0,
  });
  if (seed !== migrated.seed) throw new Error('Invalid save: seed does not match state.seed');
  if (tick !== migrated.tick) throw new Error('Invalid save: tick does not match state.tick');
  return createSave(migrated);
}

function migrateV4ToV5(value: Record<string, unknown>): SaveEnvelope {
  const { seed, tick, state } = value;
  if (!isRecord(state)) throw new Error('Invalid save: malformed game state');
  if (!isFiniteInteger(seed) || seed < 0 || !isFiniteInteger(tick) || tick < 0) {
    throw new Error('Invalid save: malformed envelope metadata');
  }
  // v4 had no safety fields; zero/default is documented as no recorded incidents.
  const migrated = rebuildState({
    ...state,
    schemaVersion: GAME_CONFIG.schemaVersion,
    incidentCount: 0,
    safetyBudgetLevel: 0,
    preventiveMaintenanceEnabled: false,
  });
  if (seed !== migrated.seed) throw new Error('Invalid save: seed does not match state.seed');
  if (tick !== migrated.tick) throw new Error('Invalid save: tick does not match state.tick');
  return createSave(migrated);
}

function migrateV5ToV6(value: Record<string, unknown>): SaveEnvelope {
  const { seed, tick, state } = value;
  if (!isRecord(state)) throw new Error('Invalid save: malformed game state');
  if (!isFiniteInteger(seed) || seed < 0 || !isFiniteInteger(tick) || tick < 0) {
    throw new Error('Invalid save: malformed envelope metadata');
  }
  // v5 had no preventive maintenance setting; false preserves the previous corrective-only rule.
  const migrated = rebuildState({
    ...state,
    schemaVersion: GAME_CONFIG.schemaVersion,
    preventiveMaintenanceEnabled: false,
  });
  if (seed !== migrated.seed) throw new Error('Invalid save: seed does not match state.seed');
  if (tick !== migrated.tick) throw new Error('Invalid save: tick does not match state.tick');
  return createSave(migrated);
}

export function createSave(state: GameState): SaveEnvelope {
  return {
    schemaVersion: GAME_CONFIG.schemaVersion,
    engineVersion: ENGINE_VERSION,
    geologyVersion: GAMEPLAY_CONFIG.geologyVersion,
    seed: state.seed,
    tick: state.tick,
    state,
  };
}

export function serializeSave(save: SaveEnvelope): string {
  return canonicalStringify(save);
}

export function saveToJson(save: SaveEnvelope): string {
  return canonicalStringify(save);
}

export function parseSave(value: unknown): SaveEnvelope {
  if (!isRecord(value)) {
    throw new Error('Invalid save: expected an object');
  }

  const { schemaVersion, seed, tick, state, engineVersion, geologyVersion } = value;
  if (schemaVersion === undefined || schemaVersion === null) {
    throw new Error('Invalid save: missing schemaVersion');
  }
  if (!isFiniteInteger(schemaVersion)) {
    throw new Error('Invalid save: schemaVersion must be a finite integer');
  }
  if (schemaVersion === 1) {
    return migrateV1ToV2(value);
  }
  if (schemaVersion === 2) {
    return migrateV2ToV3(value);
  }
  if (schemaVersion === 3) {
    return migrateV3ToV4(value);
  }
  if (schemaVersion === 4) {
    return migrateV4ToV5(value);
  }
  if (schemaVersion === 5) {
    return migrateV5ToV6(value);
  }
  if (schemaVersion !== GAME_CONFIG.schemaVersion) {
    throw new Error(
      `Unsupported save schema version: ${String(schemaVersion)} (expected ${GAME_CONFIG.schemaVersion})`,
    );
  }

  const checked = validateStateFields(state);
  if (checked.schemaVersion !== GAME_CONFIG.schemaVersion) {
    throw new Error(
      `Invalid save: state.schemaVersion does not match supported version ${GAME_CONFIG.schemaVersion}`,
    );
  }
  if (engineVersion !== ENGINE_VERSION) {
    throw new Error('Invalid save: unsupported engineVersion');
  }
  if (geologyVersion !== GAMEPLAY_CONFIG.geologyVersion) {
    throw new Error('Invalid save: unsupported geologyVersion');
  }
  if (!isFiniteInteger(seed) || seed < 0 || !isFiniteInteger(tick) || tick < 0) {
    throw new Error('Invalid save: malformed envelope metadata');
  }
  if (seed !== checked.seed) {
    throw new Error('Invalid save: seed does not match state.seed');
  }
  if (tick !== checked.tick) {
    throw new Error('Invalid save: tick does not match state.tick');
  }

  return createSave(rebuildState(checked));
}

export function deserializeSave(json: string): SaveEnvelope {
  const parsed: unknown = JSON.parse(json);
  return parseSave(parsed);
}
