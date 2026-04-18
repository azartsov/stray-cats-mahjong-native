import { useEffect, useMemo, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SvgXml } from "react-native-svg";

import { getCatSpriteXml } from "../assets/cat-sprites";
import { getMonochromeCatSpriteXml } from "../assets/cat-sprite-utils";
import { getBreedVisual } from "../game/breeds";
import type { CatBreedId } from "../game/types";

type BreedPuzzleCardProps = {
  breed: CatBreedId;
  completedPieces: number;
  animatePieceIndex?: number | null;
  label?: string;
  assembleOnMount?: boolean;
};

const PUZZLE_SIZE = 186;
const PIECE_GAP = 6;
const PIECE_WIDTH = 90;
const PIECE_HEIGHT = 44;

const PIECES = [
  { index: 0, row: 0, col: 0 },
  { index: 1, row: 0, col: 1 },
  { index: 2, row: 1, col: 0 },
  { index: 3, row: 1, col: 1 },
  { index: 4, row: 2, col: 0 },
  { index: 5, row: 2, col: 1 },
  { index: 6, row: 3, col: 0 },
  { index: 7, row: 3, col: 1 },
] as const;

const ASSEMBLED_POSITIONS = [
  { left: 3, top: 5 },
  { left: 93, top: 5 },
  { left: 3, top: 49 },
  { left: 93, top: 49 },
  { left: 3, top: 93 },
  { left: 93, top: 93 },
  { left: 3, top: 137 },
  { left: 93, top: 137 },
] as const;

const ASSEMBLE_ENTRY_OFFSETS = [
  { x: -34, y: -22 },
  { x: 34, y: -28 },
  { x: -42, y: -4 },
  { x: 42, y: 2 },
  { x: -28, y: 22 },
  { x: 28, y: 28 },
  { x: -24, y: 40 },
  { x: 24, y: 46 },
] as const;

