import type { DeckId, LayoutSlot, LayoutTemplate } from "./game";

export const LEVELS_PER_GROUP = 6;

// Each row is the left half, read from the outside towards the centre.
// Digits give initial stack heights. Mirroring keeps the outline and tile count intact.
type Shape = [name: string, ...rows: string[]];
const INTRO: Shape[] = [
  ["Котёнок", "1.", "11", "11", ".1"],
  ["Ступени", "..1", ".12", "111", ".11"],
  ["Алмаз", "..1", ".11", "122", ".11", "..1"],
  ["Фонарик", ".11", ".11", "111", ".11", ".11", "..1"],
];

const LARGE: Shape[] = [
  ["Пагода", "...1", "..11", ".111", "1111", "..11", ".111", "1111"],
  ["Ворота", "1111", ".111", ".11.", ".1..", ".11.", "1111", "11.."],
  ["Сакура", "..11", "1.11", "1111", ".111", "1111", "1.11", "..11"],
  ["Замок", "1..1", "11.1", "1111", ".111", ".11.", "1111", "1111"],
  ["Лотос", "...1", "1.11", "1111", "1111", ".111", "..11", ".111"],
  ["Сад камней", ".111", "1111", "11..", "11.1", "11..", "1111", ".111"],
  ["Бабочка", "11..", "111.", "1111", ".111", "1111", "111.", ".1.."],
  ["Веер", "1111", "1111", "1111", ".111", ".111", "..11", "...1", "...1"],
  ["Мост", ".11.", "1111", "11.1", "1..1", "11.1", "1111", ".11."],
  ["Тории", "1111", ".11.", ".111", "1111", ".1..", ".1..", "111.", "11.."],
  ["Журавль", "1...", "11.1", "1111", ".111", "..11", "..11", ".111", "1..1"],
  ["Хризантема", ".1.1", ".111", "1111", ".111", "1111", ".111", ".1.1"],
];

export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export function buildLevelLayout(level: number, variety: number, deck: DeckId): LayoutTemplate {
  const chapter = Math.floor((level - 1) / LEVELS_PER_GROUP);
  const stage = (level - 1) % LEVELS_PER_GROUP;
  const intro = INTRO[level - 1];
  const offset = deck === "garden" ? 6 : 0;
  const shape = intro ?? LARGE[(chapter * 7 + stage + offset) % LARGE.length];
  const [title, ...rows] = shape;
  const name = level === 1 && deck === "garden" ? "Росток" : title;
  const key = `${deck}-${level}`;
  // Every face gets one pair. Longer layouts add a second pair, never a fifth copy.
  const difficulty = [1, 3, 2, 5, 4, 6][stage];
  const target = intro ? 0 : Math.round(variety * (1.4 + difficulty / 10));
  const stacks: { row: number; col: number; height: number }[] = [];
  rows.forEach((line, row) => {
    [...line].forEach((value, col) => {
      if (value !== ".") stacks.push({ row, col, height: Number(value) });
    });
  });

  if (target) {
    const random = seededRandom(Math.imul(level, 2654435761));
    // Reserve room for upper layers even on small boards.
    const footprint = Math.ceil(target * (1 - 0.05 * difficulty));
    if (stacks.length > footprint) {
      const edges = stacks.map(stack => ({ stack, distance: stack.col + random() }));
      edges.sort((a, b) => a.distance - b.distance);
      for (const { stack } of edges.slice(0, stacks.length - footprint)) {
        stacks.splice(stacks.indexOf(stack), 1);
      }
    }
    const heightLimit = difficulty < 3 && target < stacks.length * 2 - 1 ? 2 : difficulty < 5 ? 3 : 4;
    const maxHeight = Math.max(heightLimit, Math.ceil(target / stacks.length));
    // The ridge moves between the spine, the wings and a horizontal terrace.
    const ridge = (chapter + stage) % 3;
    const focusRow = Math.floor(random() * rows.length);
    for (let count = stacks.length; count < target; count++) {
      let best = -Infinity;
      let next;
      for (const stack of stacks) {
        if (stack.height >= maxHeight) continue;
        const distance = ridge === 0 ? rows[0].length - 1 - stack.col
          : ridge === 1 ? stack.col : Math.abs(stack.row - focusRow);
        const score = random() - distance * 0.33 - stack.height * 0.55;
        if (score > best) {
          best = score;
          next = stack;
        }
      }
      if (!next) break;
      next.height++;
    }
  }

  const slots: LayoutSlot[] = [];
  for (const { row, col, height } of stacks) {
    for (let layer = 0; layer < height; layer++) {
      slots.push({ row, col, layer }, { row, col: rows[0].length * 2 - 1 - col, layer });
    }
  }
  return { key, name, difficulty, slots };
}
