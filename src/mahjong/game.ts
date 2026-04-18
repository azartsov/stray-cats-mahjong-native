import type { CatBreedId } from "../game/types";

export type MahjongBreedId = Extract<CatBreedId, "kaoMani" | "thai" | "calico" | "tuxedo" | "ginger" | "russianBlue">;

export const CAT_FACE_IDS = ["kaoMani", "thai", "calico", "tuxedo", "ginger", "russianBlue"] as const satisfies readonly MahjongBreedId[];
export const EXTRA_FACE_IDS = ["yarnBall", "fishBone", "milkBottle", "pawPrint", "bell", "moonCat"] as const;

export type ExtraFaceId = (typeof EXTRA_FACE_IDS)[number];
export type MahjongFaceId = MahjongBreedId | ExtraFaceId;

export type TileFace = {
  id: MahjongFaceId;
  name: string;
  shortName: string;
  kind: "breed" | "icon";
  breedId?: MahjongBreedId;
  lineColor: string;
  palette: {
    frameTop: string;
    frameBottom: string;
    accent: string;
    shadow: string;
  };
};

export type LayoutSlot = {
  row: number;
  col: number;
  layer: number;
};

export type MahjongTile = LayoutSlot & {
  id: string;
  faceId: MahjongFaceId;
  removed: boolean;
};

export type LayoutTemplate = {
  key: string;
  name: string;
  difficulty: number;
  slots: LayoutSlot[];
};

export type LevelConfig = {
  level: number;
  title: string;
  badge: string;
  layout: LayoutTemplate;
  tileCount: number;
  hints: number;
  reshuffles: number;
  scoreMultiplier: number;
  difficultyLabel: string;
};

type Segment = {
  layer: number;
  startRow: number;
  rowCount: number;
  startCol: number;
  colCount: number;
};

const TILE_IVORY_PALETTE = {
  frameTop: "#fff8ec",
  frameBottom: "#f3ead8",
  accent: "#e5d5bb",
  shadow: "#b9a98d",
};

const FACE_PALETTES: Record<MahjongFaceId, TileFace> = {
  kaoMani: {
    id: "kaoMani",
    name: "Као-мани",
    shortName: "KM",
    kind: "breed",
    breedId: "kaoMani",
    lineColor: "#7da9c8",
    palette: TILE_IVORY_PALETTE,
  },
  thai: {
    id: "thai",
    name: "Тайская",
    shortName: "TH",
    kind: "breed",
    breedId: "thai",
    lineColor: "#775147",
    palette: TILE_IVORY_PALETTE,
  },
  calico: {
    id: "calico",
    name: "Калико",
    shortName: "CL",
    kind: "breed",
    breedId: "calico",
    lineColor: "#d86d44",
    palette: TILE_IVORY_PALETTE,
  },
  tuxedo: {
    id: "tuxedo",
    name: "Тукседо",
    shortName: "TX",
    kind: "breed",
    breedId: "tuxedo",
    lineColor: "#384055",
    palette: TILE_IVORY_PALETTE,
  },
  ginger: {
    id: "ginger",
    name: "Рыжий",
    shortName: "GN",
    kind: "breed",
    breedId: "ginger",
    lineColor: "#c56d1e",
    palette: TILE_IVORY_PALETTE,
  },
  russianBlue: {
    id: "russianBlue",
    name: "Голубая",
    shortName: "RB",
    kind: "breed",
    breedId: "russianBlue",
    lineColor: "#6c879f",
    palette: TILE_IVORY_PALETTE,
  },
  yarnBall: {
    id: "yarnBall",
    name: "Клубок",
    shortName: "YR",
    kind: "icon",
    lineColor: "#ba6a26",
    palette: TILE_IVORY_PALETTE,
  },
  fishBone: {
    id: "fishBone",
    name: "Рыбка",
    shortName: "FS",
    kind: "icon",
    lineColor: "#6f8fb8",
    palette: TILE_IVORY_PALETTE,
  },
  milkBottle: {
    id: "milkBottle",
    name: "Молоко",
    shortName: "MK",
    kind: "icon",
    lineColor: "#7c879e",
    palette: TILE_IVORY_PALETTE,
  },
  pawPrint: {
    id: "pawPrint",
    name: "Лапка",
    shortName: "PW",
    kind: "icon",
    lineColor: "#c56f63",
    palette: TILE_IVORY_PALETTE,
  },
  bell: {
    id: "bell",
    name: "Колокольчик",
    shortName: "BL",
    kind: "icon",
    lineColor: "#b88512",
    palette: TILE_IVORY_PALETTE,
  },
  moonCat: {
    id: "moonCat",
    name: "Лунный кот",
    shortName: "MN",
    kind: "icon",
    lineColor: "#6d68b7",
    palette: TILE_IVORY_PALETTE,
  },
};

