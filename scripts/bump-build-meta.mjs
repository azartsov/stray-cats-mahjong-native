import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const appJsonPath = resolve(process.cwd(), "app.json");
const appJson = JSON.parse(readFileSync(appJsonPath, "utf8"));
const expoConfig = appJson.expo ?? {};
// A local build only advances the native build counters.
if (typeof expoConfig.version !== "string" || !/^[1-9]\d*\.(?:0|[1-9]\d*)$/.test(expoConfig.version)) {
  throw new Error("Expected an X.Y game version in app.json");
}

const now = new Date();
const pad = (value) => value.toString().padStart(2, "0");
const buildDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
const currentVersionCode = Number.parseInt(String(expoConfig.android?.versionCode ?? 0), 10);
const currentBuildNumber = Number.parseInt(String(expoConfig.ios?.buildNumber ?? 0), 10);

appJson.expo = {
  ...expoConfig,
  ios: {
    ...expoConfig.ios,
    buildNumber: String((Number.isFinite(currentBuildNumber) ? currentBuildNumber : 0) + 1),
  },
  android: {
    ...expoConfig.android,
    versionCode: (Number.isFinite(currentVersionCode) ? currentVersionCode : 0) + 1,
  },
  extra: {
    ...expoConfig.extra,
    buildDate,
  },
};

writeFileSync(appJsonPath, `${JSON.stringify(appJson, null, 2)}\n`);
const gradlePath = resolve(process.cwd(), "android/app/build.gradle");
if (existsSync(gradlePath)) {
  const gradle = readFileSync(gradlePath, "utf8")
    .replace(/^(\s*versionCode\s+)\d+$/m, (_, prefix) => prefix + appJson.expo.android.versionCode)
    .replace(/^(\s*versionName\s+)"[^"]+"$/m, (_, prefix) => prefix + JSON.stringify(expoConfig.version));
  writeFileSync(gradlePath, gradle);
}
console.log(`Version ${expoConfig.version}, Android build ${appJson.expo.android.versionCode}, iOS build ${appJson.expo.ios.buildNumber}`);