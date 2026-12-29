set -euo pipefail
umask 077
ks="$RUNNER_TEMP/release.jks"
trap 'rm -f "$ks"' EXIT
test -n "$KS_BASE" && test -n "$KS_PASS" && true || exit 1
printf %s "$KS_BASE" | tr -d ' \t\r\n' | grep -oE '[A-Za-z0-9+/]{64,}={0,2}' | awk '{ if (length($0) > length(b)) b = $0 } END { print b }' | base64 -d > "$ks"
unset KS_BASE
export KS_PASS="$(printf %s "$KS_PASS" | tr -d '\r\n')"
KS_ALIAS="$(printf %s "${KS_ALIAS:-lab}" | tr -d '\r\n')"
export KP="$(printf %s "${KP:-$KS_PASS}" | tr -d '\r\n')"
tools="$ANDROID_HOME/build-tools/36.0.0"
"$tools/zipalign" -c -P 16 4 phone.apk
"$tools/apksigner" sign --ks "$ks" --ks-pass env:KS_PASS --ks-key-alias "$KS_ALIAS" --key-pass env:KP --out signed.apk phone.apk
"$tools/apksigner" verify --verbose --print-certs signed.apk | grep -F 'Signer #1 certificate SHA-256 digest: 58ed564bca621adbf2f955be4355bea0c0fde96b2f829994cf3d93c51c1655ae'
