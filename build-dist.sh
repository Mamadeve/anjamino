#!/bin/sh
# Build miniapp-dist.zip (Cloudflare Pages upload) from miniapp/.
# Deterministic file list: every file under miniapp/, LC_ALL=C sorted,
# excluding build_catalog.py and local junk. Paths in the zip are
# relative to miniapp/ (index.html, catalog.json, ... at zip root).
# Regenerate the catalog first if COVERAGE.md changed:
#   python3 miniapp/build_catalog.py
set -eu

cd "$(dirname "$0")"
rm -f miniapp-dist.zip

cd miniapp
find . -type f \
  ! -name 'build_catalog.py' \
  ! -name '.DS_Store' \
  ! -path '*/__pycache__/*' \
  | LC_ALL=C sort \
  | sed 's|^\./||' \
  | zip -9 -X -D ../miniapp-dist.zip -@

cd ..
printf 'miniapp-dist.zip: %s bytes\n' "$(wc -c < miniapp-dist.zip | tr -d ' ')"
