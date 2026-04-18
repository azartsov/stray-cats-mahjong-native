import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Animated,
  Dimensions,
  GestureResponderEvent,
  LayoutAnimation,
  Pressable,
  StyleSheet,
  Text,
  Vibration,
  View,
} from "react-native";
import { SvgXml } from "react-native-svg";
import { getCatSpriteXml } from "../assets/cat-sprites";
import { getMonochromeCatSpriteXml } from "../assets/cat-sprite-utils";
import { BreedPuzzleCard } from "../components/BreedPuzzleCard";
import { CatTile } from "../components/CatTile";
import { HelpOverlay } from "../components/HelpOverlay";
import { MatchLinesOverlay } from "../components/MatchLinesOverlay";
import { StoneWakeOverlay } from "../components/StoneWakeOverlay";
import { TopIconButton } from "../components/TopIconButton";
import { getBreedVisual } from "../game/breeds";
import {
  areAdjacent,
  collectMatchedPositions,
  createInitialBoard,
  findAvailableMove,
  formatMatchSummary,
  hasAvailableMoves,
  isCatTile,
  isSelectableTile,
  isYarnTile,
  performSwap,
} from "../game/engine";
import {
  formatLevelLabel,
  getCompletedPiecesAfterLevel,
  getCompletedPiecesBeforeLevel,
  getLevelGroup,
  getNextLevel,
  getPuzzlePieceIndexForCompletedLevel,
  isFinalLevel,
  isGroupStartLevel,
  LEVEL_GROUPS,
  LEVELS_PER_GROUP,
  type LevelGroupInfo,
} from "../game/level-groups";
import { getLevelConfig } from "../game/levels";
import { GAME_SAVE_KEY } from "../game/save";
import { BOARD_SIZE, type BoardCell, type BoardSlot, type CatBreedId, type DifficultyMode, type GridPosition, type LevelConfig, type MatchLine, type ResolutionStep } from "../game/types";

const SCREEN_WIDTH = Dimensions.get("window").width;
const SCREEN_HEIGHT = Dimensions.get("window").height;
const BOARD_PADDING = 8;
const BOARD_GAP = 2;
const AVAILABLE_WIDTH = Math.min(SCREEN_WIDTH - 12, 452);
const TILE_SIZE = Math.floor((AVAILABLE_WIDTH - BOARD_PADDING * 2 - BOARD_GAP * (BOARD_SIZE - 1)) / BOARD_SIZE);
const MATCH_ANIMATION_MS = 760;
const FALL_ANIMATION_MS = 360;
const ICE_MELT_ANIMATION_MS = 980;
const CASCADE_BADGE_MS = 760;
const SUPERCAT_HIGHLIGHT_MS = 1100;
const LEVEL_TRANSITION_MS = 1700;
const HEAVY_COLLAPSE_THRESHOLD = 7;
const HEAVY_IMPACT_DELAY_MS = 360;
const HEAVY_IMPACT_VIBRATION_PATTERN = [0, 36, 42, 54];
const SWIPE_COMMIT_THRESHOLD = Math.max(10, Math.round(TILE_SIZE * 0.12));
type BackdropPlacement = {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
};

type BackdropSpriteConfig = BackdropPlacement & {
  breed: CatBreedId;
  size: number;
  rotate: string;
  opacity: number;
};

type BackdropBlobConfig = BackdropPlacement & {
  color: string;
  width: number;
  height: number;
};

type SwapMotion = {
  token: number;
  translateX: number;
  translateY: number;
  emphasis: "standard" | "yarn" | "box";
};

type IceMeltVisual = {
  token: number;
  finalReveal: boolean;
};

type SuggestedMove = {
  from: GridPosition;
  to: GridPosition;
};

type DragPreview = {
  position: GridPosition;
  x: number;
  y: number;
};

type MoveAttempt = {
  fromTile: BoardCell;
  toTile: BoardCell;
  canRemoteYarnSwap: boolean;
  result: ReturnType<typeof performSwap>;
};

type StoneWakeVisual = {
  token: number;
  tileId: string;
  row: number;
  col: number;
};

