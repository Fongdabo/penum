#!/usr/bin/env bash
# First job of .github/workflows/native-apps.yml: decides what the run builds, and makes the release keys the first time.
#
# Outputs (to $GITHUB_OUTPUT):
#   version  the apps' version (desktop/src-tauri/tauri.conf.json), the same for Android and Windows
#   tag      the GitHub release that carries that version: apps-v<version>
#   build    true when this run builds the apps
#   publish  true when this run puts the apps out as release <tag> (main only, once per version, with the release keys)
#   keys     yes when the release keys exist (a draft release 'native-keys' holding release-keys.tar.enc)
#   windows  true when PENUM for Windows is in the repository (desktop/src-tauri)
#
# The release keys (the Android signing key and the key that signs Windows updates) are made here, once, inside GitHub,
# when the repository has the secret PENUM_KEYS_PASS: a passphrase the owner chose and keeps. They are kept only encrypted
# with it, as an asset of the draft release 'native-keys' (drafts are seen only by people who can push). Nobody else ever
# sees them, and builds open them with the same secret. Losing them, or the passphrase, means installed apps can no longer
# be updated (Android refuses an app signed with another key), so once their public halves are written into
# tools/native/keys-public.json this script refuses to make new ones.
#
# Nothing secret is printed: this repository is public, and so are its run logs.
set -euo pipefail

: "${GITHUB_OUTPUT:=/dev/stdout}"
KEYS_TAG=native-keys
KEYS_FILE=release-keys.tar.enc
out() { echo "$1=$2" >> "$GITHUB_OUTPUT"; }

version=$(node -p "require('./desktop/src-tauri/tauri.conf.json').version")
tag="apps-v$version"
out version "$version"
out tag "$tag"
windows=false; [ -f desktop/src-tauri/Cargo.toml ] && windows=true
out windows "$windows"

# --- the release keys ---
keys_asset() {
  gh api "repos/$GITHUB_REPOSITORY/releases?per_page=100" \
    --jq "[.[] | select(.draft and .tag_name == \"$KEYS_TAG\") | .assets[] | select(.name == \"$KEYS_FILE\") | .id] | first // empty"
}
keys=no
if [ -n "$(keys_asset)" ]; then
  keys=yes
elif [ -z "${PENUM_KEYS_PASS:-}" ]; then
  echo "::notice title=No release keys yet::Add the repository secret PENUM_KEYS_PASS (a passphrase of 20 characters or more that you keep) and the next run makes the keys that sign the apps. Until then the apps are built for trying out only."
elif [ "${#PENUM_KEYS_PASS}" -lt 20 ]; then
  echo "::error title=PENUM_KEYS_PASS is too short::Use a passphrase of 20 characters or more (a few words you will remember). The apps are built for trying out only until then."
elif [ -f tools/native/keys-public.json ]; then
  echo "::error title=Release keys are missing::The keys in tools/native/keys-public.json were made before, but the draft release '$KEYS_TAG' that keeps them is gone. New keys would stop installed apps from updating, so none are made. Restore the draft release (or its file $KEYS_FILE) first."
  exit 1
else
  work=$(mktemp -d)
  trap 'rm -rf "$work"' EXIT
  keytool -genkeypair -keystore "$work/android-release.p12" -storetype PKCS12 \
    -storepass:env PENUM_KEYS_PASS -keypass:env PENUM_KEYS_PASS -alias penum \
    -keyalg RSA -keysize 4096 -validity 20000 -dname "CN=PENUM, O=ORIEN, C=TH" > /dev/null
  npx --yes @tauri-apps/cli@2.13.0 signer generate --ci -p "$PENUM_KEYS_PASS" -w "$work/tauri-updater.key" > /dev/null
  tar -C "$work" -czf - android-release.p12 tauri-updater.key tauri-updater.key.pub \
    | openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -md sha256 -salt -pass env:PENUM_KEYS_PASS -out "$work/$KEYS_FILE"
  # one more look, in case another run made them meanwhile
  if [ -n "$(keys_asset)" ]; then
    echo "::notice::Another run made the release keys a moment ago; using those."
  else
    gh release create "$KEYS_TAG" "$work/$KEYS_FILE" --draft --title "PENUM app keys - do not delete" \
      --notes "The keys that sign PENUM for Android and the updates of PENUM for Windows, encrypted with the PENUM_KEYS_PASS secret. Made by the native-apps workflow. Deleting this draft or losing the passphrase means the installed apps can no longer be updated." > /dev/null
    sha=$(keytool -list -v -keystore "$work/android-release.p12" -storepass:env PENUM_KEYS_PASS -alias penum | sed -n 's/^[[:space:]]*SHA256:[[:space:]]*//p' | head -1)
    echo "::notice title=Release keys made::Android certificate SHA-256 $sha · Windows update public key $(cat "$work/tauri-updater.key.pub")"
  fi
  keys=yes
fi
out keys "$keys"

# --- what to build ---
build=true publish=false
if [ "$GITHUB_REF" = refs/heads/main ] && [ "$GITHUB_EVENT_NAME" != pull_request ]; then
  if gh release view "$tag" > /dev/null 2>&1; then
    build=false
    echo "PENUM apps $version are already out as $tag: nothing to build."
  elif [ "$keys" != yes ]; then
    build=false
    echo "::notice title=PENUM apps not released::Version $version waits for the release keys (secret PENUM_KEYS_PASS)."
  elif [ "$windows" != true ]; then
    build=false
  else
    publish=true
  fi
fi
out build "$build"
out publish "$publish"
echo "version=$version tag=$tag keys=$keys build=$build publish=$publish windows=$windows"