function buildSlots(segments: Segment[]): LayoutSlot[] {
  const slots: LayoutSlot[] = [];

  for (const segment of segments) {
    for (let rowOffset = 0; rowOffset < segment.rowCount; rowOffset += 1) {
      for (let colOffset = 0; colOffset < segment.colCount; colOffset += 1) {
        slots.push({
          layer: segment.layer,
          row: segment.startRow + rowOffset,
          col: segment.startCol + colOffset,
        });
      }
    }
  }

  return slots.sort((left, right) => left.layer - right.layer || left.row - right.row || left.col - right.col);
}

function createLayoutTemplate(key: string, name: string, difficulty: number, segments: Segment[]): LayoutTemplate {
  const slots = buildSlots(segments);

  if (slots.length < 12 || slots.length % 2 !== 0) {
    throw new Error(`Layout ${key} must contain an even tile count of at least 12, received ${slots.length}`);
  }

  return { key, name, difficulty, slots };
}

function createManualLayoutTemplate(key: string, name: string, difficulty: number, slots: LayoutSlot[]): LayoutTemplate {
  const sortedSlots = [...slots].sort((left, right) => left.layer - right.layer || left.row - right.row || left.col - right.col);

  if (sortedSlots.length < 12 || sortedSlots.length % 2 !== 0) {
    throw new Error(`Layout ${key} must contain an even tile count of at least 12, received ${sortedSlots.length}`);
  }

  return { key, name, difficulty, slots: sortedSlots };
}

