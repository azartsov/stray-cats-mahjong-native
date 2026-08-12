/**
 * generate_tile_icons.mjs
 *
 * Generates Mahjong-style launcher icons from the cat tile artwork language.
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

// ─── 猫 kanji on ivory Mahjong tile ───

function kanjiLayer(size, { artCenterX, artCenterY, artH }) {
  const fontSize = Math.round(artH * 0.76);
  // sips SVG renderer does not honour dominant-baseline="central".
  // Hiragino Mincho: CJK glyph top ≈ baseline − 0.88em, bottom ≈ baseline + 0.12em.
  // Visual center ≈ baseline − 0.38em  →  baseline = artCenterY + 0.38 * fontSize
  const cy = Math.round(artCenterY + fontSize * 0.38);
  return `<text x="${artCenterX}" y="${cy}" text-anchor="middle" font-family="Hiragino Mincho ProN, Yu Mincho, Noto Serif CJK JP, serif" font-size="${fontSize}" fill="#1f1712">猫</text>`;
}

// ─── Build full tile SVG with 猫 kanji ───

function buildTileSvg(size, { transparentBackground = false } = {}) {
  const margin = Math.round(size * 0.04);
  const tileX = margin;
  const tileY = margin;
  const tileW = size - margin * 2;
  const tileH = size - margin * 2;
  const tileRadius = Math.round(tileW * 0.13);
  const frameInset = Math.round(tileW * 0.05);
  const artX = tileX + frameInset;
  const artY = tileY + frameInset;
  const artW = tileW - frameInset * 2;
  const artH = tileH - frameInset * 2 - Math.round(tileH * 0.03);
  const bgLayer = transparentBackground
    ? ""
    : `<rect width="${size}" height="${size}" fill="url(#bg)"/>`;

  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fde7b4"/>
      <stop offset="100%" stop-color="#d4873a"/>
    </linearGradient>
    <linearGradient id="tileFace" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff8ee"/>
      <stop offset="100%" stop-color="#ead9b9"/>
    </linearGradient>
  </defs>
  ${bgLayer}
  <rect x="${tileX + 10}" y="${tileY + 18}" width="${tileW}" height="${tileH}" rx="${tileRadius}" fill="#5e3d23" opacity="0.22"/>
  <rect x="${tileX}" y="${tileY}" width="${tileW}" height="${tileH}" rx="${tileRadius}" fill="url(#tileFace)" stroke="#7c5337" stroke-width="14"/>
  <rect x="${tileX + 20}" y="${tileY + 20}" width="${tileW - 40}" height="${tileH - 40}" rx="${tileRadius - 12}" fill="none" stroke="#fffcf5" stroke-opacity="0.52" stroke-width="5"/>
  <rect x="${artX}" y="${artY}" width="${artW}" height="${artH}" rx="${Math.round(tileRadius * 0.48)}" fill="#fffaf2" stroke="#e6dcc8" stroke-width="3"/>
  ${kanjiLayer(size, { artCenterX: artX + artW / 2, artCenterY: artY + artH / 2, artH })}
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
  { path: "assets/icon.png", size: 1024, svg: buildTileSvg(1024) },
  { path: "assets/adaptive-icon.png", size: 1024, svg: buildTileSvg(1024, { transparentBackground: true }) },
  { path: "assets/splash-icon.png", size: 512, svg: buildTileSvg(512) },
  { path: "assets/favicon.png", size: 196, svg: buildTileSvg(196) },
];

for (const { path, size, svg } of icons) {
  renderSvgToPng(svg, path, size);
}

console.log("done");
