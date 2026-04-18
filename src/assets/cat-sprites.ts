import { getBreedVisual } from "../game/breeds";
import type { CatBreedId } from "../game/types";

function buildSpecialMarks(breed: CatBreedId): string {
  switch (breed) {
    case "supercat":
      return `
        <path d="M82 28 89 43l17 2-12 11 3 16-15-8-15 8 3-16-12-11 17-2 7-15Z" fill="#fff4b2" stroke="#f1a400" stroke-width="4" stroke-linejoin="round"/>
        <path d="M56 108c12-9 40-9 52 0" fill="none" stroke="#f1a400" stroke-width="5" stroke-linecap="round" opacity="0.9"/>
        <circle cx="53" cy="44" r="5" fill="#fff4b2"/>
        <circle cx="111" cy="40" r="4" fill="#fff4b2"/>
        <circle cx="123" cy="69" r="5" fill="#fff4b2"/>
      `;
    case "kaoMani":
      return `
        <path d="M59 46c12-10 34-10 46 0" fill="none" stroke="#e7edf2" stroke-width="5" stroke-linecap="round" opacity="0.95"/>
        <path d="M55 108c15-5 39-5 54 0" fill="none" stroke="#dfe8ee" stroke-width="4" stroke-linecap="round" opacity="0.85"/>
      `;
    case "thai":
      return `
        <path d="M64 58c9-11 27-11 36 0v20c-6 8-13 12-18 12s-12-4-18-12V58Z" fill="#6a4a45" opacity="0.98"/>
        <path d="M123 111c12 4 20 17 16 31-6 1-10-1-13-5 1-8-1-16-6-26l3 0Z" fill="#6a4a45"/>
      `;
    case "calico":
      return `
        <path d="M53 52c8-10 17-10 26-4-6 7-9 16-8 27-14-2-23-9-18-23Z" fill="#d86f2a"/>
        <path d="M96 48c13-6 24 0 28 10-2 12-13 17-28 17 1-11 1-18 0-27Z" fill="#232323"/>
        <ellipse cx="74" cy="102" rx="16" ry="11" fill="#d86f2a" opacity="0.95"/>
        <ellipse cx="101" cy="113" rx="14" ry="9" fill="#232323" opacity="0.95"/>
      `;
    case "tuxedo":
      return `
        <path d="M70 54c7-7 19-8 24 0v32H70V54Z" fill="#ffffff" opacity="0.97"/>
        <path d="M62 84c8 12 16 18 20 18s12-6 20-18v28c-4 8-11 12-20 12s-16-4-20-12V84Z" fill="#ffffff"/>
        <path d="M72 54l10 11 10-11" fill="none" stroke="#d4d8e2" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      `;
    case "ginger":
      return `
        <path d="M66 45h6v28h-6z" fill="#d77a25" opacity="0.95"/>
        <path d="M79 42h6v31h-6z" fill="#d77a25" opacity="0.95"/>
        <path d="M92 45h6v28h-6z" fill="#d77a25" opacity="0.95"/>
        <path d="M56 92c8 4 13 10 15 18" fill="none" stroke="#d77a25" stroke-width="5" stroke-linecap="round"/>
        <path d="M108 92c-8 4-13 10-15 18" fill="none" stroke="#d77a25" stroke-width="5" stroke-linecap="round"/>
      `;
    case "russianBlue":
      return `
        <path d="M65 46h5v25h-5z" fill="#7b92a6" opacity="0.82"/>
        <path d="M79 42h6v30h-6z" fill="#7b92a6" opacity="0.9"/>
        <path d="M94 46h5v25h-5z" fill="#7b92a6" opacity="0.82"/>
        <path d="M56 103c13-4 39-4 52 0" fill="none" stroke="#cfd9e3" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
      `;
  }
}

