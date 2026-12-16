import { memo } from "react";
import { Circle, Ellipse, G, Path, Rect, Svg } from "react-native-svg";

import type { CatMotifId, MahjongBreedId } from "./game";

const IVORY = "#f3e7cb";
const JADE = "#245b49";
const RED = "#9e352b";
const INK = "#25393c";
const BLUE = "#325773";
const OCHRE = "#a85c27";

const CAT_MARKS: Record<MahjongBreedId, { silhouette: string; ink: string; markings: string; detail?: string }> = {
  kaoMani: { silhouette: "M20 55 18 24q0-5 5-2l17 15q10-3 20 0l17-15q5-3 5 2l-2 31q7 31-30 32T20 55Z", ink: BLUE, markings: "M27 29 38 41l-12 8ZM73 29 62 41l12 8Z", detail: RED },
  persian: { silhouette: "M18 45 14 29q0-6 7-5l17 11q12-6 24 0l17-11q7-1 7 5l-4 16q17 8 9 23-5 19-41 19T9 68q-8-15 9-23Z", ink: OCHRE, markings: "M32 79q-7-10 3-13 9-2 15 3 6-5 15-3 10 3 3 13-9 5-18 4-9 1-18-4Z" },
  maineCoon: { silhouette: "M17 56 13 16l8 9 2-8 17 21q10-3 20 0l17-21 2 8 8-9-4 40 7 11-11 1 4 9-13-2-2 8-13-3-5 11-5-11-13 3-2-8-13 2 4-9-11-1Z", ink: "#684030", markings: "M23 33 35 44l-12 7ZM77 33 65 44l12 7ZM42 42h16l-8 12Z" },
  norwegianForest: { silhouette: "M17 53 24 17q1-3 4 0l15 19h14l15-19q3-3 4 0l7 36 7 12-10 2 1 10-13-1-18 14-18-14-13 1 1-10-10-2Z", ink: JADE, markings: "M25 67q12 4 25-2 13 6 25 2L50 84Z" },
  burmese: { silhouette: "M18 46 12 27q-2-6 4-6l22 16q12-4 24 0l22-16q6 0 4 6l-6 19q8 11 5 19-6 17-37 18-31-1-37-18-3-8 5-19Z", ink: "#63443c", markings: "M25 68q5-14 25-12 20-2 25 12-8 11-25 11T25 68Z", detail: OCHRE },
  thai: { silhouette: "M16 42 13 18q-1-4 4-2l23 20h20l23-20q5-2 4 2l-3 24q4 24-34 46-38-22-34-46Z", ink: BLUE, markings: "M20 24 36 39l-15 4ZM80 24 64 39l15 4ZM23 48q15-9 27 3 12-12 27-3-3 17-27 33-24-16-27-33Z", detail: INK },
  calico: { silhouette: "M19 54 15 24q0-5 5-3l19 15q11-4 22 0l19-15q5-2 5 3l-4 30q9 31-31 31T19 54Z", ink: RED, markings: "M21 27 40 41q-2 17-21 17ZM79 30l-14 11q1 14 17 22 3-9-3-33ZM47 85q-8-12-24-12 8 10 24 12Z", detail: OCHRE },
  tuxedo: { silhouette: "M18 56 16 26q0-5 5-3l19 14q10-3 20 0l19-14q5-2 5 3l-2 30q7 30-32 31T18 56Z", ink: INK, markings: "M50 46q-2 14-19 18-9 6-2 14 8 8 21 7 13 1 21-7 7-8-2-14-17-4-19-18Z" },
  ginger: { silhouette: "M17 57 17 25q0-5 5-3l18 15q10-3 20 0l18-15q5-2 5 3v32q7 28-33 29-40-1-33-29Z", ink: OCHRE, markings: "M37 39h26L50 52ZM19 56l14 7-14-1ZM19 66l14 5-10 2ZM81 56l-14 7 14-1ZM81 66l-14 5 10 2Z" },
  russianBlue: { silhouette: "M18 51 18 22q0-5 5-3l18 17h18l18-17q5-2 5 3v29q7 22-32 36-39-14-32-36Z", ink: BLUE, markings: "M25 29 38 42l-13 3ZM75 29 62 42l13 3Z", detail: JADE },
};

