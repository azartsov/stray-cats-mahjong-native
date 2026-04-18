import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

import { SleepingDogArt } from "./SpecialTileArt";

type StoneWakeOverlayProps = {
  size: number;
};

export function StoneWakeOverlay({ size }: StoneWakeOverlayProps) {
  const runValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    runValue.setValue(0);
    Animated.timing(runValue, {
      toValue: 1,
      duration: 620,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [runValue]);

  const dogTranslateX = runValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, size * 0.72],
  });
  const dogTranslateY = runValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -size * 0.14],
  });
  const dogScale = runValue.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [1, 1.04, 0.9],
  });
  const dogOpacity = runValue.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [1, 0.95, 0],
  });
  const dustOpacity = runValue.interpolate({
    inputRange: [0, 0.1, 0.58, 1],
    outputRange: [0, 0.9, 0.48, 0],
  });
  const dustScale = runValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.74, 1.18],
  });
  const dustTranslateY = runValue.interpolate({
    inputRange: [0, 1],
    outputRange: [size * 0.08, -size * 0.2],
  });

  return (
    <View pointerEvents="none" style={styles.wrap}>
      <Animated.View
        style={[
          styles.dustLayer,
          {
            opacity: dustOpacity,
            transform: [{ translateY: dustTranslateY }, { scale: dustScale }],
          },
        ]}
      >
        <View style={[styles.dustPuff, styles.dustPuffA]} />
        <View style={[styles.dustPuff, styles.dustPuffB]} />
        <View style={[styles.dustPuff, styles.dustPuffC]} />
      </Animated.View>
      <Animated.View
        style={{
          width: "100%",
          height: "100%",
          opacity: dogOpacity,
          transform: [{ translateX: dogTranslateX }, { translateY: dogTranslateY }, { scale: dogScale }],
        }}
      >
        <SleepingDogArt />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  dustLayer: {
    position: "absolute",
    left: 4,
    right: 4,
    bottom: 2,
    height: "45%",
  },
  dustPuff: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "rgba(244, 223, 193, 0.9)",
  },
  dustPuffA: {
    left: 5,
    bottom: 2,
    width: 14,
    height: 10,
  },
  dustPuffB: {
    left: 16,
    bottom: 8,
    width: 18,
    height: 12,
  },
  dustPuffC: {
    left: 30,
    bottom: 4,
    width: 12,
    height: 9,
  },
});