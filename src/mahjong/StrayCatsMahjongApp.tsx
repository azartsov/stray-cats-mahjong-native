import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Application from "expo-application";
import Constants from "expo-constants";
import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import {
  Animated,
  AppState,
  BackHandler,
  Dimensions,
  Easing,
  LayoutChangeEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  Vibration,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Circle, Defs, Ellipse, G, LinearGradient as SvgLinearGradient, Mask, Path, Rect, Stop, Svg, Text as SvgText } from "react-native-svg";
import { SvgXml } from "react-native-svg";

import { getCatSpriteXml } from "../assets/cat-sprites";
import {
  applyRandomGaps,
  createSolvableDeal,
  findHintPair,
  getFreeTiles,
  getLayoutBounds,
  getLevelConfig,
  getLevelGroupIndex,
  getLevelGroupSymbolFaceId,
  getLevelRangeForGroup,
  getPairScore,
  getRemainingPairCount,
  getRemainingTileCount,
  getTileFace,
  getSlotKey,
  isSlotCovered,
  isBoardCleared,
  isTileFree,
  LEVEL_GROUP_COUNT,
  LEVELS_PER_GROUP,
  removeMatchingPair,
  reshuffleRemainingTiles,
  type LevelConfig,
  type MahjongFaceId,
  type MahjongTile,
  type TileFace,
} from "./game";

const AnimatedSvg = Animated.createAnimatedComponent(Svg);

const SAVE_KEY = "stray-cats-mahjong-native:save:v2";
const LEVEL_TIMES_KEY = "stray-cats-mahjong-native:level-times:v1";
const MUSIC_MUTE_KEY = "stray-cats-mahjong-native:music-muted:v1";
const BOARD_BACKGROUND_THEME_KEY = "stray-cats-mahjong-native:board-background-theme:v1";
const MUSIC_FADE_IN_MS = 480;
const MUSIC_FADE_IN_STEPS = 12;
const CLEAR_SOUND_VOLUME = 0.24;
const SCREEN_WIDTH = Dimensions.get("window").width;
const SCREEN_HEIGHT = Dimensions.get("window").height;
const BOARD_INNER_PADDING = 1;
const BOARD_VIEWPORT_PADDING = 0;
const BOARD_FALLBACK_HEIGHT = Math.min(720, Math.round(SCREEN_HEIGHT * 0.68));
const TILE_ASPECT_RATIO = 1.52;
const TILE_STEP_X_RATIO = 1;
const TILE_STEP_Y_RATIO = 1;
const TILE_LAYER_SHIFT_RATIO = 0;
const TILE_LAYER_LIFT_RATIO = 0;
const MIN_TILE_WIDTH = 22;
const MAX_TILE_WIDTH = 84;
const TILE_NEUTRAL_LINE = "#75726d";
const MAX_PROGRESS_ZOOM_BOOST = 0.16;
const BOARD_HORIZONTAL_SAFE_GUTTER = 4;

type BoardBackgroundThemeId = "bamboo" | "sakura" | "pond";

const DEFAULT_BOARD_BACKGROUND_THEME: BoardBackgroundThemeId = "bamboo";
const BOARD_BACKGROUND_THEME_ORDER: BoardBackgroundThemeId[] = ["bamboo", "sakura", "pond"];
const BOARD_BACKGROUND_THEMES: Record<BoardBackgroundThemeId, {
  label: string;
  rootColor: string;
  screenWash: string;
  surfaceGlow: string;
  gradientStops: [string, string, string];
  veilColor: string;
  patternStroke: string;
  ornamentPrimary: string;
  ornamentSecondary: string;
  iconAccent: string;
}> = {
  bamboo: {
    label: "Бамбук",
    rootColor: "#ccd5cb",
    screenWash: "rgba(78, 93, 88, 0.22)",
    surfaceGlow: "rgba(250,247,238,0.22)",
    gradientStops: ["#dfe5dd", "#ccd5cb", "#bcc8bf"],
    veilColor: "rgba(250,247,238,0.22)",
    patternStroke: "rgba(114,132,121,0.10)",
    ornamentPrimary: "rgba(92,128,98,0.14)",
    ornamentSecondary: "rgba(80,96,88,0.10)",
    iconAccent: "#8ba48f",
  },
  sakura: {
    label: "Сакура",
    rootColor: "#e7d7d0",
    screenWash: "rgba(105, 81, 78, 0.18)",
    surfaceGlow: "rgba(255,248,242,0.30)",
    gradientStops: ["#f4e8e3", "#e7d7d0", "#d9c2bc"],
    veilColor: "rgba(255,248,242,0.26)",
    patternStroke: "rgba(146,119,116,0.09)",
    ornamentPrimary: "rgba(153,110,119,0.16)",
    ornamentSecondary: "rgba(188,136,150,0.18)",
    iconAccent: "#c58b9a",
  },
  pond: {
    label: "Пруд",
    rootColor: "#d6e1df",
    screenWash: "rgba(67, 90, 94, 0.18)",
    surfaceGlow: "rgba(245,251,249,0.28)",
    gradientStops: ["#e7f0ee", "#d6e1df", "#c1cfce"],
    veilColor: "rgba(245,251,249,0.24)",
    patternStroke: "rgba(92,116,118,0.10)",
    ornamentPrimary: "rgba(74,121,111,0.16)",
    ornamentSecondary: "rgba(108,145,141,0.18)",
    iconAccent: "#6faaa0",
  },
};

function getGameMusicSourceForTheme(themeId: BoardBackgroundThemeId): number {
  switch (themeId) {
    case "sakura":
      return require("../../assets/audio/music-in-game-2.m4a");
    case "pond":
      return require("../../assets/audio/music-in-game-3.m4a");
    case "bamboo":
    default:
      return require("../../assets/audio/music-in-game.m4a");
  }
}

let cachedMusicMutedPreference: boolean | null = null;
let cachedMusicMutedPreferencePromise: Promise<boolean> | null = null;
let cachedBoardBackgroundThemePreference: BoardBackgroundThemeId | null = null;
let cachedBoardBackgroundThemePreferencePromise: Promise<BoardBackgroundThemeId> | null = null;

function loadMusicMutedPreference() {
  if (cachedMusicMutedPreference !== null) {
    return Promise.resolve(cachedMusicMutedPreference);
  }

  if (!cachedMusicMutedPreferencePromise) {
    cachedMusicMutedPreferencePromise = AsyncStorage.getItem(MUSIC_MUTE_KEY)
      .then((value) => {
        const muted = value === "1";
        cachedMusicMutedPreference = muted;
        return muted;
      })
      .catch(() => {
        cachedMusicMutedPreference = false;
        return false;
      })
      .finally(() => {
        cachedMusicMutedPreferencePromise = null;
      });
  }

  return cachedMusicMutedPreferencePromise;
}

function persistMusicMutedPreference(nextMuted: boolean) {
  cachedMusicMutedPreference = nextMuted;
  cachedMusicMutedPreferencePromise = null;
  return AsyncStorage.setItem(MUSIC_MUTE_KEY, nextMuted ? "1" : "0");
}

function isBoardBackgroundThemeId(value: string | null): value is BoardBackgroundThemeId {
  return value !== null && BOARD_BACKGROUND_THEME_ORDER.includes(value as BoardBackgroundThemeId);
}

function loadBoardBackgroundThemePreference() {
  if (cachedBoardBackgroundThemePreference !== null) {
    return Promise.resolve(cachedBoardBackgroundThemePreference);
  }

  if (!cachedBoardBackgroundThemePreferencePromise) {
    cachedBoardBackgroundThemePreferencePromise = AsyncStorage.getItem(BOARD_BACKGROUND_THEME_KEY)
      .then((value) => {
        const nextTheme = isBoardBackgroundThemeId(value) ? value : DEFAULT_BOARD_BACKGROUND_THEME;
        cachedBoardBackgroundThemePreference = nextTheme;
        return nextTheme;
      })
      .catch(() => {
        cachedBoardBackgroundThemePreference = DEFAULT_BOARD_BACKGROUND_THEME;
        return DEFAULT_BOARD_BACKGROUND_THEME;
      })
      .finally(() => {
        cachedBoardBackgroundThemePreferencePromise = null;
      });
  }

  return cachedBoardBackgroundThemePreferencePromise;
}