const EARLY_LAYOUT_TEMPLATES: LayoutTemplate[] = [
  createManualLayoutTemplate("doorstep-arch", "Арка у подъезда", 1, [
    { layer: 0, row: 2, col: 0 },
    { layer: 0, row: 2, col: 1 },
    { layer: 0, row: 2, col: 2 },
    { layer: 0, row: 2, col: 3 },
    { layer: 0, row: 2, col: 4 },
    { layer: 0, row: 2, col: 5 },
    { layer: 0, row: 1, col: 1 },
    { layer: 0, row: 1, col: 2 },
    { layer: 0, row: 1, col: 3 },
    { layer: 0, row: 1, col: 4 },
    { layer: 1, row: 0, col: 2 },
    { layer: 1, row: 0, col: 3 },
  ]),
  createManualLayoutTemplate("lantern-knot", "Уличный фонарь", 1, [
    { layer: 0, row: 0, col: 2 },
    { layer: 0, row: 1, col: 1 },
    { layer: 0, row: 1, col: 2 },
    { layer: 0, row: 1, col: 3 },
    { layer: 0, row: 2, col: 0 },
    { layer: 0, row: 2, col: 1 },
    { layer: 0, row: 2, col: 2 },
    { layer: 0, row: 2, col: 3 },
    { layer: 0, row: 2, col: 4 },
    { layer: 0, row: 3, col: 1 },
    { layer: 0, row: 3, col: 2 },
    { layer: 0, row: 3, col: 3 },
    { layer: 0, row: 4, col: 2 },
    { layer: 1, row: 1, col: 2 },
    { layer: 1, row: 2, col: 1 },
    { layer: 1, row: 2, col: 3 },
  ]),
  createManualLayoutTemplate("fishbone-turn", "Рыбья косточка", 2, [
    { layer: 0, row: 0, col: 2 },
    { layer: 0, row: 0, col: 3 },
    { layer: 0, row: 0, col: 4 },
    { layer: 0, row: 1, col: 1 },
    { layer: 0, row: 1, col: 2 },
    { layer: 0, row: 1, col: 3 },
    { layer: 0, row: 1, col: 4 },
    { layer: 0, row: 1, col: 5 },
    { layer: 0, row: 2, col: 0 },
    { layer: 0, row: 2, col: 1 },
    { layer: 0, row: 2, col: 2 },
    { layer: 0, row: 2, col: 3 },
    { layer: 0, row: 2, col: 4 },
    { layer: 0, row: 2, col: 5 },
    { layer: 0, row: 2, col: 6 },
    { layer: 0, row: 3, col: 2 },
    { layer: 0, row: 3, col: 3 },
    { layer: 0, row: 3, col: 4 },
    { layer: 1, row: 1, col: 3 },
    { layer: 1, row: 2, col: 3 },
  ]),
  createManualLayoutTemplate("courtyard-bell", "Дворовый колокол", 2, [
    { layer: 0, row: 0, col: 3 },
    { layer: 0, row: 0, col: 4 },
    { layer: 0, row: 1, col: 2 },
    { layer: 0, row: 1, col: 3 },
    { layer: 0, row: 1, col: 4 },
    { layer: 0, row: 1, col: 5 },
    { layer: 0, row: 2, col: 1 },
    { layer: 0, row: 2, col: 2 },
    { layer: 0, row: 2, col: 3 },
    { layer: 0, row: 2, col: 4 },
    { layer: 0, row: 2, col: 5 },
    { layer: 0, row: 2, col: 6 },
    { layer: 0, row: 3, col: 0 },
    { layer: 0, row: 3, col: 1 },
    { layer: 0, row: 3, col: 2 },
    { layer: 0, row: 3, col: 3 },
    { layer: 0, row: 3, col: 4 },
    { layer: 0, row: 3, col: 5 },
    { layer: 0, row: 3, col: 6 },
    { layer: 0, row: 3, col: 7 },
    { layer: 0, row: 4, col: 2 },
    { layer: 0, row: 4, col: 3 },
    { layer: 0, row: 4, col: 4 },
    { layer: 0, row: 4, col: 5 },
  ]),
  createManualLayoutTemplate("crescent-stairs", "Лунный серп", 3, [
    { layer: 0, row: 0, col: 4 },
    { layer: 0, row: 0, col: 5 },
    { layer: 0, row: 1, col: 2 },
    { layer: 0, row: 1, col: 3 },
    { layer: 0, row: 1, col: 4 },
    { layer: 0, row: 1, col: 5 },
    { layer: 0, row: 2, col: 1 },
    { layer: 0, row: 2, col: 2 },
    { layer: 0, row: 2, col: 3 },
    { layer: 0, row: 2, col: 5 },
    { layer: 0, row: 2, col: 6 },
    { layer: 0, row: 2, col: 7 },
    { layer: 0, row: 3, col: 0 },
    { layer: 0, row: 3, col: 1 },
    { layer: 0, row: 3, col: 2 },
    { layer: 0, row: 3, col: 5 },
    { layer: 0, row: 3, col: 6 },
    { layer: 0, row: 3, col: 7 },
    { layer: 0, row: 4, col: 1 },
    { layer: 0, row: 4, col: 2 },
    { layer: 0, row: 4, col: 3 },
    { layer: 0, row: 4, col: 4 },
    { layer: 0, row: 4, col: 5 },
    { layer: 0, row: 5, col: 3 },
    { layer: 0, row: 5, col: 4 },
    { layer: 0, row: 5, col: 5 },
    { layer: 1, row: 2, col: 4 },
    { layer: 1, row: 3, col: 4 },
  ]),
  createManualLayoutTemplate("cat-mask", "Кошачья маска", 3, [
    { layer: 0, row: 0, col: 2 },
    { layer: 0, row: 0, col: 5 },
    { layer: 0, row: 1, col: 1 },
    { layer: 0, row: 1, col: 2 },
    { layer: 0, row: 1, col: 3 },
    { layer: 0, row: 1, col: 4 },
    { layer: 0, row: 1, col: 5 },
    { layer: 0, row: 1, col: 6 },
    { layer: 0, row: 2, col: 0 },
    { layer: 0, row: 2, col: 1 },
    { layer: 0, row: 2, col: 2 },
    { layer: 0, row: 2, col: 3 },
    { layer: 0, row: 2, col: 4 },
    { layer: 0, row: 2, col: 5 },
    { layer: 0, row: 2, col: 6 },
    { layer: 0, row: 2, col: 7 },
    { layer: 0, row: 3, col: 1 },
    { layer: 0, row: 3, col: 2 },
    { layer: 0, row: 3, col: 5 },
    { layer: 0, row: 3, col: 6 },
    { layer: 0, row: 4, col: 1 },
    { layer: 0, row: 4, col: 2 },
    { layer: 0, row: 4, col: 3 },
    { layer: 0, row: 4, col: 4 },
    { layer: 0, row: 4, col: 5 },
    { layer: 0, row: 4, col: 6 },
    { layer: 1, row: 1, col: 2 },
    { layer: 1, row: 1, col: 3 },
    { layer: 1, row: 1, col: 4 },
    { layer: 1, row: 1, col: 5 },
    { layer: 1, row: 2, col: 3 },
    { layer: 1, row: 2, col: 4 },
  ]),
];

