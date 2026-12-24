#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
executable=$1
target=$2
work=$3
payload="$work/rust-payload"

if [[ -z ${JAYESS_RUST_ARCHIVES:-} ]]; then
  revision=$(git -C "$root" rev-parse ':compiler/vendor/rust')
  cache="$root/temp/embedded-rust/$revision/$target"
  mkdir -p "$cache"
fi

lengths=()
for component in rustc rust-std cargo; do
  if [[ -n ${JAYESS_RUST_ARCHIVES:-} ]]; then
    archive="$JAYESS_RUST_ARCHIVES/$component.tar.xz"
  else
    name="$component-nightly-$target.tar.xz"
    archive="$cache/$name"
    if [[ ! -f "$archive" ]]; then
      echo "Downloading $name from the pinned Rust revision." >&2
      curl --fail --location --silent --show-error --output "$work/$name" \
        "https://ci-artifacts.rust-lang.org/rustc-builds/$revision/$name"
      mv -f "$work/$name" "$archive"
    fi
  fi
  [[ -s "$archive" ]] || { echo "Missing or empty Rust archive: $archive" >&2; exit 1; }
  length=$(wc -c < "$archive")
  lengths+=("$length")
  cat "$archive" >> "$payload"
done

if command -v sha256sum >/dev/null; then
  digest=$(sha256sum "$payload")
else
  digest=$(shasum -a 256 "$payload")
fi
digest=${digest%% *}
cat "$payload" >> "$executable"
{
  printf 'JAYESS_RUST_0001'
  for length in "${lengths[@]}"; do
    for ((byte = 0; byte < 8; byte++)); do
      printf '%b' "\\$(printf '%03o' "$(( (length >> (8 * byte)) & 255 ))")"
    done
  done
  for ((offset = 0; offset < ${#digest}; offset += 2)); do
    printf '%b' "\\$(printf '%03o' "$((16#${digest:offset:2}))")"
  done
} >> "$executable"
rm -f "$payload"
