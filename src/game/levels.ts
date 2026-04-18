import type { DifficultyMode, LevelConfig } from "./types";
import { TOTAL_LEVELS } from "./level-groups";

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

type LevelCurveEntry = Omit<LevelConfig, "currentLevel" | "bonusMoveSpawnRate" | "bonusMoveMaxValue">;

function getBonusMoveConfig(currentLevel: number, difficultyMode: DifficultyMode): Pick<LevelConfig, "bonusMoveSpawnRate" | "bonusMoveMaxValue"> {
  if (currentLevel < 15) {
    return {
      bonusMoveSpawnRate: 0,
      bonusMoveMaxValue: 1,
    };
  }

  if (currentLevel < 23) {
    return {
      bonusMoveSpawnRate: difficultyMode === "easy" ? 0.03 : 0.025,
      bonusMoveMaxValue: 1,
    };
  }

  if (currentLevel < 31) {
    return {
      bonusMoveSpawnRate: difficultyMode === "easy" ? 0.055 : 0.045,
      bonusMoveMaxValue: 3,
    };
  }

  return {
    bonusMoveSpawnRate: difficultyMode === "easy" ? 0.075 : 0.06,
    bonusMoveMaxValue: 3,
  };
}

function hasObstacle(entry: LevelCurveEntry): boolean {
  return entry.stoneCount > 0 || entry.iceCount > 0 || entry.boxCount > 0 || entry.yarnCount > 0;
}

function softenHardObstacleEntry(entry: LevelCurveEntry): LevelCurveEntry {
  if (!hasObstacle(entry)) {
    return entry;
  }

  const obstacleWeight =
    entry.stoneCount * 1.6 +
    entry.boxCount * 1.35 +
    entry.iceCount * 0.45 +
    entry.yarnCount * 0.35 +
    Math.max(0, entry.iceLayers - 1) * 0.75;
  const moveBoost = Math.min(2, Math.max(1, Math.ceil(obstacleWeight / 4.2)));
  const targetDiscount = Math.min(0.13, 0.03 + obstacleWeight * 0.012);

  return {
    ...entry,
    moveLimit: entry.moveLimit + moveBoost,
    targetScore: Math.max(720, Math.round(entry.targetScore * (1 - targetDiscount) / 10) * 10),
    supercatSpawnRate: Math.min(0.12, Number((entry.supercatSpawnRate + 0.01).toFixed(2))),
  };
}

