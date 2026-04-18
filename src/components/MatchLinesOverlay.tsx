import { StyleSheet, View } from "react-native";
import Svg, { Defs, Line, LinearGradient, Stop } from "react-native-svg";

import { getBreedVisual } from "../game/breeds";
import type { MatchLine } from "../game/types";

type MatchLinesOverlayProps = {
  matches: MatchLine[];
  boardSizePx: number;
  tileSize: number;
  boardPadding: number;
  gap: number;
};

function centerAt(index: number, tileSize: number, boardPadding: number, gap: number) {
  return boardPadding + index * (tileSize + gap) + tileSize / 2;
}

export function MatchLinesOverlay({ matches, boardSizePx, tileSize, boardPadding, gap }: MatchLinesOverlayProps) {
  if (matches.length === 0) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.wrap}>
      <Svg width={boardSizePx} height={boardSizePx}>
        <Defs>
          {matches.map((match) => {
            const visual = getBreedVisual(match.breed);

            return (
              <LinearGradient key={`gradient-${match.key}`} id={`line-${match.key}`} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={visual.backdrop[0]} />
                <Stop offset="1" stopColor={visual.accent} />
              </LinearGradient>
            );
          })}
        </Defs>

        {matches.map((match) =>
          match.positions.slice(1).map((position, index) => {
            const previous = match.positions[index];

            return (
              <Line
                key={`${match.key}-${index}`}
                x1={centerAt(previous.col, tileSize, boardPadding, gap)}
                y1={centerAt(previous.row, tileSize, boardPadding, gap)}
                x2={centerAt(position.col, tileSize, boardPadding, gap)}
                y2={centerAt(position.row, tileSize, boardPadding, gap)}
                stroke={`url(#line-${match.key})`}
                strokeWidth={10}
                strokeLinecap="round"
                opacity={0.95}
              />
            );
          }),
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFillObject,
  },
});