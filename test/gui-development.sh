#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: bash test/gui-development.sh <Linux GUI executable>" >&2
  exit 2
fi
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
app=$(cd "$(dirname "$1")" && pwd)/${1##*/}
mkdir -p "$root/temp"
work=$(mktemp -d "$root/temp/linux-gui-dev-XXXXXXXX")
cp -R "$root/custom-test/dev" "$work/project"

JAYESS_CEF_SOFTWARE=1 JAYESS_TOOLCHAIN_CACHE="$work/toolchain" xvfb-run -a bash -s -- "$app" "$work" <<'SH'
set -euo pipefail
app=$1
work=$2
entry="$work/project/src/main.js"
heartbeat="$work/project/heartbeat.txt"
"$app" >"$work/cef.log" 2>&1 &
pid=$!
trap 'if kill -0 "$pid" 2>/dev/null; then kill "$pid"; wait "$pid" || true; fi' EXIT
windows=$(timeout 45 xdotool search --sync --onlyvisible --name '^Jayess Compiler$')
window=${windows%%$'\n'*}
sleep 2
xdotool windowfocus --sync "$window" mousemove --window "$window" 150 175 click 1
xdotool type --clearmodifiers "$entry"
xdotool key --clearmodifiers Tab Tab ctrl+a
xdotool type --clearmodifiers "$work/output"
# Move through the compiler options to Start development, after the two build actions.
xdotool key --clearmodifiers --repeat 14 Tab
xdotool key --clearmodifiers Return

wait_for_app() {
  for ((attempt=0; attempt<240; attempt++)); do
    if [[ -f "$heartbeat" ]] && grep -q "$1" "$heartbeat"; then return; fi
    kill -0 "$pid"
    sleep .5
  done
  cat "$work/cef.log" >&2
  echo "Development app did not report '$1'. Output: $work" >&2
  return 1
}

wait_for_app 'Development probe'
sed -i 's/Development probe/Updated GUI probe/g' "$entry"
wait_for_app 'Updated GUI probe'
test -f "$(find "$work/output" -path '*/revision-2/src/main.rs' -print -quit)"
xdotool windowclose "$window"
for ((attempt=0; attempt<40; attempt++)); do
  kill -0 "$pid" 2>/dev/null || break
  sleep .25
done
! kill -0 "$pid" 2>/dev/null
sleep 1
before=$(wc -c < "$heartbeat")
sleep 1
test "$before" -eq "$(wc -c < "$heartbeat")"
echo 'The GUI started development, rebuilt after an edit, and stopped the app on close.'
SH
