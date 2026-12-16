import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import {
  Animated,
  AppState,
  BackHandler,
  Dimensions,
  Easing,
  Image,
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
import { Circle, G, Path, Svg } from "react-native-svg";

import { loadBoardThemes, saveBoardTheme, type BoardTheme } from "./boardThemes";
import { createUiStyles } from "./uiScale";

import {
  createSolvableDeal,
  findHintPair,
  getFreeTiles,
  getLayoutBounds,
  getLevelConfig,
  getLevelGroupIndex,
  getLevelGroupSymbolFaceId,
  getPairScore,
  getRemainingPairCount,
  getTileFace,
  DECK_NAMES,
  type DeckId,
  isSlotCovered,
  isBoardCleared,
  isTileFree,
  removeMatchingPair,
  reshuffleRemainingTiles,
  type LevelConfig,
  type MahjongTile,
} from "./game";

import { getBoardMetrics, getTileAtPoint, getTileLayoutPosition, positionTiles } from "./boardProjection";
import { MahjongTile as Tile } from "./MahjongTile";
import { BoardAction } from "./BoardAction";
import { ChapterGoal, ChapterList, Collection } from "./ChapterViews";
import { expo } from "../../app.json";
import { GameDialog, Preferences, titleFont } from "./GameDialog";
import { MenuArt } from "./MenuArt";
import { DeckContext, DeckSelector, useDeck } from "./DeckSelector";
import { loadActiveDeck, saveActiveDeck, loadSavedSession, loadLevelBestTimes, saveSession, saveLevelBestTimes, resetProgress } from "./progressStorage";
import {
  COLLECTION_GOAL,
  getChapterCompletions,
  getUnlockedLevel,
  TOTAL_LEVELS,
  type LevelBestTimeEntry,
  type LevelBestTimes,
} from "./campaign";

const MUSIC_MUTE_KEY = "stray-cats-mahjong-native:music-muted:v1";
const MUSIC_FADE_IN_MS = 480;
const MUSIC_FADE_IN_STEPS = 12;
const CLEAR_SOUND_VOLUME = 0.24;
const SCREEN_WIDTH = Dimensions.get("window").width;
const SCREEN_HEIGHT = Dimensions.get("window").height;
const BOARD_VIEWPORT_PADDING = 0;
const BOARD_FALLBACK_HEIGHT = Math.min(720, Math.round(SCREEN_HEIGHT * 0.68));
const DEFAULT_BOARD_COLOR = "#3d2a27";

type BoardOptions = {
  theme: BoardTheme;
  onSelectTheme: (theme: BoardTheme) => void;
};

let cachedMusicMutedPreference: boolean | null = null;
let cachedMusicMutedPreferencePromise: Promise<boolean> | null = null;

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

type MenuLaunchRequest = {
  mode: "continue" | "level";
  level?: number;
  token: number;
};

type OverlayState =
  | { kind: "pause" }
  | {
      kind: "level-complete" | "all-levels-complete";
      completionTimeMs: number;
      newRecord: boolean;
      collectionUnlocked: boolean;
    }
  | { kind: "deadlock" | "confirm-reshuffle" | "confirm-restart" };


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

type UndoSnapshot = Pick<SessionState, "tiles" | "score" | "removedPairs" | "streak" | "bestStreak" | "reshufflesLeft">;

type RemovalGhost = {
  key: string;
  faceId: MahjongTile["faceId"];
  tileWidth: number;
  left: number;
  top: number;
  progress: Animated.Value;
};

function buildNewSession(deck: DeckId, level: number, carryScore = 0): SessionState {
  const levelConfig = getLevelConfig(level, deck);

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
    message: level === 1 ? "Сними две одинаковые свободные кости." : "Найди пару свободных костей.",
    undoSnapshot: null,
    loaded: true,
  };
}

function getSessionElapsedMs(session: Pick<SessionState, "levelStartedAt" | "levelElapsedMs" | "overlay">): number {
  if (session.overlay?.kind === "pause" || session.overlay?.kind === "confirm-restart"
    || session.overlay?.kind === "level-complete" || session.overlay?.kind === "all-levels-complete") {
    return session.levelElapsedMs;
  }

  return Math.max(session.levelElapsedMs, Date.now() - session.levelStartedAt);
}

function mergeLevelBestTimes(levelBestTimes: LevelBestTimes, level: number, entry: LevelBestTimeEntry): LevelBestTimeEntry[] {
  const levelKey = String(level);

  return normalizeLevelBestTimeEntries([...(levelBestTimes[levelKey] ?? []), entry]);
}

function normalizeLevelBestTimeEntries(entries: LevelBestTimeEntry[]): LevelBestTimeEntry[] {
  return [...entries]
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

function persistSession(deck: DeckId, session: SessionState) {
  return saveSession(deck, {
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
  });
}

function formatElapsedTime(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.round(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function ActionButton({ label, onPress, tone = "primary", stretch, disabled }: {
  label: string;
  onPress: () => void;
  tone?: "primary" | "ghost";
  stretch?: boolean;
  disabled?: boolean;
}) {
  const { styles } = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.actionButton, styles[`actionButton_${tone}`],
        stretch && styles.stretch, disabled && styles.actionButtonDisabled, pressed && styles.actionButtonPressed]}
    >
      <Text style={[styles.actionButtonText, tone === "ghost" && styles.actionButtonTextGhost]}
        numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
        {label}
      </Text>
    </Pressable>
  );
}

let webAudioActivated = false;

function canPlayAudio() {
  return Platform.OS !== "web"
    || webAudioActivated
    || (typeof navigator !== "undefined" && navigator.userActivation?.hasBeenActive === true);
}

