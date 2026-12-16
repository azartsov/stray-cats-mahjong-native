import type { ConfigContext, ExpoConfig } from "expo/config";

const DEFAULT_APP_NAME = "Stray Cats Mahjong 2";
const DEFAULT_APP_SLUG = "stray-cats-mahjong-native";
function formatBuildDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const now = new Date();
  const easBuildId = process.env.EAS_BUILD_ID?.slice(0, 8) ?? null;

  return {
    ...config,
    name: config.name ?? DEFAULT_APP_NAME,
    slug: config.slug ?? DEFAULT_APP_SLUG,
    extra: {
      ...config.extra,
      buildDate: formatBuildDate(now),
      buildLabel: easBuildId ?? String(config.android?.versionCode ?? config.ios?.buildNumber ?? config.version ?? "local"),
    },
  };
};