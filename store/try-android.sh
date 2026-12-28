# Installs the test build on an Android emulator, opens it, and takes pictures.
set -e
mkdir -p shots
# A new emulator can still be setting itself up, and then it has no home screen for the Back test to return to. So finish that, and see the home screen first.
adb shell settings put global device_provisioned 1; adb shell settings put secure user_setup_complete 1
at_home() { adb shell dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity' | grep -i launcher; }
from=$SECONDS; until at_home || [ $((SECONDS - from)) -ge 60 ]; do adb shell input keyevent HOME; sleep 2; done
echo "The emulator took $((SECONDS - from)) seconds to show its home screen"
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell am start -W -n com.frogstones.maths/.MainActivity
sleep 20
adb exec-out screencap -p > shots/android-home.png
size=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); w=${size%x*}; h=${size#*x}
# SATs Prep is on the right, a bit above the middle. Back should return to the home page, and a second Back should leave the app.
adb shell input tap $((w * 3 / 4)) $((h * 45 / 100)); sleep 6
adb exec-out screencap -p > shots/android-tapped.png
adb shell input keyevent BACK; sleep 5
adb exec-out screencap -p > shots/android-back.png
adb shell input keyevent BACK
# A busy emulator can take more than 5 seconds to show its home screen after the app has asked for it, so this looks for up to 30.
in_front() { adb shell dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity' | grep com.frogstones.maths; }
from=$SECONDS; while in_front > /dev/null && [ $((SECONDS - from)) -lt 30 ]; do sleep 1; done
echo "Looked for the home screen for $((SECONDS - from)) seconds"
adb exec-out screencap -p > shots/android-left.png
if in_front; then echo 'Back did not leave the app from the home page'; adb logcat -d > shots/android-log.txt; grep -E 'Capacitor|chromium|AndroidRuntime|ANR in|ActivityTaskManager|Launcher' shots/android-log.txt | tail -60; adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp'; exit 1; fi
adb logcat -d > shots/android-log.txt
adb shell pidof com.frogstones.maths
! grep -E 'FATAL EXCEPTION|Capacitor/Console.*(E|Error).*Uncaught' shots/android-log.txt
