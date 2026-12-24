#!/bin/bash
# Prepares (Kokoro voice) and builds lessons one after another: run.sh <src-checkout> <work-root> <course-slug> <lesson>...
# A lesson that fails its check is logged and skipped; the queue goes on.
HERE=$(cd "$(dirname "$0")" && pwd)
SRC=$1; ROOT=$2; COURSE=$3; shift 3
for L in "$@"; do
  S="$HERE/specs/$COURSE/$L.json"; [ -f "$S" ] || S=""
  if python3 "$HERE/prep.py" "$SRC" "$L" "$ROOT" ${S:+--spec "$S"} > "$ROOT/$L.prep.log" 2>&1 && SRC="$SRC" "$HERE/build.sh" "$ROOT" "$L" > "$ROOT/$L.build.log" 2>&1; then
    echo "$(date -u +%H:%M) $L OK $(tail -1 "$ROOT/$L.build.log")"
  else
    echo "$(date -u +%H:%M) $L FAILED (see $ROOT/$L.*.log)"
  fi
  rm -rf "$ROOT/.voice/$L" "$ROOT/$L/frames"
done
