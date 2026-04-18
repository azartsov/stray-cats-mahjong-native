import { getCatSpriteXml } from "./cat-sprites";
import type { CatBreedId } from "../game/types";

export function toGrayHex(color: string): string {
  if (!color.startsWith("#")) {
    return color;
  }

  const hex = color.slice(1);
  if (hex.length !== 3 && hex.length !== 6) {
    return color;
  }

  const expanded = hex.length === 3 ? hex.split("").map((chunk) => `${chunk}${chunk}`).join("") : hex;
  const red = Number.parseInt(expanded.slice(0, 2), 16);
  const green = Number.parseInt(expanded.slice(2, 4), 16);
  const blue = Number.parseInt(expanded.slice(4, 6), 16);
  const gray = Math.round(red * 0.299 + green * 0.587 + blue * 0.114);
  const grayHex = gray.toString(16).padStart(2, "0");

  return `#${grayHex}${grayHex}${grayHex}`;
}

export function getMonochromeCatSpriteXml(breed: CatBreedId): string {
  return getCatSpriteXml(breed).replace(/(fill|stroke)="(#[0-9a-fA-F]{3,6}|none)"/g, (match, attr: string, value: string) => {
    if (value === "none") {
      return match;
    }

    return `${attr}="${toGrayHex(value)}"`;
  });
}