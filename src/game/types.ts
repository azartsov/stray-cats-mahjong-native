export const BOARD_SIZE = 6;
export const MATCH_LENGTH = 3;

export type CatBreedId =
  | "supercat"
  | "kaoMani"
  | "persian"
  | "maineCoon"
  | "norwegianForest"
  | "burmese"
  | "thai"
  | "calico"
  | "tuxedo"
  | "ginger"
  | "russianBlue";

export type MatchDirection =
  | "horizontal"
  | "vertical"
  | "diagonalDown"
  | "diagonalUp";

export type DifficultyMode = "easy" | "hard";

export type MoveBonusValue = 1 | 2 | 3;

export type GridPosition = {
  row: number;
  col: number;
};

export type CatTileData = {
  id: string;
  kind: "cat";
  breed: CatBreedId;
  moveBonus?: MoveBonusValue;
};

export type StoneTileData = {
  id: string;
  kind: "stone";
};

export type IceTileData = {
  id: string;
  kind: "ice";
  layers: number;
};

export type BoxTileData = {
  id: string;
  kind: "box";
  hiddenBreed: CatBreedId;
};

export type YarnTileData = {
  id: string;
  kind: "yarn";
};

export type BoardCell = CatTileData | StoneTileData | IceTileData | BoxTileData | YarnTileData;
export type BoardSlot = BoardCell | null;

export type MatchLine = {
  key: string;
  breed: CatBreedId;
  direction: MatchDirection;
  positions: GridPosition[];
};

export type IceMeltEffect = {
  tileId: string;
  row: number;
  col: number;
  finalReveal: boolean;
};

export type StoneWakeEffect = {
  tileId: string;
  row: number;
  col: number;
};

export type ResolutionStep = {
  matches: MatchLine[];
  board: BoardSlot[][];
  phase: "fall" | "spawn" | "ice";
  awardedMoveBonus: number;
  spawnedSupercatIds: string[];
  meltedIceCount: number;
  iceMeltEffects: IceMeltEffect[];
  stoneWakeEffects: StoneWakeEffect[];
};

export type LevelConfig = {
  currentLevel: number;
  targetScore: number;
  moveLimit: number;
  bonusMoveSpawnRate: number;
  bonusMoveMaxValue: MoveBonusValue;
  stoneCount: number;
  iceCount: number;
  iceLayers: number;
  boxCount: number;
  yarnCount: number;
  supercatSpawnRate: number;
};

export type LevelBoardResult = {
  board: BoardCell[][];
  spawnedSupercatIds: string[];
};

export type SwapResult = {
  previewBoard: BoardCell[][];
  board: BoardCell[][];
  valid: boolean;
  awardedMoveBonus: number;
  clearedCount: number;
  comboCount: number;
  cascades: number;
  matches: MatchLine[];
  resolutionSteps: ResolutionStep[];
  spawnedSupercatIds: string[];
  triggeredSupercatIds: string[];
  meltedIceCount: number;
  moveMessage: string;
};