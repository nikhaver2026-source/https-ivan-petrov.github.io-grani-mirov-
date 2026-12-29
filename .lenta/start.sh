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
"$ANDROID_HOME/emulator/emulator" -avd test44 -no-window -no-audio -no-boot-anim -no-metrics -camera-back none -gpu swiftshader_indirect -no-snapshot -partition-size 1024 -memory 3072 -cores 2 > "$RUNNER_TEMP/device.log" 2>&1 &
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
sleep 18
adb install previous.apk
adb shell am start -W -n "$pkg/com.lapa.resonance.MainActivity"
sleep 24
if ! adb shell pidof "$pkg"; then
 adb logcat -b crash -d |tail -15
 adb shell am start -W -n "$pkg/com.lapa.resonance.MainActivity"
 sleep 26
 adb shell pidof "$pkg"
fi
snap() {
 adb exec-out screencap -p > "$1.png"
}
doubletap() { adb shell 'input tap 520 1200; input tap 520 1200'; }
swipes() {
 adb shell "for i in \$(seq 1 $1); do input swipe $2 $3 $4 $5 110; sleep 0.08; done"
}
snap oldmenu
doubletap
sleep 4
doubletap
sleep 5
snap oldgame
adb shell am force-stop "$pkg"
adb install -r signed.apk
adb shell dumpsys package "$pkg" | grep -F 'versionName=1.5.0 Release'
adb shell am start -W -n "$pkg/com.lapa.resonance.MainActivity"
sleep 30
adb shell pidof "$pkg" || { adb logcat -b crash -d |tail -10;exit 1; }
snap upgraded
swipes 3 220 1250 890 1250
sleep 1
snap selection
doubletap
sleep 3
snap resumed
adb shell input swipe 890 1250 220 1250 130
sleep 1
swipes 12 890 1250 220 1250
sleep 2
snap platform
swipes 12 890 1250 220 1250
sleep 1
swipes 10 540 1450 540 650
sleep 1
snap door
doubletap
sleep 3
snap chapter
adb shell pidof "$pkg"
if adb logcat -d | grep -E 'Uncaught (Type|Syntax|Reference)Error' |head -3|grep .;then exit 1;fi
echo 'Upgrade and launch OK'
if ! tesseract --list-langs 2>/dev/null |grep -q rus; then
 sudo apt-get -qq install -y tesseract-ocr-rus tesseract-ocr >/dev/null 2>&1 || sudo apt-get -qq update >/dev/null 2>&1 || true
 sudo apt-get -qq install -y tesseract-ocr-rus tesseract-ocr >/dev/null 2>&1 || true
fi
if tesseract --list-langs 2>/dev/null |grep -q rus; then
 for k in oldmenu oldgame upgraded selection resumed platform door chapter;do tesseract "$k.png" "$k" -l rus --psm 6 2>/dev/null || true;done
 python3 - <<'PY'
from pathlib import Path
for k in ['oldmenu','oldgame','upgraded','selection','resumed','platform','door','chapter']:
 s=Path(k+'.txt').read_text().lower()
 print('UI_CHECK',k,repr(s[:190]), 'menu', 'настройк' in s, 'continue', 'продолж' in s, 'forest','опушк' in s,'door','дверь' in s,'stop','остановк' in s,'bus','подножк' in s or 'нулевой рейс' in s,'gestures','двойной тап' in s)
 assert 'не удалось открыть' not in s
PY
fi
