#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$root"
target=host
if [[ $# -gt 0 && $1 != --* ]]; then
  target=$1
  shift
fi
compiler=${JAYESS_COMPILER:-}
if [[ $# -eq 2 && $1 == --compiler ]]; then
  compiler=$2
elif [[ $# -ne 0 ]]; then
  echo "Usage: bash scripts/build.sh [host|gui|win64|deb64|arm64|mac] [--compiler path]" >&2
  exit 1
fi

case "$(uname -s):$(uname -m)" in
  Linux:x86_64) host=deb64 ;;
  Linux:aarch64|Linux:arm64) host=arm64 ;;
  Darwin:x86_64) host=mac-x64 ;;
  Darwin:arm64) host=mac-arm64 ;;
  *) host='' ;;
esac
gui=false
case "$target" in
  gui) gui=true; target=$host ;;
  host) target=$host ;;
  mac) if [[ $host == mac-x64 ]]; then target=mac-x64; else target=mac-arm64; fi ;;
esac
if $gui && ! command -v zip >/dev/null; then
  echo "Install zip to build and package the GUI." >&2
  exit 1
fi
row=$(awk -F '|' -v target="$target" '$1 == target { print; exit }' scripts/targets.txt)
[[ -n "$row" ]] || { echo "Unsupported Rust target: $target" >&2; exit 1; }
IFS='|' read -r name triple platform <<< "$row"
platform=${platform%$'\r'}
suffix=''
[[ "$name" != win64 ]] || suffix=.exe
version=$(sed -nE 's/^[[:space:]]*"version":[[:space:]]*"([0-9A-Za-z.+-]+)"[[:space:]]*,?[[:space:]]*$/\1/p' package.json)
[[ "$version" =~ ^[0-9][0-9A-Za-z.+-]*$ ]] || { echo "Invalid package version." >&2; exit 1; }
mkdir -p "$root/temp"
work=$(mktemp -d "$root/temp/b-XXXXXXXX")
destination="$root/dist"

if [[ -z "$compiler" ]]; then
  host_platform=$(awk -F '|' -v target="$host" '$1 == target { print $3; exit }' scripts/targets.txt)
  host_platform=${host_platform%$'\r'}
  local_compiler="$destination/jayess-$version-$host_platform"
  if [[ -n "$host" && ! -x "$local_compiler" ]]; then
    local_compiler=''
    for candidate in "$destination"/jayess-*-"$host_platform" "$destination/$host_platform"/jayess-*-"$host_platform"; do
      if [[ -f "$candidate" && -x "$candidate" && ( -z "$local_compiler" || "$candidate" -nt "$local_compiler" ) ]]; then
        local_compiler=$candidate
      fi
    done
  fi
  if [[ -n "$host" && -f "$local_compiler" && -x "$local_compiler" ]]; then
    compiler="$work/bootstrap"
    cp -p "$local_compiler" "$compiler"
  elif command -v jayess >/dev/null; then
    compiler=$(command -v jayess)
  else
    echo "Provide a native bootstrap compiler with --compiler, JAYESS_COMPILER, or PATH." >&2
    exit 1
  fi
fi

icon="$root/assets/jayess_logo_256x256.png"
options=(--package-json "$root/compiler/package.json" --icon "$icon" -o "$work/project")
if $gui; then
  gui_source="$root/compiler/gui"
  renderer=$("$compiler" "$gui_source/build-ui.js" -o "$work/renderer")
  entry=$("$renderer" "$gui_source" "$work/desktop")
  artifact=$("$compiler" "$entry" "${options[@]}" \
    --output-name jayess-gui --no-versioned-artifacts)
  bash scripts/embed-toolchain.sh "$artifact" "$triple" "$work"
  bash scripts/stage-gui.sh "$artifact" "$destination/jayess-gui-$version-$platform"
  exit 0
fi

manifest=$("$compiler" "$root/compiler/src/main.js" "${options[@]}" --emit-rust)
cargo build --release --target "$triple" --manifest-path "$manifest" --target-dir "$work/target" >&2
artifact="$work/target/$triple/release/jayess_program$suffix"
bash scripts/embed-toolchain.sh "$artifact" "$triple" "$work"
mkdir -p "$destination"
versioned="$destination/jayess-$version-$platform$suffix"
cp -p "$artifact" "$versioned"
if [[ "$platform" == linux-* ]]; then
  cp "$icon" "$destination/jayess.png"
fi
printf '%s\n' "$versioned"
