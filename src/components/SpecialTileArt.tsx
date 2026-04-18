import { StyleSheet, Text, View } from "react-native";
import { SvgXml } from "react-native-svg";

import { getCatSpriteXml } from "../assets/cat-sprites";
import type { CatBreedId } from "../game/types";

type BoxCatArtProps = {
  showFace?: boolean;
  hiddenBreed?: CatBreedId;
};

export function BoxCatArt({ showFace = false, hiddenBreed = "russianBlue" }: BoxCatArtProps) {
  return (
    <View style={styles.boxArt}>
      <View style={styles.boxShadow} />
      <View style={styles.boxSquare} />
      <View style={styles.boxInnerCavity} />
      <View style={styles.boxTopLine} />
      <View style={[styles.peekViewport, showFace ? styles.peekViewportWide : null]}>
        <View style={[styles.peekSpriteWrap, showFace ? styles.peekSpriteWrapWide : null]}>
          <SvgXml xml={getCatSpriteXml(hiddenBreed)} width="100%" height="100%" />
        </View>
      </View>
      <View style={styles.boxLabel}>
        <Text style={styles.boxLabelText}>BOX</Text>
      </View>
    </View>
  );
}

export function YarnBallArt() {
  return (
    <View style={styles.yarnArt}>
      <View style={styles.yarnTail} />
      <View style={styles.yarnBall}>
        <View style={[styles.yarnLoop, styles.yarnLoopWide]} />
        <View style={[styles.yarnLoop, styles.yarnLoopTall]} />
        <View style={[styles.yarnLoop, styles.yarnLoopTiltA]} />
        <View style={[styles.yarnLoop, styles.yarnLoopTiltB]} />
        <View style={styles.yarnCore} />
      </View>
    </View>
  );
}

export function SleepingDogArt() {
  return (
    <View style={styles.dogArt}>
      <View style={styles.dogShadow} />
      <View style={styles.kennelRoofBack} />
      <View style={styles.kennelRoofFront} />
      <View style={styles.kennelBody} />
      <View style={styles.kennelTrim} />
      <View style={styles.kennelOpening}>
        <View style={styles.dogBody} />
        <View style={styles.dogHead}>
          <View style={[styles.dogEar, styles.dogEarLeft]} />
          <View style={[styles.dogEar, styles.dogEarRight]} />
          <View style={styles.dogMuzzle} />
          <View style={styles.dogEyeClosedLeft} />
          <View style={styles.dogNose} />
        </View>
      </View>
      <View style={styles.sleepMarkA} />
      <View style={styles.sleepMarkB} />
    </View>
  );
}

type FrozenCatArtProps = {
  layers?: number;
};

