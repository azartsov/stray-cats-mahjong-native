/**
 * generate_tile_icons.mjs
 *
 * Generates icon.png, adaptive-icon.png, splash-icon.png and favicon.png
 * from the exact SVG used for the Thai cat game tile.
 *
 * Run from the project root:
 *   node scripts/generate_tile_icons.mjs
 *
 * Requires: macOS sips (built-in)
 */

import { execSync } from "child_process";
import { writeFileSync, unlinkSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";

// ─── Thai cat sprite (mirrors current getCatSpriteXml("thai")) ───

const CAT_SVG_INNER = `
  <ellipse cx="82" cy="137" rx="40" ry="12" fill="#5c433e" opacity="0.14"/>
  <path d="M118 111c17 5 28 21 24 37-8 2-16-1-22-8 3-10-1-20-8-30" fill="#f4dbc0" stroke="#6a4a45" stroke-width="3" stroke-linejoin="round"/>
  <path d="M122 113c13 5 21 15 20 29" fill="none" stroke="#5c433e" stroke-width="5" stroke-linecap="round" opacity="0.45"/>
  <ellipse cx="82" cy="103" rx="36" ry="32" fill="#f4dbc0" stroke="#6a4a45" stroke-width="3"/>
  <ellipse cx="82" cy="103" rx="26" ry="21" fill="#f6ecdf" opacity="0.24"/>
  <ellipse cx="62" cy="122" rx="10" ry="16" fill="#f4dbc0" stroke="#6a4a45" stroke-width="3"/>
  <ellipse cx="102" cy="122" rx="10" ry="16" fill="#f4dbc0" stroke="#6a4a45" stroke-width="3"/>
  <ellipse cx="66" cy="132" rx="12" ry="7" fill="#f6ecdf" opacity="0.9"/>
  <ellipse cx="98" cy="132" rx="12" ry="7" fill="#f6ecdf" opacity="0.9"/>
  <path d="M52 54 66 22l18 20" fill="#6a4a45" stroke="#6a4a45" stroke-width="3" stroke-linejoin="round"/>
  <path d="M112 54 98 22 80 42" fill="#6a4a45" stroke="#6a4a45" stroke-width="3" stroke-linejoin="round"/>
  <path d="M56 49 65 29l9 13" fill="#f6b9b0" opacity="0.95"/>
  <path d="M108 49 99 29l-9 13" fill="#f6b9b0" opacity="0.95"/>
  <circle cx="82" cy="62" r="34" fill="#f4dbc0" stroke="#6a4a45" stroke-width="3"/>
  <path d="M64 58c9-11 27-11 36 0v20c-6 8-13 12-18 12s-12-4-18-12V58Z" fill="#6a4a45" opacity="0.98"/>
  <path d="M123 111c12 4 20 17 16 31-6 1-10-1-13-5 1-8-1-16-6-26l3 0Z" fill="#6a4a45"/>
  <ellipse cx="67" cy="62" rx="8" ry="11" fill="#ffffff" opacity="0.7"/>
  <ellipse cx="97" cy="62" rx="8" ry="11" fill="#ffffff" opacity="0.7"/>
  <ellipse cx="67" cy="64" rx="5" ry="7" fill="#204d5d"/>
  <ellipse cx="97" cy="64" rx="5" ry="7" fill="#204d5d"/>
  <circle cx="68" cy="61" r="1.8" fill="#ffffff"/>
  <circle cx="98" cy="61" r="1.8" fill="#ffffff"/>
  <ellipse cx="82" cy="83" rx="18" ry="13" fill="#f6ecdf"/>
  <path d="M76 79c3-3 9-3 12 0-1 4-4 6-6 6s-5-2-6-6Z" fill="#8e554f"/>
  <path d="M82 84v8" stroke="#5c433e" stroke-width="3" stroke-linecap="round"/>
  <path d="M82 92c-5 4-10 5-14 4" stroke="#5c433e" stroke-width="3" stroke-linecap="round"/>
  <path d="M82 92c5 4 10 5 14 4" stroke="#5c433e" stroke-width="3" stroke-linecap="round"/>
  <path d="M63 83c-8-2-14-2-20 0" stroke="#5c433e" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
  <path d="M63 88c-8 0-14 1-20 4" stroke="#5c433e" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
  <path d="M101 83c8-2 14-2 20 0" stroke="#5c433e" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
  <path d="M101 88c8 0 14 1 20 4" stroke="#5c433e" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
`;

// ─── Build full tile SVG (backdrop gradient + cat centered at 88%) ───

function buildTileSvg(size) {
  const catSize = Math.round(size * 0.88);
  const offset = Math.round((size - catSize) / 2);
  const scale = catSize / 164; // original viewBox is 164×164

  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f8e6cf"/>
      <stop offset="100%" stop-color="#d0a98f"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="url(#bg)"/>
  <g transform="translate(${offset},${offset}) scale(${scale})">
    ${CAT_SVG_INNER}
  </g>
</svg>`;
}

// ─── Render SVG → PNG via sips ───

function renderSvgToPng(svgString, outputPath, outputSize) {
  const tmpSvg = join(tmpdir(), `_catlines_icon_${Date.now()}.svg`);
  try {
    writeFileSync(tmpSvg, svgString, "utf8");
    execSync(
      `sips -s format png "${tmpSvg}" --out "${outputPath}" --resampleHeightWidth ${outputSize} ${outputSize}`,
      { stdio: "pipe" }
    );
    console.log(`wrote ${outputPath} (${outputSize}px)`);
  } finally {
    try { unlinkSync(tmpSvg); } catch {}
  }
}

// ─── Generate all icons ───

const icons = [
  { path: "assets/icon.png",          size: 1024 },
  { path: "assets/adaptive-icon.png", size: 1024 },
  { path: "assets/splash-icon.png",   size: 512  },
  { path: "assets/favicon.png",       size: 196  },
];

for (const { path, size } of icons) {
  renderSvgToPng(buildTileSvg(1024), path, size);
}

console.log("done");
