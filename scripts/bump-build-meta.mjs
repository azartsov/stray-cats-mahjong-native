import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const appJsonPath = resolve(process.cwd(), "app.json");
const appJson = JSON.parse(readFileSync(appJsonPath, "utf8"));
const expoConfig = appJson.expo ?? {};
const version = typeof expoConfig.version === "string" ? expoConfig.version : "1.0.0";
const [majorRaw, minorRaw, patchRaw] = version.split(".");
const major = Number.parseInt(majorRaw ?? "1", 10);
const minor = Number.parseInt(minorRaw ?? "0", 10);
const patch = Number.parseInt(patchRaw ?? "0", 10);
const nextPatch = Number.isFinite(patch) ? patch + 1 : 1;

const now = new Date();
const pad = (value) => value.toString().padStart(2, "0");
const buildDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
const currentVersionCode = Number.parseInt(String(expoConfig.android?.versionCode ?? 0), 10);
const currentBuildNumber = Number.parseInt(String(expoConfig.ios?.buildNumber ?? 0), 10);

appJson.expo = {
  ...expoConfig,
  version: `${Number.isFinite(major) ? major : 1}.${Number.isFinite(minor) ? minor : 0}.${nextPatch}`,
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
console.log(`Updated app version to ${appJson.expo.version} (${buildDate})`);