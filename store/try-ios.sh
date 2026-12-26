# Installs the test build on iPhone and iPad simulators, opens it, and takes pictures.
#   bash store/try-ios.sh start   starts both simulators, to run before the build
#   bash store/try-ios.sh         waits for them, then tests the app
# Each step has a time limit, because a simulator that is slow to start can wait for ever.
# Output goes to a file: a simulator left running would keep a pipe open and hold up the job.
mkdir -p shots
exec >> shots/ios-log.txt 2>&1 < /dev/null
limit() { perl -e 'alarm shift; exec @ARGV' "$@"; }
pick() { xcrun simctl list devices available | grep "$1" | head -1 | grep -oE '[0-9A-F-]{36}'; }
if [ "$1" = start ]; then
  xcrun simctl list devices available
  for kind in iPhone iPad; do limit 60 xcrun simctl boot "$(pick $kind)"; done
  exit 0
fi
app=$(find build/Build/Products -name App.app -maxdepth 3 | head -1); bad=0
for kind in iPhone iPad; do
  id=$(pick $kind); echo "== $kind $id"; date
  limit 240 xcrun simctl bootstatus "$id"; date
  limit 90 xcrun simctl install "$id" "$app"; date
  limit 90 xcrun simctl launch "$id" com.frogstones.maths; date
  sleep 25
  limit 60 xcrun simctl io "$id" screenshot "shots/$kind.png" || bad=1
  limit 60 xcrun simctl spawn "$id" launchctl list | grep com.frogstones.maths || { echo "The app is not running on $kind"; bad=1; }
done
xcrun simctl shutdown all &
exit $bad