function useMusicPlayer(source: number) {
  const player = useMemo(() => createAudioPlayer(source), [source]);
  const [muted, setMuted] = useState(() => cachedMusicMutedPreference ?? true);
  const [preferenceLoaded, setPreferenceLoaded] = useState(cachedMusicMutedPreference !== null);
  const [loadedPlayer, setLoadedPlayer] = useState(() => player.isLoaded ? player : null);
  const isLoaded = loadedPlayer === player;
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

    if (nextMuted || appStateRef.current !== "active" || !canPlayAudio()) {
      pausePlayback();
      return;
    }

    fadeInPlayback();
  }

  useEffect(() => {
    if (player.isLoaded) {
      setLoadedPlayer(player);
      return;
    }

    const intervalId = setInterval(() => {
      try {
        if (player.isLoaded) {
          setLoadedPlayer(player);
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

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined" || canPlayAudio()) {
      return;
    }

    function removeListeners() {
      window.removeEventListener("pointerup", activateAudio, true);
      window.removeEventListener("keydown", activateAudio, true);
    }

    function activateAudio(event: Event) {
      if (!event.isTrusted) return;
      webAudioActivated = true;
      removeListeners();
      syncPlayback(mutedRef.current);
    }

    window.addEventListener("pointerup", activateAudio, true);
    window.addEventListener("keydown", activateAudio, true);
    return removeListeners;
  }, [isLoaded, player, preferenceLoaded]);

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
    if (!enabled || !isLoaded || !canPlayAudio()) {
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

function OptionsButton({ onPress, pause = false }: { onPress: () => void; pause?: boolean }) {
  const { styles, scale } = useStyles();
  const size = (pause ? 27 : 29) * scale;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={pause ? "Пауза" : "Настройки"}
      onPress={onPress}
      style={({ pressed }) => [styles.optionsIcon, pause && styles.pauseButton, pressed && styles.actionButtonPressed]}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {pause ? (
          <Path d="M8 6v12M16 6v12" stroke="#f6d291" strokeWidth={4} strokeLinecap="round" />
        ) : (
          <G stroke="#fcf0d7" strokeWidth={1.7} strokeLinecap="round" fill="none">
            <Path d="M4 7h3m5 0h8M4 17h8m5 0h3" />
            <Circle cx={9.5} cy={7} r={2.5} />
            <Circle cx={14.5} cy={17} r={2.5} />
          </G>
        )}
      </Svg>
    </Pressable>
  );
}

function BoardHeader({ config, remaining, total, onPause }: {
  config: LevelConfig;
  remaining: number;
  total: number;
  onPause: () => void;
}) {
  const { width } = useWindowDimensions();
  const deck = useDeck();
  const { styles, scale } = useStyles();
  const chapter = getLevelGroupIndex(config.level);
  const symbol = getLevelGroupSymbolFaceId(chapter, deck);
  const compact = width < 400;
  const textWidth = width - (compact ? 108 : 124 * scale);
  const titleStyle = [styles.gameTitle, { fontSize: Math.min(20 * scale, textWidth / (chapter < 9 ? 14 : 16.25)) }];
  const captionStyle = [styles.gameCaption, { fontSize: Math.min(15 * scale, width / 27.5) }];

  return (
    <View style={[styles.gameHeader, compact && styles.compactHeader]}>
      <View style={styles.chapterTile} pointerEvents="none">
        <Tile faceId={symbol} tileWidth={compact ? 24 : 28 * scale} />
      </View>
      <View accessible style={styles.chapterInfo}>
        <Text style={titleStyle} numberOfLines={1} adjustsFontSizeToFit>Глава {chapter + 1}</Text>
        <Text style={captionStyle} numberOfLines={2} adjustsFontSizeToFit>{getTileFace(symbol).name}</Text>
      </View>
      <View style={styles.headerRule} />
      <View accessible accessibilityRole="header" style={styles.levelInfo}>
        <Text style={titleStyle} numberOfLines={1} adjustsFontSizeToFit>Уровень {config.level}</Text>
        <Text style={[captionStyle, styles.layoutName]} numberOfLines={2} adjustsFontSizeToFit>{config.layout.name}</Text>
      </View>
      <View style={styles.headerRule} />
      <View accessible accessibilityLabel={`Осталось пар ${remaining} из ${total}`} style={styles.pairInfo}>
        <Text style={[titleStyle, styles.pairs]} numberOfLines={1} adjustsFontSizeToFit>{remaining} / {total}</Text>
        <Text style={captionStyle} numberOfLines={1} adjustsFontSizeToFit>Пары</Text>
      </View>
      <OptionsButton pause onPress={onPause} />
    </View>
  );
}

const year = new Date().getFullYear();
const copyright = `© 2026${year > 2026 ? `–${year}` : ""} immusic`;
const GAME_CREDIT = `Версия ${expo.version} · ${copyright}`;

async function loadPreview(deck: DeckId) {
  const [session, times] = await Promise.all([loadSavedSession(deck), loadLevelBestTimes(deck)]);
  return {
    savedLevel: session?.level,
    times: mergeLoadedLevelBestTimes({}, times),
    completed: Object.values(times).filter(entries => entries.length > 0).length,
  };
}

type DeckPreview = Awaited<ReturnType<typeof loadPreview>>;

function MenuScreen({ onSelectDeck, onLaunch, theme, onSelectTheme }: BoardOptions & {
  onSelectDeck: (deck: DeckId) => void;
  onLaunch: (request: MenuLaunchRequest) => void;
}) {
  const deck = useDeck();
  const { styles, scale } = useStyles();
  const insets = useSafeAreaInsets();
  const availableHeight = useWindowDimensions().height - insets.top - insets.bottom;
  const compact = availableHeight < 710 * scale;
  const [previews, setPreviews] = useState<Record<DeckId, DeckPreview> | null>(null);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const { muted, toggleMute } = useMusicPlayer(require("../../assets/audio/mahjong-main-theme.m4a"));
  const [confirmingNewGame, setConfirmingNewGame] = useState(false);
  const [levelPickerVisible, setLevelPickerVisible] = useState(false);
  const [collectionVisible, setCollectionVisible] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([loadPreview("cats"), loadPreview("garden")]).then(([cats, garden]) => {
      if (active) setPreviews({ cats, garden });
    });
    return () => { active = false; };
  }, []);

  if (!previews) return <View style={[styles.screenFill, styles.gameScreenRoot]} />;
  const { savedLevel, times: levelBestTimes } = previews[deck];
  const unlockedLevel = getUnlockedLevel(levelBestTimes, savedLevel);
  const currentLevel = savedLevel ?? unlockedLevel;
  const chapter = getLevelGroupIndex(currentLevel);

  function handleSelectLevel(level: number) {
    setLevelPickerVisible(false);
    onLaunch({ mode: savedLevel === level ? "continue" : "level", level, token: Date.now() });
  }

  async function handleReset() {
    if (resetting) return;
    setResetting(true);
    try {
      await resetProgress(deck);
      onLaunch({ mode: "level", level: 1, token: Date.now() });
    } catch {
      setResetting(false);
      setResetError(true);
    }
  }

  return (
    <LinearGradient colors={deck === "garden" ? ["#18242b", "#294540", "#1a2027"] : ["#271d24", "#492d2b", "#251b20"]} style={styles.screenFill}>
      <SafeAreaView style={styles.screenFill}>
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={[styles.menuScroll, compact && styles.compactMenu]} showsVerticalScrollIndicator={false}>
          <View style={styles.menuTopRow}>
            <OptionsButton onPress={() => setSettingsVisible(true)} />
          </View>
          <View style={[styles.menuBody, compact && styles.compactBody]}>
            <MenuArt face={getLevelGroupSymbolFaceId(chapter, deck)} availableHeight={availableHeight} compact={compact} />
            <DeckSelector progress={{ cats: previews.cats.completed, garden: previews.garden.completed }} onSelect={onSelectDeck} />
            <ChapterGoal times={levelBestTimes} chapter={chapter} />
            <View style={styles.menuActionStack}>
              <ActionButton
                label={savedLevel ? `Продолжить · уровень ${currentLevel}` : currentLevel === 1 ? "Играть" : `Играть · уровень ${currentLevel}`}
                onPress={() => handleSelectLevel(currentLevel)}
              />
              <View style={styles.menuSecondaryRow}>
                <ActionButton label="Уровни" onPress={() => setLevelPickerVisible(true)} tone="ghost" stretch />
                <ActionButton label="Коллекция" onPress={() => setCollectionVisible(true)} tone="ghost" stretch />
              </View>
            </View>
          </View>
          <Text style={styles.menuCredit}>{GAME_CREDIT}</Text>
        </ScrollView>
        {settingsVisible && !confirmingNewGame && (
          <GameDialog
            illustration={{ kind: "settings" }} title="Настройки"
            onClose={() => setSettingsVisible(false)}
            primary={{ label: "Готово", icon: "check", onPress: () => setSettingsVisible(false) }}
            secondary={Platform.OS === "android" ? [{ label: "Выйти из игры", onPress: () => BackHandler.exitApp() }] : undefined}
            footer={
              <View>
                {savedLevel || unlockedLevel > 1 ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Сбросить прогресс"
                    onPress={() => { setResetError(false); setConfirmingNewGame(true); }} style={styles.resetGameLink}>
                    <Text style={styles.resetGameLabel}>Сбросить прогресс</Text>
                  </Pressable>
                ) : null}
                <Text style={styles.menuCredit}>{GAME_CREDIT}</Text>
              </View>
            }
          >
            <Preferences muted={muted} toggleMute={toggleMute} theme={theme} onSelectTheme={onSelectTheme} />
          </GameDialog>
        )}
        {confirmingNewGame && (
          <GameDialog
            illustration={{ kind: "reset" }} title="Сбросить прогресс?"
            message={resetError ? "Не удалось сбросить прогресс. Попробуй ещё раз." : `Будут удалены расклад, рекорды и коллекция только в колоде «${DECK_NAMES[deck]}».`}
            onClose={() => { if (!resetting) setConfirmingNewGame(false); }}
            danger
            primary={{ label: resetting ? "Сброс…" : "Сбросить", onPress: handleReset }}
            secondary={resetting ? [] : [{ label: "Отмена", onPress: () => setConfirmingNewGame(false) }]}
          />
        )}
        {levelPickerVisible ? (
          <ChapterList currentLevel={currentLevel} unlockedLevel={unlockedLevel} times={levelBestTimes}
            onSelect={handleSelectLevel} onClose={() => setLevelPickerVisible(false)} />
        ) : null}
        {collectionVisible ? <Collection times={levelBestTimes} onClose={() => setCollectionVisible(false)} /> : null}
      </SafeAreaView>
    </LinearGradient>
  );
}

