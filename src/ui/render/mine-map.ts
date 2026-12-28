/**
 * Canvas 2D renderer for the playable slice terrain.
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

interface TerrainRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

type TerrainZone = 'road' | 'pit' | 'plant' | 'office' | 'dump';

const PIT_MARGIN = 3;

export const TERRAIN_CONFIG = {
  size: GAMEPLAY_CONFIG.gridSize + PIT_MARGIN * 2,
  pitOriginX: PIT_MARGIN,
  pitOriginY: PIT_MARGIN,
  plant: { x: PIT_MARGIN + GAMEPLAY_CONFIG.gridSize, y: 0, width: PIT_MARGIN, height: PIT_MARGIN },
  office: { x: 0, y: 0, width: PIT_MARGIN, height: PIT_MARGIN },
  dump: { x: 0, y: PIT_MARGIN + GAMEPLAY_CONFIG.gridSize, width: PIT_MARGIN, height: PIT_MARGIN },
  start: { x: PIT_MARGIN, y: PIT_MARGIN },
} as const;

const BLOCK_COLORS: Record<BlockClass | 'exhausted', string> = {
  waste: '#3d4147',
  low: '#668d5e',
  medium: '#b6a24b',
  high: '#d4843b',
  exhausted: '#141a20',
};

const ZONE_COLORS: Record<TerrainZone, string> = {
  road: '#1f2933',
  pit: '#141a20',
  plant: '#3a4a59',
  office: '#44515e',
  dump: '#4a4034',
};

function inRect(x: number, y: number, rect: TerrainRect): boolean {
  return x >= rect.x && y >= rect.y && x < rect.x + rect.width && y < rect.y + rect.height;
}

function terrainZoneAt(x: number, y: number): TerrainZone {
  if (inRect(x, y, TERRAIN_CONFIG.plant)) return 'plant';
  if (inRect(x, y, TERRAIN_CONFIG.office)) return 'office';
  if (inRect(x, y, TERRAIN_CONFIG.dump)) return 'dump';
  if (
    inRect(x, y, {
      x: TERRAIN_CONFIG.pitOriginX,
      y: TERRAIN_CONFIG.pitOriginY,
      width: GAMEPLAY_CONFIG.gridSize,
      height: GAMEPLAY_CONFIG.gridSize,
    })
  ) {
    return 'pit';
  }
  return 'road';
}

export function pitCellFromTerrain(
  terrainX: number,
  terrainY: number,
): { x: number; y: number } | null {
  const x = terrainX - TERRAIN_CONFIG.pitOriginX;
  const y = terrainY - TERRAIN_CONFIG.pitOriginY;
  if (x < 0 || y < 0 || x >= GAMEPLAY_CONFIG.gridSize || y >= GAMEPLAY_CONFIG.gridSize) {
    return null;
  }
  return { x, y };
}

export function isNearPlant(terrainX: number, terrainY: number): boolean {
  const plant = TERRAIN_CONFIG.plant;
  const dx = Math.max(plant.x - terrainX, 0, terrainX - (plant.x + plant.width - 1));
  const dy = Math.max(plant.y - terrainY, 0, terrainY - (plant.y + plant.height - 1));
  return dx + dy <= 1;
}

function benchLabel(bench: number): string {
  return `G${bench + 1}`;
}

function drawZoneDetails(
  context: CanvasRenderingContext2D,
  geometry: MineMapGeometry,
  zone: TerrainZone,
  rect: TerrainRect,
  label: string,
): void {
  const { originX, originY, cellSize } = geometry;
  const px = originX + rect.x * cellSize;
  const py = originY + rect.y * cellSize;
  const width = rect.width * cellSize;
  const height = rect.height * cellSize;
  context.save();
  context.lineWidth = Math.max(1, cellSize * 0.035);
  context.strokeStyle = '#0f172a';

  if (zone === 'office') {
    context.fillStyle = '#cbd5e1';
    context.fillRect(px + width * 0.18, py + height * 0.32, width * 0.64, height * 0.36);
    context.strokeRect(px + width * 0.18, py + height * 0.32, width * 0.64, height * 0.36);
    context.fillStyle = '#7c8b9c';
    context.beginPath();
    context.moveTo(px + width * 0.08, py + height * 0.32);
    context.lineTo(px + width * 0.5, py + height * 0.1);
    context.lineTo(px + width * 0.92, py + height * 0.32);
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = '#1f2933';
    context.fillRect(px + width * 0.43, py + height * 0.47, width * 0.14, height * 0.21);
  } else if (zone === 'plant') {
    context.fillStyle = '#9fb0c1';
    context.fillRect(px + width * 0.12, py + height * 0.3, width * 0.76, height * 0.36);
    context.strokeRect(px + width * 0.12, py + height * 0.3, width * 0.76, height * 0.36);
    context.fillStyle = '#e2e8f0';
    context.fillRect(px + width * 0.2, py + height * 0.1, width * 0.12, height * 0.22);
    context.fillRect(px + width * 0.68, py + height * 0.15, width * 0.12, height * 0.17);
    context.fillStyle = '#fbbf24';
    context.fillRect(px + width * 0.36, py + height * 0.4, width * 0.1, height * 0.1);
    context.fillRect(px + width * 0.54, py + height * 0.4, width * 0.1, height * 0.1);
  } else if (zone === 'dump') {
    context.fillStyle = '#8b7355';
    context.beginPath();
    context.moveTo(px + width * 0.08, py + height * 0.5);
    context.lineTo(px + width * 0.35, py + height * 0.18);
    context.lineTo(px + width * 0.62, py + height * 0.5);
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = '#a08a6a';
    context.beginPath();
    context.moveTo(px + width * 0.42, py + height * 0.5);
    context.lineTo(px + width * 0.7, py + height * 0.24);
    context.lineTo(px + width * 0.94, py + height * 0.5);
    context.closePath();
    context.fill();
    context.stroke();
  }

  context.fillStyle = '#f1f5f9';
  context.font = `bold ${Math.max(8, Math.round(cellSize * 0.32))}px sans-serif`;
  context.textAlign = 'center';
  context.fillText(label, px + width / 2, py + height * 0.82);
  context.restore();
}

function drawRoadLanes(context: CanvasRenderingContext2D, geometry: MineMapGeometry): void {
  const { originX, originY, cellSize } = geometry;
  const terrainSize = TERRAIN_CONFIG.size;
  context.save();
  context.strokeStyle = 'rgba(214, 182, 86, 0.55)';
  context.lineWidth = Math.max(1, cellSize * 0.055);
  context.setLineDash([cellSize * 0.35, cellSize * 0.28]);
  context.beginPath();

  const topY = originY + (1 + 0.5) * cellSize;
  const bottomY = originY + (terrainSize - 2 + 0.5) * cellSize;
  const leftX = originX + (1 + 0.5) * cellSize;
  const rightX = originX + (terrainSize - 2 + 0.5) * cellSize;
  const pitStart = TERRAIN_CONFIG.pitOriginX * cellSize;
  const pitEnd = (TERRAIN_CONFIG.pitOriginX + GAMEPLAY_CONFIG.gridSize) * cellSize;

  context.moveTo(originX + pitStart, topY);
  context.lineTo(originX + pitEnd, topY);
  context.moveTo(originX + pitStart, bottomY);
  context.lineTo(originX + pitEnd, bottomY);
  context.moveTo(leftX, originY + pitStart);
  context.lineTo(leftX, originY + pitEnd);
  context.moveTo(rightX, originY + pitStart);
  context.lineTo(rightX, originY + pitEnd);
  context.stroke();
  context.restore();
}

function drawCharacter(
  context: CanvasRenderingContext2D,
  geometry: MineMapGeometry,
  character: MineCharacterPosition,
): void {
  if (
    character.x < 0 ||
    character.y < 0 ||
    character.x >= TERRAIN_CONFIG.size ||
    character.y >= TERRAIN_CONFIG.size ||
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
  character: MineCharacterPosition = TERRAIN_CONFIG.start,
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
  const terrainSize = TERRAIN_CONFIG.size;
  const cellSize = boardSize / terrainSize;
  const geometry: MineMapGeometry = { originX, originY, cellSize, boardSize };

  for (let y = 0; y < terrainSize; y += 1) {
    for (let x = 0; x < terrainSize; x += 1) {
      const zone = terrainZoneAt(x, y);
      context.fillStyle = ZONE_COLORS[zone];
      context.fillRect(
        originX + x * cellSize + 1,
        originY + y * cellSize + 1,
        cellSize - 2,
        cellSize - 2,
      );
    }
  }

  drawRoadLanes(context, geometry);

  for (const cell of grid.cells) {
    const terrainX = TERRAIN_CONFIG.pitOriginX + cell.x;
    const terrainY = TERRAIN_CONFIG.pitOriginY + cell.y;
    const px = originX + terrainX * cellSize;
    const py = originY + terrainY * cellSize;
    context.fillStyle = BLOCK_COLORS[cell.blockClass];
    context.fillRect(px + 1, py + 1, cellSize - 2, cellSize - 2);

    if (cell.gradePct !== null) {
      context.fillStyle = cell.isOre ? '#101820' : '#aeb4bc';
      context.font = `${Math.max(8, Math.round(cellSize * 0.27))}px monospace`;
      context.textAlign = 'center';
      context.fillText(cell.gradePct.toFixed(2), px + cellSize / 2, py + cellSize / 2 + 2);
      context.textAlign = 'left';
      context.fillStyle = 'rgb(16 24 32 / 60%)';
      context.font = `${Math.max(7, Math.round(cellSize * 0.2))}px monospace`;
      context.fillText(benchLabel(cell.bench), px + 3, py + Math.max(9, cellSize * 0.3));
    }
  }

  context.strokeStyle = 'rgba(233, 228, 218, 0.16)';
  context.lineWidth = 1;
  context.beginPath();
  for (let i = 0; i <= terrainSize; i += 1) {
    const p = Math.round(originX + i * cellSize) + 0.5;
    const q = Math.round(originY + i * cellSize) + 0.5;
    context.moveTo(p, originY);
    context.lineTo(p, originY + boardSize);
    context.moveTo(originX, q);
    context.lineTo(originX + boardSize, q);
  }
  context.stroke();

  drawZoneDetails(context, geometry, 'office', TERRAIN_CONFIG.office, 'BUREAU');
  drawZoneDetails(context, geometry, 'plant', TERRAIN_CONFIG.plant, 'USINE');
  drawZoneDetails(context, geometry, 'dump', TERRAIN_CONFIG.dump, 'VERSE');

  drawCharacter(context, geometry, character);

  context.fillStyle = '#8b949e';
  context.textAlign = 'left';
  context.font = '11px monospace';
  context.fillText(
    `fosse ${grid.size}x${grid.size} x ${grid.benchCount} gradins | ${grid.extractedBlocks}/${grid.size * grid.size * grid.benchCount} blocs extraits`,
    originX,
    height - 10,
  );

  return geometry;
}

export function cellFromPointer(
  geometry: MineMapGeometry,
  offsetX: number,
  offsetY: number,
  gridSize: number = TERRAIN_CONFIG.size,
): { x: number; y: number } | null {
  if (geometry.cellSize <= 0) return null;
  const x = Math.floor((offsetX - geometry.originX) / geometry.cellSize);
  const y = Math.floor((offsetY - geometry.originY) / geometry.cellSize);
  if (x < 0 || y < 0 || x >= gridSize || y >= gridSize) return null;
  return { x, y };
}
