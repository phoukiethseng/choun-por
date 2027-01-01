#!/usr/bin/env bash
set -euo pipefail

export CHOUNPOR_SKIP_HUTCH=1
node scripts/version.mjs check
bun install --frozen-lockfile
bun run build

for file in index.html sw.js manifest.webmanifest favicon.svg fonts/fonts.css icons/icon-192.png icons/icon-512.png; do
  if [ ! -f "dist/$file" ]; then
    echo "Missing dist/$file" >&2
    exit 1
  fi
done