function GameScreen({
  launchMode,
  initialLevel,
  onReturnToMenu,
  theme,
  onSelectTheme,
}: BoardOptions & {
  launchMode: "continue" | "level";
  initialLevel?: number;
  onReturnToMenu: () => void;
}) {
  const insets = useSafeAreaInsets();
  const deck = useDeck();
  const totalLevelCount = TOTAL_LEVELS;
  const initialGameLevel = launchMode === "level" ? Math.max(1, initialLevel ?? 1) : 1;
  const { styles, scale } = useStyles();
  const { muted: musicMuted, toggleMute: toggleMusic } = useMusicPlayer(theme.music);
  const playClearSound = useSoundEffect(require("../../assets/audio/sand-swish-whisper.wav"), !musicMuted, CLEAR_SOUND_VOLUME);
  const [levelBestTimes, setLevelBestTimes] = useState<LevelBestTimes>({});
  const levelBestTimesRef = useRef<LevelBestTimes>({});
  const levelBestTimesPersistPromiseRef = useRef<Promise<void> | null>(null);
  const [pendingUnlockedLevel, setPendingUnlockedLevel] = useState(() => Math.max(1, initialGameLevel));
  const [boardViewport, setBoardViewport] = useState({
    width: SCREEN_WIDTH - 24,
    height: BOARD_FALLBACK_HEIGHT,
  });
  const [removalGhosts, setRemovalGhosts] = useState<RemovalGhost[]>([]);
  const [levelPickerVisible, setLevelPickerVisible] = useState(false);
  const [levelPickerFocusLevel, setLevelPickerFocusLevel] = useState(initialGameLevel);
  const [session, renderSession] = useState<SessionState>(() => ({
    ...buildNewSession(deck, initialGameLevel),
    loaded: false,
  }));
  const sessionRef = useRef(session);
  function setSession(next: SessionState | ((current: SessionState) => SessionState)) {
    const current = sessionRef.current;
    const updated = typeof next === "function" ? next(current) : next;
    if (updated !== current) {
      sessionRef.current = updated;
      renderSession(updated);
    }
  }

  const currentLevelRecordMs = levelBestTimes[String(session.levelConfig.level)]?.[0]?.durationMs ?? null;
  const chapter = getLevelGroupIndex(session.levelConfig.level);
  const completionOverlay = session.overlay?.kind === "level-complete" || session.overlay?.kind === "all-levels-complete"
    ? session.overlay
    : null;
  function commitLevelBestTimes(next: LevelBestTimes, persist = false) {
    levelBestTimesRef.current = next;
    setLevelBestTimes(next);

    if (!persist) {
      return;
    }

    const persistPromise = saveLevelBestTimes(deck, next)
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

  useEffect(() => {
    let active = true;

    async function boot() {
      const savedLevelBestTimes = await loadLevelBestTimes(deck);
      const savedUnlockedLevel = getUnlockedLevel(savedLevelBestTimes);

      if (active) {
        updateLevelBestTimes((current) => mergeLoadedLevelBestTimes(current, savedLevelBestTimes));
        setPendingUnlockedLevel((current) => Math.max(current, savedUnlockedLevel));
      }

      if (launchMode === "continue") {
        const savedSession = await loadSavedSession(deck);

        if (savedSession && active) {
          setPendingUnlockedLevel((current) => Math.max(current, savedUnlockedLevel, savedSession.level));
          setLevelPickerFocusLevel(savedSession.level);
          const levelConfig = getLevelConfig(savedSession.level, deck);
          // Keep the original footprint (including removed slots) for pre-redesign saves.
          if (!savedSession.tiles.some(tile => tile.id.startsWith(levelConfig.layout.key + ":"))) {
            levelConfig.layout = { ...levelConfig.layout, name: "Сохранённая партия", slots: savedSession.tiles };
            levelConfig.tileCount = savedSession.tiles.length;
          }
          setSession({
            levelConfig,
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
            overlay: findHintPair(savedSession.tiles) ? null : { kind: "deadlock" },
            message: "Найди пару свободных костей.",
            undoSnapshot: null,
            loaded: true,
          });
          return;
        }
      }

      if (active) {
        setSession((current) => ({ ...current, loaded: true, levelStartedAt: Date.now() }));
      }
    }

    void boot();

    return () => {
      active = false;
    };
  }, [deck, initialLevel, launchMode]);

  const lastSavedSession = useRef<SessionState | null>(null);
  useEffect(() => {
    if (!session.loaded) return;
    const previous = lastSavedSession.current;
    if (previous
      && previous.tiles === session.tiles
      && previous.hintsLeft === session.hintsLeft
      && previous.reshufflesLeft === session.reshufflesLeft
      && previous.streak === session.streak
      && previous.levelStartedAt === session.levelStartedAt
      && previous.levelElapsedMs === session.levelElapsedMs) {
      return;
    }

    lastSavedSession.current = session;
    void persistSession(deck, session).catch(() => {
      if (lastSavedSession.current === session) lastSavedSession.current = null;
    });
  }, [deck, session]);

  // Pause timer when app goes to background, resume when it comes back
  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "background" || nextState === "inactive") {
        setSession((prev) => {
          if (!prev.loaded || prev.overlay?.kind === "pause" || prev.overlay?.kind === "confirm-restart" || prev.overlay?.kind === "level-complete" || prev.overlay?.kind === "all-levels-complete") return prev;
          return {
            ...prev,
            levelElapsedMs: getSessionElapsedMs(prev),
            // Far-future start → Date.now() - levelStartedAt is negative → timer frozen at levelElapsedMs
            levelStartedAt: Date.now() + 1_000_000_000_000,
          };
        });
      } else if (nextState === "active") {
        setSession((prev) => {
          if (!prev.loaded || prev.overlay?.kind === "pause" || prev.overlay?.kind === "confirm-restart" || prev.overlay?.kind === "level-complete" || prev.overlay?.kind === "all-levels-complete") return prev;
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
  const freeTileIds = useMemo(() => new Set(getFreeTiles(session.tiles).map((tile) => tile.id)), [session.tiles]);
  // Keep the board under the player's fingers when its outermost pair disappears.
  const bounds = useMemo(() => getLayoutBounds(session.levelConfig.layout.slots), [session.levelConfig.layout]);
  const boardMetrics = useMemo(
    () => getBoardMetrics(bounds, boardViewport.width, boardViewport.height, scale),
    [bounds, boardViewport.height, boardViewport.width, scale],
  );
  const positionedTiles = useMemo(() => positionTiles(activeTiles, boardMetrics), [activeTiles, boardMetrics]);
  const coveredTileIds = useMemo(
    () => new Set(activeTiles.filter((tile) => isSlotCovered(tile, activeTiles)).map((tile) => tile.id)),
    [activeTiles],
  );
  const completionUnlockedLevel = session.overlay?.kind === "level-complete" || session.overlay?.kind === "all-levels-complete"
    ? Math.min(totalLevelCount, session.levelConfig.level + 1)
    : session.levelConfig.level;
  const unlockedLevel = useMemo(
    () => getUnlockedLevel(levelBestTimes, Math.max(pendingUnlockedLevel, completionUnlockedLevel)),
    [completionUnlockedLevel, levelBestTimes, pendingUnlockedLevel],
  );

  function animateMatchedPair(tiles: [MahjongTile, MahjongTile]) {
    const nextGhosts = tiles.map((tile) => ({
      key: `${tile.id}:ghost:${Date.now()}`,
      faceId: tile.faceId,
      tileWidth: boardMetrics.tileWidth,
      ...getTileLayoutPosition(tile, boardMetrics),
      progress: new Animated.Value(0),
    }));

    setRemovalGhosts((current) => [...current, ...nextGhosts]);
    playClearSound();

    for (const ghost of nextGhosts) {
      Animated.timing(ghost.progress, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
        isInteraction: false,
      }).start(() => {
        setRemovalGhosts((current) => current.filter((item) => item.key !== ghost.key));
      });
    }
  }

  function handleBoardLayout(event: LayoutChangeEvent) {
    const { height, width } = event.nativeEvent.layout;
    if (Math.abs(width - boardViewport.width) < 1 && Math.abs(height - boardViewport.height) < 1) {
      return;
    }

    setBoardViewport({ width, height });
  }

  function updateSession(transform: (current: SessionState) => SessionState) {
    setSession(transform);
  }

  function handleReturnToMenu() {
    void Promise.allSettled([persistSession(deck, sessionRef.current), waitForLevelBestTimesPersistence()]).then(onReturnToMenu);
  }

  function startLevel(level: number, carryScore: number) {
    setPendingUnlockedLevel((current) => Math.max(current, level));
    setLevelPickerFocusLevel(level);
    setSession(buildNewSession(deck, level, carryScore));
  }

  function openLevelPicker(focusLevel: number) {
    setPendingUnlockedLevel((current) => Math.max(current, Math.min(totalLevelCount, focusLevel)));
    setLevelPickerFocusLevel(focusLevel);
    setSession((current) => ({
      ...current,
      overlay: null,
      selectedTileId: null,
      highlightedTileIds: [],
      message: "Выбери уровень.",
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
      if ((current.overlay && current.overlay.kind !== "deadlock") || !current.undoSnapshot) {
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
    const current = sessionRef.current;
    if (current.overlay?.kind !== "level-complete") {
      return;
    }
    startLevel(current.levelConfig.level + 1, current.score);
  }

  function handleTilePress(tileId: string) {
    let matchedTiles: [MahjongTile, MahjongTile] | null = null;
    let completedLevelNumber: number | null = null;
    let completedLevelEntry: LevelBestTimeEntry | null = null;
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
          message: "Освободи кость сверху и хотя бы с одного бока.",
        };
      }

      if (!current.selectedTileId) {
        wasFirstSelect = true;
        const remainingHighlight = current.highlightedTileIds.filter((id) => id !== pressedTile.id);
        return {
          ...current,
          selectedTileId: pressedTile.id,
          highlightedTileIds: remainingHighlight,
          message: `Найди вторую кость «${getTileFace(pressedTile.faceId).name}».`,
        };
      }

      if (current.selectedTileId === pressedTile.id) {
        return {
          ...current,
          selectedTileId: null,
          highlightedTileIds: [],
          message: "",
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
          message: `Найди вторую кость «${getTileFace(pressedTile.faceId).name}».`,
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
          message: "Выбери кость с таким же рисунком.",
        };
      }

      const undoSnapshot: UndoSnapshot = {
        tiles: current.tiles,
        score: current.score,
        removedPairs: current.removedPairs,
        streak: current.streak,
        bestStreak: current.bestStreak,
        reshufflesLeft: current.reshufflesLeft,
      };

      const nextTiles = removeMatchingPair(current.tiles, selectedTile.id, pressedTile.id);
      matchedTiles = [selectedTile, pressedTile];
      const nextRemovedPairs = current.removedPairs + 1;
      const nextStreak = current.streak + 1;
      const earnedReshuffleReward = nextStreak > 0 && nextStreak % 20 === 0;
      const nextReshufflesLeft = current.reshufflesLeft + (earnedReshuffleReward ? 1 : 0);
      const pairLayer = Math.max(selectedTile.layer, pressedTile.layer);
      const gainedScore = getPairScore(current.levelConfig, nextRemovedPairs, pairLayer, nextStreak);

      if (isBoardCleared(nextTiles)) {
        const completionTimeMs = getSessionElapsedMs(current);
        const times = levelBestTimesRef.current;
        const level = current.levelConfig.level;
        const collectionUnlocked = !times[String(level)]?.length
          && getChapterCompletions(times, getLevelGroupIndex(level)) === COLLECTION_GOAL - 1;
        const bestTime = times[String(level)]?.[0]?.durationMs;
        const completionEntry = { durationMs: completionTimeMs, completedAt: Date.now() };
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
            collectionUnlocked,
            completionTimeMs,
            newRecord: bestTime !== undefined && completionTimeMs < bestTime,
          },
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
        message: earnedReshuffleReward ? "20 пар подряд · +1 перемешивание" : "",
        overlay: findHintPair(nextTiles) ? null : { kind: "deadlock" },
      };
    });

    if (matchedTiles) {
      animateMatchedPair(matchedTiles);
      Vibration.vibrate(12);
    } else if (wasError) {
      Vibration.vibrate([0, 30]);
    } else if (wasFirstSelect) {
      Vibration.vibrate(16);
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
    updateSession((current) => {
      if (current.overlay || !current.hintsLeft || current.highlightedTileIds.length) return current;
      const pair = findHintPair(current.tiles);
      if (!pair) return { ...current, overlay: { kind: "deadlock" } };

      return {
        ...current,
        hintsLeft: current.hintsLeft - 1,
        selectedTileId: null,
        highlightedTileIds: pair.map(tile => tile.id),
        message: "Сними подсвеченную пару.",
      };
    });
  }

  function handleReshuffle() {
    updateSession((current) => {
      if (!current.reshufflesLeft || (current.overlay?.kind !== "confirm-reshuffle" && current.overlay?.kind !== "deadlock")) {
        return current;
      }
      try {
        return {
          ...current,
          tiles: reshuffleRemainingTiles(current.tiles),
          reshufflesLeft: current.reshufflesLeft - 1,
          selectedTileId: null,
          highlightedTileIds: [],
          undoSnapshot: null,
          overlay: null,
          message: "Кости перемешаны.",
        };
      } catch {
        return { ...current, overlay: null, message: "Не удалось перемешать. Попробуй начать уровень заново." };
      }
    });
  }

  function handleRequestReshuffle() {
    updateSession((current) => {
      if (current.overlay || current.reshufflesLeft <= 0) {
        return current;
      }

      return { ...current, overlay: { kind: "confirm-reshuffle" } };
    });
  }

  function handleRestartLevel() {
    startLevel(sessionRef.current.levelConfig.level, sessionRef.current.score);
  }

  function handleRequestRestartLevel() {
    updateSession((current) => ({
      ...current,
      levelElapsedMs: getSessionElapsedMs(current),
      overlay: { kind: "confirm-restart" },
    }));
  }

  function handlePause() {
    updateSession((current) => current.overlay ? current : {
      ...current,
      levelElapsedMs: getSessionElapsedMs(current),
      overlay: { kind: "pause" },
    });
  }

  function handleDismissOverlay() {
    updateSession((current) => ({
      ...current,
      levelStartedAt: current.overlay?.kind === "pause" || current.overlay?.kind === "confirm-restart"
        ? Date.now() - current.levelElapsedMs : current.levelStartedAt,
      overlay: null,
    }));
  }

  useEffect(() => {
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (sessionRef.current.loaded) handlePause();
      return true;
    });
    return () => back.remove();
  }, []);

  const tilePressRef = useRef(handleTilePress);
  useLayoutEffect(() => {
    tilePressRef.current = handleTilePress;
  });
  const onTilePress = useCallback((tileId: string) => tilePressRef.current(tileId), []);

  const overlay = session.overlay;
  const canReshuffle = session.reshufflesLeft > 0;
  const recovery = canReshuffle
    ? { label: "Перемешать кости", shortLabel: "Перемешать", onPress: handleReshuffle }
    : { label: "Начать заново", shortLabel: "Заново", icon: "restart" as const, onPress: handleRestartLevel };

  if (!session.loaded) {
    return (
      <SafeAreaView style={[styles.screenFill, styles.gameScreenRoot, styles.loadingGame]}>
        <StatusBar style="light" />
        <Text style={styles.gameSubtitle}>Загрузка расклада…</Text>
      </SafeAreaView>
    );
  }

  return (
    <View style={[styles.screenFill, styles.gameScreenRoot, { backgroundColor: theme.rootColor }]}>
      <SafeAreaView edges={["top", "left", "right"]} style={styles.screenFill}>
        <StatusBar style="light" />
        <BoardHeader config={session.levelConfig} remaining={getRemainingPairCount(session.tiles)}
          total={session.tiles.length / 2} onPause={handlePause} />

        <View style={styles.boardCard} onLayout={handleBoardLayout}>
          <Image source={theme.image} resizeMode="stretch" fadeDuration={0} style={styles.boardBackground} accessible={false} />
          <View style={styles.boardViewport}>
            <View style={[styles.boardSurface, { width: boardMetrics.boardWidth, height: boardMetrics.boardHeight }]}>
              {positionedTiles.map(({ tile, left, top }, index) => (
                <View
                  key={tile.id}
                  pointerEvents="box-none"
                  style={[
                    styles.tileSlot,
                    { left, top, zIndex: 10 + index },
                  ]}
                >
                  <Tile
                    faceId={tile.faceId}
                    tileWidth={boardMetrics.tileWidth}
                    selected={session.selectedTileId === tile.id}
                    highlighted={session.highlightedTileIds.includes(tile.id)}
                    locked={!freeTileIds.has(tile.id)}
                    covered={coveredTileIds.has(tile.id)}
                    tileId={tile.id}
                    onPress={onTilePress}
                  />
                </View>
              ))}
              <Pressable
                accessible={false}
                focusable={false}
                importantForAccessibility="no"
                style={styles.boardTouchSurface}
                onPress={({ nativeEvent }) => {
                  const webPointer = nativeEvent as typeof nativeEvent & { offsetX?: number; offsetY?: number };
                  const x = nativeEvent.locationX ?? webPointer.offsetX ?? -1;
                  const y = nativeEvent.locationY ?? webPointer.offsetY ?? -1;
                  const tile = getTileAtPoint(positionedTiles, boardMetrics.tileWidth, x, y);
                  if (tile) onTilePress(tile.id);
                }}
              />
              {removalGhosts.map((ghost) => (
                <Animated.View
                  key={ghost.key}
                  pointerEvents="none"
                  style={[
                    styles.tileSlot,
                    {
                      left: ghost.left,
                      top: ghost.top,
                      zIndex: 9000,
                      opacity: ghost.progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                      transform: [
                        { translateY: ghost.progress.interpolate({ inputRange: [0, 1], outputRange: [0, -ghost.tileWidth * 0.24] }) },
                        { scale: ghost.progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] }) },
                      ],
                    },
                  ]}
                >
                  <Tile faceId={ghost.faceId} tileWidth={ghost.tileWidth} />
                </Animated.View>
              ))}
            </View>
          </View>
        </View>

        <Text style={styles.helperLine} numberOfLines={1} adjustsFontSizeToFit>{session.message}</Text>
        <View style={[styles.actionRow, { paddingBottom: Math.max(insets.bottom + 5, 10) }]}>
          <BoardAction kind="hint" onPress={handleHint} count={session.hintsLeft} disabled={!session.hintsLeft || session.highlightedTileIds.length > 0} />
          <BoardAction kind="undo" onPress={handleUndoLastMove} disabled={!session.undoSnapshot} />
          <BoardAction kind="reshuffle" onPress={handleRequestReshuffle} count={session.reshufflesLeft} disabled={!canReshuffle} />
        </View>

        {overlay?.kind === "pause" && (
          <GameDialog
            illustration={{ kind: "pause" }} title="Пауза"
            caption={`Время ${formatElapsedTime(session.levelElapsedMs)}${currentLevelRecordMs === null ? "" : "   ·   Рекорд " + formatElapsedTime(currentLevelRecordMs)}`}
            onClose={handleDismissOverlay}
            primary={{ label: "Продолжить", icon: "play", onPress: handleDismissOverlay }}
            secondary={[
              { label: "Начать заново", shortLabel: "Заново", icon: "restart", onPress: handleRequestRestartLevel },
              { label: "Главное меню", shortLabel: "В меню", icon: "menu", onPress: handleReturnToMenu },
            ]}
          >
            <Preferences muted={musicMuted} toggleMute={toggleMusic} theme={theme} onSelectTheme={onSelectTheme} />
          </GameDialog>
        )}
        {completionOverlay && (
          <GameDialog
            illustration={{ kind: "win", face: getLevelGroupSymbolFaceId(chapter, deck), reward: completionOverlay.collectionUnlocked }}
            title={completionOverlay.kind === "all-levels-complete" ? "Последний уровень пройден" : `Уровень ${session.levelConfig.level} пройден`}
            caption={`${completionOverlay.newRecord ? "Новый рекорд" : "Время"} ${formatElapsedTime(completionOverlay.completionTimeMs)}`}
            onClose={handleReturnToMenu}
            primary={completionOverlay.kind === "level-complete"
              ? { label: `Следующий уровень · ${session.levelConfig.level + 1}`, onPress: handleContinueAfterLevelComplete }
              : { label: "Выбрать уровень", onPress: () => openLevelPicker(totalLevelCount) }}
            secondary={[{ label: "В главное меню", icon: "menu", onPress: handleReturnToMenu }]}
          >
            <ChapterGoal times={levelBestTimes} chapter={chapter} reward={completionOverlay.collectionUnlocked} />
          </GameDialog>
        )}
        {overlay?.kind === "confirm-reshuffle" && (
          <GameDialog
            illustration={{ kind: "reshuffle" }} title="Перемешать кости?"
            message={`Осталось ${session.reshufflesLeft} ${session.reshufflesLeft === 1 ? "перемешивание" : session.reshufflesLeft < 5 ? "перемешивания" : "перемешиваний"}.`}
            onClose={handleDismissOverlay}
            primary={{ label: "Перемешать", icon: "shuffle", onPress: handleReshuffle }}
            secondary={[{ label: "Отмена", onPress: handleDismissOverlay }]}
          />
        )}
        {overlay?.kind === "confirm-restart" && (
          <GameDialog
            illustration={{ kind: "restart" }} title="Начать уровень заново?"
            message="Текущая партия будет заменена новой раздачей."
            onClose={handleDismissOverlay}
            primary={{ label: "Начать заново", icon: "restart", onPress: handleRestartLevel }}
            secondary={[{ label: "Отмена", onPress: handleDismissOverlay }]}
          />
        )}
        {overlay?.kind === "deadlock" && (
          <GameDialog
            illustration={{ kind: "deadlock" }} title="Нет свободных пар"
            onClose={handleReturnToMenu}
            primary={session.undoSnapshot ? { label: "Отменить ход", onPress: handleUndoLastMove } : recovery}
            secondary={[
              ...(session.undoSnapshot ? [recovery] : []),
              { label: "Главное меню", shortLabel: "В меню", icon: "menu", onPress: handleReturnToMenu },
            ]}
          />
        )}
        {levelPickerVisible ? (
          <ChapterList currentLevel={levelPickerFocusLevel} unlockedLevel={unlockedLevel} times={levelBestTimes}
            onSelect={handleSelectLevel} onClose={onReturnToMenu} />
        ) : null}
      </SafeAreaView>
    </View>
  );
}