export function getCatSpriteXml(breed: CatBreedId): string {
  const visual = getBreedVisual(breed);
  const leftEye = breed === "kaoMani" ? "#74c7f7" : visual.eye;
  const rightEye = breed === "kaoMani" ? "#d5be56" : visual.eye;
  const outlineStroke = breed === "kaoMani" ? "#b7c4cf" : breed === "thai" ? "#6a4a45" : "transparent";
  const outlineWidth = breed === "kaoMani" ? 3 : breed === "thai" ? 3 : 0;
  const earFill = breed === "thai" ? "#6a4a45" : visual.baseFur;

  return `
    <svg width="164" height="164" viewBox="0 0 164 164" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="82" cy="137" rx="40" ry="12" fill="${visual.accent}" opacity="0.14"/>
      <path d="M118 111c17 5 28 21 24 37-8 2-16-1-22-8 3-10-1-20-8-30" fill="${visual.baseFur}" stroke="${outlineStroke}" stroke-width="${outlineWidth}" stroke-linejoin="round"/>
      <path d="M122 113c13 5 21 15 20 29" fill="none" stroke="${visual.accent}" stroke-width="5" stroke-linecap="round" opacity="0.45"/>
      <ellipse cx="82" cy="103" rx="36" ry="32" fill="${visual.baseFur}" stroke="${outlineStroke}" stroke-width="${outlineWidth}"/>
      <ellipse cx="82" cy="103" rx="26" ry="21" fill="${visual.muzzle}" opacity="0.24"/>
      <ellipse cx="62" cy="122" rx="10" ry="16" fill="${visual.baseFur}" stroke="${outlineStroke}" stroke-width="${outlineWidth}"/>
      <ellipse cx="102" cy="122" rx="10" ry="16" fill="${visual.baseFur}" stroke="${outlineStroke}" stroke-width="${outlineWidth}"/>
      <ellipse cx="66" cy="132" rx="12" ry="7" fill="${visual.muzzle}" opacity="0.9"/>
      <ellipse cx="98" cy="132" rx="12" ry="7" fill="${visual.muzzle}" opacity="0.9"/>
      <path d="M52 54 66 22l18 20" fill="${earFill}" stroke="${outlineStroke}" stroke-width="${outlineWidth}" stroke-linejoin="round"/>
      <path d="M112 54 98 22 80 42" fill="${earFill}" stroke="${outlineStroke}" stroke-width="${outlineWidth}" stroke-linejoin="round"/>
      <path d="M56 49 65 29l9 13" fill="${visual.earInner}" opacity="0.95"/>
      <path d="M108 49 99 29l-9 13" fill="${visual.earInner}" opacity="0.95"/>
      <circle cx="82" cy="62" r="34" fill="${visual.baseFur}" stroke="${outlineStroke}" stroke-width="${outlineWidth}"/>
      ${buildSpecialMarks(breed)}
      <ellipse cx="67" cy="62" rx="8" ry="11" fill="#ffffff" opacity="0.7"/>
      <ellipse cx="97" cy="62" rx="8" ry="11" fill="#ffffff" opacity="0.7"/>
      <ellipse cx="67" cy="64" rx="5" ry="7" fill="${leftEye}"/>
      <ellipse cx="97" cy="64" rx="5" ry="7" fill="${rightEye}"/>
      <circle cx="68" cy="61" r="1.8" fill="#ffffff"/>
      <circle cx="98" cy="61" r="1.8" fill="#ffffff"/>
      ${breed === "supercat" ? '<circle cx="82" cy="57" r="5" fill="#fff4b2" opacity="0.85"/>' : ""}
      <ellipse cx="82" cy="83" rx="18" ry="13" fill="${visual.muzzle}"/>
      <path d="M76 79c3-3 9-3 12 0-1 4-4 6-6 6s-5-2-6-6Z" fill="${visual.nose}"/>
      <path d="M82 84v8" stroke="${visual.accent}" stroke-width="3" stroke-linecap="round"/>
      <path d="M82 92c-5 4-10 5-14 4" stroke="${visual.accent}" stroke-width="3" stroke-linecap="round"/>
      <path d="M82 92c5 4 10 5 14 4" stroke="${visual.accent}" stroke-width="3" stroke-linecap="round"/>
      <path d="M63 83c-8-2-14-2-20 0" stroke="${visual.accent}" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
      <path d="M63 88c-8 0-14 1-20 4" stroke="${visual.accent}" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
      <path d="M101 83c8-2 14-2 20 0" stroke="${visual.accent}" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
      <path d="M101 88c8 0 14 1 20 4" stroke="${visual.accent}" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
    </svg>
  `;
}