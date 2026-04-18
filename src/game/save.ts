export const GAME_SAVE_KEY = "catlines-native:save:v3";

type SavedGamePreview = {
  difficultyMode?: unknown;
  board?: unknown;
  levelConfig?: unknown;
};

export function hasContinueableSave(value: unknown): boolean {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as SavedGamePreview;

  return (
    (candidate.difficultyMode === "easy" || candidate.difficultyMode === "hard") &&
    Array.isArray(candidate.board) &&
    candidate.levelConfig !== undefined
  );
}