const HARD_LEVEL_CURVE: LevelCurveEntry[] = [
  { targetScore: 820,  moveLimit: 23, stoneCount: 0, iceCount: 0,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.11 },
  { targetScore: 820,  moveLimit: 23, stoneCount: 0, iceCount: 0,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.11 },
  { targetScore: 930,  moveLimit: 23, stoneCount: 0, iceCount: 0,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.11 },
  { targetScore: 1040, moveLimit: 23, stoneCount: 0, iceCount: 1,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.11 },
  { targetScore: 1040, moveLimit: 23, stoneCount: 0, iceCount: 1,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.11 },
  { targetScore: 1150, moveLimit: 23, stoneCount: 0, iceCount: 1,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.11 },
  { targetScore: 1260, moveLimit: 22, stoneCount: 0, iceCount: 2,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.10 },
  { targetScore: 1370, moveLimit: 22, stoneCount: 0, iceCount: 2,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.10 },
  { targetScore: 1370, moveLimit: 22, stoneCount: 0, iceCount: 2,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.10 },
  { targetScore: 1490, moveLimit: 22, stoneCount: 0, iceCount: 2,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.10 },
  { targetScore: 1610, moveLimit: 22, stoneCount: 0, iceCount: 3,  iceLayers: 1, boxCount: 1, yarnCount: 0, supercatSpawnRate: 0.10 },
  { targetScore: 1730, moveLimit: 22, stoneCount: 0, iceCount: 3,  iceLayers: 1, boxCount: 1, yarnCount: 0, supercatSpawnRate: 0.10 },
  { targetScore: 1730, moveLimit: 22, stoneCount: 0, iceCount: 3,  iceLayers: 1, boxCount: 1, yarnCount: 0, supercatSpawnRate: 0.10 },
  { targetScore: 1850, moveLimit: 22, stoneCount: 0, iceCount: 2,  iceLayers: 1, boxCount: 1, yarnCount: 0, supercatSpawnRate: 0.10 },
  { targetScore: 1970, moveLimit: 21, stoneCount: 0, iceCount: 3,  iceLayers: 1, boxCount: 1, yarnCount: 1, supercatSpawnRate: 0.09 },
  { targetScore: 2090, moveLimit: 21, stoneCount: 0, iceCount: 4,  iceLayers: 1, boxCount: 1, yarnCount: 1, supercatSpawnRate: 0.09 },
  { targetScore: 2090, moveLimit: 21, stoneCount: 0, iceCount: 4,  iceLayers: 1, boxCount: 1, yarnCount: 1, supercatSpawnRate: 0.09 },
  { targetScore: 2220, moveLimit: 21, stoneCount: 1, iceCount: 3,  iceLayers: 1, boxCount: 1, yarnCount: 1, supercatSpawnRate: 0.09 },
  { targetScore: 2350, moveLimit: 21, stoneCount: 1, iceCount: 4,  iceLayers: 1, boxCount: 1, yarnCount: 1, supercatSpawnRate: 0.09 },
  { targetScore: 2480, moveLimit: 21, stoneCount: 1, iceCount: 4,  iceLayers: 2, boxCount: 1, yarnCount: 1, supercatSpawnRate: 0.08 },
  { targetScore: 2480, moveLimit: 21, stoneCount: 1, iceCount: 4,  iceLayers: 2, boxCount: 1, yarnCount: 1, supercatSpawnRate: 0.08 },
  { targetScore: 2610, moveLimit: 20, stoneCount: 1, iceCount: 5,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.08 },
  { targetScore: 2740, moveLimit: 20, stoneCount: 2, iceCount: 5,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.08 },
  { targetScore: 2870, moveLimit: 20, stoneCount: 2, iceCount: 6,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.08 },
  { targetScore: 2870, moveLimit: 20, stoneCount: 2, iceCount: 6,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.08 },
  { targetScore: 3010, moveLimit: 20, stoneCount: 2, iceCount: 6,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.08 },
  { targetScore: 3150, moveLimit: 20, stoneCount: 2, iceCount: 6,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.08 },
  { targetScore: 3290, moveLimit: 19, stoneCount: 2, iceCount: 7,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.07 },
  { targetScore: 3290, moveLimit: 19, stoneCount: 2, iceCount: 7,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.07 },
  { targetScore: 3430, moveLimit: 19, stoneCount: 2, iceCount: 7,  iceLayers: 2, boxCount: 2, yarnCount: 2, supercatSpawnRate: 0.07 },
  { targetScore: 3570, moveLimit: 19, stoneCount: 2, iceCount: 8,  iceLayers: 2, boxCount: 2, yarnCount: 2, supercatSpawnRate: 0.07 },
  { targetScore: 3710, moveLimit: 19, stoneCount: 3, iceCount: 8,  iceLayers: 2, boxCount: 2, yarnCount: 2, supercatSpawnRate: 0.07 },
  { targetScore: 3710, moveLimit: 19, stoneCount: 3, iceCount: 8,  iceLayers: 2, boxCount: 2, yarnCount: 2, supercatSpawnRate: 0.07 },
  { targetScore: 3860, moveLimit: 19, stoneCount: 3, iceCount: 8,  iceLayers: 2, boxCount: 2, yarnCount: 2, supercatSpawnRate: 0.07 },
  { targetScore: 4010, moveLimit: 18, stoneCount: 3, iceCount: 9,  iceLayers: 2, boxCount: 2, yarnCount: 2, supercatSpawnRate: 0.07 },
  { targetScore: 4160, moveLimit: 18, stoneCount: 3, iceCount: 9,  iceLayers: 2, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.06 },
  { targetScore: 4160, moveLimit: 18, stoneCount: 3, iceCount: 9,  iceLayers: 2, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.06 },
  { targetScore: 4310, moveLimit: 18, stoneCount: 3, iceCount: 10, iceLayers: 2, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.06 },
  { targetScore: 4460, moveLimit: 18, stoneCount: 4, iceCount: 10, iceLayers: 2, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.06 },
  { targetScore: 4610, moveLimit: 18, stoneCount: 4, iceCount: 10, iceLayers: 2, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.06 },
  { targetScore: 4610, moveLimit: 18, stoneCount: 4, iceCount: 10, iceLayers: 2, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.06 },
  { targetScore: 4780, moveLimit: 18, stoneCount: 4, iceCount: 10, iceLayers: 3, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.06 },
  { targetScore: 4940, moveLimit: 17, stoneCount: 4, iceCount: 10, iceLayers: 3, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.06 },
  { targetScore: 5100, moveLimit: 17, stoneCount: 5, iceCount: 10, iceLayers: 3, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.05 },
  { targetScore: 5100, moveLimit: 17, stoneCount: 5, iceCount: 10, iceLayers: 3, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.05 },
  { targetScore: 5260, moveLimit: 17, stoneCount: 5, iceCount: 10, iceLayers: 3, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.05 },
  { targetScore: 5430, moveLimit: 17, stoneCount: 5, iceCount: 10, iceLayers: 3, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.05 },
  { targetScore: 5600, moveLimit: 17, stoneCount: 6, iceCount: 10, iceLayers: 3, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.05 },
];

