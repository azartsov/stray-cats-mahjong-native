import { buildLevelLayout, LEVELS_PER_GROUP } from "./layouts";
import type { CatBreedId } from "../game/types";

export type MahjongBreedId = Extract<CatBreedId, "kaoMani" | "persian" | "maineCoon" | "norwegianForest" | "burmese" | "thai" | "calico" | "tuxedo" | "ginger" | "russianBlue">;

export const CAT_FACE_IDS = ["kaoMani", "persian", "maineCoon", "norwegianForest", "burmese", "thai", "calico", "tuxedo", "ginger", "russianBlue"] as const satisfies readonly MahjongBreedId[];
export const EXTRA_FACE_IDS = ["yarnBall", "fishBone", "milkBottle", "pawPrint", "bell", "moonCat"] as const;
export type ExtraFaceId = (typeof EXTRA_FACE_IDS)[number];
export type CatMotifId = MahjongBreedId | ExtraFaceId;

const CAT_FACES = [
  "yarnBall", "tuxedo", "milkBottle", "pawPrint", "calico", "fishBone",
  "yarn2", "fish2", "ginger", "bell", "yarn3", "fish3", "kaoMani",
  "luckyCat", "yarn4", "fish4", "maineCoon", "russianBlue", "yarn5",
  "fish5", "persian", "catnip", "yarn6", "fish6", "thai", "moonCat",
  "yarn7", "fish7", "burmese", "yarn8", "fish8", "norwegianForest", "yarn9", "fish9",
] as const;
export type CatFaceId = typeof CAT_FACES[number];
export type DeckId = "cats" | "garden";
export const DECK_NAMES = { cats: "Коты", garden: "Японский сад" };

const GARDEN_FACES = [
  "sou1", "pin1", "man1", "east", "red", "sou2",
  "pin2", "man2", "south", "sou3", "pin3", "man3", "green",
  "sou4", "pin4", "man4", "west", "sou5", "pin5", "man5", "white",
  "sou6", "pin6", "man6", "north", "sou7", "pin7", "man7",
  "sou8", "pin8", "man8", "sou9", "pin9", "man9",
] as const;
export type GardenFaceId = typeof GARDEN_FACES[number];
export type MahjongFaceId = CatFaceId | GardenFaceId;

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
  layout: LayoutTemplate;
  tileCount: number;
  facePool: MahjongFaceId[];
  hints: number;
  reshuffles: number;
  scoreMultiplier: number;
};

const TILE_IVORY_PALETTE = {
  frameTop: "#fffaf3",
  frameBottom: "#eee4d3",
  accent: "#b6bcc5",   // soft grey band / side transition
  shadow: "#7a838f",   // lower grey half / deep edge
};

