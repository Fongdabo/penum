#!/usr/bin/env bash
# Android emulator job of .github/workflows/native-apps.yml: installs PENUM for Android and photographs each program.
# Usage: android-smoke.sh <apk> <out dir>
# Pictures: android-pm-first.png (as a user sees it before the site's assetlinks.json is up: Chrome shows the address bar),
# then android-pm/mep/bim.png full screen (Chrome told to trust the app as assetlinks.json will), android-file.png (a .penbim
# handed to PENUM BIM). Also chrome.txt, install.txt, am.txt and logcat.txt for checking what happened.
set -uo pipefail
apk=$1; out=$2; mkdir -p "$out"
PKG=io.github.fongdabo.penum
shot() { adb exec-out screencap -p > "$out/$1.png"; echo "shot $1"; }
flags() { # Chrome reads its switches from this file on emulator images (debug app)
  adb shell "echo '_ --disable-fre --no-default-browser-check --no-first-run $1' > /data/local/tmp/chrome-command-line"
  adb shell am force-stop com.android.chrome
}
open() { adb shell am start -W -n "$PKG/.$1" >> "$out/am.txt" 2>&1; sleep "${2:-40}"; }

booted() {
  until [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ]; do sleep 3; done
  until adb shell pm path android > /dev/null 2>&1; do sleep 3; done
  sleep 10
}
adb wait-for-device
adb root > /dev/null 2>&1; sleep 3; adb wait-for-device
# a Thai tablet, as the people using PENUM have (Chrome then offers no translation either)
adb shell "setprop persist.sys.locale th-TH; setprop ctl.restart zygote"
sleep 30; adb wait-for-device; booted
adb shell am set-debug-app --persistent com.android.chrome
adb shell dumpsys package com.android.chrome | grep -m2 -E 'versionName|versionCode' > "$out/chrome.txt" 2>&1
adb shell pm list packages | grep -i -E 'chrome|browser|webview' >> "$out/chrome.txt"
adb install -r "$apk" > "$out/install.txt" 2>&1 || { cat "$out/install.txt"; exit 1; }
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS > /dev/null 2>&1
adb shell cmd package resolve-activity --brief -c android.intent.category.LAUNCHER -a android.intent.action.MAIN $PKG >> "$out/install.txt" 2>&1
adb shell cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER >> "$out/install.txt" 2>&1
adb logcat -c

flags ""
open PmActivity 45
shot android-pm-first
adb shell input keyevent KEYCODE_HOME; sleep 2
adb shell am force-stop com.android.chrome

flags "--disable-digital-asset-link-verification-for-url=https://fongdabo.github.io"
for a in Pm Mep Bim; do
  open "${a}Activity" 45
  shot "android-$(echo "$a" | tr '[:upper:]' '[:lower:]')"
  adb shell input keyevent KEYCODE_HOME; sleep 2
done

# a .penbim from the device's storage, handed to PENUM BIM the way a file manager does (a content:// address it may read)
adb push tools/native/test/sample.penbim /sdcard/Download/sample.penbim > /dev/null 2>&1
adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Download/sample.penbim > /dev/null 2>&1
sleep 5
adb shell am start -W -a android.intent.action.VIEW -t application/octet-stream \
  -d "content://com.android.externalstorage.documents/document/primary%3ADownload%2Fsample.penbim" \
  --grant-read-uri-permission -n "$PKG/.BimFile" >> "$out/am.txt" 2>&1
sleep 40
shot android-file
adb logcat -d -v brief 2>/dev/null | grep -i -E 'TWA|LauncherActivity|TwaLauncher|penum|chromium|cr_|AndroidRuntime|FATAL' | tail -400 > "$out/logcat.txt"
ls -la "$out"
