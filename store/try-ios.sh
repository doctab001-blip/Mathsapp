# Installs the test build on one simulator, opens it, and takes a picture.
#   bash store/try-ios.sh iPhone     (or iPad)
# The first start of a simulator can take many minutes on GitHub's Macs, so it gets a long time limit.
# Output goes to a file: a simulator left running would keep a pipe open and hold up the job.
kind=$1
mkdir -p shots
exec >> "shots/ios-$kind-log.txt" 2>&1 < /dev/null
limit() { perl -e 'alarm shift; exec @ARGV' "$@"; }
step() { echo "-- $(date +%T) $*"; }
# Newest iOS last in the list, so take the last plain model.
id=$(xcrun simctl list devices available | grep -E "$([ "$kind" = iPhone ] && echo 'iPhone [0-9]+ \(' || echo 'iPad \(')" | tail -1 | grep -oE '[0-9A-F-]{36}')
app=$(find build/Build/Products -name App.app -maxdepth 3 | head -1)
step "start $kind $id"; limit 1200 xcrun simctl bootstatus "$id" -b
step install; limit 240 xcrun simctl install "$id" "$app"
step open; limit 240 xcrun simctl launch "$id" com.frogstones.maths
sleep 30
bad=0
step picture; limit 120 xcrun simctl io "$id" screenshot "shots/$kind.png" || bad=1
step 'still running?'; limit 60 xcrun simctl spawn "$id" launchctl list | grep com.frogstones.maths || { echo "The app is not running on $kind"; bad=1; }
step done
exit $bad
