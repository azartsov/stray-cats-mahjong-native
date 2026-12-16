import type { LayoutSlot } from "./game";

const FACE_HEIGHT = 1.52;
const ROW_SHEAR = 0.045;
const COLUMN_SHEAR = 0.055;
const DEPTH_X = 0.065;
const DEPTH_Y = 0.13;
const TILE_PITCH = 1.035;
const FACE_RADIUS = 0.08;
const MAX_TILE_WIDTH = 92;
const PADDING = 5;

type Bounds = {
  minCol: number;
  maxCol: number;
  minRow: number;
  maxRow: number;
  maxLayer: number;
};

export const TILE_VIEW = {
  width: 1 + FACE_HEIGHT * ROW_SHEAR + DEPTH_X,
  height: FACE_HEIGHT + COLUMN_SHEAR + DEPTH_Y,
  shearX: ROW_SHEAR,
  shearY: COLUMN_SHEAR,
  depthX: DEPTH_X,
  depthY: DEPTH_Y,
  faceHeight: FACE_HEIGHT,
  faceRadius: FACE_RADIUS,
};

function project(col: number, row: number, layer: number) {
  const x = col * TILE_PITCH;
  const y = row * FACE_HEIGHT * TILE_PITCH;
  return {
    x: x - y * ROW_SHEAR - layer * DEPTH_X,
    y: y - x * COLUMN_SHEAR - layer * DEPTH_Y,
  };
}

export function getBoardMetrics(bounds: Bounds, viewportWidth: number, viewportHeight: number, scale = 1) {
  const { minCol, maxCol, minRow, maxRow, maxLayer } = bounds;
  const leftEdge = project(minCol, maxRow, maxLayer).x;
  const topEdge = project(maxCol, minRow, maxLayer).y;
  const width = project(maxCol, minRow, 0).x - leftEdge + TILE_VIEW.width;
  const height = project(minCol, maxRow, 0).y - topEdge + TILE_VIEW.height;
  const tileWidth = Math.min(
    MAX_TILE_WIDTH * scale,
    Math.max(1, viewportWidth - 2 * PADDING) / width,
    Math.max(1, viewportHeight - 2 * PADDING) / height,
  );

  return {
    padding: PADDING,
    leftEdge,
    topEdge,
    shellWidth: TILE_VIEW.width * tileWidth,
    shellHeight: TILE_VIEW.height * tileWidth,
    boardWidth: width * tileWidth + 2 * PADDING,
    boardHeight: height * tileWidth + 2 * PADDING,
    tileWidth,
  };
}

export type BoardMetrics = ReturnType<typeof getBoardMetrics>;

export function getTileLayoutPosition(tile: LayoutSlot, metrics: BoardMetrics) {
  const { x, y } = project(tile.col, tile.row, tile.layer);

  return {
    left: metrics.padding + (x - metrics.leftEdge) * metrics.tileWidth,
    top: metrics.padding + (y - metrics.topEdge) * metrics.tileWidth,
  };
}


const determinant = 1 - ROW_SHEAR * COLUMN_SHEAR;
export const TILE_LOCAL_DEPTH = {
  x: (DEPTH_X + DEPTH_Y * ROW_SHEAR) / determinant,
  y: (DEPTH_Y + DEPTH_X * COLUMN_SHEAR) / determinant,
};
const r = FACE_RADIUS;
// The rounded silhouette is the inset face swept along the extrusion and expanded by the corner radius.
const silhouette = [
  [r, r],
  [1 - r, r],
  [1 - r + TILE_LOCAL_DEPTH.x, r + TILE_LOCAL_DEPTH.y],
  [1 - r + TILE_LOCAL_DEPTH.x, FACE_HEIGHT - r + TILE_LOCAL_DEPTH.y],
  [r + TILE_LOCAL_DEPTH.x, FACE_HEIGHT - r + TILE_LOCAL_DEPTH.y],
  [r, FACE_HEIGHT - r],
] as const;
const silhouetteEdges = silhouette.map(([x, y], index) => {
  const [nextX, nextY] = silhouette[(index + 1) % silhouette.length];
  const dx = nextX - x;
  const dy = nextY - y;
  return { x, y, dx, dy, lengthSquared: dx * dx + dy * dy };
});

function containsTilePoint(projectedX: number, projectedY: number) {
  const localX = projectedX - FACE_HEIGHT * ROW_SHEAR;
  const localY = projectedY - COLUMN_SHEAR;
  const x = (localX + localY * ROW_SHEAR) / determinant;
  const y = (localY + localX * COLUMN_SHEAR) / determinant;

  let inside = true;
  for (const edge of silhouetteEdges) {
    const offsetX = x - edge.x;
    const offsetY = y - edge.y;
    if (edge.dx * offsetY - edge.dy * offsetX < 0) inside = false;

    const along = Math.max(0, Math.min(1, (offsetX * edge.dx + offsetY * edge.dy) / edge.lengthSquared));
    const distanceX = offsetX - along * edge.dx;
    const distanceY = offsetY - along * edge.dy;
    if (distanceX * distanceX + distanceY * distanceY <= r * r) return true;
  }
  return inside;
}

type PositionedTile<Tile> = { tile: Tile; left: number; top: number };

export function positionTiles<Tile extends LayoutSlot>(tiles: Tile[], metrics: BoardMetrics): PositionedTile<Tile>[] {
  return tiles
    .map((tile) => ({ tile, ...getTileLayoutPosition(tile, metrics) }))
    .sort((a, b) => a.tile.layer - b.tile.layer || a.tile.row - b.tile.row || a.tile.col - b.tile.col);
}

export function getTileAtPoint<Tile>(
  tiles: PositionedTile<Tile>[],
  tileWidth: number,
  x: number,
  y: number,
): Tile | undefined {
  for (let index = tiles.length - 1; index >= 0; index -= 1) {
    const { tile, left, top } = tiles[index];
    const localX = (x - left) / tileWidth;
    const localY = (y - top) / tileWidth;
    if (localX >= 0 && localX <= TILE_VIEW.width && localY >= 0 && localY <= TILE_VIEW.height
      && containsTilePoint(localX, localY)) {
      return tile;
    }
  }
  return undefined;
}
