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

function isGameState(value: unknown): value is GameState {
  if (!isRecord(value)) return false;
  return (
    typeof value.schemaVersion === 'number' &&
    typeof value.seed === 'number' &&
    typeof value.tick === 'number' &&
    typeof value.cashUsd === 'number' &&
    typeof value.companyName === 'string' &&
    Number.isInteger(value.tick) &&
    value.tick >= 0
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
  return JSON.stringify(save);
}

export function parseSave(value: unknown): SaveEnvelope {
  if (!isRecord(value)) {
    throw new Error('Invalid save: expected an object');
  }

  const { schemaVersion, seed, tick, state } = value;

  if (schemaVersion === undefined || schemaVersion === null) {
    throw new Error('Invalid save: missing schemaVersion');
  }
  if (schemaVersion !== GAME_CONFIG.schemaVersion) {
    throw new Error(
      `Unsupported save schema version: ${String(schemaVersion)} (expected ${GAME_CONFIG.schemaVersion})`,
    );
  }
  if (!isGameState(state)) {
    throw new Error('Invalid save: malformed game state');
  }
  if (seed !== state.seed) {
    throw new Error('Invalid save: seed does not match state.seed');
  }
  if (tick !== state.tick) {
    throw new Error('Invalid save: tick does not match state.tick');
  }

  // Validate by reconstructing known shape (drops unknown fields).
  const cleanState = createInitialState({
    seed: state.seed,
    cashUsd: state.cashUsd,
    companyName: state.companyName,
  });
  const restored: GameState = {
    ...cleanState,
    schemaVersion: state.schemaVersion,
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
