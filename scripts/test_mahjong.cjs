const assert = require("node:assert/strict");
const game = require("../.expo/mahjong-tests/mahjong/game");
const { seededRandom } = require("../.expo/mahjong-tests/mahjong/layouts");
const campaign = require("../.expo/mahjong-tests/mahjong/campaign");
const { getBoardMetrics, positionTiles, getTileAtPoint } = require("../.expo/mahjong-tests/mahjong/boardProjection");

function checkSolution(tiles) {
  let active = tiles.filter(tile => !tile.removed);
  while (active.length) {
    const pair = game.findHintPair(active);
    assert.ok(pair);
    const [a, b] = pair;
    assert.notEqual(a.id, b.id);
    assert.equal(a.faceId, b.faceId);
    for (const tile of pair) {
      // Verify independently against Mahjong Solitaire rules.
      const row = active.filter(t => t.row === tile.row);
      assert.ok(!row.some(t => t.col === tile.col && t.layer > tile.layer));
      const neighbors = row.filter(t => t.layer === tile.layer);
      assert.ok(!neighbors.some(t => t.col === tile.col - 1) || !neighbors.some(t => t.col === tile.col + 1));
    }
    active = active.filter(tile => tile !== a && tile !== b);
  }
}

for (const deck of ["cats", "garden"]) {
  const faces = game.getAllFaceIds(deck);
  const chapters = faces.map((_, index) => game.getLevelGroupSymbolFaceId(index, deck));
  assert.equal(new Set(faces).size, 34);
  assert.deepEqual(new Set(chapters), new Set(faces));
  assert.equal(new Set(faces.map(id => game.getTileFace(id).name)).size, 34);

  const layouts = new Map();
  const chapterNames = new Set();
  const dealsPerLevel = 8;
  let minCount = Infinity;
  let maxCount = 0;
  for (let level = 1; level <= campaign.TOTAL_LEVELS; level++) {
    const config = game.getLevelConfig(level, deck);
    const { slots, name } = config.layout;
    if ((level - 1) % game.LEVELS_PER_GROUP === 0) chapterNames.clear();
    assert.ok(!chapterNames.has(name), `Repeated shape at level ${level}: ${name}`);
    chapterNames.add(name);
    const layout = new Set(slots.map(game.getSlotKey));
    assert.equal(slots.length, layout.size);
    assert.equal(slots.length, config.tileCount);
    assert.ok(slots.length >= 12 && slots.length <= 136 && slots.length % 2 === 0);
    minCount = Math.min(minCount, slots.length);
    maxCount = Math.max(maxCount, slots.length);
    const key = [...layout].sort().join();
    assert.ok(!layouts.has(key), `Same layout at levels ${level} and ${layouts.get(key)}`);
    layouts.set(key, level);
    for (const slot of slots) {
      if (slot.layer > 0) assert.ok(layout.has(game.getSlotKey({...slot, layer:slot.layer - 1})));
    }
    const metrics = getBoardMetrics(game.getLayoutBounds(slots), 352, 480);
    assert.ok(metrics.boardWidth <= 352.01 && metrics.boardHeight <= 480.01 && metrics.tileWidth >= 34);
    const positions = positionTiles(slots, metrics);
    for (const tile of game.getFreeSlots(slots)) {
      const { left, top } = positions.find(position => position.tile === tile);
      assert.equal(getTileAtPoint(positions, metrics.tileWidth,
        left + metrics.shellWidth / 2, top + metrics.shellHeight / 2), tile);
    }
    for (let n = 0; n < dealsPerLevel; n++) {
      const random = seededRandom(n * 17931 + level);
      const tiles = game.createSolvableDeal(config, random);
      const counts = new Map();
      for (const tile of tiles) counts.set(tile.faceId, (counts.get(tile.faceId) ?? 0) + 1);
      assert.deepEqual(new Set(counts.keys()), new Set(faces.slice(0, Math.min(34, 6 + game.getLevelGroupIndex(level)))));
      for (const count of counts.values()) assert.ok(count === 2 || count === 4);
      if (level >= 169 && level % game.LEVELS_PER_GROUP === 0) assert.equal(tiles.length, 136);
      assert.equal(new Set(tiles.map(tile => tile.id)).size, config.tileCount);
      assert.deepEqual(new Set(tiles.map(game.getSlotKey)), layout);
      const open = game.getFreeTiles(tiles);
      const matches = new Set(open.filter(t => open.some(o => o !== t && t.faceId === o.faceId)).map(t => t.faceId));
      assert.ok(matches.has(game.getLevelGroupSymbolFaceId(game.getLevelGroupIndex(level), deck)));
      assert.ok(matches.size >= 2);
      checkSolution(tiles);
      if (n === 0) {
        const partial = tiles.map((tile, index) => ({...tile, removed: index < Math.floor(tiles.length / 4) * 2}));
        const shuffled = game.reshuffleRemainingTiles(partial, random);
        const faces = board => board.filter(tile => !tile.removed).map(tile => tile.faceId).sort();
        assert.deepEqual(faces(shuffled), faces(partial));
        checkSolution(shuffled);
      }
    }
  }

  console.log(`Passed ${deck}: ${layouts.size} layouts (${minCount}–${maxCount} tiles), ${layouts.size * dealsPerLevel} deals, reshuffles, touch targets and collection progress.`);
}

// Simulate a cross-match that leaves two identical tiles on top of each other.
const trapped = [[0, 0], [0, 1], [1, 0], [2, 0]].map(([col, layer], index) => ({
  row: 0, col, layer, id: String(index), faceId: "calico", removed: index > 1,
}));
assert.equal(game.findHintPair(trapped), null);
const recovered = game.reshuffleRemainingTiles(trapped, seededRandom(42));
assert.deepEqual(new Set(recovered.map(game.getSlotKey)), new Set(trapped.map(game.getSlotKey)));
assert.deepEqual(recovered.map(tile => tile.id).sort(), ["0", "1", "2", "3"]);
checkSolution(recovered);

const records = {};
const result = { durationMs: 12000, completedAt: 1 };
records[1] = [result, { ...result, completedAt: 2 }];
records[2] = [result];
assert.deepEqual(campaign.getChapterGoal(records, 0), { completed: 2, target: 3, remaining: 1 });
assert.equal(campaign.getCollectionCount(records), 0);
records[3] = [result];
assert.equal(campaign.getCollectionCount(records), 1);
assert.deepEqual(campaign.getChapterGoal(records, 0), { completed: 3, target: 6, remaining: 3 });
assert.equal(campaign.getUnlockedLevel(records), 4);
assert.equal(campaign.getUnlockedLevel(records, 15), 15);
for (let level = 4; level <= campaign.TOTAL_LEVELS; level++) records[level] = [result];
assert.equal(campaign.getCollectionCount(records), game.LEVEL_GROUP_COUNT);
assert.equal(campaign.getUnlockedLevel(records), campaign.TOTAL_LEVELS);