export const LAYOUT_TEMPLATES: LayoutTemplate[] = [
  createLayoutTemplate("alley-steps", "Аллейные ступени", 1, [
    { layer: 0, startRow: 0, rowCount: 6, startCol: 2, colCount: 8 },
    { layer: 1, startRow: 1, rowCount: 4, startCol: 3, colCount: 6 },
  ]),
  createLayoutTemplate("rooftop-terrace", "Крыши двора", 2, [
    { layer: 0, startRow: 0, rowCount: 6, startCol: 1, colCount: 10 },
    { layer: 1, startRow: 1, rowCount: 3, startCol: 4, colCount: 4 },
  ]),
  createLayoutTemplate("market-line", "Ночной рынок", 3, [
    { layer: 0, startRow: 0, rowCount: 4, startCol: 0, colCount: 12 },
    { layer: 1, startRow: 0, rowCount: 4, startCol: 3, colCount: 6 },
  ]),
  createLayoutTemplate("courtyard-gate", "Арка двора", 4, [
    { layer: 0, startRow: 0, rowCount: 6, startCol: 1, colCount: 10 },
    { layer: 1, startRow: 2, rowCount: 2, startCol: 3, colCount: 6 },
  ]),
  createLayoutTemplate("watchtower", "Сторожевая башня", 5, [
    { layer: 0, startRow: 0, rowCount: 6, startCol: 2, colCount: 8 },
    { layer: 1, startRow: 1, rowCount: 4, startCol: 4, colCount: 4 },
    { layer: 2, startRow: 2, rowCount: 2, startCol: 4, colCount: 4 },
  ]),
  createLayoutTemplate("cat-temple", "Храм бродячих котов", 6, [
    { layer: 0, startRow: 1, rowCount: 4, startCol: 2, colCount: 8 },
    { layer: 1, startRow: 0, rowCount: 5, startCol: 4, colCount: 4 },
    { layer: 2, startRow: 1, rowCount: 4, startCol: 5, colCount: 3 },
    { layer: 3, startRow: 2, rowCount: 2, startCol: 4, colCount: 4 },
  ]),
];

const LEVEL_BADGES = ["Тёплый старт", "Лунный патруль", "Город просыпается", "Крыши зовут", "Густой туман", "Последний квартал"];
const DIFFICULTY_LABELS = ["Очень легко", "Легко", "Средне", "Выше среднего", "Сложно", "Очень сложно"];
const MIN_TILE_COUNT = 12;
const MAX_TILE_COUNT = 72;
const LEVEL_TILE_STEP = 4;

export function getTileFace(faceId: MahjongFaceId): TileFace {
  return FACE_PALETTES[faceId];
}

export function getAllFaceIds(): MahjongFaceId[] {
  return [...CAT_FACE_IDS, ...EXTRA_FACE_IDS];
}

export function getLevelTileCount(level: number): number {
  const normalizedLevel = Math.max(1, Math.floor(level));
  return Math.min(MAX_TILE_COUNT, MIN_TILE_COUNT + (normalizedLevel - 1) * LEVEL_TILE_STEP);
}

export function getLevelConfig(level: number): LevelConfig {
  const normalizedLevel = Math.max(1, Math.floor(level));
  const earlyTemplate = EARLY_LAYOUT_TEMPLATES[normalizedLevel - 1] ?? null;
  const tileCount = getLevelTileCount(normalizedLevel);
  const templateIndex = Math.min(LAYOUT_TEMPLATES.length - 1, Math.max(0, Math.floor((normalizedLevel - 4) / 3)));
  const layout = earlyTemplate ?? LAYOUT_TEMPLATES[templateIndex];
  const resolvedTileCount = earlyTemplate ? earlyTemplate.slots.length : Math.min(layout.slots.length, tileCount);
  const badge = LEVEL_BADGES[Math.min(LEVEL_BADGES.length - 1, earlyTemplate ? earlyTemplate.difficulty - 1 : templateIndex)];
  const hints = Math.max(0, 3 - Math.floor((normalizedLevel - 1) / 6));
  const reshuffles = Math.max(1, 3 - Math.floor((normalizedLevel - 1) / 5));
  const scoreMultiplier = 1 + (normalizedLevel - 1) * 0.08;

  return {
    level: normalizedLevel,
    title: `Ночь ${normalizedLevel}`,
    badge,
    layout,
    tileCount: resolvedTileCount,
    hints,
    reshuffles,
    scoreMultiplier,
    difficultyLabel: DIFFICULTY_LABELS[Math.min(DIFFICULTY_LABELS.length - 1, layout.difficulty - 1)],
  };
}