export function FrozenCatArt({ layers = 1 }: FrozenCatArtProps) {
  return (
    <View style={styles.frozenArt}>
      <View style={styles.frozenGlow} />
      <View style={styles.frozenBlock}>
        <View style={styles.frozenCatSilhouette}>
          <View style={[styles.frozenCatEar, styles.frozenCatEarLeft]} />
          <View style={[styles.frozenCatEar, styles.frozenCatEarRight]} />
          <View style={styles.frozenCatBody} />
          <View style={styles.frozenCatTail} />
        </View>
        <View style={styles.frozenCrackA} />
        <View style={styles.frozenCrackB} />
        <View style={styles.frozenFrostA} />
        <View style={styles.frozenFrostB} />
      </View>
      {layers > 1 ? <View style={styles.frozenLayerBadge} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  boxArt: {
    width: "82%",
    height: "82%",
    alignItems: "center",
    justifyContent: "center",
  },
  boxShadow: {
    position: "absolute",
    bottom: 7,
    width: "76%",
    height: 10,
    borderRadius: 999,
    backgroundColor: "rgba(92, 45, 24, 0.18)",
  },
  boxSquare: {
    position: "absolute",
    backgroundColor: "#d59a61",
    width: "72%",
    height: "72%",
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "rgba(123, 70, 36, 0.28)",
    zIndex: 2,
  },
  boxInnerCavity: {
    position: "absolute",
    top: 12,
    width: "46%",
    height: 12,
    borderRadius: 999,
    backgroundColor: "#7a4b2f",
    zIndex: 2,
  },
  boxTopLine: {
    position: "absolute",
    top: 18,
    width: "70%",
    height: 3,
    borderRadius: 999,
    backgroundColor: "#aa6b3e",
    zIndex: 3,
  },
  peekViewport: {
    position: "absolute",
    top: -12,
    width: 44,
    height: 28,
    overflow: "hidden",
    alignItems: "center",
    zIndex: 4,
  },
  peekViewportWide: {
    height: 34,
  },
  peekSpriteWrap: {
    width: 54,
    height: 54,
    transform: [{ translateY: 0 }],
  },
  peekSpriteWrapWide: {
    transform: [{ translateY: 5 }],
  },
  boxLabel: {
    position: "absolute",
    bottom: 14,
    width: 42,
    height: 24,
    borderRadius: 6,
    backgroundColor: "rgba(248, 224, 196, 0.92)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 4,
  },
  boxLabelText: {
    fontSize: 11,
    lineHeight: 12,
    fontWeight: "900",
    color: "#8b5d37",
    letterSpacing: 0.7,
  },
  yarnArt: {
    width: "78%",
    height: "78%",
    alignItems: "center",
    justifyContent: "center",
  },
  yarnTail: {
    position: "absolute",
    left: 2,
    bottom: 17,
    width: 22,
    height: 14,
    borderTopWidth: 3,
    borderTopColor: "rgba(176, 81, 73, 0.82)",
    borderRightWidth: 3,
    borderRightColor: "rgba(176, 81, 73, 0.82)",
    borderTopRightRadius: 18,
    transform: [{ rotate: "-18deg" }],
  },
  yarnBall: {
    width: "74%",
    height: "74%",
    borderRadius: 999,
    backgroundColor: "#d87063",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#5f2324",
    shadowOpacity: 0.16,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
  },
  yarnLoop: {
    position: "absolute",
    borderRadius: 999,
    borderWidth: 2.2,
    borderColor: "rgba(255, 219, 208, 0.95)",
  },
  yarnLoopWide: {
    width: "74%",
    height: "40%",
  },
  yarnLoopTall: {
    width: "42%",
    height: "76%",
  },
  yarnLoopTiltA: {
    width: "72%",
    height: "48%",
    transform: [{ rotate: "32deg" }],
  },
  yarnLoopTiltB: {
    width: "68%",
    height: "42%",
    transform: [{ rotate: "-30deg" }],
  },
  yarnCore: {
    width: 9,
    height: 9,
    borderRadius: 999,
    backgroundColor: "rgba(255, 240, 233, 0.94)",
  },
  dogArt: {
    width: "88%",
    height: "86%",
    alignItems: "center",
    justifyContent: "center",
  },
  dogShadow: {
    position: "absolute",
    bottom: 2,
    width: "78%",
    height: 6,
    borderRadius: 999,
    backgroundColor: "rgba(58, 30, 14, 0.18)",
  },
  kennelRoofBack: {
    position: "absolute",
    top: 1,
    width: "96%",
    height: 0,
    borderLeftWidth: 25,
    borderRightWidth: 25,
    borderBottomWidth: 18,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "#704022",
    zIndex: 1,
  },
  kennelRoofFront: {
    position: "absolute",
    top: 13,
    width: "86%",
    height: 7,
    borderRadius: 4,
    backgroundColor: "#9a5d33",
    zIndex: 2,
  },
  kennelBody: {
    position: "absolute",
    top: 18,
    width: "76%",
    height: 31,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 9,
    borderBottomRightRadius: 9,
    backgroundColor: "#d49a62",
    borderWidth: 1,
    borderColor: "rgba(92, 52, 28, 0.5)",
    zIndex: 2,
  },
  kennelTrim: {
    position: "absolute",
    top: 26,
    width: "56%",
    height: 3,
    borderRadius: 999,
    backgroundColor: "rgba(109, 66, 36, 0.36)",
    zIndex: 3,
  },
  kennelOpening: {
    position: "absolute",
    top: 26,
    width: "48%",
    height: 20,
    backgroundColor: "#4a2c1a",
    borderWidth: 1,
    borderColor: "rgba(255, 225, 197, 0.18)",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    alignItems: "center",
    justifyContent: "flex-end",
    overflow: "hidden",
    zIndex: 4,
  },
  dogBody: {
    position: "absolute",
    bottom: 2,
    width: 20,
    height: 8,
    borderRadius: 999,
    backgroundColor: "#c8915c",
  },
  dogHead: {
    width: 14,
    height: 11,
    borderRadius: 999,
    backgroundColor: "#cf9a62",
    marginBottom: 4,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  dogEar: {
    position: "absolute",
    top: -2,
    width: 5,
    height: 6,
    borderRadius: 2,
    backgroundColor: "#bf8550",
  },
  dogEarLeft: {
    left: 1,
    transform: [{ rotate: "16deg" }],
  },
  dogEarRight: {
    right: 1,
    transform: [{ rotate: "-16deg" }],
  },
  dogEyeClosedLeft: {
    position: "absolute",
    left: 4,
    top: 4,
    width: 5,
    height: 2,
    borderRadius: 999,
    backgroundColor: "#5a4639",
    transform: [{ rotate: "8deg" }],
  },
  dogNose: {
    position: "absolute",
    bottom: 1,
    width: 4,
    height: 3,
    borderRadius: 999,
    backgroundColor: "#4f4137",
  },
  dogMuzzle: {
    position: "absolute",
    bottom: 0,
    width: 8,
    height: 5,
    borderRadius: 999,
    backgroundColor: "#fff2e4",
  },
  sleepMarkA: {
    position: "absolute",
    right: 3,
    top: 6,
    width: 7,
    height: 9,
    borderTopWidth: 2,
    borderTopColor: "rgba(255,255,255,0.8)",
    borderBottomWidth: 2,
    borderBottomColor: "rgba(255,255,255,0.8)",
    transform: [{ skewY: "-22deg" }],
  },
  sleepMarkB: {
    position: "absolute",
    right: 11,
    top: 13,
    width: 5,
    height: 6,
    borderTopWidth: 2,
    borderTopColor: "rgba(255,255,255,0.68)",
    borderBottomWidth: 2,
    borderBottomColor: "rgba(255,255,255,0.68)",
    transform: [{ skewY: "-22deg" }],
  },
  frozenArt: {
    width: "82%",
    height: "82%",
    alignItems: "center",
    justifyContent: "center",
  },
  frozenGlow: {
    position: "absolute",
    width: "88%",
    height: "88%",
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.26)",
  },
  frozenBlock: {
    width: "78%",
    height: "78%",
    borderRadius: 18,
    backgroundColor: "rgba(173, 225, 255, 0.52)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.72)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    transform: [{ rotate: "8deg" }],
  },
  frozenCatSilhouette: {
    width: "56%",
    height: "60%",
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.36,
  },
  frozenCatEar: {
    position: "absolute",
    top: 2,
    width: 11,
    height: 12,
    borderRadius: 3,
    backgroundColor: "rgba(72, 111, 143, 0.8)",
  },
  frozenCatEarLeft: {
    left: 4,
    transform: [{ rotate: "24deg" }],
  },
  frozenCatEarRight: {
    right: 4,
    transform: [{ rotate: "-24deg" }],
  },
  frozenCatBody: {
    width: "72%",
    height: "70%",
    borderRadius: 14,
    backgroundColor: "rgba(72, 111, 143, 0.78)",
    marginTop: 8,
  },
  frozenCatTail: {
    position: "absolute",
    right: -3,
    bottom: 4,
    width: 18,
    height: 18,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderRightColor: "rgba(72, 111, 143, 0.7)",
    borderBottomColor: "rgba(72, 111, 143, 0.7)",
    borderBottomRightRadius: 16,
    transform: [{ rotate: "16deg" }],
  },
  frozenCrackA: {
    position: "absolute",
    width: 34,
    height: 2,
    backgroundColor: "rgba(255,255,255,0.6)",
    transform: [{ rotate: "18deg" }],
  },
  frozenCrackB: {
    position: "absolute",
    width: 2,
    height: 30,
    backgroundColor: "rgba(255,255,255,0.46)",
    transform: [{ rotate: "-24deg" }],
  },
  frozenFrostA: {
    position: "absolute",
    top: 6,
    left: 6,
    width: 18,
    height: 18,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  frozenFrostB: {
    position: "absolute",
    right: 6,
    bottom: 6,
    width: 16,
    height: 16,
    borderRadius: 7,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  frozenLayerBadge: {
    position: "absolute",
    right: 6,
    top: 6,
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.8)",
  },
});