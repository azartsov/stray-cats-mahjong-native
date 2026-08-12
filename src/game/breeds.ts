import type { CatBreedId } from "./types";

export type CatBreedVisual = {
  id: CatBreedId;
  name: string;
  baseFur: string;
  earInner: string;
  muzzle: string;
  eye: string;
  nose: string;
  accent: string;
  stripe?: string;
  mask?: string;
  patchA?: string;
  patchB?: string;
  backdrop: [string, string];
};

export const CAT_BREEDS: CatBreedVisual[] = [
  {
    id: "supercat",
    name: "Суперкот",
    baseFur: "#fff1a8",
    earInner: "#ffc9d8",
    muzzle: "#fff8df",
    eye: "#46336a",
    nose: "#d47b8c",
    accent: "#f1a400",
    mask: "#ffe066",
    patchA: "#ffffff",
    patchB: "#ffd43b",
    backdrop: ["#fff7bf", "#ffb703"],
  },
  {
    id: "kaoMani",
    name: "Као-мани",
    baseFur: "#fffdf8",
    earInner: "#f4c9cf",
    muzzle: "#f7f3ee",
    eye: "#58a7d8",
    nose: "#e6a0a7",
    accent: "#b9c6d0",
    stripe: "#dbe3ea",
    patchA: "#ffffff",
    backdrop: ["#fdfefe", "#d9e5ee"],
  },
  {
    id: "persian",
    name: "Персидская кошка",
    baseFur: "#f2ddd0",
    earInner: "#efbfc0",
    muzzle: "#fff3ea",
    eye: "#729766",
    nose: "#b47a75",
    accent: "#a77b68",
    mask: "#d6b29f",
    stripe: "#e7cab8",
    backdrop: ["#f8ebe1", "#d2a690"],
  },
  {
    id: "maineCoon",
    name: "Мэйн-кун",
    baseFur: "#84654c",
    earInner: "#d6b39e",
    muzzle: "#f0e0d1",
    eye: "#9aae64",
    nose: "#8f6558",
    accent: "#624633",
    stripe: "#52392a",
    patchA: "#b18a6d",
    backdrop: ["#ebdccd", "#8f6b4f"],
  },
  {
    id: "norwegianForest",
    name: "Норвежский лесной",
    baseFur: "#8f6b4f",
    earInner: "#d8b29b",
    muzzle: "#f1dfcf",
    eye: "#7f9c56",
    nose: "#8a5d54",
    accent: "#6b4a34",
    stripe: "#5b3e2b",
    backdrop: ["#e5d4c3", "#8a664c"],
  },
  {
    id: "burmese",
    name: "Бурма",
    baseFur: "#7a5848",
    earInner: "#c8928d",
    muzzle: "#ead6c9",
    eye: "#d0b051",
    nose: "#8d5d5f",
    accent: "#5f4137",
    mask: "#604339",
    backdrop: ["#ead5c7", "#9a715d"],
  },
  {
    id: "thai",
    name: "Тайская",
    baseFur: "#f4dbc0",
    earInner: "#f6b9b0",
    muzzle: "#f6ecdf",
    eye: "#204d5d",
    nose: "#8e554f",
    accent: "#5c433e",
    mask: "#6a4a45",
    backdrop: ["#f8e6cf", "#d0a98f"],
  },
  {
    id: "calico",
    name: "Калико",
    baseFur: "#fff8f2",
    earInner: "#f5b7ac",
    muzzle: "#fffdfa",
    eye: "#2f5a43",
    nose: "#b36e70",
    accent: "#1d1d22",
    patchA: "#cd5f1f",
    patchB: "#111214",
    backdrop: ["#fff3ec", "#d86f48"],
  },
  {
    id: "tuxedo",
    name: "Тукседо",
    baseFur: "#242427",
    earInner: "#e7a5aa",
    muzzle: "#f5f5f5",
    eye: "#f2d67d",
    nose: "#ce909b",
    accent: "#f3f3f3",
    patchA: "#ffffff",
    backdrop: ["#636a88", "#373f5e"],
  },
  {
    id: "ginger",
    name: "Рыжий табби",
    baseFur: "#ef9c42",
    earInner: "#f0b395",
    muzzle: "#ffe3c7",
    eye: "#6d4f1b",
    nose: "#bb6d51",
    accent: "#b66723",
    stripe: "#d77a25",
    backdrop: ["#ffd080", "#ea8d39"],
  },
  {
    id: "russianBlue",
    name: "Русская голубая",
    baseFur: "#93a9bc",
    earInner: "#ddb0ba",
    muzzle: "#ecf1f5",
    eye: "#4b7e50",
    nose: "#7e7175",
    accent: "#6e8293",
    stripe: "#7b92a6",
    backdrop: ["#d8e0ea", "#8aa0b3"],
  },
];

export const BREED_IDS = CAT_BREEDS.map((breed) => breed.id);
export const SUPERCAT_ID: CatBreedId = "supercat";
export const STANDARD_BREED_IDS = BREED_IDS.filter((breedId) => breedId !== SUPERCAT_ID);

export function getBreedVisual(breedId: CatBreedId): CatBreedVisual {
  const visual = CAT_BREEDS.find((breed) => breed.id === breedId);

  if (!visual) {
    throw new Error(`Unknown breed: ${breedId}`);
  }

  return visual;
}