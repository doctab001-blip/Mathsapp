# Installs the test build on iPhone and iPad simulators, opens it, and takes pictures.
# Each step has a time limit, because a simulator that is slow to start can wait for ever.
mkdir -p shots
exec > >(tee shots/ios-log.txt) 2>&1
limit() { perl -e 'alarm shift; exec @ARGV' "$@"; }
app=$(find build/Build/Products -name App.app -maxdepth 3 | head -1)
xcrun simctl list devices available
bad=0
for kind in iPhone iPad; do
  id=$(xcrun simctl list devices available | grep "$kind" | head -1 | grep -oE '[0-9A-F-]{36}')
  echo "== $kind $id"; date
  xcrun simctl boot "$id"
  limit 300 xcrun simctl bootstatus "$id" -b; date
  limit 120 xcrun simctl install "$id" "$app"; date
  limit 120 xcrun simctl launch "$id" com.frogstones.maths; date
  sleep 30
  limit 60 xcrun simctl io "$id" screenshot "shots/$kind.png" || bad=1
  limit 60 xcrun simctl spawn "$id" launchctl list | grep com.frogstones.maths || { echo "The app is not running on $kind"; bad=1; }
  limit 60 xcrun simctl shutdown "$id"
done
exit $bad
