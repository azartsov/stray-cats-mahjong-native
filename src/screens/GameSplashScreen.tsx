import { useEffect, useRef } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path, SvgXml } from "react-native-svg";

import { getCatSpriteXml } from "../assets/cat-sprites";

type GameSplashScreenProps = {
  onStart: () => void;
  audioMuted: boolean;
  onToggleAudio: () => void;
  onOpenHelp: () => void;
  onExit: () => void;
  hasSavedProgress: boolean;
};

function SplashAudioIcon({ muted }: { muted: boolean }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 20 20" fill="none">
      <Path
        d="M3.4 8.2h3.1l3.7-3v9.6l-3.7-3H3.4V8.2Z"
        fill="none"
        stroke="#fff8ef"
        strokeWidth={1.95}
        strokeLinejoin="round"
      />
      {muted ? (
        <>
          <Path d="M12.9 7.1 17 12.9" stroke="#5d1a1a" strokeWidth={2.2} strokeLinecap="round" />
          <Path d="M17 7.1 12.9 12.9" stroke="#5d1a1a" strokeWidth={2.2} strokeLinecap="round" />
        </>
      ) : (
        <>
          <Path d="M13 7.6c1 .7 1.6 1.7 1.6 2.4S14 11.7 13 12.4" stroke="#7d2f00" strokeWidth={2} strokeLinecap="round" />
          <Path d="M14.8 5.8c1.7 1.2 2.7 2.8 2.7 4.2s-1 3-2.7 4.2" stroke="#7d2f00" strokeWidth={2} strokeLinecap="round" />
        </>
      )}
    </Svg>
  );
}

function SplashHelpIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 20 20" fill="none">
      <Path
        d="M7.4 7.5a2.9 2.9 0 1 1 4.9 2.1c-.9.8-1.6 1.3-1.6 2.4"
        stroke="#fff8ef"
        strokeWidth={2.05}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M10 14.8h.1" stroke="#fff8ef" strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}

