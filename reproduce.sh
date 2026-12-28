#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# Rebuild in an empty sibling folder inside the project so Node can find
# an optional, locally installed canvas dependency. Leave originals intact.
echo "\$ node -p \"require('@napi-rs/canvas/package.json').version\""
node -p "require('@napi-rs/canvas/package.json').version"
work=$(mktemp -d .rebuild.XXXXXX)
trap 'rm -rf "$work"' EXIT
mkdir "$work/inputs"
cp score.cjs audio.cjs synth.js scene.js render.cjs render.sh verify.py "$work/"
(
  cd "$work"
  echo '$ node score.cjs'
  node score.cjs
  echo '$ bash render.sh'
  bash render.sh
  echo '$ python3 verify.py'
  python3 verify.py
)
for file in inputs/events.json score.js frames/{0,12,16,47,48,383}.png Beacons.mp4; do
  if cmp -s "$file" "$work/$file"; then
    printf 'IDENTICAL %s\n' "$file"
  else
    printf 'DIFFERENT %s (compare tool versions and visual tolerances)\n' "$file"
    differs=1
  fi
done
exit "${differs:-0}"
