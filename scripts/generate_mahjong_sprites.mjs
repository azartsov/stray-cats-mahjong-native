import { execFileSync } from "node:child_process";
import { readFileSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { compileFunction } from "node:vm";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { gardenImprints } from "./garden_imprints.mjs";
import { catImprint } from "./cat_imprints.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const assetDir = join(root, "assets/mahjong");
const garden = process.argv.includes("--garden");
const outputDir = join(assetDir, garden ? "garden" : "tiles");

function importSource(relativePath, overrides = {}) {
  const filename = join(root, relativePath);
  const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const module = { exports: {} };
  const require = createRequire(filename);
  compileFunction(compiled.outputText, ["require", "module", "exports"], { filename })(
    (name) => Object.hasOwn(overrides, name) ? overrides[name] : require(name), module, module.exports,
  );
  return module.exports;
}

const svgComponents = Object.fromEntries(
  ["Svg", "G", "Circle", "Ellipse", "Path", "Rect"].map((name) => [name, name.toLowerCase()]),
);
const { TileImprint } = importSource("src/mahjong/tileArt.tsx", { "react-native-svg": svgComponents });
const { TILE_VIEW, TILE_LOCAL_DEPTH } = importSource("src/mahjong/boardProjection.ts");
const { getAllFaceIds } = importSource("src/mahjong/game.ts", { "./layouts": importSource("src/mahjong/layouts.ts") });
const texture = readFileSync(join(assetDir, "ivory-resin.jpg")).toString("base64");

const W = 100;
const H = W * TILE_VIEW.faceHeight;
const R = W * TILE_VIEW.faceRadius;
const dx = W * TILE_LOCAL_DEPTH.x;
const dy = W * TILE_LOCAL_DEPTH.y;
const width = W * TILE_VIEW.width;
const height = W * TILE_VIEW.height;
const pixelWidth = 264;
const projection = `matrix(1 ${-TILE_VIEW.shearY} ${-TILE_VIEW.shearX} 1 ${H * TILE_VIEW.shearX} ${W * TILE_VIEW.shearY})`;

function wall(side, from, to) {
  const x = dx * from;
  const y = dy * from;
  const farX = dx * to;
  const farY = dy * to;

  if (side === "front") {
    return `M ${x} ${H - R + y} Q ${x} ${H + y} ${R + x} ${H + y}
      H ${W - R + x} L ${W - R + farX} ${H + farY} H ${R + farX}
      Q ${farX} ${H + farY} ${farX} ${H - R + farY} Z`;
  }

  return `M ${W - R + x} ${y} Q ${W + x} ${y} ${W + x} ${R + y}
    V ${H - R + y} Q ${W + x} ${H + y} ${W - R + x} ${H + y}
    L ${W - R + farX} ${H + farY} Q ${W + farX} ${H + farY} ${W + farX} ${H - R + farY}
    V ${R + farY} Q ${W + farX} ${farY} ${W - R + farX} ${farY} Z`;
}

function shell(imprint) {
  return `
    <defs>
      <clipPath id="face"><rect width="${W}" height="${H}" rx="${R}"/></clipPath>
      <linearGradient id="top" x1="13%" y1="0%" x2="95%" y2="100%">
        <stop offset="0%" stop-color="#fff9e8" stop-opacity=".7"/>
        <stop offset="52%" stop-color="#f5e8ca" stop-opacity=".14"/>
        <stop offset="100%" stop-color="#b59763" stop-opacity=".43"/>
      </linearGradient>
      <linearGradient id="jade" x1="0%" y1="0%" x2="88%" y2="100%">
        <stop offset="0%" stop-color="#39745b"/>
        <stop offset="100%" stop-color="#163c33"/>
      </linearGradient>
    </defs>
    <rect x="${dx}" y="${dy}" width="${W}" height="${H}" rx="${R}" fill="#183d32"/>
    <path d="${wall("front", .37, 1)}" fill="url(#jade)"/>
    <path d="${wall("right", .37, 1)}" fill="#225342"/>
    <path d="${wall("front", 0, .39)}" fill="#bba27b"/>
    <path d="${wall("right", 0, .39)}" fill="#ac926d"/>
    <rect width="${W}" height="${H}" rx="${R}" fill="#efdfbc"/>
    <image width="${W}" height="${H}" xlink:href="data:image/jpeg;base64,${texture}" preserveAspectRatio="none" clip-path="url(#face)"/>
    <rect x="1.2" y="1.2" width="${W - 2.4}" height="${H - 2.4}" rx="${R - 1}" fill="url(#top)" stroke="#c2a982" stroke-width="1.5"/>
    <path d="M 4 ${H - 11} V 12 Q 4 4 12 4 H 89" fill="none" stroke="#fff9e9" stroke-opacity=".85" stroke-width="2.2" stroke-linecap="round"/>
    ${imprint}`;
}

const overlays = {
  locked: `<rect width="${W}" height="${H}" rx="${R}" fill="#25382e" opacity=".16"/>`,
  selected: `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="${R - 1}" fill="none" stroke="#258557" stroke-width="4"/>`,
  hint: `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="${R - 1}" fill="none" stroke="#1c769c" stroke-width="4"/>`,
};

function makeSvg(content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
    width="${pixelWidth}" height="${Math.round(pixelWidth * height / width)}" viewBox="0 0 ${width} ${height}">
    <g transform="${projection}">${content}</g>
  </svg>`;
}

const temporary = mkdtempSync(join(tmpdir(), "mahjong-sprites-"));
try {
  const faces = garden ? gardenImprints() : Object.fromEntries(getAllFaceIds().map(faceId => [
    faceId, catImprint(faceId, id => renderToStaticMarkup(createElement(TileImprint, { faceId: id }))),
  ]));
  const sources = Object.fromEntries(Object.entries(faces).map(([name, art]) => [name, makeSvg(shell(art))]));
  if (!garden) {
    sources.blank = makeSvg(shell(""));
    for (const [name, overlay] of Object.entries(overlays)) sources[name] = makeSvg(overlay);
  }
  const atlas = garden ? readFileSync(join(assetDir, "garden-art.png")).toString("base64") : "";
  const page = join(temporary, "render.html");
  writeFileSync(page, `<!DOCTYPE html><meta charset="utf-8"><pre id="sprites"></pre><script>
    const atlas = "data:image/png;base64,${atlas}";
    Promise.all(Object.entries(${JSON.stringify(sources)}).map(async ([name, svg]) => {
      const image = new Image();
      image.src = URL.createObjectURL(new Blob([svg.replace("ATLAS_URL", atlas)], {type: "image/svg+xml"}));
      await image.decode();
      URL.revokeObjectURL(image.src);
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext("2d").drawImage(image, 0, 0);
      return [name, canvas.toDataURL("image/png").split(",")[1]];
    })).then((sprites) => {
      document.getElementById("sprites").textContent = JSON.stringify(Object.fromEntries(sprites));
    }).catch((error) => { document.getElementById("sprites").textContent = String(error); });
  </script>`);

  const chrome = process.env.MAHJONG_CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  const result = execFileSync(chrome, [
    "--headless", "--disable-gpu", "--disable-background-networking", "--no-first-run",
    "--user-data-dir=" + join(temporary, "chrome"),
    "--virtual-time-budget=5000", "--dump-dom", pathToFileURL(page).href,
  ], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024, timeout: 35000 });
  const sprites = JSON.parse(result.match(/<pre id="sprites">([^<]+)<\/pre>/)?.[1] ?? "{}");
  if (Object.keys(sprites).length !== Object.keys(sources).length) {
    throw new Error("Chrome did not render all mahjong sprites");
  }

  mkdirSync(outputDir, { recursive: true });
  for (const [name, png] of Object.entries(sprites)) {
    writeFileSync(join(outputDir, `${name}.png`), Buffer.from(png, "base64"));
  }
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
