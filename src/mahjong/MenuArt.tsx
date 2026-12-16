import { memo } from "react";
import { Platform, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Circle, Defs, Ellipse, LinearGradient, Path, Stop, Svg } from "react-native-svg";

import { useDeck } from "./DeckSelector";
import { useUiScale } from "./uiScale";
import { MahjongTile as Tile } from "./MahjongTile";
import type { MahjongFaceId } from "./game";

function SequelSeal({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" style={styles.seal}>
      <Defs>
        <LinearGradient id="lacquer" x1="20%" y1="0%" x2="80%" y2="100%">
          <Stop offset="0" stopColor="#e66944" />
          <Stop offset="1" stopColor="#921d19" />
        </LinearGradient>
        <LinearGradient id="foil" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor="#fff3c9" />
          <Stop offset="1" stopColor="#efb95e" />
        </LinearGradient>
      </Defs>
      <Circle cx="32" cy="33" r="30" fill="#744025" />
      <Circle cx="32" cy="31" r="29" fill="url(#lacquer)" stroke="#ffce78" strokeWidth="2" />
      <Circle cx="32" cy="31" r="25.8" fill="none" stroke="#fcba68" strokeOpacity={0.75} />
      <Path fill="url(#foil)" d="M17 25C16 9 44 6 46 21C48 32 34 37 26 42C34 40 43 47 48 36C49 48 43 53 33 50C26 48 21 47 16 51L14 47C18 40 38 29 36 20C35 14 25 14 24 20C33 24 24 34 19 29Q17 28 17 25Z" />
    </Svg>
  );
}

export const MenuArt = memo(function MenuArt({ face, availableHeight, compact }: {
  face: MahjongFaceId;
  availableHeight: number;
  compact: boolean;
}) {
  const { width } = useWindowDimensions();
  const scale = useUiScale();
  const garden = useDeck() === "garden";
  const fanSpace = availableHeight - (compact ? 460 : 525) * scale;
  const size = Math.min(396 * scale, width - 32, Math.max(142, fanSpace / 0.7));
  const left = garden ? (face === "red" ? "man4" : "red") : (face === "calico" ? "pawPrint" : "calico");
  const right = garden ? (face === "pin1" ? "east" : "pin1") : (face === "tuxedo" ? "moonCat" : "tuxedo");
  const tileWidth = size * 0.224;
  const titleSize = Math.min(55 * scale, (width - 56) / 6.6);
  return (
    <View style={styles.art} pointerEvents="none">
      <View accessible accessibilityRole="header" accessibilityLabel="Stray Cats Mahjong 2" style={styles.wordmark}>
        <View>
          <Text style={[styles.title, { fontSize: titleSize }]} maxFontSizeMultiplier={1}>Stray Cats</Text>
          <View style={styles.subtitle}>
            <View style={styles.line} />
            <Text style={[styles.mahjong, { fontSize: 15 * scale, letterSpacing: 7 * scale }]} maxFontSizeMultiplier={1}>MAHJONG</Text>
            <View style={styles.line} />
          </View>
        </View>
        <SequelSeal size={titleSize * 1.36} />
      </View>
      <View style={[styles.fan, { width: size, height: size * 0.7 }]}>
        <Svg width={size} height={size * 0.7} style={StyleSheet.absoluteFill} viewBox="0 0 360 252">
          <Defs>
            <LinearGradient id="moon" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0" stopColor="#b66347" />
              <Stop offset="1" stopColor="#623530" />
            </LinearGradient>
          </Defs>
          <Circle cx="180" cy="127" r="105" fill="url(#moon)" />
          <Circle cx="180" cy="127" r="113" fill="none" stroke="#dba476" strokeOpacity={0.55} />
          <Path d="M37 99h74m-45-9h35m138 73h90m-62 10h34" stroke="#de9e6d" strokeWidth="1.5" strokeLinecap="round" />
          <Path d="M88 46q1 12 10 13-9 1-10 13-1-12-10-13 9-1 10-13M295 72q1 16 12 17-11 1-12 17-1-16-12-17 11-1 12-17M49 159q1 10 8 11-7 1-8 11-1-10-8-11 7-1 8-11" fill="#efc787" />
          <Ellipse cx="180" cy="210" rx="122" ry="12" fill="#21131a" opacity={0.45} />
        </Svg>
        <View style={[styles.tile, { transform: [{ translateX: -tileWidth * 0.94 }, { translateY: tileWidth * 0.12 }, { rotate: "-13deg" }] }]}>
          <Tile faceId={left} tileWidth={tileWidth} />
        </View>
        <View style={[styles.tile, { transform: [{ translateX: tileWidth * 0.94 }, { translateY: tileWidth * 0.12 }, { rotate: "17deg" }] }]}>
          <Tile faceId={right} tileWidth={tileWidth} />
        </View>
        <View style={[styles.tile, { transform: [{ translateY: -tileWidth * 0.07 }, { rotate: "3deg" }] }]}>
          <Tile faceId={face} tileWidth={tileWidth * 1.15} />
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  art: { alignItems: "center", gap: 10 },
  wordmark: { flexDirection: "row", alignItems: "center", gap: 8 },
  seal: { transform: [{ rotate: "9deg" }] },
  title: {
    color: "#fcf0d7", fontFamily: Platform.select({ ios: "Georgia", android: "serif", default: "Georgia" }),
    fontWeight: "700", textAlign: "center",
  },
  subtitle: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4, paddingHorizontal: 10 },
  line: { flex: 1, height: 1, backgroundColor: "#96694e" },
  mahjong: { color: "#eac88b", fontWeight: "700", marginRight: -7 },
  fan: { alignItems: "center", justifyContent: "center" },
  tile: { position: "absolute", shadowColor: "#160c10", shadowOpacity: 0.38, shadowRadius: 8, shadowOffset: { width: 0, height: 7 } },
});