export function StrayCatsMahjongApp() {
  const { styles } = useStyles();
  const [deck, setDeck] = useState<DeckId | null>(null);
  const [themes, setThemes] = useState<Record<DeckId, BoardTheme> | null>(null);
  const [launchRequest, setLaunchRequest] = useState<MenuLaunchRequest | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([loadActiveDeck(), loadBoardThemes()]).then(([saved, backgrounds]) => {
      if (active) {
        setDeck(saved);
        setThemes(backgrounds);
      }
    });
    return () => { active = false; };
  }, []);

  function selectDeck(next: DeckId) {
    if (next === deck) return;
    setDeck(next);
    void saveActiveDeck(next).catch(() => {});
  }

  if (!deck || !themes) return <View style={[styles.screenFill, styles.gameScreenRoot]} />;
  const boardOptions = {
    theme: themes[deck],
    onSelectTheme: (theme: BoardTheme) => {
      setThemes({ ...themes, [deck]: theme });
      void saveBoardTheme(deck, theme).catch(() => {});
    },
  };
  return (
    <DeckContext.Provider value={deck}>
      {launchRequest ? (
        <GameScreen
          {...boardOptions}
          key={launchRequest.token}
          launchMode={launchRequest.mode}
          initialLevel={launchRequest.level}
          onReturnToMenu={() => setLaunchRequest(null)}
        />
      ) : <MenuScreen {...boardOptions} onSelectDeck={selectDeck} onLaunch={setLaunchRequest} />}
    </DeckContext.Provider>
  );
}

