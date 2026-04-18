import { LinearGradient } from "expo-linear-gradient";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SvgXml } from "react-native-svg";

import { getCatSpriteXml } from "../assets/cat-sprites";
import { BoxCatArt, FrozenCatArt, SleepingDogArt, YarnBallArt } from "./SpecialTileArt";
import { CAT_BREEDS } from "../game/breeds";

type HelpOverlayProps = {
  visible: boolean;
  onClose: () => void;
  appVersion: string;
  buildNumber: string;
  buildDate: string;
};

const BREED_HINTS: Record<string, string> = {
  kaoMani: "Белоснежная редкая тайская порода. Голубой и золотистый глаза помогают быстро узнать её даже на светлом фоне.",
  thai: "Кремовая порода с тёмной маской. Удобно читать тёплые линии и длинные цепочки.",
  calico: "Пёстрая плитка с контрастными пятнами. Хорошо видна в плотной раскладке.",
  tuxedo: "Чёрно-белый силуэт. Удобен для быстрых диагоналей и резких визуальных паттернов.",
  ginger: "Яркий рыжий табби. Самый заметный цвет в каскадах и на насыщенном фоне.",
  russianBlue: "Холодный серо-голубой тон. Легко отделять от тёплых пород на поле.",
};

const MECHANICS = [
  {
    key: "supercat",
    title: "Суперкот",
    body: "Подходит к любой породе и даёт дополнительные бонусные очки.",
    colors: ["#fff7bf", "#ffb703"] as const,
  },
  {
    key: "bonusMoveCat",
    title: "Кот с бонусом хода",
    body: "Иногда выпадает с меткой +1, +2 или +3. Если такой кот попадает в собранную линию, число оставшихся ходов сразу увеличивается.",
    colors: ["#fff6db", "#ffcf8c"] as const,
  },
  {
    key: "stone",
    title: "Спящая собака",
    body: "Спит на клетке и блокирует её, но если собрать линию рядом, собака просыпается и убегает, освобождая место.",
    colors: ["#d9c3ad", "#8a6f59"] as const,
  },
  {
    key: "ice",
    title: "Ледяной кот",
    body: "Кот полностью скован льдом, и пока лёд не растает, непонятно кто внутри. Тает слоями и потом освобождает клетку.",
    colors: ["#d8f4ff", "#83cbff"] as const,
  },
  {
    key: "box",
    title: "Коробка с котом",
    body: "Меняется только с соседним котом. Если ход через коробку сразу собирает линию, коробка вскрывается, исчезает и перестаёт мешать.",
    colors: ["#f6dfc3", "#db9a63"] as const,
  },
  {
    key: "yarn",
    title: "Клубок шерсти",
    body: "Блокирует линии, но переставляется с любым котом на поле даже без построения линии. Подходит для выхода из тупика и подготовки каскада.",
    colors: ["#fff0eb", "#e19b8f"] as const,
  },
];

