import { STANDARD_BREED_IDS, SUPERCAT_ID } from "./breeds";
import {
  BOARD_SIZE,
  MATCH_LENGTH,
  type BoardCell,
  type BoardSlot,
  type BoxTileData,
  type CatBreedId,
  type CatTileData,
  type GridPosition,
  type IceTileData,
  type IceMeltEffect,
  type LevelBoardResult,
  type LevelConfig,
  type MatchDirection,
  type MatchLine,
  type MoveBonusValue,
  type ResolutionStep,
  type StoneWakeEffect,
  type StoneTileData,
  type SwapResult,
  type YarnTileData,
} from "./types";

let tileSequence = 0;

function rollMoveBonus(config: LevelConfig, breed: CatBreedId): MoveBonusValue | undefined {
  if (breed === SUPERCAT_ID || config.bonusMoveSpawnRate <= 0 || Math.random() >= config.bonusMoveSpawnRate) {
    return undefined;
  }

  if (config.bonusMoveMaxValue === 1) {
    return 1;
  }

  if (config.bonusMoveMaxValue === 2) {
    return Math.random() < 0.72 ? 1 : 2;
  }

  const roll = Math.random();

  if (roll < 0.58) {
    return 1;
  }

  if (roll < 0.88) {
    return 2;
  }

  return 3;
}

function createCatTile(config: LevelConfig, breed?: CatBreedId): CatTileData {
  const nextBreed =
    breed ??
    (Math.random() < config.supercatSpawnRate
      ? SUPERCAT_ID
      : STANDARD_BREED_IDS[Math.floor(Math.random() * STANDARD_BREED_IDS.length)]);

  return {
    id: `cat-${tileSequence++}`,
    kind: "cat",
    breed: nextBreed,
    moveBonus: rollMoveBonus(config, nextBreed),
  };
}

function createStoneTile(): StoneTileData {
  return {
    id: `stone-${tileSequence++}`,
    kind: "stone",
  };
}

function createIceTile(layers: number): IceTileData {
  return {
    id: `ice-${tileSequence++}`,
    kind: "ice",
    layers,
  };
}

function createBoxTile(config: LevelConfig, hiddenBreed?: CatBreedId): BoxTileData {
  return {
    id: `box-${tileSequence++}`,
    kind: "box",
    hiddenBreed: hiddenBreed ?? createCatTile(config).breed,
  };
}

function createYarnTile(): YarnTileData {
  return {
    id: `yarn-${tileSequence++}`,
    kind: "yarn",
  };
}

function cloneBoard(board: BoardSlot[][]): BoardSlot[][] {
  return board.map((row) => row.slice());
}

function shuffleArray<T>(items: T[]): T[] {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const current = items[index];
    items[index] = items[swapIndex];
    items[swapIndex] = current;
  }

  return items;
}

function positionKey(position: GridPosition): string {
  return `${position.row}:${position.col}`;
}

export function isCatTile(tile: BoardCell | null | undefined): tile is CatTileData {
  return Boolean(tile && tile.kind === "cat");
}

export function isBoxTile(tile: BoardCell | null | undefined): tile is BoxTileData {
  return Boolean(tile && tile.kind === "box");
}

export function isYarnTile(tile: BoardCell | null | undefined): tile is YarnTileData {
  return Boolean(tile && tile.kind === "yarn");
}

export function isSelectableTile(tile: BoardCell | null | undefined): boolean {
  return Boolean(tile && (tile.kind === "cat" || tile.kind === "box" || tile.kind === "yarn"));
}

export function isBlockedTile(tile: BoardCell | null | undefined): boolean {
  return Boolean(tile && tile.kind !== "cat" && tile.kind !== "yarn");
}

function isFallingTile(tile: BoardCell | null | undefined): tile is CatTileData | YarnTileData {
  return Boolean(tile && (tile.kind === "cat" || tile.kind === "yarn"));
}