export function BreedPuzzleCard({ breed, completedPieces, animatePieceIndex = null, label, assembleOnMount = false }: BreedPuzzleCardProps) {
  const revealValue = useRef(new Animated.Value(animatePieceIndex == null ? 1 : 0)).current;
  const scaleValue = useRef(new Animated.Value(animatePieceIndex == null ? 1 : 0.92)).current;
  const assembleValue = useRef(new Animated.Value(assembleOnMount ? 0 : 1)).current;
  const borderFade = useRef(new Animated.Value(assembleOnMount ? 1 : 0)).current;
  const breedVisual = useMemo(() => getBreedVisual(breed), [breed]);
  const monoXml = useMemo(() => getMonochromeCatSpriteXml(breed), [breed]);
  const colorXml = useMemo(() => getCatSpriteXml(breed), [breed]);

  useEffect(() => {
    if (animatePieceIndex == null) {
      revealValue.setValue(1);
      scaleValue.setValue(1);
      return;
    }

    revealValue.setValue(0);
    scaleValue.setValue(0.92);

    Animated.parallel([
      Animated.timing(revealValue, {
        toValue: 1,
        duration: 520,
        useNativeDriver: true,
      }),
      Animated.spring(scaleValue, {
        toValue: 1,
        speed: 14,
        bounciness: 10,
        useNativeDriver: true,
      }),
    ]).start();
  }, [animatePieceIndex, breed, revealValue, scaleValue]);

  useEffect(() => {
    if (!assembleOnMount) {
      assembleValue.setValue(1);
      borderFade.setValue(0);
      return;
    }

    assembleValue.setValue(0);
    borderFade.setValue(1);

    Animated.parallel([
      Animated.spring(assembleValue, {
        toValue: 1,
        speed: 10,
        bounciness: 7,
        useNativeDriver: true,
      }),
      Animated.timing(borderFade, {
        toValue: 0,
        duration: 460,
        useNativeDriver: true,
      }),
    ]).start();
  }, [assembleOnMount, assembleValue, borderFade]);

  return (
    <View style={styles.card}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.frame}>
        {PIECES.map((piece) => {
          const gridLeft = piece.col * (PIECE_WIDTH + PIECE_GAP);
          const gridTop = piece.row * (PIECE_HEIGHT + PIECE_GAP);
          const assembledLeft = ASSEMBLED_POSITIONS[piece.index].left;
          const assembledTop = ASSEMBLED_POSITIONS[piece.index].top;
          const targetLeft = assembleOnMount ? assembledLeft : gridLeft;
          const targetTop = assembleOnMount ? assembledTop : gridTop;
          const isAnimated = animatePieceIndex === piece.index;
          const isComplete = piece.index < completedPieces;
          const colorOpacity = !isComplete ? 0 : isAnimated ? revealValue : 1;
          const monoOpacity = isAnimated ? revealValue.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) : isComplete ? 0 : 1;
          const colorBackdropOpacity = !isComplete ? 0 : isAnimated ? revealValue : 1;
          const pieceScale = isAnimated ? scaleValue : 1;
          const assembleTranslateX = assembleOnMount
            ? assembleValue.interpolate({ inputRange: [0, 1], outputRange: [ASSEMBLE_ENTRY_OFFSETS[piece.index].x, 0] })
            : 0;
          const assembleTranslateY = assembleOnMount
            ? assembleValue.interpolate({ inputRange: [0, 1], outputRange: [ASSEMBLE_ENTRY_OFFSETS[piece.index].y, 0] })
            : 0;
          const pieceOpacity = assembleOnMount ? assembleValue.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) : 1;

          return (
            <Animated.View
              key={piece.index}
              style={[
                styles.piece,
                assembleOnMount ? styles.assembledPiece : null,
                {
                  left: targetLeft,
                  top: targetTop,
                  opacity: pieceOpacity,
                  transform: [{ translateX: assembleTranslateX }, { translateY: assembleTranslateY }, { scale: pieceScale }],
                },
              ]}
            >
              <Animated.View pointerEvents="none" style={[styles.colorBackdrop, { opacity: colorBackdropOpacity }]}> 
                <LinearGradient colors={breedVisual.backdrop} start={{ x: 0.12, y: 0.08 }} end={{ x: 0.88, y: 0.92 }} style={StyleSheet.absoluteFill} />
              </Animated.View>
              <Animated.View style={[styles.layer, { opacity: monoOpacity }]}> 
                <View style={[styles.spriteOffset, { left: -targetLeft, top: -targetTop }]}> 
                  <SvgXml xml={monoXml} width={PUZZLE_SIZE} height={PUZZLE_SIZE} />
                </View>
              </Animated.View>
              <Animated.View style={[styles.layer, { opacity: colorOpacity }]}> 
                <View style={[styles.spriteOffset, { left: -targetLeft, top: -targetTop }]}> 
                  <SvgXml xml={colorXml} width={PUZZLE_SIZE} height={PUZZLE_SIZE} />
                </View>
              </Animated.View>
              <Animated.View style={[styles.dashBorder, { opacity: borderFade }]} />
              {isAnimated ? <Animated.View pointerEvents="none" style={[styles.activeGlow, { opacity: revealValue }]} /> : null}
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    gap: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: "#7d4d3a",
  },
  frame: {
    width: PUZZLE_SIZE,
    height: PUZZLE_SIZE,
    borderRadius: 28,
    backgroundColor: "rgba(255, 248, 241, 0.92)",
    borderWidth: 1,
    borderColor: "rgba(145, 105, 82, 0.2)",
    overflow: "hidden",
  },
  piece: {
    position: "absolute",
    width: PIECE_WIDTH,
    height: PIECE_HEIGHT,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "rgba(240, 231, 224, 0.72)",
  },
  assembledPiece: {
    borderRadius: 0,
    backgroundColor: "transparent",
  },
  colorBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  layer: {
    ...StyleSheet.absoluteFillObject,
  },
  spriteOffset: {
    position: "absolute",
    width: PUZZLE_SIZE,
    height: PUZZLE_SIZE,
  },
  dashBorder: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "rgba(112, 92, 82, 0.34)",
    borderRadius: 16,
  },
  activeGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 16,
    backgroundColor: "rgba(255, 220, 164, 0.26)",
    borderWidth: 2,
    borderColor: "rgba(255, 191, 89, 0.64)",
  },
});