#!/usr/bin/env bash
# Takes the Google Play screenshots on a running Android emulator. Run from the mobile/ folder:
#   store/shots/android.sh <output folder>
set -euo pipefail
out=${1:?output folder}
shots=(drill learn task card results practice)
apk=build/app/outputs/flutter-apk/app-release.apk
package=$(sed -n 's/.*applicationId = "\(.*\)"/\1/p' android/app/build.gradle.kts)
activity=$(sed -n 's/.*namespace = "\(.*\)"/\1/p' android/app/build.gradle.kts).MainActivity

adb install -r "$apk"
adb shell settings put global sysui_demo_allowed 1
demo() { adb shell am broadcast -a com.android.systemui.demo -e command "$@" >/dev/null; }

wait_for() { # screen
  for _ in $(seq 60); do
    if adb logcat -d -s flutter | grep -q "store shot ready: $1"; then return 0; fi
    sleep 1
  done
  echo "The app never got to the $1 screen" >&2
  adb logcat -d | grep -i 'flutter\|store shot' | tail -40 >&2
  return 1
}

capture() { # folder, size, density
  adb shell wm size "$2"
  adb shell wm density "$3"
  sleep 8
  mkdir -p "$out/$1"
  for s in "${shots[@]}"; do
    adb shell am force-stop "$package"
    adb logcat -c
    adb shell "echo $s > /data/local/tmp/ctracer-shot && chmod 644 /data/local/tmp/ctracer-shot"
    adb shell am start -W -n "$package/$activity"
    wait_for "$s"
    demo enter
    demo clock -e hhmm 0941
    demo battery -e level 100 -e plugged false
    demo network -e wifi show -e level 4 -e fully true
    demo network -e mobile hide
    demo notifications -e visible false
    sleep 1
    adb exec-out screencap -p > "$out/$1/$s.png"
  done
}

# Google Play wants 9:16. The density decides whether Android treats the screen as a phone or a tablet.
capture android-phone 1080x1920 420
capture android-7in 1080x1920 280
capture android-10in 1440x2560 280
adb shell wm size reset
adb shell wm density reset