const STONE_WAKE_OFFSETS: Array<readonly [number, number]> = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];
const OBSTACLE_RESPAWN_CHANCE = 0.2;

function getLineBreed(tile: BoardCell | null | undefined): CatBreedId | null {
  if (isCatTile(tile)) {
    return tile.breed === SUPERCAT_ID ? null : tile.breed;
  }

  return null;
}

function isCompatibleBreed(tile: BoardCell | null | undefined, targetBreed: CatBreedId): boolean {
  if (isCatTile(tile)) {
    return tile.breed === targetBreed || tile.breed === SUPERCAT_ID;
  }

  return false;
}

function hasImmediateMatch(board: BoardSlot[][], row: number, col: number): boolean {
  const currentBreed = getLineBreed(board[row][col]);

  if (!isCatTile(board[row][col])) {
    return false;
  }

  const candidateBreeds = currentBreed ? [currentBreed] : STANDARD_BREED_IDS;

  return candidateBreeds.some((breed) => {
    const horizontalRun = [board[row][col - 2], board[row][col - 1], board[row][col]].every((tile) =>
      isCompatibleBreed(tile, breed),
    );
    const verticalRun = [board[row - 2]?.[col], board[row - 1]?.[col], board[row][col]].every((tile) =>
      isCompatibleBreed(tile, breed),
    );
    const diagonalDownRun = [board[row - 2]?.[col - 2], board[row - 1]?.[col - 1], board[row][col]].every((tile) =>
      isCompatibleBreed(tile, breed),
    );
    const diagonalUpRun = [board[row + 2]?.[col - 2], board[row + 1]?.[col - 1], board[row][col]].every((tile) =>
      isCompatibleBreed(tile, breed),
    );

    return horizontalRun || verticalRun || diagonalDownRun || diagonalUpRun;
  });
}

function shufflePositions(): GridPosition[] {
  const positions: GridPosition[] = [];

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      positions.push({ row, col });
    }
  }

  return shuffleArray(positions);
}

function countTilesByKind(board: BoardSlot[][], kind: BoardCell["kind"]): number {
  let count = 0;

  for (const row of board) {
    for (const tile of row) {
      if (tile?.kind === kind) {
        count += 1;
      }
    }
  }

  return count;
}

function getDirectionalLines(direction: MatchDirection): GridPosition[][] {
  const lines: GridPosition[][] = [];

  if (direction === "horizontal") {
    for (let row = 0; row < BOARD_SIZE; row += 1) {
      lines.push(Array.from({ length: BOARD_SIZE }, (_, col) => ({ row, col })));
    }
  }

  if (direction === "vertical") {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      lines.push(Array.from({ length: BOARD_SIZE }, (_, row) => ({ row, col })));
    }
  }

  if (direction === "diagonalDown") {
    for (let startCol = 0; startCol < BOARD_SIZE; startCol += 1) {
      const line: GridPosition[] = [];

      for (let row = 0, col = startCol; row < BOARD_SIZE && col < BOARD_SIZE; row += 1, col += 1) {
        line.push({ row, col });
      }

      if (line.length >= MATCH_LENGTH) {
        lines.push(line);
      }
    }

    for (let startRow = 1; startRow < BOARD_SIZE; startRow += 1) {
      const line: GridPosition[] = [];

      for (let row = startRow, col = 0; row < BOARD_SIZE && col < BOARD_SIZE; row += 1, col += 1) {
        line.push({ row, col });
      }

      if (line.length >= MATCH_LENGTH) {
        lines.push(line);
      }
    }
  }

  if (direction === "diagonalUp") {
    for (let startCol = 0; startCol < BOARD_SIZE; startCol += 1) {
      const line: GridPosition[] = [];

      for (let row = BOARD_SIZE - 1, col = startCol; row >= 0 && col < BOARD_SIZE; row -= 1, col += 1) {
        line.push({ row, col });
      }

      if (line.length >= MATCH_LENGTH) {
        lines.push(line);
      }
    }

    for (let startRow = BOARD_SIZE - 2; startRow >= 0; startRow -= 1) {
      const line: GridPosition[] = [];

      for (let row = startRow, col = 0; row >= 0 && col < BOARD_SIZE; row -= 1, col += 1) {
        line.push({ row, col });
      }

      if (line.length >= MATCH_LENGTH) {
        lines.push(line);
      }
    }
  }

  return lines;
}

