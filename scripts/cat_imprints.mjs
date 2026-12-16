import { brush, makeBamboo, makeDots, ranks } from "./garden_imprints.mjs";

const breeds = ["calico", "tuxedo", "ginger", "kaoMani", "maineCoon", "persian", "thai", "burmese", "norwegianForest"];
const honors = { bell: "東", pawPrint: "南", russianBlue: "西", moonCat: "北", luckyCat: "中", catnip: "發", milkBottle: "白" };

function yarn(x, y, radius, color) {
  return `<g transform="translate(${x} ${y}) scale(${radius / 12})" fill="${color}">
    <circle r="10.6"/>
    <path d="M-8-6Q3-3 7 6M-10-1Q0 2 3 9M-2-10Q6-6 10 1" stroke="#f4e5c7" fill="none" stroke-width="1.8"/>
    <path d="M-4 9Q-6 13-11 11" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>
  </g>`;
}

function fish(x, y, length, color, angle = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${length / 40})" fill="${color}">
    <path d="M0-20Q8-18 8-9H-8Q-8-18 0-20ZM0 11L9 19L-9 19Z"/>
    <circle cx="-2" cy="-14" r="1.8" fill="#f4e5c7"/>
    <path d="M0-10V14M-7-5L0-2L7-5M-6 4L0 7L6 4" stroke="${color}" stroke-width="3.6" stroke-linecap="round" fill="none"/>
  </g>`;
}

const luckyCat = `<g stroke="#7d3526" stroke-linejoin="round" stroke-width="3.5">
  <path d="M17 89Q7 80 7 60Q6 48 15 48T24 60L30 81Z" fill="#fbf2da"/>
  <path d="M17 91Q12 76 34 61H72Q90 76 84 93Q52 100 17 91Z" fill="#ac3828"/>
  <path d="M27 48L29 17L45 30Q54 28 62 30L80 16L81 48Q94 76 53 76T27 48Z" fill="#faf0d8"/>
  <path d="M31 33L32 23L40 30ZM67 30L77 22L76 35Z" fill="#b84831"/>
  <path d="M36 50q5-6 10 0M61 50q5-6 10 0M47 58q3 7 7 0q4 7 7 0M10 60h11" fill="none" stroke-linecap="round"/>
  <circle cx="53" cy="85" r="8" fill="#e4b45c"/>
</g>`;
const catnip = `<g fill="#285e4a">
  <path d="M50 72C20 66 8 52 9 32Q39 29 50 62Q61 29 91 32C92 52 80 66 50 72Z"/>
  <path d="M50 55Q26 28 50 9Q74 28 50 55ZM47 49h6v30h-6Z"/>
  <path d="M19 41L44 65M81 41L56 65M50 21V47" stroke="#efdfbc" stroke-width="3" fill="none"/>
  <path d="M27 70H73L68 93H32Z" fill="#a45735"/><path d="M24 69H76V76H24Z" fill="#773627"/>
  <path d="M44 84L50 79L56 84L50 89Z" fill="#ecd7ac"/>
</g>`;

export function catImprint(id, renderMark) {
  if (/^yarn[2-9]$/.test(id)) return makeDots(Number(id.at(-1)), yarn);
  if (/^fish[2-9]$/.test(id)) return makeBamboo(Number(id.at(-1)), fish);
  const mark = id === "luckyCat" ? luckyCat : id === "catnip" ? catnip : renderMark(id);
  const glyph = honors[id] ?? ranks[breeds.indexOf(id)];
  if (!glyph) return `<g transform="translate(7 31) scale(.86)">${mark}</g>`;
  const color = id === "luckyCat" ? "#a23f32" : id === "catnip" ? "#235b4c" : "#343339";
  return brush(glyph, 46, 37, color) + `<g transform="translate(4 46) scale(.92)">${mark}</g>`;
}
