# Works through the brain puzzle checklist in the iPhone simulator, with a pretend server. Run it on a Mac with Xcode, in a clean copy of the code:
#   npm ci && npm run www && node store/make-checklist.js && npx cap sync ios && bash store/checklist-ios.sh "iPhone 14 Pro Max"
# npx cap sync, not "npm run sync", which would put the real app back. Results: checklist/results.txt and the pictures next to it.
name=${1:-iPhone 14 Pro Max}
mkdir -p checklist
grep -q checklist.js ios/App/App/public/index.html || { echo "This is not the checklist copy. Run node store/make-checklist.js first."; exit 1; }
id=$(xcrun simctl list devices available | grep -F "$name (" | tail -1 | grep -oE '[0-9A-F-]{36}')
[ -n "$id" ] || { echo "There is no simulator called $name"; exit 1; }
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -destination "id=$id" -derivedDataPath build CODE_SIGNING_ALLOWED=NO build > checklist/build.txt 2>&1 || { tail -20 checklist/build.txt; exit 1; }
xcrun simctl bootstatus "$id" -b > /dev/null
xcrun simctl install "$id" "$(find build/Build/Products -name App.app -maxdepth 3 | head -1)"
xcrun simctl launch --console-pty --terminate-running-process "$id" com.frogstones.maths > checklist/log.txt 2>&1 &
app=$!
# Takes a picture each time the app asks for one, and stops at the end or after 6 minutes.
seen=0
for _ in $(seq 720); do
  count=$(grep -c 'CHECKLIST PHOTO' checklist/log.txt)
  if [ "$count" -gt "$seen" ]; then seen=$((seen + 1)); photo=$(grep -o 'CHECKLIST PHOTO [a-z0-9-]*' checklist/log.txt | sed -n "${seen}p" | cut -d' ' -f3); xcrun simctl io "$id" screenshot "checklist/$photo.png" > /dev/null 2>&1; fi
  grep -q 'CHECKLIST END' checklist/log.txt && break
  sleep 0.5
done
sleep 2
xcrun simctl io "$id" screenshot checklist/results.png > /dev/null 2>&1
xcrun simctl terminate "$id" com.frogstones.maths
wait "$app"
grep -oE 'CHECKLIST (START|PASSED|FAILED|END).*' checklist/log.txt | tee checklist/results.txt
grep -q 'CHECKLIST END' checklist/results.txt && ! grep -q FAILED checklist/results.txt
