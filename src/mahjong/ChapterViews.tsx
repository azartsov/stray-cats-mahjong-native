import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { COLLECTION_GOAL, getChapterGoal, getChapterCompletions, getCollectionCount, type LevelBestTimes } from "./campaign";
import { createUiStyles } from "./uiScale";
import { useDeck } from "./DeckSelector";
import { DECK_NAMES, getLevelGroupIndex, getLevelGroupSymbolFaceId, getLevelRangeForGroup, getTileFace, LEVEL_GROUP_COUNT, LEVELS_PER_GROUP } from "./game";
import { Icon, titleFont } from "./GameDialog";
import { MahjongTile as Tile } from "./MahjongTile";

const chapters = Array.from({ length: LEVEL_GROUP_COUNT }, (_, index) => index);
const levels = Array.from({ length: LEVELS_PER_GROUP }, (_, index) => index);

export function ChapterGoal({ times, chapter, reward = false }: {
  times: LevelBestTimes;
  chapter: number;
  reward?: boolean;
}) {
  const { completed, target, remaining } = getChapterGoal(times, chapter);
  const { styles } = useStyles();
  const deck = useDeck();
  const name = getTileFace(getLevelGroupSymbolFaceId(chapter, deck)).name;
  const label = reward ? `Кость «${name}» в коллекции`
    : remaining === 0 ? `Глава «${name}» пройдена`
    : target === COLLECTION_GOAL ? `До кости «${name}» ещё ${remaining} ${remaining === 1 ? "уровень" : "уровня"}`
    : `Глава «${name}» · ${completed} из ${target}`;

  return (
    <View style={styles.goal}>
      <Text style={styles.goalText}>{label}</Text>
      {!reward && remaining > 0 && (
        <View style={styles.track}>
          {levels.slice(0, target).map(index => (
            <View key={index} style={[styles.step, index < completed && styles.earned]} />
          ))}
        </View>
      )}
    </View>
  );
}

function LibraryScreen({ title, count, children, onClose }: {
  title: string;
  count?: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const deck = useDeck();
  const { width } = useWindowDimensions();
  const { styles, scale } = useStyles();
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <LinearGradient style={styles.fill} colors={["#512f2d", "#332226", "#271d23"]} locations={[0, 0.42, 1]}>
        <SafeAreaView style={styles.fill}>
          <View style={styles.header}>
            <View style={styles.ornament}><View style={styles.diamond} /></View>
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.chapterLabel}>{DECK_NAMES[deck]}</Text>
              <Text accessibilityRole="header" style={[styles.title, { fontSize: Math.min(32 * scale, width / 12.5) }]}
                numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
            </View>
            {count && <Text style={styles.count}>{count}</Text>}
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Закрыть"
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
              <Icon name="close" size={27 * scale} />
            </Pressable>
          </View>
          {children}
        </SafeAreaView>
      </LinearGradient>
    </Modal>
  );
}

const LOCKED_HEIGHT = 84;
const ROW_HEIGHT = 59;
const HEADING_HEIGHT = 87;
const PANEL_GAP = 13;

