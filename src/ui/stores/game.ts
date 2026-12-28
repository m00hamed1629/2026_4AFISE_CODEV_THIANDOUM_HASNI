import { defineStore } from 'pinia';
import { computed, shallowRef } from 'vue';

import { GAME_CONFIG, type SimSpeed } from '@/engine/config/constants';
import { GAMEPLAY_CONFIG } from '@/engine/config/gameplay';
import { applyCommand, type CommandErrorCode, type CommandResult } from '@/engine/state/commands';
import { createInitialState, type GameState } from '@/engine/state/game-state';
import { createSave, deserializeSave, saveToJson } from '@/engine/state/save';
import { selectHud, selectMineGrid, selectOperations } from '@/engine/state/selectors';
import { computeScore } from '@/engine/domain/scoring';
import { applyTick, createTickContext } from '@/engine/sim/tick';

export const STORAGE_KEY = 'filon.save.v2';
export const LEGACY_STORAGE_KEY = 'filon.save.v1';

const ERROR_MESSAGES: Record<CommandErrorCode, string> = {
  INVALID_COMMAND: 'Commande invalide.',
  INVALID_DAYS: `Le nombre de jours doit être compris entre 1 et ${GAME_CONFIG.maxAdvanceDays}.`,
  UNKNOWN_COMMAND: 'Commande inconnue.',
  GAME_OVER: 'La partie est terminée.',
  INVALID_COORDINATES: 'Coordonnées de bloc invalides.',
  COLUMN_EXHAUSTED: 'Tous les gradins de cette colonne ont été extraits.',
  EXTRACTION_LIMIT_REACHED: `Limite d’extraction atteinte (${GAMEPLAY_CONFIG.maxBlocksExtractedPerDay} blocs/jour).`,
  NO_CONCENTRATE: 'Aucun concentré disponible à la vente.',
  INVALID_CUTOFF: 'Seuil de coupure invalide (0,10 a 0,60 %, pas de 0,05 %).',
  INVALID_SAFETY_BUDGET: 'Niveau de prévention invalide.',
  INVALID_MAINTENANCE: 'Réglage de maintenance préventive invalide.',
};

export const useGameStore = defineStore('game', () => {
  const state = shallowRef<GameState>(createInitialState());
  const speed = shallowRef<SimSpeed>(GAME_CONFIG.defaultSpeed);
  const paused = shallowRef(true);
  const lastError = shallowRef<string | null>(null);

  const hud = computed(() => selectHud(state.value));
  const mineGrid = computed(() => selectMineGrid(state.value));
  const operations = computed(() => selectOperations(state.value));
  const score = computed(() => computeScore(state.value));

  function clearError(): void {
    lastError.value = null;
  }

  function commitResult(result: CommandResult): CommandResult {
    if (result.ok) {
      state.value = result.state;
      lastError.value = null;
      if (result.state.endReason !== null) paused.value = true;
    } else {
      lastError.value = ERROR_MESSAGES[result.code];
    }
    return result;
  }

  function tickOnce(): void {
    if (state.value.endReason !== null) {
      paused.value = true;
      return;
    }
    const next = applyTick(state.value, createTickContext(state.value));
    state.value = next;
    if (next.endReason !== null) paused.value = true;
  }

  function advanceDays(days: number): CommandResult {
    return commitResult(applyCommand(state.value, { type: 'ADVANCE_DAYS', days }));
  }

  function extractBlock(x: number, y: number): CommandResult {
    return commitResult(applyCommand(state.value, { type: 'EXTRACT_BLOCK', x, y }));
  }

  function sellConcentrate(): CommandResult {
    return commitResult(applyCommand(state.value, { type: 'SELL_CONCENTRATE' }));
  }

  function setCutoff(cutoffGradePct: number): CommandResult {
    return commitResult(applyCommand(state.value, { type: 'SET_CUTOFF', cutoffGradePct }));
  }

  function setSafetyBudget(level: 0 | 1 | 2): CommandResult {
    return commitResult(applyCommand(state.value, { type: 'SET_SAFETY_BUDGET', level }));
  }

  function setPreventiveMaintenance(enabled: boolean): CommandResult {
    return commitResult(applyCommand(state.value, { type: 'SET_PREVENTIVE_MAINTENANCE', enabled }));
  }

  function setSpeed(next: SimSpeed): void {
    speed.value = next;
  }

  function togglePause(): void {
    if (state.value.endReason !== null) return;
    paused.value = !paused.value;
    lastError.value = null;
  }

  function pause(): void {
    paused.value = true;
  }

  function saveLocal(): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, saveToJson(createSave(state.value)));
      lastError.value = null;
      return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'erreur inconnue';
      lastError.value = `Impossible d'enregistrer la sauvegarde locale : ${detail}`;
      return false;
    }
  }

  function loadLocal(): boolean {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) {
        lastError.value = 'Aucune sauvegarde locale trouvée.';
        return false;
      }
      return importJson(raw);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'erreur inconnue';
      lastError.value = `Impossible de lire la sauvegarde locale : ${detail}`;
      return false;
    }
  }

  function exportJson(): string {
    return saveToJson(createSave(state.value));
  }

  function importJson(json: string): boolean {
    try {
      const save = deserializeSave(json);
      state.value = save.state;
      paused.value = save.state.endReason !== null;
      lastError.value = null;
      return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Sauvegarde invalide.';
      lastError.value = detail;
      return false;
    }
  }

  function reset(seed = GAME_CONFIG.defaultSeed): void {
    state.value = createInitialState({ seed });
    paused.value = true;
    speed.value = GAME_CONFIG.defaultSpeed;
    lastError.value = null;
  }

  return {
    state,
    speed,
    paused,
    lastError,
    hud,
    mineGrid,
    operations,
    score,
    clearError,
    tickOnce,
    setSpeed,
    togglePause,
    pause,
    advanceDays,
    extractBlock,
    sellConcentrate,
    setCutoff,
    setSafetyBudget,
    setPreventiveMaintenance,
    saveLocal,
    loadLocal,
    exportJson,
    importJson,
    reset,
  };
});
