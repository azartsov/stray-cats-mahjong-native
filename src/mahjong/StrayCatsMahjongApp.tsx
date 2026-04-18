import { useEffect, useMemo, useRef, useState } from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import {
  Animated,
  Dimensions,
  Easing,
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Circle, Defs, Ellipse, G, LinearGradient as SvgLinearGradient, Path, Rect, Stop, Svg } from "react-native-svg";
import { SvgXml } from "react-native-svg";

import { getCatSpriteXml } from "../assets/cat-sprites";
import {
  createSolvableDeal,
  findHintPair,
  getFreeTiles,
  getLayoutBounds,
  getLevelConfig,
  getPairScore,
  getRemainingPairCount,
  getRemainingTileCount,
  getTileFace,
  isBoardCleared,
  isTileFree,
  removeMatchingPair,
  reshuffleRemainingTiles,
  type LevelConfig,
  type MahjongFaceId,
  type MahjongTile,
  type TileFace,
} from "./game";

const SAVE_KEY = "stray-cats-mahjong-native:save:v1";
const LEVEL_TIMES_KEY = "stray-cats-mahjong-native:level-times:v1";
const SCREEN_WIDTH = Dimensions.get("window").width;
const SCREEN_HEIGHT = Dimensions.get("window").height;
const BOARD_INNER_PADDING = 8;
const BOARD_FALLBACK_HEIGHT = Math.min(560, Math.round(SCREEN_HEIGHT * 0.56));
const TILE_ASPECT_RATIO = 1.52;
const TILE_STEP_X_RATIO = 0.74;
const TILE_STEP_Y_RATIO = 0.44;
const TILE_LAYER_SHIFT_RATIO = 0.26;
const TILE_LAYER_LIFT_RATIO = 0.23;
const MIN_TILE_WIDTH = 22;
const MAX_TILE_WIDTH = 84;
const TILE_NEUTRAL_LINE = "#75726d";