function CatMark({ breed }: { breed: MahjongBreedId }) {
  const { silhouette, ink, markings, detail } = CAT_MARKS[breed];
  const outlined = breed === "kaoMani" || breed === "calico";
  const reverseMask = breed === "tuxedo" || breed === "burmese" || breed === "thai";

  return (
    <>
      <Path d={silhouette} fill={outlined ? IVORY : ink} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
      <Path d={markings} fill={outlined ? detail : IVORY} opacity={breed === "calico" ? 0.92 : 0.88} />
      <Path d="M29 57q6-5 12 0m18 0q6-5 12 0" fill="none" stroke={outlined || breed === "thai" ? ink : IVORY} strokeWidth={4.5} strokeLinecap="round" />
      <Path d="M45 65h10l-5 6Z" fill={outlined || reverseMask ? ink : IVORY} />
    </>
  );
}

export function TileImprint({ faceId }: { faceId: CatMotifId }) {
  switch (faceId) {
    case "yarnBall":
      return (
        <G stroke={RED} strokeWidth={5} strokeLinecap="round">
          <Circle cx={50} cy={48} r={29} fill={RED} />
          <Path d="M27 34q33-3 46 32M23 46q26-4 39 28M40 23q22 4 35 24" fill="none" stroke={IVORY} />
          <Path d="M47 76c-8 13-22 8-28 15" fill="none" />
        </G>
      );
    case "fishBone":
      return (
        <G fill={BLUE}>
          <Path d="M13 48q11-18 27-16l-4 34q-14 0-23-18ZM41 46h33v7H40ZM88 32v36L72 53v-7Z" />
          <Path d="m47 33 6 15-9 17m16-30 5 13-7 14" fill="none" stroke={BLUE} strokeWidth={6} strokeLinecap="round" />
          <Circle cx={25} cy={46} r={3.5} fill={IVORY} />
        </G>
      );
    case "milkBottle":
      return (
        <>
          <Path d="M39 34v9L30 54v25q0 7 7 7h26q7 0 7-7V54L61 43v-9Z" fill="none" stroke={JADE} strokeWidth={5} strokeLinejoin="round" />
          <Rect x={36} y={23} width={28} height={13} rx={3} fill={JADE} />
          <Path d="M36 58q7-5 14 0t14 0v19q0 3-3 3H39q-3 0-3-3Z" fill={JADE} />
        </>
      );
    case "pawPrint":
      return (
        <G fill={RED}>
          <Ellipse cx={22} cy={47} rx={8.5} ry={10.5} transform="rotate(-25 22 47)" />
          <Ellipse cx={39} cy={32} rx={8.5} ry={11} />
          <Ellipse cx={61} cy={32} rx={8.5} ry={11} />
          <Ellipse cx={78} cy={47} rx={8.5} ry={10.5} transform="rotate(25 78 47)" />
          <Path d="M36 58q14-17 28 0 14 10 10 20-4 10-18 6-6-2-12 0-14 4-18-6-4-10 10-20Z" />
        </G>
      );
    case "bell":
      return (
        <G fill={OCHRE}>
          <Circle cx={50} cy={29} r={8} />
          <Path d="M23 67q9-8 9-19 0-13 18-17 18 4 18 17 0 11 9 19v6H23Z" />
          <Circle cx={50} cy={79} r={8} />
          <Path d="M25 66h50" stroke={IVORY} strokeWidth={3} />
        </G>
      );
    case "moonCat":
      return (
        <>
          <Path d="M57 16q-11 24 12 33 9 3 18-1-6 18-25 17-20-1-24-20-4-19 19-29Z" fill={OCHRE} />
          <Path d="m26 64-2-16 13 10h8l11-10-1 17q14 6 14 18H20q0-12 6-19Z" fill={INK} />
          <Path d="M65 82q16 4 16-10" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        </>
      );
    default:
      return <CatMark breed={faceId} />;
  }
}

export const TileMotif = memo(function TileMotif({ faceId }: { faceId: CatMotifId }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100">
      <TileImprint faceId={faceId} />
    </Svg>
  );
});
