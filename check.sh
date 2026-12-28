#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
run() {
  printf '$ %s\n' "$*"
  "$@"
}
run node --version
run python3 --version
echo '$ ffmpeg -version | sed -n 1p'
ffmpeg -version | sed -n 1p
echo '$ ffprobe -version | sed -n 1p'
ffprobe -version | sed -n 1p
run node test.cjs
run node audio-test.cjs
run python3 verify.py
