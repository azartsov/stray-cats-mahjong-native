// Artwork is composed once, at sprite build time. The board draws one PNG per tile.
const ink = "#343339";
const cinnabar = "#a23f32";
const jade = "#235b4c";
const indigo = "#314f65";
const gold = "#b8894b";
const cream = "#f7eaca";
const motifs = ["crane", "plum", "bamboo", "koi", "iris", "fox", "pine", "mum", "swallow", "maple", "butterfly", "rabbit"];

function painting(name, x, y, size) {
  const index = motifs.indexOf(name);
  if (index < 0) throw new Error("Unknown painting " + name);
  const column = index % 4;
  const row = Math.floor(index / 4);
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${column * 362} ${row * 362} 362 362" overflow="hidden">
    <image width="1448" height="1086" xlink:href="ATLAS_URL"/>
  </svg>`;
}

export function brush(character, y, size, color) {
  return `<text x="50" y="${y}" text-anchor="middle" fill="${color}" stroke="${color}" stroke-width="1.2"
    font-family="Hiragino Mincho ProN, Songti SC, Noto Serif CJK JP, serif" font-weight="700" font-size="${size}">${character}</text>`;
}

function rosette(x, y, radius, color) {
  const petals = Array.from({length: 8}, (_, i) =>
    `<ellipse cy="-6" rx="1.05" ry="2.1" transform="rotate(${i * 45})"/>`).join("");
  return `<g transform="translate(${x} ${y}) scale(${radius / 10})" fill="${color}">
    <circle r="10"/><circle r="8.3" stroke="${cream}" stroke-width=".65"/>
    <g fill="${cream}">${petals}<circle r="3.3"/></g>
    <circle r="2"/><circle r=".95" fill="${gold}"/>
  </g>`;
}

function bamboo(x, y, length, color, angle = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${length / 40})" fill="${color}">
    <path d="M-6-18Q0-21 6-18L5-2H-5ZM-5 1H5L6 18Q0 21-6 18Z"/>
    <path d="M-6-18H6M-6 0H6M-6 18H6" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M-3-15V-3M-3 3V15" stroke="${cream}" stroke-width="1.5" opacity=".8"/>
    <path d="M-5-1H5M-5 16H5M-5-16H5" stroke="${gold}" stroke-width="1.5"/>
  </g>`;
}

export const ranks = [..."一二三四五六七八九"];
const manArt = ["plum", "bamboo", "iris", "koi", "maple", "fox", "swallow", "pine", "rabbit"];
const patterns = {
  2: [[50, 49], [50, 103]],
  3: [[29, 37], [50, 76], [71, 115]],
  4: [[30, 48], [70, 48], [30, 104], [70, 104]],
  5: [[28, 38], [72, 38], [50, 76], [28, 114], [72, 114]],
  6: [[30, 36], [70, 36], [30, 76], [70, 76], [30, 116], [70, 116]],
  7: [[23, 28], [50, 44], [77, 60], [32, 87], [68, 87], [32, 120], [68, 120]],
  8: [26, 59, 92, 125].flatMap(y => [[31, y], [69, y]]),
  9: [35, 76, 117].flatMap(y => [[23, y], [50, y], [77, y]]),
};
const colors = {
  2: [jade, indigo],
  3: [indigo, cinnabar, jade],
  4: [indigo, jade, jade, indigo],
  5: [indigo, jade, cinnabar, jade, indigo],
  6: [jade, jade, cinnabar, cinnabar, cinnabar, cinnabar],
  7: [jade, jade, jade, cinnabar, cinnabar, cinnabar, cinnabar],
  8: Array(8).fill(indigo),
  9: [jade, jade, jade, cinnabar, cinnabar, cinnabar, indigo, indigo, indigo],
};

export function makeDots(rank, draw = rosette) {
  if (rank === 1) {
    return `<circle cx="50" cy="76" r="41" fill="none" stroke="${indigo}" stroke-width="4"/>
      <circle cx="50" cy="76" r="36" fill="none" stroke="${gold}" stroke-width="2"/>
      ${painting("mum", 17, 43, 66)}`;
  }
  const radius = [0, 0, 22, 18, 17, 16, 16, 12.5, 14, 12][rank];
  return patterns[rank].map(([x, y], i) => draw(x, y, radius, colors[rank][i])).join("");
}

export function makeBamboo(rank, draw = bamboo) {
  if (rank === 1) return painting("crane", 7, 33, 86);
  const stalks = {
    2: [[50, 48], [50, 104]],
    3: [[50, 45], [29, 104], [71, 104]],
    4: patterns[4],
    5: [[26, 47], [74, 47], [50, 76], [26, 105], [74, 105]],
    6: [46, 106].flatMap(y => [[25, y], [50, y], [75, y]]),
    7: [[50, 34], ...[76, 118].flatMap(y => [[25, y], [50, y], [75, y]])],
    8: [[50, 30, 90], [32, 53, 38], [68, 53, -38], [50, 69, 90],
        [50, 83, 90], [32, 99, -38], [68, 99, 38], [50, 122, 90]],
    9: patterns[9],
  };
  const size = [0, 0, 45, 44, 44, 42, 42, 32, 27, 32][rank];
  return stalks[rank].map(([x, y, rotation], i) => {
    const red = (rank === 5 && i === 2) || (rank === 7 && i === 0) || (rank === 9 && i % 3 === 1);
    return draw(x, y, size, red ? cinnabar : i % 2 ? jade : indigo, rotation);
  }).join("");
}

export function gardenImprints() {
  const imprints = {};
  for (let rank = 1; rank <= 9; rank++) {
    imprints["man" + rank] = brush(ranks[rank - 1], 59, 56, ink)
      + `<g transform="translate(-17 0)">${brush("萬", 116, 47, cinnabar)}</g>`
      + painting(manArt[rank - 1], 54, 100, 40);
  }
  for (let rank = 1; rank <= 9; rank++) imprints["pin" + rank] = makeDots(rank);
  for (let rank = 1; rank <= 9; rank++) imprints["sou" + rank] = makeBamboo(rank);
  for (const [id, glyph, art, color] of [
    ["east", "東", "swallow", ink], ["south", "南", "iris", ink],
    ["west", "西", "maple", ink], ["north", "北", "rabbit", ink],
    ["red", "中", "plum", cinnabar], ["green", "發", "pine", jade],
  ]) {
    imprints[id] = brush(glyph, 82, 74, color) + painting(art, 25, 88, 50);
  }
  imprints.white = `<rect x="16" y="21" width="68" height="110" rx="4" fill="none" stroke="${indigo}" stroke-width="5"/>
    <rect x="22" y="27" width="56" height="98" rx="2" fill="none" stroke="${gold}" stroke-width="1.6"/>
    ${painting("butterfly", 48, 96, 40)}`;
  return imprints;
}