function buildBoardAttempt(config: LevelConfig): BoardCell[][] {
  const board: BoardSlot[][] = Array.from({ length: BOARD_SIZE }, () => Array.from({ length: BOARD_SIZE }, () => null));
  const positions = shufflePositions();
  const stonePositions = positions.slice(0, config.stoneCount);
  const icePositions = positions.slice(config.stoneCount, config.stoneCount + config.iceCount);
  const boxPositions = positions.slice(config.stoneCount + config.iceCount, config.stoneCount + config.iceCount + config.boxCount);
  const yarnPositions = positions.slice(
    config.stoneCount + config.iceCount + config.boxCount,
    config.stoneCount + config.iceCount + config.boxCount + config.yarnCount,
  );

  for (const position of stonePositions) {
    board[position.row][position.col] = createStoneTile();
  }

  for (const position of icePositions) {
    board[position.row][position.col] = createIceTile(config.iceLayers);
  }

  for (const position of boxPositions) {
    board[position.row][position.col] = createBoxTile(config);
  }

  for (const position of yarnPositions) {
    board[position.row][position.col] = createYarnTile();
  }

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (board[row][col]) {
        continue;
      }

      let candidate = createCatTile(config);
      let attempts = 0;

      while (attempts < 14) {
        board[row][col] = candidate;

        if (!hasImmediateMatch(board, row, col)) {
          break;
        }

        candidate = createCatTile(config);
        attempts += 1;
      }
    }
  }

  return board as BoardCell[][];
}

export function collectSupercatIds(board: BoardCell[][]): string[] {
  return board.flatMap((row) => row.filter((tile) => isCatTile(tile) && tile.breed === SUPERCAT_ID).map((tile) => tile.id));
}

export function createInitialBoard(config: LevelConfig): LevelBoardResult {
  let board = buildBoardAttempt(config);
  let attempts = 0;

  while ((findMatches(board).length > 0 || !hasAvailableMoves(board)) && attempts < 24) {
    board = buildBoardAttempt(config);
    attempts += 1;
  }

  return {
    board,
    spawnedSupercatIds: collectSupercatIds(board),
  };
}

export function areAdjacent(a: GridPosition, b: GridPosition): boolean {
  const rowDistance = Math.abs(a.row - b.row);
  const colDistance = Math.abs(a.col - b.col);

  return rowDistance + colDistance === 1;
}

function swapTiles(board: BoardSlot[][], from: GridPosition, to: GridPosition): BoardSlot[][] {
  const nextBoard = cloneBoard(board);
  const temp = nextBoard[from.row][from.col];
  nextBoard[from.row][from.col] = nextBoard[to.row][to.col];
  nextBoard[to.row][to.col] = temp;
  return nextBoard;
}

