#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
bundle=$(cd "$1" && pwd)
mkdir -p "$root/temp"
work=$(mktemp -d "$root/temp/gui-zip-XXXXXXXX")
archive="$work/bundle.zip"
trap 'rm -f "$archive"; rmdir "$work"' EXIT

cd "$(dirname "$bundle")"
zip -q -1 -r -y "$archive" "${bundle##*/}"
mv -f "$archive" "$bundle.zip"