function createLookup(slots: LayoutSlot[]) {
  const lookup = new Set(slots.map((slot) => getSlotKey(slot)));
  return lookup;
}

export function getSlotKey(slot: LayoutSlot): string {
  return `${slot.layer}:${slot.row}:${slot.col}`;
}

export function isSlotFree(slot: LayoutSlot, remainingSlots: LayoutSlot[]): boolean {
  const lookup = createLookup(remainingSlots);
  const covered = lookup.has(getSlotKey({ ...slot, layer: slot.layer + 1 }));
  const leftBlocked = lookup.has(getSlotKey({ ...slot, col: slot.col - 1 }));
  const rightBlocked = lookup.has(getSlotKey({ ...slot, col: slot.col + 1 }));
  return !covered && (!leftBlocked || !rightBlocked);
}

export function getFreeSlots(slots: LayoutSlot[]): LayoutSlot[] {
  return slots.filter((slot) => isSlotFree(slot, slots));
}

function shuffleItems<Value>(items: readonly Value[]): Value[] {
  const next = [...items];

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }

  return next;
}

function removeSlots(slots: LayoutSlot[], slotIds: Set<string>): LayoutSlot[] {
  return slots.filter((slot) => !slotIds.has(getSlotKey(slot)));
}

function chooseFreePair(freeSlots: LayoutSlot[]): [LayoutSlot, LayoutSlot] {
  const sorted = shuffleItems(freeSlots).sort((left, right) => left.layer - right.layer || left.row - right.row || left.col - right.col);
  return [sorted[0], sorted[sorted.length - 1]];
}

function buildRemovalOrder(slots: LayoutSlot[], maxAttempts = 120): LayoutSlot[][] {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    let remainingSlots = shuffleItems(slots);
    const order: LayoutSlot[][] = [];
    let valid = true;

    while (remainingSlots.length > 0) {
      const freeSlots = getFreeSlots(remainingSlots);

      if (freeSlots.length < 2) {
        valid = false;
        break;
      }

      const [firstSlot, secondSlot] = chooseFreePair(freeSlots);
      order.push([firstSlot, secondSlot]);
      remainingSlots = removeSlots(remainingSlots, new Set([getSlotKey(firstSlot), getSlotKey(secondSlot)]));
    }

    if (valid && order.length === slots.length / 2) {
      return order;
    }
  }

  throw new Error("Unable to build a solvable removal order for the selected layout");
}

function buildFacePairs(pairCount: number): MahjongFaceId[] {
  const pairs: MahjongFaceId[] = [];

  for (const faceId of getAllFaceIds()) {
    pairs.push(faceId, faceId, faceId);
  }

  return shuffleItems(pairs).slice(0, pairCount);
}

export function createSolvableDeal(levelConfig: LevelConfig): MahjongTile[] {
  const removalOrder = buildRemovalOrder(levelConfig.layout.slots);
  const pairCount = Math.max(1, Math.floor(levelConfig.tileCount / 2));
  const selectedOrder = removalOrder.slice(-pairCount);
  const pairFaces = buildFacePairs(pairCount);

  return selectedOrder.flatMap((pairSlots, pairIndex) => {
    const faceId = pairFaces[pairIndex];

    return pairSlots.map((slot, tileIndex) => ({
      id: `${levelConfig.layout.key}:${pairIndex}:${tileIndex}`,
      faceId,
      removed: false,
      row: slot.row,
      col: slot.col,
      layer: slot.layer,
    }));
  });
}

export function isTileFree(tile: MahjongTile, tiles: MahjongTile[]): boolean {
  if (tile.removed) {
    return false;
  }

  const activeTiles = tiles.filter((candidate) => !candidate.removed);
  const covered = activeTiles.some(
    (candidate) => candidate.id !== tile.id && candidate.row === tile.row && candidate.col === tile.col && candidate.layer > tile.layer,
  );
  const leftBlocked = activeTiles.some(
    (candidate) => candidate.id !== tile.id && candidate.row === tile.row && candidate.col === tile.col - 1 && candidate.layer === tile.layer,
  );
  const rightBlocked = activeTiles.some(
    (candidate) => candidate.id !== tile.id && candidate.row === tile.row && candidate.col === tile.col + 1 && candidate.layer === tile.layer,
  );

  return !covered && (!leftBlocked || !rightBlocked);
}

