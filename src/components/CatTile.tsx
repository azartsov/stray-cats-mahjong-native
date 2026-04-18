import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from "react-native";
import { SvgXml } from "react-native-svg";

import { getCatSpriteXml } from "../assets/cat-sprites";
import { BoxCatArt, FrozenCatArt, SleepingDogArt, YarnBallArt } from "./SpecialTileArt";
import { getBreedVisual } from "../game/breeds";
import { isCatTile, isSelectableTile, isYarnTile } from "../game/engine";
import type { BoardCell } from "../game/types";

type CatTileProps = {
  tile: BoardCell;
  size: number;
  selected: boolean;
  hinted?: boolean;
  dragMotion?: {
    x: number;
    y: number;
  } | null;
  matched?: boolean;
  iceMeltEffect?: {
    token: number;
    finalReveal: boolean;
  } | null;
  freshlySpawnedSupercat?: boolean;
  triggeredSupercat?: boolean;
  disabled?: boolean;
  onPressIn: (event: GestureResponderEvent) => void;
  dropDistancePx?: number;
  swapMotion?: {
    token: number;
    translateX: number;
    translateY: number;
    emphasis: "standard" | "yarn" | "box";
  } | null;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function CatTile({
  tile,
  size,
  selected,
  hinted = false,
  dragMotion = null,
  matched = false,
  dropDistancePx = 0,
  iceMeltEffect = null,
  freshlySpawnedSupercat = false,
  triggeredSupercat = false,
  disabled,
  onPressIn,
  swapMotion = null,
}: CatTileProps) {
  const isCat = isCatTile(tile);
  const isFallingTile = isCat || isYarnTile(tile);
  const canSelect = isSelectableTile(tile);
  const breed = isCat ? tile.breed : null;
  const moveBonusLabel = isCat && tile.moveBonus ? `+${tile.moveBonus}` : null;
  const visual = isCat ? getBreedVisual(tile.breed) : null;
  const spriteXml = isCat ? getCatSpriteXml(tile.breed) : null;
  const initialFloat = useRef(Math.random()).current;
  const matchDriftX = useRef(Math.round((Math.random() - 0.5) * 12)).current;
  const matchRotateDeg = useRef(`${Math.round((Math.random() - 0.5) * 12)}deg`).current;
  const floatValue = useRef(new Animated.Value(initialFloat)).current;
  const floatBaseDuration = useRef(1200 + Math.round(Math.random() * 700)).current;
  const selectionValue = useRef(new Animated.Value(selected ? 1 : 0)).current;
  const hintValue = useRef(new Animated.Value(hinted ? 1 : 0)).current;
  const matchValue = useRef(new Animated.Value(0)).current;
  const dropValue = useRef(new Animated.Value(0)).current;
  const dragTranslateX = useRef(new Animated.Value(0)).current;
  const dragTranslateY = useRef(new Animated.Value(0)).current;
  const swapTranslateX = useRef(new Animated.Value(0)).current;
  const swapTranslateY = useRef(new Animated.Value(0)).current;
  const swapScale = useRef(new Animated.Value(1)).current;
  const swapFlash = useRef(new Animated.Value(0)).current;
  const entryValue = useRef(new Animated.Value(0)).current;
  const superValue = useRef(new Animated.Value(0)).current;
  const iceSmokeValue = useRef(new Animated.Value(0)).current;
  const iceRevealValue = useRef(new Animated.Value(1)).current;
  const iceFlashValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isCat) {
      return;
    }

    let isActive = true;

    const animateFloat = (toValue: number) => {
      Animated.timing(floatValue, {
        toValue,
        duration: floatBaseDuration + Math.round(Math.random() * 260),
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished || !isActive) {
          return;
        }

        animateFloat(toValue === 1 ? 0 : 1);
      });
    };

    animateFloat(initialFloat > 0.5 ? 0 : 1);

    return () => {
      isActive = false;
      floatValue.stopAnimation();
    };
  }, [floatBaseDuration, floatValue, initialFloat, isCat]);

  useEffect(() => {
    if (!canSelect) {
      selectionValue.setValue(0);
      return;
    }
    Animated.spring(selectionValue, {
      toValue: selected ? 1 : 0,
      speed: 30,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  }, [canSelect, selected, selectionValue]);

  useEffect(() => {
    hintValue.stopAnimation();

    if (!hinted || !canSelect || selected) {
      hintValue.setValue(0);
      return;
    }

    hintValue.setValue(0.24);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hintValue, {
          toValue: 1,
          duration: 560,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(hintValue, {
          toValue: 0.24,
          duration: 560,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();

    return () => {
      loop.stop();
      hintValue.stopAnimation();
    };
  }, [canSelect, hintValue, hinted, selected]);

  useEffect(() => {
    if (!isFallingTile || dropDistancePx <= 0) {
      dropValue.setValue(0);
      return;
    }

    dropValue.stopAnimation();
    dropValue.setValue(-dropDistancePx);
    Animated.sequence([
      Animated.timing(dropValue, {
        toValue: 7,
        duration: 290,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(dropValue, {
        toValue: 0,
        speed: 18,
        bounciness: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, [dropDistancePx, dropValue, isFallingTile]);

  useEffect(() => {
    dragTranslateX.stopAnimation();
    dragTranslateY.stopAnimation();

    Animated.parallel([
      Animated.timing(dragTranslateX, {
        toValue: dragMotion?.x ?? 0,
        duration: dragMotion ? 36 : 72,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(dragTranslateY, {
        toValue: dragMotion?.y ?? 0,
        duration: dragMotion ? 36 : 72,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [dragMotion, dragTranslateX, dragTranslateY]);

  useEffect(() => {
    if (!matched) {
      matchValue.stopAnimation();
      matchValue.setValue(0);
      return;
    }

    matchValue.setValue(0);
    Animated.timing(matchValue, {
      toValue: 1,
      duration: 980,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [matchValue, matched]);

  useEffect(() => {
    if (!swapMotion) {
      swapTranslateX.setValue(0);
      swapTranslateY.setValue(0);
      swapScale.setValue(1);
      swapFlash.setValue(0);
      return;
    }

    const overshootFactor = swapMotion.emphasis === "yarn" ? 0.16 : swapMotion.emphasis === "box" ? 0.12 : 0.1;
    const peakScale = swapMotion.emphasis === "yarn" ? 1.12 : swapMotion.emphasis === "box" ? 1.1 : 1.08;
    const travelDuration = swapMotion.emphasis === "yarn" ? 210 : 180;
    const settleDuration = swapMotion.emphasis === "yarn" ? 130 : 110;

    swapTranslateX.stopAnimation();
    swapTranslateY.stopAnimation();
    swapScale.stopAnimation();
    swapFlash.stopAnimation();

    swapTranslateX.setValue(-swapMotion.translateX);
    swapTranslateY.setValue(-swapMotion.translateY);
    swapScale.setValue(0.94);
    swapFlash.setValue(0.92);

    Animated.parallel([
      Animated.sequence([
        Animated.timing(swapTranslateX, {
          toValue: swapMotion.translateX * overshootFactor,
          duration: travelDuration,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(swapTranslateX, {
          toValue: 0,
          duration: settleDuration,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.timing(swapTranslateY, {
          toValue: swapMotion.translateY * overshootFactor,
          duration: travelDuration,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(swapTranslateY, {
          toValue: 0,
          duration: settleDuration,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.timing(swapScale, {
          toValue: peakScale,
          duration: 150,
          easing: Easing.out(Easing.back(1.2)),
          useNativeDriver: true,
        }),
        Animated.spring(swapScale, {
          toValue: 1,
          speed: 16,
          bounciness: 8,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(swapFlash, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [swapFlash, swapMotion, swapScale, swapTranslateX, swapTranslateY]);

  useEffect(() => {
    if (!freshlySpawnedSupercat || breed !== "supercat") {
      entryValue.setValue(0);
      return;
    }

    entryValue.setValue(0);
    Animated.sequence([
      Animated.timing(entryValue, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(entryValue, {
        toValue: 0,
        duration: 680,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [breed, entryValue, freshlySpawnedSupercat]);

  useEffect(() => {
    if (!triggeredSupercat || breed !== "supercat") {
      superValue.setValue(0);
      return;
    }

    superValue.setValue(0);
    Animated.sequence([
      Animated.timing(superValue, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.back(1.4)),
        useNativeDriver: true,
      }),
      Animated.timing(superValue, {
        toValue: 0,
        duration: 420,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [breed, superValue, triggeredSupercat]);

  useEffect(() => {
    if (!iceMeltEffect) {
      iceSmokeValue.stopAnimation();
      iceRevealValue.stopAnimation();
      iceFlashValue.stopAnimation();
      iceSmokeValue.setValue(0);
      iceRevealValue.setValue(1);
      iceFlashValue.setValue(0);
      return;
    }

    iceSmokeValue.stopAnimation();
    iceRevealValue.stopAnimation();
    iceFlashValue.stopAnimation();
    iceSmokeValue.setValue(0);
    iceRevealValue.setValue(iceMeltEffect.finalReveal ? 0 : 1);
    iceFlashValue.setValue(0);

    Animated.parallel([
      Animated.timing(iceSmokeValue, {
        toValue: 1,
        duration: 1180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(iceFlashValue, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(iceFlashValue, {
          toValue: 0,
          duration: 760,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
      ...(iceMeltEffect.finalReveal
        ? [
            Animated.sequence([
              Animated.delay(220),
              Animated.timing(iceRevealValue, {
                toValue: 1,
                duration: 760,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
              }),
            ]),
          ]
        : []),
    ]).start();
  }, [iceFlashValue, iceMeltEffect, iceRevealValue, iceSmokeValue]);

  const translateY = floatValue.interpolate({
    inputRange: [0, 1],
    outputRange: [1, -2],
  });
  const scale = selectionValue.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.04],
  });
  const matchScale = matchValue.interpolate({
    inputRange: [0, 0.16, 0.72, 1],
    outputRange: [1, 1.05, 0.98, 0.66],
  });
  const matchTranslateY = matchValue.interpolate({
    inputRange: [0, 0.14, 1],
    outputRange: [0, -8, -56],
  });
  const matchTranslateX = matchValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, matchDriftX],
  });
  const matchRotate = matchValue.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", matchRotateDeg],
  });
  const glowOpacity = selectionValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.18, 0.92],
  });
  const hintOpacity = hintValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.88],
  });
  const hintScale = hintValue.interpolate({
    inputRange: [0, 1],
    outputRange: [1.02, 1.08],
  });
  const matchOpacity = matchValue.interpolate({
    inputRange: [0, 0.14, 0.58, 1],
    outputRange: [0, 0.94, 0.82, 0],
  });
  const shellOpacity = matchValue.interpolate({
    inputRange: [0, 0.34, 1],
    outputRange: [1, 0.94, 0],
  });
  const shellGlowOpacity = matchValue.interpolate({
    inputRange: [0, 0.12, 0.44, 1],
    outputRange: [0, 0.96, 0.68, 0],
  });
  const confettiLift = matchValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -42],
  });
  const confettiOpacity = matchValue.interpolate({
    inputRange: [0, 0.1, 0.68, 1],
    outputRange: [0, 1, 0.64, 0],
  });
  const entryOpacity = entryValue.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [0, 0.9, 0],
  });
  const entryScale = entryValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1.36],
  });
  const superOpacity = superValue.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [0, 1, 0],
  });
  const superScale = superValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.7, 1.45],
  });
  const iceSmokeOpacity = iceSmokeValue.interpolate({
    inputRange: [0, 0.08, 0.42, 0.82, 1],
    outputRange: [0, 0.98, 0.86, 0.38, 0],
  });
  const iceSmokeLift = iceSmokeValue.interpolate({
    inputRange: [0, 1],
    outputRange: [14, -42],
  });
  const iceSmokeScale = iceSmokeValue.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [0.84, 1.02, 1.16],
  });
  const iceRevealOpacity = iceRevealValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const iceRevealScale = iceRevealValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.74, 1],
  });
  const iceFlashOpacity = iceFlashValue.interpolate({
    inputRange: [0, 0.3, 1],
    outputRange: [0, 0.7, 0],
  });
  const tileRevealStyle = iceMeltEffect?.finalReveal && isCat
    ? {
        opacity: iceRevealOpacity,
        transform: [{ scale: iceRevealScale }],
      }
    : null;
  return (
    <AnimatedPressable
      onPressIn={canSelect ? onPressIn : undefined}
      disabled={!canSelect}
      pointerEvents={disabled || !canSelect ? "none" : "auto"}
      hitSlop={canSelect && !disabled ? { top: 3, bottom: 3, left: 3, right: 3 } : undefined}
      style={[
        styles.pressable,
        {
          width: size,
          height: size,
          transform: isCat
            ? [{ translateX: swapTranslateX }, { translateY: swapTranslateY }, { translateX: dragTranslateX }, { translateY: dragTranslateY }, { translateY: dropValue }, { translateY }, { translateX: matchTranslateX }, { translateY: matchTranslateY }, { rotate: matchRotate }, { scale: swapScale }, { scale }, { scale: matchScale }]
            : canSelect
              ? [{ translateX: swapTranslateX }, { translateY: swapTranslateY }, { translateX: dragTranslateX }, { translateY: dragTranslateY }, { scale: swapScale }, { scale }]
              : [{ translateX: swapTranslateX }, { translateY: swapTranslateY }, { scale: swapScale }],
          opacity: isCat ? shellOpacity : 1,
        },
      ]}
    >
      {visual ? <Animated.View style={[styles.glow, { opacity: glowOpacity, backgroundColor: visual.accent }]} /> : null}
      {canSelect ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.hintRing,
            {
              opacity: hintOpacity,
              transform: [{ scale: hintScale }],
            },
          ]}
        />
      ) : null}
      <Animated.View pointerEvents="none" style={[styles.swapFlash, { opacity: swapFlash }]} />
      {visual ? <Animated.View style={[styles.matchGlow, { opacity: shellGlowOpacity, backgroundColor: visual.accent }]} /> : null}
      <Animated.View style={[styles.matchFlash, { opacity: matchOpacity }]} />
      {breed === "supercat" ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.entryRing, { opacity: entryOpacity, transform: [{ scale: entryScale }] }]}
        />
      ) : null}
      {breed === "supercat" ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.superPulse, { opacity: superOpacity, transform: [{ scale: superScale }] }]}
        />
      ) : null}

        <Animated.View pointerEvents="none" style={[styles.tileVisual, tileRevealStyle]}>
        {isCat && visual && spriteXml ? (
          <LinearGradient colors={visual.backdrop} style={[styles.shell, selected && canSelect ? styles.selectedShell : null]}>
            {breed === "supercat" ? <View style={styles.superBadge} /> : null}
            {moveBonusLabel ? (
              <View style={styles.moveBonusBadge}>
                <Text style={styles.moveBonusText}>{moveBonusLabel}</Text>
              </View>
            ) : null}
            <View style={styles.spriteWrap}>
              <SvgXml xml={spriteXml} width="88%" height="88%" />
            </View>
            <Animated.View pointerEvents="none" style={[styles.sparkleLayer, { opacity: matchOpacity }]}> 
              <View style={[styles.sparkle, styles.sparkleA]} />
              <View style={[styles.sparkle, styles.sparkleB]} />
              <View style={[styles.sparkle, styles.sparkleC]} />
            </Animated.View>
            <Animated.View pointerEvents="none" style={[styles.confettiLayer, { opacity: confettiOpacity, transform: [{ translateY: confettiLift }] }]}> 
              <View style={[styles.confettiDot, styles.confettiA, { backgroundColor: visual.accent }]} />
              <View style={[styles.confettiDot, styles.confettiB, { backgroundColor: "#fff4bf" }]} />
              <View style={[styles.confettiDot, styles.confettiC, { backgroundColor: "#ffffff" }]} />
              <View style={[styles.confettiDot, styles.confettiD, { backgroundColor: visual.backdrop[0] }]} />
            </Animated.View>
          </LinearGradient>
        ) : tile.kind === "stone" ? (
          <LinearGradient colors={["#7b6a5a", "#43372e"]} style={[styles.shell, styles.stoneShell]}>
            <SleepingDogArt />
          </LinearGradient>
        ) : tile.kind === "ice" ? (
          <LinearGradient colors={["#eefbff", "#86ccff"]} style={[styles.shell, styles.iceShell]}>
            <FrozenCatArt layers={tile.layers} />
            <Text style={styles.iceLabel}>{tile.layers}</Text>
          </LinearGradient>
        ) : tile.kind === "box" ? (
          <LinearGradient colors={["#f3d0a6", "#c8874f"]} style={[styles.shell, styles.boxShell, selected && canSelect ? styles.selectedShell : null]}>
            <BoxCatArt hiddenBreed={tile.hiddenBreed} />
          </LinearGradient>
        ) : tile.kind === "yarn" ? (
          <LinearGradient colors={["#fff2e7", "#f3c7bc"]} style={[styles.shell, styles.yarnShell, selected && canSelect ? styles.selectedShell : null]}>
            <YarnBallArt />
          </LinearGradient>
        ) : null}
      </Animated.View>
      {iceMeltEffect ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.iceSmokeLayer,
            { opacity: iceSmokeOpacity, transform: [{ translateY: iceSmokeLift }, { scale: iceSmokeScale }] },
          ]}
        >
          <View style={[styles.iceSmokePuff, styles.iceSmokePuffD]} />
          <View style={[styles.iceSmokePuff, styles.iceSmokePuffA]} />
          <View style={[styles.iceSmokePuff, styles.iceSmokePuffB]} />
          <View style={[styles.iceSmokePuff, styles.iceSmokePuffC]} />
          <View style={[styles.iceSmokePuff, styles.iceSmokePuffE]} />
        </Animated.View>
      ) : null}
      {iceMeltEffect ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.iceFlash, { opacity: iceFlashOpacity }]}
        />
      ) : null}
      {iceMeltEffect?.finalReveal && isCat ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.iceRevealGlow,
            {
              opacity: iceRevealOpacity,
              transform: [{ scale: iceRevealScale }],
            },
          ]}
        />
      ) : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    alignItems: "center",
    justifyContent: "center",
  },
  glow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    transform: [{ scale: 1.02 }],
  },
  hintRing: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28,
    borderWidth: 3,
    borderColor: "rgba(255, 235, 150, 0.96)",
    backgroundColor: "rgba(255, 224, 109, 0.18)",
    shadowColor: "#ffe26e",
    shadowOpacity: 0.42,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  matchFlash: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.72)",
    transform: [{ scale: 1.08 }],
  },
  matchGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28,
    transform: [{ scale: 1.16 }],
  },
  swapFlash: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.34)",
    transform: [{ scale: 1.1 }],
  },
  shell: {
    width: "100%",
    height: "100%",
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.45)",
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  tileVisual: {
    width: "100%",
    height: "100%",
  },
  selectedShell: {
    borderColor: "rgba(255,255,255,0.85)",
  },
  superBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 14,
    height: 14,
    borderRadius: 999,
    backgroundColor: "#fff4b2",
    borderWidth: 2,
    borderColor: "#f1a400",
    shadowColor: "#fff4b2",
    shadowOpacity: 0.7,
    shadowRadius: 10,
  },
  entryRing: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: "rgba(255, 228, 108, 0.95)",
  },
  superPulse: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28,
    backgroundColor: "rgba(255, 215, 64, 0.35)",
  },
  iceSmokeLayer: {
    position: "absolute",
    left: 2,
    right: 2,
    top: -4,
    bottom: 4,
  },
  iceSmokePuff: {
    position: "absolute",
    backgroundColor: "rgba(240, 249, 255, 0.92)",
    borderRadius: 999,
    shadowColor: "#ffffff",
    shadowOpacity: 0.42,
    shadowRadius: 12,
  },
  iceSmokePuffA: {
    width: 20,
    height: 20,
    left: 8,
    bottom: 22,
  },
  iceSmokePuffB: {
    width: 26,
    height: 26,
    left: 24,
    bottom: 34,
  },
  iceSmokePuffC: {
    width: 18,
    height: 18,
    right: 10,
    bottom: 24,
  },
  iceSmokePuffD: {
    width: 14,
    height: 14,
    left: 18,
    bottom: 10,
  },
  iceSmokePuffE: {
    width: 15,
    height: 15,
    right: 22,
    bottom: 38,
  },
  iceFlash: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    backgroundColor: "rgba(214, 244, 255, 0.5)",
  },
  iceRevealGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.26)",
  },
  moveBonusBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    minWidth: 24,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: "rgba(255, 250, 236, 0.96)",
    borderWidth: 1,
    borderColor: "rgba(174, 102, 23, 0.28)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#b66723",
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  moveBonusText: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "900",
    color: "#9d4f12",
    letterSpacing: 0.1,
  },
  spriteWrap: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  sparkleLayer: {
    position: "absolute",
    inset: 0,
  },
  confettiLayer: {
    position: "absolute",
    inset: 0,
  },
  sparkle: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.88)",
    shadowColor: "#fff",
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  sparkleA: {
    top: 18,
    right: 16,
  },
  sparkleB: {
    top: 36,
    left: 14,
    width: 6,
    height: 6,
  },
  sparkleC: {
    bottom: 20,
    right: 26,
    width: 5,
    height: 5,
  },
  confettiDot: {
    position: "absolute",
    width: 7,
    height: 12,
    borderRadius: 999,
    shadowColor: "#fff",
    shadowOpacity: 0.34,
    shadowRadius: 6,
  },
  confettiA: {
    left: 16,
    bottom: 14,
    transform: [{ rotate: "-22deg" }],
  },
  confettiB: {
    left: 32,
    bottom: 8,
    width: 6,
    height: 10,
    transform: [{ rotate: "18deg" }],
  },
  confettiC: {
    right: 18,
    bottom: 16,
    width: 6,
    height: 11,
    transform: [{ rotate: "12deg" }],
  },
  confettiD: {
    right: 30,
    bottom: 10,
    width: 5,
    height: 9,
    transform: [{ rotate: "-14deg" }],
  },
  stoneShell: {
    borderColor: "rgba(255,255,255,0.18)",
  },
  iceShell: {
    borderColor: "rgba(255,255,255,0.75)",
  },
  iceLabel: {
    position: "absolute",
    right: 12,
    bottom: 10,
    fontSize: 22,
    fontWeight: "900",
    color: "#0c5b94",
    textShadowColor: "rgba(255,255,255,0.75)",
    textShadowRadius: 8,
  },
  boxShell: {
    borderColor: "rgba(255,255,255,0.52)",
  },
  yarnShell: {
    borderColor: "rgba(255,255,255,0.6)",
  },
});