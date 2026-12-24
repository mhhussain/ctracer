#!/usr/bin/env bash
# Takes the App Store screenshots on one iOS simulator. Run on a Mac from the mobile/ folder, after
# flutter build ios --simulator --debug -t store/shots/main.dart
#   store/shots/ios.sh <output folder> iphone-6.9 'iPhone 17 Pro Max'
set -euo pipefail
out=${1:?output folder}
name=${2:?folder name}
model=${3:?simulator model}
shots=(drill learn task card results practice)
runtime=$(xcrun simctl list runtimes -j | python3 -c "
import json, sys
r = [x for x in json.load(sys.stdin)['runtimes'] if x['isAvailable'] and x['platform'] == 'iOS']
print(max(r, key=lambda x: [int(n) for n in x['version'].split('.')])['identifier'])")
app=build/ios/iphonesimulator/Runner.app
bundle=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$app/Info.plist")

udid=$(xcrun simctl create "shots-$name" "$model" "$runtime")
trap 'xcrun simctl delete "$udid"' EXIT
set -x
xcrun simctl bootstatus "$udid" -b
xcrun simctl ui "$udid" appearance dark
xcrun simctl status_bar "$udid" override --time 9:41 --dataNetwork wifi --wifiMode active --wifiBars 3 \
  --cellularMode active --cellularBars 4 --batteryState discharging --batteryLevel 100
xcrun simctl install "$udid" "$app"
mkdir -p "$out/$name"
launch() { # screen, seconds to wait
  local tmp
  tmp=$(xcrun simctl get_app_container "$udid" "$bundle" data)/tmp
  mkdir -p "$tmp"
  rm -f "$tmp/ready"
  echo "$1" > "$tmp/shot"
  xcrun simctl launch --terminate-running-process "$udid" "$bundle"
  for _ in $(seq "$2"); do
    [ "$(cat "$tmp/ready" 2>/dev/null)" = "$1" ] && return 0
    sleep 1
  done
  echo "The app never got to the $1 screen" >&2
  return 1
}

# The first launch on a new simulator is slow.
launch learn 180
for s in "${shots[@]}"; do
  launch "$s" 60
  xcrun simctl io "$udid" screenshot --type=png "$out/$name/$s.png"
done
