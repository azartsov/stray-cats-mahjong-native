import { useMemo } from "react";
import { useWindowDimensions } from "react-native";

// Grow the controls on wide screens without crowding the board on short ones.
export function useUiScale() {
  const { width, height } = useWindowDimensions();
  return Math.max(1, Math.min(1.5, width / 406, height / 790));
}

export function createUiStyles<T>(build: (scale: number) => T) {
  return function useUiStyles() {
    const scale = useUiScale();
    const styles = useMemo(() => build(scale), [scale]);
    return { scale, styles };
  };
}