export function HelpOverlay({ visible, onClose, appVersion, buildNumber, buildDate }: HelpOverlayProps) {
  if (!visible) {
    return null;
  }

  const buildDateOnly = buildDate.split(" ")[0] ?? buildDate;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Помощь</Text>
              <Text style={styles.version}>Версия {appVersion} • сборка {buildDateOnly}</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeText}>Закрыть</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Цель игры</Text>
              <Text style={styles.bodyText}>Набери цель по очкам за ограниченное число ходов, чтобы перейти на следующий уровень. Бонусные коты могут временно расширить запас ходов, если успеть включить их в линию.</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Линии</Text>
                <Text style={styles.bodyText}>Котов можно двигать только по вертикали и горизонтали. При этом линии собираются по горизонтали, вертикали и обеим диагоналям. На поле появляется подсветка реальных закрытых линий.</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Породы котов</Text>
              <View style={styles.cardsColumn}>
                {CAT_BREEDS.filter((breed) => breed.id !== "supercat").map((breed) => (
                  <LinearGradient key={breed.id} colors={breed.backdrop} style={styles.infoCard}>
                    <View style={styles.cardRow}>
                      <View style={styles.cardArtWrap}>
                        <SvgXml xml={getCatSpriteXml(breed.id)} width="100%" height="100%" />
                      </View>
                      <View style={styles.cardTextWrap}>
                        <Text style={styles.cardTitle}>{breed.name}</Text>
                        <Text style={styles.cardBody}>{BREED_HINTS[breed.id]}</Text>
                      </View>
                    </View>
                  </LinearGradient>
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Особые плитки</Text>
              <View style={styles.cardsColumn}>
                {MECHANICS.map((item) => (
                  <LinearGradient key={item.key} colors={item.colors} style={styles.infoCard}>
                    <View style={styles.cardRow}>
                      {item.key === "supercat" ? (
                        <View style={styles.cardArtWrap}>
                          <SvgXml xml={getCatSpriteXml("supercat")} width="100%" height="100%" />
                        </View>
                      ) : item.key === "bonusMoveCat" ? (
                        <View style={styles.cardArtWrap}>
                          <SvgXml xml={getCatSpriteXml("ginger")} width="100%" height="100%" />
                          <View style={styles.bonusMovePreviewBadge}>
                            <Text style={styles.bonusMovePreviewText}>+2</Text>
                          </View>
                        </View>
                      ) : item.key === "stone" ? (
                        <View style={[styles.tokenBlock, styles.tokenStone]}>
                          <SleepingDogArt />
                        </View>
                      ) : item.key === "ice" ? (
                        <View style={[styles.tokenBlock, styles.tokenIce]}>
                          <FrozenCatArt layers={2} />
                        </View>
                      ) : item.key === "box" ? (
                        <View style={[styles.tokenBlock, styles.tokenBox]}>
                          <BoxCatArt showFace />
                        </View>
                      ) : (
                        <View style={[styles.tokenBlock, styles.tokenYarn]}>
                          <YarnBallArt />
                        </View>
                      )}
                      <View style={styles.cardTextWrap}>
                        <Text style={styles.cardTitle}>{item.title}</Text>
                        <Text style={styles.cardBody}>{item.body}</Text>
                      </View>
                    </View>
                  </LinearGradient>
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Сложность</Text>
              <Text style={styles.bodyText}>Каждый следующий уровень требует заметно больше очков. Проигрыш оставляет тебя на текущем уровне.</Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(13, 16, 21, 0.48)",
    justifyContent: "flex-end",
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    maxHeight: "84%",
    backgroundColor: "#fff8f0",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 24,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: "900",
    color: "#1d2230",
  },
  version: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: "800",
    color: "#7a6156",
  },
  closeButton: {
    borderRadius: 999,
    backgroundColor: "#1d2230",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  closeText: {
    color: "#fff7ee",
    fontSize: 13,
    fontWeight: "800",
  },
  content: {
    paddingBottom: 12,
    gap: 12,
  },
  section: {
    borderRadius: 20,
    padding: 16,
    backgroundColor: "#fffdf9",
    borderWidth: 1,
    borderColor: "rgba(29,34,48,0.08)",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: "#493229",
    marginBottom: 8,
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 21,
    color: "#5f463d",
    fontWeight: "600",
  },
  cardsColumn: {
    gap: 10,
  },
  infoCard: {
    borderRadius: 20,
    padding: 14,
    overflow: "hidden",
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cardArtWrap: {
    width: 74,
    height: 74,
    flexShrink: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  bonusMovePreviewBadge: {
    position: "absolute",
    top: 6,
    right: 2,
    minWidth: 28,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: "rgba(255,248,234,0.98)",
    borderWidth: 1,
    borderColor: "rgba(174, 102, 23, 0.24)",
    alignItems: "center",
    justifyContent: "center",
  },
  bonusMovePreviewText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#9d4f12",
  },
  cardTextWrap: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: "#2b1f1a",
  },
  cardBody: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    color: "#4b3b32",
    fontWeight: "700",
  },
  tokenBlock: {
    width: 74,
    height: 74,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  tokenStone: {
    backgroundColor: "rgba(146, 112, 84, 0.22)",
    borderWidth: 1,
    borderColor: "rgba(125, 90, 61, 0.18)",
  },
  tokenIce: {
    backgroundColor: "rgba(238, 250, 255, 0.76)",
    borderWidth: 1,
    borderColor: "rgba(114, 188, 244, 0.5)",
  },
  tokenBox: {
    backgroundColor: "rgba(247, 229, 207, 0.7)",
    borderWidth: 1,
    borderColor: "rgba(165, 111, 58, 0.22)",
  },
  tokenYarn: {
    backgroundColor: "rgba(255, 241, 238, 0.84)",
    borderWidth: 1,
    borderColor: "rgba(191, 126, 118, 0.24)",
  },
});