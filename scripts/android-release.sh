#!/usr/bin/env bash
# Build a signed Android App Bundle (.aab) for Google Play.
#
# Needs android/keystore.properties (see android/keystore.properties.example).
# Prompts for the keystore password; it is passed to Gradle only through the
# environment of this run and is never written to disk.
#
# Usage: scripts/android-release.sh [output-dir]   (default: ~/Documents)
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
out_dir="${1:-$HOME/Documents}"
android="$root/android"

if [[ ! -f "$android/keystore.properties" ]]; then
  echo "Missing android/keystore.properties. Copy android/keystore.properties.example and fill it in." >&2
  exit 1
fi

if [[ -z "${JAVA_HOME:-}" && -d "/Applications/Android Studio.app/Contents/jbr/Contents/Home" ]]; then
  export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
fi

version_name="$(sed -nE 's/^[[:space:]]*versionName "([^"]+)".*/\1/p' "$android/app/build.gradle")"
version_code="$(sed -nE 's/^[[:space:]]*versionCode ([0-9]+).*/\1/p' "$android/app/build.gradle")"
echo "Building Momentum $version_name (version code $version_code)."
echo "Make sure version code $version_code has never been uploaded to Google Play."

if [[ -z "${MOMENTUM_KEYSTORE_PASSWORD:-}" ]]; then
  read -r -s -p "Keystore password: " MOMENTUM_KEYSTORE_PASSWORD
  echo
fi
export MOMENTUM_KEYSTORE_PASSWORD

cd "$root"
npm run check
npx cap sync android

cd "$android"
./gradlew clean bundleRelease

aab="$android/app/build/outputs/bundle/release/app-release.aab"
"$JAVA_HOME/bin/jarsigner" -verify "$aab" >/dev/null
"$JAVA_HOME/bin/keytool" -printcert -jarfile "$aab" | grep -E 'Owner:|SHA256:'

mkdir -p "$out_dir"
dest="$out_dir/Momentum-$version_name-build$version_code.aab"
cp "$aab" "$dest"
echo "Signed bundle: $dest"
