/**
 * generate_telegram_stickers.mjs
 *
 * Exports a Telegram-ready static sticker pack from the game's cat tiles.
 * Output files are transparent PNGs sized to 512x512, which Telegram accepts
 * for static sticker packs.
 *
 * Run from the project root:
 *   node scripts/generate_telegram_stickers.mjs
 *
 * Requires: macOS sips (built-in)
 */

import { execFileSync } from "child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { createRequire } from "module";
import { tmpdir } from "os";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";

import ts from "typescript";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, "..");
const outputDir = join(projectRoot, "assets", "telegram-stickers");
const require = createRequire(import.meta.url);

const PACK_TITLE = "Cat Lines Cats";
const PACK_SHORT_NAME = "cat_lines_cats_by_azartsov";

const EMOJI_BY_BREED = {
  supercat: "😻",
  kaoMani: "🤍",
  thai: "😺",
  calico: "🐱",
  tuxedo: "🐈‍⬛",
  ginger: "🐈",
  russianBlue: "😼",
};

function transpileSource(tempRoot, sourceRelativePath) {
  const sourcePath = join(projectRoot, sourceRelativePath);
  const outputPath = join(tempRoot, sourceRelativePath).replace(/\.ts$/, ".js");
  const sourceCode = readFileSync(sourcePath, "utf8");
  const transpiled = ts.transpileModule(sourceCode, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      moduleResolution: ts.ModuleResolutionKind.Node10,
      esModuleInterop: true,
      isolatedModules: true,
    },
    fileName: sourcePath,
  });

  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, transpiled.outputText, "utf8");
}

/**
 * Returns a copy of spriteInner with all fill/stroke colors replaced by white.
 * Preserves "none" and "transparent" so invisible elements stay invisible.
 */
function makeWhiteSprite(inner) {
  return inner.replace(/(fill|stroke)="(#[0-9a-fA-F]{3,8}|rgb[^"]*|[a-zA-Z]+)"/g, (match, attr, value) => {
    if (value === "none" || value === "transparent") return match;
    return `${attr}="#ffffff"`;
  });
}

function createStickerSvg({ spriteXml, backdrop }) {
  const canvasSize = 512;
  const tileSize = 380;
  const tileX = Math.round((canvasSize - tileSize) / 2);
  const tileY = 74;
  // normal cat size and position
  const catSize = 400;
  const catX = Math.round((canvasSize - catSize) / 2);
  const catY = 44;
  // white outline: cat is drawn 8px larger (4px each side) in white underneath
  const outlinePad = 5;
  const outlineSize = catSize + outlinePad * 2;
  const outlineX = catX - outlinePad;
  const outlineY = catY - outlinePad;

  const spriteInner = spriteXml
    .replace(/^\s*<svg[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "")
    .trim();
  const whiteInner = makeWhiteSprite(spriteInner);

  const spriteScale = catSize / 164;
  const outlineScale = outlineSize / 164;
  const spriteTransform = `translate(${catX} ${catY}) scale(${spriteScale})`;
  const outlineTransform = `translate(${outlineX} ${outlineY}) scale(${outlineScale})`;

  return `<svg width="${canvasSize}" height="${canvasSize}" viewBox="0 0 ${canvasSize} ${canvasSize}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="tileBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${backdrop[0]}"/>
        <stop offset="100%" stop-color="${backdrop[1]}"/>
      </linearGradient>
      <filter id="tileShadow" x="-5%" y="-5%" width="110%" height="120%">
        <feDropShadow dx="0" dy="12" stdDeviation="12" flood-color="#2d190f" flood-opacity="0.14"/>
      </filter>
      <filter id="catShadow" x="-20%" y="-10%" width="140%" height="150%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="9" result="blur"/>
        <feOffset dx="0" dy="16" result="offsetBlur"/>
        <feFlood flood-color="#20100a" flood-opacity="0.32" result="shadowColor"/>
        <feComposite in="shadowColor" in2="offsetBlur" operator="in" result="shadow"/>
        <feMerge>
          <feMergeNode in="shadow"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    <g filter="url(#tileShadow)">
      <rect x="${tileX}" y="${tileY}" width="${tileSize}" height="${tileSize}" rx="90" fill="url(#tileBg)"/>
      <rect x="${tileX + 8}" y="${tileY + 8}" width="${tileSize - 16}" height="${tileSize - 16}" rx="82" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="3"/>
    </g>
    <g transform="${outlineTransform}">
      ${whiteInner}
    </g>
    <g transform="${spriteTransform}" filter="url(#catShadow)">
      ${spriteInner}
    </g>
  </svg>`;
}

function renderSvgToPng(svgString, outputPath, outputSize) {
  const tempSvgPath = join(tmpdir(), `catlines_sticker_${Date.now()}_${Math.random().toString(16).slice(2)}.svg`);

  writeFileSync(tempSvgPath, svgString, "utf8");
  try {
    execFileSync("sips", ["-s", "format", "png", tempSvgPath, "--out", outputPath, "--resampleHeightWidth", String(outputSize), String(outputSize)], {
      stdio: "pipe",
    });
  } finally {
    rmSync(tempSvgPath, { force: true });
  }
}

async function main() {
  const tempRoot = mkdtempSync(join(tmpdir(), "catlines-sticker-src-"));

  try {
    transpileSource(tempRoot, "src/game/types.ts");
    transpileSource(tempRoot, "src/game/breeds.ts");
    transpileSource(tempRoot, "src/assets/cat-sprites.ts");

    const breedsModule = require(join(tempRoot, "src", "game", "breeds.js"));
    const spritesModule = require(join(tempRoot, "src", "assets", "cat-sprites.js"));
    const stickerBreeds = breedsModule.CAT_BREEDS;
    const getCatSpriteXml = spritesModule.getCatSpriteXml;

    mkdirSync(outputDir, { recursive: true });

    const packManifest = {
      title: PACK_TITLE,
      shortName: PACK_SHORT_NAME,
      format: "static",
      importHint: "Создай новый static sticker pack в @Stickers и загружай PNG в порядке из uploadOrder.",
      uploadOrder: [],
      files: [],
    };

    for (const breed of stickerBreeds) {
      const order = packManifest.files.length + 1;
      const fileBase = `${String(order).padStart(2, "0")}-${breed.id}`;
      const outputPath = join(outputDir, `${fileBase}.png`);
      const svg = createStickerSvg({
        spriteXml: getCatSpriteXml(breed.id),
        backdrop: breed.backdrop,
      });

      renderSvgToPng(svg, outputPath, 512);
      const stickerEntry = {
        order,
        file: `${fileBase}.png`,
        breedId: breed.id,
        name: breed.name,
        emoji: EMOJI_BY_BREED[breed.id] ?? "🐱",
      };

      packManifest.uploadOrder.push({
        order,
        file: stickerEntry.file,
        emoji: stickerEntry.emoji,
      });
      packManifest.files.push(stickerEntry);
      console.log(`wrote ${outputPath}`);
    }

    writeFileSync(join(outputDir, "pack.json"), `${JSON.stringify(packManifest, null, 2)}\n`, "utf8");
    console.log(`wrote ${join(outputDir, "pack.json")}`);
  } finally {
    rmSync(tempRoot, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});