function persistBoardBackgroundThemePreference(nextTheme: BoardBackgroundThemeId) {
  cachedBoardBackgroundThemePreference = nextTheme;
  cachedBoardBackgroundThemePreferencePromise = null;
  return AsyncStorage.setItem(BOARD_BACKGROUND_THEME_KEY, nextTheme);
}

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

  if (breedId === "persian") {
    return (
      <Svg viewBox="0 0 100 100">
        <Path d="M34 35c7-6 18-9 32-9s25 3 32 9" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
        <Path d="M31 71c7 7 15 11 19 11 5 0 13-4 19-11" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
        <Path d="M69 71c7 7 15 11 19 11" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
      </Svg>
    );
  }

  if (breedId === "maineCoon") {
    return (
      <Svg viewBox="0 0 100 100">
        <Path d="M36 24l5 8" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
        <Path d="M64 24l-5 8" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
        <Path d="M31 73c8 7 15 10 19 10 5 0 12-3 19-10" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
        <Path d="M52 30c5 0 10 2 14 5" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
      </Svg>
    );
  }

  if (breedId === "norwegianForest") {
    return (
      <Svg viewBox="0 0 100 100">
        <Path d="M34 28c5 5 10 8 16 8" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
        <Path d="M66 28c-5 5-10 8-16 8" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
        <Path d="M30 74c8 6 16 9 20 9 4 0 12-3 20-9" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
      </Svg>
    );
  }

  if (breedId === "burmese") {
    return (
      <Svg viewBox="0 0 100 100">
        <Path d="M39 32c6-4 16-4 22 0" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
        <Path d="M34 68c6-6 12-9 16-9s10 3 16 9" stroke={lineColor} strokeWidth="4" strokeLinecap="round" />
        <Circle cx="50" cy="47" r="5.5" fill="none" stroke={lineColor} strokeWidth="3.2" />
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
    case "persian":
      return "斯";
    case "maineCoon":
      return "库";
    case "norwegianForest":
      return "森";
    case "burmese":
      return "缅";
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

function getFaceGlyph(face: TileFace): string {
  if (face.kind === "breed" && face.breedId) {
    return getBreedGlyph(face.breedId);
  }

  switch (face.id) {
    case "yarnBall":
      return "糸";
    case "fishBone":
      return "骨";
    case "milkBottle":
      return "乳";
    case "pawPrint":
      return "爪";
    case "bell":
      return "鈴";
    case "moonCat":
      return "";
  }

  return face.shortName;
}

type SavePreview = {
  level: number;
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
  recordBadgeProgress?: number;
  recordImprovementAward?: number;
};

type LevelBestTimes = Record<string, LevelBestTimeEntry[]>;

type MenuLaunchRequest = {
  mode: "new" | "continue" | "level";
  level?: number;
  token: number;
};

type OverlayState =
  | {
      kind: "level-complete";
      title: string;
      subtitle: string;
      completionTimeMs: number;
      currentCompletionAt: number;
      bestTimes: LevelBestTimeEntry[];
    }
  | {
      kind: "all-levels-complete";
      title: string;
      subtitle: string;
      completionTimeMs: number;
      currentCompletionAt: number;
      bestTimes: LevelBestTimeEntry[];
    }
  | {
      kind: "deadlock";
      title: string;
      subtitle: string;
      autoDetected?: boolean;
    }
  | {
      kind: "stuck";
      title: string;
      subtitle: string;
      autoDetected?: boolean;
    }
  | {
      kind: "confirm-reshuffle";
      title: string;
      subtitle: string;
    }
  | {
      kind: "confirm-restart";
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
  undoSnapshot: UndoSnapshot | null;
  loaded: boolean;
};

type UndoSnapshot = Pick<SessionState, "tiles" | "score" | "removedPairs" | "streak" | "bestStreak" | "levelStartedAt" | "levelElapsedMs">;

type BoardMetrics = {
  padding: number;
  tileWidth: number;
  tileHeight: number;
  thickness: number;
  shellWidth: number;
  shellHeight: number;
  maxVisibleFrontDepth: number;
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
  color: string;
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
  collisionFlash: Animated.Value;
};

type LayoutBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type HintRewardFlight = {
  key: string;
  label: string;
  left: number;
  top: number;
  opacity: Animated.Value;
  scale: Animated.Value;
  translateX: Animated.Value;
  translateY: Animated.Value;
};

type BoardWarningNotice = {
  overlay: Extract<OverlayState, { kind: "deadlock" | "stuck" }>;
  message: string;
  autoDetected?: boolean;
};

function isTileCovered(tile: MahjongTile, tiles: MahjongTile[]): boolean {
  return isSlotCovered(
    tile,
    tiles.filter((candidate) => candidate.id !== tile.id && !candidate.removed),
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function getVisibleStackFaceDepth(
  tile: Pick<MahjongTile, "row" | "col" | "layer">,
  activeTileSlotKeys: Set<string>,
  direction: "right" | "bottom",
) {
  let visibleDepth = 1;

  for (let layer = tile.layer - 1; layer >= 0; layer -= 1) {
    const supportingSlotKey = getSlotKey({ ...tile, layer });

    if (!activeTileSlotKeys.has(supportingSlotKey)) {
      break;
    }

    const neighborSlotKey = direction === "right"
      ? getSlotKey({ ...tile, layer, col: tile.col + 1 })
      : getSlotKey({ ...tile, layer, row: tile.row + 1 });

    if (activeTileSlotKeys.has(neighborSlotKey)) {
      break;
    }

    visibleDepth += 1;
  }

  return visibleDepth;
}

function getFrontRightCornerTrimStartFraction(
  tile: Pick<MahjongTile, "row" | "col" | "layer">,
  activeTileSlotKeys: Set<string>,
) {
  let visibleCornerDepth = 0;
  let trimStartLayerIndex: number | null = null;

  for (let layer = tile.layer; layer >= 0; layer -= 1) {
    if (layer !== tile.layer && !activeTileSlotKeys.has(getSlotKey({ ...tile, layer }))) {
      break;
    }

    const hasRightNeighbor = activeTileSlotKeys.has(getSlotKey({ ...tile, layer, col: tile.col + 1 }));
    const hasBottomNeighbor = activeTileSlotKeys.has(getSlotKey({ ...tile, layer, row: tile.row + 1 }));

    if (hasRightNeighbor || hasBottomNeighbor) {
      break;
    }

    visibleCornerDepth += 1;

    if (
      trimStartLayerIndex === null
      && activeTileSlotKeys.has(getSlotKey({ ...tile, layer, row: tile.row + 1, col: tile.col + 1 }))
    ) {
      trimStartLayerIndex = visibleCornerDepth - 1;
    }
  }

  if (trimStartLayerIndex === null || visibleCornerDepth <= 0) {
    return null;
  }

  return trimStartLayerIndex / visibleCornerDepth;
}

function getTileDepth(thickness: number) {
  return {
    depthX: Math.max(5, Math.round(thickness * 1.42)),
    depthY: Math.max(5, Math.round(thickness * 2.04)),
  };
}

function getTileFrontFaceHeight(depthY: number) {
  return depthY;
}

function getTileShellSize(
  metrics: Pick<BoardMetrics, "tileWidth" | "tileHeight" | "thickness">,
  maxVisibleFrontDepth = 1,
) {
  void maxVisibleFrontDepth;
  const { depthX, depthY } = getTileDepth(metrics.thickness);
  const frontFaceHeight = getTileFrontFaceHeight(depthY);

  return {
    depthX,
    depthY,
    shellWidth: metrics.tileWidth + depthX,
    shellHeight: metrics.tileHeight + frontFaceHeight,
  };
}

function getVisualLayerOffset(thickness: number) {
  const { depthX, depthY } = getTileDepth(thickness);

  return {
    layerShift: depthX,
    layerLift: depthY,
  };
}

function getTileLayoutPosition(
  tile: Pick<MahjongTile, "col" | "row" | "layer">,
  metrics: BoardMetrics,
  bounds: { minCol: number; maxLayer: number; minRow: number },
) {
  return {
    // Layers share the same top-face footprint so upper tiles fully rest on the tile below.
    left: metrics.padding + (tile.col - bounds.minCol) * metrics.stepX + (bounds.maxLayer - tile.layer) * metrics.layerShift,
    top: metrics.padding + (tile.row - bounds.minRow) * metrics.stepY + (bounds.maxLayer - tile.layer) * metrics.layerLift,
  };
}

function getBoardFootprint(
  bounds: { minCol: number; maxCol: number; maxLayer: number; minRow: number; maxRow: number },
  tileWidth: number,
) {
  const spanCols = Math.max(0, bounds.maxCol - bounds.minCol);
  const spanRows = Math.max(0, bounds.maxRow - bounds.minRow);
  const tileHeight = tileWidth * TILE_ASPECT_RATIO;
  const thickness = Math.max(3, Math.round(tileWidth * 0.10));
  const maxVisibleFrontDepth = Math.min(4, Math.max(1, bounds.maxLayer + 1));
  const { shellWidth, shellHeight } = getTileShellSize({ tileWidth, tileHeight, thickness }, maxVisibleFrontDepth);
  const stepX = tileWidth * TILE_STEP_X_RATIO;
  const stepY = tileHeight * TILE_STEP_Y_RATIO;
  const { layerShift, layerLift } = getVisualLayerOffset(thickness);
  const boardWidth = BOARD_INNER_PADDING * 2 + spanCols * stepX + shellWidth + bounds.maxLayer * layerShift;
  const boardHeight = BOARD_INNER_PADDING * 2 + spanRows * stepY + shellHeight + bounds.maxLayer * layerLift;

  return {
    tileHeight,
    thickness,
    shellWidth,
    shellHeight,
    maxVisibleFrontDepth,
    stepX,
    stepY,
    layerShift,
    layerLift,
    boardWidth,
    boardHeight,
  };
}

function getMaxFittingTileWidth(
  bounds: { minCol: number; maxCol: number; maxLayer: number; minRow: number; maxRow: number },
  availableWidth: number,
  availableHeight: number,
) {
  let low = 0;
  let high = MAX_TILE_WIDTH;

  for (let i = 0; i < 20; i += 1) {
    const mid = (low + high) / 2;
    const footprint = getBoardFootprint(bounds, mid);

    if (footprint.boardWidth <= availableWidth && footprint.boardHeight <= availableHeight) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return low;
}

function buildSparkleParticles(key: string, metrics: BoardMetrics, color: string): RemovalDustParticle[] {
  const cx = metrics.shellWidth / 2;
  const cy = metrics.shellHeight / 2;
  const count = 30;

  return Array.from({ length: count }, (_, i) => ({
    key: `${key}:spark:${i}`,
    size: 2 + (i % 3),
    left: cx,
    top: cy,
    color,
    opacity: new Animated.Value(0),
    scale: new Animated.Value(0.3),
    translateX: new Animated.Value(0),
    translateY: new Animated.Value(0),
  }));
}

function getBoardMetrics(
  bounds: { minCol: number; maxCol: number; maxLayer: number; minRow: number; maxRow: number },
  viewportWidth: number,
  viewportHeight: number,
  progress = 0,
): BoardMetrics {
  const availableWidth = Math.max(1, viewportWidth - BOARD_VIEWPORT_PADDING * 2 - BOARD_HORIZONTAL_SAFE_GUTTER * 2);
  const availableHeight = Math.max(1, viewportHeight - BOARD_VIEWPORT_PADDING * 2 - BOARD_INNER_PADDING * 2);
  const fitTileWidth = getMaxFittingTileWidth(bounds, availableWidth, availableHeight);
  const zoomBoost = 1 + progress * MAX_PROGRESS_ZOOM_BOOST;
  const tileWidth = Math.min(Math.max(fitTileWidth * zoomBoost, 0), fitTileWidth, MAX_TILE_WIDTH);
  const {
    tileHeight,
    thickness,
    shellWidth,
    shellHeight,
    maxVisibleFrontDepth,
    stepX,
    stepY,
    layerShift,
    layerLift,
    boardWidth,
    boardHeight,
  } = getBoardFootprint(bounds, tileWidth);

  return {
    padding: BOARD_INNER_PADDING,
    tileWidth,
    tileHeight,
    thickness,
    shellWidth,
    shellHeight,
    maxVisibleFrontDepth,
    stepX,
    stepY,
    layerShift,
    layerLift,
    boardWidth,
    boardHeight,
    borderRadius: Math.max(5, Math.round(tileWidth * 0.14)),
    artPadding: Math.max(3, Math.round(tileWidth * 0.07)),
  };
}

function buildNewSession(level: number, carryScore = 0): SessionState {
  const levelConfig = getLevelConfig(level);
  const maxLayer = Math.max(...levelConfig.layout.slots.map((s) => s.layer));
  const layout = maxLayer > 0 ? applyRandomGaps(levelConfig.layout, 0.24) : levelConfig.layout;
  const adjustedConfig = layout !== levelConfig.layout
    ? { ...levelConfig, layout, tileCount: Math.min(levelConfig.tileCount, layout.slots.length) }
    : levelConfig;

  return {
    levelConfig: adjustedConfig,
    tiles: createSolvableDeal(adjustedConfig),
    score: carryScore,
    removedPairs: 0,
    hintsLeft: adjustedConfig.hints,
    reshufflesLeft: adjustedConfig.reshuffles,
    streak: 0,
    bestStreak: 0,
    levelStartedAt: Date.now(),
    levelElapsedMs: 0,
    selectedTileId: null,
    highlightedTileIds: [],
    overlay: null,
    message: `Старт уровня: ${adjustedConfig.layout.name}, ${adjustedConfig.tileCount} плиток.`,
    undoSnapshot: null,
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

  return normalizeLevelBestTimeEntries([...(levelBestTimes[levelKey] ?? []), entry]);
}

function normalizeLevelBestTimeEntries(entries: LevelBestTimeEntry[]): LevelBestTimeEntry[] {
  const chronologicalEntries = [...entries].sort((left, right) => left.completedAt - right.completedAt || left.durationMs - right.durationMs);
  let bestDurationMs = Number.POSITIVE_INFINITY;
  let badgeProgress = 0;

  const normalizedEntries = chronologicalEntries.map((entry, index) => {
    const savedProgress = typeof entry.recordBadgeProgress === "number"
      ? Math.max(0, Math.min(3, Math.round(entry.recordBadgeProgress)))
      : null;

    if (savedProgress !== null) {
      badgeProgress = Math.max(badgeProgress, savedProgress);
    } else if (index > 0 && entry.durationMs < bestDurationMs) {
      badgeProgress = Math.min(3, badgeProgress + 1);
    }

    bestDurationMs = Math.min(bestDurationMs, entry.durationMs);

    return {
      ...entry,
      recordBadgeProgress: badgeProgress,
    } satisfies LevelBestTimeEntry;
  });

  return normalizedEntries
    .sort((left, right) => left.durationMs - right.durationMs || right.completedAt - left.completedAt)
    .filter((entry, index, list) => index === 0 || entry.durationMs !== list[index - 1].durationMs || entry.completedAt !== list[index - 1].completedAt)
    .slice(0, 3);
}

function mergeLoadedLevelBestTimes(current: LevelBestTimes, incoming: LevelBestTimes): LevelBestTimes {
  const merged: LevelBestTimes = { ...current };

  for (const [levelKey, entries] of Object.entries(incoming)) {
    const level = Number(levelKey);

    if (!Number.isFinite(level) || entries.length === 0) {
      continue;
    }

    merged[levelKey] = normalizeLevelBestTimeEntries([...(merged[levelKey] ?? []), ...entries]);
  }

  return merged;
}

function getLevelRecordBadgeProgress(entries: LevelBestTimeEntry[] | undefined): number {
  if (!entries || entries.length === 0) {
    return 0;
  }

  return entries.reduce((bestProgress, entry) => Math.max(bestProgress, entry.recordBadgeProgress ?? 0), 0);
}

function getNextRecordImprovementAward(entries: LevelBestTimeEntry[] | undefined, durationMs: number): number | null {
  if (!entries || entries.length === 0) {
    return null;
  }

  const currentBestDurationMs = entries.reduce((bestDuration, entry) => Math.min(bestDuration, entry.durationMs), Number.POSITIVE_INFINITY);

  if (!Number.isFinite(currentBestDurationMs) || durationMs >= currentBestDurationMs) {
    return null;
  }

  return Math.min(3, getLevelRecordBadgeProgress(entries) + 1);
}

function getLevelRecordBadgeLabel(progress: number): string {
  if (progress <= 0) {
    return "";
  }

  if (progress >= 3) {
    return "";
  }

  return "★".repeat(progress);
}

function getRecordImprovementText(progress: number | null | undefined): string | null {
  switch (progress) {
    case 1:
      return "Первое улучшение рекорда уровня";
    case 2:
      return "Второе улучшение рекорда уровня";
    case 3:
      return "Третье улучшение рекорда уровня";
    default:
      return null;
  }
}

function getRecordImprovementIcon(progress: number | null | undefined): string {
  return progress && progress >= 3 ? "" : "★";
}

function ThreePointCrown({ size, fill, stroke }: { size: number; fill: string; stroke: string }) {
  const height = Math.round(size * 0.72);

  return (
    <Svg width={size} height={height} viewBox="0 0 64 46">
      <Path
        d="M8 34 14 14 27 27 32 8 37 27 50 14 56 34"
        fill="none"
        stroke={stroke}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M8 34 14 14 27 27 32 8 37 27 50 14 56 34 48 34 42 22 32 34 22 22 16 34Z"
        fill={fill}
        opacity="0.9"
      />
      <Rect x="10" y="34" width="44" height="8" rx="3" fill={fill} stroke={stroke} strokeWidth="3" />
      <Circle cx="14" cy="14" r="3" fill={stroke} />
      <Circle cx="32" cy="8" r="3.2" fill={stroke} />
      <Circle cx="50" cy="14" r="3" fill={stroke} />
    </Svg>
  );
}

function toSavePreview(savedSession: SavedSession | null): SavePreview | null {
  if (!savedSession) {
    return null;
  }

  return {
    level: savedSession.level,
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
      if (parsed.tiles.every((tile) => tile.removed)) {
        await AsyncStorage.removeItem(SAVE_KEY);
        return null;
      }

      return parsed;
    }

    if (parsed?.version === 1) {
      if (parsed.tiles.every((tile) => tile.removed)) {
        await AsyncStorage.removeItem(SAVE_KEY);
        return null;
      }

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
  if (isBoardCleared(session.tiles)) {
    await AsyncStorage.removeItem(SAVE_KEY);
    return;
  }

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

async function clearLevelBestTimes() {
  await AsyncStorage.removeItem(LEVEL_TIMES_KEY);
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

function getHighestCompletedLevel(levelBestTimes: LevelBestTimes): number {
  return Object.entries(levelBestTimes).reduce((highestLevel, [levelKey, entries]) => {
    const level = Number(levelKey);

    if (!Number.isFinite(level) || entries.length === 0) {
      return highestLevel;
    }

    return Math.max(highestLevel, level);
  }, 0);
}

function getUnlockedLevel(preview: SavePreview | null, levelBestTimes: LevelBestTimes): number {
  const highestCompletedLevel = getHighestCompletedLevel(levelBestTimes);
  return Math.max(1, highestCompletedLevel + 1, preview?.level ?? 1);
}

function getVisibleGroupCount() {
  return LEVEL_GROUP_COUNT;
}

function ActionButton({
  label,
  onPress,
  tone = "primary",
  compact = false,
  stretch = false,
  icon,
  footer,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  tone?: "primary" | "secondary" | "ghost";
  compact?: boolean;
  stretch?: boolean;
  icon?: ReactNode;
  footer?: ReactNode;
  disabled?: boolean;
}) {
  const isHudIconButton = compact && Boolean(icon);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        styles[`actionButton_${tone}`],
        compact ? styles.actionButtonCompact : null,
        stretch ? styles.actionButtonStretch : null,
        icon ? styles.actionButtonIconOnly : null,
        isHudIconButton ? styles.actionButtonHud : null,
        isHudIconButton && tone === "ghost" ? styles.actionButtonHudGhost : null,
        disabled ? styles.actionButtonDisabled : null,
        pressed ? styles.actionButtonPressed : null,
      ]}
    >
      {icon ? (
        <View style={[styles.actionButtonIconStack, footer ? styles.actionButtonIconStackWithFooter : null]}>
          <View style={[styles.actionButtonIconWrap, isHudIconButton ? styles.actionButtonIconWrapHud : null]}>{icon}</View>
          {footer ? <View style={styles.actionButtonFooter}>{footer}</View> : null}
        </View>
      ) : (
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
      )}
    </Pressable>
  );
}

function GameActionIcon({ kind, tone = "secondary", disabled = false }: { kind: "hint" | "reshuffle" | "restart" | "undo"; tone?: "secondary" | "ghost"; disabled?: boolean }) {
  const stroke = disabled ? "rgba(220,224,232,0.34)" : tone === "ghost" ? "#f3f4f7" : "#f6f0e4";
  const accent = disabled ? "rgba(159,168,184,0.3)" : tone === "ghost" ? "#ffd975" : "#f7c85f";

  switch (kind) {
    case "hint":
      return (
        <Svg width={22} height={22} viewBox="0 0 22 22">
          <Path d="M8.2 13.7h5.6M8.8 16.8h4.4" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <Path d="M11 3.2a5 5 0 0 1 3.7 8.4c-.9.95-1.5 1.7-1.7 2.6H9c-.17-.92-.75-1.67-1.68-2.63A5 5 0 0 1 11 3.2Z" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <Circle cx="11" cy="18.6" r="1.25" fill={accent} />
        </Svg>
      );
    case "reshuffle":
      return (
        <Svg width={22} height={22} viewBox="0 0 22 22">
          <Path d="M4 6.2h5.1c2.1 0 3.5.6 4.9 2.2l.7.8" stroke={stroke} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M13.7 5.2 18 5.4l-.2 4.3" stroke={accent} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M18 15.8h-5.1c-2.1 0-3.5-.6-4.9-2.2l-.7-.8" stroke={stroke} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M8.3 16.8 4 16.6l.2-4.3" stroke={accent} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case "restart":
      return (
        <Svg width={22} height={22} viewBox="0 0 22 22">
          <Path d="M6.2 8.4a5.8 5.8 0 1 1-.3 5.7" stroke={stroke} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <Path d="M6.5 3.9 3.6 7l4.1 1.3" stroke={accent} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case "undo":
      return (
        <Svg width={22} height={22} viewBox="0 0 22 22">
          <Path d="M8.2 7.1H14a4.2 4.2 0 1 1 0 8.4H7.2" stroke={stroke} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M8.5 3.9 4 7.3l4.5 3.3" stroke={accent} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
  }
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

function TileArtGraphic({ face }: { face: TileFace }) {
  if (face.kind === "breed" && face.breedId) {
    return <SvgXml xml={getCatLineArtXml(face.breedId, face.lineColor)} width="100%" height="100%" />;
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

  if (face.id === "moonCat") {
    return (
      <View style={styles.tileIconOverlay}>
        <View style={styles.moonCatSpriteWrap}>
          <SvgXml xml={getCatLineArtXml("russianBlue", accent)} width="100%" height="100%" />
        </View>
        <Svg viewBox="0 0 100 100" style={styles.tileIconOverlay}>
          <Circle cx="77" cy="24" r="15" fill="none" stroke="#d7b24a" strokeWidth="4" />
        </Svg>
      </View>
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

function TileIconArt({ face }: { face: TileFace }) {
  const glyph = getFaceGlyph(face);
  const emphasizedBreedGlyph = face.kind === "breed"
    && (face.breedId === "persian"
      || face.breedId === "maineCoon"
      || face.breedId === "norwegianForest"
      || face.breedId === "burmese");

  return (
    <View style={styles.tileIconStack}>
      <View style={styles.tileBreedArtWrap}>
        <TileArtGraphic face={face} />
      </View>
      {glyph ? (
        <Text style={[styles.tileBreedGlyph, emphasizedBreedGlyph ? styles.tileBreedGlyphEmphasized : null, { color: face.lineColor }]}>
          {glyph}
        </Text>
      ) : null}
    </View>
  );
}

// ─── Japanese ornament board background ───────────────────────────────────────

const BOARD_BG_KANJI: Array<{ char: string; xFrac: number; yFrac: number; size: number; rot: number }> = [
  { char: "猫", xFrac: 0.08, yFrac: 0.07, size: 54, rot: -8 },
  { char: "竹", xFrac: 0.78, yFrac: 0.05, size: 46, rot: 6 },
  { char: "花", xFrac: 0.42, yFrac: 0.10, size: 38, rot: -4 },
  { char: "風", xFrac: 0.90, yFrac: 0.25, size: 50, rot: 10 },
  { char: "中", xFrac: 0.16, yFrac: 0.34, size: 42, rot: -6 },
  { char: "發", xFrac: 0.66, yFrac: 0.30, size: 44, rot: 5 },
  { char: "龍", xFrac: 0.05, yFrac: 0.56, size: 52, rot: -10 },
  { char: "梅", xFrac: 0.84, yFrac: 0.50, size: 40, rot: 8 },
  { char: "菊", xFrac: 0.32, yFrac: 0.64, size: 46, rot: -5 },
  { char: "春", xFrac: 0.56, yFrac: 0.72, size: 38, rot: 7 },
  { char: "秋", xFrac: 0.13, yFrac: 0.80, size: 48, rot: -9 },
  { char: "白", xFrac: 0.72, yFrac: 0.84, size: 42, rot: 4 },
  { char: "南", xFrac: 0.44, yFrac: 0.90, size: 40, rot: -6 },
  { char: "東", xFrac: 0.90, yFrac: 0.74, size: 46, rot: 11 },
  { char: "北", xFrac: 0.24, yFrac: 0.95, size: 38, rot: -7 },
  { char: "西", xFrac: 0.60, yFrac: 0.46, size: 44, rot: 9 },
  { char: "雀", xFrac: 0.28, yFrac: 0.20, size: 50, rot: -12 },
  { char: "麻", xFrac: 0.52, yFrac: 0.52, size: 36, rot: 6 },
  { char: "猫", xFrac: 0.21, yFrac: 0.14, size: 32, rot: 9 },
  { char: "竹", xFrac: 0.59, yFrac: 0.16, size: 30, rot: -7 },
  { char: "花", xFrac: 0.74, yFrac: 0.18, size: 28, rot: 11 },
  { char: "風", xFrac: 0.34, yFrac: 0.28, size: 30, rot: -8 },
  { char: "猫", xFrac: 0.51, yFrac: 0.36, size: 28, rot: 4 },
  { char: "竹", xFrac: 0.73, yFrac: 0.39, size: 32, rot: -10 },
  { char: "猫", xFrac: 0.18, yFrac: 0.46, size: 30, rot: 7 },
  { char: "花", xFrac: 0.41, yFrac: 0.58, size: 28, rot: -9 },
  { char: "竹", xFrac: 0.62, yFrac: 0.63, size: 30, rot: 8 },
  { char: "猫", xFrac: 0.82, yFrac: 0.67, size: 30, rot: -6 },
  { char: "風", xFrac: 0.31, yFrac: 0.78, size: 28, rot: 9 },
  { char: "竹", xFrac: 0.54, yFrac: 0.85, size: 30, rot: -11 },
];

const SAKURA_BLOSSOMS = [
  { xFrac: 0.14, yFrac: 0.18, size: 18 },
  { xFrac: 0.23, yFrac: 0.32, size: 14 },
  { xFrac: 0.36, yFrac: 0.2, size: 15 },
  { xFrac: 0.52, yFrac: 0.26, size: 17 },
  { xFrac: 0.7, yFrac: 0.16, size: 16 },
  { xFrac: 0.8, yFrac: 0.3, size: 18 },
  { xFrac: 0.66, yFrac: 0.55, size: 16 },
  { xFrac: 0.46, yFrac: 0.62, size: 13 },
  { xFrac: 0.25, yFrac: 0.74, size: 15 },
  { xFrac: 0.82, yFrac: 0.76, size: 14 },
  { xFrac: 0.1, yFrac: 0.12, size: 12 },
  { xFrac: 0.18, yFrac: 0.2, size: 11 },
  { xFrac: 0.29, yFrac: 0.12, size: 12 },
  { xFrac: 0.42, yFrac: 0.18, size: 11 },
  { xFrac: 0.58, yFrac: 0.14, size: 12 },
  { xFrac: 0.74, yFrac: 0.22, size: 11 },
  { xFrac: 0.88, yFrac: 0.2, size: 12 },
  { xFrac: 0.12, yFrac: 0.42, size: 11 },
  { xFrac: 0.34, yFrac: 0.38, size: 12 },
  { xFrac: 0.56, yFrac: 0.4, size: 11 },
  { xFrac: 0.78, yFrac: 0.46, size: 12 },
  { xFrac: 0.92, yFrac: 0.58, size: 11 },
  { xFrac: 0.16, yFrac: 0.62, size: 12 },
  { xFrac: 0.38, yFrac: 0.7, size: 11 },
  { xFrac: 0.58, yFrac: 0.7, size: 12 },
  { xFrac: 0.7, yFrac: 0.84, size: 11 },
  { xFrac: 0.88, yFrac: 0.86, size: 12 },
] as const;

const POND_RIPPLES = [
  { xFrac: 0.18, yFrac: 0.24, rx: 42, ry: 18 },
  { xFrac: 0.72, yFrac: 0.18, rx: 50, ry: 20 },
  { xFrac: 0.34, yFrac: 0.56, rx: 46, ry: 18 },
  { xFrac: 0.76, yFrac: 0.62, rx: 56, ry: 22 },
  { xFrac: 0.22, yFrac: 0.82, rx: 48, ry: 19 },
  { xFrac: 0.1, yFrac: 0.12, rx: 28, ry: 12 },
  { xFrac: 0.42, yFrac: 0.18, rx: 34, ry: 14 },
  { xFrac: 0.58, yFrac: 0.28, rx: 30, ry: 12 },
  { xFrac: 0.9, yFrac: 0.32, rx: 26, ry: 10 },
  { xFrac: 0.14, yFrac: 0.48, rx: 24, ry: 10 },
  { xFrac: 0.52, yFrac: 0.46, rx: 32, ry: 13 },
  { xFrac: 0.88, yFrac: 0.54, rx: 28, ry: 11 },
  { xFrac: 0.08, yFrac: 0.72, rx: 30, ry: 12 },
  { xFrac: 0.54, yFrac: 0.74, rx: 36, ry: 14 },
  { xFrac: 0.9, yFrac: 0.84, rx: 24, ry: 10 },
] as const;

const POND_PADS = [
  { xFrac: 0.16, yFrac: 0.38, rx: 28, ry: 16, rot: -18 },
  { xFrac: 0.58, yFrac: 0.34, rx: 24, ry: 15, rot: 12 },
  { xFrac: 0.82, yFrac: 0.44, rx: 32, ry: 18, rot: -10 },
  { xFrac: 0.42, yFrac: 0.76, rx: 30, ry: 17, rot: 14 },
  { xFrac: 0.74, yFrac: 0.82, rx: 26, ry: 14, rot: -16 },
  { xFrac: 0.28, yFrac: 0.2, rx: 18, ry: 11, rot: 10 },
  { xFrac: 0.68, yFrac: 0.5, rx: 20, ry: 12, rot: -12 },
  { xFrac: 0.24, yFrac: 0.66, rx: 18, ry: 10, rot: 16 },
] as const;

function BambooBackgroundOrnaments({ width, height, theme }: { width: number; height: number; theme: typeof BOARD_BACKGROUND_THEMES[BoardBackgroundThemeId] }) {
  const R = 26; // seigaiha scale radius
  const scalePaths: string[] = [];
  const catHeadPaths: string[] = [];
  const bambooStalks = [0.06, 0.12, 0.86, 0.93];
  const bambooLeafClusters = [
    { x: 0.09, y: 0.14, dir: 1 },
    { x: 0.11, y: 0.34, dir: 1 },
    { x: 0.1, y: 0.58, dir: 1 },
    { x: 0.88, y: 0.22, dir: -1 },
    { x: 0.9, y: 0.49, dir: -1 },
    { x: 0.87, y: 0.78, dir: -1 },
  ];
  const colCount = Math.ceil(width / (R * 2)) + 2;
  const rowCount = Math.ceil(height / R) + 2;
  for (let row = 0; row <= rowCount; row++) {
    const xOffset = row % 2 === 0 ? R : 0;
    for (let col = 0; col <= colCount; col++) {
      const cx = xOffset + col * R * 2 - R;
      const cy = row * R;
      scalePaths.push(`M ${cx - R} ${cy} A ${R} ${R} 0 1 1 ${cx + R} ${cy} Z`);

      if ((row + col) % 4 === 0) {
        const catX = cx;
        const catY = cy + R * 0.24;
        const headR = R * 0.22;
        catHeadPaths.push(
          [
            `M ${catX - headR * 1.2} ${catY + headR * 0.7}`,
            `Q ${catX - headR * 1.55} ${catY - headR * 0.1} ${catX - headR * 0.72} ${catY - headR * 1.05}`,
            `Q ${catX} ${catY - headR * 1.55} ${catX + headR * 0.72} ${catY - headR * 1.05}`,
            `Q ${catX + headR * 1.55} ${catY - headR * 0.1} ${catX + headR * 1.2} ${catY + headR * 0.7}`,
          ].join(" "),
        );
      }
    }
  }

  return (
    <>
      {scalePaths.map((d, i) => (
        <Path key={i} d={d} fill="none" stroke={theme.patternStroke} strokeWidth={1.1} />
      ))}
      {catHeadPaths.map((d, i) => (
        <Path key={`cat:${i}`} d={d} fill="none" stroke="rgba(96,114,105,0.08)" strokeWidth={1.0} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {bambooStalks.map((xFrac, index) => {
        const x = width * xFrac;
        return (
          <G key={`bamboo:${index}`}>
            <Rect x={x - 7} y={-8} width={14} height={height + 16} rx={7} fill="rgba(104,132,107,0.10)" />
            {Array.from({ length: 8 }, (_, segmentIndex) => {
              const y = (height / 8) * segmentIndex + 18;
              return <Rect key={`${index}:${segmentIndex}`} x={x - 7} y={y} width={14} height={4} rx={2} fill="rgba(84,110,89,0.12)" />;
            })}
          </G>
        );
      })}
      {bambooLeafClusters.map(({ x, y, dir }, index) => {
        const startX = width * x;
        const startY = height * y;
        const leafDx = 34 * dir;
        return (
          <G key={`leaf:${index}`}>
            <Path d={`M ${startX} ${startY} Q ${startX + leafDx * 0.58} ${startY - 8} ${startX + leafDx} ${startY - 22}`} fill="none" stroke={theme.ornamentPrimary} strokeWidth={4.2} strokeLinecap="round" />
            <Path d={`M ${startX} ${startY + 10} Q ${startX + leafDx * 0.62} ${startY + 10} ${startX + leafDx} ${startY + 24}`} fill="none" stroke="rgba(92,128,98,0.13)" strokeWidth={3.8} strokeLinecap="round" />
          </G>
        );
      })}
      {BOARD_BG_KANJI.map(({ char, xFrac, yFrac, size, rot }, index) => {
        const cx = xFrac * width;
        const cy = yFrac * height;
        return (
          <SvgText
            key={`${char}:${index}`}
            x={cx}
            y={cy}
            fontSize={size}
            fontFamily="Hiragino Mincho ProN, serif"
            fill={theme.ornamentSecondary}
            textAnchor="middle"
            rotation={rot}
            originX={cx}
            originY={cy}
          >
            {char}
          </SvgText>
        );
      })}
    </>
  );
}

function SakuraBackgroundOrnaments({ width, height, theme }: { width: number; height: number; theme: typeof BOARD_BACKGROUND_THEMES[BoardBackgroundThemeId] }) {
  const branchPaths = [
    `M ${-width * 0.04} ${height * 0.22} C ${width * 0.14} ${height * 0.1} ${width * 0.24} ${height * 0.14} ${width * 0.36} ${height * 0.28}`,
    `M ${width * 0.56} ${-height * 0.04} C ${width * 0.6} ${height * 0.08} ${width * 0.74} ${height * 0.18} ${width * 1.04} ${height * 0.26}`,
    `M ${width * 0.04} ${height * 0.92} C ${width * 0.22} ${height * 0.84} ${width * 0.34} ${height * 0.7} ${width * 0.46} ${height * 0.58}`,
  ];
  const fallingPetals = Array.from({ length: 30 }, (_, index) => ({
    x: width * (0.12 + (index * 0.047) % 0.76),
    y: height * (0.14 + (index * 0.083) % 0.72),
    rx: 5 + (index % 3),
    ry: 8 + (index % 4),
    rot: index % 2 === 0 ? -24 : 18,
  }));

  return (
    <>
      {Array.from({ length: 12 }, (_, index) => {
        const y = (height / 8) * index + 16;
        return <Path key={`grain:${index}`} d={`M 0 ${y} Q ${width * 0.28} ${y - 8} ${width * 0.52} ${y + 4} T ${width} ${y - 6}`} stroke={theme.patternStroke} strokeWidth={1.1} fill="none" strokeLinecap="round" />;
      })}
      {branchPaths.map((d, index) => (
        <Path key={`branch:${index}`} d={d} stroke={theme.ornamentPrimary} strokeWidth={10 - index * 2} fill="none" strokeLinecap="round" />
      ))}
      {SAKURA_BLOSSOMS.map(({ xFrac, yFrac, size }, index) => {
        const cx = width * xFrac;
        const cy = height * yFrac;
        return (
          <G key={`blossom:${index}`} originX={cx} originY={cy} rotation={(index % 2 === 0 ? -1 : 1) * 10}>
            {Array.from({ length: 5 }, (_, petalIndex) => {
              const angle = (Math.PI * 2 * petalIndex) / 5;
              const dx = Math.cos(angle) * size * 0.54;
              const dy = Math.sin(angle) * size * 0.54;
              return <Ellipse key={petalIndex} cx={cx + dx} cy={cy + dy} rx={size * 0.34} ry={size * 0.48} fill={theme.ornamentSecondary} rotation={(petalIndex * 72) + 18} originX={cx + dx} originY={cy + dy} />;
            })}
            <Circle cx={cx} cy={cy} r={size * 0.18} fill="rgba(233,199,142,0.34)" />
          </G>
        );
      })}
      {fallingPetals.map((petal, index) => (
        <Ellipse key={`petal:${index}`} cx={petal.x} cy={petal.y} rx={petal.rx} ry={petal.ry} fill={theme.ornamentSecondary} rotation={petal.rot} originX={petal.x} originY={petal.y} />
      ))}
    </>
  );
}

function PondBackgroundOrnaments({ width, height, theme }: { width: number; height: number; theme: typeof BOARD_BACKGROUND_THEMES[BoardBackgroundThemeId] }) {
  const reeds = [0.04, 0.07, 0.1, 0.13, 0.86, 0.89, 0.92, 0.95];

  return (
    <>
      {Array.from({ length: 11 }, (_, index) => {
        const y = (height / 7) * index + 20;
        return <Path key={`flow:${index}`} d={`M 0 ${y} C ${width * 0.22} ${y - 18} ${width * 0.48} ${y + 18} ${width} ${y - 4}`} stroke={theme.patternStroke} strokeWidth={1.2} fill="none" strokeLinecap="round" />;
      })}
      {POND_RIPPLES.map(({ xFrac, yFrac, rx, ry }, index) => {
        const cx = width * xFrac;
        const cy = height * yFrac;
        return (
          <G key={`ripple:${index}`}>
            <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={theme.ornamentSecondary} strokeWidth={1.5} />
            <Ellipse cx={cx} cy={cy} rx={rx * 0.62} ry={ry * 0.62} fill="none" stroke={theme.patternStroke} strokeWidth={1.1} />
          </G>
        );
      })}
      {POND_PADS.map(({ xFrac, yFrac, rx, ry, rot }, index) => {
        const cx = width * xFrac;
        const cy = height * yFrac;
        return (
          <G key={`pad:${index}`} rotation={rot} originX={cx} originY={cy}>
            <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={theme.ornamentPrimary} />
            <Path d={`M ${cx - rx * 0.12} ${cy} L ${cx + rx * 0.92} ${cy - ry * 0.16}`} stroke="rgba(239,252,245,0.30)" strokeWidth={1.2} strokeLinecap="round" />
          </G>
        );
      })}
      {reeds.map((xFrac, index) => {
        const x = width * xFrac;
        const dir = index < 3 ? 1 : -1;
        return (
          <G key={`reed:${index}`}>
            <Path d={`M ${x} ${height} Q ${x + dir * 10} ${height * 0.74} ${x + dir * 6} ${height * 0.44}`} stroke={theme.ornamentPrimary} strokeWidth={4.2} fill="none" strokeLinecap="round" />
            <Path d={`M ${x + dir * 2} ${height * 0.64} Q ${x + dir * 20} ${height * 0.58} ${x + dir * 26} ${height * 0.48}`} stroke={theme.ornamentSecondary} strokeWidth={2.6} fill="none" strokeLinecap="round" />
          </G>
        );
      })}
    </>
  );
}

function JapaneseBoardBackground({ width, height, themeId }: { width: number; height: number; themeId: BoardBackgroundThemeId }) {
  const theme = BOARD_BACKGROUND_THEMES[themeId];
  const gradientId = `board-bg-wash-${themeId}`;

  return (
    <Svg
      width={width}
      height={height}
      style={styles.boardBackground}
    >
      <Defs>
        <SvgLinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={theme.gradientStops[0]} />
          <Stop offset="50%" stopColor={theme.gradientStops[1]} />
          <Stop offset="100%" stopColor={theme.gradientStops[2]} />
        </SvgLinearGradient>
      </Defs>
      <Rect width={width} height={height} fill={`url(#${gradientId})`} />
      <Rect width={width} height={height} fill={theme.veilColor} />
      {themeId === "bamboo" ? <BambooBackgroundOrnaments width={width} height={height} theme={theme} /> : null}
      {themeId === "sakura" ? <SakuraBackgroundOrnaments width={width} height={height} theme={theme} /> : null}
      {themeId === "pond" ? <PondBackgroundOrnaments width={width} height={height} theme={theme} /> : null}
    </Svg>
  );
}

const LEVEL_PICKER_BG_KANJI: Array<{ char: string; xFrac: number; yFrac: number; size: number; rot: number }> = [
  { char: "猫", xFrac: 0.13, yFrac: 0.11, size: 58, rot: -10 },
  { char: "竹", xFrac: 0.84, yFrac: 0.18, size: 64, rot: 7 },
  { char: "風", xFrac: 0.17, yFrac: 0.48, size: 56, rot: 9 },
  { char: "花", xFrac: 0.82, yFrac: 0.63, size: 54, rot: -11 },
  { char: "月", xFrac: 0.70, yFrac: 0.87, size: 48, rot: -6 },
];

function LevelPickerBackground() {
  const bambooStalks = [
    { x: 0.07, width: 26, tilt: -7 },
    { x: 0.84, width: 24, tilt: -4 },
    { x: 0.94, width: 18, tilt: 4 },
  ];

  const bambooLeaves = [
    { x: 0.07, y: 0.13, dx: 46, dy: -22 },
    { x: 0.08, y: 0.20, dx: 38, dy: 16 },
    { x: 0.07, y: 0.35, dx: 42, dy: -14 },
    { x: 0.08, y: 0.52, dx: 36, dy: 18 },
    { x: 0.08, y: 0.77, dx: 44, dy: -18 },
    { x: 0.83, y: 0.16, dx: -40, dy: -20 },
    { x: 0.85, y: 0.29, dx: -48, dy: 18 },
    { x: 0.86, y: 0.45, dx: -40, dy: -14 },
    { x: 0.90, y: 0.63, dx: -46, dy: 16 },
    { x: 0.92, y: 0.82, dx: -34, dy: -20 },
  ];

  return (
    <Svg pointerEvents="none" width="100%" height="100%" style={styles.levelPickerBackground}>
      <Rect width="100%" height="100%" fill="#f7efe5" />
      <Rect width="100%" height="100%" fill="rgba(94, 73, 48, 0.10)" />
      <Rect width="100%" height="100%" fill="url(#level-picker-wash)" />
      <Defs>
        <SvgLinearGradient id="level-picker-wash" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="rgba(252,246,235,0.78)" />
          <Stop offset="100%" stopColor="rgba(184,168,140,0.30)" />
        </SvgLinearGradient>
      </Defs>

      {bambooStalks.map((stalk, index) => {
        const x = `${stalk.x * 100}%`;
        return (
          <G key={`stalk:${index}`} rotation={stalk.tilt} originX={x} originY="50%">
            <Rect x={x} y="-6%" width={stalk.width} height="114%" rx={stalk.width / 2} fill="rgba(78, 106, 64, 0.14)" />
            {[0.12, 0.28, 0.46, 0.62, 0.78, 0.92].map((yFrac) => (
              <Rect
                key={`${index}:${yFrac}`}
                x={x}
                y={`${yFrac * 100}%`}
                width={stalk.width}
                height={4}
                rx={2}
                fill="rgba(55, 83, 45, 0.24)"
              />
            ))}
          </G>
        );
      })}

      {bambooLeaves.map((leaf, index) => {
        const startX = leaf.x * SCREEN_WIDTH;
        const startY = leaf.y * SCREEN_HEIGHT;
        return (
          <Path
            key={`leaf:${index}`}
            d={`M ${startX} ${startY} Q ${startX + leaf.dx * 0.55} ${startY + leaf.dy * 0.15} ${startX + leaf.dx} ${startY + leaf.dy}`}
            stroke="rgba(68, 103, 54, 0.24)"
            strokeWidth={7}
            fill="none"
            strokeLinecap="round"
          />
        );
      })}

      {LEVEL_PICKER_BG_KANJI.map(({ char, xFrac, yFrac, size, rot }) => {
        const cx = xFrac * SCREEN_WIDTH;
        const cy = yFrac * SCREEN_HEIGHT;
        return (
          <SvgText
            key={char}
            x={cx}
            y={cy}
            fontSize={size}
            fontFamily="Hiragino Mincho ProN, serif"
            fill="rgba(128,101,61,0.18)"
            textAnchor="middle"
            rotation={rot}
            originX={cx}
            originY={cy}
          >
            {char}
          </SvgText>
        );
      })}
    </Svg>
  );
}

function GameScreenBackground({ themeId }: { themeId: BoardBackgroundThemeId }) {
  const { width, height } = useWindowDimensions();
  const theme = BOARD_BACKGROUND_THEMES[themeId];

  return (
    <View pointerEvents="none" style={styles.gameScreenBackgroundLayer}>
      <JapaneseBoardBackground width={width} height={height} themeId={themeId} />
      <View style={[styles.gameScreenBackgroundWash, { backgroundColor: theme.screenWash }]} />
    </View>
  );
}

function MahjongTileCard({
  tile,
  metrics,
  selected,
  highlighted,
  locked,
  covered,
  supported,
  stackDepth,
  rightFaceLayerDepth,
  bottomFaceLayerDepth,
  frontRightCornerTrimStartFraction,
  showRightFace = true,
  showBottomFace = true,
  showLeftBottomStrip = false,
  onPress,
}: {
  tile: MahjongTile;
  metrics: BoardMetrics;
  selected: boolean;
  highlighted: boolean;
  locked: boolean;
  covered: boolean;
  supported: boolean;
  stackDepth?: number;
  rightFaceLayerDepth?: number;
  bottomFaceLayerDepth?: number;
  frontRightCornerTrimStartFraction?: number | null;
  showRightFace?: boolean;
  showBottomFace?: boolean;
  showLeftBottomStrip?: boolean;
  onPress: () => void;
}) {
  const selectedPulse = useRef(new Animated.Value(0)).current;
  const highlightedPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (selected) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(selectedPulse, {
            toValue: 1,
            duration: 500,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(selectedPulse, {
            toValue: 0,
            duration: 500,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
      return () => loop.stop();
    } else {
      selectedPulse.setValue(0);
    }
  }, [selected, selectedPulse]);

  useEffect(() => {
    if (highlighted) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(highlightedPulse, {
            toValue: 1,
            duration: 500,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(highlightedPulse, {
            toValue: 0,
            duration: 500,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
      return () => loop.stop();
    } else {
      highlightedPulse.setValue(0);
    }
  }, [highlighted, highlightedPulse]);

  const face = getTileFace(tile.faceId);
  const showTopFace = !covered;
  const effectiveShowRightFace = showRightFace;
  const effectiveShowBottomFace = showBottomFace;
  const { depthX, depthY, shellWidth, shellHeight } = getTileShellSize(metrics, metrics.maxVisibleFrontDepth);
  // right-bottom view: top face starts at x=0, right face protrudes to the right
  const topFaceLeft = 0;
  const artInset = Math.max(1.05, metrics.artPadding * 0.46);
  const artFrameWidth = Math.max(17, metrics.tileWidth - artInset * 1.18);
  const artFrameHeight = Math.max(21, metrics.tileHeight - artInset * 1.02);
  const frameRadius = Math.max(2, metrics.borderRadius - 1);
  const gradientId = `tile-gradient-${tile.id}`;
  const lightGradientId = `tile-light-${tile.id}`;
  const sideFaceGradientId = `tile-side-grad-${tile.id}`;
  const frontLowerBandGradientId = `tile-front-band-grad-${tile.id}`;
  const bottomLeftStripMaskId = `tile-bottom-left-strip-mask-${tile.id}`;
  const edgeStroke = selected ? "#5eff90" : highlighted ? "#40c8ff" : "#d7c6a8";
  const sideUpperFill = "#f1f3f5";
  const sideLowerFill = `url(#${sideFaceGradientId})`;
  const sideSplitStroke = "rgba(170, 177, 188, 0.98)";
  const frontTopColor = "#f3f5f7";
  const frontMidColor = "#b2b8bf";
  const frontBotColor = "#23272c";
  const frontLowerBandFill = `url(#${frontLowerBandGradientId})`;
  const boardBackdropFill = "#97aca2";
  const frontSplitStroke = "rgba(150,156,165,0.54)";
  const frontEdgeStroke = "#6f7883";
  const frontOuterEdgeStroke = "rgba(112,121,131,0.82)";
  const sideOuterEdgeStroke = "rgba(118,125,135,0.74)";
  const cornerLinkStroke = "rgba(255,250,240,0.42)";
  const frontFaceGradientId = `front-face-grad-${tile.id}`;
  const topFaceJoinStroke = "#fff8ec";
  const bottomSplitStroke = "rgba(179,170,154,0.5)";
  const bottomEdgeStroke = "rgba(107,114,123,0.72)";
  const bevelInset = Math.max(1.2, metrics.thickness * 0.22);
  const topBevelStroke = "#fffef9";
  const bottomBevelStroke = "#d8c4a1";
  const artFrameFill = "#fffcf6";
  const lockWash = locked ? "rgba(67,72,82,0.16)" : "transparent";
  const freeTileGlow = !locked && !selected ? "rgba(255,252,244,0.1)" : "transparent";
  const freeTileEdgeGlow = !locked && !selected ? "rgba(255,248,228,0.36)" : "transparent";
  const sideFaceDepthSplit = 0.54;
  const frontFaceHeightSplit = 0.58;
  const bottomFaceDepthSplit = 0.64;
  const radius = Math.max(2, Math.min(metrics.borderRadius, Math.round(Math.min(metrics.tileWidth, metrics.tileHeight) * 0.18)));
  const sideSplitDx = depthX * sideFaceDepthSplit;
  const sideSplitDy = depthY * sideFaceDepthSplit;
  const bottomDepthX = depthX;
  const bottomDepthY = Math.max(2.2, depthY * 0.9);
  const bottomSplitDx = bottomDepthX * bottomFaceDepthSplit;
  const bottomSplitDy = bottomDepthY * bottomFaceDepthSplit;
  const bottomVisibleLayerCount = 1;
  const rightVisibleLayerCount = 1;
  const baseFrontFaceHeight = getTileFrontFaceHeight(depthY);
  const frontFaceHeight = baseFrontFaceHeight;
  const rightFaceHeight = depthY;
  const stackVerticalOffset = 0;
  const bottomFaceLeftInset = showLeftBottomStrip
    ? 0.35
    : Math.max(2.4, Math.min(radius * 0.9, bottomDepthX * 1.1));
  const frontProjectionLeftWedge = Math.max(radius * 1.3, bottomDepthX * 1.72);
  const frontLowerBandMinHeight = Math.max(3.4, depthY * 0.95);
  const frontFaceSplitY = metrics.tileHeight + Math.max(frontFaceHeight * 0.46, frontFaceHeight - frontLowerBandMinHeight);
  const frontFaceLeftInset = Math.max(1.45, frontProjectionLeftWedge * 0.2);
  const frontLeftWedgeTopY = metrics.tileHeight - metrics.borderRadius;
  const frontLeftWedgeCurveControlX = Math.max(2.1, frontProjectionLeftWedge * 0.32);
  const frontLeftWedgeCurveControlY = metrics.tileHeight + frontFaceHeight - Math.max(2.2, frontFaceHeight * 0.24);

  const buildRightBoundaryPath = (shiftX: number, shiftY: number) => [
    `M ${metrics.tileWidth - radius + shiftX} ${shiftY}`,
    `Q ${metrics.tileWidth + shiftX} ${shiftY} ${metrics.tileWidth + shiftX} ${radius + shiftY}`,
    `L ${metrics.tileWidth + shiftX} ${metrics.tileHeight - radius + shiftY}`,
    `Q ${metrics.tileWidth + shiftX} ${metrics.tileHeight + shiftY} ${metrics.tileWidth - radius + shiftX} ${metrics.tileHeight + shiftY}`,
  ].join(" ");

  const buildBottomBoundaryPath = (shiftX: number, shiftY: number) => [
    `M ${metrics.tileWidth - radius + shiftX} ${metrics.tileHeight + shiftY}`,
    `L ${radius + bottomFaceLeftInset + shiftX} ${metrics.tileHeight + shiftY}`,
    `Q ${bottomFaceLeftInset + shiftX} ${metrics.tileHeight + shiftY} ${bottomFaceLeftInset + shiftX} ${metrics.tileHeight - radius + shiftY}`,
  ].join(" ");

  const topFaceRadius = metrics.borderRadius;
  const topFaceOutlineSegments = [
    `M ${topFaceLeft + topFaceRadius} 0`,
    `L ${topFaceLeft + metrics.tileWidth - topFaceRadius} 0`,
    `Q ${topFaceLeft + metrics.tileWidth} 0 ${topFaceLeft + metrics.tileWidth} ${topFaceRadius}`,
    !effectiveShowRightFace ? `L ${topFaceLeft + metrics.tileWidth} ${metrics.tileHeight - topFaceRadius}` : null,
    !effectiveShowRightFace && !effectiveShowBottomFace
      ? `Q ${topFaceLeft + metrics.tileWidth} ${metrics.tileHeight} ${topFaceLeft + metrics.tileWidth - topFaceRadius} ${metrics.tileHeight}`
      : null,
    !effectiveShowBottomFace ? `L ${topFaceLeft + topFaceRadius} ${metrics.tileHeight}` : null,
    !effectiveShowBottomFace ? `Q ${topFaceLeft} ${metrics.tileHeight} ${topFaceLeft} ${metrics.tileHeight - topFaceRadius}` : null,
    `L ${topFaceLeft} ${topFaceRadius}`,
    `Q ${topFaceLeft} 0 ${topFaceLeft + topFaceRadius} 0`,
  ].filter(Boolean);
  const topFaceOutlinePath = topFaceOutlineSegments.join(" ");
  const topFaceJoinSegments = [
    effectiveShowRightFace ? `M ${topFaceLeft + metrics.tileWidth} ${topFaceRadius}` : null,
    effectiveShowRightFace ? `L ${topFaceLeft + metrics.tileWidth} ${metrics.tileHeight - topFaceRadius}` : null,
    effectiveShowRightFace && effectiveShowBottomFace
      ? `Q ${topFaceLeft + metrics.tileWidth} ${metrics.tileHeight} ${topFaceLeft + metrics.tileWidth - topFaceRadius} ${metrics.tileHeight}`
      : null,
    effectiveShowBottomFace
      ? `${effectiveShowRightFace ? "L" : "M"} ${topFaceLeft + topFaceRadius} ${metrics.tileHeight}`
      : null,
  ].filter(Boolean);
  const topFaceJoinPath = topFaceJoinSegments.join(" ");

  const frontBottomCornerRadius = Math.max(2, Math.min(frontFaceHeight * 0.22, radius * 0.6));
  // Top corners match Rect's rx=metrics.borderRadius so fill meets the tile face seamlessly
  const frontFaceFillPath = [
    `M 0 ${metrics.tileHeight - metrics.borderRadius}`,
    `Q 0 ${metrics.tileHeight} ${metrics.borderRadius} ${metrics.tileHeight}`,
    `L ${metrics.tileWidth - metrics.borderRadius} ${metrics.tileHeight}`,
    `Q ${metrics.tileWidth} ${metrics.tileHeight} ${metrics.tileWidth} ${metrics.tileHeight - metrics.borderRadius}`,
    `L ${metrics.tileWidth} ${metrics.tileHeight + frontFaceHeight - frontBottomCornerRadius}`,
    `Q ${metrics.tileWidth} ${metrics.tileHeight + frontFaceHeight} ${metrics.tileWidth - frontBottomCornerRadius} ${metrics.tileHeight + frontFaceHeight}`,
    `L ${frontFaceLeftInset} ${metrics.tileHeight + frontFaceHeight}`,
    "Z",
  ].join(" ");
  // Open outline (no top edge — Rect already draws bottom edge of the face)
  const frontFacePath = [
    `M ${frontFaceLeftInset} ${metrics.tileHeight + frontFaceHeight}`,
    `L ${metrics.tileWidth - frontBottomCornerRadius} ${metrics.tileHeight + frontFaceHeight}`,
    `Q ${metrics.tileWidth} ${metrics.tileHeight + frontFaceHeight} ${metrics.tileWidth} ${metrics.tileHeight + frontFaceHeight - frontBottomCornerRadius}`,
    !showRightFace ? `L ${metrics.tileWidth} ${metrics.tileHeight - metrics.borderRadius}` : null,
  ].join(" ");
  const frontLeftWedgePath = [
    `M 0 ${frontLeftWedgeTopY}`,
    `L 0 ${metrics.tileHeight + frontFaceHeight}`,
    `L ${frontProjectionLeftWedge} ${metrics.tileHeight + frontFaceHeight}`,
    `Q ${frontLeftWedgeCurveControlX} ${frontLeftWedgeCurveControlY} 0 ${frontLeftWedgeTopY}`,
    "Z",
  ].join(" ");
  const leftFrontStripCutoutPath = [
    `M -1 ${frontLeftWedgeTopY - 1}`,
    `L -1 ${metrics.tileHeight + frontFaceHeight + 1}`,
    `L ${frontFaceLeftInset + 2.2} ${metrics.tileHeight + frontFaceHeight + 1}`,
    `L ${frontFaceLeftInset + 2.2} ${frontLeftWedgeTopY - 1}`,
    "Z",
  ].join(" ");
  const frontFaceVisiblePath = showLeftBottomStrip
    ? `${frontFaceFillPath} ${frontLeftWedgePath} ${leftFrontStripCutoutPath}`
    : `${frontFaceFillPath} ${frontLeftWedgePath}`;
  const frontLowerBandPath = [
    `M ${frontFaceLeftInset} ${frontFaceSplitY}`,
    `L ${metrics.tileWidth - 1.1} ${frontFaceSplitY}`,
    `L ${metrics.tileWidth - 1.1} ${metrics.tileHeight + frontFaceHeight - frontBottomCornerRadius}`,
    `Q ${metrics.tileWidth - 1.1} ${metrics.tileHeight + frontFaceHeight} ${metrics.tileWidth - frontBottomCornerRadius} ${metrics.tileHeight + frontFaceHeight}`,
    `L ${frontFaceLeftInset} ${metrics.tileHeight + frontFaceHeight}`,
    "Z",
  ].join(" ");
  const frontLowerBandVisiblePath = showLeftBottomStrip
    ? `${frontLowerBandPath} ${frontLeftWedgePath} ${leftFrontStripCutoutPath}`
    : `${frontLowerBandPath} ${frontLeftWedgePath}`;
  const rightFaceUpperPath = [
    buildRightBoundaryPath(0, 0),
    `L ${metrics.tileWidth - radius + sideSplitDx} ${metrics.tileHeight + sideSplitDy}`,
    `Q ${metrics.tileWidth + sideSplitDx} ${metrics.tileHeight + sideSplitDy} ${metrics.tileWidth + sideSplitDx} ${metrics.tileHeight - radius + sideSplitDy}`,
    `L ${metrics.tileWidth + sideSplitDx} ${radius + sideSplitDy}`,
    `Q ${metrics.tileWidth + sideSplitDx} ${sideSplitDy} ${metrics.tileWidth - radius + sideSplitDx} ${sideSplitDy}`,
    "Z",
  ].join(" ");
  const rightFaceLowerPath = [
    buildRightBoundaryPath(sideSplitDx, sideSplitDy),
    `L ${metrics.tileWidth - radius + depthX} ${metrics.tileHeight + rightFaceHeight}`,
    `Q ${metrics.tileWidth + depthX} ${metrics.tileHeight + rightFaceHeight} ${metrics.tileWidth + depthX} ${metrics.tileHeight - radius + rightFaceHeight}`,
    `L ${metrics.tileWidth + depthX} ${radius + rightFaceHeight}`,
    `Q ${metrics.tileWidth + depthX} ${rightFaceHeight} ${metrics.tileWidth - radius + depthX} ${rightFaceHeight}`,
    "Z",
  ].join(" ");
  const rightFaceSplitPath = buildRightBoundaryPath(sideSplitDx, sideSplitDy);
  const frontFaceOutlinePath = frontFacePath
    .split(" ")
    .filter(Boolean)
    .join(" ");
  const rightFaceOuterPath = [
    `M ${metrics.tileWidth - radius + depthX} ${metrics.tileHeight + rightFaceHeight}`,
    `Q ${metrics.tileWidth + depthX} ${metrics.tileHeight + rightFaceHeight} ${metrics.tileWidth + depthX} ${metrics.tileHeight - radius + rightFaceHeight}`,
    `L ${metrics.tileWidth + depthX} ${radius + rightFaceHeight}`,
    `Q ${metrics.tileWidth + depthX} ${rightFaceHeight} ${metrics.tileWidth - radius + depthX} ${rightFaceHeight}`,
  ].join(" ");
  const frontRightCornerLinkPath = [
    `M ${metrics.tileWidth} ${metrics.tileHeight - topFaceRadius * 0.32}`,
    `Q ${metrics.tileWidth + sideSplitDx * 0.18} ${metrics.tileHeight + sideSplitDy * 0.08} ${metrics.tileWidth + sideSplitDx * 0.5} ${metrics.tileHeight + sideSplitDy * 0.56}`,
    `M ${metrics.tileWidth - topFaceRadius * 0.32} ${metrics.tileHeight}`,
    `Q ${metrics.tileWidth - bottomSplitDx * 0.18} ${metrics.tileHeight + bottomSplitDy * 0.08} ${metrics.tileWidth - bottomSplitDx * 0.52} ${metrics.tileHeight + bottomSplitDy * 0.58}`,
  ].join(" ");
  const bottomFaceUpperPath = [
    buildBottomBoundaryPath(0, 0),
    `L ${bottomSplitDx} ${metrics.tileHeight - radius + bottomSplitDy}`,
    `Q ${bottomSplitDx} ${metrics.tileHeight + bottomSplitDy} ${radius + bottomSplitDx} ${metrics.tileHeight + bottomSplitDy}`,
    `L ${metrics.tileWidth - radius + bottomSplitDx} ${metrics.tileHeight + bottomSplitDy}`,
    "Z",
  ].join(" ");
  const bottomFaceLowerPath = [
    buildBottomBoundaryPath(bottomSplitDx, bottomSplitDy),
    `L ${bottomDepthX} ${metrics.tileHeight - radius + bottomDepthY}`,
    `Q ${bottomDepthX} ${metrics.tileHeight + bottomDepthY} ${radius + bottomDepthX} ${metrics.tileHeight + bottomDepthY}`,
    `L ${metrics.tileWidth - radius + bottomDepthX} ${metrics.tileHeight + bottomDepthY}`,
    "Z",
  ].join(" ");
  const bottomFaceSplitStartX = Math.max(radius + bottomSplitDx, frontProjectionLeftWedge + bottomSplitDx * 0.92);
  const bottomFaceSplitPath = [
    `M ${metrics.tileWidth - radius + bottomSplitDx} ${metrics.tileHeight + bottomSplitDy}`,
    `L ${bottomFaceSplitStartX} ${metrics.tileHeight + bottomSplitDy}`,
  ].join(" ");
  const bottomFacePath = [
    buildBottomBoundaryPath(0, 0),
    `L ${bottomDepthX} ${metrics.tileHeight - radius + bottomDepthY}`,
    `Q ${bottomDepthX} ${metrics.tileHeight + bottomDepthY} ${radius + bottomDepthX} ${metrics.tileHeight + bottomDepthY}`,
    `L ${metrics.tileWidth - radius + bottomDepthX} ${metrics.tileHeight + bottomDepthY}`,
    "Z",
  ].join(" ");
  const bottomFaceBackEdgePath = [
    `M ${bottomFaceLeftInset + bottomDepthX} ${metrics.tileHeight - radius + bottomDepthY}`,
    `Q ${bottomFaceLeftInset + bottomDepthX} ${metrics.tileHeight + bottomDepthY} ${radius + bottomFaceLeftInset + bottomDepthX} ${metrics.tileHeight + bottomDepthY}`,
    `L ${metrics.tileWidth - radius + bottomDepthX} ${metrics.tileHeight + bottomDepthY}`,
  ].join(" ");
  const perLayerToneSplit = 0.72;
  const buildRightLayerBandPath = (startFraction: number, endFraction: number) => {
    const startX = depthX * startFraction;
    const startY = rightFaceHeight * startFraction;
    const endX = depthX * endFraction;
    const endY = rightFaceHeight * endFraction;

    return [
      buildRightBoundaryPath(startX, startY),
      `L ${metrics.tileWidth - radius + endX} ${metrics.tileHeight + endY}`,
      `Q ${metrics.tileWidth + endX} ${metrics.tileHeight + endY} ${metrics.tileWidth + endX} ${metrics.tileHeight - radius + endY}`,
      `L ${metrics.tileWidth + endX} ${radius + endY}`,
      `Q ${metrics.tileWidth + endX} ${endY} ${metrics.tileWidth - radius + endX} ${endY}`,
      "Z",
    ].join(" ");
  };
  const buildFrontLayerBandPath = (startFraction: number, endFraction: number) => {
    const startY = metrics.tileHeight + frontFaceHeight * startFraction;
    const endY = metrics.tileHeight + frontFaceHeight * endFraction;

    return [
      `M ${frontFaceLeftInset} ${startY}`,
      `L ${metrics.tileWidth - 1.1} ${startY}`,
      `L ${metrics.tileWidth - 1.1} ${endY}`,
      `L ${frontFaceLeftInset} ${endY}`,
      "Z",
    ].join(" ");
  };
  const rightLayerLightFill = "rgba(228,232,235,0.82)";
  const rightLayerDarkFill = `url(#${sideFaceGradientId})`;
  const frontLayerLightFill = "rgba(228,232,235,0.8)";
  const frontLayerDarkFill = `url(#${frontLowerBandGradientId})`;
  const rightLayerBands = Array.from({ length: rightVisibleLayerCount }, (_, index) => {
    const startFraction = index / rightVisibleLayerCount;
    const endFraction = (index + 1) / rightVisibleLayerCount;
    const splitFraction = startFraction + (endFraction - startFraction) * perLayerToneSplit;

    return {
      upperPath: buildRightLayerBandPath(startFraction, splitFraction),
      lowerPath: buildRightLayerBandPath(splitFraction, endFraction),
      boundaryPath: buildRightBoundaryPath(depthX * endFraction, rightFaceHeight * endFraction),
    };
  });
  const frontLayerBands = Array.from({ length: bottomVisibleLayerCount }, (_, index) => {
    const startFraction = index / bottomVisibleLayerCount;
    const endFraction = (index + 1) / bottomVisibleLayerCount;
    const splitFraction = startFraction + (endFraction - startFraction) * perLayerToneSplit;

    return {
      upperPath: buildFrontLayerBandPath(startFraction, splitFraction),
      lowerPath: buildFrontLayerBandPath(splitFraction, endFraction),
    };
  });
  const frontLayerBoundaryPaths = Array.from({ length: Math.max(0, bottomVisibleLayerCount - 1) }, (_, index) => {
    const y = metrics.tileHeight + (frontFaceHeight * (index + 1)) / bottomVisibleLayerCount;
    const leftX = Math.max(frontFaceLeftInset + 1.8, frontProjectionLeftWedge * 0.34);
    const rightX = metrics.tileWidth - 1.8;
    return `M ${leftX} ${y} L ${rightX} ${y}`;
  });
  const frontFaceSplitStartX = Math.max(frontFaceLeftInset + 1.5, frontProjectionLeftWedge * 0.34);
  const clippedFrontRightCornerStartFraction = frontRightCornerTrimStartFraction === null || frontRightCornerTrimStartFraction === undefined
    ? null
    : clamp(frontRightCornerTrimStartFraction, 0, 1);
  const frontRightCornerTrimPath = effectiveShowRightFace
    && effectiveShowBottomFace
    && clippedFrontRightCornerStartFraction !== null
    && clippedFrontRightCornerStartFraction < 1
    ? [
        `M ${metrics.tileWidth} ${metrics.tileHeight + frontFaceHeight * clippedFrontRightCornerStartFraction}`,
        `L ${metrics.tileWidth} ${metrics.tileHeight + frontFaceHeight}`,
        `L ${metrics.tileWidth + depthX} ${metrics.tileHeight + rightFaceHeight}`,
        `L ${metrics.tileWidth + depthX * clippedFrontRightCornerStartFraction} ${metrics.tileHeight + rightFaceHeight * clippedFrontRightCornerStartFraction}`,
        "Z",
      ].join(" ")
    : null;
  const showCornerLink = (effectiveShowRightFace || effectiveShowBottomFace) && !frontRightCornerTrimPath;
  const layerBoundaryStroke = "rgba(74, 78, 84, 0.78)";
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
            <Stop offset="54%" stopColor={face.palette.frameBottom} />
            <Stop offset="55%" stopColor="#d8d2c9" />
            <Stop offset="100%" stopColor={face.palette.accent} />
          </SvgLinearGradient>
          <SvgLinearGradient id={lightGradientId} x1="100%" y1="0%" x2="18%" y2="70%">
            <Stop offset="0%" stopColor="rgba(255,252,244,0.82)" />
            <Stop offset="30%" stopColor="rgba(255,249,238,0.38)" />
            <Stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </SvgLinearGradient>
          <SvgLinearGradient id={sideFaceGradientId} x1="0" y1="0" x2="0" y2={metrics.tileHeight + rightFaceHeight} gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#f5f7f8" />
            <Stop offset="28%" stopColor="#d5dade" />
            <Stop offset="62%" stopColor="#7d848b" />
            <Stop offset="100%" stopColor="#1f2327" />
          </SvgLinearGradient>
          <SvgLinearGradient id={frontLowerBandGradientId} x1="0" y1={metrics.tileHeight} x2="0" y2={metrics.tileHeight + frontFaceHeight} gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#eff2f4" />
            <Stop offset="26%" stopColor="#d5dade" />
            <Stop offset="60%" stopColor="#7c838b" />
            <Stop offset="100%" stopColor="#1d2125" />
          </SvgLinearGradient>
          <SvgLinearGradient id={frontFaceGradientId} x1="0" y1={metrics.tileHeight} x2="0" y2={metrics.tileHeight + frontFaceHeight} gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor={frontTopColor} />
            <Stop offset="34%" stopColor={frontMidColor} />
            <Stop offset="56%" stopColor="#6f767d" />
            <Stop offset="100%" stopColor={frontBotColor} />
          </SvgLinearGradient>
          <Mask id={bottomLeftStripMaskId} x={0} y={0} width={shellWidth} height={shellHeight}>
            <Rect x={0} y={0} width={shellWidth} height={shellHeight} fill="#fff" />
            {showLeftBottomStrip ? (
              <Rect
                x={-1}
                y={frontLeftWedgeTopY - 1}
                width={7.2}
                height={metrics.tileHeight + bottomDepthY - frontLeftWedgeTopY + 3}
                fill="#000"
              />
            ) : null}
          </Mask>
        </Defs>
        <G transform={`translate(0 ${stackVerticalOffset})`}>
        {effectiveShowRightFace ? (
          <>
            <Path d={rightFaceUpperPath} fill={sideUpperFill} />
            <Path d={rightFaceLowerPath} fill={sideLowerFill} />
            {rightVisibleLayerCount > 1
              ? rightLayerBands.map((band, index) => (
                  <G key={`right-stack-fill-${tile.id}-${index}`}>
                    <Path d={band.upperPath} fill={rightLayerLightFill} fillOpacity={0.96} />
                    <Path d={band.lowerPath} fill={rightLayerDarkFill} fillOpacity={0.98} />
                  </G>
                ))
              : null}
            {rightLayerBands.slice(0, -1).map((band, index) => (
              <Path
                key={`right-stack-boundary-${tile.id}-${index}`}
                d={band.boundaryPath}
                fill="none"
                stroke={layerBoundaryStroke}
                strokeWidth={1.42}
                strokeOpacity={1}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            <Path d={rightFaceSplitPath} fill="none" stroke={sideSplitStroke} strokeWidth={0.72} strokeOpacity={0.52} strokeLinecap="round" />
            <Path d={rightFaceOuterPath} fill="none" stroke={sideOuterEdgeStroke} strokeWidth={1.02} strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : null}
        {effectiveShowBottomFace ? (
          <G mask={showLeftBottomStrip ? `url(#${bottomLeftStripMaskId})` : undefined}>
            <Path d={bottomFaceUpperPath} fill={sideUpperFill} opacity={0.82} />
            <Path d={bottomFaceLowerPath} fill={sideLowerFill} opacity={0.86} />
            {!showLeftBottomStrip ? <Path d={bottomFaceSplitPath} fill="none" stroke={bottomSplitStroke} strokeWidth={0.9} strokeLinecap="round" /> : null}
            {!showLeftBottomStrip ? <Path d={bottomFaceBackEdgePath} fill="none" stroke={bottomEdgeStroke} strokeWidth={0.7} strokeLinecap="round" strokeLinejoin="round" /> : null}
            <Path d={frontFaceVisiblePath} fill={`url(#${frontFaceGradientId})`} fillRule="evenodd" />
            <Path d={frontLowerBandVisiblePath} fill={frontLowerBandFill} fillRule="evenodd" opacity={0.96} />
            {bottomVisibleLayerCount > 1
              ? frontLayerBands.map((band, index) => (
                  <G key={`front-stack-fill-${tile.id}-${index}`}>
                    <Path d={band.upperPath} fill={frontLayerLightFill} fillOpacity={0.95} />
                    <Path d={band.lowerPath} fill={frontLayerDarkFill} fillOpacity={0.98} />
                  </G>
                ))
              : null}
            {frontLayerBoundaryPaths.map((boundaryPath, index) => (
              <Path
                key={`front-stack-boundary-${tile.id}-${index}`}
                d={boundaryPath}
                fill="none"
                stroke={layerBoundaryStroke}
                strokeWidth={1.34}
                strokeOpacity={0.96}
                strokeLinecap="round"
              />
            ))}
            <Path
              d={`M ${frontFaceSplitStartX} ${frontFaceSplitY} L ${metrics.tileWidth - 1.5} ${frontFaceSplitY}`}
              fill="none"
              stroke={frontSplitStroke}
              strokeWidth={0.9}
              strokeLinecap={showLeftBottomStrip ? "butt" : "round"}
            />
            <Path d={frontFaceOutlinePath} fill="none" stroke={frontOuterEdgeStroke} strokeWidth={1.08} strokeLinecap={showLeftBottomStrip ? "butt" : "round"} strokeLinejoin="round" />
          </G>
        ) : null}
        {showCornerLink ? (
          <Path
            d={frontRightCornerLinkPath}
            fill="none"
            stroke={cornerLinkStroke}
            strokeWidth={0.74}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {frontRightCornerTrimPath ? <Path d={frontRightCornerTrimPath} fill={boardBackdropFill} /> : null}
        {showTopFace ? (
          <>
            <Rect
              x={topFaceLeft}
              y={0}
              width={metrics.tileWidth}
              height={metrics.tileHeight}
              rx={metrics.borderRadius}
              fill={`url(#${gradientId})`}
              stroke="none"
            />
            <Path
              d={topFaceOutlinePath}
              fill="none"
              stroke={edgeStroke}
              strokeWidth={selected || highlighted ? 1.8 : 1.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {topFaceJoinPath ? (
              <Path
                d={topFaceJoinPath}
                fill="none"
                stroke={topFaceJoinStroke}
                strokeWidth={1.1}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
            <Rect
              x={topFaceLeft}
              y={0}
              width={metrics.tileWidth}
              height={metrics.tileHeight}
              rx={metrics.borderRadius}
              fill={`url(#${lightGradientId})`}
              stroke="none"
            />
            <Rect
              x={topFaceLeft}
              y={0}
              width={metrics.tileWidth}
              height={metrics.tileHeight}
              rx={metrics.borderRadius}
              fill={freeTileGlow}
              stroke={freeTileEdgeGlow}
              strokeWidth={freeTileEdgeGlow === "transparent" ? 0 : 0.85}
            />
            <Path
              d={[
                `M ${topFaceLeft + bevelInset} ${bevelInset}`,
                `L ${topFaceLeft + metrics.tileWidth - bevelInset} ${bevelInset}`,
                !effectiveShowRightFace ? `L ${topFaceLeft + metrics.tileWidth - bevelInset} ${metrics.tileHeight - bevelInset}` : null,
              ]
                .filter(Boolean)
                .join(" ")}
              fill="none"
              stroke={topBevelStroke}
              strokeWidth={1}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d={[
                `M ${topFaceLeft + bevelInset} ${bevelInset}`,
                `L ${topFaceLeft + bevelInset} ${metrics.tileHeight - bevelInset}`,
                !effectiveShowBottomFace ? `L ${topFaceLeft + metrics.tileWidth - bevelInset} ${metrics.tileHeight - bevelInset}` : null,
              ]
                .filter(Boolean)
                .join(" ")}
              fill="none"
              stroke={bottomBevelStroke}
              strokeWidth={1.05}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Rect
              x={topFaceLeft + artInset * 0.4}
              y={artInset * 0.35}
              width={Math.max(14, metrics.tileWidth - artInset * 0.3)}
              height={Math.max(16, metrics.tileHeight - artInset * 0.24)}
              rx={frameRadius}
              fill={artFrameFill}
              stroke="#eadfc9"
              strokeWidth={0.9}
            />
            <Rect
              x={topFaceLeft + artInset * 0.4}
              y={artInset * 0.35}
              width={Math.max(14, metrics.tileWidth - artInset * 0.3)}
              height={Math.max(16, metrics.tileHeight - artInset * 0.24)}
              rx={frameRadius}
              fill={lockWash}
              stroke="none"
            />
          </>
        ) : null}
        </G>
      </Svg>
      {selected ? (
        <AnimatedSvg
          pointerEvents="none"
          width={shellWidth}
          height={shellHeight}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            opacity: selectedPulse.interpolate({ inputRange: [0, 1], outputRange: [0.22, 0.46] }),
          }}
        >
          <G transform={`translate(0 ${stackVerticalOffset})`}>
            {effectiveShowRightFace ? (
              <>
                <Path d={rightFaceUpperPath} fill="rgba(50,230,110,0.95)" />
                <Path d={rightFaceLowerPath} fill="rgba(50,230,110,0.95)" />
              </>
            ) : null}
            {effectiveShowBottomFace ? (
              <>
                <Path d={frontFaceVisiblePath} fill="rgba(50,230,110,0.95)" fillRule="evenodd" />
                <Path d={bottomFaceUpperPath} fill="rgba(50,230,110,0.82)" />
                <Path d={bottomFaceLowerPath} fill="rgba(50,230,110,0.82)" />
              </>
            ) : null}
            {frontRightCornerTrimPath ? <Path d={frontRightCornerTrimPath} fill={boardBackdropFill} /> : null}
            {showTopFace ? (
              <Rect
                x={topFaceLeft}
                y={0}
                width={metrics.tileWidth}
                height={metrics.tileHeight}
                rx={metrics.borderRadius}
                fill="rgba(50,230,110,0.95)"
              />
            ) : null}
          </G>
        </AnimatedSvg>
      ) : null}
      {highlighted && showTopFace ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: topFaceLeft,
            top: stackVerticalOffset,
            width: metrics.tileWidth,
            height: metrics.tileHeight,
            borderRadius: metrics.borderRadius,
            backgroundColor: "rgba(30,160,255,1)",
            opacity: highlightedPulse.interpolate({ inputRange: [0, 1], outputRange: [0.28, 0.60] }),
          }}
        />
      ) : null}
      {showTopFace ? (
        <View
          pointerEvents="none"
          style={[
            styles.tileArtFrame,
            {
              left: topFaceLeft + artInset,
              top: stackVerticalOffset + artInset,
              width: artFrameWidth,
              height: artFrameHeight,
              borderRadius: frameRadius,
              padding: Math.max(0.5, artInset * 0.1),
            },
          ]}
        >
          <TileIconArt face={face} />
        </View>
      ) : null}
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

function LevelSelectionModal({
  currentLevel,
  unlockedLevel,
  levelBestTimes,
  muted,
  onToggleMute,
  onSelectLevel,
  onExit,
}: {
  currentLevel: number;
  unlockedLevel: number;
  levelBestTimes: LevelBestTimes;
  muted: boolean;
  onToggleMute: () => void;
  onSelectLevel: (level: number) => void;
  onExit: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const visibleGroupCount = getVisibleGroupCount();
  const scrollRef = useRef<ScrollView | null>(null);
  const groupOffsetYRef = useRef<Record<number, number>>({});
  const pulseValue = useRef(new Animated.Value(0)).current;
  const focusGroupIndex = getLevelGroupIndex(currentLevel);
  const compactLevelCards = windowWidth <= 380;
  const veryCompactLevelCards = windowWidth <= 340;

  function scrollToFocusedGroup(groupIndex: number, animated: boolean) {
    const groupOffsetY = groupOffsetYRef.current[groupIndex];

    if (groupOffsetY === undefined) {
      return;
    }

    scrollRef.current?.scrollTo({
      y: Math.max(0, groupOffsetY - 10),
      animated,
    });
  }

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseValue, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseValue, {
          toValue: 0,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();
    return () => loop.stop();
  }, [pulseValue]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      scrollToFocusedGroup(focusGroupIndex, false);
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [focusGroupIndex]);

  return (
    <View style={styles.overlayRoot}>
      <View style={[styles.levelPickerCard, { paddingTop: Math.max(insets.top, 10) + 4, paddingBottom: Math.max(insets.bottom, 8) }]}>
        <LevelPickerBackground />
        <View style={styles.levelPickerHeader}>
          <MusicToggleButton muted={muted} onToggle={onToggleMute} variant="elevated" />
          <ExitIconButton onPress={onExit} />
        </View>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.levelPickerScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.groupStack}>
            {Array.from({ length: visibleGroupCount }, (_, groupIndex) => {
              const { startLevel } = getLevelRangeForGroup(groupIndex);
              const groupSymbolFace = getLevelGroupSymbolFaceId(groupIndex);

              return (
                <View
                  key={groupIndex}
                  style={styles.groupCard}
                  onLayout={(event) => {
                    groupOffsetYRef.current[groupIndex] = event.nativeEvent.layout.y;

                    if (groupIndex === focusGroupIndex) {
                      scrollToFocusedGroup(groupIndex, false);
                    }
                  }}
                >
                  <View style={styles.groupContent}> 
                    <View style={styles.groupHeaderRow}>
                      <View style={styles.groupHeaderMain}>
                        <Text style={styles.groupTitle}>{getTileFace(groupSymbolFace).name}</Text>
                      </View>
                    </View>
                    <View style={styles.levelGridWrap}>
                      <View pointerEvents="none" style={styles.groupBackdrop}>
                        <View style={styles.groupBackdropArt}>
                          <TileArtGraphic face={getTileFace(groupSymbolFace)} />
                        </View>
                      </View>
                      <View style={styles.levelGrid}>
                      {Array.from({ length: LEVELS_PER_GROUP }, (_, offset) => {
                        const level = startLevel + offset;
                        const levelUnlocked = level <= unlockedLevel;
                        const levelEntries = levelBestTimes[String(level)] ?? [];
                        const bestTime = levelEntries[0]?.durationMs ?? null;
                        const recordBadgeProgress = getLevelRecordBadgeProgress(levelEntries);
                        const recordBadgeLabel = getLevelRecordBadgeLabel(recordBadgeProgress);
                        const isCurrent = currentLevel === level;
                        return (
                          <Pressable
                            key={level}
                            disabled={!levelUnlocked}
                            onPress={() => onSelectLevel(level)}
                            style={({ pressed }) => [
                              styles.levelCard,
                              compactLevelCards ? styles.levelCardCompact : null,
                              veryCompactLevelCards ? styles.levelCardVeryCompact : null,
                              !levelUnlocked ? styles.levelCardLocked : null,
                              bestTime !== null ? styles.levelCardCompleted : null,
                              isCurrent ? styles.levelCardCurrent : null,
                              pressed && levelUnlocked ? styles.levelCardPressed : null,
                            ]}
                          >
                            {isCurrent ? (
                              <Animated.View
                                pointerEvents="none"
                                style={[
                                  styles.levelCardCurrentGlow,
                                  {
                                    opacity: pulseValue.interpolate({ inputRange: [0, 1], outputRange: [0.28, 0.78] }),
                                    transform: [{ scale: pulseValue.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }],
                                  },
                                ]}
                              />
                            ) : null}
                            <Text
                              style={[
                                styles.levelCardNumber,
                                compactLevelCards ? styles.levelCardNumberCompact : null,
                                veryCompactLevelCards ? styles.levelCardNumberVeryCompact : null,
                                !levelUnlocked ? styles.levelCardNumberLocked : null,
                              ]}
                            >
                              {level}
                            </Text>
                            {!levelUnlocked ? (
                              <View pointerEvents="none" style={styles.levelCardCenter}>
                                <Text style={styles.levelCardLock}>🔒</Text>
                              </View>
                            ) : null}
                            {levelUnlocked && bestTime !== null ? (
                              <View
                                pointerEvents="none"
                                style={[
                                  styles.levelCardCenter,
                                  styles.levelCardTimeWrap,
                                  compactLevelCards ? styles.levelCardTimeWrapCompact : null,
                                  veryCompactLevelCards ? styles.levelCardTimeWrapVeryCompact : null,
                                ]}
                              >
                                <Text
                                  numberOfLines={1}
                                  adjustsFontSizeToFit
                                  minimumFontScale={0.72}
                                  style={[
                                    styles.levelCardMeta,
                                    compactLevelCards ? styles.levelCardMetaCompact : null,
                                    veryCompactLevelCards ? styles.levelCardMetaVeryCompact : null,
                                  ]}
                                >
                                  {formatElapsedTime(bestTime)}
                                </Text>
                              </View>
                            ) : null}
                            {levelUnlocked && recordBadgeProgress > 0 ? (
                              <View pointerEvents="none" style={styles.levelCardBadgeWrap}>
                                {recordBadgeProgress >= 3 ? (
                                  <ThreePointCrown size={22} fill="#d9b04d" stroke="#8d5c00" />
                                ) : (
                                  <Text style={styles.levelCardBadge}>{recordBadgeLabel}</Text>
                                )}
                              </View>
                            ) : null}
                          </Pressable>
                        );
                      })}
                      </View>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

// ─── Background music ─────────────────────────────────────────────────────────

function useMusicPlayer(source: number) {
  const player = useMemo(() => createAudioPlayer(source), [source]);
  const [muted, setMuted] = useState(() => cachedMusicMutedPreference ?? true);
  const [preferenceLoaded, setPreferenceLoaded] = useState(cachedMusicMutedPreference !== null);
  const [isLoaded, setIsLoaded] = useState(() => player.isLoaded);
  const mutedRef = useRef(cachedMusicMutedPreference ?? true);
  const appStateRef = useRef(AppState.currentState);
  const fadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function stopFade() {
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }
  }

  function fadeInPlayback() {
    stopFade();
    player.loop = true;
    player.volume = 0;

    try {
      player.play();
    } catch {}

    let step = 0;
    const stepDuration = Math.max(30, Math.round(MUSIC_FADE_IN_MS / MUSIC_FADE_IN_STEPS));
    fadeIntervalRef.current = setInterval(() => {
      step += 1;
      player.volume = Math.min(1, step / MUSIC_FADE_IN_STEPS);

      if (step >= MUSIC_FADE_IN_STEPS) {
        stopFade();
        player.volume = 1;
      }
    }, stepDuration);
  }

  function pausePlayback() {
    stopFade();
    try { player.volume = 0; } catch {}
    try { player.pause(); } catch {}
  }

  function syncPlayback(nextMuted: boolean) {
    if (!preferenceLoaded || !isLoaded) {
      return;
    }

    player.loop = true;

    if (nextMuted || appStateRef.current !== "active") {
      pausePlayback();
      return;
    }

    fadeInPlayback();
  }

  useEffect(() => {
    setIsLoaded(player.isLoaded);

    if (player.isLoaded) {
      return;
    }

    const intervalId = setInterval(() => {
      try {
        if (player.isLoaded) {
          setIsLoaded(true);
          clearInterval(intervalId);
        }
      } catch {
        clearInterval(intervalId);
      }
    }, 120);

    return () => {
      clearInterval(intervalId);
    };
  }, [player]);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: "doNotMix",
    }).catch(() => {});

    player.volume = 0;

    loadMusicMutedPreference()
      .then((savedMuted) => {
        mutedRef.current = savedMuted;
        setMuted(savedMuted);
        setPreferenceLoaded(true);
      })
      .catch(() => {
        mutedRef.current = false;
        setMuted(false);
        setPreferenceLoaded(true);
      });

    return () => {
      pausePlayback();
      try { player.remove(); } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      appStateRef.current = nextState;

      if (!preferenceLoaded || !isLoaded) {
        return;
      }

      if (nextState === "active") {
        syncPlayback(mutedRef.current);
      } else {
        pausePlayback();
      }
    });

    return () => sub.remove();
  }, [isLoaded, player, preferenceLoaded]);

  useEffect(() => {
    syncPlayback(muted);
  }, [isLoaded, muted, player, preferenceLoaded]);

  function toggleMute() {
    const next = !muted;
    mutedRef.current = next;
    setMuted(next);
    setPreferenceLoaded(true);
    persistMusicMutedPreference(next).catch(() => {});
  }

  return { muted, toggleMute };
}

function useSoundEffect(source: number, enabled: boolean, volume: number) {
  const player = useMemo(() => createAudioPlayer(source), [source]);
  const [isLoaded, setIsLoaded] = useState(() => player.isLoaded);

  useEffect(() => {
    setIsLoaded(player.isLoaded);

    if (player.isLoaded) {
      return;
    }

    const intervalId = setInterval(() => {
      try {
        if (player.isLoaded) {
          setIsLoaded(true);
          clearInterval(intervalId);
        }
      } catch {
        clearInterval(intervalId);
      }
    }, 120);

    return () => {
      clearInterval(intervalId);
    };
  }, [player]);

  useEffect(() => {
    player.loop = false;
    player.volume = volume;

    return () => {
      try { player.pause(); } catch {}
      try { player.remove(); } catch {}
    };
  }, [player, volume]);

  function play() {
    if (!enabled || !isLoaded) {
      return;
    }

    try { player.pause(); } catch {}

    void player.seekTo(0)
      .catch(() => {})
      .finally(() => {
        try {
          player.volume = volume;
          player.play();
        } catch {}
      });
  }

  return play;
}

function useBoardBackgroundTheme() {
  const [themeId, setThemeId] = useState<BoardBackgroundThemeId>(() => cachedBoardBackgroundThemePreference ?? DEFAULT_BOARD_BACKGROUND_THEME);

  useEffect(() => {
    let active = true;

    loadBoardBackgroundThemePreference()
      .then((savedTheme) => {
        if (active) {
          setThemeId(savedTheme);
        }
      })
      .catch(() => {
        if (active) {
          setThemeId(DEFAULT_BOARD_BACKGROUND_THEME);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  function cycleTheme() {
    setThemeId((current) => {
      const currentIndex = BOARD_BACKGROUND_THEME_ORDER.indexOf(current);
      const nextTheme = BOARD_BACKGROUND_THEME_ORDER[(currentIndex + 1 + BOARD_BACKGROUND_THEME_ORDER.length) % BOARD_BACKGROUND_THEME_ORDER.length];
      persistBoardBackgroundThemePreference(nextTheme).catch(() => {});
      return nextTheme;
    });
  }

  return { themeId, cycleTheme };
}

function MusicToggleButton({
  muted,
  onToggle,
  variant = "default",
}: {
  muted: boolean;
  onToggle: () => void;
  variant?: "default" | "elevated";
}) {
  const iconColor = variant === "elevated"
    ? muted ? "rgba(255,255,255,0.58)" : "rgba(255,255,255,0.92)"
    : muted ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.85)";

  return (
    <Pressable
      onPress={onToggle}
      style={({ pressed }) => [
        styles.musicToggleBtn,
        variant === "elevated" ? styles.musicToggleBtnElevated : null,
        pressed && (variant === "elevated" ? styles.exitIconBtnPressed : styles.musicToggleBtnPressed),
      ]}
    >
      <Svg width={26} height={26} viewBox="0 0 24 24">
        {/* Speaker body */}
        <Path
          d="M3 9 L3 15 L7 15 L13 20 L13 4 L7 9 Z"
          stroke={iconColor}
          strokeWidth={1.8}
          fill={muted ? "none" : iconColor}
          fillOpacity={muted ? 0 : 0.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {muted ? (
          /* X lines when muted */
          <>
            <Path d="M17 9 L22 14" stroke="rgba(255,90,90,0.9)" strokeWidth={2.1} strokeLinecap="round" />
            <Path d="M22 9 L17 14" stroke="rgba(255,90,90,0.9)" strokeWidth={2.1} strokeLinecap="round" />
          </>
        ) : (
          /* Sound waves when playing */
          <>
            <Path
              d="M16 8.5 C17.5 10 17.5 14 16 15.5"
              stroke={iconColor}
              strokeWidth={1.8}
              fill="none"
              strokeLinecap="round"
            />
            <Path
              d="M18.5 6.5 C21 9 21 15 18.5 17.5"
              stroke={iconColor}
              strokeWidth={1.8}
              fill="none"
              strokeLinecap="round"
            />
          </>
        )}
      </Svg>
    </Pressable>
  );
}

function BackgroundToggleButton({
  themeId,
  onToggle,
  variant = "default",
}: {
  themeId: BoardBackgroundThemeId;
  onToggle: () => void;
  variant?: "default" | "elevated";
}) {
  const theme = BOARD_BACKGROUND_THEMES[themeId];
  const iconColor = variant === "elevated"
    ? "rgba(255,255,255,0.92)"
    : "rgba(255,255,255,0.85)";

  return (
    <Pressable
      onPress={onToggle}
      style={({ pressed }) => [
        styles.musicToggleBtn,
        variant === "elevated" ? styles.musicToggleBtnElevated : null,
        pressed && (variant === "elevated" ? styles.exitIconBtnPressed : styles.musicToggleBtnPressed),
      ]}
    >
      <Svg width={26} height={26} viewBox="0 0 24 24">
        <Rect x="3.5" y="4.5" width="17" height="15" rx="4.5" fill={theme.iconAccent} fillOpacity="0.16" stroke={iconColor} strokeWidth="1.3" />
        <Path d="M6 17.5 C8.2 14.4 10.6 13.1 12.7 14.4 C14.9 15.8 16.5 15.5 18 12.8" stroke={iconColor} strokeWidth="1.5" fill="none" strokeLinecap="round" />
        {themeId === "bamboo" ? (
          <>
            <Path d="M9.2 14.2 C10.6 11.8 11.8 10.4 13.1 8.2" stroke={theme.iconAccent} strokeWidth="1.7" fill="none" strokeLinecap="round" />
            <Path d="M11.5 10.8 C12.8 10.3 13.9 9.5 14.9 8" stroke={theme.iconAccent} strokeWidth="1.4" fill="none" strokeLinecap="round" />
            <Path d="M10.4 12.5 C9.2 12.3 8.2 11.8 7.3 10.9" stroke={theme.iconAccent} strokeWidth="1.4" fill="none" strokeLinecap="round" />
          </>
        ) : null}
        {themeId === "sakura" ? (
          <>
            <Circle cx="12" cy="11.6" r="1.2" fill={theme.iconAccent} />
            {Array.from({ length: 5 }, (_, index) => {
              const angle = (Math.PI * 2 * index) / 5;
              const dx = Math.cos(angle) * 2.5;
              const dy = Math.sin(angle) * 2.5;
              return <Ellipse key={index} cx={12 + dx} cy={11.6 + dy} rx="1.15" ry="1.7" fill={theme.iconAccent} rotation={(index * 72) + 18} originX={12 + dx} originY={11.6 + dy} />;
            })}
          </>
        ) : null}
        {themeId === "pond" ? (
          <>
            <Ellipse cx="11.2" cy="11.3" rx="4.7" ry="2.1" fill="none" stroke={theme.iconAccent} strokeWidth="1.3" />
            <Ellipse cx="11.2" cy="11.3" rx="2.8" ry="1.2" fill="none" stroke={theme.iconAccent} strokeWidth="1.1" />
            <Ellipse cx="15.8" cy="9" rx="1.7" ry="1" fill={theme.iconAccent} rotation="-20" originX="15.8" originY="9" />
          </>
        ) : null}
      </Svg>
    </Pressable>
  );
}

function ExitIconButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.exitIconBtn, pressed && styles.musicToggleBtnPressed]}
    >
      <Svg width={24} height={24} viewBox="0 0 24 24">
        <Path
          d="M9 4H5.8C4.81 4 4 4.81 4 5.8v12.4C4 19.19 4.81 20 5.8 20H9"
          stroke="rgba(255,255,255,0.88)"
          strokeWidth={1.9}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M13 8l5 4-5 4"
          stroke="rgba(255,255,255,0.96)"
          strokeWidth={2.2}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M8 12h10"
          stroke="rgba(255,255,255,0.96)"
          strokeWidth={2.2}
          fill="none"
          strokeLinecap="round"
        />
      </Svg>
    </Pressable>
  );
}

function getMenuBuildSummary() {
  const appVersion = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? "?";
  const buildVersion = Application.nativeBuildVersion ?? null;
  const buildDate = (Constants.expoConfig?.extra as Record<string, string | undefined> | undefined)?.buildDate?.split(" ")?.[0] ?? null;
  const versionLabel = buildVersion ? `v${appVersion} (${buildVersion})` : `v${appVersion}`;

  return buildDate ? `${versionLabel} · ${buildDate}` : versionLabel;
}

function MenuScreen({
  preview,
  onStartNew,
  onStartLevel,
  onContinue,
  onExitApp,
}: {
  preview: SavePreview | null;
  onStartNew: () => void;
  onStartLevel: (level: number) => void;
  onContinue: () => void;
  onExitApp: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { muted, toggleMute } = useMusicPlayer(require("../../assets/audio/music-in-menu.m4a"));
  const [confirmingNewGame, setConfirmingNewGame] = useState(false);
  const [levelBestTimes, setLevelBestTimes] = useState<LevelBestTimes>({});
  const [levelPickerVisible, setLevelPickerVisible] = useState(false);
  const previewFaces = useMemo<MahjongFaceId[]>(() => ["persian", "maineCoon", "norwegianForest", "burmese"], []);
  const unlockedLevel = useMemo(() => getUnlockedLevel(preview, levelBestTimes), [preview, levelBestTimes]);
  const focusedLevel = preview?.level ?? unlockedLevel;
  const buildSummary = useMemo(() => getMenuBuildSummary(), []);

  useEffect(() => {
    let active = true;

    loadLevelBestTimes()
      .then((savedTimes) => {
        if (active) {
          setLevelBestTimes((current) => mergeLoadedLevelBestTimes(current, savedTimes));
        }
      })
      .catch(() => {
        if (active) {
          setLevelBestTimes({});
        }
      });

    return () => {
      active = false;
    };
  }, []);

  function handleStartNew() {
    setConfirmingNewGame(true);
  }

  function handlePlay() {
    setLevelPickerVisible(true);
  }

  function handleSelectLevel(level: number) {
    setLevelPickerVisible(false);

    if (preview?.level === level) {
      onContinue();
      return;
    }

    onStartLevel(level);
  }

  return (
    <LinearGradient colors={["#12121f", "#1f2940", "#533056"]} style={styles.screenFill}>
      <SafeAreaView style={styles.screenFill}>
        <StatusBar style="light" />
        {!levelPickerVisible ? (
          <View style={[styles.musicToggleCorner, styles.menuCornerControls, { top: Math.max(insets.top, 16), right: Math.max(insets.right, 16) }] }>
            <MusicToggleButton muted={muted} onToggle={toggleMute} />
            <ExitIconButton onPress={onExitApp} />
          </View>
        ) : null}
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
            <Text style={styles.heroPanelText}>Собирай совпадающие пары свободных плиток, открывай новые уровни. Получай бонусы за серии. Получай награды за рекордные повторные прохождения уровней на скорость.</Text>
          </View>

          <View style={styles.menuActionStack}>
            <ActionButton label="Играть" onPress={handlePlay} />
            <ActionButton label="Новая игра" onPress={handleStartNew} tone="secondary" />
          </View>

          {preview ? (
            <View style={styles.previewCard}>
              <Text style={styles.previewTitle}>Сохраненная игра</Text>
              <Text style={styles.previewLine}>Уровень: {preview.level}</Text>
              <Text style={styles.previewLine}>Обновлён: {formatPreviewTime(preview.updatedAt)}</Text>
            </View>
          ) : null}

          <Text style={styles.menuVersionLabel}>
            {buildSummary}
          </Text>
        </ScrollView>
        {confirmingNewGame ? (
          <OverlayCard
            title="Начать заново?"
            subtitle="Будет сброшена вся информация по ранее пройденным уровням, все лучшие времена и текущий прогресс. Игра начнётся заново с первого уровня."
            actions={[
              { label: "Отмена", tone: "secondary", onPress: () => setConfirmingNewGame(false) },
              { label: "Новая игра", tone: "primary", onPress: () => { setConfirmingNewGame(false); onStartNew(); } },
            ]}
          />
        ) : null}
        {levelPickerVisible ? (
          <LevelSelectionModal
            currentLevel={focusedLevel}
            unlockedLevel={unlockedLevel}
            levelBestTimes={levelBestTimes}
            muted={muted}
            onToggleMute={toggleMute}
            onSelectLevel={handleSelectLevel}
            onExit={() => setLevelPickerVisible(false)}
          />
        ) : null}
      </SafeAreaView>
    </LinearGradient>
  );
}

function GameScreen({
  launchMode,
  initialLevel,
  onReturnToMenu,
}: {
  launchMode: "new" | "continue" | "level";
  initialLevel?: number;
  onReturnToMenu: () => void;
}) {
  const insets = useSafeAreaInsets();
  const totalLevelCount = LEVEL_GROUP_COUNT * LEVELS_PER_GROUP;
  const initialGameLevel = launchMode === "level" ? Math.max(1, initialLevel ?? 1) : 1;
  const { themeId: boardThemeId, cycleTheme: cycleBoardTheme } = useBoardBackgroundTheme();
  const { muted: musicMuted, toggleMute: toggleMusic } = useMusicPlayer(getGameMusicSourceForTheme(boardThemeId));
  const playClearSound = useSoundEffect(require("../../assets/audio/sand-swish-whisper.wav"), !musicMuted, CLEAR_SOUND_VOLUME);
  const [levelBestTimes, setLevelBestTimes] = useState<LevelBestTimes>({});
  const levelBestTimesRef = useRef<LevelBestTimes>({});
  const levelBestTimesPersistPromiseRef = useRef<Promise<void> | null>(null);
  const [pendingUnlockedLevel, setPendingUnlockedLevel] = useState(() => Math.max(1, initialGameLevel));
  const [boardViewport, setBoardViewport] = useState({
    width: SCREEN_WIDTH - 24,
    height: BOARD_FALLBACK_HEIGHT,
  });
  const boardCardLayoutRef = useRef<LayoutBox>({
    x: 0,
    y: 0,
    width: SCREEN_WIDTH - 24,
    height: BOARD_FALLBACK_HEIGHT,
  });
  const hintsChipLayoutRef = useRef<LayoutBox | null>(null);
  const reshufflesChipLayoutRef = useRef<LayoutBox | null>(null);
  const [removalGhosts, setRemovalGhosts] = useState<RemovalGhost[]>([]);
  const [hintRewardFlights, setHintRewardFlights] = useState<HintRewardFlight[]>([]);
  const [displayElapsedMs, setDisplayElapsedMs] = useState(0);
  const [levelPickerVisible, setLevelPickerVisible] = useState(launchMode === "new");
  const [levelPickerFocusLevel, setLevelPickerFocusLevel] = useState(initialGameLevel);
  const hintChipPulse = useRef(new Animated.Value(0)).current;
  const reshufflesChipPulse = useRef(new Animated.Value(0)).current;
  const boardWarningFlash = useRef(new Animated.Value(0)).current;
  const [boardWarningAutoDetected, setBoardWarningAutoDetected] = useState(false);
  const boardWarningTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boardWarningTokenRef = useRef(0);
  const [session, setSession] = useState<SessionState>(() => {
    if (launchMode === "continue" || launchMode === "new") {
      return {
        ...buildNewSession(1),
        loaded: false,
        message: launchMode === "new" ? "Выбери уровень." : "Загрузка расклада...",
      };
    }

    return buildNewSession(initialGameLevel);
  });
  const currentLevelRecordMs = levelBestTimes[String(session.levelConfig.level)]?.[0]?.durationMs ?? null;
  const currentGroupName = getTileFace(
    getLevelGroupSymbolFaceId(getLevelGroupIndex(session.levelConfig.level)),
  ).name;
  const completionOverlay = session.overlay?.kind === "level-complete" || session.overlay?.kind === "all-levels-complete"
    ? session.overlay
    : null;
  const currentCompletionEntry = completionOverlay?.bestTimes.find((entry) => entry.completedAt === completionOverlay.currentCompletionAt) ?? null;
  const completionRecordImprovementAward = currentCompletionEntry?.recordImprovementAward ?? null;
  const completionRecordImprovementText = getRecordImprovementText(completionRecordImprovementAward);

  function commitLevelBestTimes(next: LevelBestTimes, persist = false) {
    levelBestTimesRef.current = next;
    setLevelBestTimes(next);

    if (!persist) {
      return;
    }

    const persistPromise = persistLevelBestTimes(next)
      .catch(() => {})
      .finally(() => {
        if (levelBestTimesPersistPromiseRef.current === persistPromise) {
          levelBestTimesPersistPromiseRef.current = null;
        }
      });

    levelBestTimesPersistPromiseRef.current = persistPromise;
  }

  function updateLevelBestTimes(transform: (current: LevelBestTimes) => LevelBestTimes, persist = false) {
    const next = transform(levelBestTimesRef.current);
    commitLevelBestTimes(next, persist);
    return next;
  }

  async function waitForLevelBestTimesPersistence() {
    try {
      await levelBestTimesPersistPromiseRef.current;
    } catch {}
  }

  function cancelBoardWarningNotice() {
    boardWarningTokenRef.current += 1;

    if (boardWarningTimeoutRef.current) {
      clearTimeout(boardWarningTimeoutRef.current);
      boardWarningTimeoutRef.current = null;
    }

    boardWarningFlash.stopAnimation();
    boardWarningFlash.setValue(0);
    setBoardWarningAutoDetected(false);
  }

  function scheduleBoardWarning(notice: BoardWarningNotice) {
    cancelBoardWarningNotice();
    const token = boardWarningTokenRef.current;
    const isAutoDetected = notice.autoDetected ?? false;

    boardWarningTimeoutRef.current = setTimeout(() => {
      boardWarningTimeoutRef.current = null;

      if (token !== boardWarningTokenRef.current) {
        return;
      }

      boardWarningFlash.setValue(0);
      setBoardWarningAutoDetected(isAutoDetected);

      if (Platform.OS === "android") {
        Vibration.vibrate(isAutoDetected ? [0, 40, 60, 60] : [0, 24]);
      } else {
        Vibration.vibrate(isAutoDetected ? 36 : 16);
      }

      Animated.sequence([
        Animated.timing(boardWarningFlash, {
          toValue: 1,
          duration: isAutoDetected ? 240 : 170,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(boardWarningFlash, {
          toValue: 0,
          duration: isAutoDetected ? 320 : 220,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        if (token !== boardWarningTokenRef.current) {
          return;
        }

        setBoardWarningAutoDetected(false);
        updateSession((current) => ({
          ...current,
          overlay: notice.overlay,
          message: notice.message,
        }));
      });
    }, isAutoDetected ? 520 : 220);
  }

  useEffect(() => {
    levelBestTimesRef.current = levelBestTimes;
  }, [levelBestTimes]);

  useEffect(() => () => {
    cancelBoardWarningNotice();
  }, []);

  useEffect(() => {
    let active = true;

    async function boot() {
      const savedLevelBestTimes = await loadLevelBestTimes();
      const savedUnlockedLevel = Math.max(1, getHighestCompletedLevel(savedLevelBestTimes) + 1);

      if (active) {
        updateLevelBestTimes((current) => mergeLoadedLevelBestTimes(current, savedLevelBestTimes));
        setPendingUnlockedLevel((current) => Math.max(current, savedUnlockedLevel));
      }

      if (launchMode === "continue") {
        const savedSession = await loadSavedSession();

        if (savedSession && active) {
          setPendingUnlockedLevel((current) => Math.max(current, savedUnlockedLevel, savedSession.level));
          setLevelPickerFocusLevel(savedSession.level);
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
            undoSnapshot: null,
            loaded: true,
          });
          return;
        }
      }

      if (active) {
        const nextLevel = launchMode === "level" ? Math.max(1, initialLevel ?? 1) : 1;
        setPendingUnlockedLevel((current) => Math.max(current, savedUnlockedLevel, nextLevel));
        setLevelPickerFocusLevel(nextLevel);
        setLevelPickerVisible(launchMode === "new");

        if (launchMode !== "new") {
          setSession((current) => (
            current.loaded && current.levelConfig.level === nextLevel
              ? current
              : buildNewSession(nextLevel)
          ));
        }
      }
    }

    void boot();

    return () => {
      active = false;
    };
  }, [initialLevel, launchMode]);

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

  // Pause timer when app goes to background, resume when it comes back
  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "background" || nextState === "inactive") {
        setSession((prev) => {
          if (!prev.loaded || prev.overlay?.kind === "level-complete") return prev;
          return {
            ...prev,
            levelElapsedMs: getSessionElapsedMs(prev),
            // Far-future start → Date.now() - levelStartedAt is negative → timer frozen at levelElapsedMs
            levelStartedAt: Date.now() + 1_000_000_000_000,
          };
        });
      } else if (nextState === "active") {
        setSession((prev) => {
          if (!prev.loaded || prev.overlay?.kind === "level-complete") return prev;
          return {
            ...prev,
            levelStartedAt: Date.now() - prev.levelElapsedMs,
          };
        });
      }
    });
    return () => sub.remove();
  }, []);

  const activeTiles = useMemo(() => session.tiles.filter((tile) => !tile.removed), [session.tiles]);
  const activeTileSlotKeys = useMemo(
    () => new Set(activeTiles.map((tile) => getSlotKey(tile))),
    [activeTiles],
  );
  const freeTileIds = useMemo(() => new Set(getFreeTiles(session.tiles).map((tile) => tile.id)), [session.tiles]);
  const bounds = useMemo(() => getLayoutBounds(activeTiles.length > 0 ? activeTiles : session.levelConfig.layout.slots), [activeTiles, session.levelConfig.layout.slots]);
  const zoomProgress = useMemo(() => {
    const totalTiles = session.levelConfig.tileCount;
    const remainingTiles = activeTiles.length;

    if (totalTiles <= 0) {
      return 0;
    }

    return clamp((totalTiles - remainingTiles) / totalTiles, 0, 1);
  }, [activeTiles.length, session.levelConfig.tileCount]);
  const boardMetrics = useMemo(
    () => getBoardMetrics(bounds, boardViewport.width, boardViewport.height, zoomProgress),
    [bounds, boardViewport.height, boardViewport.width, zoomProgress],
  );
  const completionUnlockedLevel = session.overlay?.kind === "level-complete" || session.overlay?.kind === "all-levels-complete"
    ? Math.min(totalLevelCount, session.levelConfig.level + 1)
    : session.levelConfig.level;
  const unlockedLevel = useMemo(
    () => Math.max(1, pendingUnlockedLevel, getHighestCompletedLevel(levelBestTimes) + 1, completionUnlockedLevel),
    [completionUnlockedLevel, levelBestTimes, pendingUnlockedLevel],
  );

  function animateMatchedPair(tiles: [MahjongTile, MahjongTile]) {
    const positions = tiles.map((tile) => getTileLayoutPosition(tile, boardMetrics, bounds));
    const shellW = boardMetrics.shellWidth;
    const shellH = boardMetrics.shellHeight;
    // Center of each tile
    const centers = positions.map((p) => ({ x: p.left + shellW / 2, y: p.top + shellH / 2 }));
    // Collision point: horizontally between tiles, vertically above the pair but always inside the visible board.
    const midX = (centers[0].x + centers[1].x) / 2;
    const topTileCenter = Math.min(...centers.map((c) => c.y));
    const minVisibleMidY = boardMetrics.padding + shellH * 0.72;
    const preferredMidY = topTileCenter - shellH * 0.78;
    const midY = Math.max(minVisibleMidY, preferredMidY);

    const nextGhosts = tiles.map((tile, index) => {
      const { left, top } = positions[index];
      const key = `${tile.id}:ghost:${Date.now()}:${index}`;
      const face = getTileFace(tile.faceId);

      return {
        key,
        tile,
        left,
        top,
        zIndex: 9000 + index,
        glowOpacity: new Animated.Value(0),
        glowScale: new Animated.Value(1),
        dustParticles: buildSparkleParticles(key, boardMetrics, face.lineColor),
        dustOpacity: new Animated.Value(0),
        scale: new Animated.Value(1),
        tileOpacity: new Animated.Value(1),
        translateX: new Animated.Value(0),
        translateY: new Animated.Value(0),
        collisionFlash: new Animated.Value(0),
      } satisfies RemovalGhost;
    });

    setRemovalGhosts((current) => [...current, ...nextGhosts]);
    playClearSound();

    nextGhosts.forEach((ghost, index) => {
      const tileCenter = centers[index];
      const dx = midX - tileCenter.x;
      const dy = midY - tileCenter.y;
      const FLIGHT_MS = 400;

      // Phase 1: fly straight up to collision point above the board
      const arcFlight = Animated.parallel([
        Animated.timing(ghost.translateX, {
          toValue: dx,
          duration: FLIGHT_MS,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(ghost.translateY, {
          toValue: dy,
          duration: FLIGHT_MS,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        // Scale up during ascent, compress on impact
        Animated.sequence([
          Animated.timing(ghost.scale, {
            toValue: 1.22,
            duration: Math.round(FLIGHT_MS * 0.6),
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(ghost.scale, {
            toValue: 0.88,
            duration: Math.round(FLIGHT_MS * 0.4),
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        // Green glow builds during flight
        Animated.sequence([
          Animated.timing(ghost.glowOpacity, {
            toValue: 0.8,
            duration: Math.round(FLIGHT_MS * 0.6),
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(ghost.glowOpacity, {
            toValue: 0.5,
            duration: Math.round(FLIGHT_MS * 0.4),
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        ]),
      ]);

      // Phase 2: collision flash (80ms)
      const collisionBurst = Animated.sequence([
        Animated.timing(ghost.collisionFlash, {
          toValue: 1,
          duration: 60,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(ghost.collisionFlash, {
          toValue: 0,
          duration: 120,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]);

      // Phase 3: tile fade + sparkle burst
      const SPARK_COUNT = ghost.dustParticles.length;
      const sparkAnimations = ghost.dustParticles.flatMap((particle, i) => {
        const angle = (i / SPARK_COUNT) * Math.PI * 2;
        const distance = 55 + (i % 4) * 20;
        const tx = Math.cos(angle) * distance;
        const ty = Math.sin(angle) * distance;
        const delay = (i % 5) * 15;

        return [
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(particle.opacity, {
              toValue: 0.9,
              duration: 80,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(particle.opacity, {
              toValue: 0,
              duration: 320,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(particle.translateX, {
              toValue: tx,
              duration: 400,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(particle.translateY, {
              toValue: ty,
              duration: 400,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(particle.scale, {
              toValue: 1.4,
              duration: 120,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(particle.scale, {
              toValue: 0.2,
              duration: 280,
              easing: Easing.in(Easing.cubic),
              useNativeDriver: true,
            }),
          ]),
        ];
      });

      const tileFade = Animated.timing(ghost.tileOpacity, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      });

      const glowFade = Animated.timing(ghost.glowOpacity, {
        toValue: 0,
        duration: 200,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      });

      const showDust = Animated.timing(ghost.dustOpacity, {
        toValue: 1,
        duration: 1,
        easing: Easing.linear,
        useNativeDriver: true,
      });

      // Run full sequence: fly → collision → burst
      Animated.sequence([
        arcFlight,
        Animated.parallel([
          collisionBurst,
          Animated.sequence([
            showDust,
            Animated.parallel(sparkAnimations),
          ]),
          tileFade,
          glowFade,
        ]),
      ]).start(() => {
        setRemovalGhosts((current) => current.filter((item) => item.key !== ghost.key));
      });
    });
  }

  function animateResourceChipRewardPulse(pulse: Animated.Value) {
    pulse.stopAnimation();
    pulse.setValue(0);
    Animated.sequence([
      Animated.timing(pulse, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(pulse, {
        toValue: 0.38,
        duration: 180,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(pulse, {
        toValue: 0,
        duration: 340,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }

  function animateResourceRewardFlight(streak: number, label: string, targetLayout: LayoutBox | null, onArrive: () => void) {
    const boardLayout = boardCardLayoutRef.current;

    if (!targetLayout || boardLayout.width <= 0 || boardLayout.height <= 0) {
      onArrive();
      return;
    }

    const flyoutWidth = 152;
    const flyoutHeight = 42;
    const startLeft = boardLayout.x + boardLayout.width / 2 - flyoutWidth / 2;
    const startTop = boardLayout.y + Math.min(boardLayout.height * 0.22, 96);
    const targetCenterX = targetLayout.x + targetLayout.width / 2;
    const targetCenterY = targetLayout.y + targetLayout.height / 2;
    const flyoutCenterX = startLeft + flyoutWidth / 2;
    const flyoutCenterY = startTop + flyoutHeight / 2;
    const flight = {
      key: `hint-reward:${Date.now()}:${streak}`,
      label,
      left: startLeft,
      top: startTop,
      opacity: new Animated.Value(0),
      scale: new Animated.Value(0.82),
      translateX: new Animated.Value(0),
      translateY: new Animated.Value(18),
    } satisfies HintRewardFlight;

    setHintRewardFlights((current) => [...current, flight]);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(flight.opacity, {
          toValue: 1,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(flight.scale, {
          toValue: 1.12,
          duration: 260,
          easing: Easing.out(Easing.back(1.45)),
          useNativeDriver: true,
        }),
        Animated.timing(flight.translateY, {
          toValue: -16,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(flight.scale, {
          toValue: 1.04,
          duration: 220,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(flight.translateY, {
          toValue: -22,
          duration: 220,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(420),
      Animated.parallel([
        Animated.timing(flight.translateX, {
          toValue: targetCenterX - flyoutCenterX,
          duration: 760,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(flight.translateY, {
          toValue: targetCenterY - flyoutCenterY,
          duration: 760,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(flight.scale, {
          toValue: 0.42,
          duration: 760,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(flight.opacity, {
          toValue: 0.18,
          duration: 760,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      setHintRewardFlights((current) => current.filter((item) => item.key !== flight.key));
      onArrive();
    });
  }

  function handleBoardLayout(event: LayoutChangeEvent) {
    const { x, y, height, width } = event.nativeEvent.layout;

    boardCardLayoutRef.current = { x, y, width, height };

    if (Math.abs(width - boardViewport.width) < 1 && Math.abs(height - boardViewport.height) < 1) {
      return;
    }

    setBoardViewport({ width, height });
  }

  function updateSession(transform: (current: SessionState) => SessionState) {
    setSession((current) => transform(current));
  }

  function handleReturnToMenu() {
    cancelBoardWarningNotice();
    void persistSession(session).finally(onReturnToMenu);
  }

  function startLevel(level: number, carryScore: number) {
    cancelBoardWarningNotice();
    setPendingUnlockedLevel((current) => Math.max(current, level));
    setLevelPickerFocusLevel(level);
    setSession(buildNewSession(level, carryScore));
  }

  function openLevelPicker(focusLevel: number) {
    setPendingUnlockedLevel((current) => Math.max(current, Math.min(totalLevelCount, focusLevel)));
    setLevelPickerFocusLevel(focusLevel);
    setSession((current) => ({
      ...current,
      overlay: null,
      selectedTileId: null,
      highlightedTileIds: [],
      message: `Выбери уровень перед стартом ${getLevelConfig(focusLevel).title}.`,
    }));
    setLevelPickerVisible(true);
  }

  function handleSelectLevel(level: number) {
    void waitForLevelBestTimesPersistence().finally(() => {
      setLevelPickerVisible(false);
      startLevel(level, session.score);
    });
  }

  function handleUndoLastMove() {
    updateSession((current) => {
      if (current.overlay || !current.undoSnapshot) {
        return current;
      }

      return {
        ...current,
        ...current.undoSnapshot,
        selectedTileId: null,
        highlightedTileIds: [],
        overlay: null,
        message: "Последний ход отменён.",
        undoSnapshot: null,
      };
    });
  }

  function handleContinueAfterLevelComplete() {
    if (session.overlay?.kind !== "level-complete") {
      return;
    }

    const completedLevel = session.levelConfig.level;
    const completedLevelBestTimes = session.overlay.bestTimes;

    updateLevelBestTimes(
      (current) => ({
        ...current,
        [String(completedLevel)]: completedLevelBestTimes,
      }),
      true,
    );

    void waitForLevelBestTimesPersistence().finally(() => {
      openLevelPicker(completedLevel + 1);
    });
  }

  function handleTilePress(tileId: string) {
    let matchedTiles: [MahjongTile, MahjongTile] | null = null;
    let completedLevelNumber: number | null = null;
    let completedLevelEntry: LevelBestTimeEntry | null = null;
    let earnedReshuffleRewardStreak: number | null = null;
    let pendingBoardWarning: BoardWarningNotice | null = null;
    let wasError = false;
    let wasFirstSelect = false;

    updateSession((current) => {
      if (current.overlay) {
        return current;
      }

      const pressedTile = current.tiles.find((tile) => tile.id === tileId);

      if (!pressedTile || pressedTile.removed) {
        return current;
      }

      if (!isTileFree(pressedTile, current.tiles)) {
        wasError = true;
        return {
          ...current,
          message: "Можно снимать только верхнюю незаблокированную плитку.",
        };
      }

      if (!current.selectedTileId) {
        wasFirstSelect = true;
        const remainingHighlight = current.highlightedTileIds.filter((id) => id !== pressedTile.id);
        return {
          ...current,
          selectedTileId: pressedTile.id,
          highlightedTileIds: remainingHighlight,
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
          undoSnapshot: null,
          message: `Выбрана плитка «${getTileFace(pressedTile.faceId).name}».`,
        };
      }

      if (selectedTile.faceId !== pressedTile.faceId) {
        wasError = true;
        return {
          ...current,
          selectedTileId: pressedTile.id,
          highlightedTileIds: [],
          streak: 0,
          undoSnapshot: null,
          message: "Нужна вторая такая же свободная плитка.",
        };
      }

      const undoSnapshot: UndoSnapshot = {
        tiles: current.tiles,
        score: current.score,
        removedPairs: current.removedPairs,
        streak: current.streak,
        bestStreak: current.bestStreak,
        levelStartedAt: current.levelStartedAt,
        levelElapsedMs: current.levelElapsedMs,
      };

      const nextTiles = removeMatchingPair(current.tiles, selectedTile.id, pressedTile.id);
      matchedTiles = [selectedTile, pressedTile];
      const nextRemovedPairs = current.removedPairs + 1;
      const nextStreak = current.streak + 1;
      const earnedReshuffleReward = nextStreak > 0 && nextStreak % 20 === 0;
      const nextReshufflesLeft = current.reshufflesLeft + (earnedReshuffleReward ? 1 : 0);
      const pairLayer = Math.max(selectedTile.layer, pressedTile.layer);
      const gainedScore = getPairScore(current.levelConfig, nextRemovedPairs, pairLayer, nextStreak);

      if (earnedReshuffleReward) {
        earnedReshuffleRewardStreak = nextStreak;
      }

      if (isBoardCleared(nextTiles)) {
        const completionTimeMs = getSessionElapsedMs(current);
        const recordImprovementAward = getNextRecordImprovementAward(levelBestTimes[String(current.levelConfig.level)], completionTimeMs);
        const completionEntry = {
          durationMs: completionTimeMs,
          completedAt: Date.now(),
          recordImprovementAward: recordImprovementAward ?? undefined,
        } satisfies LevelBestTimeEntry;
        const bestTimes = mergeLevelBestTimes(levelBestTimes, current.levelConfig.level, completionEntry);
        const isLastLevel = current.levelConfig.level >= totalLevelCount;
        completedLevelNumber = current.levelConfig.level;
        completedLevelEntry = completionEntry;

        return {
          ...current,
          tiles: nextTiles,
          score: current.score + gainedScore,
          removedPairs: nextRemovedPairs,
          hintsLeft: current.hintsLeft,
          reshufflesLeft: nextReshufflesLeft,
          streak: nextStreak,
          bestStreak: Math.max(current.bestStreak, nextStreak),
          levelElapsedMs: completionTimeMs,
          selectedTileId: null,
          highlightedTileIds: [],
          message: "Уровень очищен.",
          undoSnapshot,
          overlay: {
            kind: isLastLevel ? "all-levels-complete" : "level-complete",
            title: `${current.levelConfig.title} завершён`,
            subtitle: isLastLevel ? "Все уровни пройдены." : "",
            completionTimeMs,
            currentCompletionAt: completionEntry.completedAt,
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
              autoDetected: true,
            }
          : {
              kind: "stuck" as const,
              title: "Тупик",
              subtitle: "Свободных совпадений больше нет, а запас перемешиваний исчерпан.",
              autoDetected: true,
            }
        : null;

      if (overlay) {
        pendingBoardWarning = {
          overlay,
          autoDetected: true,
          message: overlay.kind === "deadlock"
            ? "Свободных пар больше нет. Пора перемешать расклад."
            : "Свободные ходы на этом уровне закончились.",
        };
      }

      return {
        ...current,
        tiles: nextTiles,
        score: current.score + gainedScore,
        removedPairs: nextRemovedPairs,
        hintsLeft: current.hintsLeft,
        reshufflesLeft: nextReshufflesLeft,
        streak: nextStreak,
        bestStreak: Math.max(current.bestStreak, nextStreak),
        selectedTileId: null,
        highlightedTileIds: [],
        undoSnapshot,
        message: earnedReshuffleReward ? `Пара снята: +${gainedScore} очков. Серия ${nextStreak}: +1 перемешивание.` : `Пара снята: +${gainedScore} очков.`,
        overlay: null,
      };
    });

    if (matchedTiles) {
      animateMatchedPair(matchedTiles);
      if (earnedReshuffleRewardStreak !== null) {
        animateResourceRewardFlight(
          earnedReshuffleRewardStreak,
          "+1 перемешивание",
          reshufflesChipLayoutRef.current,
          () => animateResourceChipRewardPulse(reshufflesChipPulse),
        );
      }
      Vibration.vibrate(12);
    } else if (wasError) {
      Vibration.vibrate([0, 30]);
    } else if (wasFirstSelect) {
      Vibration.vibrate(16);
    }

    if (pendingBoardWarning) {
      scheduleBoardWarning(pendingBoardWarning);
    }

    if (completedLevelNumber !== null && completedLevelEntry !== null) {
      const completedLevel = completedLevelNumber;
      const savedCompletionEntry = completedLevelEntry;
      const nextUnlockedLevel = Math.min(totalLevelCount, completedLevelNumber + 1);
      setPendingUnlockedLevel((current) => Math.max(current, nextUnlockedLevel));
      updateLevelBestTimes((current) => {
        const levelKey = String(completedLevel);
        const mergedLevelTimes = mergeLevelBestTimes(current, completedLevel, savedCompletionEntry);
        return {
          ...current,
          [levelKey]: mergedLevelTimes,
        };
      }, true);
    }
  }

  function handleHint() {
    let pendingBoardWarning: BoardWarningNotice | null = null;

    updateSession((current) => {
      if (current.overlay || current.hintsLeft <= 0) {
        return {
          ...current,
          message: current.hintsLeft <= 0 ? "Подсказки на этот уровень закончились." : current.message,
        };
      }

      const suggestedPair = findHintPair(current.tiles);

      if (!suggestedPair) {
        const overlay = current.reshufflesLeft > 0
          ? {
              kind: "deadlock" as const,
              title: "Ходы закончились",
              subtitle: "Свободных пар нет. Самый быстрый выход сейчас — перемешать расклад.",
            }
          : {
              kind: "stuck" as const,
              title: "Тупик",
              subtitle: "Подсказка не нашла ход: без перемешивания этот уровень уже не пройти.",
            };

        pendingBoardWarning = {
          overlay,
          message: overlay.kind === "deadlock"
            ? "Подсказка не нашла свободных пар. Нужна пауза перед перемешиванием."
            : "Подсказка не нашла ни одного свободного хода.",
        };

        return {
          ...current,
          highlightedTileIds: [],
          overlay: null,
        };
      }

      return {
        ...current,
        hintsLeft: current.hintsLeft - 1,
        selectedTileId: null,
        highlightedTileIds: [suggestedPair[0].id, suggestedPair[1].id],
        undoSnapshot: null,
        message: `Подсказка: сними две подсвеченные плитки «${getTileFace(suggestedPair[0].faceId).name}».`,
      };
    });

    if (pendingBoardWarning) {
      scheduleBoardWarning(pendingBoardWarning);
    }
  }

  function handleReshuffle(source: "manual" | "auto" = "manual") {
    let pendingBoardWarning: BoardWarningNotice | null = null;

    updateSession((current) => {
      if (current.overlay?.kind === "level-complete") {
        return current;
      }

      if (current.reshufflesLeft <= 0) {
        return {
          ...current,
          overlay: source === "manual"
            ? {
                kind: "confirm-restart",
                title: "Начать уровень заново?",
                subtitle: "Перемешивания закончились. Можно только переиграть уровень.",
              }
            : {
                kind: "stuck",
                title: "Тупик",
                subtitle: "Перемешивания закончились. Можно только переиграть уровень.",
                autoDetected: true,
              },
          message: "Перемешивания на этот уровень закончились.",
        };
      }

      let nextTiles: MahjongTile[];

      try {
        nextTiles = reshuffleRemainingTiles(current.tiles);
      } catch {
        return {
          ...current,
          message: "Не удалось безопасно перемешать текущий расклад. Попробуйте снять другую пару и повторить.",
        };
      }

      const nextHintPair = findHintPair(nextTiles);
      const remainingReshuffles = current.reshufflesLeft - 1;
      const nextOverlay = nextHintPair ? null : remainingReshuffles > 0
        ? {
            kind: "deadlock" as const,
            title: "Снова тупик",
            subtitle: "Даже после перемешивания свободной пары пока нет. Можно попробовать ещё раз.",
            autoDetected: source === "auto",
          }
        : source === "manual"
        ? {
            kind: "confirm-restart" as const,
            title: "Начать уровень заново?",
            subtitle: "Последнее перемешивание не помогло. Теперь можно только переиграть уровень.",
          }
        : {
            kind: "stuck" as const,
            title: "Тупик",
            subtitle: "После последнего перемешивания свободных совпадений всё ещё нет.",
            autoDetected: true,
          };

      if (nextOverlay && (nextOverlay.kind === "deadlock" || nextOverlay.kind === "stuck")) {
        pendingBoardWarning = {
          overlay: nextOverlay,
          autoDetected: source === "auto",
          message: nextOverlay.kind === "deadlock"
            ? "После перемешивания свободных пар всё ещё нет."
            : "Даже после последнего перемешивания ходы закончились.",
        };
      }

      return {
        ...current,
        tiles: nextTiles,
        reshufflesLeft: current.reshufflesLeft - 1,
        selectedTileId: null,
        highlightedTileIds: [],
        undoSnapshot: null,
        overlay: nextOverlay?.kind === "confirm-restart" ? nextOverlay : null,
        message: nextOverlay?.kind === "confirm-restart"
          ? "Последнее перемешивание не открыло ни одной свободной пары."
          : "Оставшиеся плитки перемешаны по новому solvable-порядку.",
      };
    });

    if (pendingBoardWarning) {
      scheduleBoardWarning(pendingBoardWarning);
    }
  }

  function handleRequestReshuffle() {
    updateSession((current) => {
      if (current.overlay?.kind === "level-complete" || current.reshufflesLeft <= 0) {
        return current;
      }

      const reshuffleLabel = current.reshufflesLeft === 1 ? "перемешивание" : current.reshufflesLeft < 5 ? "перемешивания" : "перемешиваний";

      return {
        ...current,
        overlay: {
          kind: "confirm-reshuffle",
          title: "Перемешать плитки?",
          subtitle: `Осталось ${current.reshufflesLeft} ${reshuffleLabel}. Перемешать?`,
        },
      };
    });
  }

  function handleRestartLevel() {
    setSession(buildNewSession(session.levelConfig.level, session.score));
  }

  function handleRequestRestartLevel() {
    updateSession((current) => ({
      ...current,
      overlay: {
        kind: "confirm-restart",
        title: "Начать уровень заново?",
        subtitle: "Начать уровень заново?",
      },
    }));
  }

  function handleDismissOverlay() {
    cancelBoardWarningNotice();
    updateSession((current) => ({
      ...current,
      overlay: null,
    }));
  }

  function handleNewRun() {
    cancelBoardWarningNotice();
    void Promise.all([clearSavedSession(), clearLevelBestTimes()]).finally(() => {
      commitLevelBestTimes({});
      setPendingUnlockedLevel(1);
      setLevelPickerFocusLevel(1);
      setLevelPickerVisible(false);
      setSession(buildNewSession(1));
    });
  }

  const overlay = session.overlay;
  const canReshuffle = session.reshufflesLeft > 0;

  if (!session.loaded && levelPickerVisible) {
    return (
      <View style={[styles.screenFill, styles.gameScreenRoot, { backgroundColor: BOARD_BACKGROUND_THEMES[boardThemeId].rootColor }]}>
        <GameScreenBackground themeId={boardThemeId} />
        <SafeAreaView edges={["top", "left", "right"]} style={styles.screenFill}>
          <StatusBar style="light" />
          <LevelSelectionModal
            currentLevel={levelPickerFocusLevel}
            unlockedLevel={unlockedLevel}
            levelBestTimes={levelBestTimes}
            muted={musicMuted}
            onToggleMute={toggleMusic}
            onSelectLevel={handleSelectLevel}
            onExit={onReturnToMenu}
          />
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={[styles.screenFill, styles.gameScreenRoot, { backgroundColor: BOARD_BACKGROUND_THEMES[boardThemeId].rootColor }]}>
      <GameScreenBackground themeId={boardThemeId} />
      <SafeAreaView edges={["top", "left", "right"]} style={styles.screenFill}>
        <StatusBar style="light" />
        <View style={[styles.gameHeader, { paddingLeft: Math.max(insets.left, 12), paddingRight: Math.max(insets.right, 12), paddingTop: Math.max(insets.top * 0.1, 2) }]}>
          <View style={styles.gameHeaderMain}>
            <Text style={styles.gameBadge}>{session.levelConfig.badge}</Text>
            <Text style={styles.gameTitle}>Stray Cats Mahjong</Text>
            <Text style={styles.gameSubtitle}>{currentGroupName} · Уровень {session.levelConfig.level} · {session.levelConfig.layout.name} · {session.levelConfig.difficultyLabel}</Text>
          </View>
          <View style={styles.gameHeaderRight}>
            <BackgroundToggleButton themeId={boardThemeId} onToggle={cycleBoardTheme} />
            <MusicToggleButton muted={musicMuted} onToggle={toggleMusic} />
            <ExitIconButton onPress={() => openLevelPicker(session.levelConfig.level)} />
          </View>
        </View>

        <View style={styles.statusPanel}>
          <View style={styles.statusMetric}>
            <Text style={styles.statusLabel}>Осталось пар</Text>
            <AnimatedStatNumber value={getRemainingPairCount(session.tiles)} style={styles.statusValue} />
          </View>
          <View style={styles.statusMetric}>
            <Text style={styles.statusLabel}>Плиток</Text>
            <AnimatedStatNumber value={session.levelConfig.tileCount} style={styles.statusValueSmall} />
          </View>
          <View style={styles.statusMetric}>
            <Text style={styles.resourceChipLabel}>Серия</Text>
            <View style={styles.resourceChipValueRow}>
              <AnimatedStatNumber value={session.streak} style={[styles.resourceChipValue, styles.resourceChipValueCompact]} />
              <Text style={styles.resourceChipSlash}>/</Text>
              <AnimatedStatNumber value={session.bestStreak} style={[styles.resourceChipValue, styles.resourceChipValueCompact]} />
            </View>
          </View>
          <View style={styles.statusMetric}>
            <View style={styles.statusMetricSplitRow}>
              <Text style={styles.statusLabel}>Время</Text>
              <Text style={styles.statusLabel}>Рекорд</Text>
            </View>
            <View style={styles.statusMetricSplitRow}>
              <Text style={styles.statusValueSmall}>{formatElapsedTime(displayElapsedMs)}</Text>
              <Text style={styles.statusValueRecord}>{currentLevelRecordMs === null ? "--:--" : formatElapsedTime(currentLevelRecordMs)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.boardCard} onLayout={handleBoardLayout}>
          <JapaneseBoardBackground width={boardViewport.width} height={boardViewport.height} themeId={boardThemeId} />
          <View style={styles.boardViewport}>
            <View style={[styles.boardSurface, { width: boardMetrics.boardWidth, height: boardMetrics.boardHeight }]}>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.boardWarningFlash,
                  boardWarningAutoDetected ? styles.boardWarningFlashAuto : null,
                  {
                    opacity: boardWarningFlash,
                  },
                ]}
              />
              {session.tiles
                .filter((tile) => !tile.removed)
                .sort((left, right) => left.layer - right.layer || left.row - right.row || left.col - right.col)
                .map((tile) => {
                  const covered = isTileCovered(tile, session.tiles);
                  const { left, top } = getTileLayoutPosition(tile, boardMetrics, bounds);
                  const isHintTarget = session.highlightedTileIds.includes(tile.id);
                  const hasSupportBelow = activeTileSlotKeys.has(getSlotKey({ ...tile, layer: tile.layer - 1 }));
                  const hasLeftNeighbor = activeTileSlotKeys.has(getSlotKey({ ...tile, col: tile.col - 1 }));
                  const hasRightNeighbor = activeTileSlotKeys.has(getSlotKey({ ...tile, col: tile.col + 1 }));
                  const hasBottomNeighbor = activeTileSlotKeys.has(getSlotKey({ ...tile, row: tile.row + 1 }));
                  const showRightFace = !hasRightNeighbor;
                  const showBottomFace = !hasBottomNeighbor;
                  const showLeftBottomStrip = !hasLeftNeighbor && showBottomFace;
                  const frontRightCornerTrimStartFraction = showRightFace && showBottomFace
                    ? getFrontRightCornerTrimStartFraction(tile, activeTileSlotKeys)
                    : null;

                  return (
                    <View
                      key={tile.id}
                      style={[
                        styles.tileSlot,
                        {
                          left,
                          top,
                          width: boardMetrics.shellWidth,
                          height: boardMetrics.shellHeight,
                          zIndex: 10 + tile.layer * 1000 + tile.row * 20 + tile.col * 2,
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
                        supported={hasSupportBelow}
                        frontRightCornerTrimStartFraction={frontRightCornerTrimStartFraction}
                        showRightFace={showRightFace}
                        showBottomFace={showBottomFace}
                        showLeftBottomStrip={showLeftBottomStrip}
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
                      width: boardMetrics.shellWidth,
                      height: boardMetrics.shellHeight,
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
                      supported={ghost.tile.layer > 0}
                      stackDepth={ghost.tile.layer + 1}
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
                            backgroundColor: particle.color,
                            opacity: particle.opacity,
                            transform: [{ translateX: particle.translateX }, { translateY: particle.translateY }, { scale: particle.scale }],
                          },
                        ]}
                      />
                    ))}
                  </Animated.View>
                  <Animated.View
                    pointerEvents="none"
                    style={{
                      position: "absolute",
                      left: boardMetrics.shellWidth / 2 - 20,
                      top: boardMetrics.shellHeight / 2 - 20,
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: "#e8ffe0",
                      opacity: ghost.collisionFlash,
                    }}
                  />
                </Animated.View>
              ))}
            </View>
          </View>
        </View>

        <Text style={styles.helperLine}>{session.message}</Text>

        <View style={[styles.actionRow, { paddingBottom: Math.max(insets.bottom + 6, 10), marginBottom: 0 }]}> 
          <Animated.View
            style={[
              styles.actionButtonSlot,
              {
                transform: [{ scale: hintChipPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }],
              },
            ]}
            onLayout={(event) => {
              hintsChipLayoutRef.current = event.nativeEvent.layout;
            }}
          >
            <ActionButton
              label="Подсказка"
              onPress={handleHint}
              tone="secondary"
              compact
              stretch
              icon={<GameActionIcon kind="hint" tone="secondary" />}
              footer={<AnimatedStatNumber value={session.hintsLeft} style={styles.actionButtonFooterText} />}
            />
          </Animated.View>
          <ActionButton label="Отменить последний ход" onPress={handleUndoLastMove} tone="secondary" compact stretch icon={<GameActionIcon kind="undo" tone="secondary" disabled={!session.undoSnapshot} />} disabled={!session.undoSnapshot} />
          {canReshuffle ? (
            <Animated.View
              style={[
                styles.actionButtonSlot,
                {
                  transform: [{ scale: reshufflesChipPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }],
                },
              ]}
              onLayout={(event) => {
                reshufflesChipLayoutRef.current = event.nativeEvent.layout;
              }}
            >
              <ActionButton
                label="Перемешать"
                onPress={handleRequestReshuffle}
                tone="secondary"
                compact
                stretch
                icon={<GameActionIcon kind="reshuffle" tone="secondary" />}
                footer={<AnimatedStatNumber value={session.reshufflesLeft} style={styles.actionButtonFooterText} />}
              />
            </Animated.View>
          ) : null}
          <ActionButton label="Заново уровень" onPress={handleRequestRestartLevel} tone="ghost" compact stretch icon={<GameActionIcon kind="restart" tone="ghost" />} />
        </View>

        {hintRewardFlights.map((flight) => (
          <Animated.View
            key={flight.key}
            pointerEvents="none"
            style={[
              styles.hintRewardFlyout,
              {
                left: flight.left,
                top: flight.top,
                opacity: flight.opacity,
                transform: [{ translateX: flight.translateX }, { translateY: flight.translateY }, { scale: flight.scale }],
              },
            ]}
          >
            <Text style={styles.hintRewardFlyoutText}>{flight.label}</Text>
          </Animated.View>
        ))}

        {overlay?.kind === "level-complete" ? (
          <View style={styles.overlayRoot}>
            <View style={styles.overlayCard}>
              <Text style={[styles.overlayTitle, styles.overlayTitleCentered]}>{`${currentGroupName} · Уровень ${session.levelConfig.level} завершён`}</Text>
              <Text style={styles.overlayCompletionTime}>{`Время: ${formatElapsedTime(overlay.completionTimeMs)}`}</Text>
              {completionRecordImprovementText ? (
                <View style={styles.recordImprovementCard}>
                  {(completionRecordImprovementAward ?? 0) >= 3 ? (
                    <View style={styles.recordImprovementCrownWrap}>
                      <ThreePointCrown size={40} fill="#d8af4b" stroke="#8d5d00" />
                    </View>
                  ) : (
                    <Text style={styles.recordImprovementIcon}>{getRecordImprovementIcon(completionRecordImprovementAward)}</Text>
                  )}
                  <Text style={styles.recordImprovementText}>{completionRecordImprovementText}</Text>
                </View>
              ) : null}
              <View style={styles.levelTimesCard}>
                <Text style={styles.levelTimesTitle}>Лучшие прохождения</Text>
                {overlay.bestTimes.map((entry, index) => (
                  <View
                    key={`${entry.completedAt}:${entry.durationMs}:${index}`}
                    style={[
                      styles.levelTimesRow,
                      entry.completedAt === overlay.currentCompletionAt ? styles.levelTimesRowCurrent : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.levelTimesRank,
                        entry.completedAt === overlay.currentCompletionAt ? styles.levelTimesRankCurrent : null,
                      ]}
                    >
                      {index + 1}.
                    </Text>
                    <Text
                      style={[
                        styles.levelTimesValue,
                        entry.completedAt === overlay.currentCompletionAt ? styles.levelTimesValueCurrent : null,
                      ]}
                    >
                      {formatElapsedTime(entry.durationMs)}
                    </Text>
                    <Text
                      style={[
                        styles.levelTimesDate,
                        entry.completedAt === overlay.currentCompletionAt ? styles.levelTimesDateCurrent : null,
                      ]}
                    >
                      {entry.completedAt === overlay.currentCompletionAt ? "Ваш результат" : formatCompletionDateTime(entry.completedAt)}
                    </Text>
                  </View>
                ))}
              </View>
              <View style={styles.overlayActions}>
                <ActionButton label="Продолжить" onPress={handleContinueAfterLevelComplete} />
              </View>
            </View>
          </View>
        ) : null}

        {overlay?.kind === "all-levels-complete" ? (
          <View style={styles.overlayRoot}>
            <View style={styles.overlayCard}>
              <Text style={[styles.overlayTitle, styles.overlayTitleCentered]}>Все уровни пройдены</Text>
              <Text style={styles.overlayCompletionTime}>{`${currentGroupName} · Уровень ${session.levelConfig.level} завершён`}</Text>
              <Text style={styles.overlaySubtitle}>Игра полностью пройдена. Можно вернуться к любому уровню или начать заново.</Text>
              {completionRecordImprovementText ? (
                <View style={styles.recordImprovementCard}>
                  {(completionRecordImprovementAward ?? 0) >= 3 ? (
                    <View style={styles.recordImprovementCrownWrap}>
                      <ThreePointCrown size={40} fill="#d8af4b" stroke="#8d5d00" />
                    </View>
                  ) : (
                    <Text style={styles.recordImprovementIcon}>{getRecordImprovementIcon(completionRecordImprovementAward)}</Text>
                  )}
                  <Text style={styles.recordImprovementText}>{completionRecordImprovementText}</Text>
                </View>
              ) : null}
              <View style={styles.levelTimesCard}>
                <Text style={styles.levelTimesTitle}>Лучшие прохождения</Text>
                {overlay.bestTimes.map((entry, index) => (
                  <View
                    key={`${entry.completedAt}:${entry.durationMs}:${index}`}
                    style={[
                      styles.levelTimesRow,
                      entry.completedAt === overlay.currentCompletionAt ? styles.levelTimesRowCurrent : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.levelTimesRank,
                        entry.completedAt === overlay.currentCompletionAt ? styles.levelTimesRankCurrent : null,
                      ]}
                    >
                      {index + 1}.
                    </Text>
                    <Text
                      style={[
                        styles.levelTimesValue,
                        entry.completedAt === overlay.currentCompletionAt ? styles.levelTimesValueCurrent : null,
                      ]}
                    >
                      {formatElapsedTime(entry.durationMs)}
                    </Text>
                    <Text
                      style={[
                        styles.levelTimesDate,
                        entry.completedAt === overlay.currentCompletionAt ? styles.levelTimesDateCurrent : null,
                      ]}
                    >
                      {entry.completedAt === overlay.currentCompletionAt ? "Ваш результат" : formatCompletionDateTime(entry.completedAt)}
                    </Text>
                  </View>
                ))}
              </View>
              <View style={styles.overlayActions}>
                <ActionButton label="Выбрать уровень" onPress={() => openLevelPicker(totalLevelCount)} tone="secondary" />
                <ActionButton label="Новая игра" onPress={handleNewRun} />
              </View>
            </View>
          </View>
        ) : null}

        {overlay?.kind === "confirm-reshuffle" ? (
          <OverlayCard
            title={overlay.title}
            subtitle={overlay.subtitle}
            actions={[
              { label: "Отмена", onPress: handleDismissOverlay, tone: "secondary" },
              { label: "Перемешать", onPress: () => handleReshuffle("manual") },
            ]}
          />
        ) : null}

        {overlay?.kind === "confirm-restart" ? (
          <OverlayCard
            title={overlay.title}
            subtitle={overlay.subtitle}
            actions={[
              { label: "Отмена", onPress: handleDismissOverlay, tone: "secondary" },
              { label: "Начать заново", onPress: handleRestartLevel },
            ]}
          />
        ) : null}

        {overlay?.kind === "deadlock" ? (
          <OverlayCard
            title={overlay.title}
            subtitle={overlay.subtitle}
            actions={overlay.autoDetected
              ? canReshuffle
                ? [
                    { label: "Перемешать", onPress: () => handleReshuffle("auto") },
                    { label: "Переиграть уровень", onPress: handleRestartLevel, tone: "secondary" },
                  ]
                : [
                    { label: "Переиграть уровень", onPress: handleRestartLevel },
                  ]
              : canReshuffle
              ? [
                  { label: "Перемешать", onPress: handleRequestReshuffle },
                  { label: "Переиграть уровень", onPress: handleRequestRestartLevel, tone: "secondary" },
                ]
              : [
                  { label: "Переиграть уровень", onPress: handleRequestRestartLevel },
                ]}
          />
        ) : null}

        {overlay?.kind === "stuck" ? (
          <OverlayCard
            title={overlay.title}
            subtitle={overlay.subtitle}
            actions={[
              { label: "Переиграть уровень", onPress: overlay.autoDetected ? handleRestartLevel : handleRequestRestartLevel },
            ]}
          />
        ) : null}

        {levelPickerVisible ? (
          <LevelSelectionModal
            currentLevel={levelPickerFocusLevel}
            unlockedLevel={unlockedLevel}
            levelBestTimes={levelBestTimes}
            muted={musicMuted}
            onToggleMute={toggleMusic}
            onSelectLevel={handleSelectLevel}
            onExit={onReturnToMenu}
          />
        ) : null}
      </SafeAreaView>
    </View>
  );
}

export function StrayCatsMahjongApp() {
  const [preview, setPreview] = useState<SavePreview | null>(null);
  const [launchRequest, setLaunchRequest] = useState<MenuLaunchRequest | null>(null);

  function handleExitApp() {
    BackHandler.exitApp();
  }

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
        onStartNew={() => {
          void Promise.all([clearSavedSession(), clearLevelBestTimes()]).finally(() => {
            setLaunchRequest({ mode: "new", token: Date.now() });
          });
        }}
        onStartLevel={(level) => setLaunchRequest({ mode: "level", level, token: Date.now() })}
        onContinue={() => setLaunchRequest({ mode: "continue", token: Date.now() })}
        onExitApp={handleExitApp}
      />
    );
  }

  return (
    <GameScreen
      key={launchRequest.token}
      launchMode={launchRequest.mode}
      initialLevel={launchRequest.level}
      onReturnToMenu={() => setLaunchRequest(null)}
    />
  );
}

const styles = StyleSheet.create({
  screenFill: {
    flex: 1,
  },
  gameScreenRoot: {
    backgroundColor: "#ccd5cb",
  },
  gameScreenBackgroundLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  gameScreenBackgroundWash: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(78, 93, 88, 0.22)",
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
    minHeight: 34,
    borderRadius: 12,
    paddingHorizontal: 6,
  },
  actionButtonIconOnly: {
    minHeight: 48,
    paddingHorizontal: 0,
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
  actionButtonDisabled: {
    opacity: 0.42,
  },
  actionButtonIconWrap: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  actionButtonIconStack: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  actionButtonIconStackWithFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  actionButtonIconWrapHud: {
    width: 24,
    height: 24,
  },
  actionButtonFooter: {
    minWidth: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  actionButtonFooterText: {
    color: "#fff7ec",
    fontSize: 17,
    fontWeight: "900",
    lineHeight: 18,
  },
  actionButtonText: {
    color: "#1d2230",
    fontSize: 16,
    fontWeight: "800",
  },
  actionButtonTextCompact: {
    fontSize: 12,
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
  levelPickerCard: {
    width: "100%",
    height: "100%",
    maxWidth: "100%",
    maxHeight: "100%",
    borderRadius: 0,
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: "#f7efe5",
    overflow: "hidden",
  },
  levelPickerBackground: {
    ...StyleSheet.absoluteFillObject,
  },
  levelPickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    paddingHorizontal: 4,
    paddingBottom: 4,
    marginBottom: 2,
    zIndex: 3,
  },
  levelPickerScroll: {
    paddingBottom: 6,
    gap: 6,
  },
  groupStack: {
    gap: 6,
  },
  groupCard: {
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: "rgba(11, 17, 29, 0.24)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    gap: 6,
    overflow: "hidden",
  },
  groupBackdrop: {
    position: "absolute",
    left: "50%",
    top: "50%",
    width: 172,
    height: 118,
    opacity: 0.34,
    transform: [{ translateX: -86 }, { translateY: -59 }],
  },
  groupBackdropArt: {
    width: "100%",
    height: "100%",
    transform: [{ scale: 1.08 }],
  },
  groupContent: {
    position: "relative",
    zIndex: 1,
    gap: 6,
  },
  groupHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  groupHeaderMain: {
    justifyContent: "center",
  },
  groupTitle: {
    color: "#fff7ea",
    fontSize: 18,
    fontWeight: "900",
  },
  levelGridWrap: {
    position: "relative",
    minHeight: 124,
    justifyContent: "center",
  },
  groupFacePreviewLarge: {
    width: 30,
    height: 30,
    padding: 0,
    backgroundColor: "transparent",
  },
  levelGrid: {
    position: "relative",
    zIndex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 8,
  },
  levelCard: {
    width: "15.6%",
    minHeight: 58,
    borderRadius: 8,
    paddingHorizontal: 3,
    paddingVertical: 4,
    backgroundColor: "rgba(246, 236, 219, 0.95)",
    position: "relative",
    alignItems: "stretch",
    justifyContent: "center",
  },
  levelCardCompact: {
    width: "15.7%",
    minHeight: 54,
    paddingHorizontal: 2,
    paddingVertical: 3,
  },
  levelCardVeryCompact: {
    width: "15.8%",
    minHeight: 50,
    paddingHorizontal: 1,
    paddingVertical: 2,
  },
  levelCardLocked: {
    backgroundColor: "rgba(65, 72, 88, 0.55)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  levelCardCompleted: {
    backgroundColor: "rgba(250, 241, 223, 0.98)",
  },
  levelCardCurrent: {
    borderWidth: 2.5,
    borderColor: "#f0bf58",
    overflow: "hidden",
  },
  levelCardPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
  levelCardNumber: {
    position: "absolute",
    top: 4,
    right: 5,
    color: "#6d7286",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.2,
    zIndex: 2,
  },
  levelCardNumberCompact: {
    top: 3,
    right: 4,
    fontSize: 11,
  },
  levelCardNumberVeryCompact: {
    top: 3,
    right: 4,
    fontSize: 10,
  },
  levelCardNumberLocked: {
    color: "rgba(231,236,245,0.72)",
  },
  levelCardCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  levelCardTimeWrap: {
    justifyContent: "flex-start",
    paddingTop: 28,
  },
  levelCardTimeWrapCompact: {
    paddingTop: 25,
    paddingHorizontal: 1,
  },
  levelCardTimeWrapVeryCompact: {
    paddingTop: 23,
    paddingHorizontal: 0,
  },
  levelCardMeta: {
    color: "#18a3ff",
    fontSize: 11,
    fontWeight: "900",
    lineHeight: 12,
    textAlign: "center",
    letterSpacing: 0.8,
    fontFamily: Platform.select({ ios: "Menlo-Bold", android: "monospace", default: "monospace" }),
    textShadowColor: "rgba(24,163,255,0.26)",
    textShadowRadius: 6,
    flexShrink: 1,
  },
  levelCardMetaCompact: {
    fontSize: 10,
    lineHeight: 11,
    letterSpacing: 0.25,
  },
  levelCardMetaVeryCompact: {
    fontSize: 9,
    lineHeight: 10,
    letterSpacing: 0,
  },
  levelCardLock: {
    fontSize: 24,
  },
  levelCardBadgeWrap: {
    position: "absolute",
    left: 3,
    right: 3,
    bottom: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  levelCardBadge: {
    color: "#b88418",
    fontSize: 14,
    fontWeight: "900",
    lineHeight: 15,
    letterSpacing: 1.1,
    textShadowColor: "rgba(255, 239, 180, 0.75)",
    textShadowRadius: 6,
  },
  levelCardBadgeCrown: {
    color: "#9b6a00",
    fontSize: 18,
    lineHeight: 19,
    letterSpacing: 0,
  },
  levelCardCurrentGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(240,191,88,0.45)",
    borderRadius: 6,
  },
  menuVersionLabel: {
    marginTop: 24,
    marginBottom: 8,
    alignSelf: "center",
    color: "rgba(200,210,228,0.45)",
    fontSize: 12,
    letterSpacing: 0.5,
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
    paddingTop: 2,
    marginHorizontal: 8,
    marginBottom: 4,
    paddingHorizontal: 8,
    paddingBottom: 6,
    borderRadius: 18,
    backgroundColor: "rgba(18, 28, 40, 0.52)",
    borderWidth: 1,
    borderColor: "rgba(255, 244, 226, 0.14)",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  gameHeaderMain: {
    flex: 1,
    minWidth: 0,
    paddingRight: 4,
  },
  gameHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
    alignSelf: "flex-start",
  },
  musicToggleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(18, 28, 40, 0.60)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,244,226,0.24)",
  },
  exitIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(21, 31, 46, 0.62)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,244,226,0.34)",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 4,
  },
  musicToggleBtnElevated: {
    backgroundColor: "rgba(21, 31, 46, 0.62)",
    borderColor: "rgba(255,244,226,0.34)",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 4,
  },
  musicToggleBtnPressed: {
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  exitIconBtnPressed: {
    backgroundColor: "rgba(37, 49, 68, 0.82)",
  },
  musicToggleCorner: {
    position: "absolute",
    zIndex: 100,
  },
  menuCornerControls: {
    flexDirection: "row",
    gap: 8,
  },
  gameBadge: {
    color: "#f0bf58",
    fontSize: 9,
    letterSpacing: 2,
    fontWeight: "800",
    marginBottom: 0,
  },
  gameTitle: {
    color: "#fff7eb",
    fontSize: 22,
    fontWeight: "900",
  },
  gameSubtitle: {
    color: "#eef3fb",
    fontSize: 11,
    marginTop: 0,
    flexShrink: 1,
  },
  statusPanel: {
    marginTop: 5,
    marginHorizontal: 12,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "rgba(18, 28, 40, 0.58)",
    borderWidth: 1,
    borderColor: "rgba(255,244,226,0.12)",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6,
  },
  statusMetric: {
    flex: 1,
    gap: 1,
  },
  actionButtonSlot: {
    flex: 1,
    minWidth: 0,
  },
  statusMetricSplitRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  statusLabel: {
    color: "#cbd7e6",
    fontSize: 10,
    fontWeight: "700",
  },
  statusValue: {
    color: "#fff7eb",
    fontSize: 17,
    fontWeight: "900",
  },
  statusValueSmall: {
    color: "#fff7eb",
    fontSize: 14,
    fontWeight: "800",
  },
  statusValueRecord: {
    color: "#8fd0ff",
    fontSize: 12,
    fontWeight: "800",
  },
  resourcePanel: {
    marginHorizontal: 12,
    marginTop: 4,
    flexDirection: "row",
    gap: 5,
  },
  resourceChip: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: "rgba(18, 28, 40, 0.62)",
    borderWidth: 1,
    borderColor: "rgba(255,244,226,0.12)",
    gap: 1,
    overflow: "hidden",
  },
  resourceChipRewardGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255, 223, 130, 0.22)",
  },
  resourceChipLabel: {
    color: "#c5d0de",
    fontSize: 10,
    fontWeight: "700",
  },
  resourceChipValue: {
    color: "#fff7ec",
    fontSize: 14,
    fontWeight: "900",
  },
  resourceChipValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  resourceChipValueCompact: {
    fontSize: 13,
  },
  resourceChipSlash: {
    color: "#b3c1d3",
    fontSize: 11,
    fontWeight: "800",
  },
  resourceChipHint: {
    color: "#a8b7c8",
    fontSize: 8,
    fontWeight: "700",
  },
  boardCard: {
    marginHorizontal: 4,
    marginTop: 4,
    flex: 1,
    borderRadius: 22,
    backgroundColor: "#172031",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
    minHeight: 0,
  },
  boardViewport: {
    flex: 1,
    paddingHorizontal: BOARD_VIEWPORT_PADDING,
    paddingVertical: BOARD_VIEWPORT_PADDING,
    alignItems: "center",
    justifyContent: "center",
  },
  boardSurface: {
    borderRadius: 0,
    backgroundColor: "transparent",
    overflow: "visible",
  },
  boardWarningFlash: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(250, 233, 171, 0.34)",
    borderRadius: 8,
    zIndex: 2,
  },
  boardWarningFlashAuto: {
    backgroundColor: "rgba(255, 240, 164, 0.56)",
    shadowColor: "#fff3b0",
    shadowOpacity: 0.4,
    shadowRadius: 18,
  },
  boardBackground: {
    position: "absolute",
    top: 0,
    left: 0,
  },
  tileSlot: {
    position: "absolute",
    overflow: "visible",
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
    justifyContent: "center",
    gap: 0,
  },
  tileBreedArtWrap: {
    width: "106%",
    flex: 1,
    minHeight: 0,
  },
  tileBreedGlyph: {
    marginTop: -3,
    fontSize: 17,
    lineHeight: 17,
    fontWeight: "200",
    letterSpacing: 0.1,
    textAlign: "center",
  },
  tileBreedGlyphEmphasized: {
    position: "absolute",
    bottom: 3,
    fontSize: 18,
    lineHeight: 18,
    fontWeight: "300",
    textShadowColor: "rgba(255, 250, 243, 0.72)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 1.2,
  },
  moonCatSpriteWrap: {
    position: "absolute",
    left: -2,
    right: 10,
    top: 6,
    bottom: 0,
  },
  tileIconOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  actionRow: {
    marginTop: 4,
    marginHorizontal: 12,
    marginBottom: 0,
    paddingHorizontal: 8,
    paddingTop: 8,
    borderRadius: 14,
    backgroundColor: "rgba(18, 28, 40, 0.58)",
    borderWidth: 1,
    borderColor: "rgba(255,244,226,0.12)",
    flexDirection: "row",
    gap: 6,
  },
  actionButtonHud: {
    backgroundColor: "rgba(18, 28, 40, 0.78)",
    borderWidth: 1,
    borderColor: "rgba(255,244,226,0.16)",
  },
  actionButtonHudGhost: {
    backgroundColor: "rgba(18, 28, 40, 0.70)",
    borderColor: "rgba(255,244,226,0.14)",
  },
  helperLine: {
    marginTop: 2,
    marginHorizontal: 14,
    marginBottom: 2,
    paddingHorizontal: 10,
    paddingVertical: 4,
    minHeight: 14,
    color: "#eef3fb",
    fontSize: 11,
    lineHeight: 14,
    backgroundColor: "rgba(18, 28, 40, 0.52)",
    borderRadius: 10,
    overflow: "hidden",
  },
  hintRewardFlyout: {
    position: "absolute",
    width: 176,
    height: 52,
    borderRadius: 22,
    backgroundColor: "rgba(246, 237, 214, 0.98)",
    borderWidth: 2,
    borderColor: "rgba(255, 220, 126, 0.98)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#f6d37a",
    shadowOpacity: 0.44,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 7 },
    elevation: 14,
  },
  hintRewardFlyoutText: {
    color: "#6c5105",
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: 0.3,
  },
  removalDustLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: "visible",
  },
  removalDustParticle: {
    position: "absolute",
    borderRadius: 999,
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
    padding: 0,
    zIndex: 250,
    elevation: 30,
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
  recordImprovementCard: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "rgba(214, 176, 84, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(180, 129, 31, 0.22)",
    alignItems: "center",
    gap: 4,
  },
  recordImprovementIcon: {
    color: "#bf8b21",
    fontSize: 26,
    fontWeight: "900",
    textShadowColor: "rgba(255, 238, 181, 0.55)",
    textShadowRadius: 6,
  },
  recordImprovementCrownWrap: {
    marginBottom: 2,
  },
  recordImprovementText: {
    color: "#6a5013",
    fontSize: 14,
    fontWeight: "800",
    textAlign: "center",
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
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  levelTimesRowCurrent: {
    backgroundColor: "rgba(183, 130, 39, 0.16)",
  },
  levelTimesRank: {
    width: 18,
    color: "#5b6278",
    fontSize: 13,
    fontWeight: "800",
  },
  levelTimesRankCurrent: {
    color: "#8c5a10",
  },
  levelTimesValue: {
    minWidth: 48,
    color: "#22283a",
    fontSize: 15,
    fontWeight: "900",
  },
  levelTimesValueCurrent: {
    color: "#533300",
  },
  levelTimesDate: {
    flex: 1,
    textAlign: "right",
    color: "#5f677c",
    fontSize: 12,
    fontWeight: "700",
  },
  levelTimesDateCurrent: {
    color: "#7c5413",
  },
  overlayActions: {
    gap: 8,
    marginTop: 4,
  },
});