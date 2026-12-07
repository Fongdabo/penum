#!/usr/bin/env bash
# Last job of .github/workflows/native-apps.yml. Everything the run made was downloaded into the folder given.
# PUBLISH=true (main, a version not out yet, release keys): puts the apps out as release apps-v<version>, the one the site's
# download links and PENUM for Windows' update check read (releases/latest/download/...).
# Otherwise: puts the apps, the test pictures and the logs on the draft release native-test-<branch> (seen only by people who
# can push), for checking a branch before it is merged.
set -euo pipefail
dist=$1
mapfile -t files < <(find "$dist" -type f | sort)
pick() { find "$dist" -type f -name "$1" | head -1; }

if [ "${PUBLISH:-false}" = true ]; then
  apk=$(pick PENUM-Android.apk); aab=$(pick PENUM-Android.aab); exe=$(pick PENUM-Windows-Setup.exe); sig=$(pick PENUM-Windows-Setup.exe.sig)
  for f in "$apk" "$aab" "$exe" "$sig"; do [ -n "$f" ] || { echo "::error title=Not released::An app file is missing (Android or Windows build failed?)"; exit 1; }; done
  node -e '
    const fs = require("fs"), [ver, tag, sig] = process.argv.slice(1);
    const url = `https://github.com/${process.env.GITHUB_REPOSITORY}/releases/download/${tag}/PENUM-Windows-Setup.exe`;
    const p = { signature: fs.readFileSync(sig, "utf8").trim(), url };
    fs.writeFileSync("latest.json", JSON.stringify({ version: ver, notes: "PENUM " + ver, pub_date: new Date().toISOString(),
      platforms: { "windows-x86_64": p, "windows-x86_64-nsis": p } }, null, 2));' "$VERSION" "$TAG" "$sig"
  cat > notes.md <<NOTES
PENUM PM, PENUM MEP และ PENUM BIM แบบติดตั้งในเครื่อง รุ่น $VERSION

- **Windows**: ดาวน์โหลด \`PENUM-Windows-Setup.exe\` แล้วดับเบิลคลิกเพื่อติดตั้ง ได้ไอคอน PENUM PM, PENUM MEP, PENUM BIM ในเมนู Start เปิดไฟล์ .penpm .penmep .penbim ได้ด้วยดับเบิลคลิก และอัปเดตตัวเองเมื่อมีรุ่นใหม่
- **Android (แท็บเล็ต/มือถือ)**: ดาวน์โหลด \`PENUM-Android.apk\` บนเครื่อง แล้วกดเปิดไฟล์เพื่อติดตั้ง (ครั้งแรกให้อนุญาต "ติดตั้งแอปที่ไม่รู้จัก" ให้ Chrome) ได้ไอคอน 3 โปรแกรม งานเดิมใน Chrome อยู่ครบ

ตัวโปรแกรม PM/MEP/BIM เป็นรุ่นล่าสุดจากเว็บเสมอ แอปนี้ต้องอัปเดตเฉพาะเมื่อตัวแอปเปลี่ยน
NOTES
  gh release create "$TAG" "$apk" "$aab" "$exe" "$sig" latest.json --title "PENUM $VERSION" --notes-file notes.md --latest
  echo "::notice title=PENUM $VERSION released::https://github.com/$GITHUB_REPOSITORY/releases/tag/$TAG"
  exit 0
fi

name=$(printf '%s' "${HEAD_REF:-$GITHUB_REF_NAME}" | tr -c 'A-Za-z0-9._-' '-')
t="native-test-$name"
have=$(gh api "repos/$GITHUB_REPOSITORY/releases?per_page=100" --jq "[.[] | select(.draft and .tag_name == \"$t\")] | length")
if [ "$have" = 0 ]; then
  gh release create "$t" --draft --target "$GITHUB_SHA" --title "PENUM apps test build ($name)" \
    --notes "Apps, test pictures and logs from the native-apps workflow on branch $name. Not a release: for checking before merge." > /dev/null
fi
[ "${#files[@]}" -gt 0 ] && gh release upload "$t" "${files[@]}" --clobber
echo "::notice title=Test build uploaded::draft release $t: $(printf '%s ' "${files[@]##*/}")"
