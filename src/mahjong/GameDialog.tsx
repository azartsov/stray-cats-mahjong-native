import type { ReactNode } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Path, Svg } from "react-native-svg";

import { boardThemes, type BoardTheme } from "./boardThemes";
import { useDeck } from "./DeckSelector";
import { createUiStyles } from "./uiScale";
import { DialogArt, type DialogIllustration } from "./DialogArt";

export const titleFont = Platform.select({ android: "serif", default: "Georgia" });

const icons = {
  play: "M7 4.5q0-2 2-1l12 7q2 1.5 0 3l-12 7q-2 1-2-1Z",
  menu: "M2 11l10-8 10 8M5 10v10h5v-6h4v6h5V10",
  restart: "M4 10a8.3 8.3 0 1 1 1 7M4 4v6h6",
  shuffle: "M3 6h2c6 0 8 12 14 12h2m-4-4 4 4-4 4M3 18h2q2 0 4-3m6-7q2-2 4-2h2m-4-4 4 4-4 4",
  check: "M4 12l5 5L20 6",
  sound: "M4 9h4l5-5v16l-5-5H4ZM16 9q3 3 0 6M19 6q6 6 0 12",
  mute: "M4 9h4l5-5v16l-5-5H4ZM17 10l5 5m0-5-5 5",
  close: "M6 6l12 12M6 18L18 6",
  lock: "M7 10V8a5 5 0 0 1 10 0v2M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM12 14v3",
};

export function Icon({ name, color = "#efc483", size = 20 }: {
  name: keyof typeof icons;
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={icons[name]} stroke={color} fill={name === "play" ? color : "none"}
        strokeWidth={name === "play" ? 0 : 1.9} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

type Action = {
  label: string;
  shortLabel?: string;
  onPress: () => void;
  icon?: keyof typeof icons;
};

function DialogButton({ action, primary = false, danger = false, compact = false }: {
  action: Action;
  primary?: boolean;
  danger?: boolean;
  compact?: boolean;
}) {
  const { styles, scale } = useStyles();
  const color = danger ? "#fff3de" : primary ? "#3d2421" : "#f8e9d7";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={action.label}
      onPress={action.onPress}
      style={({ pressed }) => [styles.button, primary ? styles.primary : styles.outline,
        danger && styles.danger, compact && styles.compact, pressed && styles.pressed]}
    >
      {primary && <LinearGradient style={StyleSheet.absoluteFill}
        colors={danger ? ["#c2503a", "#9d3226"] : ["#fadd9f", "#edbc72"]} />}
      {action.icon && <View><Icon name={action.icon} size={(compact ? 20 : 23) * scale} color={primary ? color : "#efc483"} /></View>}
      <Text style={[styles.buttonLabel, { color }, compact && styles.compactLabel]} numberOfLines={1}
        adjustsFontSizeToFit minimumFontScale={0.75}>
        {compact && action.shortLabel ? action.shortLabel : action.label}
      </Text>
    </Pressable>
  );
}

export function GameDialog({ illustration, title, caption, message, primary, secondary, danger, children, footer, onClose }: {
  illustration: DialogIllustration;
  title: string;
  caption?: string;
  message?: string;
  primary: Action;
  secondary?: Action[];
  danger?: boolean;
  children?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
}) {
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { styles, scale } = useStyles();
  const small = height - insets.top - insets.bottom < 680 * scale || width < 365;
  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <ScrollView style={styles.backdrop} bounces={false} showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.center, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10 }]}>
        <LinearGradient colors={["#62372e", "#40282a", "#2d2025"]} locations={[0, 0.51, 1]}
          style={[styles.panel, small && styles.smallPanel]}>
          <View pointerEvents="none" style={styles.insideLine} />
          <View style={styles.heading}>
            <DialogArt illustration={illustration} small={small} />
            <Text accessibilityRole="header" style={[styles.title, small && styles.smallTitle]}
              adjustsFontSizeToFit numberOfLines={2}>{title}</Text>
            {caption && <Text style={styles.caption}>{caption}</Text>}
          </View>
          {message && <Text style={styles.message}>{message}</Text>}
          {children}
          <View style={styles.actions}>
            <DialogButton action={primary} primary danger={danger} />
            {secondary && (
              <View style={styles.row}>
                {secondary.map(action => (
                  <DialogButton key={action.label} action={action} compact={secondary.length > 1} />
                ))}
              </View>
            )}
          </View>
          {footer}
        </LinearGradient>
      </ScrollView>
    </Modal>
  );
}

