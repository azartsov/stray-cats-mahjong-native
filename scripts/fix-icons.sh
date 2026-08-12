#!/bin/bash
set -e
cd "$(dirname "$0")/.."

SRC_A=assets/adaptive-icon.png
SRC_I=assets/icon.png
R=android/app/src/main/res

find "$R" -type f \( -name 'ic_launcher*.webp' -o -name 'ic_launcher*.png' \) -path '*/mipmap-*/*' -delete

sips -z 108 108 "$SRC_A" --out "$R/mipmap-mdpi/ic_launcher_foreground.png"    >/dev/null
sips -z 162 162 "$SRC_A" --out "$R/mipmap-hdpi/ic_launcher_foreground.png"    >/dev/null
sips -z 216 216 "$SRC_A" --out "$R/mipmap-xhdpi/ic_launcher_foreground.png"   >/dev/null
sips -z 324 324 "$SRC_A" --out "$R/mipmap-xxhdpi/ic_launcher_foreground.png"  >/dev/null
sips -z 432 432 "$SRC_A" --out "$R/mipmap-xxxhdpi/ic_launcher_foreground.png" >/dev/null

sips -z 48  48  "$SRC_I" --out "$R/mipmap-mdpi/ic_launcher.png"      >/dev/null
sips -z 48  48  "$SRC_I" --out "$R/mipmap-mdpi/ic_launcher_round.png" >/dev/null
sips -z 72  72  "$SRC_I" --out "$R/mipmap-hdpi/ic_launcher.png"      >/dev/null
sips -z 72  72  "$SRC_I" --out "$R/mipmap-hdpi/ic_launcher_round.png" >/dev/null
sips -z 96  96  "$SRC_I" --out "$R/mipmap-xhdpi/ic_launcher.png"     >/dev/null
sips -z 96  96  "$SRC_I" --out "$R/mipmap-xhdpi/ic_launcher_round.png" >/dev/null
sips -z 144 144 "$SRC_I" --out "$R/mipmap-xxhdpi/ic_launcher.png"    >/dev/null
sips -z 144 144 "$SRC_I" --out "$R/mipmap-xxhdpi/ic_launcher_round.png" >/dev/null
sips -z 192 192 "$SRC_I" --out "$R/mipmap-xxxhdpi/ic_launcher.png"   >/dev/null
sips -z 192 192 "$SRC_I" --out "$R/mipmap-xxxhdpi/ic_launcher_round.png" >/dev/null

echo "Icons updated."
