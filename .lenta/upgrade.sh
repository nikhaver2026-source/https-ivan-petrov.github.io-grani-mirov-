set -e
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
sudo setfacl -m u:"$USER":rw /dev/kvm || sudo chown "$USER" /dev/kvm
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"
df -h /
image='system-images;android-34;google_apis;x86_64'
yes | "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" "$image" emulator >/dev/null
echo no | "$ANDROID_HOME/cmdline-tools/latest/bin/avdmanager" create avd -n test44 -k "$image" --force
"$ANDROID_HOME/emulator/emulator" -list-avds
"$ANDROID_HOME/emulator/emulator" -accel-check
adb start-server
"$ANDROID_HOME/emulator/emulator" -avd test44 -no-window -no-audio -no-boot-anim -no-metrics -camera-back none -gpu swiftshader_indirect -no-snapshot -partition-size 1024 -memory 2048 -cores 2 > "$RUNNER_TEMP/device.log" 2>&1 &
dev=$!
sleep 8
if ! kill -0 $dev; then tail -40 "$RUNNER_TEMP/device.log";exit 1; fi
trap 'adb emu kill || true' EXIT
timeout 120 adb wait-for-device || { tail -40 "$RUNNER_TEMP/device.log"; exit 1; }
for i in $(seq 1 100);do if [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ];then break;fi;sleep 2;done
adb shell input keyevent 82
adb shell settings put system screen_off_timeout 600000
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
adb shell wm size 1080x2200
adb shell wm density 320
pkg=com.lapa.resonance.lenta44
adb logcat -c
(
 sudo env DEBIAN_FRONTEND=noninteractive apt-get -qq update >/dev/null 2>&1 || true
 sudo env DEBIAN_FRONTEND=noninteractive apt-get -qq install -y tesseract-ocr-rus tesseract-ocr >/dev/null 2>&1 || true
) &
ocr=$!
snap(){
 adb exec-out screencap -p > "$1.png"
}
double(){
 adb shell 'input tap 505 946; input tap 505 946'
 sleep 2
}
waitmenu(){
 sleep 16
 adb shell pidof "$pkg"
}
adb install -g previous.apk
adb shell am start -W -n "$pkg/com.lapa.resonance.MainActivity"
waitmenu
snap oldmenu
double
snap intro
double
sleep 2
snap first
adb shell input swipe 550 1440 550 540 140
sleep 2
snap oldgame
adb shell am force-stop "$pkg"
adb install -r signed.apk
adb shell dumpsys package "$pkg" |grep -F 'versionName=1.4.0 Release'
adb shell am start -W -n "$pkg/com.lapa.resonance.MainActivity"
waitmenu
snap upgraded
for k in 1 2 3;do
 adb shell input swipe 200 900 830 900 130
 sleep .65
 snap select$k
done
double
snap resumed
adb shell input swipe 370 1500 370 430 5200
sleep 1
snap door
double
snap chapter
adb shell pidof "$pkg"
if adb logcat -d |grep -E 'Uncaught (Type|Syntax|Reference)Error' |head -3|grep .;then exit 1;fi
wait $ocr
if tesseract --list-langs 2>/dev/null |grep -q rus;then
 for k in oldmenu intro first oldgame upgraded select1 select2 select3 resumed door chapter;do
  tesseract "$k.png" "$k" -l rus --psm 6 2>/dev/null
 done
 python3 - <<'PY'
from pathlib import Path
import re
for k in 'oldmenu intro first oldgame upgraded select1 select2 select3 resumed door chapter'.split():
 s=Path(k+'.txt').read_text().lower()
 print('TOUCH_UI',k,[(word,word in s) for word in ['настройк','продолж','опушк','дверь','проходн','двойной тап','жеста','преграда']])
 assert 'не удалось открыть' not in s
PY
fi
