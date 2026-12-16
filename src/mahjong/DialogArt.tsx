import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop, Svg } from "react-native-svg";

import { useUiScale } from "./uiScale";
import { useDeck } from "./DeckSelector";
import { MahjongTile as Tile } from "./MahjongTile";
import type { MahjongFaceId } from "./game";

export type DialogIllustration =
  | { kind: "pause" | "settings" | "restart" | "reshuffle" | "reset" | "deadlock" }
  | { kind: "win"; face: MahjongFaceId; reward: boolean };

function Calico({ asleep }: { asleep: boolean }) {
  const cream = "#fff0cd";
  const orange = "#d87939";
  const ink = "#39252a";
  return (
    <G stroke={ink} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
      {/* A horizontal ivory tile with a jade base. */}
      <Rect x={55} y={78} width={130} height={23} rx={6} fill="#236153" />
      <Rect x={54} y={75} width={130} height={19} rx={5} fill="#caa677" strokeWidth={1} />
      <Rect x={54} y={74} width={130} height={15} rx={5} fill="#f3deb4" stroke="#fff0d3" strokeWidth={1.5} />
      <Path d="M66 74C64 52 88 34 113 40C129 31 163 43 166 62Q168 82 144 81H80Q68 81 66 74Z" fill={cream} />
      <Path d="M68 73Q69 53 89 45Q79 55 88 74Z" fill={orange} stroke="none" />
      <Path d="M116 40Q149 32 162 56Q138 48 137 70L112 62Z" fill={orange} stroke="none" />
      <Path d="M142 62C174 43 190 77 161 82L131 84Q117 83 126 75Q129 73 148 72Q164 70 150 66Z" fill={orange} />
      <Path d="M146 73L145 82M158 71L161 80" fill="none" stroke="#934329" strokeWidth={4} />
      <Path d="M126 76Q130 74 138 74L136 82Q121 84 126 76Z" fill={cream} stroke="none" />
      <G transform={asleep ? "translate(0 5) rotate(-5 106 54)" : "translate(1 -2)"}>
        <Path d="M77 55L76 30Q76 26 80 28L97 38Q104 36 115 38L132 27Q136 25 135 30L134 52C145 83 67 85 77 55Z" fill={cream} />
        <Path d="M78 30L97 39Q96 51 78 57Z" fill={orange} stroke="none" />
        <Path d="M114 39L134 28L133 53Q124 52 114 39Z" fill="#453137" stroke="none" />
        <Path d="M81 36L90 41L81 46ZM130 35L122 41L129 45Z" fill="#eba08a" stroke="none" />
        <Path d="M102 60L106 63L110 60Z" fill="#b55042" stroke="#b55042" strokeWidth={1} />
        <Path d="M106 63Q103 68 100 65M106 63Q109 68 112 65" fill="none" strokeWidth={1.4} />
        <Ellipse cx={87} cy={62} rx={5} ry={2.5} fill="#efa18a" stroke="none" />
        <Ellipse cx={125} cy={62} rx={5} ry={2.5} fill="#efa18a" stroke="none" />
        {asleep ? <Path d="M88 55Q93 61 98 55M114 55Q119 61 124 55" strokeWidth={2.6} fill="none" /> : (
          <G fill={ink}>
            <Ellipse cx={94} cy={55} rx={2} ry={3.5} />
            <Ellipse cx={118} cy={55} rx={2} ry={3.5} />
          </G>
        )}
        <Path d="M82 61L69 59M83 64L71 67M130 61L143 59M129 64L141 67" strokeWidth={1.4} />
      </G>
      <Path d="M83 76C78 66 104 67 102 78C102 87 81 86 83 76ZM108 77C106 66 132 66 128 78C126 88 107 86 108 77Z" fill={cream} />
      <Path d="M89 83V80M95 83V80M114 83V80M120 83V80" stroke="#bd865d" strokeWidth={1.4} />
      {asleep && <Path d="M144 32l7 -2 -5 9 7 -2 M157 19l10 -3 -7 13 10 -3" fill="none" stroke="#ffe6aa" strokeWidth={2.4} />}
    </G>
  );
}

