import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Defs, LinearGradient as SvgGradient, Path, Stop, Svg } from "react-native-svg";

import { useUiScale } from "./uiScale";
import { useDeck } from "./DeckSelector";
import { MahjongTile } from "./MahjongTile";

type ToolKind = "hint" | "undo" | "reshuffle";

const labels = {
  hint: "Подсказка",
  undo: "Отменить",
  reshuffle: "Перемешать",
};

const returnArrow = "M6 10 18 1Q20 0 20 2V6C36 5 43 14 39 24Q36 31 26 32C39 25 36 11 20 13V18Q20 20 18 19L6 12Q4 11 6 10Z";
const shuffleOver = "M13 24C24 24 22 6 34 6V2Q34 1 35.5 2L43 8Q44 9 43 10L35.5 16Q34 17 34 15V12C26 12 28 30 13 30Z";
const shuffleUnder = "M13 5Q19 5 22 9L18.5 14Q16 11 13 11ZM29 19Q31 22 34 22V19Q34 17 35.5 18L43 24Q44 25 43 26L35.5 32Q34 33 34 31V28Q29 28 25.5 24Z";

const ToolArt = memo(function ToolArt({ kind }: { kind: ToolKind }) {
  const garden = useDeck() === "garden";
  const primary = garden ? "red" : "pawPrint";
  if (kind === "hint") {
    return (
      <>
        <View style={styles.leftTile}><MahjongTile faceId={primary} tileWidth={15} /></View>
        <View style={styles.rightTile}><MahjongTile faceId={primary} tileWidth={15} /></View>
        <Svg width={44} height={34} viewBox="0 0 44 34" style={StyleSheet.absoluteFill}>
          <Path d="M22 0Q23 6 28 7Q23 8 22 14Q21 8 16 7Q21 6 22 0ZM4 1Q4.5 4.5 8 5Q4.5 5.5 4 9Q3.5 5.5 0 5Q3.5 4.5 4 1Z"
            fill="#ffe297" stroke="#965124" strokeWidth={0.6} />
        </Svg>
      </>
    );
  }

  const undo = kind === "undo";
  const arrow = undo ? returnArrow : shuffleOver;
  const gold = `gold-${kind}`;
  return (
    <>
      {undo ? (
        <View style={styles.returnTile}><MahjongTile faceId={primary} tileWidth={10} /></View>
      ) : (
        <>
          <View style={styles.topTile}><MahjongTile faceId={primary} tileWidth={8.5} /></View>
          <View style={styles.bottomTile}><MahjongTile faceId={garden ? "green" : "tuxedo"} tileWidth={8.5} /></View>
        </>
      )}
      <Svg width={44} height={34} viewBox="0 0 44 34" style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGradient id={gold} x1="0%" y1="0%" x2="20%" y2="100%">
            <Stop offset="0" stopColor="#fff4c9" />
            <Stop offset="0.5" stopColor="#ffdc89" />
            <Stop offset="1" stopColor="#e99f47" />
          </SvgGradient>
        </Defs>
        {!undo && <Path d={shuffleUnder} fill="#e1a35e" />}
        <Path d={arrow} fill="#90472a" transform="translate(0 1.5)" />
        <Path d={arrow} fill={`url(#${gold})`} stroke="#ffe5ab" strokeWidth={0.6} strokeLinejoin="round" />
      </Svg>
    </>
  );
});

export function BoardAction({ kind, count, onPress, disabled }: {
  kind: ToolKind;
  count?: number;
  onPress: () => void;
  disabled: boolean;
}) {
  const scale = useUiScale();
  const artScale = scale * 1.18;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={kind === "undo" ? "Отменить последний ход" : labels[kind]}
      accessibilityValue={count === undefined ? undefined : { text: `Осталось ${count}` }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action, kind === "reshuffle" && styles.wideAction,
        { minHeight: 76 * scale, borderRadius: 16 * scale },
        disabled && styles.disabled, pressed && styles.pressed,
      ]}
    >
      <View pointerEvents="none" style={[styles.art, { transform: [{scale: artScale}], marginVertical: (artScale - 1) * 17, marginRight: count === undefined ? 0 : 18 * artScale }]}>
        <ToolArt kind={kind} />
        {count !== undefined && (
          <LinearGradient colors={["#d95536", "#92231b"]} style={styles.seal}>
            <Text style={styles.count} maxFontSizeMultiplier={1}>{count}</Text>
          </LinearGradient>
        )}
      </View>
      <Text style={[styles.label, { fontSize: 15 * scale }]} numberOfLines={1} adjustsFontSizeToFit>{labels[kind]}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  action: {
    flex: 1, alignItems: "center", justifyContent: "center", gap: 4,
    borderWidth: 1, borderColor: "#e5ae744d", backgroundColor: "#1d101526",
  },
  wideAction: { flex: 1.12 },
  pressed: { backgroundColor: "#ffcd841f", transform: [{ scale: 0.97 }] },
  disabled: { opacity: 0.5 },
  art: { width: 44, height: 34 },
  leftTile: { position: "absolute", left: 5, top: 6, transform: [{ rotate: "-13deg" }] },
  rightTile: { position: "absolute", left: 22, top: 6, transform: [{ rotate: "15deg" }] },
  returnTile: { position: "absolute", left: 9, top: 17, transform: [{ rotate: "-12deg" }] },
  topTile: { position: "absolute", left: 1, top: 1, transform: [{ rotate: "-9deg" }] },
  bottomTile: { position: "absolute", left: 1, top: 19, transform: [{ rotate: "10deg" }] },
  seal: {
    position: "absolute", left: 47, top: 0, minWidth: 19, height: 19, paddingHorizontal: 3,
    borderRadius: 10, borderWidth: 1, borderColor: "#f8cc85", alignItems: "center", justifyContent: "center",
  },
  count: { color: "#fff2ca", fontSize: 12, fontWeight: "800", lineHeight: 16, includeFontPadding: false },
  label: { color: "#faecd8", fontWeight: "600" },
});