export function ChapterList({ currentLevel, unlockedLevel, times, onSelect, onClose }: {
  currentLevel: number;
  unlockedLevel: number;
  times: LevelBestTimes;
  onSelect: (level: number) => void;
  onClose: () => void;
}) {
  const deck = useDeck();
  const { width } = useWindowDimensions();
  const { styles, scale } = useStyles();
  const columns = width < 360 ? 3 : 6;
  const rowHeight = (HEADING_HEIGHT + (LEVELS_PER_GROUP / columns) * ROW_HEIGHT + 14 + PANEL_GAP) * scale;
  const lockedHeight = LOCKED_HEIGHT * scale;
  const openCount = getLevelGroupIndex(unlockedLevel) + 1;
  return (
    <LibraryScreen title="Уровни" onClose={onClose}>
      <FlatList
        key={columns}
        data={chapters}
        keyExtractor={String}
        initialNumToRender={4}
        initialScrollIndex={getLevelGroupIndex(currentLevel)}
        getItemLayout={(_, index) => ({
          index,
          length: index < openCount ? rowHeight : lockedHeight,
          offset: rowHeight * Math.min(index, openCount) + Math.max(0, index - openCount) * lockedHeight,
        })}
        contentContainerStyle={styles.list}
        renderItem={({ item: chapter }) => {
          const { startLevel, endLevel } = getLevelRangeForGroup(chapter);
          const face = getLevelGroupSymbolFaceId(chapter, deck);
          const completed = getChapterCompletions(times, chapter);
          const locked = startLevel > unlockedLevel;
          return (
            <View style={locked ? styles.lockedChapter : [styles.openChapter, { height: rowHeight - PANEL_GAP * scale }]}>
              <View style={[styles.chapterHeading, locked && styles.lockedHeading]}>
                <View style={[styles.emblem, locked && styles.dim]}><Tile tileWidth={(locked ? 30 : 36) * scale} faceId={face} /></View>
                <View style={styles.fill}>
                  <Text style={[styles.chapterLabel, locked && styles.dim]}>Глава {chapter + 1}</Text>
                  <Text style={[styles.name, locked && styles.lockedName]} numberOfLines={2} adjustsFontSizeToFit>{getTileFace(face).name}</Text>
                </View>
                {locked && <Icon name="lock" size={18 * scale} color="#c3a28b" />}
                <Text style={[styles.caption, !locked && styles.gold]}>
                  {locked ? `${startLevel}–${endLevel}` : `${completed} / ${LEVELS_PER_GROUP}`}
                </Text>
              </View>
              {!locked && (
                <View style={styles.grid}>
                  {levels.map(offset => {
                    const level = startLevel + offset;
                    const disabled = level > unlockedLevel;
                    const done = Boolean(times[String(level)]?.length);
                    const current = level === currentLevel;
                    return (
                      <View key={level} style={[styles.cell, { width: `${100 / columns}%` }]}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Уровень ${level}`}
                          accessibilityHint={done ? "Пройден" : undefined}
                          aria-selected={current}
                          disabled={disabled}
                          onPress={() => onSelect(level)}
                          style={({ pressed }) => [styles.level, done && styles.done, current && styles.current, pressed && styles.pressed]}
                        >
                          <Text style={[styles.number, disabled && styles.dim, current && styles.currentNumber]}
                            numberOfLines={1} adjustsFontSizeToFit>{level}</Text>
                          {done && (
                            <View style={styles.tick}><Icon name="check" size={13 * scale} color={current ? "#734124" : "#c0eed2"} /></View>
                          )}
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          );
        }}
      />
    </LibraryScreen>
  );
}

export function Collection({ times, onClose }: { times: LevelBestTimes; onClose: () => void }) {
  const deck = useDeck();
  const { width } = useWindowDimensions();
  const { styles, scale } = useStyles();
  const size = Math.min(63 * scale, width * (width < 380 ? 0.18 : 0.15));
  return (
    <LibraryScreen title="Коллекция" count={`${getCollectionCount(times)}/${LEVEL_GROUP_COUNT}`} onClose={onClose}>
      <ScrollView contentContainerStyle={styles.list}>
        <Text style={styles.help}>Пройди {COLLECTION_GOAL} разных уровня одной главы, чтобы получить её кость.</Text>
        <View style={styles.grid}>
          {chapters.map(chapter => {
            const faceId = getLevelGroupSymbolFaceId(chapter, deck);
            const completed = getChapterCompletions(times, chapter);
            const unlocked = completed >= COLLECTION_GOAL;
            return (
              <View key={faceId} style={[styles.collectible, width < 380 && styles.narrowCollectible]}>
                <View style={styles.display}>
                  {unlocked && <View style={[styles.halo, { width: size * 1.53, height: size * 1.53 }]} />}
                  <View style={!unlocked && styles.dim}><Tile tileWidth={size} faceId={faceId} /></View>
                  <View style={[styles.seal, unlocked && styles.earnedSeal]}>
                    <Icon name={unlocked ? "check" : "lock"} size={16 * scale} color={unlocked ? "#fff2cc" : "#e4c3a2"} />
                  </View>
                </View>
                <Text style={styles.itemName} numberOfLines={2} adjustsFontSizeToFit>{getTileFace(faceId).name}</Text>
                <Text style={[styles.caption, unlocked && styles.gold]}>{unlocked ? "Получена" : `${completed} / ${COLLECTION_GOAL}`}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </LibraryScreen>
  );
}

const useStyles = createUiStyles(scale => StyleSheet.create({
  fill: { flex: 1 },
  header: {
    width: "100%", maxWidth: 520 * scale, alignSelf: "center", flexDirection: "row",
    alignItems: "center", gap: 8 * scale, paddingVertical: 13 * scale, paddingHorizontal: 14 * scale,
  },
  ornament: { height: 24, width: 1, backgroundColor: "#eac187", justifyContent: "center", alignItems: "center", marginHorizontal: 5 },
  diamond: { width: 8, height: 8, backgroundColor: "#eac187", transform: [{ rotate: "45deg" }] },
  title: { flexShrink: 1, color: "#fcf0d7", fontFamily: titleFont, fontWeight: "700" },
  count: { color: "#f4ca89", fontWeight: "600", fontSize: 19 * scale },
  close: { marginLeft: "auto", width: 50 * scale, height: 50 * scale, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#aa7859", borderRadius: 25 * scale, outlineColor: "#eabc79" },
  list: { width: "100%", maxWidth: 520 * scale, alignSelf: "center", paddingHorizontal: 14, paddingBottom: 28 },
  help: { color: "#ead4c3", fontSize: 17 * scale, lineHeight: 23 * scale, marginHorizontal: 5, marginBottom: 24 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  openChapter: {
    borderRadius: 22, paddingHorizontal: 10, borderWidth: 1, borderColor: "#b78359",
    backgroundColor: "#23161b77", marginBottom: PANEL_GAP * scale,
  },
  chapterHeading: { height: HEADING_HEIGHT * scale, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 6 },
  lockedChapter: { height: LOCKED_HEIGHT * scale, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#76534699" },
  lockedHeading: { flex: 1, paddingHorizontal: 8 },
  emblem: { alignItems: "center", width: 43 * scale, transform: [{ rotate: "-7deg" }] },
  chapterLabel: { color: "#efbf80", fontSize: 13 * scale, letterSpacing: 1.5 * scale, textTransform: "uppercase", fontWeight: "600" },
  name: { color: "#fff0d3", fontWeight: "700", fontSize: 21 * scale, fontFamily: titleFont },
  lockedName: { color: "#dbc5b4", fontSize: 18 * scale },
  caption: { color: "#d3b6a2", fontSize: 15 * scale, fontVariant: ["tabular-nums"] },
  gold: { color: "#f5ca86", fontWeight: "600" },
  dim: { opacity: 0.55 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.96 }] },
  cell: { height: ROW_HEIGHT * scale, padding: 3 },
  level: {
    flex: 1, backgroundColor: "#68433c66", borderWidth: 1, borderColor: "#98736255",
    justifyContent: "center", alignItems: "center", borderRadius: 12,
  },
  done: { backgroundColor: "#2b584c", borderColor: "#548575" },
  current: { backgroundColor: "#f0ca87", borderColor: "#ffe2aa" },
  tick: { position: "absolute", bottom: 1, right: 3 },
  number: { color: "#f7e9ca", fontSize: 19 * scale, fontWeight: "600" },
  currentNumber: { color: "#322024", fontWeight: "800" },
  collectible: { width: "25%", alignItems: "center", gap: 4, paddingHorizontal: 1, paddingBottom: 22 },
  narrowCollectible: { width: "33.333%" },
  display: { alignItems: "center", justifyContent: "center", marginBottom: 6 },
  halo: { position: "absolute", borderRadius: 80, borderWidth: 1, borderColor: "#d9a65e99", backgroundColor: "#be633d55" },
  seal: {
    position: "absolute", right: -5, bottom: -3, alignItems: "center", justifyContent: "center",
    width: 26 * scale, height: 26 * scale, borderRadius: 13 * scale, borderWidth: 1, borderColor: "#ac8061", backgroundColor: "#422a29",
  },
  earnedSeal: { backgroundColor: "#b13827", borderColor: "#f4c778" },
  itemName: { color: "#f7e9ca", textAlign: "center", fontSize: 14 * scale, lineHeight: 17 * scale, minHeight: 34 * scale, fontWeight: "600" },
  goal: { alignItems: "center", gap: 12 },
  goalText: { color: "#f5e2c7", fontSize: 17 * scale, fontWeight: "500", textAlign: "center" },
  track: { width: "72%", maxWidth: 270 * scale, flexDirection: "row", gap: 5 },
  step: { flex: 1, height: 6 * scale, borderRadius: 3 * scale, backgroundColor: "#72534c" },
  earned: { backgroundColor: "#efca87" },
}));