export function Preferences({ muted, toggleMute, theme, onSelectTheme }: {
  muted: boolean;
  toggleMute: () => void;
  theme: BoardTheme;
  onSelectTheme: (theme: BoardTheme) => void;
}) {
  const { styles, scale } = useStyles();
  const deck = useDeck();
  return (
    <View style={styles.options}>
      <Pressable accessibilityRole="switch" aria-checked={!muted} accessibilityLabel="Звук"
        onPress={toggleMute} style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
        <Icon name={muted ? "mute" : "sound"} size={24 * scale} />
        <Text style={styles.optionName}>Звук</Text>
        <View style={[styles.track, !muted && styles.trackOn]}>
          <View style={styles.knob} />
        </View>
      </Pressable>
      <View style={styles.rule} />
      <Text style={styles.themeHeading}>Фон поля</Text>
      <View style={styles.themes} accessibilityRole="radiogroup" accessibilityLabel="Фон поля">
        {boardThemes[deck].map(option => {
          const selected = option.id === theme.id;
          return (
            <Pressable key={option.id} accessibilityRole="radio" accessibilityLabel={option.name}
              aria-checked={selected} onPress={() => onSelectTheme(option)}
              style={({ pressed }) => [styles.swatch, selected && styles.selected, pressed && styles.pressed]}>
              <View style={[styles.preview, option.previewEdge === "bottom" && styles.previewBottom]}>
                <Image source={option.image} accessible={false} fadeDuration={0} style={styles.previewArt} />
              </View>
              {selected && <View style={styles.check}><Icon name="check" size={16 * scale} color="#40201c" /></View>}
              <Text style={[styles.themeName, selected && styles.selectedName]} numberOfLines={1} adjustsFontSizeToFit>
                {option.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = createUiStyles(scale => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(20, 10, 15, 0.72)" },
  center: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 * scale },
  panel: {
    width: "100%", maxWidth: 388 * scale, borderRadius: 28 * scale, padding: 19 * scale, paddingTop: 16 * scale,
    gap: 15 * scale, borderWidth: 1, borderColor: "#dcad72", backgroundColor: "#382329",
  },
  insideLine: { position: "absolute", inset: 5 * scale, borderColor: "#efbe7338", borderWidth: 1, borderRadius: 23 * scale },
  smallPanel: { padding: 14 * scale, paddingTop: 12 * scale, gap: 10 * scale },
  heading: { gap: 5 * scale },
  title: { color: "#fff2d6", textAlign: "center", fontSize: 29 * scale, fontFamily: titleFont, fontWeight: "700" },
  smallTitle: { fontSize: 25 * scale },
  caption: { textAlign: "center", fontSize: 17 * scale, color: "#f1c885", fontWeight: "600", fontVariant: ["tabular-nums"] },
  message: { textAlign: "center", fontSize: 17 * scale, lineHeight: 23 * scale, color: "#eedaca" },
  actions: { gap: 10 * scale },
  row: { flexDirection: "row", gap: 9 * scale },
  button: {
    flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8 * scale, minHeight: 56 * scale,
    paddingHorizontal: 10, borderWidth: 1, borderRadius: 16 * scale, overflow: "hidden", outlineColor: "#eabc79",
  },
  primary: { borderColor: "#ffe0a6", backgroundColor: "#eac281" },
  danger: { borderColor: "#e99167", backgroundColor: "#a23727" },
  outline: { flex: 1, minWidth: 0, borderColor: "#916750", backgroundColor: "#25192338" },
  compact: { paddingHorizontal: 4, minHeight: 52 * scale, gap: 5 * scale },
  buttonLabel: { fontSize: 18 * scale, fontWeight: "700", flexShrink: 1, textAlign: "center" },
  compactLabel: { fontSize: 16 * scale, fontWeight: "600" },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  options: { borderRadius: 16 * scale, backgroundColor: "#25151a6b", borderColor: "#e6b57040", borderWidth: 1 },
  option: { flexDirection: "row", alignItems: "center", paddingHorizontal: 13 * scale, minHeight: 55 * scale, gap: 8 * scale },
  optionName: { flex: 1, fontSize: 18 * scale, color: "#f9ead7", fontWeight: "600" },
  rule: { marginHorizontal: 12 * scale, height: 1, backgroundColor: "#e6b57033" },
  track: { width: 50 * scale, height: 30 * scale, borderRadius: 16 * scale, padding: 3 * scale, backgroundColor: "#705759" },
  trackOn: { backgroundColor: "#33816b", alignItems: "flex-end" },
  knob: { width: 24 * scale, height: 24 * scale, borderRadius: 12 * scale, backgroundColor: "#fff2d8" },
  themeHeading: { color: "#f9ead7", fontWeight: "600", fontSize: 17 * scale, marginLeft: 13 * scale, marginTop: 10 * scale },
  themes: { flexDirection: "row", gap: 7 * scale, padding: 10 * scale },
  swatch: {
    flex: 1, minWidth: 0, borderWidth: 2, borderRadius: 13 * scale, overflow: "hidden",
    borderColor: "#825f54", backgroundColor: "#362327", alignItems: "center",
  },
  preview: { width: "100%", height: 68 * scale, overflow: "hidden" },
  previewBottom: { justifyContent: "flex-end" },
  previewArt: { width: "100%", height: "auto", aspectRatio: 584 / 887 },
  themeName: { fontWeight: "600", fontSize: 15 * scale, color: "#f8e9d7", paddingVertical: 6 * scale },
  selected: { borderColor: "#f5ce8c", backgroundColor: "#f5ce8c" },
  selectedName: { color: "#3d2421" },
  check: {
    position: "absolute", right: 4 * scale, top: 4 * scale, alignItems: "center", justifyContent: "center",
    width: 22 * scale, height: 22 * scale, borderRadius: 11 * scale, backgroundColor: "#f5ce8c",
  },
}));
