import { SafeAreaProvider } from "react-native-safe-area-context";

import { StrayCatsMahjongApp } from "./src/mahjong/StrayCatsMahjongApp";

export default function App() {
  return (
    <SafeAreaProvider>
      <StrayCatsMahjongApp />
    </SafeAreaProvider>
  );
}
