/**
 * Canvas 2D renderer for the 3h playable slice.
 * Reads a plain view model and returns hit-test geometry; never touches game state
 * and never lives inside Vue reactivity.
 */
import { GAMEPLAY_CONFIG } from '@/engine/config/gameplay';
import type { BlockClass } from '@/engine/domain/deposit';
import type { MineGridViewModel } from '@/engine/state/selectors';

export interface MineMapGeometry {
  readonly originX: number;
  readonly originY: number;
  readonly cellSize: number;
  readonly boardSize: number;
}

export interface MineCharacterPosition {
  readonly x: number;
  readonly y: number;
}

const BLOCK_COLORS: Record<BlockClass | 'exhausted', string> = {
  waste: '#3d4147',
  low: '#668d5e',
  medium: '#b6a24b',
  high: '#d4843b',
  exhausted: '#141a20',
};

function benchLabel(bench: number): string {
  return `G${bench + 1}`;
}

function drawCharacter(
  context: CanvasRenderingContext2D,
  geometry: MineMapGeometry,
  gridSize: number,
  character: MineCharacterPosition,
): void {
  if (
    character.x < 0 ||
    character.y < 0 ||
    character.x >= gridSize ||
    character.y >= gridSize ||
    geometry.cellSize <= 0
  ) {
    return;
  }

  const { originX, originY, cellSize } = geometry;
  const px = originX + character.x * cellSize;
  const py = originY + character.y * cellSize;
  const cx = px + cellSize / 2;
  const headRadius = Math.max(2.5, cellSize * 0.1);

  context.save();
  context.strokeStyle = '#f8fafc';
  context.lineWidth = Math.max(1.5, cellSize * 0.06);
  context.strokeRect(px + 3, py + 3, cellSize - 6, cellSize - 6);

  context.fillStyle = '#f8fafc';
  context.strokeStyle = '#0f172a';
  context.lineWidth = Math.max(1, cellSize * 0.035);

  context.beginPath();
  context.rect(cx - cellSize * 0.16, py + cellSize * 0.45, cellSize * 0.32, cellSize * 0.3);
  context.fill();
  context.stroke();

  context.fillStyle = '#fbbf24';
  context.beginPath();
  context.arc(cx, py + cellSize * 0.35, headRadius, 0, Math.PI * 2);
  context.fill();
  context.stroke();

  context.fillStyle = '#f97316';
  context.beginPath();
  context.arc(cx, py + cellSize * 0.32, headRadius * 1.05, Math.PI, 0);
  context.fill();
  context.stroke();

  context.beginPath();
  context.moveTo(cx - cellSize * 0.09, py + cellSize * 0.75);
  context.lineTo(cx - cellSize * 0.09, py + cellSize * 0.9);
  context.moveTo(cx + cellSize * 0.09, py + cellSize * 0.75);
  context.lineTo(cx + cellSize * 0.09, py + cellSize * 0.9);
  context.stroke();
  context.restore();
}

export function renderMineMap(
  canvas: HTMLCanvasElement,
  grid: MineGridViewModel,
  character: MineCharacterPosition = { x: 0, y: 0 },
): MineMapGeometry {
  const context = canvas.getContext('2d');
  const fallback: MineMapGeometry = { originX: 0, originY: 0, cellSize: 0, boardSize: 0 };
  if (!context) return fallback;

  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(320, canvas.clientWidth || 640);
  const height = Math.max(320, canvas.clientHeight || 640);
  const pixelsW = Math.round(width * dpr);
  const pixelsH = Math.round(height * dpr);
  if (canvas.width !== pixelsW || canvas.height !== pixelsH) {
    canvas.width = pixelsW;
    canvas.height = pixelsH;
  }

  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, width, height);
  context.fillStyle = '#101820';
  context.fillRect(0, 0, width, height);

  const padding = 36;
  const boardSize = Math.max(120, Math.min(width, height) - padding * 2);
  const originX = (width - boardSize) / 2;
  const originY = (height - boardSize) / 2;
  const cellSize = boardSize / grid.size;

  context.font = '11px monospace';
  context.fillStyle = '#8b949e';
  for (let i = 0; i < grid.size; i += 1) {
    const x = originX + (i + 0.5) * cellSize;
    const y = originY + (i + 0.5) * cellSize;
    context.textAlign = 'center';
    context.fillText(String(i), x, originY - 10);
    context.textAlign = 'right';
    context.fillText(String(i), originX - 8, y + 4);
  }

  for (const cell of grid.cells) {
    const px = originX + cell.x * cellSize;
    const py = originY + cell.y * cellSize;
    context.fillStyle = BLOCK_COLORS[cell.blockClass];
    context.fillRect(px + 1, py + 1, cellSize - 2, cellSize - 2);

    if (cell.gradePct !== null) {
      context.fillStyle = cell.isOre ? '#101820' : '#aeb4bc';
      context.font = `${Math.max(10, Math.round(cellSize * 0.27))}px monospace`;
      context.textAlign = 'center';
      context.fillText(cell.gradePct.toFixed(2), px + cellSize / 2, py + cellSize / 2 + 2);
      context.textAlign = 'left';
      context.fillStyle = 'rgb(16 24 32 / 60%)';
      context.font = '10px monospace';
      context.fillText(benchLabel(cell.bench), px + 3, py + 12);
    }
  }

  context.strokeStyle = 'rgba(233, 228, 218, 0.16)';
  context.lineWidth = 1;
  context.beginPath();
  for (let i = 0; i <= grid.size; i += 1) {
    const p = Math.round(originX + i * cellSize) + 0.5;
    const q = Math.round(originY + i * cellSize) + 0.5;
    context.moveTo(p, originY);
    context.lineTo(p, originY + boardSize);
    context.moveTo(originX, q);
    context.lineTo(originX + boardSize, q);
  }
  context.stroke();

  const geometry: MineMapGeometry = { originX, originY, cellSize, boardSize };
  drawCharacter(context, geometry, grid.size, character);

  context.fillStyle = '#8b949e';
  context.textAlign = 'left';
  context.font = '11px monospace';
  context.fillText(
    `${grid.size}x${grid.size} x ${grid.benchCount} gradins | ${grid.extractedBlocks}/${grid.size * grid.size * grid.benchCount} blocs extraits`,
    originX,
    height - 10,
  );

  return geometry;
}

export function cellFromPointer(
  geometry: MineMapGeometry,
  offsetX: number,
  offsetY: number,
  gridSize: number = GAMEPLAY_CONFIG.gridSize,
): { x: number; y: number } | null {
  if (geometry.cellSize <= 0) return null;
  const x = Math.floor((offsetX - geometry.originX) / geometry.cellSize);
  const y = Math.floor((offsetY - geometry.originY) / geometry.cellSize);
  if (x < 0 || y < 0 || x >= gridSize || y >= gridSize) return null;
  return { x, y };
}
