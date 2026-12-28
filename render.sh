#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# inputs/events.json is authoritative. Refuse an out-of-date browser copy.
node -e "require('node:assert/strict').deepEqual(require('./score.js'),require('./inputs/events.json'))"
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
node audio.cjs "$dir/mix.pcm"
node render.cjs | ffmpeg -nostdin -v error -y -f rawvideo -pix_fmt rgba -s 1280x720 -r 24 -i - \
  -f s16le -ar 48000 -ac 2 -i "$dir/mix.pcm" \
  -c:v libx264 -threads 4 -preset fast -pix_fmt yuv420p -crf 15 \
  -c:a aac -b:a 192k -movflags +faststart "$dir/Beacons.mp4"
mv "$dir/Beacons.mp4" Beacons.mp4
