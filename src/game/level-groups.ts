import { getBreedVisual } from "./breeds";
import type { CatBreedId } from "./types";

export const LEVELS_PER_GROUP = 8;
export const TOTAL_GROUPS = 6;
export const TOTAL_LEVELS = LEVELS_PER_GROUP * TOTAL_GROUPS;

export type LevelGroupInfo = {
  index: number;
  breed: CatBreedId;
  breedName: string;
  description: string;
  startLevel: number;
  endLevel: number;
};

const GROUP_BREEDS: CatBreedId[] = ["ginger", "calico", "tuxedo", "russianBlue", "kaoMani", "thai"];

const GROUP_DESCRIPTIONS: Record<CatBreedId, string> = {
  supercat: "Легендарный кот вне обычных групп.",
  ginger:
    "Рыжий табби — домашняя кошка с яркой оранжевой шерстью и характерным полосатым рисунком. Такие кошки особенно узнаваемы по тёплому тону шерсти, выразительным отметинам на морде и мягкому золотистому окрасу.",
  calico:
    "Калико — кошка с белой шерстью и крупными чёрными и рыжими пятнами. Этот редкий трёхцветный окрас особенно ценят за контрастность, уникальный рисунок и очень узнаваемый пёстрый силуэт.",
  tuxedo:
    "Тукседо — эффектный чёрно-белый окрас, напоминающий классический смокинг. Для таких кошек характерны тёмная спина и голова, светлая грудь, живот и лапы, что делает их особенно графичными и выразительными.",
  russianBlue:
    "Русская голубая известна серебристо-голубой короткой шерстью, изящным телосложением и спокойным благородным обликом. Породу легко узнать по холодному дымчатому оттенку и мягкому сиянию шерсти.",
  kaoMani:
    "Као-мани — редкая древняя порода из Таиланда, известная как белый бриллиант. У неё ослепительно белая шерсть и сияющие глаза, часто разного цвета.",
  thai:
    "Тайская кошка отличается светлым телом и более тёмными отметинами на морде, ушах, лапах и хвосте. У породы выразительные голубые глаза, короткая шелковистая шерсть и очень узнаваемый контрастный окрас.",
};

export const LEVEL_GROUPS: LevelGroupInfo[] = GROUP_BREEDS.map((breed, index) => ({
  index: index + 1,
  breed,
  breedName: getBreedVisual(breed).name,
  description: GROUP_DESCRIPTIONS[breed],
  startLevel: index * LEVELS_PER_GROUP + 1,
  endLevel: (index + 1) * LEVELS_PER_GROUP,
}));

function clampLevel(level: number): number {
  return Math.max(1, Math.min(TOTAL_LEVELS, Math.round(level)));
}

export function getLevelGroup(level: number): LevelGroupInfo {
  const normalizedLevel = clampLevel(level);
  return LEVEL_GROUPS[Math.floor((normalizedLevel - 1) / LEVELS_PER_GROUP)];
}

export function isGroupStartLevel(level: number): boolean {
  return (clampLevel(level) - 1) % LEVELS_PER_GROUP === 0;
}

export function getCompletedPiecesBeforeLevel(level: number): number {
  return (clampLevel(level) - 1) % LEVELS_PER_GROUP;
}

export function getLevelInGroup(level: number): number {
  return getCompletedPiecesBeforeLevel(level) + 1;
}

export function getLevelCode(level: number): string {
  const group = getLevelGroup(level);
  return `${group.index}-${getLevelInGroup(level)}`;
}

export function formatLevelLabel(level: number): string {
  return `Уровень ${getLevelCode(level)}`;
}

export function getCompletedPiecesAfterLevel(level: number): number {
  return ((clampLevel(level) - 1) % LEVELS_PER_GROUP) + 1;
}

export function getPuzzlePieceIndexForCompletedLevel(level: number): number {
  return getCompletedPiecesAfterLevel(level) - 1;
}

export function getNextLevel(level: number): number | null {
  const normalizedLevel = clampLevel(level);
  return normalizedLevel >= TOTAL_LEVELS ? null : normalizedLevel + 1;
}

export function isFinalLevel(level: number): boolean {
  return clampLevel(level) >= TOTAL_LEVELS;
}