const useStyles = createUiStyles(scale => StyleSheet.create({
  screenFill: {
    flex: 1,
  },
  gameScreenRoot: {
    backgroundColor: DEFAULT_BOARD_COLOR,
  },
  loadingGame: {
    justifyContent: "center",
    alignItems: "center",
  },
  menuScroll: {
    flexGrow: 1, alignSelf: "center", width: "100%", maxWidth: 450 * scale,
    paddingHorizontal: 18 * scale, paddingTop: 8 * scale, paddingBottom: 18 * scale,
  },
  menuTopRow: { alignSelf: "flex-end" },
  menuBody: { flexGrow: 1, justifyContent: "center", gap: 16 * scale, paddingBottom: 14 * scale, paddingTop: 6 },
  compactMenu: { paddingHorizontal: 12, paddingTop: 4, paddingBottom: 10 },
  compactBody: { gap: 9, paddingVertical: 6 },
  menuActionStack: { gap: 12 * scale, marginTop: 3 },
  menuSecondaryRow: { flexDirection: "row", gap: 10 * scale },
  resetGameLink: { alignSelf: "center", paddingHorizontal: 15, paddingVertical: 12 * scale },
  resetGameLabel: { color: "#f6ab92", fontSize: 16 * scale, fontWeight: "600" },
  menuCredit: { textAlign: "center", color: "#d8c0b3", fontSize: 14 * scale },
  optionsIcon: {
    width: 50 * scale, height: 50 * scale, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "#a87861", borderRadius: 25 * scale,
  },
  actionButton: {
    minHeight: 61 * scale, borderRadius: 18 * scale, alignItems: "center", justifyContent: "center", paddingHorizontal: 10,
  },
  stretch: { flex: 1, minWidth: 0 },
  actionButton_primary: { backgroundColor: "#f0ca87" },
  actionButton_ghost: { borderWidth: 1, borderColor: "#986e5a", backgroundColor: "#ffffff05" },
  actionButtonPressed: { opacity: 0.78, transform: [{ scale: 0.98 }] },
  actionButtonDisabled: { opacity: 0.43 },
  actionButtonText: { color: "#332124", fontSize: 20 * scale, fontWeight: "700" },
  actionButtonTextGhost: { color: "#f8e9d7", fontSize: 18 * scale, fontWeight: "600" },
  gameHeader: {
    flexDirection: "row", alignItems: "center", gap: 4 * scale, minHeight: 68 * scale, paddingHorizontal: 10 * scale,
  },
  compactHeader: { paddingHorizontal: 7, gap: 3 },
  chapterTile: { transform: [{ rotate: "-7deg" }] },
  chapterInfo: { flex: 1, minWidth: 0 },
  levelInfo: { flex: 1.42, minWidth: 0, alignItems: "center" },
  pairInfo: { flex: 0.84, minWidth: 0, alignItems: "center" },
  headerRule: { height: 34 * scale, width: 1, backgroundColor: "#e5ae744d" },
  gameTitle: {
    fontFamily: titleFont,
    lineHeight: 24 * scale, letterSpacing: -0.4 * scale, fontWeight: "700", color: "#fcf0d7", includeFontPadding: false,
  },
  gameCaption: { lineHeight: 17 * scale, color: "#efcb92", marginTop: 1, includeFontPadding: false },
  layoutName: { textAlign: "center" },
  pauseButton: { backgroundColor: "#1d101526", borderColor: "#d5a56e99" },
  gameSubtitle: { color: "#e5cec1", fontSize: 16 * scale },
  pairs: { fontVariant: ["tabular-nums"] },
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
  boardTouchSurface: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 8000,
  },
  boardBackground: {
    ...StyleSheet.absoluteFillObject, width: "100%", height: "100%",
  },
  tileSlot: {
    position: "absolute",
    overflow: "visible",
  },
  actionRow: { flexDirection: "row", paddingHorizontal: 6 * scale, gap: 6 * scale },
  helperLine: {
    minHeight: 36 * scale, paddingVertical: 6 * scale, paddingHorizontal: 8,
    color: "#f4e3d8", fontSize: 16 * scale, lineHeight: 23 * scale, textAlign: "center",
  },
}));