export function findAvailableMove(board: BoardSlot[][]): { from: GridPosition; to: GridPosition } | null {
  let firstCat: GridPosition | null = null;
  let firstYarn: GridPosition | null = null;
  let firstBoxMove: { from: GridPosition; to: GridPosition } | null = null;

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const tile = board[row][col];

      if (isCatTile(tile)) {
        const current = { row, col };
        firstCat ??= current;

        const right = { row, col: col + 1 };
        const rightTile = board[right.row]?.[right.col];
        if (isCatTile(rightTile) && findMatches(swapTiles(board, current, right)).length > 0) {
          return { from: current, to: right };
        }

        const down = { row: row + 1, col };
        const downTile = board[down.row]?.[down.col];
        if (isCatTile(downTile) && findMatches(swapTiles(board, current, down)).length > 0) {
          return { from: current, to: down };
        }

        continue;
      }

      if (isYarnTile(tile)) {
        firstYarn ??= { row, col };
        continue;
      }

      if (!isBoxTile(tile)) {
        continue;
      }

      const current = { row, col };
      const candidateNeighbors = [
        { row: row - 1, col },
        { row: row + 1, col },
        { row, col: col - 1 },
        { row, col: col + 1 },
      ];

      for (const neighbor of candidateNeighbors) {
        if (isCatTile(board[neighbor.row]?.[neighbor.col])) {
          firstBoxMove ??= { from: current, to: neighbor };
        }
      }
    }
  }

  if (firstBoxMove) {
    return firstBoxMove;
  }

  if (firstYarn && firstCat) {
    return { from: firstYarn, to: firstCat };
  }

  return null;
}

export function hasAvailableMoves(board: BoardSlot[][]): boolean {
  return findAvailableMove(board) !== null;
}

export function findMatches(board: BoardSlot[][]): MatchLine[] {
  const matches: MatchLine[] = [];
  const directions: MatchDirection[] = ["horizontal", "vertical", "diagonalDown", "diagonalUp"];

  for (const direction of directions) {
    for (const line of getDirectionalLines(direction)) {
      for (const breed of STANDARD_BREED_IDS) {
        let runStart = -1;
        let breedCount = 0;

        for (let index = 0; index <= line.length; index += 1) {
          const position = line[index];
          const tile = position ? board[position.row][position.col] : undefined;
          const compatible = position ? isCompatibleBreed(tile, breed) : false;

          if (compatible) {
            if (runStart === -1) {
              runStart = index;
              breedCount = 0;
            }

            if (isCatTile(tile) && tile.breed === breed) {
              breedCount += 1;
            }

            continue;
          }

          if (runStart !== -1) {
            const runLength = index - runStart;

            if (runLength >= MATCH_LENGTH && breedCount > 0) {
              const positions = line.slice(runStart, index);
              matches.push({
                key: `${direction}-${breed}-${positions[0].row}-${positions[0].col}`,
                breed,
                direction,
                positions,
              });
            }

            runStart = -1;
            breedCount = 0;
          }
        }
      }
    }
  }

  return matches;
}

export function collectMatchedPositions(matches: MatchLine[]): Set<string> {
  const keys = new Set<string>();

  for (const match of matches) {
    for (const position of match.positions) {
      keys.add(positionKey(position));
    }
  }

  return keys;
}

function collectMatchedMoveBonus(board: BoardSlot[][], matchedPositions: Set<string>): number {
  let awardedMoveBonus = 0;

  for (const key of matchedPositions) {
    const [rowValue, colValue] = key.split(":");
    const row = Number.parseInt(rowValue, 10);
    const col = Number.parseInt(colValue, 10);
    const tile = board[row]?.[col];

    if (isCatTile(tile) && tile.moveBonus) {
      awardedMoveBonus += tile.moveBonus;
    }
  }

  return awardedMoveBonus;
}

function clearMatchedTiles(board: BoardSlot[][], matchedPositions: Set<string>): BoardSlot[][] {
  const nextBoard = cloneBoard(board);

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (matchedPositions.has(`${row}:${col}`)) {
        nextBoard[row][col] = null;
      }
    }
  }

  return nextBoard;
}

