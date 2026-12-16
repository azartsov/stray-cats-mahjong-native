import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ImageSourcePropType } from "react-native";

import type { DeckId } from "./game";

export type BoardTheme = {
  id: string;
  name: string;
  image: ImageSourcePropType;
  previewEdge?: "top" | "bottom";
  rootColor: string;
  music: number;
};

export const boardThemes: Record<DeckId, BoardTheme[]> = {
  cats: [
    {
      id: "paws", name: "Лапки", rootColor: "#3d2422",
      image: require("../../assets/mahjong/boards/paws.jpg"),
      music: require("../../assets/audio/mahjong-cat-theme-1.m4a"),
    },
    {
      id: "yarn", name: "Клубки", rootColor: "#32202e", previewEdge: "bottom",
      image: require("../../assets/mahjong/boards/yarn.jpg"),
      music: require("../../assets/audio/mahjong-cat-theme-2.m4a"),
    },
    {
      id: "moon", name: "Луна", rootColor: "#1d2434", previewEdge: "bottom",
      image: require("../../assets/mahjong/boards/moon.jpg"),
      music: require("../../assets/audio/mahjong-cat-theme-3.m4a"),
    },
  ],
  garden: [
    {
      id: "fuji", name: "Фудзи", rootColor: "#242736",
      image: require("../../assets/mahjong/boards/fuji.jpg"),
      music: require("../../assets/audio/mahjong-japan-theme-1.m4a"),
    },
    {
      id: "sakura", name: "Сакура", rootColor: "#40252e",
      image: require("../../assets/mahjong/boards/sakura.jpg"),
      music: require("../../assets/audio/mahjong-japan-theme-2.m4a"),
    },
    {
      id: "koi", name: "Кои", rootColor: "#192d34",
      image: require("../../assets/mahjong/boards/koi.jpg"),
      music: require("../../assets/audio/mahjong-japan-theme-3.m4a"),
    },
  ],
};

const previousKey = "stray-cats-mahjong-native:board-background-theme:v1";
const key = (deck: DeckId) => `stray-cats-mahjong-native:board-background-theme:v2:${deck}`;

export async function loadBoardThemes(): Promise<Record<DeckId, BoardTheme>> {
  const entries = await AsyncStorage.multiGet([key("cats"), key("garden"), previousKey]).catch(() => []);
  const saved = new Map(entries);
  const oldTheme = saved.get(previousKey);
  const fallback = oldTheme === "pond" ? 2 : oldTheme === "sakura" ? 1 : 0;
  function selected(deck: DeckId) {
    return boardThemes[deck].find(theme => theme.id === saved.get(key(deck))) ?? boardThemes[deck][fallback];
  }
  return { cats: selected("cats"), garden: selected("garden") };
}

export function saveBoardTheme(deck: DeckId, theme: BoardTheme) {
  return AsyncStorage.setItem(key(deck), theme.id);
}