const FACE_PALETTES: Record<CatMotifId, TileFace> = {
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

export { LEVELS_PER_GROUP };
export const LEVEL_GROUP_COUNT = CAT_FACES.length;
const STARTING_FACES = 6;
const DECKS = { cats: CAT_FACES, garden: GARDEN_FACES };

const namedFaces = {
  sou1: "Журавль", pin1: "Хризантема",
  east: "Восток", south: "Юг", west: "Запад", north: "Север",
  red: "Красный дракон", green: "Зелёный дракон", white: "Белый дракон",
  catnip: "Кошачья мята", luckyCat: "Манэки-нэко",
};
const suits = { sou: "Бамбук", pin: "Круги", man: "Знаки", yarn: "Клубки", fish: "Рыбки" };

export function getTileFace(faceId: MahjongFaceId) {
  if (faceId in FACE_PALETTES) return FACE_PALETTES[faceId as CatMotifId];
  if (faceId in namedFaces) return { name: namedFaces[faceId as keyof typeof namedFaces] };
  const suit = suits[faceId.slice(0, -1) as keyof typeof suits];
  return { name: `${suit} · ${faceId.slice(-1)}` };
}

export function getAllFaceIds(deck: DeckId = "cats"): MahjongFaceId[] {
  return [...DECKS[deck]];
}

// After the opening chapter, each new motif is the chapter reward. The five
// other starter motifs round out the collection once the full set is in play.
export function getLevelGroupSymbolFaceId(groupIndex: number, deck: DeckId = "cats"): MahjongFaceId {
  const index = Math.max(0, Math.min(LEVEL_GROUP_COUNT - 1, Math.floor(groupIndex)));
  const faces = DECKS[deck];
  if (index === 0) return faces[0];
  const added = faces.length - STARTING_FACES;
  return index <= added ? faces[STARTING_FACES + index - 1] : faces[index - added];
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

export function getLevelConfig(level: number, deck: DeckId = "cats"): LevelConfig {
  const normalizedLevel = Math.max(1, Math.floor(level));
  const chapter = getLevelGroupIndex(normalizedLevel);
  const symbol = getLevelGroupSymbolFaceId(chapter, deck);
  const available = DECKS[deck].slice(0, STARTING_FACES + chapter);
  const facePool = [symbol, ...available.filter(id => id !== symbol)];
  const layout = buildLevelLayout(normalizedLevel, facePool.length, deck);
  return {
    level: normalizedLevel,
    layout,
    tileCount: layout.slots.length,
    facePool,
    hints: 3,
    reshuffles: Math.max(1, 3 - Math.floor((normalizedLevel - 1) / 5)),
    scoreMultiplier: 1 + (normalizedLevel - 1) * 0.08,
  };
}

export function getSlotKey(slot: LayoutSlot): string {
  return `${slot.layer}:${slot.row}:${slot.col}`;
}

export function isSlotCovered(slot: LayoutSlot, remainingSlots: LayoutSlot[]): boolean {
  return remainingSlots.some((other) =>
    other.layer > slot.layer && other.row === slot.row && other.col === slot.col);
}

// Both legacy and current layouts use an integer grid with continuous stacks.
// Reuse the same blocking rule for play and for the solver.
function canRemove(slot: LayoutSlot, occupied: Set<string>): boolean {
  const { row, col, layer } = slot;
  return !occupied.has(`${layer + 1}:${row}:${col}`)
    && (!occupied.has(`${layer}:${row}:${col - 1}`) || !occupied.has(`${layer}:${row}:${col + 1}`));
}

export function isSlotFree(slot: LayoutSlot, remainingSlots: LayoutSlot[]): boolean {
  return canRemove(slot, new Set(remainingSlots.map(getSlotKey)));
}

export function getFreeSlots<Slot extends LayoutSlot>(slots: Slot[]): Slot[] {
  const occupied = new Set(slots.map(getSlotKey));
  return slots.filter((slot) => canRemove(slot, occupied));
}

function shuffleItems<Value>(items: readonly Value[], random: () => number): Value[] {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }
  return next;
}

// Pick a legal path first. A pile as high as the number of moves left must
// participate now, or the last two tiles could end up on top of each other.
function buildRemovalOrder<Slot extends LayoutSlot>(slots: Slot[], difficulty: number, random: () => number) {
  const occupied = new Set(slots.map(getSlotKey));
  const order: [Slot, Slot][] = [];
  let remaining = slots;
  let previousFree = new Set<Slot>();
  const openingMoves = difficulty <= 2 ? 3 : 2;
  while (remaining.length) {
    const free = remaining.filter((slot) => canRemove(slot, occupied));
    if (free.length < 2) throw new Error("Cannot pair the last stack");
    const pick = (first?: Slot) => {
      let best = -Infinity;
      let choice = free[0];
      for (const slot of free) {
        if (slot === first) continue;
        const mandatory = slot.layer + 1 === remaining.length / 2;
        const fresh = !previousFree.has(slot);
        // Give the player several openings, then chain newly exposed tiles.
        const preferNewlyFreed = order.length >= openingMoves && !first;
        const weight = order.length < openingMoves ? 2 : 0.65 + difficulty * 0.08;
        const priority = fresh === preferNewlyFreed ? weight : 0;
        const score = random() + priority + (mandatory ? 10 : 0)
          - (first?.row === slot.row ? 0.6 : 0);
        if (score > best) {
          best = score;
          choice = slot;
        }
      }
      return choice;
    };
    const first = pick();
    const second = pick(first);
    order.push([first, second]);
    occupied.delete(getSlotKey(first));
    occupied.delete(getSlotKey(second));
    previousFree = new Set(free);
    remaining = remaining.filter((slot) => slot !== first && slot !== second);
  }
  return order;
}

export function createSolvableDeal(config: LevelConfig, random = Math.random): MahjongTile[] {
  const order = buildRemovalOrder(config.layout.slots, config.layout.difficulty, random);
  const [chapterFace, ...others] = config.facePool;
  const faces = [chapterFace, ...shuffleItems(others, random)];
  if (order.length > faces.length) {
    // When a motif repeats, give priority to pairs still buried in the layout.
    // Avoid offering all four copies of the same motif on the opening move.
    const open = new Set(getFreeSlots(config.layout.slots));
    const exposure = order.map(([a, b]) => Number(open.has(a)) + Number(open.has(b)));
    const visible = new Map(faces.map((face, index) => [face, exposure[index]]));
    while (faces.length < order.length) {
      const bag = shuffleItems(config.facePool, random).sort((a, b) => visible.get(a)! - visible.get(b)!);
      const positions = order.slice(faces.length, faces.length + bag.length)
        .map((_, i) => faces.length + i).sort((a, b) => exposure[b] - exposure[a]);
      positions.forEach((index, i) => {
        faces[index] = bag[i];
        visible.set(bag[i], visible.get(bag[i])! + exposure[index]);
      });
    }
  }

  return order.flatMap((pair, step) => pair.map((slot, index) => ({
    ...slot,
    id: `${config.layout.key}:${step}:${index}`,
    faceId: faces[step],
    removed: false,
  })));
}

export function isTileFree(tile: MahjongTile, tiles: MahjongTile[]): boolean {
  return !tile.removed && isSlotFree(tile, tiles.filter((candidate) => !candidate.removed));
}

export function getFreeTiles(tiles: MahjongTile[]): MahjongTile[] {
  return getFreeSlots(tiles.filter((tile) => !tile.removed));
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

export function reshuffleRemainingTiles(tiles: MahjongTile[], random = Math.random): MahjongTile[] {
  const active = tiles.filter((tile) => !tile.removed);
  if (!active.length) return tiles;

  // A player can match across two intended pairs and leave a single vertical
  // stack. Move only its excess onto vacant base cells before re-dealing.
  const removed = tiles.filter((tile) => tile.removed);
  const slots = active.map((tile) => {
    if (tile.layer < active.length / 2) return tile;
    const index = removed.findIndex(cell => cell.layer === 0);
    if (index < 0) throw new Error("No vacant base cell");
    const vacancy = removed[index];
    removed[index] = { ...vacancy, row: tile.row, col: tile.col, layer: tile.layer };
    return { ...tile, row: vacancy.row, col: vacancy.col, layer: 0 };
  });
  const unpaired = new Set<MahjongFaceId>();
  const faces: MahjongFaceId[] = [];
  for (const { faceId } of active) {
    if (unpaired.delete(faceId)) faces.push(faceId);
    else unpaired.add(faceId);
  }
  if (unpaired.size) throw new Error("Unmatched tiles in the saved game");
  const shuffled = shuffleItems(faces, random);
  const order = buildRemovalOrder(slots, 2, random);
  const dealt = order.flatMap((pair, index) =>
    pair.map((tile) => ({ ...tile, faceId: shuffled[index] })));
  return [...removed, ...dealt];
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
