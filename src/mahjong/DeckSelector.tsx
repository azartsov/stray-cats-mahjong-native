import { createContext, useContext } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";

import { TOTAL_LEVELS } from "./campaign";
import { DECK_NAMES, type DeckId } from "./game";
import { MahjongTile } from "./MahjongTile";
import { createUiStyles } from "./uiScale";

export const DeckContext = createContext<DeckId>("cats");
export const useDeck = () => useContext(DeckContext);

export function DeckSelector({ progress, onSelect }: {
  progress: Record<DeckId, number>;
  onSelect: (deck: DeckId) => void;
}) {
  const active = useDeck();
  const { styles, scale } = useStyles();
  const { width } = useWindowDimensions();
  const compact = width < 400;
  const narrow = width < 375;
  const showProgressLabel = !narrow && Math.max(progress.cats, progress.garden) < 100;

  return (
    <View style={styles.selector} accessibilityRole="radiogroup" accessibilityLabel="Колода костей">
      {(["cats", "garden"] as const).map(deck => {
        const selected = active === deck;
        const completed = progress[deck];
        const title = DECK_NAMES[deck];
        return (
          <Pressable key={deck} accessibilityRole="radio" aria-checked={selected}
            accessibilityLabel={`Колода «${title}»`} aria-valuetext={`Пройдено ${completed} из ${TOTAL_LEVELS}`}
            onPress={() => onSelect(deck)}
            style={({ pressed }) => [
              styles.tab, compact && styles.compact, narrow && deck === "garden" && styles.wideTab,
              selected && styles.selected, pressed && styles.pressed,
            ]}>
            <View style={styles.icon} pointerEvents="none">
              <MahjongTile faceId={deck === "cats" ? "calico" : "sou1"} tileWidth={compact ? 23 : 27 * scale} />
            </View>
            <View style={styles.text}>
              <Text style={[styles.name, narrow && styles.narrowName, selected && styles.gold]} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
              <Text style={styles.count} numberOfLines={1} adjustsFontSizeToFit>{showProgressLabel ? "Пройдено " : ""}{completed}/{TOTAL_LEVELS}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = createUiStyles(scale => StyleSheet.create({
  selector: { flexDirection: "row", gap: 3 * scale, borderRadius: 19 * scale, padding: 4 * scale, backgroundColor: "#160f1690" },
  tab: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    minHeight: 68 * scale, borderWidth: 1, borderColor: "transparent", borderRadius: 15 * scale, gap: 8 * scale, paddingHorizontal: 4,
  },
  compact: { gap: 6, paddingHorizontal: 2, minHeight: 62 },
  wideTab: { flex: 1.3 },
  narrowName: { fontSize: 16 },
  selected: { borderColor: "#e7b577", backgroundColor: "#be78443d" },
  pressed: { opacity: 0.8 },
  icon: { transform: [{ rotate: "-6deg" }] },
  text: { gap: 3, flexShrink: 1 },
  name: { color: "#f0e2d4", fontSize: 17 * scale, fontWeight: "700" },
  gold: { color: "#ffda99" },
  count: { color: "#e1cfc2", fontSize: 13 * scale, fontVariant: ["tabular-nums"] },
}));
