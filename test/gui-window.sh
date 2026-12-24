#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: bash test/gui-window.sh <Linux GUI executable>" >&2
  exit 2
fi
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
executable=$(cd "$(dirname "$1")" && pwd)/${1##*/}
mkdir -p "$root/temp"
work=$(mktemp -d "$root/temp/linux-gui-window-XXXXXXXX")
log="$work/cef.log"
fixture="$root/custom-test/native-compiler/main.js"
version=$(sed -nE 's/^[[:space:]]*"version":[[:space:]]*"([0-9A-Za-z.+-]+)"[[:space:]]*,?[[:space:]]*$/\1/p' "$root/package.json")

JAYESS_CEF_SOFTWARE=1 JAYESS_TOOLCHAIN_CACHE="$work/toolchain" CARGO_HOME="$work/cargo" xvfb-run -a bash -c '
  set -euo pipefail
  app=$1
  log=$2
  fixture=$3
  output=$4
  program="$output/target/debug/jayess_program-$5"
  cd "$(dirname "$app")"
  "$app" >"$log" 2>&1 &
  pid=$!
  trap "kill $pid 2>/dev/null || true; wait $pid 2>/dev/null || true" EXIT
  windows=$(timeout 45 xdotool search --sync --onlyvisible --name "^Jayess Compiler$")
  window=${windows%%$'"'"'\n'"'"'*}
  sleep 2
  xdotool windowfocus --sync "$window" mousemove --window "$window" 150 175 click 1
  xdotool type --clearmodifiers "$fixture"
  xdotool key --clearmodifiers Tab Tab ctrl+a
  xdotool type --clearmodifiers "$output"
  xdotool key --clearmodifiers Return
  for ((attempt=0; attempt<180; attempt++)); do
    [[ ! -x "$program" ]] || break
    kill -0 "$pid"
    sleep 1
  done
  [[ -x "$program" && ! -e "$output/target/debug/jayess_program" ]]
  status=0
  answer=$("$program") || status=$?
  [[ $status -eq 42 && $answer == 42 ]]
' bash "$executable" "$log" "$fixture" "$work/out" "$version" || {
  cat "$log" >&2
  echo "The GUI did not build and run the manual probe. Log: $log" >&2
  exit 1
}
echo 'The packaged Linux GUI built and ran the manual probe.'