function getCatLineArtXml(breedId: NonNullable<TileFace["breedId"]>, lineColor: string): string {
  const source = getCatSpriteXml(breedId);
  const shapeMatches = source.match(/<(path|ellipse|circle|rect)([^>]*)\/>/g) ?? [];
  const accentIndexes = new Set(
    [
      shapeMatches.length - 1,
      shapeMatches.length - 2,
      shapeMatches.length - 3,
      Math.floor(shapeMatches.length / 3),
      Math.floor(shapeMatches.length / 2),
    ].filter((index) => index >= 0),
  );
  let shapeIndex = -1;

  const shouldSkipShape = (attrs: string) => {
    if (attrs.includes('opacity="0.14"')) {
      return true;
    }

    if (attrs.includes('opacity="0.24"')) {
      return true;
    }

    if (attrs.includes('opacity="0.45"')) {
      return true;
    }

    if (attrs.includes('fill="#ffffff"') && attrs.includes('opacity="0.7"')) {
      return true;
    }

    if (attrs.includes('cx="62"') && attrs.includes('cy="122"') && attrs.includes('rx="10"') && attrs.includes('ry="16"')) {
      return true;
    }

    if (attrs.includes('cx="102"') && attrs.includes('cy="122"') && attrs.includes('rx="10"') && attrs.includes('ry="16"')) {
      return true;
    }

    if (attrs.includes('cx="66"') && attrs.includes('cy="132"') && attrs.includes('rx="12"') && attrs.includes('ry="7"')) {
      return true;
    }

    if (attrs.includes('cx="98"') && attrs.includes('cy="132"') && attrs.includes('rx="12"') && attrs.includes('ry="7"')) {
      return true;
    }

    if (attrs.includes('fill="#ffffff"') && !attrs.includes('opacity=')) {
      return true;
    }

    return false;
  };

  return source
    .replace(/<(path|ellipse|circle|rect)([^>]*)\/>/g, (_match, tag: string, attrs: string) => {
      shapeIndex += 1;
      if (shouldSkipShape(attrs)) {
        return "";
      }

      const strokeColor = accentIndexes.has(shapeIndex) ? lineColor : TILE_NEUTRAL_LINE;
      const normalizedAttrs = attrs
        .replace(/\sfill="[^"]*"/g, ' fill="none"')
        .replace(/\sstroke="[^"]*"/g, ` stroke="${strokeColor}"`)
        .replace(/\sstroke-width="[^"]*"/g, "")
        .replace(/\sopacity="0\.14"/g, ' opacity="0.1"');
      const hasStroke = /\sstroke=/.test(normalizedAttrs);

      return `<${tag}${normalizedAttrs}${hasStroke ? "" : ` stroke=\"${strokeColor}\"`} stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    })
    .replace(/fill="none" stroke="transparent"/g, `fill="none" stroke="${TILE_NEUTRAL_LINE}"`);
}

function BreedAccentOverlay({ breedId, lineColor }: { breedId: NonNullable<TileFace["breedId"]>; lineColor: string }) {
  if (breedId === "kaoMani") {
    return (
      <Svg viewBox="0 0 100 100">
        <Path d="M50 20l8 10-8 10-8-10 8-10Z" fill="none" stroke={lineColor} strokeWidth="4" strokeLinejoin="round" />
        <Circle cx="39" cy="61" r="4.5" fill="none" stroke={lineColor} strokeWidth="3.2" />
        <Circle cx="61" cy="61" r="4.5" fill="none" stroke={lineColor} strokeWidth="3.2" />
      </Svg>
    );
  }

  if (breedId === "thai") {
    return (
      <Svg viewBox="0 0 100 100">
        <Path d="M36 27l9 8" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
        <Path d="M64 27l-9 8" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
        <Path d="M42 73c5-4 11-4 16 0" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
      </Svg>
    );
  }

  if (breedId === "calico") {
    return (
      <Svg viewBox="0 0 100 100">
        <Circle cx="36" cy="36" r="7" fill="none" stroke={lineColor} strokeWidth="3.4" />
        <Circle cx="64" cy="46" r="6" fill="none" stroke={lineColor} strokeWidth="3.4" />
        <Circle cx="46" cy="69" r="5" fill="none" stroke={lineColor} strokeWidth="3.4" />
      </Svg>
    );
  }

  if (breedId === "tuxedo") {
    return (
      <Svg viewBox="0 0 100 100">
        <Path d="M50 52l-10 14h20L50 52Z" fill="none" stroke={lineColor} strokeWidth="4" strokeLinejoin="round" />
        <Path d="M50 52l-5-7" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
        <Path d="M50 52l5-7" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
      </Svg>
    );
  }

  if (breedId === "ginger") {
    return (
      <Svg viewBox="0 0 100 100">
        <Path d="M38 22c4 7 4 12 0 19" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
        <Path d="M50 20c3 8 3 15 0 22" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
        <Path d="M62 22c-4 7-4 12 0 19" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
      </Svg>
    );
  }

  return (
    <Svg viewBox="0 0 100 100">
      <Path d="M32 70c6-6 12-9 18-9 7 0 13 3 18 9" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
      <Path d="M37 28c7-2 19-2 26 0" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
      <Path d="M41 18c5 5 9 5 14 0" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
    </Svg>
  );
}

function getBreedGlyph(breedId: NonNullable<TileFace["breedId"]>): string {
  switch (breedId) {
    case "kaoMani":
      return "玉";
    case "thai":
      return "暹";
    case "calico":
      return "斑";
    case "tuxedo":
      return "礼";
    case "ginger":
      return "姜";
    case "russianBlue":
      return "蓝";
  }
}

type SavePreview = {
  level: number;
  score: number;
  updatedAt: number;
};

type SavedSession = {
  version: 2;
  level: number;
  score: number;
  removedPairs: number;
  hintsLeft: number;
  reshufflesLeft: number;
  streak: number;
  bestStreak: number;
  levelElapsedMs: number;
  tiles: MahjongTile[];
  updatedAt: number;
};

type SavedSessionLegacy = Omit<SavedSession, "version" | "levelElapsedMs"> & {
  version: 1;
  levelElapsedMs?: number;
};

type LevelBestTimeEntry = {
  durationMs: number;
  completedAt: number;
};

type LevelBestTimes = Record<string, LevelBestTimeEntry[]>;

type MenuLaunchRequest = {
  mode: "new" | "continue";
  token: number;
};

type OverlayState =
  | {
      kind: "level-complete";
      title: string;
      subtitle: string;
      completionTimeMs: number;
      bestTimes: LevelBestTimeEntry[];
    }
  | {
      kind: "deadlock";
      title: string;
      subtitle: string;
    }
  | {
      kind: "stuck";
      title: string;
      subtitle: string;
    };

type SessionState = {
  levelConfig: LevelConfig;
  tiles: MahjongTile[];
  score: number;
  removedPairs: number;
  hintsLeft: number;
  reshufflesLeft: number;
  streak: number;
  bestStreak: number;
  levelStartedAt: number;
  levelElapsedMs: number;
  selectedTileId: string | null;
  highlightedTileIds: string[];
  overlay: OverlayState | null;
  message: string;
  loaded: boolean;
};

type BoardMetrics = {
  padding: number;
  tileWidth: number;
  tileHeight: number;
  thickness: number;
  stepX: number;
  stepY: number;
  layerShift: number;
  layerLift: number;
  boardWidth: number;
  boardHeight: number;
  borderRadius: number;
  artPadding: number;
};

type RemovalDustParticle = {
  key: string;
  size: number;
  left: number;
  top: number;
  opacity: Animated.Value;
  scale: Animated.Value;
  translateX: Animated.Value;
  translateY: Animated.Value;
};

type RemovalGhost = {
  key: string;
  tile: MahjongTile;
  left: number;
  top: number;
  zIndex: number;
  glowOpacity: Animated.Value;
  glowScale: Animated.Value;
  dustParticles: RemovalDustParticle[];
  dustOpacity: Animated.Value;
  scale: Animated.Value;
  tileOpacity: Animated.Value;
  translateX: Animated.Value;
  translateY: Animated.Value;
};

function isTileCovered(tile: MahjongTile, tiles: MahjongTile[]): boolean {
  return tiles.some(
    (candidate) =>
      candidate.id !== tile.id &&
      !candidate.removed &&
      candidate.row === tile.row &&
      candidate.col === tile.col &&
      candidate.layer > tile.layer,
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function getTileLayoutPosition(tile: Pick<MahjongTile, "col" | "row" | "layer">, metrics: BoardMetrics, maxLayer: number) {
  return {
    left: metrics.padding + tile.col * metrics.stepX + tile.layer * metrics.layerShift,
    top: metrics.padding + tile.row * metrics.stepY + (maxLayer - tile.layer) * metrics.layerLift,
  };
}

function buildRemovalDustParticles(key: string, metrics: BoardMetrics): RemovalDustParticle[] {
  const shellWidth = metrics.tileWidth + metrics.thickness * 2;
  const shellHeight = metrics.tileHeight + metrics.thickness * 2;
  const specs = [
    { x: 0.22, y: 0.28, size: 4 },
    { x: 0.38, y: 0.18, size: 3 },
    { x: 0.58, y: 0.2, size: 4 },
    { x: 0.72, y: 0.3, size: 4 },
    { x: 0.28, y: 0.48, size: 4 },
    { x: 0.48, y: 0.4, size: 3 },
    { x: 0.66, y: 0.5, size: 4 },
    { x: 0.36, y: 0.62, size: 3 },
    { x: 0.56, y: 0.64, size: 4 },
  ];

  return specs.map((spec, index) => ({
    key: `${key}:dust:${index}`,
    size: spec.size,
    left: shellWidth * spec.x,
    top: shellHeight * spec.y,
    opacity: new Animated.Value(0),
    scale: new Animated.Value(0.7),
    translateX: new Animated.Value(0),
    translateY: new Animated.Value(0),
  }));
}

function getBoardMetrics(
  bounds: { maxCol: number; maxLayer: number; maxRow: number },
  viewportWidth: number,
  viewportHeight: number,
): BoardMetrics {
  const availableWidth = Math.max(220, viewportWidth - BOARD_INNER_PADDING * 2);
  const availableHeight = Math.max(220, viewportHeight - BOARD_INNER_PADDING * 2);
  const tileWidthFromWidth = availableWidth / (1 + bounds.maxCol * TILE_STEP_X_RATIO + bounds.maxLayer * TILE_LAYER_SHIFT_RATIO);
  const tileWidthFromHeight = availableHeight / (TILE_ASPECT_RATIO * (1 + bounds.maxRow * TILE_STEP_Y_RATIO) + bounds.maxLayer * TILE_LAYER_LIFT_RATIO);
  const tileWidth = clamp(Math.min(tileWidthFromWidth, tileWidthFromHeight), MIN_TILE_WIDTH, MAX_TILE_WIDTH);
  const tileHeight = tileWidth * TILE_ASPECT_RATIO;
  const thickness = Math.max(2, Math.round(tileWidth * 0.07));
  const stepX = tileWidth * TILE_STEP_X_RATIO;
  const stepY = tileHeight * TILE_STEP_Y_RATIO;
  const layerShift = tileWidth * TILE_LAYER_SHIFT_RATIO;
  const layerLift = tileWidth * TILE_LAYER_LIFT_RATIO;
  const boardWidth = BOARD_INNER_PADDING * 2 + bounds.maxCol * stepX + tileWidth + bounds.maxLayer * layerShift + thickness;
  const boardHeight = BOARD_INNER_PADDING * 2 + bounds.maxRow * stepY + tileHeight + bounds.maxLayer * layerLift + thickness;

  return {
    padding: BOARD_INNER_PADDING,
    tileWidth,
    tileHeight,
    thickness,
    stepX,
    stepY,
    layerShift,
    layerLift,
    boardWidth,
    boardHeight,
    borderRadius: Math.max(2, Math.round(tileWidth * 0.032)),
    artPadding: Math.max(3, Math.round(tileWidth * 0.07)),
  };
}

function buildNewSession(level: number, carryScore = 0): SessionState {
  const levelConfig = getLevelConfig(level);

  return {
    levelConfig,
    tiles: createSolvableDeal(levelConfig),
    score: carryScore,
    removedPairs: 0,
    hintsLeft: levelConfig.hints,
    reshufflesLeft: levelConfig.reshuffles,
    streak: 0,
    bestStreak: 0,
    levelStartedAt: Date.now(),
    levelElapsedMs: 0,
    selectedTileId: null,
    highlightedTileIds: [],
    overlay: null,
    message: `Старт уровня: ${levelConfig.layout.name}, ${levelConfig.tileCount} плиток.`,
    loaded: true,
  };
}

function getSessionElapsedMs(session: Pick<SessionState, "levelStartedAt" | "levelElapsedMs" | "overlay">): number {
  if (session.overlay?.kind === "level-complete") {
    return session.levelElapsedMs;
  }

  return Math.max(session.levelElapsedMs, Date.now() - session.levelStartedAt);
}

function mergeLevelBestTimes(levelBestTimes: LevelBestTimes, level: number, entry: LevelBestTimeEntry): LevelBestTimeEntry[] {
  const levelKey = String(level);

  return [...(levelBestTimes[levelKey] ?? []), entry]
    .sort((left, right) => left.durationMs - right.durationMs || right.completedAt - left.completedAt)
    .slice(0, 3);
}

function toSavePreview(savedSession: SavedSession | null): SavePreview | null {
  if (!savedSession) {
    return null;
  }

  return {
    level: savedSession.level,
    score: savedSession.score,
    updatedAt: savedSession.updatedAt,
  };
}

async function loadSavedSession(): Promise<SavedSession | null> {
  const rawValue = await AsyncStorage.getItem(SAVE_KEY);

  if (!rawValue) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawValue) as SavedSession | SavedSessionLegacy;

    if (parsed?.version === 2) {
      return parsed;
    }

    if (parsed?.version === 1) {
      return {
        ...parsed,
        version: 2,
        levelElapsedMs: parsed.levelElapsedMs ?? 0,
      };
    }

    return null;
  } catch {
    return null;
  }
}

async function loadLevelBestTimes(): Promise<LevelBestTimes> {
  const rawValue = await AsyncStorage.getItem(LEVEL_TIMES_KEY);

  if (!rawValue) {
    return {};
  }

  try {
    const parsed = JSON.parse(rawValue) as LevelBestTimes;
    return parsed ?? {};
  } catch {
    return {};
  }
}

async function persistSession(session: SessionState) {
  const payload: SavedSession = {
    version: 2,
    level: session.levelConfig.level,
    score: session.score,
    removedPairs: session.removedPairs,
    hintsLeft: session.hintsLeft,
    reshufflesLeft: session.reshufflesLeft,
    streak: session.streak,
    bestStreak: session.bestStreak,
    levelElapsedMs: getSessionElapsedMs(session),
    tiles: session.tiles,
    updatedAt: Date.now(),
  };

  await AsyncStorage.setItem(SAVE_KEY, JSON.stringify(payload));
}

async function persistLevelBestTimes(levelBestTimes: LevelBestTimes) {
  await AsyncStorage.setItem(LEVEL_TIMES_KEY, JSON.stringify(levelBestTimes));
}

async function clearSavedSession() {
  await AsyncStorage.removeItem(SAVE_KEY);
}

function formatPreviewTime(updatedAt: number): string {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(updatedAt);
}

function formatElapsedTime(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.round(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function formatCompletionDateTime(timestamp: number): string {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(timestamp);
}

function ActionButton({
  label,
  onPress,
  tone = "primary",
  compact = false,
  stretch = false,
}: {
  label: string;
  onPress: () => void;
  tone?: "primary" | "secondary" | "ghost";
  compact?: boolean;
  stretch?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        styles[`actionButton_${tone}`],
        compact ? styles.actionButtonCompact : null,
        stretch ? styles.actionButtonStretch : null,
        pressed ? styles.actionButtonPressed : null,
      ]}
    >
      <Text
        style={[
          styles.actionButtonText,
          compact ? styles.actionButtonTextCompact : null,
          tone === "ghost" ? styles.actionButtonTextGhost : null,
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.72}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function AnimatedStatNumber({ value, style }: { value: number; style: object | object[] }) {
  const countValue = useRef(new Animated.Value(value)).current;
  const scaleValue = useRef(new Animated.Value(1)).current;
  const previousValueRef = useRef(value);
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    const previousValue = previousValueRef.current;

    if (previousValue === value) {
      return;
    }

    previousValueRef.current = value;
    countValue.stopAnimation();
    countValue.setValue(previousValue);
    scaleValue.stopAnimation();

    const listenerId = countValue.addListener(({ value: animatedValue }) => {
      setDisplayValue(Math.round(animatedValue));
    });

    Animated.parallel([
      Animated.timing(countValue, {
        toValue: value,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.sequence([
        Animated.timing(scaleValue, {
          toValue: 1.12,
          duration: 120,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(scaleValue, {
          toValue: 1,
          speed: 20,
          bounciness: 5,
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      countValue.removeListener(listenerId);
      setDisplayValue(value);
    });

    return () => {
      countValue.removeListener(listenerId);
    };
  }, [countValue, scaleValue, value]);

  return <Animated.Text style={[style, { transform: [{ scale: scaleValue }] }]}>{displayValue}</Animated.Text>;
}

function TileIconArt({ face, variant = "main" }: { face: TileFace; variant?: "main" | "corner" }) {
  if (face.kind === "breed" && face.breedId) {
    const glyph = getBreedGlyph(face.breedId);
    const isCorner = variant === "corner";

    return (
      <View style={[styles.tileIconStack, isCorner ? styles.tileIconStackCorner : null]}>
        <View style={[styles.tileBreedArtWrap, isCorner ? styles.tileBreedArtWrapCorner : null]}>
          <SvgXml xml={getCatLineArtXml(face.breedId, face.lineColor)} width="100%" height="100%" />
        </View>
        <Text
          style={[
            styles.tileBreedGlyph,
            isCorner ? styles.tileBreedGlyphCorner : null,
            { color: face.lineColor },
          ]}
        >
          {glyph}
        </Text>
      </View>
    );
  }

  const accent = face.lineColor;
  const neutral = TILE_NEUTRAL_LINE;

  if (face.id === "yarnBall") {
    return (
      <Svg viewBox="0 0 100 100">
        <Circle cx="50" cy="52" r="28" fill="none" stroke={neutral} strokeWidth="4" />
        <Path d="M24 48c12-11 39-12 52 0" stroke={neutral} strokeWidth="5" fill="none" strokeLinecap="round" />
        <Path d="M28 60c10 7 30 10 46 0" stroke={neutral} strokeWidth="5" fill="none" strokeLinecap="round" />
        <Path d="M40 26c4 12 4 34-6 50" stroke={neutral} strokeWidth="5" fill="none" strokeLinecap="round" />
        <Path d="M57 26c8 13 12 31 8 49" stroke={accent} strokeWidth="5" fill="none" strokeLinecap="round" />
        <Path d="M26 73c-10 4-16 11-14 18" stroke={accent} strokeWidth="5" fill="none" strokeLinecap="round" />
      </Svg>
    );
  }

  if (face.id === "fishBone") {
    return (
      <Svg viewBox="0 0 100 100">
        <Path d="M18 50c11-7 18-12 24-22 16 8 28 8 40 0 0 12-6 17-12 22 6 5 12 10 12 22-12-8-24-8-40 0-6-10-13-15-24-22Z" fill="none" stroke={neutral} strokeWidth="4" />
        <Path d="M40 32v36" stroke={accent} strokeWidth="4.5" strokeLinecap="round" />
        <Path d="M48 38l-8 8" stroke={neutral} strokeWidth="4" strokeLinecap="round" />
        <Path d="M48 62l-8-8" stroke={neutral} strokeWidth="4" strokeLinecap="round" />
        <Path d="M58 44l-8 6" stroke={accent} strokeWidth="4" strokeLinecap="round" />
        <Path d="M58 56l-8-6" stroke={accent} strokeWidth="4" strokeLinecap="round" />
      </Svg>
    );
  }

  if (face.id === "milkBottle") {
    return (
      <Svg viewBox="0 0 100 100">
        <Path d="M41 19h18v12l8 10v35c0 8-6 14-14 14H47c-8 0-14-6-14-14V41l8-10V19Z" fill="none" stroke={neutral} strokeWidth="4" />
        <Path d="M43 54c6-5 8-6 14 0 5 4 8 4 12 0" stroke={accent} strokeWidth="5" fill="none" strokeLinecap="round" />
        <Rect x="43" y="19" width="14" height="9" rx="3" fill="none" stroke={neutral} strokeWidth="4" />
      </Svg>
    );
  }

  if (face.id === "pawPrint") {
    return (
      <Svg viewBox="0 0 100 100">
        <Ellipse cx="50" cy="62" rx="21" ry="18" fill="none" stroke={accent} strokeWidth="4" />
        <Circle cx="30" cy="38" r="10" fill="none" stroke={neutral} strokeWidth="4" />
        <Circle cx="46" cy="28" r="10" fill="none" stroke={neutral} strokeWidth="4" />
        <Circle cx="63" cy="28" r="10" fill="none" stroke={neutral} strokeWidth="4" />
        <Circle cx="76" cy="42" r="10" fill="none" stroke={accent} strokeWidth="4" />
      </Svg>
    );
  }

  if (face.id === "bell") {
    return (
      <Svg viewBox="0 0 100 100">
        <Path d="M50 21c14 0 24 11 24 24v8c0 5 2 9 6 13H20c4-4 6-8 6-13v-8c0-13 10-24 24-24Z" fill="none" stroke={neutral} strokeWidth="4" />
        <Circle cx="50" cy="74" r="8" fill="none" stroke={accent} strokeWidth="4" />
        <Rect x="34" y="18" width="32" height="10" rx="5" fill="none" stroke={neutral} strokeWidth="4" />
      </Svg>
    );
  }

  return (
    <Svg viewBox="0 0 100 100">
      <Circle cx="62" cy="38" r="24" fill="none" stroke={neutral} strokeWidth="4" />
      <Circle cx="70" cy="34" r="22" fill="none" stroke={neutral} strokeWidth="4" />
      <G fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <Path d="M25 70c0-13 10-22 22-22 11 0 20 8 22 19-2 1-5 2-8 2H35c-3 0-7 1-10 1Z" stroke={neutral} />
        <Path d="M38 50l7-10 6 12-13-2Z" stroke={accent} />
        <Path d="M60 50l-7-10-6 12 13-2Z" stroke={accent} />
        <Path d="M61 69c3 2 8 9 4 14" stroke={neutral} />
      </G>
    </Svg>
  );
}

function MahjongTileCard({
  tile,
  metrics,
  selected,
  highlighted,
  locked,
  covered,
  onPress,
}: {
  tile: MahjongTile;
  metrics: BoardMetrics;
  selected: boolean;
  highlighted: boolean;
  locked: boolean;
  covered: boolean;
  onPress: () => void;
}) {
  const face = getTileFace(tile.faceId);
  const depthX = Math.max(2, Math.round(metrics.thickness * 1.05));
  const depthY = Math.max(2, Math.round(metrics.thickness * 0.82));
  const shellWidth = metrics.tileWidth + depthX;
  const shellHeight = metrics.tileHeight + depthY;
  const topFaceLeft = depthX;
  const artInset = metrics.artPadding;
  const artFrameWidth = Math.max(12, metrics.tileWidth - artInset * 2);
  const artFrameHeight = Math.max(16, metrics.tileHeight - artInset * 2);
  const cornerIconSize = clamp(Math.round(metrics.tileWidth * 0.28), 14, 24);
  const frameRadius = Math.max(2, metrics.borderRadius - 1);
  const gradientId = `tile-gradient-${tile.id}`;
  const edgeStroke = selected ? "#ffd66a" : highlighted ? "#68ebff" : locked ? "#cab89a" : "#d7c6a8";
  const glowStroke = selected ? "rgba(255,214,106,0.65)" : highlighted ? "rgba(104,235,255,0.82)" : "transparent";
  const bevelInset = Math.max(1.2, metrics.thickness * 0.22);
  const topBevelStroke = locked ? "#f2e7d2" : "#fffdf7";
  const bottomBevelStroke = locked ? "#c7b18f" : "#cdb896";
  const artFrameFill = locked ? "#f5eee0" : "#fffbf4";
  const lockWash = locked ? "rgba(238,228,209,0.38)" : "transparent";
  const hintWash = highlighted ? "rgba(104,235,255,0.12)" : "transparent";
  const hintMarkerStroke = highlighted ? "#7cefff" : "transparent";
  const hintMarkerInset = Math.max(3, metrics.tileWidth * 0.08);
  const hintMarkerArm = Math.max(6, metrics.tileWidth * 0.16);
  const leftFacePath = `M ${topFaceLeft} 0 L 0 ${depthY} L 0 ${metrics.tileHeight + depthY} L ${topFaceLeft} ${metrics.tileHeight} Z`;
  const bottomFacePath = `M ${topFaceLeft} ${metrics.tileHeight} L 0 ${metrics.tileHeight + depthY} L ${metrics.tileWidth} ${metrics.tileHeight + depthY} L ${metrics.tileWidth + topFaceLeft} ${metrics.tileHeight} Z`;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.tilePressable,
        { width: shellWidth, height: shellHeight },
        pressed && !locked ? styles.tilePressed : null,
        locked ? styles.tileLocked : null,
      ]}
    >
      <Svg width={shellWidth} height={shellHeight} style={styles.tileShell}>
        <Defs>
          <SvgLinearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={face.palette.frameTop} />
            <Stop offset="100%" stopColor={face.palette.frameBottom} />
          </SvgLinearGradient>
        </Defs>
        <Path d={leftFacePath} fill={face.palette.accent} stroke="#c8b392" strokeWidth={1.1} />
        {!covered ? <Path d={bottomFacePath} fill={face.palette.shadow} stroke="#ab987b" strokeWidth={1.1} /> : null}
        <Rect
          x={topFaceLeft}
          y={0}
          width={metrics.tileWidth}
          height={metrics.tileHeight}
          rx={metrics.borderRadius}
          fill={`url(#${gradientId})`}
          stroke={edgeStroke}
          strokeWidth={selected || highlighted ? 1.8 : 1.2}
        />
        <Path
          d={`M ${topFaceLeft + bevelInset} ${bevelInset} L ${topFaceLeft + metrics.tileWidth - bevelInset} ${bevelInset} L ${topFaceLeft + metrics.tileWidth - bevelInset} ${metrics.tileHeight - bevelInset}`}
          fill="none"
          stroke={topBevelStroke}
          strokeWidth={1}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d={`M ${topFaceLeft + bevelInset} ${bevelInset} L ${topFaceLeft + bevelInset} ${metrics.tileHeight - bevelInset} L ${topFaceLeft + metrics.tileWidth - bevelInset} ${metrics.tileHeight - bevelInset}`}
          fill="none"
          stroke={bottomBevelStroke}
          strokeWidth={1.05}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Rect
          x={topFaceLeft + 1}
          y={1}
          width={Math.max(4, metrics.tileWidth - 2)}
          height={Math.max(4, metrics.tileHeight - 2)}
          rx={Math.max(2, metrics.borderRadius - 1)}
          fill="none"
          stroke={glowStroke}
          strokeWidth={selected || highlighted ? 1.9 : 0}
        />
        {highlighted ? (
          <Rect
            x={topFaceLeft + 3}
            y={3}
            width={Math.max(4, metrics.tileWidth - 6)}
            height={Math.max(4, metrics.tileHeight - 6)}
            rx={Math.max(2, metrics.borderRadius - 2)}
            fill={hintWash}
            stroke="none"
          />
        ) : null}
        <Rect
          x={topFaceLeft + artInset * 0.4}
          y={artInset * 0.35}
          width={Math.max(10, metrics.tileWidth - artInset * 0.8)}
          height={Math.max(12, metrics.tileHeight - artInset * 0.7)}
          rx={frameRadius}
          fill={artFrameFill}
          stroke="#eadfc9"
          strokeWidth={0.9}
        />
        <Rect
          x={topFaceLeft + artInset * 0.4}
          y={artInset * 0.35}
          width={Math.max(10, metrics.tileWidth - artInset * 0.8)}
          height={Math.max(12, metrics.tileHeight - artInset * 0.7)}
          rx={frameRadius}
          fill={lockWash}
          stroke="none"
        />
        {highlighted ? (
          <>
            <Path
              d={`M ${topFaceLeft + hintMarkerInset + hintMarkerArm} ${hintMarkerInset} L ${topFaceLeft + hintMarkerInset} ${hintMarkerInset} L ${topFaceLeft + hintMarkerInset} ${hintMarkerInset + hintMarkerArm}`}
              fill="none"
              stroke={hintMarkerStroke}
              strokeWidth={2.3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d={`M ${topFaceLeft + metrics.tileWidth - hintMarkerInset - hintMarkerArm} ${hintMarkerInset} L ${topFaceLeft + metrics.tileWidth - hintMarkerInset} ${hintMarkerInset} L ${topFaceLeft + metrics.tileWidth - hintMarkerInset} ${hintMarkerInset + hintMarkerArm}`}
              fill="none"
              stroke={hintMarkerStroke}
              strokeWidth={2.3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d={`M ${topFaceLeft + hintMarkerInset + hintMarkerArm} ${metrics.tileHeight - hintMarkerInset} L ${topFaceLeft + hintMarkerInset} ${metrics.tileHeight - hintMarkerInset} L ${topFaceLeft + hintMarkerInset} ${metrics.tileHeight - hintMarkerInset - hintMarkerArm}`}
              fill="none"
              stroke={hintMarkerStroke}
              strokeWidth={2.3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d={`M ${topFaceLeft + metrics.tileWidth - hintMarkerInset - hintMarkerArm} ${metrics.tileHeight - hintMarkerInset} L ${topFaceLeft + metrics.tileWidth - hintMarkerInset} ${metrics.tileHeight - hintMarkerInset} L ${topFaceLeft + metrics.tileWidth - hintMarkerInset} ${metrics.tileHeight - hintMarkerInset - hintMarkerArm}`}
              fill="none"
              stroke={hintMarkerStroke}
              strokeWidth={2.3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        ) : null}
      </Svg>
      <View
        pointerEvents="none"
        style={[
          styles.tileArtFrame,
          {
            left: topFaceLeft + artInset,
            top: artInset,
            width: artFrameWidth,
            height: artFrameHeight,
            borderRadius: frameRadius,
            padding: Math.max(1, artInset * 0.2),
          },
        ]}
      >
        <TileIconArt face={face} />
        <View
          style={[
            styles.tileCornerBadge,
            {
              left: -Math.max(1, artInset * 0.38),
              top: -Math.max(1, artInset * 0.24),
              width: cornerIconSize,
              height: cornerIconSize,
            },
          ]}
        >
          <TileIconArt face={face} variant="corner" />
        </View>
        <View
          style={[
            styles.tileCornerBadge,
            styles.tileCornerBadgeTopRight,
            {
              right: -Math.max(1, artInset * 0.38),
              top: -Math.max(1, artInset * 0.24),
              width: cornerIconSize,
              height: cornerIconSize,
            },
          ]}
        >
          <TileIconArt face={face} variant="corner" />
        </View>
        <View
          style={[
            styles.tileCornerBadge,
            styles.tileCornerBadgeBottomRight,
            {
              right: -Math.max(1, artInset * 0.38),
              bottom: -Math.max(1, artInset * 0.24),
              width: cornerIconSize,
              height: cornerIconSize,
            },
          ]}
        >
          <TileIconArt face={face} variant="corner" />
        </View>
        <View
          style={[
            styles.tileCornerBadge,
            styles.tileCornerBadgeBottomLeft,
            {
              left: -Math.max(1, artInset * 0.38),
              bottom: -Math.max(1, artInset * 0.24),
              width: cornerIconSize,
              height: cornerIconSize,
            },
          ]}
        >
          <TileIconArt face={face} variant="corner" />
        </View>
      </View>
    </Pressable>
  );
}

function OverlayCard({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle: string;
  actions: Array<{ label: string; onPress: () => void; tone?: "primary" | "secondary" | "ghost" }>;
}) {
  return (
    <View style={styles.overlayRoot}>
      <View style={styles.overlayCard}>
        <Text style={styles.overlayTitle}>{title}</Text>
        <Text style={styles.overlaySubtitle}>{subtitle}</Text>
        <View style={styles.overlayActions}>
          {actions.map((action) => (
            <ActionButton key={action.label} label={action.label} onPress={action.onPress} tone={action.tone} />
          ))}
        </View>
      </View>
    </View>
  );
}

function MenuScreen({
  preview,
  onStartNew,
  onContinue,
}: {
  preview: SavePreview | null;
  onStartNew: () => void;
  onContinue: () => void;
}) {
  const previewFaces = useMemo<MahjongFaceId[]>(() => ["thai", "tuxedo", "yarnBall", "bell"], []);

  return (
    <LinearGradient colors={["#12121f", "#1f2940", "#533056"]} style={styles.screenFill}>
      <SafeAreaView style={styles.screenFill}>
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={styles.menuScroll}>
          <View style={styles.menuTitleBlock}>
            <Text style={styles.menuTitleSeal}>STRAY</Text>
            <Text style={styles.menuTitleGlyphs}>CATS</Text>
            <Text style={styles.menuTitleGlyphsLarge}>MAHJONG</Text>
          </View>

          <View style={styles.heroPanel}>
            <View style={styles.heroRow}>
              {previewFaces.map((faceId) => (
                <View key={faceId} style={styles.heroTilePreview}>
                  <TileIconArt face={getTileFace(faceId)} />
                </View>
              ))}
            </View>
          </View>

          <View style={styles.menuActionStack}>
            <ActionButton label="Новая игра" onPress={onStartNew} />
            {preview ? <ActionButton label="Продолжить" onPress={onContinue} tone="secondary" /> : null}
          </View>

          {preview ? (
            <View style={styles.previewCard}>
              <Text style={styles.previewTitle}>Сохраненная игра</Text>
              <Text style={styles.previewLine}>Уровень: {preview.level}</Text>
              <Text style={styles.previewLine}>Счёт: {preview.score}</Text>
              <Text style={styles.previewLine}>Обновлён: {formatPreviewTime(preview.updatedAt)}</Text>
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

function GameScreen({
  launchMode,
  onReturnToMenu,
}: {
  launchMode: "new" | "continue";
  onReturnToMenu: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [levelBestTimes, setLevelBestTimes] = useState<LevelBestTimes>({});
  const [boardViewport, setBoardViewport] = useState({
    width: SCREEN_WIDTH - 24,
    height: BOARD_FALLBACK_HEIGHT,
  });
  const [removalGhosts, setRemovalGhosts] = useState<RemovalGhost[]>([]);
  const [displayElapsedMs, setDisplayElapsedMs] = useState(0);
  const [session, setSession] = useState<SessionState>({
    ...buildNewSession(1),
    loaded: false,
    message: "Загрузка расклада...",
  });

  useEffect(() => {
    let active = true;

    async function boot() {
      const savedLevelBestTimes = await loadLevelBestTimes();

      if (active) {
        setLevelBestTimes(savedLevelBestTimes);
      }

      if (launchMode === "continue") {
        const savedSession = await loadSavedSession();

        if (savedSession && active) {
          setSession({
            levelConfig: getLevelConfig(savedSession.level),
            tiles: savedSession.tiles,
            score: savedSession.score,
            removedPairs: savedSession.removedPairs,
            hintsLeft: savedSession.hintsLeft,
            reshufflesLeft: savedSession.reshufflesLeft,
            streak: savedSession.streak,
            bestStreak: savedSession.bestStreak,
            levelStartedAt: Date.now() - savedSession.levelElapsedMs,
            levelElapsedMs: savedSession.levelElapsedMs,
            selectedTileId: null,
            highlightedTileIds: [],
            overlay: null,
            message: `Продолжение: ${getLevelConfig(savedSession.level).layout.name}`,
            loaded: true,
          });
          return;
        }
      }

      if (active) {
        setSession(buildNewSession(1));
      }
    }

    void boot();

    return () => {
      active = false;
    };
  }, [launchMode]);

  useEffect(() => {
    if (!session.loaded) {
      return;
    }

    void persistSession(session);
  }, [session]);

  useEffect(() => {
    if (!session.loaded) {
      return;
    }

    setDisplayElapsedMs(getSessionElapsedMs(session));

    if (session.overlay?.kind === "level-complete") {
      return;
    }

    const timerId = setInterval(() => {
      setDisplayElapsedMs(getSessionElapsedMs(session));
    }, 1000);

    return () => {
      clearInterval(timerId);
    };
  }, [session]);

  const activeTiles = useMemo(() => session.tiles.filter((tile) => !tile.removed), [session.tiles]);
  const freeTileIds = useMemo(() => new Set(getFreeTiles(session.tiles).map((tile) => tile.id)), [session.tiles]);
  const bounds = useMemo(() => getLayoutBounds(activeTiles.length > 0 ? activeTiles : session.levelConfig.layout.slots), [activeTiles, session.levelConfig.layout.slots]);
  const boardMetrics = useMemo(() => getBoardMetrics(bounds, boardViewport.width, boardViewport.height), [bounds, boardViewport.height, boardViewport.width]);

  function playClearSound() {
    return;
  }

  function animateMatchedPair(tiles: [MahjongTile, MahjongTile]) {
    const nextGhosts = tiles.map((tile, index) => {
      const { left, top } = getTileLayoutPosition(tile, boardMetrics, bounds.maxLayer);
      const key = `${tile.id}:ghost:${Date.now()}:${index}`;

      return {
        key,
        tile,
        left,
        top,
        zIndex: 4000 + tile.layer * 100,
        glowOpacity: new Animated.Value(0),
        glowScale: new Animated.Value(0.9),
        dustParticles: buildRemovalDustParticles(key, boardMetrics),
        dustOpacity: new Animated.Value(1),
        scale: new Animated.Value(1),
        tileOpacity: new Animated.Value(1),
        translateX: new Animated.Value(index === 0 ? -3 : 3),
        translateY: new Animated.Value(0),
      } satisfies RemovalGhost;
    });

    setRemovalGhosts((current) => [...current, ...nextGhosts]);
    playClearSound();

    nextGhosts.forEach((ghost, index) => {
      const particleAnimations = ghost.dustParticles.flatMap((particle, particleIndex) => {
        const spread = particleIndex - (ghost.dustParticles.length - 1) / 2;
        const startDelay = index * 45 + particleIndex * 16;

        return [
          Animated.sequence([
            Animated.delay(startDelay),
            Animated.timing(particle.opacity, {
              toValue: 0.68,
              duration: 140,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(particle.opacity, {
              toValue: 0,
              duration: 520,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.delay(startDelay),
            Animated.timing(particle.translateY, {
              toValue: -18 - particleIndex * 2,
              duration: 340,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(particle.translateY, {
              toValue: -46 - particleIndex * 3,
              duration: 300,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.delay(startDelay),
            Animated.timing(particle.translateX, {
              toValue: spread * 2.6,
              duration: 640,
              easing: Easing.out(Easing.sin),
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.delay(startDelay),
            Animated.timing(particle.scale, {
              toValue: 1,
              duration: 220,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(particle.scale, {
              toValue: 0.42,
              duration: 380,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
        ];
      });

      Animated.parallel([
        Animated.sequence([
          Animated.delay(index * 45),
          Animated.timing(ghost.tileOpacity, {
            toValue: 0.4,
            duration: 170,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(ghost.tileOpacity, {
            toValue: 0,
            duration: 150,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.delay(index * 45),
          Animated.timing(ghost.dustOpacity, {
            toValue: 0.92,
            duration: 200,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(ghost.dustOpacity, {
            toValue: 0,
            duration: 360,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.delay(index * 45),
          Animated.timing(ghost.scale, {
            toValue: 0.96,
            duration: 160,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(ghost.scale, {
            toValue: 0.68,
            duration: 320,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.delay(index * 45),
          Animated.timing(ghost.translateY, {
            toValue: -12,
            duration: 220,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(ghost.translateY, {
            toValue: -42,
            duration: 260,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.delay(index * 45),
          Animated.timing(ghost.translateX, {
            toValue: index === 0 ? -4 : 4,
            duration: 220,
            easing: Easing.out(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(ghost.translateX, {
            toValue: index === 0 ? -8 : 8,
            duration: 260,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.delay(index * 45 + 120),
          Animated.timing(ghost.glowOpacity, {
            toValue: 0.22,
            duration: 90,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(ghost.glowOpacity, {
            toValue: 0,
            duration: 220,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.delay(index * 45 + 120),
          Animated.timing(ghost.glowScale, {
            toValue: 1.04,
            duration: 90,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(ghost.glowScale, {
            toValue: 1.16,
            duration: 220,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        ...particleAnimations,
      ]).start(() => {
        setRemovalGhosts((current) => current.filter((item) => item.key !== ghost.key));
      });
    });
  }

  function handleBoardLayout(event: LayoutChangeEvent) {
    const { height, width } = event.nativeEvent.layout;

    if (Math.abs(width - boardViewport.width) < 1 && Math.abs(height - boardViewport.height) < 1) {
      return;
    }

    setBoardViewport({ width, height });
  }

  function updateSession(transform: (current: SessionState) => SessionState) {
    setSession((current) => transform(current));
  }

  function handleReturnToMenu() {
    void persistSession(session).finally(onReturnToMenu);
  }

  function startLevel(level: number, carryScore: number) {
    setSession(buildNewSession(level, carryScore));
  }

  function handleTilePress(tileId: string) {
    let matchedTiles: [MahjongTile, MahjongTile] | null = null;
    let completedLevelNumber: number | null = null;
    let completedLevelBestTimes: LevelBestTimeEntry[] = [];

    updateSession((current) => {
      if (current.overlay) {
        return current;
      }

      const pressedTile = current.tiles.find((tile) => tile.id === tileId);

      if (!pressedTile || pressedTile.removed) {
        return current;
      }

      if (!isTileFree(pressedTile, current.tiles)) {
        return {
          ...current,
          selectedTileId: null,
          highlightedTileIds: [],
          streak: 0,
          message: "Плитка заблокирована сверху или по бокам.",
        };
      }

      if (!current.selectedTileId) {
        return {
          ...current,
          selectedTileId: pressedTile.id,
          highlightedTileIds: [],
          message: `Выбрана плитка «${getTileFace(pressedTile.faceId).name}».`,
        };
      }

      if (current.selectedTileId === pressedTile.id) {
        return {
          ...current,
          selectedTileId: null,
          highlightedTileIds: [],
          message: "Выбор снят.",
        };
      }

      const selectedTile = current.tiles.find((tile) => tile.id === current.selectedTileId);

      if (!selectedTile || selectedTile.removed || !isTileFree(selectedTile, current.tiles)) {
        return {
          ...current,
          selectedTileId: pressedTile.id,
          highlightedTileIds: [],
          streak: 0,
          message: `Выбрана плитка «${getTileFace(pressedTile.faceId).name}».`,
        };
      }

      if (selectedTile.faceId !== pressedTile.faceId) {
        return {
          ...current,
          selectedTileId: pressedTile.id,
          highlightedTileIds: [],
          streak: 0,
          message: "Нужна вторая такая же свободная плитка.",
        };
      }

      const nextTiles = removeMatchingPair(current.tiles, selectedTile.id, pressedTile.id);
      matchedTiles = [selectedTile, pressedTile];
      const nextRemovedPairs = current.removedPairs + 1;
      const nextStreak = current.streak + 1;
      const pairLayer = Math.max(selectedTile.layer, pressedTile.layer);
      const gainedScore = getPairScore(current.levelConfig, nextRemovedPairs, pairLayer, nextStreak);

      if (isBoardCleared(nextTiles)) {
        const completionTimeMs = getSessionElapsedMs(current);
        const completionEntry = {
          durationMs: completionTimeMs,
          completedAt: Date.now(),
        } satisfies LevelBestTimeEntry;
        const bestTimes = mergeLevelBestTimes(levelBestTimes, current.levelConfig.level, completionEntry);
        completedLevelNumber = current.levelConfig.level;
        completedLevelBestTimes = bestTimes;

        return {
          ...current,
          tiles: nextTiles,
          score: current.score + gainedScore,
          removedPairs: nextRemovedPairs,
          streak: nextStreak,
          bestStreak: Math.max(current.bestStreak, nextStreak),
          levelElapsedMs: completionTimeMs,
          selectedTileId: null,
          highlightedTileIds: [],
          message: "Уровень очищен.",
          overlay: {
            kind: "level-complete",
            title: `${current.levelConfig.title} завершён`,
            subtitle: "",
            completionTimeMs,
            bestTimes,
          },
        };
      }

      const nextHintPair = findHintPair(nextTiles);
      const overlay = !nextHintPair
        ? current.reshufflesLeft > 0
          ? {
              kind: "deadlock" as const,
              title: "Ходы закончились",
              subtitle: "Расклад ещё не проигран: можно перемешать оставшиеся плитки и продолжить.",
            }
          : {
              kind: "stuck" as const,
              title: "Тупик",
              subtitle: "Свободных совпадений больше нет, а запас перемешиваний исчерпан.",
            }
        : null;

      return {
        ...current,
        tiles: nextTiles,
        score: current.score + gainedScore,
        removedPairs: nextRemovedPairs,
        streak: nextStreak,
        bestStreak: Math.max(current.bestStreak, nextStreak),
        selectedTileId: null,
        highlightedTileIds: [],
        message: `Пара снята: +${gainedScore} очков.`,
        overlay,
      };
    });

    if (matchedTiles) {
      animateMatchedPair(matchedTiles);
    }

    if (completedLevelNumber !== null) {
      setLevelBestTimes((current) => {
        const next = {
          ...current,
          [String(completedLevelNumber)]: completedLevelBestTimes,
        };
        void persistLevelBestTimes(next);
        return next;
      });
    }
  }

  function handleHint() {
    updateSession((current) => {
      if (current.overlay || current.hintsLeft <= 0) {
        return {
          ...current,
          message: current.hintsLeft <= 0 ? "Подсказки на этот уровень закончились." : current.message,
        };
      }

      const suggestedPair = findHintPair(current.tiles);

      if (!suggestedPair) {
        return {
          ...current,
          highlightedTileIds: [],
          overlay: current.reshufflesLeft > 0
            ? {
                kind: "deadlock",
                title: "Ходы закончились",
                subtitle: "Свободных пар нет. Самый быстрый выход сейчас — перемешать расклад.",
              }
            : {
                kind: "stuck",
                title: "Тупик",
                subtitle: "Подсказка не нашла ход: без перемешивания этот уровень уже не пройти.",
              },
          message: "Подсказка не нашла свободную пару.",
        };
      }

      return {
        ...current,
        hintsLeft: current.hintsLeft - 1,
        selectedTileId: null,
        highlightedTileIds: [suggestedPair[0].id, suggestedPair[1].id],
        message: `Подсказка: сними две подсвеченные плитки «${getTileFace(suggestedPair[0].faceId).name}».`,
      };
    });
  }

  function handleReshuffle() {
    updateSession((current) => {
      if (current.reshufflesLeft <= 0) {
        return {
          ...current,
          message: "Перемешивания на этот уровень закончились.",
        };
      }

      const nextTiles = reshuffleRemainingTiles(current.tiles);
      const nextHintPair = findHintPair(nextTiles);

      return {
        ...current,
        tiles: nextTiles,
        reshufflesLeft: current.reshufflesLeft - 1,
        selectedTileId: null,
        highlightedTileIds: [],
        overlay: nextHintPair ? null : current.reshufflesLeft - 1 > 0
          ? {
              kind: "deadlock",
              title: "Снова тупик",
              subtitle: "Даже после перемешивания свободной пары пока нет. Можно попробовать ещё раз.",
            }
          : {
              kind: "stuck",
              title: "Тупик",
              subtitle: "После последнего перемешивания свободных совпадений всё ещё нет.",
            },
        message: "Оставшиеся плитки перемешаны по новому solvable-порядку.",
      };
    });
  }

  function handleRestartLevel() {
    setSession(buildNewSession(session.levelConfig.level, session.score));
  }

  function handleNewRun() {
    void clearSavedSession().finally(() => {
      setSession(buildNewSession(1));
    });
  }

  const overlay = session.overlay;

  return (
    <LinearGradient colors={["#111725", "#1e2840", "#342342"]} style={styles.screenFill}>
      <SafeAreaView style={[styles.screenFill, { paddingBottom: Math.max(10, insets.bottom + 6) }]}>
        <StatusBar style="light" />
        <View style={styles.gameHeader}>
          <View>
            <Text style={styles.gameBadge}>{session.levelConfig.badge}</Text>
            <Text style={styles.gameTitle}>Stray Cats Mahjong</Text>
            <Text style={styles.gameSubtitle}>{session.levelConfig.title} · {session.levelConfig.layout.name} · {session.levelConfig.difficultyLabel}</Text>
          </View>
          <ActionButton label="Меню" onPress={handleReturnToMenu} tone="ghost" />
        </View>

        <View style={styles.statusPanel}>
          <View style={styles.statusMetric}>
            <Text style={styles.statusLabel}>Счёт</Text>
            <AnimatedStatNumber value={session.score} style={styles.statusValue} />
          </View>
          <View style={styles.statusMetric}>
            <Text style={styles.statusLabel}>Осталось пар</Text>
            <AnimatedStatNumber value={getRemainingPairCount(session.tiles)} style={styles.statusValue} />
          </View>
          <View style={styles.statusMetric}>
            <Text style={styles.statusLabel}>Плиток</Text>
            <AnimatedStatNumber value={session.levelConfig.tileCount} style={styles.statusValueSmall} />
          </View>
          <View style={styles.statusMetric}>
            <Text style={styles.statusLabel}>Время</Text>
            <Text style={styles.statusValueSmall}>{formatElapsedTime(displayElapsedMs)}</Text>
          </View>
        </View>

        <View style={styles.resourcePanel}>
          <View style={styles.resourceChip}>
            <Text style={styles.resourceChipLabel}>Подсказки</Text>
            <AnimatedStatNumber value={session.hintsLeft} style={styles.resourceChipValue} />
          </View>
          <View style={styles.resourceChip}>
            <Text style={styles.resourceChipLabel}>Перемешивания</Text>
            <AnimatedStatNumber value={session.reshufflesLeft} style={styles.resourceChipValue} />
          </View>
          <View style={styles.resourceChip}>
            <Text style={styles.resourceChipLabel}>Серия</Text>
            <AnimatedStatNumber value={session.bestStreak} style={styles.resourceChipValue} />
          </View>
        </View>

        <View style={styles.boardCard} onLayout={handleBoardLayout}>
          <View style={styles.boardViewport}>
            <View style={[styles.boardSurface, { width: boardMetrics.boardWidth, height: boardMetrics.boardHeight }]}> 
              {session.highlightedTileIds.length === 2 ? <View pointerEvents="none" style={styles.hintBoardWash} /> : null}
              {session.tiles
                .filter((tile) => !tile.removed)
                .sort((left, right) => left.layer - right.layer || left.row - right.row || left.col - right.col)
                .map((tile) => {
                  const covered = isTileCovered(tile, session.tiles);
                  const { left, top } = getTileLayoutPosition(tile, boardMetrics, bounds.maxLayer);
                  const isHintTarget = session.highlightedTileIds.includes(tile.id);
                  const hintModeActive = session.highlightedTileIds.length === 2;

                  return (
                    <View
                      key={tile.id}
                      style={[
                        styles.tileSlot,
                        {
                          left,
                          top,
                          width: boardMetrics.tileWidth + boardMetrics.thickness * 2,
                          height: boardMetrics.tileHeight + boardMetrics.thickness * 2,
                          zIndex: (isHintTarget ? 50000 : 10) + tile.layer * 1000 + tile.row * 20 + (bounds.maxCol - tile.col) * 2,
                          opacity: hintModeActive && !isHintTarget ? 0.28 : 1,
                          transform: isHintTarget ? [{ scale: 1.04 }] : undefined,
                        },
                      ]}
                    >
                      <MahjongTileCard
                        tile={tile}
                        metrics={boardMetrics}
                        selected={session.selectedTileId === tile.id}
                        highlighted={isHintTarget}
                        locked={!freeTileIds.has(tile.id)}
                        covered={covered}
                        onPress={() => handleTilePress(tile.id)}
                      />
                    </View>
                  );
                })}
              {removalGhosts.map((ghost) => (
                <Animated.View
                  key={ghost.key}
                  pointerEvents="none"
                  style={[
                    styles.tileSlot,
                    {
                      left: ghost.left,
                      top: ghost.top,
                      width: boardMetrics.tileWidth + boardMetrics.thickness * 2,
                      height: boardMetrics.tileHeight + boardMetrics.thickness * 2,
                      zIndex: ghost.zIndex,
                      transform: [{ translateX: ghost.translateX }, { translateY: ghost.translateY }, { scale: ghost.scale }],
                    },
                  ]}
                >
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.removalGhostGlow,
                      {
                        opacity: ghost.glowOpacity,
                        transform: [{ scale: ghost.glowScale }],
                      },
                    ]}
                  />
                  <Animated.View style={{ opacity: ghost.tileOpacity }}>
                    <MahjongTileCard
                      tile={ghost.tile}
                      metrics={boardMetrics}
                      selected={false}
                      highlighted={false}
                      locked={false}
                      covered={false}
                      onPress={() => undefined}
                    />
                  </Animated.View>
                  <Animated.View pointerEvents="none" style={[styles.removalDustLayer, { opacity: ghost.dustOpacity }]}> 
                    {ghost.dustParticles.map((particle) => (
                      <Animated.View
                        key={particle.key}
                        style={[
                          styles.removalDustParticle,
                          {
                            left: particle.left,
                            top: particle.top,
                            width: particle.size,
                            height: particle.size,
                            opacity: particle.opacity,
                            transform: [{ translateX: particle.translateX }, { translateY: particle.translateY }, { scale: particle.scale }],
                          },
                        ]}
                      />
                    ))}
                  </Animated.View>
                </Animated.View>
              ))}
            </View>
          </View>
        </View>

        <Text style={styles.helperLine}>{session.message}</Text>

        <View style={styles.actionRow}>
          <ActionButton label="Подсказка" onPress={handleHint} tone="secondary" compact stretch />
          <ActionButton label="Перемешать" onPress={handleReshuffle} tone="secondary" compact stretch />
          <ActionButton label="Заново уровень" onPress={handleRestartLevel} tone="ghost" compact stretch />
        </View>

        {overlay?.kind === "level-complete" ? (
          <View style={styles.overlayRoot}>
            <View style={styles.overlayCard}>
              <Text style={[styles.overlayTitle, styles.overlayTitleCentered]}>{`Уровень ${session.levelConfig.title} завершён`}</Text>
              <Text style={styles.overlayCompletionTime}>{`Время: ${formatElapsedTime(overlay.completionTimeMs)}`}</Text>
              <View style={styles.levelTimesCard}>
                <Text style={styles.levelTimesTitle}>Лучшие прохождения</Text>
                {overlay.bestTimes.map((entry, index) => (
                  <View key={`${entry.completedAt}:${entry.durationMs}:${index}`} style={styles.levelTimesRow}>
                    <Text style={styles.levelTimesRank}>{index + 1}.</Text>
                    <Text style={styles.levelTimesValue}>{formatElapsedTime(entry.durationMs)}</Text>
                    <Text style={styles.levelTimesDate}>{formatCompletionDateTime(entry.completedAt)}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.overlayActions}>
                <ActionButton label="Следующий уровень" onPress={() => startLevel(session.levelConfig.level + 1, session.score)} />
              </View>
            </View>
          </View>
        ) : null}

        {overlay?.kind === "deadlock" ? (
          <OverlayCard
            title={overlay.title}
            subtitle={overlay.subtitle}
            actions={[
              { label: "Перемешать", onPress: handleReshuffle },
              { label: "Переиграть уровень", onPress: handleRestartLevel, tone: "secondary" },
            ]}
          />
        ) : null}

        {overlay?.kind === "stuck" ? (
          <OverlayCard
            title={overlay.title}
            subtitle={overlay.subtitle}
            actions={[
              { label: "Переиграть уровень", onPress: handleRestartLevel },
              { label: "Новая игра", onPress: handleNewRun, tone: "secondary" },
              { label: "Меню", onPress: handleReturnToMenu, tone: "ghost" },
            ]}
          />
        ) : null}
      </SafeAreaView>
    </LinearGradient>
  );
}

export function StrayCatsMahjongApp() {
  const [preview, setPreview] = useState<SavePreview | null>(null);
  const [launchRequest, setLaunchRequest] = useState<MenuLaunchRequest | null>(null);

  useEffect(() => {
    let active = true;

    async function refreshPreview() {
      const savedSession = await loadSavedSession();

      if (active) {
        setPreview(toSavePreview(savedSession));
      }
    }

    void refreshPreview();

    return () => {
      active = false;
    };
  }, [launchRequest]);

  if (!launchRequest) {
    return (
      <MenuScreen
        preview={preview}
        onStartNew={() => setLaunchRequest({ mode: "new", token: Date.now() })}
        onContinue={() => setLaunchRequest({ mode: "continue", token: Date.now() })}
      />
    );
  }

  return <GameScreen key={launchRequest.token} launchMode={launchRequest.mode} onReturnToMenu={() => setLaunchRequest(null)} />;
}

const styles = StyleSheet.create({
  screenFill: {
    flex: 1,
  },
  menuScroll: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 36,
    gap: 16,
  },
  menuEyebrow: {
    color: "#f5cf80",
    fontSize: 11,
    letterSpacing: 2.4,
    fontWeight: "700",
  },
  menuTitle: {
    color: "#fff8ef",
    fontSize: 38,
    lineHeight: 42,
    fontWeight: "900",
    maxWidth: 280,
  },
  menuTitleBlock: {
    alignSelf: "center",
    minWidth: 250,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: "center",
    gap: 2,
  },
  menuTitleSeal: {
    color: "#f5cf80",
    fontSize: 11,
    letterSpacing: 5.2,
    fontWeight: "800",
    marginBottom: 2,
  },
  menuTitleGlyphs: {
    color: "#fff4e4",
    fontSize: 34,
    lineHeight: 35,
    fontWeight: "900",
    letterSpacing: 6,
    textTransform: "uppercase",
  },
  menuTitleGlyphsLarge: {
    color: "#fff4e4",
    fontSize: 28,
    lineHeight: 30,
    fontWeight: "900",
    letterSpacing: 7.5,
    textTransform: "uppercase",
  },
  menuSubtitle: {
    color: "#dde5f1",
    fontSize: 16,
    lineHeight: 23,
    maxWidth: 340,
  },
  heroPanel: {
    borderRadius: 28,
    padding: 18,
    backgroundColor: "rgba(255,255,255,0.09)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    gap: 14,
  },
  heroRow: {
    flexDirection: "row",
    gap: 10,
  },
  heroTilePreview: {
    width: 70,
    height: 82,
    borderRadius: 20,
    padding: 10,
    backgroundColor: "rgba(255,248,239,0.92)",
  },
  heroPanelText: {
    color: "#f4efe8",
    fontSize: 15,
    lineHeight: 21,
  },
  menuActionStack: {
    gap: 10,
  },
  actionButton: {
    minHeight: 52,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  actionButtonCompact: {
    minHeight: 40,
    borderRadius: 14,
    paddingHorizontal: 8,
  },
  actionButtonStretch: {
    flex: 1,
    minWidth: 0,
  },
  actionButton_primary: {
    backgroundColor: "#f7c85f",
  },
  actionButton_secondary: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  actionButton_ghost: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  actionButtonPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.985 }],
  },
  actionButtonText: {
    color: "#1d2230",
    fontSize: 16,
    fontWeight: "800",
  },
  actionButtonTextCompact: {
    fontSize: 13,
  },
  actionButtonTextGhost: {
    color: "#f2f2f5",
  },
  previewCard: {
    borderRadius: 20,
    padding: 16,
    backgroundColor: "rgba(18, 23, 37, 0.48)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    gap: 6,
  },
  previewTitle: {
    color: "#fff7ea",
    fontSize: 18,
    fontWeight: "800",
  },
  previewLine: {
    color: "#d7e0eb",
    fontSize: 14,
  },
  ruleGrid: {
    gap: 12,
  },
  ruleCard: {
    borderRadius: 22,
    padding: 16,
    backgroundColor: "rgba(255,255,255,0.08)",
    gap: 8,
  },
  ruleTitle: {
    color: "#fff8ef",
    fontSize: 17,
    fontWeight: "800",
  },
  ruleText: {
    color: "#d8e0ea",
    fontSize: 14,
    lineHeight: 20,
  },
  gameHeader: {
    paddingHorizontal: 16,
    paddingTop: 4,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  gameBadge: {
    color: "#f0bf58",
    fontSize: 10,
    letterSpacing: 2,
    fontWeight: "800",
    marginBottom: 2,
  },
  gameTitle: {
    color: "#fff7eb",
    fontSize: 25,
    fontWeight: "900",
  },
  gameSubtitle: {
    color: "#d7dfeb",
    fontSize: 12,
    marginTop: 0,
  },
  statusPanel: {
    marginTop: 8,
    marginHorizontal: 16,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.08)",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  statusMetric: {
    flex: 1,
    gap: 2,
  },
  statusLabel: {
    color: "#afbdd0",
    fontSize: 11,
    fontWeight: "700",
  },
  statusValue: {
    color: "#fff7eb",
    fontSize: 19,
    fontWeight: "900",
  },
  statusValueSmall: {
    color: "#fff7eb",
    fontSize: 16,
    fontWeight: "800",
  },
  resourcePanel: {
    marginHorizontal: 16,
    marginTop: 6,
    flexDirection: "row",
    gap: 6,
  },
  resourceChip: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: "rgba(8, 12, 22, 0.34)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    gap: 2,
  },
  resourceChipLabel: {
    color: "#aeb9ca",
    fontSize: 11,
    fontWeight: "700",
  },
  resourceChipValue: {
    color: "#fff7ec",
    fontSize: 16,
    fontWeight: "900",
  },
  boardCard: {
    marginHorizontal: 12,
    marginTop: 10,
    flex: 1,
    borderRadius: 28,
    backgroundColor: "rgba(247, 245, 240, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
    minHeight: Math.min(520, Math.round(SCREEN_HEIGHT * 0.62)),
  },
  boardViewport: {
    flex: 1,
    paddingHorizontal: 6,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  boardSurface: {
    borderRadius: 8,
    backgroundColor: "#27324a",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  hintBoardWash: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(7, 14, 22, 0.18)",
  },
  tileSlot: {
    position: "absolute",
  },
  tilePressable: {
    position: "relative",
  },
  tilePressed: {
    transform: [{ translateY: 1 }],
  },
  tileLocked: {
    opacity: 1,
  },
  tileShell: {
    position: "absolute",
  },
  tileSelected: {
    borderColor: "#ffd66a",
    shadowColor: "#ffd66a",
    shadowOpacity: 0.45,
    shadowRadius: 10,
  },
  tileHighlighted: {
    borderColor: "#9fe7ff",
    shadowColor: "#9fe7ff",
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  tileArtFrame: {
    position: "absolute",
    backgroundColor: "transparent",
    overflow: "hidden",
  },
  tileIconStack: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tileIconStackCorner: {
    justifyContent: "flex-start",
  },
  tileBreedArtWrap: {
    width: "100%",
    flex: 1,
    minHeight: 0,
  },
  tileBreedArtWrapCorner: {
    flex: 0,
    width: "100%",
    height: "70%",
  },
  tileBreedGlyph: {
    marginTop: 1,
    fontSize: 15,
    lineHeight: 16,
    fontWeight: "700",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  tileBreedGlyphCorner: {
    marginTop: -1,
    fontSize: 7,
    lineHeight: 8,
    letterSpacing: 0,
  },
  tileIconOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  tileCornerBadge: {
    position: "absolute",
    opacity: 0.88,
  },
  tileCornerBadgeTopRight: {
    transform: [{ scaleX: -1 }],
  },
  tileCornerBadgeBottomRight: {
    transform: [{ rotate: "180deg" }],
  },
  tileCornerBadgeBottomLeft: {
    transform: [{ scaleY: -1 }],
  },
  actionRow: {
    marginTop: 6,
    marginHorizontal: 16,
    flexDirection: "row",
    gap: 6,
  },
  helperLine: {
    marginTop: 6,
    marginHorizontal: 18,
    minHeight: 18,
    color: "#d4ddec",
    fontSize: 12,
    lineHeight: 16,
  },
  removalDustLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: "visible",
  },
  removalDustParticle: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "rgba(247, 238, 219, 0.76)",
    shadowColor: "#f5ead1",
    shadowOpacity: 0.12,
    shadowRadius: 3,
  },
  removalGhostGlow: {
    position: "absolute",
    left: "12%",
    top: "10%",
    width: "76%",
    height: "72%",
    borderRadius: 999,
    backgroundColor: "rgba(255, 242, 199, 0.95)",
    shadowColor: "#fff3c2",
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 7,
  },
  overlayRoot: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(7, 11, 20, 0.72)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  overlayCard: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 28,
    padding: 22,
    backgroundColor: "#f7efe5",
    gap: 12,
  },
  overlayTitle: {
    color: "#25263a",
    fontSize: 28,
    fontWeight: "900",
  },
  overlayTitleCentered: {
    textAlign: "center",
  },
  overlayCompletionTime: {
    color: "#4d5773",
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },
  overlaySubtitle: {
    color: "#4f536d",
    fontSize: 15,
    lineHeight: 22,
  },
  levelTimesCard: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "rgba(34, 40, 58, 0.06)",
    gap: 8,
  },
  levelTimesTitle: {
    color: "#394058",
    fontSize: 13,
    fontWeight: "800",
    textAlign: "center",
  },
  levelTimesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  levelTimesRank: {
    width: 18,
    color: "#5b6278",
    fontSize: 13,
    fontWeight: "800",
  },
  levelTimesValue: {
    minWidth: 48,
    color: "#22283a",
    fontSize: 15,
    fontWeight: "900",
  },
  levelTimesDate: {
    flex: 1,
    textAlign: "right",
    color: "#5f677c",
    fontSize: 12,
    fontWeight: "700",
  },
  overlayActions: {
    gap: 8,
    marginTop: 4,
  },
});