const EASY_LEVEL_CURVE: LevelCurveEntry[] = [
  { targetScore: 760,  moveLimit: 24, stoneCount: 0, iceCount: 0,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.12 },
  { targetScore: 760,  moveLimit: 24, stoneCount: 0, iceCount: 0,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.12 },
  { targetScore: 860,  moveLimit: 24, stoneCount: 0, iceCount: 0,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.12 },
  { targetScore: 960,  moveLimit: 24, stoneCount: 0, iceCount: 1,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.12 },
  { targetScore: 960,  moveLimit: 24, stoneCount: 0, iceCount: 1,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.12 },
  { targetScore: 1060, moveLimit: 24, stoneCount: 0, iceCount: 1,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.12 },
  { targetScore: 1160, moveLimit: 23, stoneCount: 0, iceCount: 1,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.11 },
  { targetScore: 1260, moveLimit: 23, stoneCount: 0, iceCount: 2,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.11 },
  { targetScore: 1260, moveLimit: 23, stoneCount: 0, iceCount: 2,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.11 },
  { targetScore: 1360, moveLimit: 23, stoneCount: 0, iceCount: 2,  iceLayers: 1, boxCount: 0, yarnCount: 0, supercatSpawnRate: 0.11 },
  { targetScore: 1460, moveLimit: 23, stoneCount: 0, iceCount: 2,  iceLayers: 1, boxCount: 1, yarnCount: 0, supercatSpawnRate: 0.11 },
  { targetScore: 1560, moveLimit: 23, stoneCount: 0, iceCount: 2,  iceLayers: 1, boxCount: 1, yarnCount: 0, supercatSpawnRate: 0.11 },
  { targetScore: 1560, moveLimit: 23, stoneCount: 0, iceCount: 2,  iceLayers: 1, boxCount: 1, yarnCount: 0, supercatSpawnRate: 0.11 },
  { targetScore: 1670, moveLimit: 23, stoneCount: 0, iceCount: 2,  iceLayers: 1, boxCount: 1, yarnCount: 0, supercatSpawnRate: 0.11 },
  { targetScore: 1780, moveLimit: 22, stoneCount: 0, iceCount: 3,  iceLayers: 1, boxCount: 1, yarnCount: 0, supercatSpawnRate: 0.10 },
  { targetScore: 1890, moveLimit: 22, stoneCount: 0, iceCount: 3,  iceLayers: 1, boxCount: 1, yarnCount: 1, supercatSpawnRate: 0.10 },
  { targetScore: 1890, moveLimit: 22, stoneCount: 0, iceCount: 3,  iceLayers: 1, boxCount: 1, yarnCount: 1, supercatSpawnRate: 0.10 },
  { targetScore: 2000, moveLimit: 22, stoneCount: 0, iceCount: 3,  iceLayers: 1, boxCount: 1, yarnCount: 1, supercatSpawnRate: 0.10 },
  { targetScore: 2120, moveLimit: 22, stoneCount: 1, iceCount: 3,  iceLayers: 1, boxCount: 1, yarnCount: 1, supercatSpawnRate: 0.10 },
  { targetScore: 2240, moveLimit: 22, stoneCount: 1, iceCount: 4,  iceLayers: 1, boxCount: 1, yarnCount: 1, supercatSpawnRate: 0.09 },
  { targetScore: 2240, moveLimit: 22, stoneCount: 1, iceCount: 4,  iceLayers: 1, boxCount: 1, yarnCount: 1, supercatSpawnRate: 0.09 },
  { targetScore: 2360, moveLimit: 21, stoneCount: 1, iceCount: 4,  iceLayers: 1, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.09 },
  { targetScore: 2480, moveLimit: 21, stoneCount: 1, iceCount: 4,  iceLayers: 1, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.09 },
  { targetScore: 2600, moveLimit: 21, stoneCount: 1, iceCount: 5,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.09 },
  { targetScore: 2600, moveLimit: 21, stoneCount: 1, iceCount: 5,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.09 },
  { targetScore: 2730, moveLimit: 21, stoneCount: 1, iceCount: 5,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.09 },
  { targetScore: 2860, moveLimit: 21, stoneCount: 2, iceCount: 5,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.08 },
  { targetScore: 2990, moveLimit: 20, stoneCount: 2, iceCount: 6,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.08 },
  { targetScore: 2990, moveLimit: 20, stoneCount: 2, iceCount: 6,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.08 },
  { targetScore: 3120, moveLimit: 20, stoneCount: 2, iceCount: 6,  iceLayers: 2, boxCount: 2, yarnCount: 1, supercatSpawnRate: 0.08 },
  { targetScore: 3250, moveLimit: 20, stoneCount: 2, iceCount: 6,  iceLayers: 2, boxCount: 2, yarnCount: 2, supercatSpawnRate: 0.08 },
  { targetScore: 3380, moveLimit: 20, stoneCount: 2, iceCount: 7,  iceLayers: 2, boxCount: 2, yarnCount: 2, supercatSpawnRate: 0.08 },
  { targetScore: 3380, moveLimit: 20, stoneCount: 2, iceCount: 7,  iceLayers: 2, boxCount: 2, yarnCount: 2, supercatSpawnRate: 0.08 },
  { targetScore: 3520, moveLimit: 20, stoneCount: 2, iceCount: 7,  iceLayers: 2, boxCount: 2, yarnCount: 2, supercatSpawnRate: 0.07 },
  { targetScore: 3660, moveLimit: 19, stoneCount: 3, iceCount: 7,  iceLayers: 2, boxCount: 2, yarnCount: 2, supercatSpawnRate: 0.07 },
  { targetScore: 3800, moveLimit: 19, stoneCount: 3, iceCount: 8,  iceLayers: 2, boxCount: 2, yarnCount: 2, supercatSpawnRate: 0.07 },
  { targetScore: 3800, moveLimit: 19, stoneCount: 3, iceCount: 8,  iceLayers: 2, boxCount: 2, yarnCount: 2, supercatSpawnRate: 0.07 },
  { targetScore: 3940, moveLimit: 19, stoneCount: 3, iceCount: 8,  iceLayers: 2, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.07 },
  { targetScore: 4090, moveLimit: 19, stoneCount: 3, iceCount: 8,  iceLayers: 2, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.07 },
  { targetScore: 4240, moveLimit: 19, stoneCount: 3, iceCount: 9,  iceLayers: 2, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.06 },
  { targetScore: 4240, moveLimit: 19, stoneCount: 3, iceCount: 9,  iceLayers: 2, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.06 },
  { targetScore: 4400, moveLimit: 18, stoneCount: 4, iceCount: 9,  iceLayers: 2, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.06 },
  { targetScore: 4560, moveLimit: 18, stoneCount: 4, iceCount: 9,  iceLayers: 3, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.06 },
  { targetScore: 4720, moveLimit: 18, stoneCount: 4, iceCount: 10, iceLayers: 3, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.06 },
  { targetScore: 4720, moveLimit: 18, stoneCount: 4, iceCount: 10, iceLayers: 3, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.06 },
  { targetScore: 4880, moveLimit: 18, stoneCount: 5, iceCount: 10, iceLayers: 3, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.05 },
  { targetScore: 5050, moveLimit: 18, stoneCount: 5, iceCount: 10, iceLayers: 3, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.05 },
  { targetScore: 5220, moveLimit: 18, stoneCount: 5, iceCount: 10, iceLayers: 3, boxCount: 3, yarnCount: 2, supercatSpawnRate: 0.05 },
];