type MoveBonusFlight = {
  id: number;
  label: string;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: Animated.Value;
  driftX: number;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const BACKDROP_SPRITES: BackdropSpriteConfig[] = [
  {
    breed: "thai",
    size: 156,
    top: 12,
    left: -44,
    rotate: "-18deg",
    opacity: 0.15,
  },
  {
    breed: "tuxedo",
    size: 168,
    top: 54,
    right: -48,
    rotate: "16deg",
    opacity: 0.12,
  },
  {
    breed: "ginger",
    size: 144,
    top: Math.round(SCREEN_HEIGHT * 0.3),
    left: -34,
    rotate: "-10deg",
    opacity: 0.11,
  },
  {
    breed: "russianBlue",
    size: 150,
    top: Math.round(SCREEN_HEIGHT * 0.38),
    right: -28,
    rotate: "11deg",
    opacity: 0.12,
  },
  {
    breed: "calico",
    size: 172,
    bottom: 86,
    left: -40,
    rotate: "-14deg",
    opacity: 0.13,
  },
  {
    breed: "supercat",
    size: 182,
    bottom: 42,
    right: -48,
    rotate: "12deg",
    opacity: 0.14,
  },
] ;

const LOSE_OVERLAY_SPRITES: BackdropSpriteConfig[] = [
  {
    breed: "thai",
    size: 104,
    top: -10,
    left: -16,
    rotate: "-18deg",
    opacity: 0.1,
  },
  {
    breed: "calico",
    size: 94,
    top: 26,
    right: -12,
    rotate: "14deg",
    opacity: 0.09,
  },
  {
    breed: "tuxedo",
    size: 88,
    bottom: 56,
    left: 14,
    rotate: "-10deg",
    opacity: 0.08,
  },
  {
    breed: "russianBlue",
    size: 106,
    bottom: -16,
    right: 8,
    rotate: "12deg",
    opacity: 0.11,
  },
];

const BACKDROP_BLOBS: BackdropBlobConfig[] = [
  {
    color: "rgba(255, 209, 102, 0.2)",
    width: 224,
    height: 224,
    top: 24,
    left: SCREEN_WIDTH * 0.18,
  },
  {
    color: "rgba(154, 216, 255, 0.14)",
    width: 188,
    height: 188,
    top: Math.round(SCREEN_HEIGHT * 0.34),
    right: SCREEN_WIDTH * 0.08,
  },
  {
    color: "rgba(255, 179, 138, 0.16)",
    width: 244,
    height: 244,
    bottom: 26,
    left: SCREEN_WIDTH * 0.12,
  },
];

type GameSnapshot = {
  difficultyMode: DifficultyMode;
  currentLevel: number;
  levelConfig: LevelConfig;
  board: BoardSlot[][];
  totalScore: number;
  levelScore: number;
  movesUsed: number;
  bonusMoves: number;
  message: string;
  lastCombo: number;
  lastCleared: number;
  lastMoveScore: number;
  seenGroupIntroIndex: number;
};

type OverlayPuzzleState = {
  group: LevelGroupInfo;
  completedPieces: number;
  animatePieceIndex?: number | null;
};

type OverlayState = {
  type: "win" | "lose" | "deadlock" | "confirmResetRun" | "confirmResetLevel" | "confirmExitGame" | "groupIntro" | "levelIntro" | "groupComplete" | "finalWin" | "chooseDifficulty";
  title: string;
  subtitle: string;
  puzzle?: OverlayPuzzleState;
  nextLevel?: number | null;
};

type CatLinesGameScreenProps = {
  onPlayMatchSound: () => void;
  onPlayFallSound: () => void;
  onPlayHeavyFallSound: () => void;
  appVersion: string;
  buildNumber: string;
  buildDate: string;
  audioMuted: boolean;
  onToggleAudio: () => void;
  onExitGame: () => void;
};

function createGameSnapshot(currentLevel: number, totalScore: number, difficultyMode: DifficultyMode, seenGroupIntroIndex = 0) {
  const levelConfig = getLevelConfig(currentLevel, difficultyMode);
  const initial = createInitialBoard(levelConfig);

  return {
    snapshot: {
      difficultyMode,
      currentLevel,
      levelConfig,
      board: initial.board,
      totalScore,
      levelScore: 0,
      movesUsed: 0,
      bonusMoves: 0,
      message: "Готово к ходу",
      lastCombo: 0,
      lastCleared: 0,
      lastMoveScore: 0,
      seenGroupIntroIndex,
    },
    spawnedSupercatIds: initial.spawnedSupercatIds,
  };
}

function isSamePosition(a: GridPosition | null, b: GridPosition): boolean {
  return Boolean(a && a.row === b.row && a.col === b.col);
}

function isValidSavedGame(value: unknown): value is GameSnapshot {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<GameSnapshot>;

  return (
    (candidate.difficultyMode === "easy" || candidate.difficultyMode === "hard") &&
    typeof candidate.currentLevel === "number" &&
    typeof candidate.totalScore === "number" &&
    typeof candidate.levelScore === "number" &&
    typeof candidate.movesUsed === "number" &&
    (candidate.bonusMoves === undefined || typeof candidate.bonusMoves === "number") &&
    typeof candidate.message === "string" &&
    typeof candidate.lastCombo === "number" &&
    typeof candidate.lastCleared === "number" &&
    typeof candidate.lastMoveScore === "number" &&
    Array.isArray(candidate.board) &&
    candidate.levelConfig !== undefined
  );
}

export function CatLinesGameScreen({ onPlayMatchSound, onPlayFallSound, onPlayHeavyFallSound, appVersion, buildNumber, buildDate, audioMuted, onToggleAudio, onExitGame }: CatLinesGameScreenProps) {
  const initialState = createGameSnapshot(1, 0, "hard");
  const [game, setGame] = useState<GameSnapshot>(initialState.snapshot);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [needsDifficultyChoice, setNeedsDifficultyChoice] = useState(false);
  const [selected, setSelected] = useState<GridPosition | null>(null);
  const [hintEnabled, setHintEnabled] = useState(false);
  const [hintMove, setHintMove] = useState<SuggestedMove | null>(null);
  const [dragPreview, setDragPreview] = useState<DragPreview | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [matchedKeys, setMatchedKeys] = useState<string[]>([]);
  const [activeMatches, setActiveMatches] = useState<MatchLine[]>([]);
  const [dropByTileId, setDropByTileId] = useState<Record<string, number>>({});
  const [swapByTileId, setSwapByTileId] = useState<Record<string, SwapMotion>>({});
  const [iceMeltByTileId, setIceMeltByTileId] = useState<Record<string, IceMeltVisual>>({});
  const [stoneWakeEffects, setStoneWakeEffects] = useState<StoneWakeVisual[]>([]);
  const [cascadeLabel, setCascadeLabel] = useState<string | null>(null);
  const [moveBonusFlights, setMoveBonusFlights] = useState<MoveBonusFlight[]>([]);
  const [movesGainLabel, setMovesGainLabel] = useState<string | null>(null);
  const [freshSupercatIds, setFreshSupercatIds] = useState<string[]>(initialState.spawnedSupercatIds);
  const [triggeredSupercatIds, setTriggeredSupercatIds] = useState<string[]>([]);
  const [overlay, setOverlay] = useState<OverlayState | null>(null);
  const [helpVisible, setHelpVisible] = useState(false);
  const [pendingLevelIntroLevel, setPendingLevelIntroLevel] = useState<number | null>(null);
  const matchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const swapTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const supercatTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const overlayTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stoneWakeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heavyImpactTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const overlayAnim = useRef(new Animated.Value(0)).current;
  const cascadeAnim = useRef(new Animated.Value(0)).current;
  const scoreAnim = useRef(new Animated.Value(0)).current;
  const movesGainAnim = useRef(new Animated.Value(0)).current;
  const boardImpactAnim = useRef(new Animated.Value(0)).current;
  const selectedRef = useRef<GridPosition | null>(null);
  const safeAreaRef = useRef<View | null>(null);
  const boardRef = useRef<View | null>(null);
  const movesCountRef = useRef<View | null>(null);
  const safeAreaFrameRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const boardFrameRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const movesCountFrameRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const dragStateRef = useRef<{ origin: GridPosition | null; lastTargetKey: string | null; handled: boolean; startPageX: number; startPageY: number }>({
    origin: null,
    lastTargetKey: null,
    handled: false,
    startPageX: 0,
    startPageY: 0,
  });
  const suppressTapUntilRef = useRef(0);
  const swapTokenRef = useRef(0);
  const iceMeltTokenRef = useRef(0);
  const moveBonusFlightTokenRef = useRef(0);
  const pendingAdvanceRef = useRef<{ level: number; totalScore: number } | null>(null);
  const moveBonusTimeoutsRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const debugGoalTapsRef = useRef(0);
  const debugGoalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const debugScoreTapsRef = useRef(0);
  const debugScoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const matchedKeySet = new Set(matchedKeys);
  const freshSupercatSet = new Set(freshSupercatIds);
  const triggeredSupercatSet = new Set(triggeredSupercatIds);
  const currentLevelGroup = getLevelGroup(game.currentLevel);
  const progress = Math.min(1, game.levelScore / game.levelConfig.targetScore);
  const totalMoveBudget = game.levelConfig.moveLimit + game.bonusMoves;
  const movesLeft = totalMoveBudget - game.movesUsed;
  const movesProgress = Math.max(0, Math.min(1, movesLeft / Math.max(1, game.levelConfig.moveLimit)));

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  function updateSelected(next: GridPosition | null) {
    selectedRef.current = next;
    setSelected(next);
  }

  function clearMoveBonusTimeouts() {
    moveBonusTimeoutsRef.current.forEach((timeout) => clearTimeout(timeout));
    moveBonusTimeoutsRef.current = [];
  }

  function measureSceneFrames() {
    safeAreaRef.current?.measureInWindow((x, y, width, height) => {
      safeAreaFrameRef.current = { x, y, width, height };
    });

    boardRef.current?.measureInWindow((x, y, width, height) => {
      boardFrameRef.current = { x, y, width, height };
    });

    movesCountRef.current?.measureInWindow((x, y, width, height) => {
      movesCountFrameRef.current = { x, y, width, height };
    });
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      measureSceneFrames();
    }, 0);

    return () => {
      clearTimeout(timer);
    };
  }, [game.board, overlay]);

  useEffect(() => {
    if (!hintEnabled || isLocked || overlay || helpVisible || pendingLevelIntroLevel !== null || selected) {
      setHintMove(null);
      return;
    }

    setHintMove(findAvailableMove(game.board));
  }, [game.board, helpVisible, hintEnabled, isLocked, overlay, pendingLevelIntroLevel, selected]);

  useEffect(() => {
    let active = true;

    async function hydrateGame() {
      try {
        const raw = await AsyncStorage.getItem(GAME_SAVE_KEY);

        if (!raw) {
          if (active) {
            setNeedsDifficultyChoice(true);
            setHasHydrated(true);
          }
          return;
        }

        const parsed: unknown = JSON.parse(raw);

        if (!active || !isValidSavedGame(parsed)) {
          if (active) {
            setNeedsDifficultyChoice(true);
            setHasHydrated(true);
          }
          return;
        }

        const difficultyMode = parsed.difficultyMode;

        setGame({
          ...parsed,
          difficultyMode,
          bonusMoves: typeof parsed.bonusMoves === "number" ? parsed.bonusMoves : 0,
          levelConfig: getLevelConfig(parsed.currentLevel, difficultyMode),
          seenGroupIntroIndex:
            typeof parsed.seenGroupIntroIndex === "number"
              ? parsed.seenGroupIntroIndex
              : isGroupStartLevel(parsed.currentLevel)
                ? 0
                : getLevelGroup(parsed.currentLevel).index,
        });
        if (parsed.currentLevel > 1 || parsed.movesUsed > 0 || parsed.levelScore > 0) {
          setPendingLevelIntroLevel(parsed.currentLevel);
        }
        setFreshSupercatIds([]);
        setTriggeredSupercatIds([]);
      } catch {
        // Ignore corrupted save payloads and continue with a fresh run.
      } finally {
        if (active) {
          setHasHydrated(true);
        }
      }
    }

    void hydrateGame();

    return () => {
      active = false;

      cascadeAnim.stopAnimation();
    };
  }, [cascadeAnim]);

  useEffect(() => {
    if (!hasHydrated || overlay || !needsDifficultyChoice) {
      return;
    }

    setIsLocked(true);
    animateOverlayIn({
      type: "chooseDifficulty",
      title: "Выбери уровень сложности",
      subtitle: "",
    });
  }, [hasHydrated, needsDifficultyChoice, overlay]);

  function buildPositionMap(board: BoardSlot[][]) {
    const positions = new Map<string, GridPosition>();

    board.forEach((row, rowIndex) => {
      row.forEach((tile, colIndex) => {
        if (!tile) {
          return;
        }
        positions.set(tile.id, { row: rowIndex, col: colIndex });
      });
    });

    return positions;
  }

  function computeDropByTileId(previousBoard: BoardSlot[][], nextBoard: BoardSlot[][]) {
    const previousPositions = buildPositionMap(previousBoard);
    const nextDrops: Record<string, number> = {};

    nextBoard.forEach((row, rowIndex) => {
      row.forEach((tile, colIndex) => {
        if (!isCatTile(tile) && !isYarnTile(tile)) {
          return;
        }

        const previous = previousPositions.get(tile.id);
        const rowsDropped = previous ? Math.max(0, rowIndex - previous.row) : rowIndex + 1;

        if (rowsDropped > 0) {
          nextDrops[tile.id] = rowsDropped * (TILE_SIZE + BOARD_GAP);
        }
      });
    });

    return nextDrops;
  }

  function showCascadeLabel(label: string | null) {
    cascadeAnim.stopAnimation();

    if (!label) {
      cascadeAnim.setValue(0);
      setCascadeLabel(null);
      return;
    }

    setCascadeLabel(label);
    cascadeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(cascadeAnim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.delay(CASCADE_BADGE_MS),
      Animated.timing(cascadeAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setCascadeLabel(null);
      }
    });
  }

  function clearSwapAnimation() {
    if (swapTimeoutRef.current) {
      clearTimeout(swapTimeoutRef.current);
      swapTimeoutRef.current = null;
    }

    setSwapByTileId({});
  }

  function clearIceMeltAnimation() {
    setIceMeltByTileId({});
  }

  function clearStoneWakeAnimation() {
    if (stoneWakeTimeoutRef.current) {
      clearTimeout(stoneWakeTimeoutRef.current);
      stoneWakeTimeoutRef.current = null;
    }

    setStoneWakeEffects([]);
  }

  function showIceMeltAnimation(step: ResolutionStep) {
    if (step.iceMeltEffects.length === 0) {
      clearIceMeltAnimation();
      return;
    }

    const nextToken = iceMeltTokenRef.current + 1;
    iceMeltTokenRef.current = nextToken;
    const nextVisuals: Record<string, IceMeltVisual> = {};

    for (const effect of step.iceMeltEffects) {
      nextVisuals[effect.tileId] = {
        token: nextToken,
        finalReveal: effect.finalReveal,
      };
    }

    setIceMeltByTileId(nextVisuals);
  }

  function showStoneWakeAnimation(step: ResolutionStep) {
    clearStoneWakeAnimation();

    if (step.stoneWakeEffects.length === 0) {
      return;
    }

    const nextToken = iceMeltTokenRef.current + 1;
    iceMeltTokenRef.current = nextToken;
    setStoneWakeEffects(
      step.stoneWakeEffects.map((effect) => ({
        ...effect,
        token: nextToken,
      })),
    );

    stoneWakeTimeoutRef.current = setTimeout(() => {
      setStoneWakeEffects([]);
      stoneWakeTimeoutRef.current = null;
    }, 700);
  }

  function showSwapAnimation(previewBoard: BoardCell[][], from: GridPosition, to: GridPosition, emphasis: SwapMotion["emphasis"]) {
    clearSwapAnimation();

    const horizontalStep = TILE_SIZE + BOARD_GAP;
    const verticalStep = TILE_SIZE + BOARD_GAP;
    const nextToken = swapTokenRef.current + 1;
    swapTokenRef.current = nextToken;

    const movedToTarget = previewBoard[to.row][to.col];
    const movedToSource = previewBoard[from.row][from.col];

    if (!movedToTarget || !movedToSource) {
      return;
    }

    setSwapByTileId({
      [movedToTarget.id]: {
        token: nextToken,
        translateX: (to.col - from.col) * horizontalStep,
        translateY: (to.row - from.row) * verticalStep,
        emphasis,
      },
      [movedToSource.id]: {
        token: nextToken,
        translateX: (from.col - to.col) * horizontalStep,
        translateY: (from.row - to.row) * verticalStep,
        emphasis,
      },
    });

    swapTimeoutRef.current = setTimeout(() => {
      setSwapByTileId({});
      swapTimeoutRef.current = null;
    }, 280);
  }

  function clearHeavyImpactTimeout() {
    if (heavyImpactTimeoutRef.current) {
      clearTimeout(heavyImpactTimeoutRef.current);
      heavyImpactTimeoutRef.current = null;
    }
  }

  function animateScoreGain() {
    scoreAnim.stopAnimation();
    scoreAnim.setValue(0);
    Animated.sequence([
      Animated.timing(scoreAnim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.spring(scoreAnim, {
        toValue: 0,
        speed: 16,
        bounciness: 10,
        useNativeDriver: true,
      }),
    ]).start();
  }

  function animateMovesGain(awardedMoveBonus: number) {
    movesGainAnim.stopAnimation();
    movesGainAnim.setValue(0);
    setMovesGainLabel(`+${awardedMoveBonus}`);
    Animated.sequence([
      Animated.timing(movesGainAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.delay(260),
      Animated.spring(movesGainAnim, {
        toValue: 0,
        speed: 16,
        bounciness: 10,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setMovesGainLabel(null);
      }
    });
  }

  function showMoveBonusCollectionAnimation(step: ResolutionStep, currentBoard: BoardSlot[][]) {
    if (step.phase !== "fall" || step.awardedMoveBonus <= 0) {
      return;
    }

    const sceneFrame = safeAreaFrameRef.current;
    const boardFrame = boardFrameRef.current;
    const movesFrame = movesCountFrameRef.current;

    if (!sceneFrame || !boardFrame || !movesFrame) {
      animateMovesGain(step.awardedMoveBonus);
      return;
    }

    const stride = TILE_SIZE + BOARD_GAP;
    const matchedPositions = Array.from(collectMatchedPositions(step.matches));
    const bonusFlights = matchedPositions.flatMap((key) => {
      const [rowValue, colValue] = key.split(":");
      const row = Number.parseInt(rowValue, 10);
      const col = Number.parseInt(colValue, 10);
      const tile = currentBoard[row]?.[col];

      if (!isCatTile(tile) || !tile.moveBonus) {
        return [];
      }

      const progress = new Animated.Value(0);
      const token = moveBonusFlightTokenRef.current + 1;
      moveBonusFlightTokenRef.current = token;

      return [{
        id: token,
        label: `+${tile.moveBonus}`,
        startX: boardFrame.x - sceneFrame.x + BOARD_PADDING + col * stride + TILE_SIZE / 2,
        startY: boardFrame.y - sceneFrame.y + BOARD_PADDING + row * stride + TILE_SIZE / 2,
        targetX: movesFrame.x - sceneFrame.x + movesFrame.width / 2,
        targetY: movesFrame.y - sceneFrame.y + movesFrame.height / 2,
        progress,
        driftX: Math.round((Math.random() - 0.5) * 18),
      } satisfies MoveBonusFlight];
    });

    if (bonusFlights.length === 0) {
      animateMovesGain(step.awardedMoveBonus);
      return;
    }

    setMoveBonusFlights((current) => [...current, ...bonusFlights]);

    bonusFlights.forEach((flight, index) => {
      Animated.sequence([
        Animated.delay(index * 90),
        Animated.timing(flight.progress, {
          toValue: 1,
          duration: 620,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (!finished) {
          return;
        }

        setMoveBonusFlights((current) => current.filter((item) => item.id !== flight.id));
      });
    });

    const completionTimeout = setTimeout(() => {
      animateMovesGain(step.awardedMoveBonus);
      moveBonusTimeoutsRef.current = moveBonusTimeoutsRef.current.filter((timeout) => timeout !== completionTimeout);
    }, 620 + Math.max(0, bonusFlights.length - 1) * 90);

    moveBonusTimeoutsRef.current.push(completionTimeout);
  }

  function animateBoardImpact() {
    boardImpactAnim.stopAnimation();
    boardImpactAnim.setValue(0);
    Animated.sequence([
      Animated.timing(boardImpactAnim, {
        toValue: 1,
        duration: 90,
        useNativeDriver: true,
      }),
      Animated.spring(boardImpactAnim, {
        toValue: 0,
        speed: 18,
        bounciness: 9,
        useNativeDriver: true,
      }),
    ]).start();
  }

  function getStepScoreDelta(step: ResolutionStep, fallStepIndex: number, totalTriggeredSupercats: number) {
    if (step.phase === "ice") {
      return step.meltedIceCount * 10;
    }

    if (step.phase !== "fall") {
      return 0;
    }

    const clearedTiles = collectMatchedPositions(step.matches).size;
    const lineBonus = fallStepIndex === 0 ? Math.max(0, step.matches.length - 1) * 12 : step.matches.length * 12;
    const supercatBonus = fallStepIndex === 0 ? totalTriggeredSupercats * 16 : 0;
    return clearedTiles * 6 + lineBonus + supercatBonus;
  }

  useEffect(() => {
    if (!hasHydrated) {
      return;
    }

    void AsyncStorage.setItem(GAME_SAVE_KEY, JSON.stringify(game));
  }, [game, hasHydrated]);

  useEffect(() => {
    return () => {
      if (matchTimeoutRef.current) {
        clearTimeout(matchTimeoutRef.current);
      }

      if (supercatTimeoutRef.current) {
        clearTimeout(supercatTimeoutRef.current);
      }

      if (swapTimeoutRef.current) {
        clearTimeout(swapTimeoutRef.current);
      }

      if (overlayTimeoutRef.current) {
        clearTimeout(overlayTimeoutRef.current);
      }

      if (stoneWakeTimeoutRef.current) {
        clearTimeout(stoneWakeTimeoutRef.current);
      }

      clearHeavyImpactTimeout();
      clearMoveBonusTimeouts();
    };
  }, []);

  useEffect(() => {
    if (!hasHydrated || overlay || helpVisible || needsDifficultyChoice) {
      return;
    }

    if (pendingLevelIntroLevel == null || pendingLevelIntroLevel !== game.currentLevel) {
      return;
    }

    const currentGroup = getLevelGroup(game.currentLevel);

    setIsLocked(true);
    animateOverlayIn({
      type: "levelIntro",
      title: formatLevelLabel(game.currentLevel),
      subtitle: "",
      puzzle: {
        group: currentGroup,
        completedPieces: getCompletedPiecesBeforeLevel(game.currentLevel),
        animatePieceIndex: null,
      },
    });
  }, [game.currentLevel, game.seenGroupIntroIndex, hasHydrated, helpVisible, needsDifficultyChoice, overlay, pendingLevelIntroLevel]);

  function clearPendingMatchResolution() {
    if (matchTimeoutRef.current) {
      clearTimeout(matchTimeoutRef.current);
      matchTimeoutRef.current = null;
    }
  }

  function clearSupercatHighlights() {
    if (supercatTimeoutRef.current) {
      clearTimeout(supercatTimeoutRef.current);
      supercatTimeoutRef.current = null;
    }
  }

  function showFreshSupercats(ids: string[]) {
    clearSupercatHighlights();

    if (ids.length === 0) {
      setFreshSupercatIds([]);
      return;
    }

    setFreshSupercatIds(ids);
    supercatTimeoutRef.current = setTimeout(() => {
      setFreshSupercatIds([]);
      supercatTimeoutRef.current = null;
    }, SUPERCAT_HIGHLIGHT_MS);
  }

  function clearOverlayTimeout() {
    if (overlayTimeoutRef.current) {
      clearTimeout(overlayTimeoutRef.current);
      overlayTimeoutRef.current = null;
    }
  }

  function scheduleHeavyImpact(fallenTileCount: number) {
    clearHeavyImpactTimeout();

    if (fallenTileCount <= HEAVY_COLLAPSE_THRESHOLD) {
      return;
    }

    heavyImpactTimeoutRef.current = setTimeout(() => {
      onPlayHeavyFallSound();
      animateBoardImpact();
      Vibration.vibrate(HEAVY_IMPACT_VIBRATION_PATTERN);
      heavyImpactTimeoutRef.current = null;
    }, HEAVY_IMPACT_DELAY_MS);
  }

  function animateOverlayIn(nextOverlay: OverlayState) {
    clearOverlayTimeout();
    setOverlay(nextOverlay);
    overlayAnim.setValue(0);
    Animated.spring(overlayAnim, {
      toValue: 1,
      speed: 14,
      bounciness: 8,
      useNativeDriver: true,
    }).start();
  }

  function animateOverlayOut(onHidden?: () => void) {
    Animated.timing(overlayAnim, {
      toValue: 0,
      duration: 260,
      useNativeDriver: true,
    }).start(() => {
      setOverlay(null);
      onHidden?.();
    });
  }

  function startLevel(level: number, totalScore: number) {
    const next = createGameSnapshot(level, totalScore, game.difficultyMode, game.seenGroupIntroIndex);
    const shouldShowLevelIntro = isGroupStartLevel(level) && game.seenGroupIntroIndex < getLevelGroup(level).index;
    setSelected(null);
    setMatchedKeys([]);
    setActiveMatches([]);
    setDropByTileId({});
    setSwapByTileId({});
    clearIceMeltAnimation();
    clearHeavyImpactTimeout();
    showCascadeLabel(null);
    setTriggeredSupercatIds([]);
    setPendingLevelIntroLevel(shouldShowLevelIntro ? level : null);
    setGame(next.snapshot);
    showFreshSupercats(next.spawnedSupercatIds);
  }

  function acknowledgeLevelIntro() {
    const currentGroup = getLevelGroup(game.currentLevel);
    const shouldMarkGroupSeen = isGroupStartLevel(game.currentLevel) && game.seenGroupIntroIndex < currentGroup.index;

    if (shouldMarkGroupSeen) {
      setGame((current) => ({
        ...current,
        seenGroupIntroIndex: Math.max(current.seenGroupIntroIndex, currentGroup.index),
        message: `${currentGroup.breedName}: пазл группы открыт`,
      }));
    }

    setPendingLevelIntroLevel(null);
    animateOverlayOut(() => {
      setIsLocked(false);
    });
  }

  function handleProgressOverlayTap() {
    if (overlay?.type === "levelIntro") {
      acknowledgeLevelIntro();
      return;
    }

    const pendingAdvance = pendingAdvanceRef.current;

    if (!overlay || !pendingAdvance || (overlay.type !== "win" && overlay.type !== "groupComplete")) {
      return;
    }

    pendingAdvanceRef.current = null;
    animateOverlayOut(() => {
      startLevel(pendingAdvance.level, pendingAdvance.totalScore);
      setIsLocked(false);
    });
  }

  function cellKey(row: number, col: number): string {
    return `${row}:${col}`;
  }

  function measureBoardFrame() {
    measureSceneFrames();
  }

  function getBoardPositionFromTouch(pageX: number, pageY: number): GridPosition | null {
    const frame = boardFrameRef.current;

    if (!frame) {
      return null;
    }

    const localX = pageX - frame.x - BOARD_PADDING;
    const localY = pageY - frame.y - BOARD_PADDING;

    if (localX < 0 || localY < 0) {
      return null;
    }

    const tileStride = TILE_SIZE + BOARD_GAP;
    const col = Math.floor(localX / tileStride);
    const row = Math.floor(localY / tileStride);

    if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) {
      return null;
    }

    const tileOffsetX = localX - col * tileStride;
    const tileOffsetY = localY - row * tileStride;

    if (tileOffsetX > TILE_SIZE || tileOffsetY > TILE_SIZE) {
      return null;
    }

    return { row, col };
  }

  function buildMoveAttempt(from: GridPosition, to: GridPosition): MoveAttempt | null {
    const fromTile = game.board[from.row][from.col];
    const toTile = game.board[to.row][to.col];

    if (!fromTile || !toTile || !isSelectableTile(fromTile) || !isSelectableTile(toTile)) {
      return null;
    }

    const canRemoteYarnSwap = (isYarnTile(fromTile) && isCatTile(toTile)) || (isCatTile(fromTile) && isYarnTile(toTile));

    if (!areAdjacent(from, to) && !canRemoteYarnSwap) {
      return null;
    }

    return {
      fromTile,
      toTile,
      canRemoteYarnSwap,
      result: performSwap(game.board as BoardCell[][], from, to, game.levelConfig),
    };
  }

  function commitMove(from: GridPosition, to: GridPosition, attempt: MoveAttempt): boolean {
    setHintMove(null);
    setDragPreview(null);
    setIsLocked(true);

    if (!attempt.result.valid) {
      updateSelected(null);
      setIsLocked(false);
      return false;
    }

    const animatedMatchKeys = Array.from(collectMatchedPositions(attempt.result.matches));
    const swapEmphasis: SwapMotion["emphasis"] = attempt.canRemoteYarnSwap
      ? "yarn"
      : attempt.fromTile.kind === "box" || attempt.toTile.kind === "box"
        ? "box"
        : "standard";

    LayoutAnimation.configureNext(LayoutAnimation.create(240, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.scaleXY));
    showSwapAnimation(attempt.result.previewBoard, from, to, swapEmphasis);

    if (attempt.result.matches.length > 0) {
      Vibration.vibrate([0, 18, 28, 32]);
      onPlayMatchSound();
      setMatchedKeys(animatedMatchKeys);
      setActiveMatches(attempt.result.matches);
      setTriggeredSupercatIds(attempt.result.triggeredSupercatIds);
    } else {
      Vibration.vibrate(14);
      setMatchedKeys([]);
      setActiveMatches([]);
      setTriggeredSupercatIds([]);
    }
    setGame((current) => ({
      ...current,
      board: attempt.result.previewBoard,
      movesUsed: current.movesUsed + 1,
      bonusMoves: current.bonusMoves,
      message: attempt.result.moveMessage,
      lastCombo: 0,
      lastCleared: 0,
      lastMoveScore: 0,
    }));

    let liveSnapshot: GameSnapshot = {
      ...game,
      board: attempt.result.previewBoard,
      movesUsed: game.movesUsed + 1,
      bonusMoves: game.bonusMoves,
      message: attempt.result.moveMessage,
      lastCombo: 0,
      lastCleared: 0,
      lastMoveScore: 0,
    };

    clearPendingMatchResolution();
    const completeLevelNow = (snapshot: GameSnapshot) => {
      setDropByTileId({});
      clearIceMeltAnimation();
      clearSwapAnimation();
      clearHeavyImpactTimeout();
      clearOverlayTimeout();
      showCascadeLabel(null);
      setMatchedKeys([]);
      setActiveMatches([]);
      setTriggeredSupercatIds([]);
      matchTimeoutRef.current = null;

      const currentGroup = getLevelGroup(snapshot.currentLevel);
      const completedPieces = getCompletedPiecesAfterLevel(snapshot.currentLevel);
      const animatePieceIndex = getPuzzlePieceIndexForCompletedLevel(snapshot.currentLevel);
      const nextLevel = getNextLevel(snapshot.currentLevel);
      const reachedFinalLevel = isFinalLevel(snapshot.currentLevel);
      const completedGroup = completedPieces === LEVELS_PER_GROUP;

      pendingAdvanceRef.current = nextLevel ? { level: nextLevel, totalScore: snapshot.totalScore } : null;

      animateOverlayIn({
        type: reachedFinalLevel ? "finalWin" : completedGroup ? "groupComplete" : "win",
        title: reachedFinalLevel
          ? "Все 48 уровней пройдены"
          : completedGroup
            ? "Этап пройден"
            : `${formatLevelLabel(snapshot.currentLevel)} пройден`,
        subtitle: reachedFinalLevel
          ? "Ты собрал весь альбом пород. Последний фрагмент пазла занял своё место."
          : completedGroup
            ? ""
            : `Фрагмент ${completedPieces}/8 добавлен в портрет породы ${currentGroup.breedName}.`,
        puzzle: {
          group: currentGroup,
          completedPieces,
          animatePieceIndex: completedGroup ? null : animatePieceIndex,
        },
        nextLevel,
      });

      if (reachedFinalLevel || !nextLevel) {
        setIsLocked(true);
        return;
      }

      setIsLocked(true);
    };

    const finalizeResolution = () => {
      LayoutAnimation.configureNext(LayoutAnimation.create(FALL_ANIMATION_MS, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity));
      setGame((current) => ({
        ...current,
        board: attempt.result.board,
        message: attempt.result.moveMessage,
        lastCombo: attempt.result.comboCount,
        lastCleared: attempt.result.clearedCount,
        lastMoveScore: liveSnapshot.lastMoveScore,
      }));
      setDropByTileId({});
      clearIceMeltAnimation();
      clearSwapAnimation();
      clearHeavyImpactTimeout();
      showCascadeLabel(null);
      showFreshSupercats(attempt.result.spawnedSupercatIds);
      setMatchedKeys([]);
      setActiveMatches([]);
      setTriggeredSupercatIds([]);
      matchTimeoutRef.current = null;

      if (liveSnapshot.levelScore >= game.levelConfig.targetScore) {
        completeLevelNow(liveSnapshot);
        return;
      }

      if (liveSnapshot.movesUsed >= liveSnapshot.levelConfig.moveLimit + liveSnapshot.bonusMoves) {
        animateOverlayIn({
          type: "lose",
          title: `${formatLevelLabel(game.currentLevel)} не пройден`,
          subtitle: "Цели не достигнуты. Попробуй ещё раз.",
        });
        return;
      }

      setIsLocked(false);
    };

    const runResolutionStep = (stepIndex: number, steps: ResolutionStep[], currentBoard: BoardSlot[][]) => {
      const step = steps[stepIndex];
      const fallStepIndex = Math.max(
        0,
        steps.slice(0, stepIndex + 1).filter((candidate) => candidate.phase === "fall").length - 1,
      );

      if (!step) {
        finalizeResolution();
        return;
      }

      const stepMatchKeys = Array.from(collectMatchedPositions(step.matches));
      setMatchedKeys(step.phase === "fall" ? stepMatchKeys : []);
      setActiveMatches(step.phase === "fall" ? step.matches : []);
      setTriggeredSupercatIds(stepIndex === 0 ? attempt.result.triggeredSupercatIds : []);
      if (step.phase === "fall" && fallStepIndex > 0) {
        showCascadeLabel(`каскад x${fallStepIndex + 1}`);
      }

      matchTimeoutRef.current = setTimeout(() => {
        LayoutAnimation.configureNext(
          LayoutAnimation.create(
            step.phase === "ice" ? ICE_MELT_ANIMATION_MS : FALL_ANIMATION_MS,
            LayoutAnimation.Types.easeInEaseOut,
            LayoutAnimation.Properties.scaleXY,
          ),
        );
        if (step.phase === "fall") {
          onPlayFallSound();
        }
        const stepScoreDelta = getStepScoreDelta(
          step,
          fallStepIndex,
          attempt.result.triggeredSupercatIds.length,
        );
        const nextSnapshot: GameSnapshot = {
          ...liveSnapshot,
          board: step.board,
          totalScore: liveSnapshot.totalScore + stepScoreDelta,
          levelScore: liveSnapshot.levelScore + stepScoreDelta,
          bonusMoves: liveSnapshot.bonusMoves + step.awardedMoveBonus,
          message:
            step.phase === "fall"
              ? `${formatMatchSummary(step.matches)}${fallStepIndex > 0 ? ` • каскад x${fallStepIndex + 1}` : ""}${step.awardedMoveBonus > 0 ? ` • +${step.awardedMoveBonus} ход${step.awardedMoveBonus === 1 ? "" : step.awardedMoveBonus < 5 ? "а" : "ов"}` : ""}`
              : liveSnapshot.message,
          lastCleared: step.phase === "fall" ? collectMatchedPositions(step.matches).size : liveSnapshot.lastCleared,
          lastCombo: step.phase === "fall" ? Math.max(liveSnapshot.lastCombo, fallStepIndex + 1) : liveSnapshot.lastCombo,
          lastMoveScore: liveSnapshot.lastMoveScore + stepScoreDelta,
        };
        liveSnapshot = nextSnapshot;

        const nextDrops = computeDropByTileId(currentBoard, step.board);

        setDropByTileId(step.phase === "fall" || step.phase === "spawn" ? nextDrops : {});
        if (step.phase === "ice") {
          showIceMeltAnimation(step);
        } else {
          clearIceMeltAnimation();
        }
        if (step.phase === "fall") {
          showStoneWakeAnimation(step);
        } else {
          clearStoneWakeAnimation();
        }
        if (step.phase === "fall" && step.awardedMoveBonus > 0) {
          showMoveBonusCollectionAnimation(step, currentBoard);
        }
        setGame(nextSnapshot);
        if (stepScoreDelta > 0) {
          animateScoreGain();
        }
        if (step.phase === "fall") {
          scheduleHeavyImpact(Object.keys(nextDrops).length);
        }
        if (step.phase === "spawn" && step.spawnedSupercatIds.length > 0) {
          showFreshSupercats(step.spawnedSupercatIds);
        }
        if (step.phase === "ice" && step.spawnedSupercatIds.length > 0) {
          showFreshSupercats(step.spawnedSupercatIds);
        }
        setMatchedKeys([]);
        setActiveMatches([]);
        setTriggeredSupercatIds([]);

        if (nextSnapshot.levelScore >= nextSnapshot.levelConfig.targetScore) {
          completeLevelNow(nextSnapshot);
          return;
        }

        matchTimeoutRef.current = setTimeout(() => {
          clearIceMeltAnimation();
          clearStoneWakeAnimation();
          runResolutionStep(stepIndex + 1, steps, step.board);
        }, step.phase === "ice" ? ICE_MELT_ANIMATION_MS + 120 : 120);
      }, step.phase === "ice" ? 100 : MATCH_ANIMATION_MS);
    };

    runResolutionStep(0, attempt.result.resolutionSteps, attempt.result.previewBoard);

    updateSelected(null);
    return true;
  }

  function resetDragState() {
    setDragPreview(null);
    dragStateRef.current = {
      origin: null,
      lastTargetKey: null,
      handled: false,
      startPageX: 0,
      startPageY: 0,
    };
  }

  function updateDragPreview(pageX: number, pageY: number) {
    const dragState = dragStateRef.current;

    if (!dragState.origin || dragState.handled) {
      setDragPreview(null);
      return;
    }

    const deltaX = pageX - dragState.startPageX;
    const deltaY = pageY - dragState.startPageY;
    const maxOffset = Math.min(14, Math.round(TILE_SIZE * 0.18));

    if (Math.abs(deltaX) < 4 && Math.abs(deltaY) < 4) {
      setDragPreview({
        position: dragState.origin,
        x: 0,
        y: 0,
      });
      return;
    }

    const useHorizontal = Math.abs(deltaX) >= Math.abs(deltaY);
    const nextX = useHorizontal ? Math.max(-maxOffset, Math.min(maxOffset, deltaX * 0.35)) : 0;
    const nextY = useHorizontal ? 0 : Math.max(-maxOffset, Math.min(maxOffset, deltaY * 0.35));

    setDragPreview({
      position: dragState.origin,
      x: nextX,
      y: nextY,
    });
  }

  function getSwipeTarget(origin: GridPosition, deltaX: number, deltaY: number): GridPosition | null {
    if (Math.abs(deltaX) < SWIPE_COMMIT_THRESHOLD && Math.abs(deltaY) < SWIPE_COMMIT_THRESHOLD) {
      return null;
    }

    if (Math.abs(deltaX) >= Math.abs(deltaY)) {
      const nextCol = origin.col + (deltaX >= 0 ? 1 : -1);
      if (nextCol < 0 || nextCol >= BOARD_SIZE) {
        return null;
      }
      return { row: origin.row, col: nextCol };
    }

    const nextRow = origin.row + (deltaY >= 0 ? 1 : -1);
    if (nextRow < 0 || nextRow >= BOARD_SIZE) {
      return null;
    }
    return { row: nextRow, col: origin.col };
  }

  function handleTilePressIn(row: number, col: number, event: GestureResponderEvent) {
    if (isLocked || overlay || helpVisible) {
      resetDragState();
      return;
    }

    const origin = { row, col };
    const tile = game.board[row][col];

    if (!isSelectableTile(tile)) {
      resetDragState();
      return;
    }

    dragStateRef.current = {
      origin,
      lastTargetKey: cellKey(row, col),
      handled: false,
      startPageX: event.nativeEvent.pageX,
      startPageY: event.nativeEvent.pageY,
    };
    setDragPreview({
      position: origin,
      x: 0,
      y: 0,
    });

    handleTilePress(row, col);
  }

  function handleBoardTouchStart() {
    if (!dragStateRef.current.origin) {
      setDragPreview(null);
    }
  }

  function handleBoardTouchMove(event: GestureResponderEvent) {
    const dragState = dragStateRef.current;

    if (!dragState.origin || dragState.handled || isLocked || overlay || helpVisible) {
      return;
    }

    const deltaX = event.nativeEvent.pageX - dragState.startPageX;
    const deltaY = event.nativeEvent.pageY - dragState.startPageY;

    updateDragPreview(event.nativeEvent.pageX, event.nativeEvent.pageY);

    const swipeTarget = getSwipeTarget(dragState.origin, deltaX, deltaY);
    if (swipeTarget && !isSamePosition(dragState.origin, swipeTarget)) {
      const swipeTargetKey = cellKey(swipeTarget.row, swipeTarget.col);
      if (swipeTargetKey !== dragState.lastTargetKey) {
        dragState.lastTargetKey = swipeTargetKey;
        const swipeAttempt = buildMoveAttempt(dragState.origin, swipeTarget);
        if (swipeAttempt?.result.valid) {
          dragState.handled = true;
          suppressTapUntilRef.current = Date.now() + 220;
          commitMove(dragState.origin, swipeTarget, swipeAttempt);
          return;
        }
      }
    }

  }

  function handleBoardTouchEnd() {
    if (dragStateRef.current.handled) {
      suppressTapUntilRef.current = Date.now() + 180;
    }

    resetDragState();
  }

  function performResetRun() {
    clearPendingMatchResolution();
    clearSupercatHighlights();
    clearOverlayTimeout();
    pendingAdvanceRef.current = null;
    setSelected(null);
    setIsLocked(false);
    setMatchedKeys([]);
    setActiveMatches([]);
    setDropByTileId({});
    setSwapByTileId({});
    clearIceMeltAnimation();
    clearHeavyImpactTimeout();
    showCascadeLabel(null);
    setTriggeredSupercatIds([]);
    void AsyncStorage.removeItem(GAME_SAVE_KEY);
    animateOverlayOut(() => {
      const reset = createGameSnapshot(1, 0, game.difficultyMode, 0);
      setGame(reset.snapshot);
      setPendingLevelIntroLevel(null);
      showFreshSupercats(reset.spawnedSupercatIds);
      setNeedsDifficultyChoice(true);
      setIsLocked(true);
    });
  }

  function chooseDifficulty(difficultyMode: DifficultyMode) {
    const fresh = createGameSnapshot(1, 0, difficultyMode, 0);

    animateOverlayOut(() => {
      setGame(fresh.snapshot);
      setPendingLevelIntroLevel(1);
      showFreshSupercats(fresh.spawnedSupercatIds);
      setNeedsDifficultyChoice(false);
      setIsLocked(false);
    });
  }

  function requestResetRun() {
    animateOverlayIn({
      type: "confirmResetRun",
      title: "Начать всю игру заново, с первого уровня?",
      subtitle: "Все достижения будут сброшены: текущий уровень, очки и сохранённый прогресс.",
    });
  }

  function performRetryLevel() {
    clearPendingMatchResolution();
    clearOverlayTimeout();
    pendingAdvanceRef.current = null;
    setMatchedKeys([]);
    setActiveMatches([]);
    setDropByTileId({});
    setSwapByTileId({});
    clearIceMeltAnimation();
    clearHeavyImpactTimeout();
    showCascadeLabel(null);
    setTriggeredSupercatIds([]);
    setIsLocked(false);
    animateOverlayOut(() => {
      const retry = createGameSnapshot(game.currentLevel, game.totalScore - game.levelScore, game.difficultyMode, game.seenGroupIntroIndex);
      setGame(retry.snapshot);
      setPendingLevelIntroLevel(game.currentLevel);
      showFreshSupercats(retry.spawnedSupercatIds);
      setIsLocked(true);
    });
  }

  function requestResetLevel() {
    animateOverlayIn({
      type: "confirmResetLevel",
      title: "Начать уровень заново?",
        subtitle: "Очки уровня и оставшиеся ходы будут сброшены, но общий прогресс игры сохранится.",
    });
  }

  function showDeadlockOverlay() {
    animateOverlayIn({
      type: "deadlock",
      title: "Ходов больше нет",
      subtitle: "На игровом поле не осталось ни одного хода. Начать уровень заново?",
    });
  }

  function requestExitGame() {
    animateOverlayIn({
      type: "confirmExitGame",
      title: "Выйти в главное меню?",
      subtitle: "Текущий прогресс сохранится, и позже можно будет продолжить с этого же места.",
    });
  }

  function performExitGame() {
    clearPendingMatchResolution();
    clearSupercatHighlights();
    clearOverlayTimeout();
    clearHeavyImpactTimeout();
    clearSwapAnimation();
    showCascadeLabel(null);
    updateSelected(null);
    setMatchedKeys([]);
    setActiveMatches([]);
    setDropByTileId({});
    setSwapByTileId({});
    clearIceMeltAnimation();
    setTriggeredSupercatIds([]);
    setHelpVisible(false);
    setIsLocked(false);
    pendingAdvanceRef.current = null;
    animateOverlayOut(() => {
      onExitGame();
    });
  }

  function toggleHint() {
    updateSelected(null);
    setHintEnabled((current) => !current);
  }

  useEffect(() => {
    if (!hasHydrated || isLocked || overlay || helpVisible || needsDifficultyChoice || pendingLevelIntroLevel !== null) {
      return;
    }

    if (hasAvailableMoves(game.board)) {
      return;
    }

    setIsLocked(true);
    showDeadlockOverlay();
  }, [game.board, hasHydrated, helpVisible, isLocked, needsDifficultyChoice, overlay, pendingLevelIntroLevel]);

  function debugWinLevel() {
    clearPendingMatchResolution();
    setDropByTileId({});
    clearIceMeltAnimation();
    clearSwapAnimation();
    clearHeavyImpactTimeout();
    clearOverlayTimeout();
    showCascadeLabel(null);
    setMatchedKeys([]);
    setActiveMatches([]);
    setTriggeredSupercatIds([]);
    matchTimeoutRef.current = null;
    const snapshot = game;
    const currentGroup = getLevelGroup(snapshot.currentLevel);
    const completedPieces = getCompletedPiecesAfterLevel(snapshot.currentLevel);
    const animatePieceIndex = getPuzzlePieceIndexForCompletedLevel(snapshot.currentLevel);
    const nextLevel = getNextLevel(snapshot.currentLevel);
    const reachedFinalLevel = isFinalLevel(snapshot.currentLevel);
    const completedGroup = completedPieces === LEVELS_PER_GROUP;
    pendingAdvanceRef.current = nextLevel ? { level: nextLevel, totalScore: snapshot.totalScore } : null;
    animateOverlayIn({
      type: reachedFinalLevel ? "finalWin" : completedGroup ? "groupComplete" : "win",
      title: reachedFinalLevel
        ? "Все 48 уровней пройдены"
        : completedGroup
          ? "Этап пройден"
          : `${formatLevelLabel(snapshot.currentLevel)} пройден`,
      subtitle: reachedFinalLevel
        ? "Ты собрал весь альбом пород. Последний фрагмент пазла занял своё место."
        : completedGroup
          ? ""
          : `Фрагмент ${completedPieces}/8 добавлен в портрет породы ${currentGroup.breedName}.`,
      puzzle: { group: currentGroup, completedPieces, animatePieceIndex: completedGroup ? null : animatePieceIndex },
      nextLevel,
    });
    setIsLocked(true);
  }

  function debugFailLevel() {
    clearPendingMatchResolution();
    clearHeavyImpactTimeout();
    clearOverlayTimeout();
    showCascadeLabel(null);
    setMatchedKeys([]);
    setActiveMatches([]);
    animateOverlayIn({
      type: "lose",
      title: `${formatLevelLabel(game.currentLevel)} не пройден`,
      subtitle: "Цели не достигнуты. Попробуй ещё раз.",
    });
    setIsLocked(true);
  }

  function handleDebugGoalTap() {
    if (debugGoalTimerRef.current) clearTimeout(debugGoalTimerRef.current);
    debugGoalTapsRef.current += 1;
    if (debugGoalTapsRef.current >= 5) {
      debugGoalTapsRef.current = 0;
      debugWinLevel();
      return;
    }
    debugGoalTimerRef.current = setTimeout(() => { debugGoalTapsRef.current = 0; }, 2000);
  }

  function handleDebugScoreTap() {
    if (debugScoreTimerRef.current) clearTimeout(debugScoreTimerRef.current);
    debugScoreTapsRef.current += 1;
    if (debugScoreTapsRef.current >= 5) {
      debugScoreTapsRef.current = 0;
      debugFailLevel();
      return;
    }
    debugScoreTimerRef.current = setTimeout(() => { debugScoreTapsRef.current = 0; }, 2000);
  }

  function handleTilePress(row: number, col: number) {
    if (Date.now() < suppressTapUntilRef.current) {
      return;
    }

    if (isLocked || overlay || helpVisible) {
      return;
    }

    const tappedTile = game.board[row][col];

    if (!tappedTile) {
      return;
    }

    if (!isSelectableTile(tappedTile)) {
      return;
    }

    const tapped = { row, col };
    const currentSelected = selectedRef.current;

    if (!currentSelected) {
      Vibration.vibrate(8);
      updateSelected(tapped);
      return;
    }

    if (currentSelected.row === row && currentSelected.col === col) {
      updateSelected(null);
      return;
    }

    const selectedTile = game.board[currentSelected.row][currentSelected.col];
    if (!selectedTile || !isSelectableTile(selectedTile)) {
      Vibration.vibrate(8);
      updateSelected(tapped);
      return;
    }
    const attempt = buildMoveAttempt(currentSelected, tapped);

    if (!attempt) {
      Vibration.vibrate(8);
      updateSelected(tapped);
      return;
    }

    if (!attempt.result.valid) {
      updateSelected(null);
      return;
    }

    commitMove(currentSelected, tapped, attempt);
  }

  const overlayScale = overlayAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.88, 1],
  });
  const scoreScale = scoreAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.1],
  });
  const scoreTranslateY = scoreAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -3],
  });
  const scoreGlowOpacity = scoreAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.72],
  });
  const movesScale = movesGainAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.16],
  });
  const movesTranslateY = movesGainAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -4],
  });
  const movesGlowOpacity = movesGainAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.82],
  });
  const movesGainLabelOpacity = movesGainAnim.interpolate({
    inputRange: [0, 0.18, 0.75, 1],
    outputRange: [0, 1, 0.92, 0],
  });
  const movesGainLabelTranslateY = movesGainAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [10, -26],
  });
  const boardImpactX = boardImpactAnim.interpolate({
    inputRange: [0, 0.18, 0.36, 0.58, 0.78, 1],
    outputRange: [0, -8, 7, -5, 3, 0],
  });
  const boardImpactY = boardImpactAnim.interpolate({
    inputRange: [0, 0.28, 0.62, 1],
    outputRange: [0, 2, -1, 0],
  });
  const boardImpactScale = boardImpactAnim.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [1, 1.015, 1],
  });
  const isTapDismissOverlay = overlay?.type === "win" || overlay?.type === "groupComplete" || overlay?.type === "levelIntro";

  return (
    <LinearGradient colors={["#1c2131", "#6b4b5f", "#f29a63"]} style={styles.screen}>
      <StatusBar style="light" />
      <View pointerEvents="none" style={styles.backdropLayer}>
        {BACKDROP_BLOBS.map((blob, index) => (
          <View
            key={`blob-${index}`}
            style={[
              styles.backdropBlob,
              {
                backgroundColor: blob.color,
                width: blob.width,
                height: blob.height,
                top: blob.top,
                bottom: blob.bottom,
                left: blob.left,
                right: blob.right,
              },
            ]}
          />
        ))}
        {BACKDROP_SPRITES.map((sprite) => {
          const breed = getBreedVisual(sprite.breed);

          return (
            <View
              key={sprite.breed}
              style={[
                styles.backdropSprite,
                {
                  width: sprite.size,
                  height: sprite.size,
                  top: sprite.top,
                  bottom: sprite.bottom,
                  left: sprite.left,
                  right: sprite.right,
                  opacity: sprite.opacity,
                  transform: [{ rotate: sprite.rotate }],
                },
              ]}
            >
              <LinearGradient colors={breed.backdrop} style={styles.backdropSpriteHalo} />
              <SvgXml xml={getCatSpriteXml(sprite.breed)} width="100%" height="100%" />
            </View>
          );
        })}
        <LinearGradient colors={["rgba(19, 22, 34, 0.34)", "rgba(19, 22, 34, 0.12)", "rgba(19, 22, 34, 0.38)"]} style={styles.backdropVeil} />
      </View>
      <SafeAreaView ref={safeAreaRef} onLayout={measureSceneFrames} style={styles.safeArea}>
        <View style={styles.chromeRow}>
          <View>
            <Text style={styles.chromeEyebrow}>STRAY CATS LINES</Text>
            <LinearGradient colors={["rgba(255, 219, 140, 0.96)", "rgba(247, 166, 74, 0.96)"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.chromeTitleBadge}>
              <Text style={styles.chromeTitle}>{formatLevelLabel(game.currentLevel)}</Text>
            </LinearGradient>
            <View style={styles.difficultyBadge}>
              <Text style={styles.difficultyBadgeText}>{game.difficultyMode === "easy" ? "Easy" : "Hard"}</Text>
            </View>
          </View>

          <View style={styles.chromeActions}>
            <View style={styles.chromeActionsRow}>
              <TopIconButton kind="exit" onPress={requestExitGame} />
              <TopIconButton kind="audio" active={!audioMuted} onPress={onToggleAudio} />
              <TopIconButton kind="help" onPress={() => setHelpVisible(true)} />
            </View>
            <View style={styles.chromeActionsRow}>
              <TopIconButton kind="hint" active={hintEnabled} onPress={toggleHint} />
              <TopIconButton kind="resetLevel" onPress={requestResetLevel} />
              <TopIconButton kind="resetGame" onPress={requestResetRun} />
            </View>
          </View>
        </View>

        <View style={styles.hudShell}>
          <Pressable onPress={handleDebugGoalTap}>
            <LinearGradient colors={["#ffd166", "#f7a64a"]} style={[styles.hudChip, styles.hudChipGoal]}>
              <Text style={styles.hudChipLabelDark}>Цель</Text>
              <Text style={styles.hudChipValueDark}>{game.levelConfig.targetScore}</Text>
            </LinearGradient>
          </Pressable>

          <Pressable onPress={handleDebugScoreTap}>
            <LinearGradient colors={["#fff2d8", "#ffe2b7"]} style={styles.hudChip}>
              <Text style={styles.hudChipLabel}>Очки</Text>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.scoreValueWrap,
                  {
                    transform: [{ translateY: scoreTranslateY }, { scale: scoreScale }],
                  },
                ]}
              >
                <Animated.View style={[styles.scoreFlash, { opacity: scoreGlowOpacity }]} />
                <Text style={styles.hudChipValue}>{game.levelScore}</Text>
              </Animated.View>
            </LinearGradient>
          </Pressable>

          <LinearGradient colors={["#d8f4ff", "#9ad8ff"]} style={styles.hudChip}>
            <Text style={styles.hudChipLabel}>Осталось ходов</Text>
            <View style={styles.movesRow}>
              <Animated.View ref={movesCountRef} onLayout={measureSceneFrames} style={[styles.movesCountBubble, { transform: [{ translateY: movesTranslateY }, { scale: movesScale }] }]}> 
                <Animated.View pointerEvents="none" style={[styles.movesCountFlash, { opacity: movesGlowOpacity }]} />
                <Text style={styles.movesCountValue}>{movesLeft}</Text>
                {movesGainLabel ? (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.movesGainBadge,
                      {
                        opacity: movesGainLabelOpacity,
                        transform: [{ translateY: movesGainLabelTranslateY }],
                      },
                    ]}
                  >
                    <Text style={styles.movesGainBadgeText}>{movesGainLabel}</Text>
                  </Animated.View>
                ) : null}
              </Animated.View>
              <View style={styles.movesTrack}>
                <View style={[styles.movesFill, { width: `${movesProgress * 100}%` }]} />
              </View>
            </View>
          </LinearGradient>
        </View>

        <View style={styles.progressShell}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
          {cascadeLabel ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.cascadeBadge,
                {
                  opacity: cascadeAnim,
                  transform: [
                    {
                      translateY: cascadeAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [6, 0],
                      }),
                    },
                    {
                      scale: cascadeAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.94, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Text style={styles.cascadeBadgeText}>{cascadeLabel}</Text>
            </Animated.View>
          ) : null}
        </View>

        <Animated.View
          style={[
            styles.boardWrap,
            {
              transform: [{ translateX: boardImpactX }, { translateY: boardImpactY }, { scale: boardImpactScale }],
            },
          ]}
        >
          <View style={styles.boardAura} />
          <View
            ref={boardRef}
            onLayout={measureBoardFrame}
            onTouchStart={handleBoardTouchStart}
            onTouchMove={handleBoardTouchMove}
            onTouchEnd={handleBoardTouchEnd}
            onTouchCancel={handleBoardTouchEnd}
            style={styles.board}
          >
            {game.board.map((row, rowIndex) => (
              <View key={`row-${rowIndex}`} style={[styles.boardRow, { zIndex: rowIndex + 1 }] }>
                {row.map((tile, colIndex) =>
                  tile ? (
                    <CatTile
                      key={tile.id}
                      tile={tile}
                      size={TILE_SIZE}
                      selected={isSamePosition(selected, { row: rowIndex, col: colIndex })}
                      hinted={Boolean(hintMove && (isSamePosition(hintMove.from, { row: rowIndex, col: colIndex }) || isSamePosition(hintMove.to, { row: rowIndex, col: colIndex })))}
                      dragMotion={dragPreview && isSamePosition(dragPreview.position, { row: rowIndex, col: colIndex }) ? { x: dragPreview.x, y: dragPreview.y } : null}
                      matched={matchedKeySet.has(cellKey(rowIndex, colIndex))}
                      dropDistancePx={dropByTileId[tile.id] ?? 0}
                      swapMotion={swapByTileId[tile.id] ?? null}
                      iceMeltEffect={iceMeltByTileId[tile.id] ?? null}
                      freshlySpawnedSupercat={freshSupercatSet.has(tile.id)}
                      triggeredSupercat={triggeredSupercatSet.has(tile.id)}
                      disabled={isLocked}
                      onPressIn={(event) => handleTilePressIn(rowIndex, colIndex, event)}
                    />
                  ) : (
                    <View key={`empty-${rowIndex}-${colIndex}`} style={[styles.emptyCell, { width: TILE_SIZE, height: TILE_SIZE }]} />
                  ),
                )}
              </View>
            ))}
            <MatchLinesOverlay
              matches={activeMatches}
              boardSizePx={AVAILABLE_WIDTH}
              tileSize={TILE_SIZE}
              boardPadding={BOARD_PADDING}
              gap={BOARD_GAP}
            />
            {stoneWakeEffects.map((effect) => (
              <View
                key={`${effect.tileId}-${effect.token}`}
                pointerEvents="none"
                style={{
                  position: "absolute",
                  left: BOARD_PADDING + effect.col * (TILE_SIZE + BOARD_GAP),
                  top: BOARD_PADDING + effect.row * (TILE_SIZE + BOARD_GAP),
                  width: TILE_SIZE,
                  height: TILE_SIZE,
                }}
              >
                <StoneWakeOverlay size={TILE_SIZE} />
              </View>
            ))}
          </View>
        </Animated.View>

        <View pointerEvents="none" style={styles.moveBonusFlightsLayer}>
          {moveBonusFlights.map((flight) => {
            const deltaX = flight.targetX - flight.startX + flight.driftX;
            const deltaY = flight.targetY - flight.startY;

            return (
              <Animated.View
                key={flight.id}
                style={[
                  styles.moveBonusFlight,
                  {
                    left: flight.startX - 18,
                    top: flight.startY - 18,
                    opacity: flight.progress.interpolate({
                      inputRange: [0, 0.12, 0.84, 1],
                      outputRange: [0, 1, 1, 0],
                    }),
                    transform: [
                      {
                        translateX: flight.progress.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, deltaX],
                        }),
                      },
                      {
                        translateY: flight.progress.interpolate({
                          inputRange: [0, 0.3, 1],
                          outputRange: [0, -34, deltaY],
                        }),
                      },
                      {
                        scale: flight.progress.interpolate({
                          inputRange: [0, 0.18, 0.82, 1],
                          outputRange: [0.7, 1.08, 0.96, 0.8],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <LinearGradient colors={["#fff6d4", "#ffcf78"]} style={styles.moveBonusFlightChip}>
                  <Text style={styles.moveBonusFlightText}>{flight.label}</Text>
                </LinearGradient>
              </Animated.View>
            );
          })}
        </View>

        <View style={styles.lastMoveCard}>
          <View style={styles.lastMoveHeader}>
            <Text style={styles.lastMoveTitle}>Последний ход</Text>
          </View>
          <View style={styles.lastMoveStats}>
            <View style={styles.lastMoveStatItem}>
              <Text style={styles.lastMoveStatLabel}>Котов</Text>
              <Text style={styles.lastMoveStatValue}>{game.lastCleared}</Text>
            </View>
            <View style={styles.lastMoveDivider} />
            <View style={styles.lastMoveStatItem}>
              <Text style={styles.lastMoveStatLabel}>Комбо</Text>
              <Text style={styles.lastMoveStatValue}>{game.lastCombo}</Text>
            </View>
            <View style={styles.lastMoveDivider} />
            <View style={styles.lastMoveStatItem}>
              <Text style={styles.lastMoveStatLabel}>Очков</Text>
              <Text style={styles.lastMoveStatValue}>{game.lastMoveScore}</Text>
            </View>
          </View>
        </View>

        {overlay ? (
          <View pointerEvents="box-none" style={styles.overlayWrap}>
            <AnimatedPressable
              onPress={isTapDismissOverlay ? handleProgressOverlayTap : undefined}
              disabled={!isTapDismissOverlay}
              style={[
                styles.overlayCard,
                overlay.type === "win"
                  ? styles.overlayWin
                  : overlay.type === "lose" || overlay.type === "deadlock"
                    ? styles.overlayLose
                    : overlay.type === "groupIntro" || overlay.type === "levelIntro" || overlay.type === "finalWin" || overlay.type === "groupComplete"
                      ? styles.overlayWin
                      : styles.overlayConfirm,
                { opacity: overlayAnim, transform: [{ scale: overlayScale }] },
              ]}
            >
              {overlay.type === "lose" || overlay.type === "deadlock" ? (
                <View pointerEvents="none" style={styles.overlayLosePattern}>
                  {LOSE_OVERLAY_SPRITES.map((sprite, index) => (
                    <View
                      key={`${sprite.breed}-${index}`}
                      style={[
                        styles.overlayLoseSprite,
                        {
                          width: sprite.size,
                          height: sprite.size,
                          top: sprite.top,
                          bottom: sprite.bottom,
                          left: sprite.left,
                          right: sprite.right,
                          opacity: sprite.opacity,
                          transform: [{ rotate: sprite.rotate }],
                        },
                      ]}
                    >
                      <SvgXml xml={getMonochromeCatSpriteXml(sprite.breed)} width="100%" height="100%" />
                    </View>
                  ))}
                  <LinearGradient
                    colors={["rgba(255, 246, 244, 0.58)", "rgba(255, 239, 235, 0.78)"]}
                    style={styles.overlayLoseVeil}
                  />
                </View>
              ) : null}
              {overlay.type === "lose" || overlay.type === "deadlock" ? (
                <View style={styles.overlayCurrentBreedTile}>
                  <SvgXml xml={getMonochromeCatSpriteXml(currentLevelGroup.breed)} width="100%" height="100%" />
                </View>
              ) : null}
              {overlay.puzzle ? (
                <View style={styles.overlayPuzzleWrap}>
                  <BreedPuzzleCard
                    breed={overlay.puzzle.group.breed}
                    completedPieces={overlay.puzzle.completedPieces}
                    animatePieceIndex={overlay.puzzle.animatePieceIndex ?? null}
                    assembleOnMount={overlay.type === "groupComplete"}
                  />
                  <Text style={styles.overlayPuzzleBreed}>{overlay.puzzle.group.breedName}</Text>
                  <Text style={styles.overlayPuzzleBody}>{overlay.puzzle.group.description}</Text>
                </View>
              ) : null}
              {overlay.type !== "win" && overlay.type !== "groupComplete" ? <Text style={styles.overlayTitle}>{overlay.title}</Text> : null}
              {overlay.type !== "win" && overlay.type !== "groupComplete" && overlay.subtitle ? <Text style={styles.overlaySubtitle}>{overlay.subtitle}</Text> : null}
              {overlay.type === "win" || overlay.type === "groupComplete" ? (
                <Text style={styles.overlayTitle}>{overlay.title}</Text>
              ) : null}
              {overlay.nextLevel && overlay.type !== "win" && overlay.type !== "groupComplete" ? (
                <Text style={styles.overlayNextLevel}>Следующий: {formatLevelLabel(overlay.nextLevel)}</Text>
              ) : null}
              {overlay.type === "levelIntro" || overlay.type === "win" || overlay.type === "groupComplete" ? (
                <View style={styles.groupPathWrap}>
                  <View style={styles.groupPathTilesRow}>
                    {LEVEL_GROUPS.map((group) => {
                      const currentIntroGroupIndex = overlay.puzzle?.group.index ?? 0;
                      const completedThroughCurrentGroup = overlay.type === "groupComplete" || overlay.type === "finalWin";
                      const isCompleted = completedThroughCurrentGroup ? group.index <= currentIntroGroupIndex : group.index < currentIntroGroupIndex;
                      const breedVisual = getBreedVisual(group.breed);

                      return (
                        <View key={group.breed} style={styles.groupPathNodeWrap}>
                          <View
                            style={[
                              styles.groupPathTile,
                              isCompleted ? styles.groupPathTileDone : styles.groupPathTilePending,
                              isCompleted ? { backgroundColor: breedVisual.backdrop[0], borderColor: breedVisual.backdrop[1] } : null,
                            ]}
                          >
                            <SvgXml
                              xml={isCompleted ? getCatSpriteXml(group.breed) : getMonochromeCatSpriteXml(group.breed)}
                              width="88%"
                              height="88%"
                            />
                            {isCompleted ? (
                              <View style={styles.groupPathCheckmark}>
                                <Text style={styles.groupPathCheckmarkText}>✓</Text>
                              </View>
                            ) : null}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ) : null}
              {isTapDismissOverlay && overlay.type !== "win" && overlay.type !== "groupComplete" ? <Text style={styles.overlayTapHint}>Тапни, чтобы продолжить</Text> : null}
              {overlay.type === "chooseDifficulty" ? (
                <View style={styles.overlayActions}>
                  <Pressable onPress={() => chooseDifficulty("easy")} style={[styles.overlayButton, styles.overlayEasyButton]}>
                    <Text style={styles.overlayPrimaryText}>Easy</Text>
                  </Pressable>
                  <Pressable onPress={() => chooseDifficulty("hard")} style={[styles.overlayButton, styles.overlayPrimaryButton]}>
                    <Text style={styles.overlayPrimaryText}>Hard</Text>
                  </Pressable>
                </View>
              ) : null}
              {overlay.type === "lose" || overlay.type === "deadlock" ? (
                <View style={styles.overlayActions}>
                  <Pressable onPress={performRetryLevel} style={[styles.overlayButton, styles.overlayPrimaryButton]}>
                    <Text style={styles.overlayPrimaryText}>Начать заново</Text>
                  </Pressable>
                </View>
              ) : null}
              {overlay.type === "finalWin" ? (
                <View style={styles.overlayActions}>
                  <Pressable onPress={requestResetRun} style={[styles.overlayButton, styles.overlayPrimaryButton]}>
                    <Text style={styles.overlayPrimaryText}>Начать заново</Text>
                  </Pressable>
                </View>
              ) : null}
              {overlay.type === "confirmResetLevel" ? (
                <View style={styles.overlayActions}>
                  <Pressable onPress={() => animateOverlayOut()} style={[styles.overlayButton, styles.overlaySecondaryButton]}>
                    <Text style={styles.overlaySecondaryText}>Отмена</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      animateOverlayOut(() => {
                        performRetryLevel();
                      });
                    }}
                    style={[styles.overlayButton, styles.overlayPrimaryButton]}
                  >
                    <Text style={styles.overlayPrimaryText}>Сбросить уровень</Text>
                  </Pressable>
                </View>
              ) : null}
              {overlay.type === "confirmResetRun" ? (
                <View style={styles.overlayActions}>
                  <Pressable onPress={() => animateOverlayOut()} style={[styles.overlayButton, styles.overlaySecondaryButton]}>
                    <Text style={styles.overlaySecondaryText}>Отмена</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      animateOverlayOut(() => {
                        performResetRun();
                      });
                    }}
                    style={[styles.overlayButton, styles.overlayDangerButton]}
                  >
                    <Text style={styles.overlayPrimaryText}>Сбросить игру</Text>
                  </Pressable>
                </View>
              ) : null}
              {overlay.type === "confirmExitGame" ? (
                <View style={styles.overlayActions}>
                  <Pressable onPress={() => animateOverlayOut()} style={[styles.overlayButton, styles.overlaySecondaryButton]}>
                    <Text style={styles.overlaySecondaryText}>Отмена</Text>
                  </Pressable>
                  <Pressable onPress={performExitGame} style={[styles.overlayButton, styles.overlayPrimaryButton]}>
                    <Text style={styles.overlayPrimaryText}>Выйти</Text>
                  </Pressable>
                </View>
              ) : null}
            </AnimatedPressable>
          </View>
        ) : null}

        <HelpOverlay visible={helpVisible} onClose={() => setHelpVisible(false)} appVersion={appVersion} buildNumber={buildNumber} buildDate={buildDate} />
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    overflow: "hidden",
  },
  backdropLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  backdropBlob: {
    position: "absolute",
    borderRadius: 999,
  },
  backdropSprite: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
  },
  backdropSpriteHalo: {
    position: "absolute",
    inset: 18,
    borderRadius: 999,
    opacity: 0.34,
  },
  backdropVeil: {
    ...StyleSheet.absoluteFillObject,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 14,
  },
  chromeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  chromeEyebrow: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.8,
    color: "#ffd4a8",
  },
  chromeTitleBadge: {
    marginTop: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255, 247, 225, 0.42)",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  chromeTitle: {
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 0.5,
    color: "#4a2c17",
  },
  difficultyBadge: {
    marginTop: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: "rgba(29, 34, 48, 0.3)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  difficultyBadgeText: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.6,
    color: "rgba(255, 245, 232, 0.88)",
    textTransform: "uppercase",
  },
  chromeActions: {
    gap: 8,
    alignItems: "flex-end",
    flexShrink: 0,
  },
  chromeActionsRow: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  hudShell: {
    marginTop: 10,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  hudChip: {
    flex: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    height: 72,
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  hudChipGoal: {
    flex: 1.05,
  },
  hudChipLabelDark: {
    fontSize: 10,
    fontWeight: "900",
    color: "#6d3f00",
    letterSpacing: 0.7,
  },
  hudChipValueDark: {
    marginTop: 4,
    fontSize: 22,
    fontWeight: "900",
    color: "#3a2300",
  },
  hudChipLabel: {
    fontSize: 10,
    fontWeight: "900",
    color: "#5f463d",
    letterSpacing: 0.7,
  },
  hudChipValue: {
    marginTop: 4,
    fontSize: 21,
    fontWeight: "900",
    color: "#211d24",
  },
  scoreValueWrap: {
    marginTop: 2,
    alignSelf: "flex-start",
    minWidth: 72,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    overflow: "hidden",
  },
  scoreFlash: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 12,
    backgroundColor: "rgba(255, 198, 87, 0.45)",
  },
  movesRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  movesCountBubble: {
    minWidth: 34,
    height: 28,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.52)",
    alignItems: "center",
    justifyContent: "center",
  },
  movesCountFlash: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    backgroundColor: "rgba(255, 241, 179, 0.86)",
  },
  movesCountValue: {
    fontSize: 17,
    fontWeight: "900",
    color: "#11456a",
  },
  movesGainBadge: {
    position: "absolute",
    top: -2,
    right: -8,
    minWidth: 30,
    paddingHorizontal: 6,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(255, 248, 226, 0.98)",
    borderWidth: 1,
    borderColor: "rgba(185, 113, 20, 0.22)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#b66723",
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  movesGainBadgeText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#9d4f12",
  },
  progressShell: {
    marginTop: 8,
    paddingHorizontal: 4,
    position: "relative",
  },
  progressTrack: {
    height: 14,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.18)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#ffd166",
  },
  cascadeBadge: {
    position: "absolute",
    right: 4,
    top: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(41, 23, 54, 0.82)",
    borderWidth: 1,
    borderColor: "rgba(255, 223, 155, 0.52)",
  },
  cascadeBadgeText: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.5,
    color: "#ffe7b5",
  },
  movesTrack: {
    flex: 1,
    height: 7,
    borderRadius: 999,
    backgroundColor: "rgba(33,29,36,0.12)",
    overflow: "hidden",
  },
  movesFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#2a7ebf",
  },
  boardWrap: {
    marginTop: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  moveBonusFlightsLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 12,
  },
  moveBonusFlight: {
    position: "absolute",
    width: 36,
    height: 36,
  },
  moveBonusFlightChip: {
    flex: 1,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(185, 113, 20, 0.24)",
    shadowColor: "#b66723",
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  moveBonusFlightText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#9d4f12",
    letterSpacing: 0.2,
  },
  boardAura: {
    position: "absolute",
    width: AVAILABLE_WIDTH + 14,
    height: AVAILABLE_WIDTH + 18,
    borderRadius: 36,
    backgroundColor: "rgba(255, 223, 188, 0.26)",
    transform: [{ rotate: "-2deg" }],
  },
  board: {
    width: AVAILABLE_WIDTH,
    borderRadius: 30,
    padding: BOARD_PADDING,
    gap: BOARD_GAP,
    backgroundColor: "rgba(24, 20, 34, 0.54)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },
  lastMoveCard: {
    marginTop: 14,
    paddingHorizontal: 4,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: "transparent",
  },
  lastMoveHeader: {
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  lastMoveTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "rgba(255, 247, 239, 0.82)",
  },
  lastMoveStats: {
    flexDirection: "row",
    alignItems: "stretch",
    borderRadius: 12,
    backgroundColor: "rgba(24, 20, 34, 0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
  },
  lastMoveStatItem: {
    flex: 1,
    minHeight: 50,
    paddingHorizontal: 6,
    paddingVertical: 7,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  lastMoveStatLabel: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.4,
    textTransform: "uppercase",
    color: "rgba(255, 233, 213, 0.62)",
  },
  lastMoveStatValue: {
    fontSize: 18,
    fontWeight: "900",
    color: "rgba(255,255,255,0.9)",
  },
  lastMoveDivider: {
    width: 1,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  boardRow: {
    flexDirection: "row",
    gap: BOARD_GAP,
  },
  emptyCell: {
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  overlayWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "rgba(11, 12, 18, 0.44)",
  },
  overlayCard: {
    width: "100%",
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingVertical: 26,
    alignItems: "center",
    overflow: "hidden",
  },
  overlayWin: {
    backgroundColor: "rgba(255, 238, 185, 0.98)",
  },
  overlayLose: {
    backgroundColor: "rgba(255, 232, 225, 0.98)",
  },
  overlayLosePattern: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayLoseSprite: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
  },
  overlayLoseVeil: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayCurrentBreedTile: {
    width: 86,
    height: 86,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.58)",
    borderWidth: 1,
    borderColor: "rgba(94, 84, 84, 0.18)",
    marginBottom: 12,
  },
  overlayConfirm: {
    backgroundColor: "rgba(255, 246, 232, 0.98)",
  },
  overlayPuzzleWrap: {
    width: "100%",
    alignItems: "center",
    marginBottom: 12,
  },
  overlayPuzzleBreed: {
    marginTop: 10,
    fontSize: 22,
    fontWeight: "900",
    color: "#523524",
    textAlign: "center",
  },
  overlayPuzzleBody: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    color: "#7a5b49",
    textAlign: "center",
  },
  overlayTitle: {
    fontSize: 26,
    fontWeight: "900",
    color: "#1d2230",
    textAlign: "center",
  },
  overlaySubtitle: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: "#5d4639",
    textAlign: "center",
  },
  overlayNextLevel: {
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(29, 34, 48, 0.08)",
    fontSize: 13,
    fontWeight: "900",
    color: "#4f3a31",
    textAlign: "center",
  },
  groupPathWrap: {
    width: "100%",
    marginTop: 14,
    paddingHorizontal: 2,
    paddingTop: 8,
    paddingBottom: 8,
    alignItems: "stretch",
    justifyContent: "center",
  },
  groupPathTilesRow: {
    flexDirection: "row",
    alignItems: "stretch",
    justifyContent: "center",
    gap: 2,
  },
  groupPathNodeWrap: {
    flex: 1,
    alignItems: "stretch",
  },
  groupPathTile: {
    height: 72,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1,
  },
  groupPathTileDone: {
    backgroundColor: "#ffe0a8",
  },
  groupPathTilePending: {
    backgroundColor: "rgba(255,255,255,0.62)",
    borderColor: "rgba(111, 93, 81, 0.16)",
  },
  groupPathCheckmark: {
    position: "absolute",
    bottom: 5,
    left: 5,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#27ae60",
    alignItems: "center",
    justifyContent: "center",
  },
  groupPathCheckmarkText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "800",
    lineHeight: 16,
  },
  overlayTapHint: {
    marginTop: 12,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: "#8a6652",
  },
  overlayActions: {
    width: "100%",
    gap: 10,
    marginTop: 18,
  },
  overlayButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    borderRadius: 999,
  },
  overlayPrimaryButton: {
    backgroundColor: "#1d2230",
  },
  overlayEasyButton: {
    backgroundColor: "#2f7c67",
  },
  overlaySecondaryButton: {
    backgroundColor: "rgba(29,34,48,0.08)",
  },
  overlayDangerButton: {
    backgroundColor: "#8f1f35",
  },
  overlayPrimaryText: {
    color: "#fff7ee",
    fontSize: 14,
    fontWeight: "900",
  },
  overlaySecondaryText: {
    color: "#1d2230",
    fontSize: 14,
    fontWeight: "900",
  },
});