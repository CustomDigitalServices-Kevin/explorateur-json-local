#!/usr/bin/env bash
# Run every gate, static checks side by side. Usage: scripts/gates.sh [--no-e2e]
# Coverage matches paths case-sensitively, so use the real casing of the folder on Windows.
root=$(node -p "require('fs').realpathSync.native(process.argv[1])" "$(dirname "$0")/..") && cd "$root" || exit 1
# One gate run at a time across sibling tools: this protects small machines.
lock="${TMPDIR:-/tmp}/cds-tools-gates.lock"
until mkdir "$lock" 2>/dev/null; do
  find "$lock" -maxdepth 0 -mmin +10 -exec rmdir {} \; 2>/dev/null
  sleep 2
done
trap 'rmdir "$lock" 2>/dev/null' EXIT
out=$(mktemp -d)
status=0
run() { local name=$1; shift; "$@" >"$out/$name" 2>&1; echo $? >"$out/$name.code"; }
report() {
  for name in "$@"; do
    if [ "$(cat "$out/$name.code")" = 0 ]; then echo "PASS $name"; else
      status=1; echo "FAIL $name"; tail -60 "$out/$name"
    fi
  done
}
run types node node_modules/typescript/bin/tsc --noEmit &
run format node node_modules/prettier/bin/prettier.cjs --check . &
run licenses node scripts/check-licenses.mjs &
wait
run lint node node_modules/eslint/bin/eslint.js . --max-warnings 0 &
run tests node node_modules/vitest/vitest.mjs run --coverage &
wait
report types format licenses lint tests
grep -E "Tests |Lines|Branches|All files" "$out/tests"
run build sh -c "node node_modules/vite/bin/vite.js build && node scripts/check-build.mjs"
report build
if [ "$1" != "--no-e2e" ] && [ $status = 0 ]; then
  run e2e node node_modules/@playwright/test/cli.js test --reporter=line
  report e2e
  tail -3 "$out/e2e"
fi
exit $status
