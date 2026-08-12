import type { CatBreedId } from "../game/types";

export type MahjongBreedId = Extract<CatBreedId, "kaoMani" | "persian" | "maineCoon" | "norwegianForest" | "burmese" | "thai" | "calico" | "tuxedo" | "ginger" | "russianBlue">;

export const CAT_FACE_IDS = ["kaoMani", "persian", "maineCoon", "norwegianForest", "burmese", "thai", "calico", "tuxedo", "ginger", "russianBlue"] as const satisfies readonly MahjongBreedId[];
export const EXTRA_FACE_IDS = ["yarnBall", "fishBone", "milkBottle", "pawPrint", "bell", "moonCat"] as const;
const LEVEL_GROUP_FACE_IDS = ["yarnBall", "fishBone", "milkBottle", "pawPrint", "bell", "kaoMani", "calico", "tuxedo", "ginger", "russianBlue", "moonCat", "persian", "maineCoon", "norwegianForest", "burmese", "thai"] as const satisfies readonly MahjongFaceId[];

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
  facePool: MahjongFaceId[];
  faceVarietyCount: number;
  hints: number;
  reshuffles: number;
  scoreMultiplier: number;
  difficultyLabel: string;
};

const TILE_ASPECT_RATIO = 1.52;
const TILE_STEP_X_RATIO = 1;
const TILE_STEP_Y_RATIO = 1;
const TILE_LAYER_SHIFT_RATIO = 0;
const TILE_LAYER_LIFT_RATIO = 0;
const TILE_OVERLAP_EPSILON = 0.02;

type Segment = {
  layer: number;
  startRow: number;
  rowCount: number;
  startCol: number;
  colCount: number;
};

