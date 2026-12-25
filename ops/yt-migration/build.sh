#!/bin/bash
# Renders, mixes and checks prepared lessons in a work tree: ops/yt-migration/build.sh <work-root> <lesson>...
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$1"; shift
for L in "$@"; do
  node render.js "$L" --parallel 4 > /dev/null 2>&1
  OUT_NAME="$L" node mix.js "$L" | tail -1
  node "$HERE/check.js" "$L"
  python3 "$HERE/chapters.py" "${SRC:-/home/user/dabeer-ai-course}" . "$L"
  if ffmpeg -i "$L/out/$L.mp4" -af silencedetect=n=-45dB:d=7 -f null - 2>&1 | grep -q silence_start; then echo "$L: SILENCE over 7 s"; exit 1; fi
  rm -f "$L"/out/part*.mp4 "$L"/out/video.mp4
done
