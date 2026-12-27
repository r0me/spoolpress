#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
for file in web/dist/*.js android/app/src/main/assets/*.js; do node --check "$file"; done
for test in parity codec flows extra; do node "tests/$test.cjs"; done
cd android
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
files=(app/src/main/java/com/r0men/spoolpress/Card.java tests/TagTest.java)
if [[ -n "${ECJ_JAR:-}" ]]; then
  java -jar "$ECJ_JAR" -proc:none -1.8 -d "$out" "${files[@]}"
else
  javac -encoding UTF-8 -d "$out" "${files[@]}"
fi
node tests/profiles.js | java -cp "$out" com.r0men.spoolpress.TagTest
