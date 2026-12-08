import { GAME_CONFIG } from '../config/constants';
import { canonicalStringify } from '../core/hash';
import { createInitialState, type GameState } from './game-state';

export interface SaveEnvelope {
  readonly schemaVersion: number;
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

function isGameState(value: unknown): value is GameState {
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

export function createSave(state: GameState): SaveEnvelope {
  return {
    schemaVersion: GAME_CONFIG.schemaVersion,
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

  const { schemaVersion, seed, tick, state } = value;

  if (schemaVersion === undefined || schemaVersion === null) {
    throw new Error('Invalid save: missing schemaVersion');
  }
  if (!isFiniteInteger(schemaVersion)) {
    throw new Error('Invalid save: schemaVersion must be a finite integer');
  }
  if (schemaVersion !== GAME_CONFIG.schemaVersion) {
    throw new Error(
      `Unsupported save schema version: ${String(schemaVersion)} (expected ${GAME_CONFIG.schemaVersion})`,
    );
  }
  if (!isGameState(state)) {
    throw new Error('Invalid save: malformed game state');
  }
  if (state.schemaVersion !== GAME_CONFIG.schemaVersion) {
    throw new Error(
      `Invalid save: state.schemaVersion does not match supported version ${GAME_CONFIG.schemaVersion}`,
    );
  }
  if (!isFiniteInteger(seed) || seed < 0 || !isFiniteInteger(tick) || tick < 0) {
    throw new Error('Invalid save: malformed envelope metadata');
  }
  if (seed !== state.seed) {
    throw new Error('Invalid save: seed does not match state.seed');
  }
  if (tick !== state.tick) {
    throw new Error('Invalid save: tick does not match state.tick');
  }

  // Rebuild a clean state from validated fields (drops unknown fields).
  const cleanState = createInitialState({
    seed: state.seed,
    cashUsd: state.cashUsd,
    companyName: state.companyName,
  });
  const restored: GameState = {
    ...cleanState,
    schemaVersion: GAME_CONFIG.schemaVersion,
    seed: state.seed,
    tick: state.tick,
    cashUsd: state.cashUsd,
    companyName: state.companyName,
  };

  return {
    schemaVersion: GAME_CONFIG.schemaVersion,
    seed: restored.seed,
    tick: restored.tick,
    state: restored,
  };
}

export function deserializeSave(json: string): SaveEnvelope {
  const parsed: unknown = JSON.parse(json);
  return parseSave(parsed);
}