const TILE_IVORY_PALETTE = {
  frameTop: "#fffaf3",
  frameBottom: "#eee4d3",
  accent: "#b6bcc5",   // soft grey band / side transition
  shadow: "#7a838f",   // lower grey half / deep edge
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
  persian: {
    id: "persian",
    name: "Персидская",
    shortName: "PS",
    kind: "breed",
    breedId: "persian",
    lineColor: "#a77b68",
    palette: TILE_IVORY_PALETTE,
  },
  maineCoon: {
    id: "maineCoon",
    name: "Мэйн-кун",
    shortName: "MC",
    kind: "breed",
    breedId: "maineCoon",
    lineColor: "#624633",
    palette: TILE_IVORY_PALETTE,
  },
  norwegianForest: {
    id: "norwegianForest",
    name: "Норвежский лесной",
    shortName: "NF",
    kind: "breed",
    breedId: "norwegianForest",
    lineColor: "#6b4a34",
    palette: TILE_IVORY_PALETTE,
  },
  burmese: {
    id: "burmese",
    name: "Бурма",
    shortName: "BU",
    kind: "breed",
    breedId: "burmese",
    lineColor: "#7a5241",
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

  const lookup = new Set(sortedSlots.map((slot) => getSlotKey(slot)));
  const unsupportedSlots = sortedSlots.filter(
    (slot) => slot.layer > 0 && !lookup.has(getSlotKey({ ...slot, layer: slot.layer - 1 })),
  );

  if (unsupportedSlots.length > 0) {
    throw new Error(
      `Layout ${key} contains unsupported upper tiles: ${unsupportedSlots
        .map((slot) => getSlotKey(slot))
        .join(", ")}`,
    );
  }

  return { key, name, difficulty, slots: sortedSlots };
}

function favorPortraitLayout(template: LayoutTemplate): LayoutTemplate {
  return template;
}

function buildCenteredRowSlots(layer: number, startRow: number, rowWidths: number[], centerCol: number): LayoutSlot[] {
  const slots: LayoutSlot[] = [];

  rowWidths.forEach((rowWidth, rowOffset) => {
    const startCol = centerCol - Math.floor(rowWidth / 2);

    for (let colOffset = 0; colOffset < rowWidth; colOffset += 1) {
      slots.push({
        layer,
        row: startRow + rowOffset,
        col: startCol + colOffset,
      });
    }
  });

  return slots;
}

function createPyramidLayoutTemplate(
  key: string,
  name: string,
  difficulty: number,
  bands: Array<{ layer: number; startRow: number; rowWidths: number[]; centerCol: number }>,
): LayoutTemplate {
  for (const band of bands) {
    for (let rowIndex = 0; rowIndex < band.rowWidths.length - 1; rowIndex += 1) {
      const upperRowWidth = band.rowWidths[rowIndex];
      const lowerRowWidth = band.rowWidths[rowIndex + 1];

      if (lowerRowWidth < upperRowWidth) {
        throw new Error(
          `Layout ${key} has unsupported row pyramid in layer ${band.layer}: row ${band.startRow + rowIndex} width ${upperRowWidth} exceeds row ${band.startRow + rowIndex + 1} width ${lowerRowWidth}`,
        );
      }
    }
  }

  const slots = bands.flatMap((band) => buildCenteredRowSlots(band.layer, band.startRow, band.rowWidths, band.centerCol));
  return createManualLayoutTemplate(key, name, difficulty, slots);
}

const EARLY_LAYOUT_TEMPLATES: LayoutTemplate[] = [
  createPyramidLayoutTemplate("warm-steps", "Тёплая ступенька", 1, [
    { layer: 0, startRow: 0, rowWidths: [4, 4], centerCol: 3 },
    { layer: 1, startRow: 0, rowWidths: [2], centerCol: 3 },
    { layer: 2, startRow: 0, rowWidths: [2], centerCol: 3 },
  ]),
  createPyramidLayoutTemplate("courtyard-mound", "Дворовая горка", 1, [
    { layer: 0, startRow: 0, rowWidths: [4, 4, 4], centerCol: 3 },
    { layer: 1, startRow: 1, rowWidths: [2, 2], centerCol: 3 },
  ]),
  createPyramidLayoutTemplate("market-pyramid", "Рыночная пирамидка", 2, [
    { layer: 0, startRow: 0, rowWidths: [4, 4, 4, 6], centerCol: 4 },
    { layer: 1, startRow: 1, rowWidths: [2], centerCol: 4 },
  ]),
  createPyramidLayoutTemplate("roof-mound", "Крыши холмом", 2, [
    { layer: 0, startRow: 0, rowWidths: [4, 4, 4, 6], centerCol: 4 },
    { layer: 1, startRow: 1, rowWidths: [4], centerCol: 4 },
    { layer: 2, startRow: 1, rowWidths: [2], centerCol: 4 },
  ]),
  createPyramidLayoutTemplate("moon-terrace", "Лунная терраса", 3, [
    { layer: 0, startRow: 0, rowWidths: [6, 6, 6, 6], centerCol: 5 },
    { layer: 1, startRow: 1, rowWidths: [4], centerCol: 5 },
  ]),
  createPyramidLayoutTemplate("cat-shrine", "Кошачий курган", 3, [
    { layer: 0, startRow: 0, rowWidths: [6, 6, 6, 6], centerCol: 5 },
    { layer: 1, startRow: 1, rowWidths: [4, 4], centerCol: 5 },
  ]),
].map(favorPortraitLayout);

export const LAYOUT_TEMPLATES: LayoutTemplate[] = [
  createPyramidLayoutTemplate("lane-pyramid", "Пирамида переулка", 1, [
    { layer: 0, startRow: 0, rowWidths: [6, 6, 6, 6, 8], centerCol: 5 },
    { layer: 1, startRow: 1, rowWidths: [4], centerCol: 5 },
  ]),
  createPyramidLayoutTemplate("courtyard-pyramid", "Пирамида двора", 2, [
    { layer: 0, startRow: 0, rowWidths: [6, 6, 6, 6, 8], centerCol: 5 },
    { layer: 1, startRow: 1, rowWidths: [4, 4], centerCol: 5 },
    { layer: 2, startRow: 1, rowWidths: [2], centerCol: 5 },
  ]),
  createPyramidLayoutTemplate("moon-pyramid", "Лунная пирамида", 3, [
    { layer: 0, startRow: 0, rowWidths: [6, 6, 6, 6, 8], centerCol: 5 },
    { layer: 1, startRow: 1, rowWidths: [6, 6], centerCol: 5 },
    { layer: 2, startRow: 1, rowWidths: [4], centerCol: 5 },
  ]),
  createPyramidLayoutTemplate("roof-pyramid", "Пирамида крыш", 4, [
    { layer: 0, startRow: 0, rowWidths: [6, 6, 6, 6, 8], centerCol: 5 },
    { layer: 1, startRow: 1, rowWidths: [6, 6], centerCol: 5 },
    { layer: 2, startRow: 1, rowWidths: [4, 4], centerCol: 5 },
    { layer: 3, startRow: 1, rowWidths: [2], centerCol: 5 },
  ]),
  createPyramidLayoutTemplate("temple-pyramid", "Храмовая пирамида", 5, [
    { layer: 0, startRow: 0, rowWidths: [4, 8, 8, 8, 8], centerCol: 5 },
    { layer: 1, startRow: 1, rowWidths: [8, 8], centerCol: 5 },
    { layer: 2, startRow: 1, rowWidths: [4, 4], centerCol: 5 },
    { layer: 3, startRow: 1, rowWidths: [4], centerCol: 5 },
  ]),
  createPyramidLayoutTemplate("grand-pyramid", "Большая пирамида", 6, [
    { layer: 0, startRow: 0, rowWidths: [8, 8, 8, 8, 8], centerCol: 6 },
    { layer: 1, startRow: 1, rowWidths: [8, 8], centerCol: 6 },
    { layer: 2, startRow: 1, rowWidths: [6, 6], centerCol: 6 },
    { layer: 3, startRow: 1, rowWidths: [4], centerCol: 6 },
  ]),
].map(favorPortraitLayout);

const LEVEL_BADGES = ["Тёплый старт", "Лунный патруль", "Город просыпается", "Крыши зовут", "Густой туман", "Последний квартал"];
const DIFFICULTY_LABELS = ["Очень легко", "Легко", "Средне", "Выше среднего", "Сложно", "Очень сложно"];
const MIN_TILE_COUNT = 12;
const MAX_TILE_COUNT = 72;
const LEVEL_TILE_STEP = 4;
export const LEVELS_PER_GROUP = 12;
export const LEVEL_GROUP_COUNT = LEVEL_GROUP_FACE_IDS.length;

export function getTileFace(faceId: MahjongFaceId): TileFace {
  return FACE_PALETTES[faceId];
}

export function getAllFaceIds(): MahjongFaceId[] {
  return [...CAT_FACE_IDS, ...EXTRA_FACE_IDS];
}

export function getFaceVarietyCountForLevel(level: number): number {
  void level;
  return getAllFaceIds().length;
}

export function getFacePoolForLevel(level: number): MahjongFaceId[] {
  void level;
  return getAllFaceIds();
}

export function getLevelGroupSymbolFaceId(groupIndex: number): MahjongFaceId {
  const faces = LEVEL_GROUP_FACE_IDS;
  const safeIndex = Math.max(0, Math.min(faces.length - 1, Math.floor(groupIndex)));
  return faces[safeIndex];
}

export function getLevelGroupIndex(level: number): number {
  const normalizedLevel = Math.max(1, Math.floor(level));
  return Math.floor((normalizedLevel - 1) / LEVELS_PER_GROUP);
}

export function getLevelRangeForGroup(groupIndex: number) {
  const safeGroupIndex = Math.max(0, Math.floor(groupIndex));
  const startLevel = safeGroupIndex * LEVELS_PER_GROUP + 1;
  const endLevel = startLevel + LEVELS_PER_GROUP - 1;

  return { startLevel, endLevel };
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
  const facePool = getFacePoolForLevel(normalizedLevel);
  const hints = 3;
  const reshuffles = Math.max(1, 3 - Math.floor((normalizedLevel - 1) / 5));
  const scoreMultiplier = 1 + (normalizedLevel - 1) * 0.08;

  return {
    level: normalizedLevel,
    title: `Ночь ${normalizedLevel}`,
    badge,
    layout,
    tileCount: resolvedTileCount,
    facePool,
    faceVarietyCount: facePool.length,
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

function getProjectedTileBounds(slot: LayoutSlot) {
  const left = slot.col * TILE_STEP_X_RATIO - slot.layer * TILE_LAYER_SHIFT_RATIO;
  const top = slot.row * TILE_STEP_Y_RATIO - slot.layer * (TILE_LAYER_LIFT_RATIO / TILE_ASPECT_RATIO);

  return {
    left,
    top,
    right: left + 1,
    bottom: top + 1,
  };
}

function tilesOverlap(left: LayoutSlot, right: LayoutSlot): boolean {
  const leftBounds = getProjectedTileBounds(left);
  const rightBounds = getProjectedTileBounds(right);

  return (
    Math.min(leftBounds.right, rightBounds.right) - Math.max(leftBounds.left, rightBounds.left) > TILE_OVERLAP_EPSILON
    && Math.min(leftBounds.bottom, rightBounds.bottom) - Math.max(leftBounds.top, rightBounds.top) > TILE_OVERLAP_EPSILON
  );
}

export function isSlotObscured(slot: LayoutSlot, remainingSlots: LayoutSlot[]): boolean {
  return remainingSlots.some(
    (candidate) =>
      getSlotKey(candidate) !== getSlotKey(slot)
      && candidate.layer === slot.layer
      && candidate.row > slot.row
      && tilesOverlap(slot, candidate),
  );
}

export function isSlotCovered(slot: LayoutSlot, remainingSlots: LayoutSlot[]): boolean {
  return remainingSlots.some((candidate) => candidate.layer > slot.layer && tilesOverlap(slot, candidate));
}

export function isSlotFree(slot: LayoutSlot, remainingSlots: LayoutSlot[]): boolean {
  const lookup = createLookup(remainingSlots);
  const covered = isSlotCovered(slot, remainingSlots);
  const obscured = isSlotObscured(slot, remainingSlots);
  const leftBlocked = lookup.has(getSlotKey({ ...slot, col: slot.col - 1 }));
  const rightBlocked = lookup.has(getSlotKey({ ...slot, col: slot.col + 1 }));
  return !covered && !obscured && (!leftBlocked || !rightBlocked);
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

function getMirroredFreeSlot(
  slot: LayoutSlot,
  lookup: Map<string, LayoutSlot>,
  bounds: ReturnType<typeof getLayoutBounds>,
) {
  return lookup.get(
    getSlotKey({
      layer: slot.layer,
      row: slot.row,
      col: bounds.minCol + bounds.maxCol - slot.col,
    }),
  ) ?? null;
}

function listCandidatePairs(freeSlots: LayoutSlot[]): Array<[LayoutSlot, LayoutSlot]> {
  const sorted = [...freeSlots].sort(
    (left, right) =>
      right.layer - left.layer
      || right.row - left.row
      || Math.abs(right.col - left.col)
      || left.col - right.col,
  );
  const bounds = getLayoutBounds(sorted);
  const lookup = new Map(sorted.map((slot) => [getSlotKey(slot), slot]));
  const mirroredCandidates: Array<{ pair: [LayoutSlot, LayoutSlot]; score: number }> = [];
  const visitedMirrorKeys = new Set<string>();

  for (const slot of sorted) {
    const slotKey = getSlotKey(slot);

    if (visitedMirrorKeys.has(slotKey)) {
      continue;
    }

    const mirroredSlot = getMirroredFreeSlot(slot, lookup, bounds);

    if (!mirroredSlot || mirroredSlot === slot) {
      continue;
    }

    const mirroredKey = getSlotKey(mirroredSlot);
    visitedMirrorKeys.add(slotKey);
    visitedMirrorKeys.add(mirroredKey);
    mirroredCandidates.push({
      pair: [slot, mirroredSlot],
      score: (slot.layer + mirroredSlot.layer) * 100 + (slot.row + mirroredSlot.row) * 10 + Math.abs(slot.col - mirroredSlot.col),
    });
  }

  if (mirroredCandidates.length > 0) {
    return mirroredCandidates.sort((left, right) => right.score - left.score).map((entry) => entry.pair);
  }

  const candidates: Array<{ pair: [LayoutSlot, LayoutSlot]; score: number }> = [];

  for (let leftIndex = 0; leftIndex < sorted.length - 1; leftIndex += 1) {
    for (let rightIndex = leftIndex + 1; rightIndex < sorted.length; rightIndex += 1) {
      const left = sorted[leftIndex];
      const right = sorted[rightIndex];
      candidates.push({
        pair: [left, right],
        score: (left.layer + right.layer) * 100 + (left.row + right.row) * 10 + Math.abs(left.col - right.col),
      });
    }
  }

  return candidates.sort((left, right) => right.score - left.score).map((entry) => entry.pair);
}

function findRemovalOrderWithBacktracking(slots: LayoutSlot[]): LayoutSlot[][] | null {
  const failedStates = new Set<string>();

  function search(remainingSlots: LayoutSlot[]): LayoutSlot[][] | null {
    if (remainingSlots.length === 0) {
      return [];
    }

    const stateKey = remainingSlots
      .map((slot) => getSlotKey(slot))
      .sort()
      .join("|");

    if (failedStates.has(stateKey)) {
      return null;
    }

    const freeSlots = getFreeSlots(remainingSlots);

    if (freeSlots.length < 2) {
      failedStates.add(stateKey);
      return null;
    }

    for (const [firstSlot, secondSlot] of listCandidatePairs(freeSlots)) {
      const nextSlots = removeSlots(remainingSlots, new Set([getSlotKey(firstSlot), getSlotKey(secondSlot)]));
      const suffix = search(nextSlots);

      if (suffix) {
        return [[firstSlot, secondSlot], ...suffix];
      }
    }

    failedStates.add(stateKey);
    return null;
  }

  return search([...slots].sort((left, right) => left.layer - right.layer || left.row - right.row || left.col - right.col));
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

  const fallbackOrder = findRemovalOrderWithBacktracking(slots);

  if (fallbackOrder) {
    return fallbackOrder;
  }

  throw new Error("Unable to build a solvable removal order for the selected layout");
}

function buildFacePairs(pairCount: number, facePool: MahjongFaceId[]): MahjongFaceId[] {
  const sourceFaces = facePool.length > 0 ? facePool : getAllFaceIds();
  const pairs: MahjongFaceId[] = [];

  while (pairs.length < pairCount) {
    pairs.push(...shuffleItems(sourceFaces));
  }

  return pairs.slice(0, pairCount);
}

// Returns a list of all slot keys that must be removed when removing `slot`
// (the slot itself plus all slots stacked directly above it in the same column).
function computeRemovalCascade(
  slot: LayoutSlot,
  slotSet: Set<string>,
  alreadyRemoved: Set<string>,
  maxLayer: number,
): string[] {
  const keys: string[] = [getSlotKey(slot)];

  for (let l = slot.layer + 1; l <= maxLayer; l += 1) {
    const key = getSlotKey({ row: slot.row, col: slot.col, layer: l });

    if (slotSet.has(key) && !alreadyRemoved.has(key)) {
      keys.push(key);
    } else {
      break;
    }
  }

  return keys;
}

function getVerticalMirrorSlot(
  slot: LayoutSlot,
  slotLookup: Map<string, LayoutSlot>,
  bounds: ReturnType<typeof getLayoutBounds>,
) {
  return slotLookup.get(
    getSlotKey({
      layer: slot.layer,
      row: slot.row,
      col: bounds.minCol + bounds.maxCol - slot.col,
    }),
  ) ?? null;
}

function removeSymmetricCandidatePairs(
  template: LayoutTemplate,
  candidates: LayoutSlot[],
  slotSet: Set<string>,
  removed: Set<string>,
  maxLayer: number,
  targetRemoveCount: number,
) {
  const bounds = getLayoutBounds(template.slots);
  const slotLookup = new Map(template.slots.map((slot) => [getSlotKey(slot), slot]));

  for (const slot of candidates) {
    if (removed.size >= targetRemoveCount) {
      break;
    }

    const mirroredSlot = getVerticalMirrorSlot(slot, slotLookup, bounds);

    if (!mirroredSlot || mirroredSlot === slot) {
      continue;
    }

    if (removed.has(getSlotKey(slot)) || removed.has(getSlotKey(mirroredSlot))) {
      continue;
    }

    const keysA = computeRemovalCascade(slot, slotSet, removed, maxLayer);
    const tempRemoved = new Set([...removed, ...keysA]);
    const keysB = computeRemovalCascade(mirroredSlot, slotSet, tempRemoved, maxLayer);
    const combinedKeys = [...keysA, ...keysB];
    const remaining = template.slots.length - removed.size - combinedKeys.length;

    if (remaining >= 12 && remaining % 2 === 0) {
      for (const key of combinedKeys) {
        removed.add(key);
      }
    }
  }
}

// Post-process a layout template by punching random holes through the stack.
// Every removed tile follows the support rule: removing (r,c,l) also removes
// all tiles stacked directly above it. Holes are always mirrored relative to the
// vertical axis of the template so the silhouette stays symmetric.
export function applyRandomGaps(template: LayoutTemplate, gapFraction: number): LayoutTemplate {
  const maxLayer = Math.max(...template.slots.map((s) => s.layer));

  if (maxLayer === 0 || template.slots.length < 16) {
    return template;
  }

  const slotSet = new Set(template.slots.map((s) => getSlotKey(s)));
  const removed = new Set<string>();
  const totalTargetRemoveCount = Math.max(2, Math.round(template.slots.length * gapFraction));
  const bounds = getLayoutBounds(template.slots);
  const lowerLayerCandidates = shuffleItems(
    template.slots.filter((s) => s.layer === 0 && s.col < (bounds.minCol + bounds.maxCol) / 2),
  );
  const upperLayerCandidates = shuffleItems(
    template.slots.filter((s) => s.layer > 0 && s.col < (bounds.minCol + bounds.maxCol) / 2),
  );
  const lowerLayerTarget = Math.min(totalTargetRemoveCount, Math.max(2, Math.round(totalTargetRemoveCount * 0.45)));

  removeSymmetricCandidatePairs(template, lowerLayerCandidates, slotSet, removed, maxLayer, lowerLayerTarget);
  removeSymmetricCandidatePairs(template, upperLayerCandidates, slotSet, removed, maxLayer, totalTargetRemoveCount);

  if (removed.size === 0) {
    return template;
  }

  return {
    ...template,
    key: template.key + "-g",
    slots: template.slots.filter((s) => !removed.has(getSlotKey(s))),
  };
}

export function createSolvableDeal(levelConfig: LevelConfig): MahjongTile[] {
  const removalOrder = buildRemovalOrder(levelConfig.layout.slots);
  const pairCount = Math.max(1, Math.floor(levelConfig.tileCount / 2));
  const selectedOrder = removalOrder.slice(-pairCount);
  const pairFaces = buildFacePairs(pairCount, levelConfig.facePool);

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
  const covered = isSlotCovered(tile, activeTiles);
  const obscured = isSlotObscured(tile, activeTiles);
  const leftBlocked = activeTiles.some(
    (candidate) => candidate.id !== tile.id && candidate.row === tile.row && candidate.col === tile.col - 1 && candidate.layer === tile.layer,
  );
  const rightBlocked = activeTiles.some(
    (candidate) => candidate.id !== tile.id && candidate.row === tile.row && candidate.col === tile.col + 1 && candidate.layer === tile.layer,
  );

  return !covered && !obscured && (!leftBlocked || !rightBlocked);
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
  if (slots.length === 0) {
    return {
      minCol: 0,
      maxCol: 0,
      minLayer: 0,
      maxLayer: 0,
      minRow: 0,
      maxRow: 0,
    };
  }

  return slots.reduce(
    (bounds, slot) => ({
      minCol: Math.min(bounds.minCol, slot.col),
      maxCol: Math.max(bounds.maxCol, slot.col),
      minLayer: Math.min(bounds.minLayer, slot.layer),
      maxLayer: Math.max(bounds.maxLayer, slot.layer),
      minRow: Math.min(bounds.minRow, slot.row),
      maxRow: Math.max(bounds.maxRow, slot.row),
    }),
    {
      minCol: slots[0].col,
      maxCol: slots[0].col,
      minLayer: slots[0].layer,
      maxLayer: slots[0].layer,
      minRow: slots[0].row,
      maxRow: slots[0].row,
    },
  );
}