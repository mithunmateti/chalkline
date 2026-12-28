#!/usr/bin/env bash
# Installs the app on a running emulator, opens it, and checks that the first screen draws.
set -euo pipefail
adb install -r "$1"
adb logcat -c
adb shell am start -W -n app.chalkline.mobile/.MainActivity
found=
for _ in $(seq 1 20); do
  sleep 4
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true
  if adb shell cat /sdcard/ui.xml 2>/dev/null | grep -q "Get started"; then found=yes; break; fi
done
adb exec-out screencap -p > android-screen.png
if adb logcat -d | grep -A15 "FATAL EXCEPTION" | grep "app.chalkline.mobile"; then echo "The app crashed"; exit 1; fi
[ -n "$found" ] || { echo "First screen not found"; exit 1; }
echo "android app: pass"
