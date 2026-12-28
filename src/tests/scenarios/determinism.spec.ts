import { describe, expect, it } from 'vitest';

import { GAME_CONFIG } from '../../engine/config/constants';
import { GAMEPLAY_CONFIG } from '../../engine/config/gameplay';
import { columnCount, getSurfaceBlock } from '../../engine/domain/deposit';
import { hashState } from '../../engine/core/hash';
import { applyCommand } from '../../engine/state/commands';
import { createInitialState, type GameState } from '../../engine/state/game-state';
import { applyTick, createTickContext } from '../../engine/sim/tick';
import { createSave, deserializeSave, saveToJson } from '../../engine/state/save';

function playScript(seed: number, days: number): GameState {
  let state = createInitialState({ seed });
  for (let day = 0; day < days && state.endReason === null; day += 1) {
    for (let slot = 0; slot < GAMEPLAY_CONFIG.maxBlocksExtractedPerDay; slot += 1) {
      let best: { x: number; y: number; grade: number } | null = null;
      for (let column = 0; column < columnCount(); column += 1) {
        const x = column % GAMEPLAY_CONFIG.gridSize;
        const y = Math.floor(column / GAMEPLAY_CONFIG.gridSize);
        const surface = getSurfaceBlock(state.seed, state.extractedByColumn, x, y);
        if (surface && (!best || surface.gradePct > best.grade)) {
          best = { x, y, grade: surface.gradePct };
        }
      }
      if (!best) break;
      const result = applyCommand(state, { type: 'EXTRACT_BLOCK', x: best.x, y: best.y });
      if (!result.ok) break;
      state = result.state;
    }
    const advanced = applyCommand(state, { type: 'ADVANCE_DAYS', days: 1 });
    if (!advanced.ok) break;
    state = advanced.state;
    const sale = applyCommand(state, { type: 'SELL_CONCENTRATE' });
    if (sale.ok) state = sale.state;
  }
  return state;
}

describe('determinism', () => {
  it('produces the same state hash for a full campaign on two runs', () => {
    const run = () => {
      let state = createInitialState({ seed: 2027 });
      for (let i = 0; i < GAME_CONFIG.campaignDays - 1; i += 1) {
        state = applyTick(state, createTickContext(state));
      }
      return hashState(state);
    };
    expect(run()).toBe(run());
  });

  it('produces the same state hash with identical mixed commands', () => {
    expect(hashState(playScript(77, 30))).toBe(hashState(playScript(77, 30)));
    expect(hashState(playScript(77, 30))).not.toBe(hashState(playScript(78, 30)));
  });

  it('survives save/load with the same state hash', () => {
    let state = createInitialState({ seed: 42 });
    for (let i = 0; i < 100; i += 1) {
      state = applyTick(state, createTickContext(state));
    }

    const reloaded = deserializeSave(saveToJson(createSave(state))).state;
    expect(hashState(reloaded)).toBe(hashState(state));
  });

  it('continues identically after a mid-campaign save/load', () => {
    const before = playScript(12, 10);
    const reloaded = deserializeSave(saveToJson(createSave(before))).state;
    const advance = (s: GameState) => applyCommand(s, { type: 'ADVANCE_DAYS', days: 15 });
    const a = advance(before);
    const b = advance(reloaded);
    expect(a.ok && b.ok).toBe(true);
    if (a.ok && b.ok) expect(hashState(a.state)).toBe(hashState(b.state));
  });
});