export function getFreeTiles(tiles: MahjongTile[]): MahjongTile[] {
  return tiles.filter((tile) => isTileFree(tile, tiles));
}

export function findHintPair(tiles: MahjongTile[]): [MahjongTile, MahjongTile] | null {
  const freeTiles = getFreeTiles(tiles);
  const groupedByFace = new Map<MahjongFaceId, MahjongTile[]>();

  for (const tile of freeTiles) {
    const faceTiles = groupedByFace.get(tile.faceId) ?? [];
    faceTiles.push(tile);
    groupedByFace.set(tile.faceId, faceTiles);
  }

  for (const [, faceTiles] of groupedByFace) {
    if (faceTiles.length >= 2) {
      return [faceTiles[0], faceTiles[1]];
    }
  }

  return null;
}

export function removeMatchingPair(tiles: MahjongTile[], firstTileId: string, secondTileId: string): MahjongTile[] {
  const idsToRemove = new Set([firstTileId, secondTileId]);
  return tiles.map((tile) => (idsToRemove.has(tile.id) ? { ...tile, removed: true } : tile));
}

export function isBoardCleared(tiles: MahjongTile[]): boolean {
  return tiles.every((tile) => tile.removed);
}

export function getRemainingTileCount(tiles: MahjongTile[]): number {
  return tiles.filter((tile) => !tile.removed).length;
}

export function getRemainingPairCount(tiles: MahjongTile[]): number {
  return getRemainingTileCount(tiles) / 2;
}

export function getPairScore(levelConfig: LevelConfig, removedPairs: number, layer: number, streak: number): number {
  const baseScore = 120;
  const levelBonus = Math.round(baseScore * (levelConfig.scoreMultiplier - 1));
  const layerBonus = layer * 24;
  const streakBonus = Math.max(0, streak - 1) * 18;
  const clearTempoBonus = Math.min(removedPairs, 12) * 4;
  return baseScore + levelBonus + layerBonus + streakBonus + clearTempoBonus;
}

function buildFacePairsFromRemainingTiles(tiles: MahjongTile[]): MahjongFaceId[] {
  const counts = new Map<MahjongFaceId, number>();

  for (const tile of tiles) {
    if (tile.removed) {
      continue;
    }

    counts.set(tile.faceId, (counts.get(tile.faceId) ?? 0) + 1);
  }

  const pairs: MahjongFaceId[] = [];

  for (const [faceId, count] of counts) {
    for (let index = 0; index < count / 2; index += 1) {
      pairs.push(faceId);
    }
  }

  return shuffleItems(pairs);
}

export function reshuffleRemainingTiles(tiles: MahjongTile[]): MahjongTile[] {
  const activeTiles = tiles.filter((tile) => !tile.removed);

  if (activeTiles.length === 0) {
    return tiles;
  }

  const remainingSlots = activeTiles.map((tile) => ({ row: tile.row, col: tile.col, layer: tile.layer }));
  const removalOrder = buildRemovalOrder(remainingSlots);
  const pairFaces = buildFacePairsFromRemainingTiles(activeTiles);
  const nextTilesBySlot = new Map<string, MahjongTile>();
  const currentTiles = shuffleItems(activeTiles);
  let currentIndex = 0;

  removalOrder.forEach((pairSlots, pairIndex) => {
    const faceId = pairFaces[pairIndex];

    pairSlots.forEach((slot) => {
      const currentTile = currentTiles[currentIndex];
      currentIndex += 1;
      nextTilesBySlot.set(getSlotKey(slot), {
        ...currentTile,
        faceId,
        removed: false,
        row: slot.row,
        col: slot.col,
        layer: slot.layer,
      });
    });
  });

  return tiles.map((tile) => (tile.removed ? tile : nextTilesBySlot.get(getSlotKey(tile)) ?? tile));
}

export function getLayoutBounds(slots: LayoutSlot[]) {
  return slots.reduce(
    (bounds, slot) => ({
      maxCol: Math.max(bounds.maxCol, slot.col),
      maxLayer: Math.max(bounds.maxLayer, slot.layer),
      maxRow: Math.max(bounds.maxRow, slot.row),
    }),
    { maxCol: 0, maxLayer: 0, maxRow: 0 },
  );
}