function wakeAdjacentStones(board: BoardSlot[][], matchedPositions: Set<string>): { board: BoardSlot[][]; effects: StoneWakeEffect[] } {
  const nextBoard = cloneBoard(board);
  const awakenedStoneKeys = new Set<string>();
  const effects: StoneWakeEffect[] = [];

  for (const key of matchedPositions) {
    const [rowValue, colValue] = key.split(":");
    const row = Number.parseInt(rowValue, 10);
    const col = Number.parseInt(colValue, 10);

    for (const [rowOffset, colOffset] of STONE_WAKE_OFFSETS) {
      const nextRow = row + rowOffset;
      const nextCol = col + colOffset;

      if (nextRow < 0 || nextRow >= BOARD_SIZE || nextCol < 0 || nextCol >= BOARD_SIZE) {
        continue;
      }

      const stoneKey = positionKey({ row: nextRow, col: nextCol });

      const tile = nextBoard[nextRow][nextCol];

      if (awakenedStoneKeys.has(stoneKey) || tile?.kind !== "stone") {
        continue;
      }

      nextBoard[nextRow][nextCol] = null;
      awakenedStoneKeys.add(stoneKey);
      effects.push({
        tileId: tile.id,
        row: nextRow,
        col: nextCol,
      });
    }
  }

  return {
    board: nextBoard,
    effects,
  };
}

function settleBoard(board: BoardSlot[][]): BoardSlot[][] {
  const nextBoard = cloneBoard(board);

  for (let col = 0; col < BOARD_SIZE; col += 1) {
    let segmentBottom = BOARD_SIZE - 1;

    while (segmentBottom >= 0) {
      while (segmentBottom >= 0 && isBlockedTile(nextBoard[segmentBottom][col])) {
        segmentBottom -= 1;
      }

      if (segmentBottom < 0) {
        break;
      }

      let segmentTop = segmentBottom;
      while (segmentTop >= 0 && !isBlockedTile(nextBoard[segmentTop][col])) {
        segmentTop -= 1;
      }
      segmentTop += 1;

      const fallingTiles: Array<CatTileData | YarnTileData> = [];
      for (let scan = segmentBottom; scan >= segmentTop; scan -= 1) {
        const tile = nextBoard[scan][col];
        if (isFallingTile(tile)) {
          fallingTiles.push(tile);
        }
      }

      for (let fill = segmentBottom; fill >= segmentTop; fill -= 1) {
        nextBoard[fill][col] = fallingTiles[segmentBottom - fill] ?? null;
      }

      segmentBottom = segmentTop - 1;
    }
  }

  return nextBoard;
}

function spawnNewTiles(board: BoardSlot[][], config: LevelConfig): { board: BoardCell[][]; spawnedSupercatIds: string[] } {
  const nextBoard = cloneBoard(board);
  const spawnedSupercatIds: string[] = [];
  const emptyPositions: GridPosition[] = [];

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (nextBoard[row][col] === null) {
        emptyPositions.push({ row, col });
      }
    }
  }

  const shuffledEmptyPositions = shuffleArray(emptyPositions);
  const stoneDeficit = Math.max(0, config.stoneCount - countTilesByKind(nextBoard, "stone"));
  const refillFactories = shuffleArray([
    ...Array.from({ length: stoneDeficit }, () => () => (Math.random() < OBSTACLE_RESPAWN_CHANCE ? createStoneTile() : null)),
  ]);

  for (let index = 0; index < refillFactories.length && index < shuffledEmptyPositions.length; index += 1) {
    const position = shuffledEmptyPositions[index];
    const spawnedObstacle = refillFactories[index]();

    if (spawnedObstacle) {
      nextBoard[position.row][position.col] = spawnedObstacle;
    }
  }

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (nextBoard[row][col] !== null) {
        continue;
      }

      const created = createCatTile(config);
      nextBoard[row][col] = created;

      if (created.breed === SUPERCAT_ID) {
        spawnedSupercatIds.push(created.id);
      }
    }
  }

  return {
    board: nextBoard as BoardCell[][],
    spawnedSupercatIds,
  };
}

function hasEmptySlots(board: BoardSlot[][]): boolean {
  return board.some((row) => row.some((tile) => tile === null));
}

