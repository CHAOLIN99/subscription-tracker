#!/bin/sh
# Builds a release APK on this machine (no EAS) and signs it with the keystore given as the argument.
# apksigner asks for the keystore password, so it is never stored or passed on the command line.
set -eu

[ $# -eq 1 ] || { echo "usage: sh scripts/build-apk.sh <keystore>" >&2; exit 2; }
: "${ANDROID_HOME:?set ANDROID_HOME to the Android SDK}"
keystore=$(cd "$(dirname "$1")" && pwd -P)/$(basename "$1")
[ -f "$keystore" ] || { echo "No keystore at $keystore" >&2; exit 1; }

cd "$(dirname "$0")/.."
# prebuild --clean deletes apps/mobile/android, and a lost key means no more updates for installed apps.
case $keystore in
  "$(pwd -P)"/*) echo "Keep the keystore outside the repo" >&2; exit 1 ;;
esac

cd apps/mobile
apksigner=$(find "$ANDROID_HOME/build-tools" -name apksigner | sort -V | tail -1)
out=dist/subscription-tracker.apk
rm -f "$out" # A failed build must not leave an old APK to upload.

npx expo prebuild --platform android --clean --no-install
# Phones are ARM; leaving out x86 roughly halves the download.
# R8 strips the WorkDatabase constructor that expo-background-task needs (Room 2.6.1 keep rules), so a minified app crashes on launch.
(cd android && ./gradlew :app:assembleRelease \
  -PreactNativeArchitectures=armeabi-v7a,arm64-v8a \
  -Pandroid.enableMinifyInReleaseBuilds=false)

mkdir -p dist
# The Expo template signs release builds with the public debug key; this replaces that signature.
"$apksigner" sign --v4-signing-enabled false --ks "$keystore" --out "$out" android/app/build/outputs/apk/release/app-release.apk
"$apksigner" verify --print-certs "$out"
echo "Built apps/mobile/$out"