const LEVEL_CURVES: Record<DifficultyMode, LevelCurveEntry[]> = {
  easy: EASY_LEVEL_CURVE,
  hard: HARD_LEVEL_CURVE.map(softenHardObstacleEntry),
};

export function getLevelConfig(currentLevel: number, difficultyMode: DifficultyMode = "hard"): LevelConfig {
  const normalizedLevel = clamp(Math.round(currentLevel), 1, TOTAL_LEVELS);
  const curve = LEVEL_CURVES[difficultyMode][normalizedLevel - 1] ?? LEVEL_CURVES.hard[normalizedLevel - 1];
  const bonusMoveConfig = getBonusMoveConfig(normalizedLevel, difficultyMode);

  return {
    currentLevel: normalizedLevel,
    ...curve,
    ...bonusMoveConfig,
  };
}

export function formatLevelObstacles(config: LevelConfig): string {
  const parts: string[] = [];

  if (config.stoneCount > 0) {
    parts.push(`спящая собака x${config.stoneCount}`);
  }

  if (config.iceCount > 0) {
    parts.push(`ледяной кот x${config.iceCount}`);
  }

  if (config.boxCount > 0) {
    parts.push(`коробка x${config.boxCount}`);
  }

  if (config.yarnCount > 0) {
    parts.push(`клубок x${config.yarnCount}`);
  }

  return parts.length > 0 ? parts.join(" • ") : "без препятствий";
}