export function GameSplashScreen({ onStart, audioMuted, onToggleAudio, onOpenHelp, onExit, hasSavedProgress }: GameSplashScreenProps) {
  const floatA = useRef(new Animated.Value(0)).current;
  const floatB = useRef(new Animated.Value(0.4)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loopA = Animated.loop(
      Animated.sequence([
        Animated.timing(floatA, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(floatA, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    const loopB = Animated.loop(
      Animated.sequence([
        Animated.timing(floatB, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(floatB, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );

    loopA.start();
    loopB.start();
    pulseLoop.start();

    return () => {
      loopA.stop();
      loopB.stop();
      pulseLoop.stop();
    };
  }, [floatA, floatB, pulse]);

  const spriteATranslate = floatA.interpolate({ inputRange: [0, 1], outputRange: [8, -12] });
  const spriteBTranslate = floatB.interpolate({ inputRange: [0, 1], outputRange: [12, -8] });
  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });
  const pulseOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] });

  return (
    <Pressable style={styles.screen} onPress={onStart}>
      <Pressable
        accessibilityRole="button"
        onPress={(event) => {
          event.stopPropagation();
          onOpenHelp();
        }}
        style={styles.helpToggle}
      >
        <SplashHelpIcon />
        <Text style={styles.helpToggleLabel}>HELP</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={(event) => {
          event.stopPropagation();
          onToggleAudio();
        }}
        style={[styles.audioToggle, audioMuted ? styles.audioToggleMuted : styles.audioToggleActive]}
      >
        <SplashAudioIcon muted={audioMuted} />
        <Text style={[styles.audioToggleLabel, audioMuted ? styles.audioToggleLabelMuted : styles.audioToggleLabelActive]}>
          {audioMuted ? "OFF" : "ON"}
        </Text>
      </Pressable>
      <View style={styles.bgOrbA} />
      <View style={styles.bgOrbB} />
      <Animated.View style={[styles.catA, { transform: [{ translateY: spriteATranslate }] }]}> 
        <SvgXml xml={getCatSpriteXml("thai")} width="100%" height="100%" />
      </Animated.View>
      <Animated.View style={[styles.catB, { transform: [{ translateY: spriteBTranslate }] }]}> 
        <SvgXml xml={getCatSpriteXml("supercat")} width="100%" height="100%" />
      </Animated.View>

      <View style={styles.centerContent}>
        <Text style={styles.eyebrow}>STRAY CATS FOREVER</Text>
        <Text style={styles.title}>Stray Cats Lines</Text>
        <Text style={styles.subtitle}>Собирай породистые линии, обходи спящих собак, растапливай ледяных котов и запускай суперкота.</Text>
        <Animated.View style={[styles.tapBadge, { opacity: pulseOpacity, transform: [{ scale: pulseScale }] }]}> 
          <Text style={styles.tapText}>{hasSavedProgress ? "Продолжить игру" : "Тапни, чтобы начать"}</Text>
        </Animated.View>
        <Pressable
          accessibilityRole="button"
          onPress={(event) => {
            event.stopPropagation();
            onExit();
          }}
          style={styles.exitButton}
        >
          <Text style={styles.exitButtonText}>Выйти</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#201726",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  audioToggle: {
    position: "absolute",
    top: 46,
    right: 18,
    zIndex: 3,
    minWidth: 66,
    height: 56,
    paddingHorizontal: 14,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    gap: 2,
    shadowColor: "#000",
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  helpToggle: {
    position: "absolute",
    top: 46,
    left: 18,
    zIndex: 3,
    minWidth: 66,
    height: 56,
    paddingHorizontal: 14,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    backgroundColor: "rgba(82, 124, 190, 0.94)",
    borderWidth: 1,
    borderColor: "rgba(229, 240, 255, 0.72)",
    shadowColor: "#000",
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  audioToggleActive: {
    backgroundColor: "rgba(255, 193, 94, 0.96)",
    borderColor: "rgba(255, 247, 230, 0.78)",
  },
  audioToggleMuted: {
    backgroundColor: "rgba(122, 41, 41, 0.94)",
    borderColor: "rgba(255, 219, 219, 0.34)",
  },
  audioToggleLabel: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  audioToggleLabelActive: {
    color: "#512300",
  },
  audioToggleLabelMuted: {
    color: "#fff1ea",
  },
  helpToggleLabel: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
    color: "#f6fbff",
  },
  bgOrbA: {
    position: "absolute",
    width: 320,
    height: 320,
    borderRadius: 999,
    backgroundColor: "rgba(255, 177, 66, 0.22)",
    top: -40,
    left: -80,
  },
  bgOrbB: {
    position: "absolute",
    width: 300,
    height: 300,
    borderRadius: 999,
    backgroundColor: "rgba(106, 186, 255, 0.18)",
    bottom: -20,
    right: -70,
  },
  catA: {
    position: "absolute",
    width: 200,
    height: 200,
    left: 12,
    top: 90,
    transform: [{ rotate: "-10deg" }],
  },
  catB: {
    position: "absolute",
    width: 230,
    height: 230,
    right: 0,
    bottom: 120,
    transform: [{ rotate: "12deg" }],
  },
  centerContent: {
    paddingHorizontal: 28,
    alignItems: "center",
  },
  eyebrow: {
    fontSize: 13,
    fontWeight: "800",
    color: "#ffc97a",
    letterSpacing: 2.1,
    marginBottom: 10,
  },
  title: {
    fontSize: 58,
    lineHeight: 60,
    fontWeight: "900",
    color: "#fff1de",
    textAlign: "center",
  },
  subtitle: {
    marginTop: 14,
    maxWidth: 290,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "700",
    color: "#ebd6c7",
    textAlign: "center",
  },
  tapBadge: {
    marginTop: 28,
    paddingHorizontal: 22,
    paddingVertical: 15,
    borderRadius: 999,
    backgroundColor: "#ffb142",
  },
  tapText: {
    color: "#2b1d20",
    fontWeight: "900",
    fontSize: 15,
  },
  exitButton: {
    marginTop: 18,
    paddingHorizontal: 28,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: "rgba(80, 20, 20, 0.70)",
    borderWidth: 1,
    borderColor: "rgba(255, 160, 160, 0.28)",
  },
  exitButtonText: {
    color: "#ffcfcf",
    fontWeight: "700",
    fontSize: 14,
    letterSpacing: 0.5,
  },
});