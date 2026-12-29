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
adb logcat -c
adb install signed.apk
pkg=com.lapa.resonance.lenta44
adb shell am start -W -n "$pkg/com.lapa.resonance.MainActivity"
sleep 12
adb shell pidof "$pkg" || { adb logcat -b crash -d |tail -20;exit 1; }
adb shell uiautomator dump /sdcard/test.xml >/dev/null
adb shell cat /sdcard/test.xml > device.xml
python - <<'PY'
s=open('device.xml').read()
print('WebView:', 'WebView' in s,'menu:', 'Настройки' in s,'main:', 'история' in s,'error:', 'Не удалось открыть' in s)
assert 'Не удалось открыть' not in s
PY
adb shell input keyevent 22
sleep 2
adb shell pidof "$pkg" || { adb logcat -b crash -d |tail -20;exit 1; }
if adb logcat -d | grep -E 'Uncaught (Type|Syntax|Reference)Error' |head -3|grep .;then exit 1;fi
