import { getLevelRangeForGroup, LEVEL_GROUP_COUNT, LEVELS_PER_GROUP } from "./game";

export type LevelBestTimeEntry = {
  durationMs: number;
  completedAt: number;
  recordBadgeProgress?: number;
  recordImprovementAward?: number;
};

export type LevelBestTimes = Record<string, LevelBestTimeEntry[]>;

export const TOTAL_LEVELS = LEVEL_GROUP_COUNT * LEVELS_PER_GROUP;
export const COLLECTION_GOAL = 3;

export function getHighestCompletedLevel(times: LevelBestTimes): number {
  return Object.entries(times).reduce((highest, [key, entries]) => {
    const level = Number(key);
    return Number.isInteger(level) && level <= TOTAL_LEVELS && entries.length > 0
      ? Math.max(highest, level)
      : highest;
  }, 0);
}

export function getUnlockedLevel(times: LevelBestTimes, savedLevel = 1): number {
  return Math.min(TOTAL_LEVELS, Math.max(1, getHighestCompletedLevel(times) + 1, savedLevel));
}

export function getChapterCompletions(times: LevelBestTimes, chapter: number): number {
  const { startLevel, endLevel } = getLevelRangeForGroup(chapter);
  let completed = 0;
  for (let level = startLevel; level <= endLevel; level += 1) {
    if (times[String(level)]?.length) {
      completed += 1;
    }
  }
  return completed;
}

export function getCollectionCount(times: LevelBestTimes): number {
  return Array.from({ length: LEVEL_GROUP_COUNT }, (_, index) => getChapterCompletions(times, index))
    .filter((completed) => completed >= COLLECTION_GOAL).length;
}

export function getChapterGoal(times: LevelBestTimes, chapter: number) {
  const completed = getChapterCompletions(times, chapter);
  const target = completed < COLLECTION_GOAL ? COLLECTION_GOAL : LEVELS_PER_GROUP;
  return { completed, target, remaining: target - completed };
}
