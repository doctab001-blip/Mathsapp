# Installs the test build on iPhone and iPad simulators, opens it, and takes pictures.
set -e
mkdir -p shots
app=$(find build/Build/Products -name App.app -maxdepth 3 | head -1)
for kind in iPhone iPad; do
  id=$(xcrun simctl list devices available | grep "$kind" | head -1 | grep -oE '[0-9A-F-]{36}')
  xcrun simctl boot "$id" && xcrun simctl bootstatus "$id" -b > /dev/null
  xcrun simctl install "$id" "$app"
  xcrun simctl launch "$id" com.frogstones.maths
  sleep 25
  xcrun simctl io "$id" screenshot "shots/$kind.png"
  xcrun simctl spawn "$id" launchctl list | grep com.frogstones.maths
  xcrun simctl shutdown "$id"
done
