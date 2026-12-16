import { memo } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";

import { TILE_VIEW } from "./boardProjection";
import { getTileFace, type MahjongFaceId } from "./game";

const tileImages: Record<MahjongFaceId, number> = {
  kaoMani: require("../../assets/mahjong/tiles/kaoMani.png"),
  persian: require("../../assets/mahjong/tiles/persian.png"),
  maineCoon: require("../../assets/mahjong/tiles/maineCoon.png"),
  norwegianForest: require("../../assets/mahjong/tiles/norwegianForest.png"),
  burmese: require("../../assets/mahjong/tiles/burmese.png"),
  thai: require("../../assets/mahjong/tiles/thai.png"),
  calico: require("../../assets/mahjong/tiles/calico.png"),
  tuxedo: require("../../assets/mahjong/tiles/tuxedo.png"),
  ginger: require("../../assets/mahjong/tiles/ginger.png"),
  russianBlue: require("../../assets/mahjong/tiles/russianBlue.png"),
  yarnBall: require("../../assets/mahjong/tiles/yarnBall.png"),
  fishBone: require("../../assets/mahjong/tiles/fishBone.png"),
  milkBottle: require("../../assets/mahjong/tiles/milkBottle.png"),
  pawPrint: require("../../assets/mahjong/tiles/pawPrint.png"),
  bell: require("../../assets/mahjong/tiles/bell.png"),
  moonCat: require("../../assets/mahjong/tiles/moonCat.png"),
  yarn2: require("../../assets/mahjong/tiles/yarn2.png"),
  yarn3: require("../../assets/mahjong/tiles/yarn3.png"),
  yarn4: require("../../assets/mahjong/tiles/yarn4.png"),
  yarn5: require("../../assets/mahjong/tiles/yarn5.png"),
  yarn6: require("../../assets/mahjong/tiles/yarn6.png"),
  yarn7: require("../../assets/mahjong/tiles/yarn7.png"),
  yarn8: require("../../assets/mahjong/tiles/yarn8.png"),
  yarn9: require("../../assets/mahjong/tiles/yarn9.png"),
  fish2: require("../../assets/mahjong/tiles/fish2.png"),
  fish3: require("../../assets/mahjong/tiles/fish3.png"),
  fish4: require("../../assets/mahjong/tiles/fish4.png"),
  fish5: require("../../assets/mahjong/tiles/fish5.png"),
  fish6: require("../../assets/mahjong/tiles/fish6.png"),
  fish7: require("../../assets/mahjong/tiles/fish7.png"),
  fish8: require("../../assets/mahjong/tiles/fish8.png"),
  fish9: require("../../assets/mahjong/tiles/fish9.png"),
  luckyCat: require("../../assets/mahjong/tiles/luckyCat.png"),
  catnip: require("../../assets/mahjong/tiles/catnip.png"),
  man1: require("../../assets/mahjong/garden/man1.png"),
  man2: require("../../assets/mahjong/garden/man2.png"),
  man3: require("../../assets/mahjong/garden/man3.png"),
  man4: require("../../assets/mahjong/garden/man4.png"),
  man5: require("../../assets/mahjong/garden/man5.png"),
  man6: require("../../assets/mahjong/garden/man6.png"),
  man7: require("../../assets/mahjong/garden/man7.png"),
  man8: require("../../assets/mahjong/garden/man8.png"),
  man9: require("../../assets/mahjong/garden/man9.png"),
  pin1: require("../../assets/mahjong/garden/pin1.png"),
  pin2: require("../../assets/mahjong/garden/pin2.png"),
  pin3: require("../../assets/mahjong/garden/pin3.png"),
  pin4: require("../../assets/mahjong/garden/pin4.png"),
  pin5: require("../../assets/mahjong/garden/pin5.png"),
  pin6: require("../../assets/mahjong/garden/pin6.png"),
  pin7: require("../../assets/mahjong/garden/pin7.png"),
  pin8: require("../../assets/mahjong/garden/pin8.png"),
  pin9: require("../../assets/mahjong/garden/pin9.png"),
  sou1: require("../../assets/mahjong/garden/sou1.png"),
  sou2: require("../../assets/mahjong/garden/sou2.png"),
  sou3: require("../../assets/mahjong/garden/sou3.png"),
  sou4: require("../../assets/mahjong/garden/sou4.png"),
  sou5: require("../../assets/mahjong/garden/sou5.png"),
  sou6: require("../../assets/mahjong/garden/sou6.png"),
  sou7: require("../../assets/mahjong/garden/sou7.png"),
  sou8: require("../../assets/mahjong/garden/sou8.png"),
  sou9: require("../../assets/mahjong/garden/sou9.png"),
  east: require("../../assets/mahjong/garden/east.png"),
  south: require("../../assets/mahjong/garden/south.png"),
  west: require("../../assets/mahjong/garden/west.png"),
  north: require("../../assets/mahjong/garden/north.png"),
  red: require("../../assets/mahjong/garden/red.png"),
  green: require("../../assets/mahjong/garden/green.png"),
  white: require("../../assets/mahjong/garden/white.png"),
};
const blankTile = require("../../assets/mahjong/tiles/blank.png");
const lockedOverlay = require("../../assets/mahjong/tiles/locked.png");
const selectedOverlay = require("../../assets/mahjong/tiles/selected.png");
const hintOverlay = require("../../assets/mahjong/tiles/hint.png");

type TileProps = {
  faceId: MahjongFaceId;
  tileWidth: number;
  selected?: boolean;
  highlighted?: boolean;
  locked?: boolean;
  covered?: boolean;
} & (
  | { tileId: string; onPress: (tileId: string) => void }
  | { tileId?: never; onPress?: never }
);

export const MahjongTile = memo(function MahjongTile({
  faceId,
  tileWidth,
  selected = false,
  highlighted = false,
  locked = false,
  covered = false,
  tileId,
  onPress,
}: TileProps) {
  const interactive = !covered && onPress !== undefined;
  const overlay = selected ? selectedOverlay : highlighted ? hintOverlay : locked ? lockedOverlay : undefined;

  return (
    <View pointerEvents={interactive ? "box-none" : "none"} style={{ width: TILE_VIEW.width * tileWidth, height: TILE_VIEW.height * tileWidth }}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Image
          fadeDuration={0}
          source={covered ? blankTile : tileImages[faceId]}
          resizeMode="stretch"
          style={styles.image}
        />
        {overlay ? (
          <Image fadeDuration={0} source={overlay} resizeMode="stretch" style={styles.overlay} />
        ) : null}
      </View>
      {interactive ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${getTileFace(faceId).name}${locked ? ", заблокирована" : highlighted ? ", подсказка" : ""}`}
          accessibilityState={{ selected }}
          onPress={() => onPress(tileId)}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  image: {
    width: "100%",
    height: "100%",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
});