function resolveBoard(board: BoardCell[][], config: LevelConfig) {
  let workingBoard: BoardSlot[][] = cloneBoard(board);
  let totalCleared = 0;
  let comboCount = 0;
  let cascades = 0;
  let awardedMoveBonus = 0;
  const spawnedSupercatIds: string[] = [];
  const resolutionSteps: ResolutionStep[] = [];
  let matches = findMatches(workingBoard);

  while (matches.length > 0 || hasEmptySlots(workingBoard)) {
    if (matches.length > 0) {
      cascades += 1;
      comboCount += matches.length;
      const matchedPositions = collectMatchedPositions(matches);
      const stepAwardedMoveBonus = collectMatchedMoveBonus(workingBoard, matchedPositions);
      totalCleared += matchedPositions.size;
      awardedMoveBonus += stepAwardedMoveBonus;
      const clearedBoard = clearMatchedTiles(workingBoard, matchedPositions);
      const stoneReleased = wakeAdjacentStones(clearedBoard, matchedPositions);
      const settledBoard = settleBoard(stoneReleased.board);
      resolutionSteps.push({
        matches,
        board: settledBoard,
        phase: "fall",
        awardedMoveBonus: stepAwardedMoveBonus,
        spawnedSupercatIds: [],
        meltedIceCount: 0,
        iceMeltEffects: [],
        stoneWakeEffects: stoneReleased.effects,
      });
      workingBoard = settledBoard;
      matches = findMatches(workingBoard);
      continue;
    }

    const spawned = spawnNewTiles(workingBoard, config);
    resolutionSteps.push({
      matches: [],
      board: spawned.board,
      phase: "spawn",
      awardedMoveBonus: 0,
      spawnedSupercatIds: spawned.spawnedSupercatIds,
      meltedIceCount: 0,
      iceMeltEffects: [],
      stoneWakeEffects: [],
    });
    workingBoard = spawned.board;
    spawnedSupercatIds.push(...spawned.spawnedSupercatIds);
    matches = findMatches(workingBoard);
  }

  return {
    board: workingBoard as BoardCell[][],
    clearedCount: totalCleared,
    awardedMoveBonus,
    comboCount,
    cascades,
    resolutionSteps,
    spawnedSupercatIds,
  };
}

function tickIce(board: BoardCell[][], config: LevelConfig) {
  const nextBoard = cloneBoard(board);
  const spawnedSupercatIds: string[] = [];
  const iceMeltEffects: IceMeltEffect[] = [];
  let meltedIceCount = 0;

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const tile = nextBoard[row][col];

      if (!tile || tile.kind !== "ice") {
        continue;
      }

      if (tile.layers > 1) {
        const reducedTile = { ...tile, layers: tile.layers - 1 };
        nextBoard[row][col] = reducedTile;
        iceMeltEffects.push({
          tileId: reducedTile.id,
          row,
          col,
          finalReveal: false,
        });
        continue;
      }

      meltedIceCount += 1;
      const created = createCatTile(config);
      nextBoard[row][col] = created;
      iceMeltEffects.push({
        tileId: created.id,
        row,
        col,
        finalReveal: true,
      });

      if (created.breed === SUPERCAT_ID) {
        spawnedSupercatIds.push(created.id);
      }
    }
  }

  const iceStep: ResolutionStep | null = iceMeltEffects.length > 0
    ? {
        matches: [],
        board: nextBoard as BoardCell[][],
        phase: "ice",
        awardedMoveBonus: 0,
        spawnedSupercatIds,
        meltedIceCount,
        iceMeltEffects,
        stoneWakeEffects: [],
      }
    : null;

  return {
    board: nextBoard as BoardCell[][],
    meltedIceCount,
    spawnedSupercatIds,
    iceStep,
  };
}

