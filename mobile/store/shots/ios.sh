#!/usr/bin/env bash
# Takes the App Store screenshots on iOS simulators. Run on a Mac from the mobile/ folder:
#   store/shots/ios.sh <output folder>
set -euo pipefail
out=${1:?output folder}
shots=(drill learn task card results practice)
runtime=$(xcrun simctl list runtimes -j | python3 -c "
import json, sys
r = [x for x in json.load(sys.stdin)['runtimes'] if x['isAvailable'] and x['platform'] == 'iOS']
print(max(r, key=lambda x: [int(n) for n in x['version'].split('.')])['identifier'])")
app=build/ios/iphonesimulator/Runner.app
bundle=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$app/Info.plist")

capture() { # folder, simulator model
  local udid
  udid=$(xcrun simctl create "shots-$1" "$2" "$runtime")
  xcrun simctl bootstatus "$udid" -b
  xcrun simctl ui "$udid" appearance dark
  xcrun simctl status_bar "$udid" override --time 9:41 --dataNetwork wifi --wifiMode active --wifiBars 3 \
    --cellularMode active --cellularBars 4 --batteryState discharging --batteryLevel 100
  xcrun simctl install "$udid" "$app"
  mkdir -p "$out/$1"
  # The first launch on a new simulator is slow, so it is thrown away.
  SIMCTL_CHILD_SHOT=learn xcrun simctl launch "$udid" "$bundle"
  sleep 45
  for s in "${shots[@]}"; do
    SIMCTL_CHILD_SHOT=$s xcrun simctl launch --terminate-running-process "$udid" "$bundle"
    sleep 15
    xcrun simctl io "$udid" screenshot --type=png "$out/$1/$s.png"
  done
  xcrun simctl delete "$udid"
}

capture iphone-6.9 'iPhone 17 Pro Max'
capture iphone-6.3 'iPhone 17 Pro'
capture ipad-13 'iPad Pro 13-inch (M5)'
