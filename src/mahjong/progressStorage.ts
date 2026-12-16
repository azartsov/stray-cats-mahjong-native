import AsyncStorage from "@react-native-async-storage/async-storage";

import { TOTAL_LEVELS, type LevelBestTimes } from "./campaign";
import { isBoardCleared, type DeckId, type MahjongTile } from "./game";

// Both classic campaigns use six-level chapters. The older twelve-level
// campaign keeps its original save keys and cannot leak into either deck.
const PREFIX = "stray-cats-mahjong-native:classic:v1";
const ACTIVE_DECK_KEY = `${PREFIX}:active`;
const saveKey = (deck: DeckId) => `${PREFIX}:${deck}:session`;
const timesKey = (deck: DeckId) => `${PREFIX}:${deck}:times`;

type SavedSession = {
  version: 2;
  level: number;
  score: number;
  removedPairs: number;
  hintsLeft: number;
  reshufflesLeft: number;
  streak: number;
  bestStreak: number;
  levelElapsedMs: number;
  tiles: MahjongTile[];
  updatedAt: number;
};

type LegacySession = Omit<SavedSession, "version" | "levelElapsedMs"> & {
  version: 1;
  levelElapsedMs?: number;
};

let writes: Promise<void> = Promise.resolve();

function queueWrite(write: () => Promise<void>): Promise<void> {
  const task = writes.then(write);
  writes = task.catch(() => {});
  return task;
}

export async function loadActiveDeck(): Promise<DeckId> {
  await writes;
  const saved = await AsyncStorage.getItem(ACTIVE_DECK_KEY).catch(() => null);
  return saved === "garden" ? "garden" : "cats";
}

export function saveActiveDeck(deck: DeckId): Promise<void> {
  return queueWrite(() => AsyncStorage.setItem(ACTIVE_DECK_KEY, deck));
}

export async function loadSavedSession(deck: DeckId): Promise<SavedSession | null> {
  await writes;
  try {
    const raw = await AsyncStorage.getItem(saveKey(deck));
    if (!raw) return null;

    const value = JSON.parse(raw) as SavedSession | LegacySession | null;
    if (!value || (value.version !== 1 && value.version !== 2)
      || !Number.isInteger(value.level) || value.level < 1 || value.level > TOTAL_LEVELS
      || !Array.isArray(value.tiles) || isBoardCleared(value.tiles)) {
      return null;
    }
    return { ...value, version: 2, levelElapsedMs: value.levelElapsedMs ?? 0 };
  } catch {
    return null;
  }
}

export async function loadLevelBestTimes(deck: DeckId): Promise<LevelBestTimes> {
  await writes;
  try {
    const raw = await AsyncStorage.getItem(timesKey(deck));
    const value = raw ? JSON.parse(raw) : null;
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

export function saveSession(deck: DeckId, session: SavedSession): Promise<void> {
  const key = saveKey(deck);
  return queueWrite(() => isBoardCleared(session.tiles)
    ? AsyncStorage.removeItem(key)
    : AsyncStorage.setItem(key, JSON.stringify(session)));
}

export function saveLevelBestTimes(deck: DeckId, times: LevelBestTimes): Promise<void> {
  return queueWrite(() => AsyncStorage.setItem(timesKey(deck), JSON.stringify(times)));
}

export function resetProgress(deck: DeckId): Promise<void> {
  return queueWrite(() => AsyncStorage.multiRemove([saveKey(deck), timesKey(deck)]));
}