const badges = {
  restart: "M5 10a8 8 0 1 1 1 7M5 4v6h6",
  reshuffle: "M3 6h2c6 0 8 12 14 12h2m-4-4 4 4-4 4M3 18h2q2 0 4-3m6-7q2-2 4-2h2m-4-4 4 4-4 4",
  reset: "M12 5v9m0 4v1",
  deadlock: "M7 8c0-6 10-6 10 0 0 4-5 3-5 7m0 4v.5",
};

export const DialogArt = memo(function DialogArt({ illustration, small }: {
  illustration: DialogIllustration;
  small: boolean;
}) {
  const { kind } = illustration;
  const garden = useDeck() === "garden";
  const resting = kind === "pause" || kind === "settings";
  const cat = resting && !garden;
  const height = (small ? 75 : 113) * useUiScale();
  const size = height * (illustration.kind === "win" && illustration.reward ? 0.53 : 0.43);
  const win = kind === "win";
  return (
    <View pointerEvents="none" style={[styles.art, { height }]}>
      <Svg width="100%" height={height} viewBox="0 0 240 110" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="dialogMoon" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor={win ? "#f5b657" : "#c56b45"} />
            <Stop offset="1" stopColor="#792f28" />
          </LinearGradient>
        </Defs>
        <Circle cx={120} cy={54} r={48} fill="url(#dialogMoon)" />
        <Circle cx={120} cy={54} r={52} fill="none" stroke="#ebaf70" strokeOpacity={0.65} />
        <Path d="M10 63h69M27 57h35M156 48h71M189 54h24" stroke="#d29865" strokeOpacity={0.75} strokeWidth={1.3} strokeLinecap="round" />
        <Path d="M51 23q1 10 9 11-8 1-9 11-1-10-9-11 8-1 9-11M191 13q1 12 10 13-9 1-10 13-1-12-10-13 9-1 10-13M207 68q1 8 7 9-6 1-7 9-1-8-7-9 6-1 7-9M34 79q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7" fill="#ffda91" />
        {win && <Path d="M71 21l8 9M62 43l9 2M65 76l12-5M167 19l-7 10M174 75l-11-6M186 86l-8-5" stroke="#f8cb7b" strokeWidth={2} strokeLinecap="round" />}
        <Ellipse cx={120} cy={100} rx={cat ? 73 : 53} ry={6} fill="#21131a" opacity={0.5} />
        {cat && <Calico asleep={kind === "pause"} />}
      </Svg>
      {win ? (
        <View style={styles.trophy}><Tile tileWidth={size} faceId={illustration.face} /></View>
      ) : resting ? (
        garden && <View style={styles.trophy}><Tile tileWidth={size} faceId={kind === "pause" ? "north" : "sou1"} /></View>
      ) : (
        <>
          <View style={{ transform: [{ translateX: -size * 0.44 }, { rotate: "-13deg" }] }}>
            <Tile tileWidth={size} faceId={garden ? "green" : kind === "deadlock" ? "tuxedo" : "yarnBall"} />
          </View>
          <View style={[styles.front, { transform: [{ translateX: size * 0.4 }, { translateY: 3 }, { rotate: "14deg" }] }]}>
            <Tile tileWidth={size} faceId={garden ? "red" : kind === "reset" ? "pawPrint" : "calico"} />
          </View>
          <View style={[styles.badge, { transform: [{ translateX: size * 0.92 }, { translateY: size * 0.52 }] }]}>
            <Svg width={23} height={23} viewBox="0 0 24 24">
              <Path d={badges[kind]} fill="none" stroke="#ffedbc" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </View>
        </>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  art: { alignItems: "center", justifyContent: "center" },
  trophy: { transform: [{ rotate: "6deg" }] },
  front: { position: "absolute" },
  badge: {
    position: "absolute", alignItems: "center", justifyContent: "center",
    width: 36, height: 36, borderRadius: 18, backgroundColor: "#b33325", borderColor: "#ffce78", borderWidth: 1.5,
  },
});
