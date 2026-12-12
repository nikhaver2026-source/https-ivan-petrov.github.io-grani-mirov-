#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
test ! -e lab/js/locales.js
test ! -e lab/espeak/fog-voices.js
test -z "$(find lab/js -name 'locale-*.js' -print -quit)"
node lab/tests/level-growth.test.js
npm install --no-audit --no-fund --prefix "$RUNNER_TEMP/lab-tools" acorn@8.12.1 playwright@1.48.2
export NODE_PATH="$RUNNER_TEMP/lab-tools/node_modules" ACORN="$RUNNER_TEMP/lab-tools/node_modules/acorn"
node -e 'const fs=require("fs"),acorn=require("acorn");for(const f of fs.readdirSync("lab/js").filter(n=>n.endsWith(".js")))acorn.parse(fs.readFileSync("lab/js/"+f,"utf8"),{ecmaVersion:2018})'
"$RUNNER_TEMP/lab-tools/node_modules/.bin/playwright" install --with-deps chromium
export CHROMIUM_PATH="$(node -p "require('playwright').chromium.executablePath()")"
failed=0
check(){
  echo "::group::$*"
  if ! node "$@"; then echo "::error::failed $*"; failed=1; fi
  echo "::endgroup::"
}
check lab/tools/check_blocks.js
for t in fourth-horn.test signal-order.test hybrid-signals.unit fog-adapt.test logistics.check curio-cache.check minigame-solvability.test puzzles-base-audit.test gestures.test hero.test engineer.test curios.test sound.test play.test chempuz.check puzzles2.check puzzles3.check puzzles4.check puzzles5.check oko_lines_a.check oko_lines_b.check deep_gear.check; do
  check "lab/tests/$t.js"
done
check lab/tests/arsenal.check.js --fast
check lab/tests/deep.test.js 3
check lab/tests/world.test.js 6
exit "$failed"
