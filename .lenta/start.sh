set -e
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
sudo chmod 666 /dev/kvm
image='system-images;android-35;google_apis;x86_64'
yes | "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" "$image" emulator >/dev/null
echo no | "$ANDROID_HOME/cmdline-tools/latest/bin/avdmanager" create avd -n test44 -k "$image" --force
emulator -avd test44 -no-window -noaudio -no-boot-anim -gpu swiftshader_indirect -no-snapshot > "$RUNNER_TEMP/device.log" 2>&1 &
trap 'adb emu kill || true' EXIT
timeout 190 adb wait-for-device
for i in $(seq 1 100);do if [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ];then break;fi;sleep 2;done
adb shell input keyevent 82
adb install signed.apk
pkg=com.lapa.resonance.lenta44
adb shell am start -W -n "$pkg/com.lapa.resonance.MainActivity"
sleep 12
adb shell pidof "$pkg"
adb shell uiautomator dump /sdcard/test.xml >/dev/null
adb shell cat /sdcard/test.xml > device.xml
python - <<'PY'
s=open('device.xml').read()
print('WebView:', 'WebView' in s,'menu:', 'Настройки' in s,'main:', 'история' in s,'error:', 'Не удалось открыть' in s)
assert 'Не удалось открыть' not in s
PY
adb shell input keyevent 22
sleep 2
adb shell pidof "$pkg"
if adb logcat -d | grep -E 'FATAL EXCEPTION|Uncaught (Type|Syntax|Reference)Error' |head -3|grep .;then exit 1;fi