function collectTriggeredSupercatIds(board: BoardSlot[][], matches: MatchLine[]): string[] {
  const ids = new Set<string>();

  for (const match of matches) {
    for (const position of match.positions) {
      const tile = board[position.row][position.col];

      if (isCatTile(tile) && tile.breed === SUPERCAT_ID) {
        ids.add(tile.id);
      }
    }
  }

  return Array.from(ids);
}

export function performSwap(
  board: BoardCell[][],
  from: GridPosition,
  to: GridPosition,
  config: LevelConfig,
): SwapResult {
  const fromTile = board[from.row][from.col];
  const toTile = board[to.row][to.col];

  if (!fromTile || !toTile) {
    return {
      previewBoard: board,
      board,
      valid: false,
      awardedMoveBonus: 0,
      clearedCount: 0,
      comboCount: 0,
      cascades: 0,
      matches: [],
      resolutionSteps: [],
      spawnedSupercatIds: [],
      triggeredSupercatIds: [],
      meltedIceCount: 0,
      moveMessage: "Нужна линия из 3+ одинаковых котов.",
    };
  }

  const normalCatSwap = isCatTile(fromTile) && isCatTile(toTile) && areAdjacent(from, to);
  const boxSwap = areAdjacent(from, to) && ((isBoxTile(fromTile) && isCatTile(toTile)) || (isCatTile(fromTile) && isBoxTile(toTile)));
  const yarnSwap = (isYarnTile(fromTile) && isCatTile(toTile)) || (isCatTile(fromTile) && isYarnTile(toTile));

  if (!normalCatSwap && !boxSwap && !yarnSwap) {
    return {
      previewBoard: board,
      board,
      valid: false,
      awardedMoveBonus: 0,
      clearedCount: 0,
      comboCount: 0,
      cascades: 0,
      matches: [],
      resolutionSteps: [],
      spawnedSupercatIds: [],
      triggeredSupercatIds: [],
      meltedIceCount: 0,
      moveMessage: "Нужна линия из 3+ одинаковых котов.",
    };
  }

  let nextBoard = cloneBoard(board) as BoardCell[][];
  let specialMoveLabel = "";

  if (normalCatSwap || yarnSwap) {
    const temp = nextBoard[from.row][from.col];
    nextBoard[from.row][from.col] = nextBoard[to.row][to.col];
    nextBoard[to.row][to.col] = temp;

    if (yarnSwap) {
      specialMoveLabel = "Клубок перекатился.";
    }
  }

  if (boxSwap) {
    const boxPosition = isBoxTile(fromTile) ? from : to;
    const catPosition = isCatTile(fromTile) ? from : to;
    const boxTile = nextBoard[boxPosition.row][boxPosition.col];
    const catTile = nextBoard[catPosition.row][catPosition.col];

    if (!isBoxTile(boxTile) || !isCatTile(catTile)) {
      return {
        previewBoard: board,
        board,
        valid: false,
        awardedMoveBonus: 0,
        clearedCount: 0,
        comboCount: 0,
        cascades: 0,
        matches: [],
        resolutionSteps: [],
        spawnedSupercatIds: [],
        triggeredSupercatIds: [],
        meltedIceCount: 0,
        moveMessage: "Нужна линия из 3+ одинаковых котов.",
      };
    }

    const unopenedBoard = cloneBoard(nextBoard) as BoardCell[][];
    unopenedBoard[boxPosition.row][boxPosition.col] = {
      ...boxTile,
      hiddenBreed: catTile.breed,
    };
    unopenedBoard[catPosition.row][catPosition.col] = createCatTile(config, boxTile.hiddenBreed);

    const openedBoard = cloneBoard(unopenedBoard) as BoardCell[][];
    openedBoard[boxPosition.row][boxPosition.col] = createCatTile(config, catTile.breed);

    const boxMatches = findMatches(openedBoard);

    if (boxMatches.length > 0) {
      nextBoard = openedBoard;
      specialMoveLabel = "Коробка раскрылась и исчезла.";
    } else {
      nextBoard = unopenedBoard;
      specialMoveLabel = "Кот поменялся местами с коробкой.";
    }
  }

  const initialMatches = findMatches(nextBoard);
  const triggeredSupercatIds = collectTriggeredSupercatIds(nextBoard, initialMatches);

  if (initialMatches.length === 0 && !boxSwap && !yarnSwap) {
    return {
      previewBoard: board,
      board,
      valid: false,
      awardedMoveBonus: 0,
      clearedCount: 0,
      comboCount: 0,
      cascades: 0,
      matches: [],
      resolutionSteps: [],
      spawnedSupercatIds: [],
      triggeredSupercatIds: [],
      meltedIceCount: 0,
      moveMessage: "Нужна линия из 3+ одинаковых котов.",
    };
  }

  const resolved = initialMatches.length > 0
    ? resolveBoard(nextBoard, config)
    : {
        board: nextBoard,
        awardedMoveBonus: 0,
        clearedCount: 0,
        comboCount: 0,
        cascades: 0,
        resolutionSteps: [],
        spawnedSupercatIds: [],
      };
  const iceTick = tickIce(resolved.board, config);

  let finalBoard = iceTick.board;
  let awardedMoveBonus = resolved.awardedMoveBonus;
  let clearedCount = resolved.clearedCount;
  let comboCount = resolved.comboCount;
  let cascades = resolved.cascades;
  const resolutionSteps = [...resolved.resolutionSteps];
  const spawnedSupercatIds = [...resolved.spawnedSupercatIds, ...iceTick.spawnedSupercatIds];

  if (iceTick.iceStep) {
    resolutionSteps.push(iceTick.iceStep);
  }

  const postIceMatches = findMatches(finalBoard);
  if (postIceMatches.length > 0) {
    const postIceResolved = resolveBoard(finalBoard, config);
    finalBoard = postIceResolved.board;
    awardedMoveBonus += postIceResolved.awardedMoveBonus;
    clearedCount += postIceResolved.clearedCount;
    comboCount += postIceResolved.comboCount;
    cascades += postIceResolved.cascades;
    resolutionSteps.push(...postIceResolved.resolutionSteps);
    spawnedSupercatIds.push(...postIceResolved.spawnedSupercatIds);
  }

  const moveMessage =
    initialMatches.length > 0
      ? `${formatMatchSummary(initialMatches)}${cascades > 1 ? ` • каскад x${cascades}` : ""}${awardedMoveBonus > 0 ? ` • +${awardedMoveBonus} ход${awardedMoveBonus === 1 ? "" : awardedMoveBonus < 5 ? "а" : "ов"}` : ""}`
      : `${specialMoveLabel}${cascades > 0 ? ` • каскад x${cascades}` : ""}${iceTick.meltedIceCount > 0 ? ` • ледяной кот тает x${iceTick.meltedIceCount}` : ""}${awardedMoveBonus > 0 ? ` • +${awardedMoveBonus} ход${awardedMoveBonus === 1 ? "" : awardedMoveBonus < 5 ? "а" : "ов"}` : ""}`;

  return {
    previewBoard: nextBoard,
    board: finalBoard,
    valid: true,
    awardedMoveBonus,
    clearedCount,
    comboCount,
    cascades,
    matches: initialMatches,
    resolutionSteps,
    spawnedSupercatIds,
    triggeredSupercatIds,
    meltedIceCount: iceTick.meltedIceCount,
    moveMessage,
  };
}

export function formatMatchSummary(matches: MatchLine[]): string {
  if (matches.length === 0) {
    return "Нужна линия из 3+ одинаковых котов.";
  }

  const parts = matches.map((match) => {
    const directionName =
      match.direction === "horizontal"
        ? "горизонталь"
        : match.direction === "vertical"
          ? "вертикаль"
          : "диагональ";

    return `${match.positions.length} x ${directionName}`;
  });

  return parts.join(" • ");
}
