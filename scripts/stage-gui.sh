#!/usr/bin/env bash
set -euo pipefail

artifact=$1
destination=$2
bundle_name=${destination##*/}
mkdir -p "$destination"
script_directory=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

parent=$(dirname "$artifact")
while [[ "$parent" != / && "$parent" != . ]]; do
  if [[ "$parent" == *.app ]]; then
    bundle="$destination/$bundle_name.app"
    ditto "$parent" "$bundle"
    bash "$script_directory/zip-gui.sh" "$destination"
    printf '%s\n' "$bundle"
    exit 0
  fi
  parent=$(dirname "$parent")
done

source=$(dirname "$artifact")
for file in "$source"/*; do
  case ${file##*/} in
    locales|*.so|*.so.*|*.dylib|*.pak|*.dat|*.bin|chrome-sandbox|vk_swiftshader_icd.json|CREDITS.*|LICENSE.*)
      cp -pR "$file" "$destination/" ;;
  esac
done
versioned="$destination/$bundle_name"
cp -p "$artifact" "$versioned"
bash "$script_directory/zip-gui.sh" "$destination"
printf '%s\n' "$versioned"
