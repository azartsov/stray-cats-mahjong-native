import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

type TopIconButtonProps = {
  kind: "help" | "hint" | "resetLevel" | "resetGame" | "audio" | "exit";
  onPress: () => void;
  active?: boolean;
};

function IconGraphic({ kind, active = true }: { kind: TopIconButtonProps["kind"]; active?: boolean }) {
  if (kind === "help") {
    return <Text style={styles.helpGlyph}>?</Text>;
  }

  if (kind === "audio") {
    return (
      <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
        <Path
          d="M3.4 8.2h3.1l3.7-3v9.6l-3.7-3H3.4V8.2Z"
          stroke={active ? "#5f3000" : "#FFF1EA"}
          strokeWidth={1.9}
          strokeLinejoin="round"
        />
        {active ? (
          <>
            <Path d="M13 7.6c1 .7 1.6 1.7 1.6 2.4S14 11.7 13 12.4" stroke="#5f3000" strokeWidth={1.9} strokeLinecap="round" />
            <Path d="M14.8 5.8c1.7 1.2 2.7 2.8 2.7 4.2s-1 3-2.7 4.2" stroke="#5f3000" strokeWidth={1.9} strokeLinecap="round" />
          </>
        ) : (
          <>
            <Path d="M12.7 7.1 17 12.9" stroke="#FFF1EA" strokeWidth={2.05} strokeLinecap="round" />
            <Path d="M17 7.1 12.7 12.9" stroke="#FFF1EA" strokeWidth={2.05} strokeLinecap="round" />
          </>
        )}
      </Svg>
    );
  }

  if (kind === "hint") {
    const strokeColor = active ? "#6b4100" : "#fff6de";
    const fillColor = active ? "#ffd56a" : "rgba(255,255,255,0.18)";

    return (
      <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
        <Path
          d="M10 2.6a4.7 4.7 0 0 0-4.7 4.7c0 1.4.6 2.6 1.6 3.5.7.6 1.2 1.3 1.4 2.1h3.4c.2-.8.7-1.5 1.4-2.1 1-.9 1.6-2.1 1.6-3.5A4.7 4.7 0 0 0 10 2.6Z"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        <Path d="M8.1 14.2h3.8" stroke={strokeColor} strokeWidth={1.8} strokeLinecap="round" />
        <Path d="M8.6 16.3h2.8" stroke={strokeColor} strokeWidth={1.8} strokeLinecap="round" />
        {active ? <Path d="M10 1.2v1.2M4.7 3.2l.9.9M15.3 3.2l-.9.9" stroke={strokeColor} strokeWidth={1.6} strokeLinecap="round" /> : null}
      </Svg>
    );
  }

  if (kind === "resetLevel" || kind === "resetGame") {
    const strokeColor = kind === "resetGame" ? "#FFF1F1" : "#FFF4EA";

    return (
      <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
        <Path
          d="M6.2 6.5H2.8V3.1"
          stroke={strokeColor}
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M3.2 6.5A6.8 6.8 0 1 1 4.7 14.4"
          stroke={strokeColor}
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (kind === "exit") {
    return (
      <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
        <Path
          d="M8 3.4H5.9A1.9 1.9 0 0 0 4 5.3v9.4a1.9 1.9 0 0 0 1.9 1.9H8"
          stroke="#FFF4EA"
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M10.1 6.2 14 10l-3.9 3.8"
          stroke="#FFF4EA"
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path d="M7.4 10H14" stroke="#FFF4EA" strokeWidth={1.9} strokeLinecap="round" />
      </Svg>
    );
  }

  return null;
}

export function TopIconButton({ kind, onPress, active = true }: TopIconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.button,
        kind === "audio" ? (active ? styles.audioButtonActive : styles.audioButtonMuted) : null,
        kind === "help" ? styles.helpButton : null,
        kind === "hint" ? (active ? styles.hintButtonActive : styles.hintButtonIdle) : null,
        kind === "resetLevel" ? styles.resetLevelButton : null,
        kind === "resetGame" ? styles.resetGameButton : null,
        kind === "exit" ? styles.exitButton : null,
      ]}
    >
      <View style={styles.inner}>
        <IconGraphic kind={kind} active={active} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  inner: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  helpButton: {
    backgroundColor: "#ffd166",
  },
  hintButtonActive: {
    backgroundColor: "rgba(255, 213, 106, 0.98)",
    borderWidth: 1,
    borderColor: "rgba(255, 247, 227, 0.82)",
    shadowColor: "#ffd56a",
    shadowOpacity: 0.34,
  },
  hintButtonIdle: {
    backgroundColor: "rgba(112, 92, 38, 0.7)",
    borderWidth: 1,
    borderColor: "rgba(255, 239, 189, 0.2)",
  },
  audioButtonActive: {
    backgroundColor: "rgba(255, 193, 94, 0.96)",
    borderWidth: 1,
    borderColor: "rgba(255, 247, 230, 0.78)",
  },
  audioButtonMuted: {
    backgroundColor: "rgba(122, 41, 41, 0.94)",
    borderWidth: 1,
    borderColor: "rgba(255, 219, 219, 0.34)",
  },
  resetLevelButton: {
    backgroundColor: "rgba(255,255,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  resetGameButton: {
    backgroundColor: "rgba(146, 25, 44, 0.88)",
  },
  exitButton: {
    backgroundColor: "rgba(73, 92, 122, 0.88)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  helpGlyph: {
    fontSize: 18,
    lineHeight: 18,
    fontWeight: "900",
    color: "#332218",
    marginTop: -1,
  },
});