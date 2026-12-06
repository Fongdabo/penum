#!/usr/bin/env bash
# Opens the release keys for a build job of native-apps.yml (see prepare.sh): writes android-release.p12,
# tauri-updater.key and tauri-updater.key.pub into the folder given. Needs GH_TOKEN and PENUM_KEYS_PASS.
set -euo pipefail
dir=$1
mkdir -p "$dir"
id=$(gh api "repos/$GITHUB_REPOSITORY/releases?per_page=100" \
  --jq '[.[] | select(.draft and .tag_name == "native-keys") | .assets[] | select(.name == "release-keys.tar.enc") | .id] | first // empty')
[ -n "$id" ] || { echo "::error title=Release keys not found::The draft release native-keys has no release-keys.tar.enc"; exit 1; }
gh api -H 'Accept: application/octet-stream' "repos/$GITHUB_REPOSITORY/releases/assets/$id" > "$dir/keys.enc"
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -md sha256 -pass env:PENUM_KEYS_PASS -in "$dir/keys.enc" | tar -xzf - -C "$dir"
rm -f "$dir/keys.enc"
for f in android-release.p12 tauri-updater.key tauri-updater.key.pub; do [ -s "$dir/$f" ] || { echo "::error::$f is missing from the release keys"; exit 1; }; done
echo "release keys opened"
