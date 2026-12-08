/**
 * Debug-only Canvas renderer for M1: empty 48x48 mine grid.
 * Reads a plain view model, never mutates game state, no Vue reactivity.
 */
import { GAME_CONFIG } from '@/engine/config/constants';

export interface DebugGridViewModel {
  readonly tick: number;
  readonly seed: number;
}

const GRID_CELL_COUNT = 48;

export function renderDebugGrid(canvas: HTMLCanvasElement, view: DebugGridViewModel): void {
  const context = canvas.getContext('2d');
  if (!context) return;

  const dpr = window.devicePixelRatio || 1;
  const size = Math.max(320, Math.min(canvas.clientWidth || 640, canvas.clientHeight || 640));
  const pixels = Math.round(size * dpr);
  if (canvas.width !== pixels || canvas.height !== pixels) {
    canvas.width = pixels;
    canvas.height = pixels;
  }

  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, size, size);
  context.fillStyle = '#101820';
  context.fillRect(0, 0, size, size);

  const cell = size / GRID_CELL_COUNT;
  context.strokeStyle = 'rgba(217, 154, 82, 0.18)';
  context.lineWidth = 1;
  context.beginPath();
  for (let i = 0; i <= GRID_CELL_COUNT; i += 1) {
    const p = Math.round(i * cell) + 0.5;
    context.moveTo(p, 0);
    context.lineTo(p, size);
    context.moveTo(0, p);
    context.lineTo(size, p);
  }
  context.stroke();

  context.fillStyle = 'rgba(201, 139, 74, 0.65)';
  context.font = '12px monospace';
  context.fillText(`GRID 48x48 - CELL 20m - TICK ${view.tick} - SEED ${view.seed}`, 12, size - 12);
  context.fillText(`CAMPAIGN ${GAME_CONFIG.campaignDays} DAYS`, 12, 20);
}
